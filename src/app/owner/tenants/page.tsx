'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { formatFullDate, formatPHP } from '@/lib/domain/format';
import { summarizeTenantBilling, type TenantBillingSummary } from '@/lib/domain/metrics';
import type { TenantStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

export default function OwnerTenantsPage() {
  const {
    state,
    scope,
    activePlan,
    activeTenantsCount,
    openSheet,
  } = useDwellio();
  const [tab, setTab] = useState<TenantStatus>('active');
  const [query, setQuery] = useState('');
  const [unpaidOnly, setUnpaidOnly] = useState(false);

  const capacityPercent =
    activePlan.maxTenants > 0
      ? Math.min(100, (activeTenantsCount / activePlan.maxTenants) * 100)
      : 0;
  const remainingSeats = Math.max(0, activePlan.maxTenants - activeTenantsCount);
  const capacityBarColor =
    capacityPercent >= 100
      ? 'bg-[var(--tint-red)]'
      : capacityPercent >= 85
        ? 'bg-[var(--tint-orange)]'
        : 'bg-[var(--tint-blue)]';

  const { scopedActiveCount, scopedPastCount, unpaidActiveCount, rows } = useMemo(() => {
    const propMap = new Map(state.properties.map((p) => [p.id, p]));
    const unitMap = new Map(state.units.map((u) => [u.id, u]));
    const invoicesByTenant = new Map<string, typeof state.invoices>();
    for (const inv of state.invoices) {
      const list = invoicesByTenant.get(inv.tenantId);
      if (list) list.push(inv);
      else invoicesByTenant.set(inv.tenantId, [inv]);
    }

    const scopedTenants = state.tenants.filter(
      (t) => scope === 'all' || t.propertyId === scope
    );
    const activeCount = scopedTenants.filter((t) => t.status === 'active').length;
    const pastCount = scopedTenants.filter((t) => t.status === 'past').length;

    const q = query.trim().toLowerCase();

    const enriched = scopedTenants
      .filter((t) => t.status === tab)
      .map((tenant) => {
        const property = propMap.get(tenant.propertyId);
        const unit = unitMap.get(tenant.unitId);
        if (!property || !unit) return null;
        const billing: TenantBillingSummary = summarizeTenantBilling(
          invoicesByTenant.get(tenant.id) ?? [],
          state.referenceDate
        );
        return { tenant, property, unit, billing };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const unpaidCountTotal = enriched.filter((r) => r.billing.unpaidCount > 0).length;

    const mapped = enriched
      .filter((row) => {
        if (tab === 'active' && unpaidOnly && row.billing.unpaidCount === 0) {
          return false;
        }
        if (!q) return true;
        return (
          row.tenant.fullName.toLowerCase().includes(q) ||
          row.unit.code.toLowerCase().includes(q) ||
          row.property.name.toLowerCase().includes(q) ||
          row.tenant.phone.toLowerCase().includes(q) ||
          row.tenant.email.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (tab === 'past') {
          return (b.tenant.movedOutAt ?? '').localeCompare(
            a.tenant.movedOutAt ?? ''
          );
        }
        if (unpaidOnly) {
          if (b.billing.overdueCount !== a.billing.overdueCount) {
            return b.billing.overdueCount - a.billing.overdueCount;
          }
          if (b.billing.unpaidCount !== a.billing.unpaidCount) {
            return b.billing.unpaidCount - a.billing.unpaidCount;
          }
          return b.billing.unpaidTotal - a.billing.unpaidTotal;
        }
        return a.tenant.fullName.localeCompare(b.tenant.fullName);
      });

    return {
      scopedActiveCount: activeCount,
      scopedPastCount: pastCount,
      unpaidActiveCount: unpaidCountTotal,
      rows: mapped,
    };
  }, [state, scope, tab, query, unpaidOnly]);

  return (
    <div className="space-y-4">
      {/* Subscription Tenant Capacity Summary Bar */}
      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 max-w-xl">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">
                Subscription tenant capacity
              </span>
              <span className="num text-[var(--text-secondary)]">
                <strong className="font-semibold text-[var(--text-primary)]">
                  {activeTenantsCount} / {activePlan.maxTenants}
                </strong>{' '}
                active tenants ({activePlan.name} plan)
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]"
              role="progressbar"
              aria-label="Subscription tenant capacity"
              aria-valuenow={activeTenantsCount}
              aria-valuemin={0}
              aria-valuemax={activePlan.maxTenants}
            >
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${capacityBarColor}`}
                style={{ width: `${capacityPercent}%` }}
              />
            </div>
            <div className="num mt-1.5 text-[13px] text-[var(--text-secondary)]">
              {remainingSeats > 0
                ? `${remainingSeats} ${remainingSeats === 1 ? 'seat' : 'seats'} remaining before plan limit`
                : 'Plan tenant capacity reached · upgrade to add more tenants'}
            </div>
          </div>

          <Link
            href="/owner/account"
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors whitespace-nowrap"
          >
            Manage plan
          </Link>
        </div>
      </Card>

      {/* Tenant Directory & Rental History */}
      <Card>
        <CardHeader
          title={tab === 'active' ? 'Active tenants' : 'Past tenants (Rental history)'}
          subtitle={
            tab === 'active'
              ? `${rows.length} leased ${rows.length === 1 ? 'resident' : 'residents'} in current scope · select a row to inspect lease`
              : `${rows.length} archived ${rows.length === 1 ? 'lease' : 'leases'} in current scope · select a row to inspect history`
          }
          action={
            <SegmentedControl<TenantStatus>
              ariaLabel="Tenant status filter"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'active', label: 'Active', count: scopedActiveCount },
                { value: 'past', label: 'Past (History)', count: scopedPastCount },
              ]}
            />
          }
        />

        {/* Dedicated High-Visibility Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-row)] px-5 py-3">
          <div className="relative w-full max-w-lg flex-1 min-w-[220px]">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              strokeWidth={2}
            />
            <input
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tenants by name, unit, building, or phone..."
              aria-label="Search tenants"
              className="h-10 w-full rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface-secondary)] pl-10 pr-10 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition-colors hover:border-[var(--text-tertiary)] focus:border-[var(--tint-blue)] focus:bg-[var(--bg-surface)]"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {tab === 'active' && (
              <button
                type="button"
                onClick={() => setUnpaidOnly((prev) => !prev)}
                aria-pressed={unpaidOnly}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  unpaidOnly
                    ? 'border-[var(--tint-blue)] bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]'
                    : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>Unpaid bills</span>
                <span className="num text-[12px]">{unpaidActiveCount}</span>
              </button>
            )}

            {(query.trim().length > 0 || (tab === 'active' && unpaidOnly)) && (
              <div className="flex items-center gap-2.5 text-[13px] text-[var(--text-secondary)]">
                <span className="num">
                  Showing{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {rows.length}
                  </strong>{' '}
                  of {tab === 'active' ? scopedActiveCount : scopedPastCount}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setUnpaidOnly(false);
                  }}
                  className="font-medium text-[var(--tint-blue-text)] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto border-t border-[var(--border-row)]">
          {rows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                message={
                  query.trim()
                    ? 'No tenants match your search.'
                    : tab === 'past'
                      ? 'No past tenants in rental history yet. Ending an active lease archives the tenant here.'
                      : 'No active tenants in this portfolio scope.'
                }
              />
            </div>
          ) : tab === 'active' ? (
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                  <th scope="col" className="py-2.5 pl-5 pr-3">Tenant</th>
                  <th scope="col" className="py-2.5 px-3">Property &amp; unit</th>
                  <th scope="col" className="py-2.5 px-3 text-right hidden lg:table-cell">Deposit</th>
                  <th scope="col" className="py-2.5 px-3 hidden md:table-cell">Lease end</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Monthly rent</th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 text-right">Billing standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)]">
                {rows.map(({ tenant, property, unit, billing }) => {
                  const standingBadge = (() => {
                    if (billing.standing === 'overdue') {
                      return {
                        label:
                          billing.overdueCount > 1
                            ? `${billing.overdueCount} overdue`
                            : 'Overdue',
                        tone: 'red' as const,
                        dot: true,
                      };
                    }
                    if (billing.standing === 'pending') {
                      return {
                        label:
                          billing.pendingCount > 1
                            ? `${billing.pendingCount} pending`
                            : 'Pending',
                        tone: 'orange' as const,
                        dot: true,
                      };
                    }
                    if (billing.standing === 'upcoming') {
                      return {
                        label:
                          billing.upcomingCount > 1
                            ? `${billing.upcomingCount} upcoming`
                            : 'Upcoming',
                        tone: 'blue' as const,
                        dot: false,
                      };
                    }
                    if (billing.standing === 'paid') {
                      return { label: 'Paid', tone: 'green' as const, dot: false };
                    }
                    return { label: 'Unbilled', tone: 'neutral' as const, dot: false };
                  })();

                  const unpaidSubline =
                    billing.unpaidCount > 1
                      ? `${billing.unpaidCount} unpaid · ${formatPHP(billing.unpaidTotal)}`
                      : billing.unpaidCount === 1
                        ? billing.standing === 'upcoming'
                          ? `${formatPHP(billing.unpaidTotal)} next cycle`
                          : `${formatPHP(billing.unpaidTotal)} unpaid`
                        : null;

                  return (
                    <tr
                      key={tenant.id}
                      tabIndex={0}
                      onClick={() =>
                        openSheet({ type: 'tenant-inspector', tenantId: tenant.id })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openSheet({ type: 'tenant-inspector', tenantId: tenant.id });
                        }
                      }}
                      className="hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {tenant.fullName}
                        </div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          {tenant.phone}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-primary)]">
                        <div>{property.name}</div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          Unit {unit.code} · {unit.type}
                        </div>
                      </td>
                      <td className="num py-3 px-3 text-right text-[var(--text-secondary)] hidden lg:table-cell">
                        {formatPHP(tenant.depositAmount)}
                      </td>
                      <td className="num py-3 px-3 text-right md:text-left text-[var(--text-secondary)] hidden md:table-cell">
                        {formatFullDate(tenant.leaseEnd)}
                      </td>
                      <td className="num py-3 px-3 text-right font-medium text-[var(--text-primary)]">
                        {formatPHP(unit.monthlyRent)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <div className="inline-flex flex-col items-end gap-0.5">
                          <StatusBadge
                            label={standingBadge.label}
                            tone={standingBadge.tone}
                            dot={standingBadge.dot}
                          />
                          {unpaidSubline && (
                            <span
                              className={`num text-[12px] ${
                                billing.unpaidCount > 1
                                  ? 'font-medium text-[var(--text-primary)]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {unpaidSubline}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                  <th scope="col" className="py-2.5 pl-5 pr-3">Tenant</th>
                  <th scope="col" className="py-2.5 px-3">Unit history</th>
                  <th scope="col" className="py-2.5 px-3 hidden md:table-cell">Lease start</th>
                  <th scope="col" className="py-2.5 px-3">Move-out date</th>
                  <th scope="col" className="py-2.5 px-3 text-right hidden lg:table-cell">Deposit</th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)]">
                {rows.map(({ tenant, property, unit }) => (
                  <tr
                    key={tenant.id}
                    tabIndex={0}
                    onClick={() =>
                      openSheet({ type: 'tenant-inspector', tenantId: tenant.id })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openSheet({ type: 'tenant-inspector', tenantId: tenant.id });
                      }
                    }}
                    className="hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {tenant.fullName}
                      </div>
                      <div className="num text-[13px] text-[var(--text-secondary)]">
                        {tenant.phone}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-primary)]">
                      <div>{property.name}</div>
                      <div className="num text-[13px] text-[var(--text-secondary)]">
                        Unit {unit.code} · {unit.type}
                      </div>
                    </td>
                    <td className="num py-3 px-3 text-[var(--text-secondary)] hidden md:table-cell">
                      {formatFullDate(tenant.leaseStart)}
                    </td>
                    <td className="num py-3 px-3 text-[var(--text-primary)]">
                      {tenant.movedOutAt ? formatFullDate(tenant.movedOutAt) : '—'}
                    </td>
                    <td className="num py-3 px-3 text-right text-[var(--text-secondary)] hidden lg:table-cell">
                      {formatPHP(tenant.depositAmount)}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <StatusBadge label="Moved out" tone="neutral" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
