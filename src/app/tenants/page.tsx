'use client';

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatFullDate, formatPHP } from '@/lib/domain/format';
import { deriveInvoiceStatus } from '@/lib/domain/metrics';
import { CURRENT_BILLING_MONTH } from '@/lib/domain/seed';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export default function TenantsPage() {
  const { state, scope, openSheet } = useDwellio();
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const propMap = new Map(state.properties.map((p) => [p.id, p]));
    const unitMap = new Map(state.units.map((u) => [u.id, u]));
    const decInvByTenant = new Map(
      state.invoices
        .filter((i) => i.billingMonth === CURRENT_BILLING_MONTH)
        .map((i) => [i.tenantId, i])
    );

    const q = query.trim().toLowerCase();
    return state.tenants
      .filter((t) => scope === 'all' || t.propertyId === scope)
      .map((tenant) => {
        const property = propMap.get(tenant.propertyId)!;
        const unit = unitMap.get(tenant.unitId)!;
        const decInv = decInvByTenant.get(tenant.id);
        const status = decInv
          ? deriveInvoiceStatus(decInv, state.referenceDate)
          : 'paid';
        return { tenant, property, unit, status };
      })
      .filter((row) => {
        if (!q) return true;
        return (
          row.tenant.fullName.toLowerCase().includes(q) ||
          row.unit.code.toLowerCase().includes(q) ||
          row.property.name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.tenant.fullName.localeCompare(b.tenant.fullName));
  }, [state, scope, query]);

  return (
    <Card>
      <CardHeader
        title="Active tenants"
        subtitle={`${rows.length} leased residents in current scope`}
        action={
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tenant or unit..."
              aria-label="Search tenants"
              className="h-8 w-56 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] pl-8 pr-3 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        }
      />

      <div className="overflow-x-auto border-t border-[var(--border-row)]">
        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState message="No tenants match your search." />
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-row)] text-[12px] font-medium text-[var(--text-secondary)]">
                <th scope="col" className="py-2.5 pl-5 pr-3">Tenant</th>
                <th scope="col" className="py-2.5 px-3">Property &amp; unit</th>
                <th scope="col" className="py-2.5 px-3 hidden md:table-cell">Lease end</th>
                <th scope="col" className="py-2.5 px-3 text-right">Monthly rent</th>
                <th scope="col" className="py-2.5 pl-3 pr-5 text-right">Dec standing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-row)]">
              {rows.map(({ tenant, property, unit, status }) => (
                <tr
                  key={tenant.id}
                  onClick={() => openSheet({ type: 'unit-inspector', unitId: unit.id })}
                  className="hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors"
                >
                  <td className="py-3 pl-5 pr-3">
                    <div className="font-medium text-[var(--text-primary)]">
                      {tenant.fullName}
                    </div>
                    <div className="num text-[12px] text-[var(--text-secondary)]">
                      {tenant.phone}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-[var(--text-primary)]">
                    <div>{property.name}</div>
                    <div className="num text-[12px] text-[var(--text-secondary)]">
                      Unit {unit.code} · {unit.type}
                    </div>
                  </td>
                  <td className="num py-3 px-3 text-[var(--text-secondary)] hidden md:table-cell">
                    {formatFullDate(tenant.leaseEnd)}
                  </td>
                  <td className="num py-3 px-3 text-right font-medium text-[var(--text-primary)]">
                    {formatPHP(unit.monthlyRent)}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right">
                    <StatusBadge
                      label={status.charAt(0).toUpperCase() + status.slice(1)}
                      tone={
                        status === 'paid'
                          ? 'green'
                          : status === 'overdue'
                            ? 'red'
                            : 'orange'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
