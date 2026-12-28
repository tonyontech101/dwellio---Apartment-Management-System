'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { OwnerLeaseDocument } from '@/components/leases/owner-lease-document';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { formatFullDate } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';

export default function OwnerLeasesPage() {
  const { state, scope } = useDwellio();
  const [selectedId, setSelectedId] = useState('');
  const [view, setView] = useState<'contract' | 'register'>('contract');
  const tenants = state.tenants.filter((tenant) => scope === 'all' || tenant.propertyId === scope);
  const active = tenants.filter((tenant) => tenant.status === 'active');
  const past = tenants.filter((tenant) => tenant.status === 'past');
  const unitsById = new Map(state.units.map((unit) => [unit.id, unit]));
  const propertiesById = new Map(state.properties.map((property) => [property.id, property]));
  const documentsByTenant = new Map(state.leaseDocuments.map((document) => [document.tenantId, document]));
  const selected = tenants.find((tenant) => tenant.id === selectedId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Lease view"
          value={view}
          onChange={(next) => { setView(next); setSelectedId(''); }}
          options={[
            { value: 'contract', label: 'Contract' },
            { value: 'register', label: 'Lease register' },
          ]}
        />
        {view === 'contract' && selected && (
          <button type="button" onClick={() => setSelectedId('')} className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline">
            General template
          </button>
        )}
      </div>
      {view === 'contract' ? (
        <OwnerLeaseDocument key={selected?.id ?? 'general'} tenant={selected} />
      ) : (
        <Card className="overflow-hidden">
          <CardHeader title="Lease register" subtitle={`${active.length} active · ${past.length} past`} />
          {tenants.length === 0 && <div className="border-t border-[var(--border-row)] p-5"><EmptyState message="No leases in the selected properties." /></div>}
          <ul className="divide-y divide-[var(--border-row)] border-t border-[var(--border-row)]">
            {[...active, ...past].map((tenant) => {
              const document = documentsByTenant.get(tenant.id);
              const unit = unitsById.get(tenant.unitId);
              const property = propertiesById.get(tenant.propertyId);
              return (
                <li key={tenant.id}>
                  <button
                    type="button"
                    onClick={() => { setSelectedId(tenant.id); setView('contract'); }}
                    className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-offset-[-2px]"
                  >
                    <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <span className="min-w-0">
                        <span className="block break-words font-semibold">{tenant.fullName}</span>
                        <span className="block text-[13px] text-[var(--text-secondary)]">
                          {[property?.name, unit ? `Unit ${unit.code}` : undefined].filter(Boolean).join(' \u00b7 ')}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-secondary)]">
                        <span className="num">{tenant.status === 'past' ? 'Ended' : 'Ends'} {formatFullDate(tenant.movedOutAt ?? tenant.leaseEnd)}</span>
                        <StatusBadge label={tenant.status === 'active' ? 'Active' : 'Past'} />
                        <StatusBadge label={document?.published ? 'Shared' : document ? 'Private draft' : 'No document'} tone={document?.published ? 'blue' : 'neutral'} />
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-[var(--text-tertiary)]" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

