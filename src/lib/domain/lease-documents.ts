import type { AuthSession } from './auth';
import type { DwellioState, LeaseDocument } from './types';

export const MAX_LEASE_PDF_BYTES = 2 * 1024 * 1024;
export const LEASE_PDF_PREFIX = 'data:application/pdf;base64,';

export function getLeaseRecipients(state: DwellioState, tenantId: string | null) {
  if (tenantId === null) {
    return state.tenants.filter((tenant) => tenant.status === 'active')
      .map((tenant) => ({ id: `tenant:${tenant.id}`, name: tenant.fullName, role: 'Tenant' }));
  }
  const tenant = state.tenants.find((item) => item.id === tenantId);
  if (!tenant) return [];
  return [
    { id: `tenant:${tenant.id}`, name: tenant.fullName, role: 'Tenant' },
    ...state.staff.filter((staff) => staff.status === 'active' &&
      staff.assignedPropertyIds.includes(tenant.propertyId)
    ).map((staff) => ({ id: `staff:${staff.id}`, name: staff.fullName, role: staff.role })),
  ];
}

export function getSharedGeneralLease(state: DwellioState, session: AuthSession | null) {
  const document = state.generalLeaseDocument;
  if (!document?.published || session?.role !== 'tenant' || !session.tenantId) return null;
  if (!document.recipientIds?.includes(`tenant:${session.tenantId}`)) return null;

  return state.tenants.some((tenant) => tenant.id === session.tenantId && tenant.status === 'active')
    ? document
    : null;
}

function includesRecipient(document: LeaseDocument, id: string) {
  // Earlier published leases were shared with all eligible recipients.
  return document.recipientIds === undefined || document.recipientIds.includes(id);
}

export function getSharedLeaseDocuments(
  state: DwellioState,
  session: AuthSession | null
): LeaseDocument[] {
  if (session?.role === 'tenant') {
    return state.leaseDocuments.filter((document) =>
      document.published && document.tenantId === session.tenantId &&
      includesRecipient(document, `tenant:${session.tenantId}`)
    );
  }
  if (session?.role !== 'staff') return [];

  const staff = state.staff.find((item) => item.id === session.staffId);
  if (!staff || staff.status !== 'active') return [];
  const assignedProperties = new Set(staff.assignedPropertyIds);
  const tenantIds = new Set(state.tenants.filter((tenant) =>
    assignedProperties.has(tenant.propertyId)
  ).map((tenant) => tenant.id));
  return state.leaseDocuments.filter((document) =>
    document.published && tenantIds.has(document.tenantId) &&
    includesRecipient(document, `staff:${staff.id}`)
  );
}
