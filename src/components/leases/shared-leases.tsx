'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { getSharedGeneralLease, getSharedLeaseDocuments } from '@/lib/domain/lease-documents';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { LeaseDocumentView } from './lease-document-view';

export function SharedLeases() {
  const { state, session } = useDwellio();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tenantView, setTenantView] = useState<'individual' | 'general'>('individual');
  const documents = getSharedLeaseDocuments(state, session);
  const selected = documents.find((item) => item.tenantId === selectedId);
  const isTenant = session?.role === 'tenant';
  const general = getSharedGeneralLease(state, session);

  if (isTenant && (documents[0] || general)) {
    const individual = documents[0];
    const document = tenantView === 'general' ? general ?? individual : individual ?? general;
    return (
      <div className="space-y-4">
        {individual && general ? (
          <SegmentedControl
            ariaLabel="Lease documents"
            value={tenantView}
            onChange={setTenantView}
            options={[
              { value: 'individual', label: 'My contract' },
              { value: 'general', label: 'General contract' },
            ]}
          />
        ) : general && (
          <h2 className="font-semibold">Shared general contract</h2>
        )}
        {document && <LeaseDocumentView key={document.tenantId ?? 'general'} document={document} />}
      </div>
    );
  }
  if (selected) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setSelectedId(null)} className="font-medium text-[var(--tint-blue-text)] hover:underline">
          Back to leases
        </button>
        <LeaseDocumentView document={selected} />
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader title={isTenant ? 'My lease document' : 'Published leases'} />
      {!documents.length ? (
        <div className="border-t border-[var(--border-row)] p-5">
          <EmptyState message={isTenant ? 'Your owner has not shared a lease document yet.' : 'No leases have been published for your assigned properties.'} />
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-row)] border-t border-[var(--border-row)]">
          {documents.map((item) => {
            const tenant = state.tenants.find((record) => record.id === item.tenantId);
            if (!tenant) return null;
            const property = state.properties.find((record) => record.id === tenant.propertyId);
            const unit = state.units.find((record) => record.id === tenant.unitId);
            return (
              <li key={tenant.id}>
                <button type="button" onClick={() => setSelectedId(tenant.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-[var(--bg-hover)]">
                  <span>
                    <span className="block font-semibold">{tenant.fullName}</span>
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      {property?.name}{unit ? ' \u00b7 Unit ' + unit.code : ''}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
