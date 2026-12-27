'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Search } from 'lucide-react';
import {
  formatFullDate,
  formatPercent,
  formatPHP,
  formatTimeStamp,
} from '@/lib/domain/format';
import { SUBSCRIPTION_PLANS } from '@/lib/domain/plans';
import type { ActivityCategory, SubscriptionPlanId } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type AccountTab = 'subscription' | 'logs';
type CategoryFilter = 'All' | ActivityCategory;

const ACTIVITY_CATEGORIES: CategoryFilter[] = [
  'All',
  'Payment',
  'Billing',
  'Expense',
  'Tenant',
  'Property',
  'Concern',
  'Notification',
  'Staff',
  'Subscription',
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

export default function OwnerAccountPage() {
  const {
    state,
    scope,
    activePlan,
    activeTenantsCount,
    changePlan,
    exportBackupJson,
  } = useDwellio();

  const [tab, setTab] = useState<AccountTab>('subscription');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'logs') {
      setTab('logs');
    }
  }, []);

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const usagePct =
    activePlan.maxTenants > 0
      ? (activeTenantsCount / activePlan.maxTenants) * 100
      : 0;

  const progressBarToneClass =
    usagePct >= 100
      ? 'bg-[var(--tint-red)]'
      : usagePct > 85
        ? 'bg-[var(--tint-orange)]'
        : 'bg-[var(--tint-blue)]';

  const remainingSlots = Math.max(0, activePlan.maxTenants - activeTenantsCount);

  const scopedLogs = useMemo(() => {
    return state.activityLogs
      .filter(
        (entry) =>
          scope === 'all' ||
          !entry.propertyId ||
          entry.propertyId === 'all' ||
          entry.propertyId === scope
      )
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [state.activityLogs, scope]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedLogs.filter((entry) => {
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const prop =
        entry.propertyId && entry.propertyId !== 'all'
          ? propertyById.get(entry.propertyId)
          : undefined;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        (prop ? prop.name.toLowerCase().includes(q) : false)
      );
    });
  }, [scopedLogs, categoryFilter, searchQuery, propertyById]);

  const handlePlanChange = (planId: SubscriptionPlanId) => {
    const target = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
    if (!target || target.id === activePlan.id || target.maxTenants < activeTenantsCount) {
      return;
    }
    changePlan({ planId });
    setStatusMessage(
      `Subscription updated to ${target.name} (${formatPHP(target.monthlyPrice)}/mo · up to ${target.maxTenants} active tenants).`
    );
  };

  const handleExportBackup = () => {
    exportBackupJson();
    setStatusMessage(
      `Exported JSON backup (dwellio-backup-${state.referenceDate}.json).`
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<AccountTab>
          ariaLabel="Account sections"
          value={tab}
          onChange={(next) => {
            setTab(next);
            setStatusMessage(null);
          }}
          options={[
            { value: 'subscription', label: 'Subscription' },
            { value: 'logs', label: 'Activity Logs', count: scopedLogs.length },
          ]}
        />
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>{statusMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {tab === 'subscription' ? (
        <div className="space-y-5">
          {/* Active Plan & Capacity Card */}
          <Card className="overflow-hidden">
            <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
              {/* Active Plan Overview */}
              <div className="p-5 lg:col-span-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                    Active subscription
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                      {activePlan.name}
                    </h2>
                    <StatusBadge
                      label={
                        state.subscription.status === 'active'
                          ? 'Active'
                          : 'Past due'
                      }
                      tone={
                        state.subscription.status === 'active' ? 'green' : 'red'
                      }
                      dot
                    />
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="num text-[26px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
                      {formatPHP(activePlan.monthlyPrice)}
                    </span>
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      /mo
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                    {activePlan.tagline}
                  </p>
                </div>

                <dl className="grid grid-cols-1 gap-3 border-t border-[var(--border-row)] pt-3.5 sm:grid-cols-3">
                  <div>
                    <dt className="text-[13px] text-[var(--text-secondary)]">
                      Billing cycle
                    </dt>
                    <dd className="mt-0.5 text-[14px] font-medium text-[var(--text-primary)] capitalize">
                      {state.subscription.billingCycle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-[var(--text-secondary)]">
                      Next renewal
                    </dt>
                    <dd className="num mt-0.5 text-[14px] font-medium text-[var(--text-primary)]">
                      {formatFullDate(state.subscription.renewsAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-[var(--text-secondary)]">
                      Active since
                    </dt>
                    <dd className="num mt-0.5 text-[14px] font-medium text-[var(--text-primary)]">
                      {formatFullDate(state.subscription.startedAt)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Tenant Capacity Usage */}
              <div className="p-5 lg:col-span-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                      Tenant capacity usage
                    </span>
                    <span
                      className={`num text-[13px] font-semibold ${
                        usagePct >= 100
                          ? 'text-[var(--status-red-text)]'
                          : usagePct > 85
                            ? 'text-[var(--status-orange-text)]'
                            : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {formatPercent(usagePct)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-baseline gap-2">
                    <span className="num text-[26px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
                      {activeTenantsCount} / {activePlan.maxTenants}
                    </span>
                    <span className="text-[13px] text-[var(--text-secondary)]">
                      active tenants
                    </span>
                  </div>

                  <div
                    className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]"
                    role="progressbar"
                    aria-label="Tenant capacity usage"
                    aria-valuenow={Math.round(usagePct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${progressBarToneClass}`}
                      style={{
                        width: `${Math.min(100, Math.max(0, usagePct))}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="border-t border-[var(--border-row)] pt-3.5 text-[13px] text-[var(--text-secondary)]">
                  {remainingSlots > 0 ? (
                    <p className="num">
                      <strong className="font-semibold text-[var(--text-primary)]">
                        {remainingSlots}
                      </strong>{' '}
                      tenant {remainingSlots === 1 ? 'slot' : 'slots'} available on{' '}
                      {activePlan.name}. Archived move-outs in Rental History do not
                      count toward active capacity.
                    </p>
                  ) : (
                    <p className="font-medium text-[var(--status-red-text)]">
                      Tenant capacity reached. Upgrade your plan or move out an
                      inactive lease to onboard new tenants.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* 4-Tier SaaS Plans Grid */}
          <div className="space-y-3">
            <div className="px-1">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                Subscription plans
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                Plans scale by active tenant count across all buildings in your portfolio.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isCurrent = plan.id === activePlan.id;
                const exceedsCapacity = plan.maxTenants < activeTenantsCount;
                const overage = activeTenantsCount - plan.maxTenants;
                const isUpgrade = plan.monthlyPrice > activePlan.monthlyPrice;

                return (
                  <Card
                    key={plan.id}
                    className={`flex h-full flex-col p-5 ${
                      isCurrent ? 'border-[var(--tint-blue)]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                        {plan.name}
                      </h3>
                      {isCurrent && <StatusBadge label="Current" tone="blue" />}
                    </div>

                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="num text-[26px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
                        {formatPHP(plan.monthlyPrice)}
                      </span>
                      <span className="text-[13px] text-[var(--text-secondary)]">
                        / month
                      </span>
                    </div>

                    <div className="num mt-1.5 text-[13px] font-medium text-[var(--tint-blue-text)]">
                      Up to {plan.maxTenants} tenants
                    </div>

                    <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {plan.tagline}
                    </p>

                    <div className="my-4 border-t border-[var(--border-row)]" />

                    <ul className="flex-1 space-y-2.5">
                      {plan.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2 text-[13px] leading-snug text-[var(--text-primary)]"
                        >
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--tint-blue)]"
                            strokeWidth={2}
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 flex flex-col gap-2.5 border-t border-[var(--border-row)] pt-4">
                      {isCurrent ? (
                        <>
                          <p className="num md:min-h-[36px] text-[13px] leading-snug text-[var(--text-secondary)]">
                            Active · Renews {formatFullDate(state.subscription.renewsAt)}
                          </p>
                          <button
                            type="button"
                            disabled
                            className="h-9 w-full rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3 text-[13px] font-medium text-[var(--text-secondary)] cursor-default"
                          >
                            Current Plan
                          </button>
                        </>
                      ) : exceedsCapacity ? (
                        <>
                          <p className="num md:min-h-[36px] text-[13px] leading-snug text-[var(--text-secondary)]">
                            Requires &le; {plan.maxTenants} active tenants — move out{' '}
                            {overage} to switch
                          </p>
                          <button
                            type="button"
                            disabled
                            className="h-9 w-full rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3 text-[13px] font-medium text-[var(--text-secondary)] cursor-not-allowed"
                          >
                            Exceeds Plan Limit
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="num md:min-h-[36px] text-[13px] leading-snug text-[var(--text-secondary)]">
                            Fits {activeTenantsCount} active{' '}
                            {activeTenantsCount === 1 ? 'tenant' : 'tenants'} (
                            {plan.maxTenants - activeTenantsCount} slots free)
                          </p>
                          <button
                            type="button"
                            onClick={() => handlePlanChange(plan.id)}
                            className={`h-9 w-full rounded-[8px] px-3 text-[13px] font-medium transition-colors cursor-pointer ${
                              isUpgrade
                                ? 'bg-[var(--tint-blue)] text-white hover:bg-[var(--tint-blue-hover)]'
                                : 'border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)]'
                            }`}
                          >
                            {isUpgrade
                              ? `Upgrade to ${plan.name}`
                              : `Switch to ${plan.name}`}
                          </button>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Activity Logs Filter Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as CategoryFilter)
                }
                aria-label="Filter activity logs by category"
                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
              >
                {ACTIVITY_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category === 'All' ? 'All categories' : category}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search activity logs..."
                  aria-label="Search activity logs"
                  className="h-9 w-full sm:w-64 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] pl-8 pr-3 text-[13px] text-[var(--text-primary)]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Export JSON Backup</span>
            </button>
          </div>

          {/* Activity Logs Card */}
          <Card>
            <CardHeader
              title="Activity & audit log"
              subtitle={`${filteredLogs.length} recorded ${
                filteredLogs.length === 1 ? 'event' : 'events'
              } in current scope`}
            />

            <div className="border-t border-[var(--border-row)] px-5 py-2">
              {filteredLogs.length === 0 ? (
                <div className="py-4">
                  <EmptyState
                    message="No activity log entries match your filter."
                    action={
                      categoryFilter !== 'All' || searchQuery.trim() !== '' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter('All');
                            setSearchQuery('');
                          }}
                          className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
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
                            {property ? ` · ${property.shortName}` : ''}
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
      )}
    </div>
  );
}
