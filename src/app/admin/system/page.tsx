'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  EyeOff,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { formatFullDate, formatTimeStamp } from '@/lib/domain/format';
import type { ActivityCategory } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

type CategoryFilter = 'All' | ActivityCategory;
type ActorGroupFilter =
  | 'all'
  | 'Super Admin'
  | 'Owner'
  | 'Staff'
  | 'Tenants'
  | 'Anonymous Resident';

const ACTIVITY_CATEGORIES: CategoryFilter[] = [
  'All',
  'Subscription',
  'Payment',
  'Billing',
  'Expense',
  'Tenant',
  'Property',
  'Concern',
  'Notification',
  'Staff',
];

const CATEGORY_TONE: Record<ActivityCategory, BadgeTone> = {
  Payment: 'green',
  Billing: 'blue',
  Expense: 'orange',
  Tenant: 'blue',
  Property: 'neutral',
  Concern: 'red',
  Notification: 'blue',
  Staff: 'neutral',
  Subscription: 'green',
};

export default function AdminSystemPage() {
  const { state, adminMetrics, exportBackupJson } = useDwellio();

  const [actorFilter, setActorFilter] = useState<ActorGroupFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const staffNameSet = useMemo(
    () => new Set(state.staff.map((s) => s.fullName)),
    [state.staff]
  );

  const tenantNameSet = useMemo(
    () => new Set(state.tenants.map((t) => t.fullName)),
    [state.tenants]
  );

  const activeStaffCount = useMemo(
    () => state.staff.filter((s) => s.status === 'active').length,
    [state.staff]
  );

  const anonymousConcernsCount = useMemo(
    () => state.concerns.filter((c) => Boolean(c.isAnonymous)).length,
    [state.concerns]
  );

  const sortedLogs = useMemo(
    () =>
      [...state.activityLogs].sort((a, b) =>
        b.timestamp.localeCompare(a.timestamp)
      ),
    [state.activityLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedLogs.filter((entry) => {
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) {
        return false;
      }

      if (actorFilter !== 'all') {
        if (actorFilter === 'Super Admin' && entry.actor !== 'Super Admin') {
          return false;
        }
        if (actorFilter === 'Owner' && entry.actor !== 'Owner') {
          return false;
        }
        if (
          actorFilter === 'Anonymous Resident' &&
          entry.actor !== 'Anonymous Resident'
        ) {
          return false;
        }
        if (actorFilter === 'Staff' && !staffNameSet.has(entry.actor)) {
          return false;
        }
        if (actorFilter === 'Tenants' && !tenantNameSet.has(entry.actor)) {
          return false;
        }
      }

      if (!q) return true;
      const property =
        entry.propertyId && entry.propertyId !== 'all'
          ? propertyById.get(entry.propertyId)
          : undefined;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        (property ? property.name.toLowerCase().includes(q) : false)
      );
    });
  }, [
    sortedLogs,
    categoryFilter,
    actorFilter,
    searchQuery,
    staffNameSet,
    tenantNameSet,
    propertyById,
  ]);

  const handleExportBackup = () => {
    exportBackupJson();
    setBackupNotice(
      `Exported platform JSON snapshot (dwellio-backup-${state.referenceDate}.json).`
    );
  };

  const hasFilters =
    actorFilter !== 'all' ||
    categoryFilter !== 'All' ||
    searchQuery.trim() !== '';

  return (
    <div className="space-y-5">
      {backupNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{backupNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Band 1: 3-Cell Hairline System Summary Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] md:grid-cols-3 md:divide-y-0 md:divide-x">
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Multi-tenant isolation
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
                Active
              </span>
              <StatusBadge label="Enforced" tone="green" dot />
            </div>
            <div className="mt-2 text-[13px] text-[var(--text-secondary)]">
              Owner, Staff, Tenant, and Super Admin portals isolated by route
            </div>
          </div>

          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Storage schema
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              dwellio.store.v3
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              Synced {formatFullDate(state.lastUpdatedAt)} ·{' '}
              {formatTimeStamp(state.lastUpdatedAt)}
            </div>
          </div>

          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Audit events logged
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {state.activityLogs.length}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {adminMetrics.totalClientsCount} client workspaces ·{' '}
              {adminMetrics.capacityAlerts.length} near plan capacity
            </div>
          </div>
        </div>
      </Card>

      {/* Band 2: Data Security & Backup Controls */}
      <Card>
        <CardHeader
          title="Data security & backup controls"
          subtitle="Authority separation guarantees, RBAC enforcement, anonymous privacy masking, and full platform JSON export"
          action={
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Export Platform JSON Backup</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 divide-y divide-[var(--border-row)] border-t border-[var(--border-row)] lg:grid-cols-3 lg:divide-y-0 lg:divide-x">
          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[var(--tint-blue)]"
                  strokeWidth={1.75}
                />
                <span>Portal route separation</span>
              </div>
              <StatusBadge label="4 portals" tone="green" />
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Dedicated namespaces isolate Owner (/owner), Staff (/staff-portal),
              Resident (/tenant), and Super Admin (/admin) operations with scoped
              selectors and zero cross-tenant leakage.
            </p>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                <Lock
                  className="h-4 w-4 shrink-0 text-[var(--tint-blue)]"
                  strokeWidth={1.75}
                />
                <span>RBAC permission enforcement</span>
              </div>
              <StatusBadge label={`${activeStaffCount} active staff`} tone="blue" />
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Staff actions strictly filter to assignedPropertyIds and check
              per-role StaffPermissions before allowing payment verification,
              maintenance updates, or building notices.
            </p>
          </div>

          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                <EyeOff
                  className="h-4 w-4 shrink-0 text-[var(--tint-blue)]"
                  strokeWidth={1.75}
                />
                <span>Anonymous concern masking</span>
              </div>
              <StatusBadge
                label={`${anonymousConcernsCount} masked`}
                tone="green"
              />
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Concerns submitted anonymously automatically mask reporter name
              and unit number in Owner and Staff consoles while keeping building
              attribution intact for timely resolution.
            </p>
          </div>
        </div>
      </Card>

      {/* Band 3: Platform Activity & Audit Feed */}
      <Card>
        <CardHeader
          title="Platform activity & audit feed"
          subtitle={`${filteredLogs.length} of ${state.activityLogs.length} chronological audit events across Owner, Staff, Tenants, and Super Admin`}
        />

        {/* Audit Feed Filter Bar */}
        <div className="border-t border-[var(--border-row)] px-5 py-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={actorFilter}
              onChange={(e) =>
                setActorFilter(e.target.value as ActorGroupFilter)
              }
              aria-label="Filter audit feed by actor"
              className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <option value="all">All actors</option>
              <option value="Super Admin">Super Admin</option>
              <option value="Owner">Owner</option>
              <option value="Staff">Staff</option>
              <option value="Tenants">Tenants</option>
              <option value="Anonymous Resident">Anonymous Resident</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as CategoryFilter)
              }
              aria-label="Filter audit feed by category"
              className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
            >
              {ACTIVITY_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category === 'All' ? 'All categories' : category}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search action, detail, or actor..."
              aria-label="Search platform audit logs"
              className="h-9 w-full sm:w-64 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] pl-8 pr-3 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        </div>

        {/* Chronological Log Rows */}
        <div className="border-t border-[var(--border-row)] px-5 py-2">
          {filteredLogs.length === 0 ? (
            <div className="py-4">
              <EmptyState
                message="No audit events match the active filters."
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActorFilter('all');
                        setCategoryFilter('All');
                        setSearchQuery('');
                      }}
                      className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                    >
                      Clear filters
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-row)]">
              {filteredLogs.map((entry) => {
                const property =
                  entry.propertyId && entry.propertyId !== 'all'
                    ? propertyById.get(entry.propertyId) ?? null
                    : null;

                return (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={entry.category}
                          tone={CATEGORY_TONE[entry.category]}
                        />
                        <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                          {entry.action}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {entry.detail}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--text-secondary)] sm:flex-col sm:items-end sm:text-right shrink-0">
                      <span className="num">
                        {formatFullDate(entry.timestamp)} ·{' '}
                        {formatTimeStamp(entry.timestamp)}
                      </span>
                      <span>
                        {entry.actor}
                        {property ? ` · ${property.shortName}` : ' · Platform'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
