'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Lock } from 'lucide-react';
import {
  formatPercent,
  formatPHP,
  formatRelativeAge,
} from '@/lib/domain/format';
import { maskConcernIdentity } from '@/lib/domain/portal-metrics';
import type { ConcernStatus, UnitStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const CONCERN_STATUS_META: Record<
  ConcernStatus,
  { label: string; tone: BadgeTone }
> = {
  open: { label: 'Open', tone: 'red' },
  in_progress: { label: 'In progress', tone: 'orange' },
  resolved: { label: 'Resolved', tone: 'green' },
};

const UNIT_STYLE: Record<UnitStatus, string> = {
  occupied:
    'bg-[var(--unit-occupied-bg)] border-[var(--unit-occupied-border)] text-[var(--unit-occupied-text)]',
  vacant:
    'bg-[var(--unit-vacant-bg)] border-[var(--unit-vacant-border)] text-[var(--unit-vacant-text)]',
  maintenance:
    'bg-[var(--unit-maint-bg)] border-[var(--unit-maint-border)] text-[var(--unit-maint-text)]',
};

export default function StaffOverviewPage() {
  const { state, staffMetrics, openSheet, verifyPaymentSubmission } =
    useDwellio();

  const propertySnapshots = useMemo(() => {
    if (!staffMetrics) return [];
    return staffMetrics.assignedProperties.map((property) => {
      const propUnits = staffMetrics.units
        .filter((u) => u.propertyId === property.id)
        .sort((a, b) => a.code.localeCompare(b.code));
      const occupied = propUnits.filter((u) => u.status === 'occupied').length;
      const vacant = propUnits.filter((u) => u.status === 'vacant').length;
      const maintenance = propUnits.filter(
        (u) => u.status === 'maintenance'
      ).length;
      const rate = propUnits.length > 0 ? (occupied / propUnits.length) * 100 : 0;
      return {
        property,
        units: propUnits,
        occupied,
        vacant,
        maintenance,
        rate,
      };
    });
  }, [staffMetrics]);

  if (!staffMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="No active staff profile found." />
      </Card>
    );
  }

  const {
    staff,
    permissions,
    assignedProperties,
    units,
    occupiedUnitsCount,
    vacantUnitsCount,
    maintenanceUnitsCount,
    occupancyRate,
    pendingSubmissions,
    overdueInvoices,
    concerns,
    openConcernsCount,
    inProgressConcernsCount,
    urgentConcernsCount,
  } = staffMetrics;

  const pendingVerificationTotal = pendingSubmissions.reduce(
    (sum, item) => sum + item.submission.amount,
    0
  );
  const overdueTotal = overdueInvoices.reduce(
    (sum, item) => sum + item.remaining,
    0
  );

  const visibleSubmissions = pendingSubmissions.slice(0, 4);
  const activeConcerns = concerns.filter((c) => c.concern.status !== 'resolved');
  const visibleConcerns = activeConcerns.slice(0, 4);

  const snapshotGridClass =
    propertySnapshots.length <= 1
      ? 'grid-cols-1'
      : propertySnapshots.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  return (
    <div className="space-y-5">
      {/* Band 1: 4-Column Hairline KPI Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
          {/* 1. Assigned buildings */}
          <div className="p-5 sm:border-b sm:border-r sm:border-[var(--border-separator)] xl:border-b-0 xl:border-r-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Assigned buildings
            </div>
            <div className="num mt-2 text-[24px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {assignedProperties.length}{' '}
              {assignedProperties.length === 1 ? 'building' : 'buildings'}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {units.length} units · {formatPercent(occupancyRate)} occupied
            </div>
          </div>

          {/* 2. Pending payment verifications */}
          <div className="p-5 sm:border-b sm:border-[var(--border-separator)] xl:border-b-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Pending payment verifications
            </div>
            <div className="num mt-2 text-[24px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {pendingSubmissions.length}
            </div>
            <div className="num mt-2 text-[13px]">
              {!permissions.recordPayments ? (
                <span className="text-[var(--text-secondary)]">
                  No access · {staff.role} role
                </span>
              ) : pendingSubmissions.length > 0 ? (
                <span className="font-medium text-[var(--status-orange-text)]">
                  {formatPHP(pendingVerificationTotal)} awaiting review
                </span>
              ) : (
                <span className="font-medium text-[var(--status-green-text)]">
                  All submissions verified
                </span>
              )}
            </div>
          </div>

          {/* 3. Open maintenance & concerns */}
          <div className="p-5 sm:border-r sm:border-[var(--border-separator)] xl:border-r-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Open maintenance &amp; concerns
            </div>
            <div className="num mt-2 text-[24px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {openConcernsCount}
            </div>
            <div className="num mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px]">
              <span
                className={
                  urgentConcernsCount > 0
                    ? 'font-medium text-[var(--status-red-text)]'
                    : 'text-[var(--text-secondary)]'
                }
              >
                {urgentConcernsCount} urgent
              </span>
              <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                ·
              </span>
              <span className="text-[var(--text-secondary)]">
                {inProgressConcernsCount} in progress
              </span>
            </div>
          </div>

          {/* 4. Overdue invoices in scope */}
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Overdue invoices in scope
            </div>
            <div className="num mt-2 text-[24px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {overdueInvoices.length}
            </div>
            <div className="num mt-2 text-[13px]">
              {overdueInvoices.length > 0 ? (
                <span className="font-medium text-[var(--status-red-text)]">
                  {formatPHP(overdueTotal)} overdue in assigned buildings
                </span>
              ) : (
                <span className="font-medium text-[var(--status-green-text)]">
                  No overdue balances in scope
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Band 2: 2-Column Balanced Operational Pair */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Left: Pending Payment Verifications Preview */}
        <Card className="flex flex-col">
          <CardHeader
            title="Pending payment verifications"
            subtitle={
              permissions.recordPayments
                ? `${pendingSubmissions.length} awaiting review · ${formatPHP(pendingVerificationTotal)}`
                : 'Restricted for your current staff role'
            }
          />

          <div className="flex-1 px-5 pb-3">
            {!permissions.recordPayments ? (
              <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-canvas)] p-4">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                  <Lock
                    className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                    strokeWidth={1.75}
                  />
                  <span>Payment verification restricted</span>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Your role ({staff.role}) does not include Record Payments
                  permission. Switch to Property Manager or Billing Clerk in the
                  sidebar to verify tenant submissions.
                </p>
              </div>
            ) : visibleSubmissions.length === 0 ? (
              <EmptyState message="No pending online payment submissions in your assigned buildings." />
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {visibleSubmissions.map((item) => (
                  <li
                    key={item.submission.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                          {item.tenant.fullName}
                        </span>
                        <StatusBadge
                          label={item.submission.method}
                          tone="neutral"
                        />
                      </div>
                      <div className="num mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                        {item.property.shortName} · Unit {item.unit.code} · Ref{' '}
                        {item.submission.referenceNo}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="num text-[14px] font-semibold text-[var(--text-primary)]">
                        {formatPHP(item.submission.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          verifyPaymentSubmission({
                            submissionId: item.submission.id,
                            reviewedBy: `${staff.fullName} (${staff.role})`,
                          })
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-[7px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Verify</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-[var(--border-row)] px-5 py-3 text-[13px]">
            <span className="num text-[var(--text-secondary)]">
              {permissions.recordPayments
                ? `Showing ${visibleSubmissions.length} of ${pendingSubmissions.length}`
                : 'Requires Record Payments'}
            </span>
            <Link
              href="/staff-portal/payments"
              className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline"
            >
              <span>Open payment queue</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </Card>

        {/* Right: Active Maintenance & Concerns Preview (with Anonymous Masking) */}
        <Card className="flex flex-col">
          <CardHeader
            title="Active maintenance & concerns"
            subtitle={`${openConcernsCount} open · ${inProgressConcernsCount} in progress in assigned buildings`}
          />

          <div className="flex-1 px-5 pb-3">
            {visibleConcerns.length === 0 ? (
              <EmptyState message="No active maintenance or tenant concerns in your assigned buildings." />
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {visibleConcerns.map((item) => {
                  const identity = maskConcernIdentity(
                    item.concern,
                    item.tenant,
                    item.unit
                  );
                  const statusMeta = CONCERN_STATUS_META[item.concern.status];
                  const priorityColor =
                    item.concern.priority === 'urgent'
                      ? 'bg-[var(--tint-red)]'
                      : item.concern.priority === 'normal'
                        ? 'bg-[var(--tint-orange)]'
                        : 'bg-[var(--text-tertiary)]';

                  const rowContent = (
                    <>
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          aria-label={`${item.concern.priority} priority`}
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${priorityColor}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                              {item.concern.title}
                            </span>
                            {identity.isAnonymous && (
                              <StatusBadge label="Anonymous" tone="blue" />
                            )}
                          </div>
                          <div className="mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                            {item.property.shortName} · {identity.unitLabel} ·{' '}
                            {identity.reporterLabel} · {item.concern.category}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                        />
                        <span className="num text-[13px] text-[var(--text-secondary)]">
                          {formatRelativeAge(
                            item.concern.createdAt,
                            state.referenceDate
                          )}
                        </span>
                      </div>
                    </>
                  );

                  return (
                    <li key={item.concern.id}>
                      {permissions.resolveConcerns ? (
                        <button
                          type="button"
                          onClick={() =>
                            openSheet({
                              type: 'concern-inspector',
                              concernId: item.concern.id,
                            })
                          }
                          className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-surface-secondary)] -mx-2 px-2 rounded-[8px] transition-colors cursor-pointer"
                        >
                          {rowContent}
                        </button>
                      ) : (
                        <div className="flex w-full items-center justify-between gap-3 py-3">
                          {rowContent}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-[var(--border-row)] px-5 py-3 text-[13px]">
            <span className="num text-[var(--text-secondary)]">
              Showing {visibleConcerns.length} of {activeConcerns.length}
              {!permissions.resolveConcerns ? ' · View-only' : ''}
            </span>
            <Link
              href="/staff-portal/maintenance"
              className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline"
            >
              <span>Manage maintenance</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </Card>
      </div>

      {/* Band 3: Assigned Properties Snapshot */}
      <Card>
        <CardHeader
          title="Assigned properties snapshot"
          subtitle={`${occupiedUnitsCount} occupied · ${vacantUnitsCount} vacant · ${maintenanceUnitsCount} maintenance — select any unit to inspect`}
          action={
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--unit-occupied-border)] bg-[var(--unit-occupied-bg)]" />
                Occupied
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--unit-vacant-border)] bg-[var(--unit-vacant-bg)]" />
                Vacant
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--unit-maint-border)] bg-[var(--unit-maint-bg)]" />
                Maintenance
              </span>
            </div>
          }
        />

        <div className="border-t border-[var(--border-row)] p-5">
          {propertySnapshots.length === 0 ? (
            <EmptyState message="No buildings are currently assigned to this staff account." />
          ) : (
            <div className={`grid gap-4 ${snapshotGridClass}`}>
              {propertySnapshots.map((group) => (
                <div
                  key={group.property.id}
                  className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-canvas)] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                        {group.property.name}
                      </h3>
                      <p className="text-[13px] text-[var(--text-secondary)] truncate">
                        {group.property.city} · {group.units.length} units
                      </p>
                    </div>
                    <span className="num shrink-0 text-[13px] font-semibold text-[var(--text-primary)]">
                      {group.occupied}/{group.units.length} (
                      {formatPercent(group.rate)})
                    </span>
                  </div>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]"
                    role="progressbar"
                    aria-label={`${group.property.name} occupancy`}
                    aria-valuenow={Math.round(group.rate)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--tint-blue)] transition-[width] duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, group.rate))}%`,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                    {group.units.map((unit) => (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() =>
                          openSheet({ type: 'unit-inspector', unitId: unit.id })
                        }
                        title={`${group.property.shortName} Unit ${unit.code} · ${unit.type} · ${formatPHP(unit.monthlyRent)} · ${unit.status}`}
                        aria-label={`${group.property.name} Unit ${unit.code}, ${unit.status}, ${formatPHP(unit.monthlyRent)} per month`}
                        className={`num flex h-8 items-center justify-center rounded-[6px] border text-[13px] font-medium transition-opacity hover:opacity-80 cursor-pointer ${UNIT_STYLE[unit.status]}`}
                      >
                        {unit.code}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
