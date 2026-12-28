import { describe, expect, it } from 'vitest';
import { authenticateUser } from './auth';
import { getLeaseRecipients, getSharedGeneralLease, getSharedLeaseDocuments } from './lease-documents';
import { dwellioReducer, parseStoredState } from './reducer';
import { createSeedState } from './seed';
import type { LeaseDocument } from './types';

describe('lease documents', () => {
  it('shows published leases only to their tenant and staff assigned to the property', () => {
    const initial = createSeedState();
    const marco = initial.tenants.find((tenant) => tenant.id === 'ten-09')!;
    const mabini = initial.tenants.find((tenant) => tenant.propertyId === 'prop-mabini')!;
    const pdf = {
      kind: 'pdf', tenantId: marco.id, updatedAt: '2026-12-28T02:00:00.000Z',
      fileName: 'lease.pdf', dataUrl: 'data:application/pdf;base64,JVBERi0=', published: false,
    } satisfies LeaseDocument;
    const draft = dwellioReducer(initial, { type: 'SAVE_LEASE_DOCUMENT', payload: pdf });
    const tenantSession = authenticateUser('tenant', 'tenant123');
    const caretakerSession = authenticateUser('caretaker', 'staff123');
    expect(getSharedLeaseDocuments(draft, tenantSession)).toEqual([]);
    expect(getSharedLeaseDocuments(draft, caretakerSession)).toEqual([]);

    const published = { ...pdf, published: true };
    const first = dwellioReducer(draft, { type: 'SAVE_LEASE_DOCUMENT', payload: published });
    const both = dwellioReducer(first, {
      type: 'SAVE_LEASE_DOCUMENT', payload: { ...published, tenantId: mabini.id },
    });
    expect(both.leaseDocuments).toHaveLength(2);
    expect(getSharedLeaseDocuments(both, tenantSession)).toEqual([published]);
    expect(getSharedLeaseDocuments(both, caretakerSession)).toEqual([published]);
    expect(getSharedLeaseDocuments(both, authenticateUser('staff', 'staff123'))).toHaveLength(2);
    expect(getSharedLeaseDocuments(both, null)).toEqual([]);
    expect(parseStoredState(JSON.stringify(both)).leaseDocuments).toEqual(both.leaseDocuments);

    const tenantOnly = dwellioReducer(both, {
      type: 'SAVE_LEASE_DOCUMENT',
      payload: { ...published, recipientIds: [`tenant:${marco.id}`] },
    });
    expect(getSharedLeaseDocuments(tenantOnly, tenantSession)).toHaveLength(1);
    expect(getSharedLeaseDocuments(tenantOnly, caretakerSession)).toEqual([]);
    expect(getSharedLeaseDocuments(tenantOnly, authenticateUser('staff', 'staff123'))).toHaveLength(1);
    expect(getLeaseRecipients(both, mabini.id).some((item) => item.id === 'staff:staff-02')).toBe(false);
  });

  it('initializes lease documents when loading older saved workspaces', () => {
    const { leaseDocuments: _, generalLeaseDocument: __, ...oldData } = createSeedState();
    const restored = parseStoredState(JSON.stringify(oldData));
    expect(restored.leaseDocuments).toEqual([]);
    expect(restored.generalLeaseDocument).toBeNull();
    expect(restored.tenants).toEqual(oldData.tenants);
  });

  it('shares the unassigned general lease only with selected active tenants', () => {
    const initial = createSeedState();
    const tenant = authenticateUser('tenant', 'tenant123')!;
    const pdf = {
      kind: 'pdf', tenantId: null, updatedAt: '2026-12-28T02:00:00.000Z',
      fileName: 'general.pdf', dataUrl: 'data:application/pdf;base64,JVBERi0=',
      published: true,
    } satisfies LeaseDocument<null>;
    const specific = dwellioReducer(initial, {
      type: 'SAVE_LEASE_DOCUMENT',
      payload: { ...pdf, recipientIds: [`tenant:${tenant.tenantId}`, 'staff:staff-01'] },
    });
    expect(getSharedGeneralLease(specific, tenant)?.tenantId).toBeNull();
    expect(getSharedGeneralLease(specific, { ...tenant, tenantId: 'ten-01' })).toBeNull();
    expect(getSharedGeneralLease(specific, authenticateUser('staff', 'staff123'))).toBeNull();
    expect(specific.leaseDocuments).toEqual(initial.leaseDocuments);

    const allRecipients = getLeaseRecipients(initial, null).map((recipient) => recipient.id);
    const shared = dwellioReducer(specific, {
      type: 'SAVE_LEASE_DOCUMENT', payload: { ...pdf, recipientIds: allRecipients },
    });
    const restored = parseStoredState(JSON.stringify(shared));
    expect(getSharedGeneralLease(restored, { ...tenant, tenantId: 'ten-01' })).not.toBeNull();
    const stopped = dwellioReducer(restored, {
      type: 'SAVE_LEASE_DOCUMENT', payload: { ...pdf, published: false, recipientIds: allRecipients },
    });
    expect(getSharedGeneralLease(stopped, tenant)).toBeNull();
  });
});
