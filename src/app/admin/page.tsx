'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatPercent, formatPHP } from '@/lib/domain/format';
import { getPlanById } from '@/lib/domain/plans';
import type { ClientAccountStatus, SubscriptionPlanId } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const CLIENT_STATUS_META: Record<
  ClientAccountStatus,
  { label: string; tone: BadgeTone }
> = {
  active: { label: 'Active', tone: 'green' },
  trial: { label: 'Trial', tone: 'blue' },
  past_due: { label: 'Past due', tone: 'red' },
  suspended: { label: 'Suspended', tone: 'neutral' },
};

const PLAN_BAR_CLASS: Record<SubscriptionPlanId, string> = {
  business: 'bg-[var(--tint-blue)]',
  professional: 'bg-[var(--chart-collected)]',
  starter: 'bg-[var(--tint-green)]',
  free: 'bg-[var(--text-tertiary)]',
};

export default function AdminOverviewPage() {
  const { adminMetrics } = useDwellio();

  const orderedPlans = [...adminMetrics.planBreakdown].reverse();

  return (
    <div className="space-y-5">
      {/* Band 1: 4-Column Apple Hairline KPI Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
          {/* 1. Monthly Recurring Revenue */}
          <div className="p-5 sm:border-b sm:border-r sm:border-[var(--border-separator)] xl:border-b-0 xl:border-r-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Monthly recurring revenue
            </div>
            <div className="num mt-2 text-[28px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {formatPHP(adminMetrics.activeMRR)}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              Projected ARR: {formatPHP(adminMetrics.projectedARR)}
            </div>
          </div>

          {/* 2. Subscribed Client Orgs */}
          <div className="p-5 sm:border-b sm:border-[var(--border-separator)] xl:border-b-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Subscribed client orgs
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {adminMetrics.activeClientsCount} / {adminMetrics.totalClientsCount}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {adminMetrics.trialClientsCount} trial ·{' '}
              {adminMetrics.pastDueClientsCount} past due ·{' '}
              {adminMetrics.suspendedClientsCount} suspended
            </div>
          </div>

          {/* 3. Platform Managed Tenants */}
          <div className="p-5 sm:border-r sm:border-[var(--border-separator)] xl:border-r-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Platform managed tenants
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {adminMetrics.totalPlatformTenants}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              Across {adminMetrics.totalPlatformProperties} buildings ·{' '}
              {adminMetrics.totalPlatformUnits} units
            </div>
          </div>

          {/* 4. At-Risk MRR */}
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              At-risk MRR
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {formatPHP(adminMetrics.atRiskMRR)}
            </div>
            <div className="num mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px]">
              <span
                className={
                  adminMetrics.pastDueClientsCount > 0
                    ? 'font-medium text-[var(--status-red-text)]'
                    : 'text-[var(--text-secondary)]'
                }
              >
                {adminMetrics.pastDueClientsCount}{' '}
                {adminMetrics.pastDueClientsCount === 1
                  ? 'past-due account'
                  : 'past-due accounts'}
              </span>
              <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                ·
              </span>
              <span
                className={
                  adminMetrics.capacityAlerts.length > 0
                    ? 'font-medium text-[var(--status-orange-text)]'
                    : 'text-[var(--text-secondary)]'
                }
              >
                {adminMetrics.capacityAlerts.length} near limit
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Band 2: Plan Revenue Breakdown + Capacity Alerts (Balanced 12-Col Split) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-stretch">
        {/* Left: Revenue & Adoption by Subscription Plan */}
        <Card className="flex h-full flex-col xl:col-span-7">
          <CardHeader
            title="Revenue & adoption by subscription plan"
            subtitle="Active MRR contribution, subscriber count, and managed tenants across all 4 SaaS tiers"
            action={
              <Link
                href="/admin/plans"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
              >
                <span>View plans</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            }
          />

          <div className="flex-1 border-t border-[var(--border-row)] px-5 py-4 space-y-4">
            {orderedPlans.map((row) => {
              const barPercent =
                row.mrrSharePercent > 0
                  ? Math.max(4, Math.min(100, row.mrrSharePercent))
                  : 0;

              return (
                <div key={row.plan.id} className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {row.plan.name}
                      </span>
                      <span className="num text-[13px] text-[var(--text-secondary)]">
                        {formatPHP(row.plan.monthlyPrice)}/mo · up to{' '}
                        {row.plan.maxTenants} tenants
                      </span>
                    </div>

                    <div className="num flex items-baseline gap-2 shrink-0">
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {formatPHP(row.mrr)}
                      </span>
                      <span className="text-[13px] text-[var(--text-secondary)]">
                        {formatPercent(row.mrrSharePercent)}
                      </span>
                    </div>
                  </div>

                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]"
                    role="progressbar"
                    aria-label={`${row.plan.name} MRR share`}
                    aria-valuenow={Math.round(row.mrrSharePercent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${PLAN_BAR_CLASS[row.plan.id]}`}
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>

                  <div className="num flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
                    <span>
                      {row.activeClientCount} active of {row.clientCount}{' '}
                      {row.clientCount === 1 ? 'organization' : 'organizations'}
                    </span>
                    <span>
                      {row.activeTenants}{' '}
                      {row.activeTenants === 1 ? 'tenant' : 'tenants'} managed
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-row)] px-5 py-3.5">
            <div className="text-[13px] text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">
                Total active MRR reconciled
              </span>{' '}
              <span className="num">
                · {adminMetrics.activeClientsCount} active of{' '}
                {adminMetrics.totalClientsCount} orgs
              </span>
            </div>
            <div className="num text-[15px] font-semibold text-[var(--text-primary)]">
              {formatPHP(adminMetrics.activeMRR)} / mo
            </div>
          </div>
        </Card>

        {/* Right: Tenant Capacity Alerts & Upgrade Leads */}
        <Card className="flex h-full flex-col xl:col-span-5">
          <CardHeader
            title="Tenant capacity alerts & upgrade leads"
            subtitle="Organizations at or above 85% of their plan tenant limit"
            action={
              <StatusBadge
                label={`${adminMetrics.capacityAlerts.length} near limit`}
                tone={adminMetrics.capacityAlerts.length > 0 ? 'orange' : 'green'}
              />
            }
          />

          <div className="flex-1 border-t border-[var(--border-row)] px-5 py-2">
            {adminMetrics.capacityAlerts.length === 0 ? (
              <div className="py-4">
                <EmptyState message="All active organizations currently have healthy tenant headroom below 85%." />
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {adminMetrics.capacityAlerts.map((alert) => {
                  const atLimit = alert.usagePercent >= 100;
                  const statusMeta = CLIENT_STATUS_META[alert.client.status];
                  return (
                    <li key={alert.client.id} className="py-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                            {alert.client.organizationName}
                          </div>
                          <div className="text-[13px] text-[var(--text-secondary)] truncate">
                            {alert.plan.name} · {alert.client.city}
                          </div>
                        </div>
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                          dot
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="num flex items-center justify-between gap-2 text-[13px]">
                          <span className="font-medium text-[var(--text-primary)]">
                            {alert.client.activeTenants} / {alert.plan.maxTenants}{' '}
                            tenants
                          </span>
                          <span
                            className={`font-semibold ${
                              atLimit
                                ? 'text-[var(--status-red-text)]'
                                : 'text-[var(--status-orange-text)]'
                            }`}
                          >
                            {formatPercent(alert.usagePercent)}
                          </span>
                        </div>

                        <div
                          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]"
                          role="progressbar"
                          aria-label={`${alert.client.organizationName} tenant capacity`}
                          aria-valuenow={Math.round(alert.usagePercent)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              atLimit
                                ? 'bg-[var(--tint-red)]'
                                : 'bg-[var(--tint-orange)]'
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(0, alert.usagePercent))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="num text-[var(--text-secondary)]">
                          {alert.remainingSlots === 0
                            ? '0 slots remaining · upgrade ready'
                            : `${alert.remainingSlots} ${
                                alert.remainingSlots === 1 ? 'slot' : 'slots'
                              } remaining`}
                        </span>
                        <Link
                          href="/admin/clients"
                          className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
                        >
                          <span>Manage</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-row)] px-5 py-3.5 text-[13px]">
            <span className="num text-[var(--text-secondary)]">
              Monitoring {adminMetrics.totalClientsCount} client workspaces
            </span>
            <Link
              href="/admin/clients"
              className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
            >
              <span>All clients</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </Card>
      </div>

      {/* Band 3: Subscribed Client Organizations Snapshot */}
      <Card>
        <CardHeader
          title="Subscribed client organizations"
          subtitle={`${adminMetrics.totalClientsCount} onboarded apartment operators · live workspace metrics synchronized`}
          action={
            <Link
              href="/admin/clients"
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors whitespace-nowrap"
            >
              <span>Manage clients</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          }
        />

        <div className="border-t border-[var(--border-row)]">
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                  <th scope="col" className="py-2.5 pl-5 pr-3">
                    Organization
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Owner
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    City
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Plan
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    Tenant usage
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    Monthly fee
                  </th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)]">
                {adminMetrics.clients.map((client) => {
                  const plan = getPlanById(client.planId);
                  const statusMeta = CLIENT_STATUS_META[client.status];
                  const usagePct =
                    plan.maxTenants > 0
                      ? (client.activeTenants / plan.maxTenants) * 100
                      : 0;

                  return (
                    <tr
                      key={client.id}
                      className="hover:bg-[var(--bg-surface-secondary)] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href="/admin/clients"
                            className="text-[14px] font-medium text-[var(--text-primary)] hover:text-[var(--tint-blue-text)] transition-colors"
                          >
                            {client.organizationName}
                          </Link>
                          {client.isPrimaryWorkspace && (
                            <StatusBadge label="Live workspace" tone="blue" />
                          )}
                        </div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          {client.propertyCount}{' '}
                          {client.propertyCount === 1 ? 'building' : 'buildings'}{' '}
                          · {client.unitCount} units
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[var(--text-primary)]">
                          {client.ownerName}
                        </div>
                        <div className="text-[13px] text-[var(--text-secondary)]">
                          {client.ownerEmail}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-primary)]">
                        {client.city}
                      </td>
                      <td className="py-3 px-3 font-medium text-[var(--text-primary)]">
                        {plan.name}
                      </td>
                      <td className="num py-3 px-3 text-right">
                        <div className="font-medium text-[var(--text-primary)]">
                          {client.activeTenants} / {plan.maxTenants}
                        </div>
                        <div
                          className={`text-[13px] ${
                            usagePct >= 100
                              ? 'text-[var(--status-red-text)]'
                              : usagePct >= 85
                                ? 'text-[var(--status-orange-text)]'
                                : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {formatPercent(usagePct)}
                        </div>
                      </td>
                      <td className="num py-3 px-3 text-right font-medium text-[var(--text-primary)]">
                        {formatPHP(plan.monthlyPrice)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                          dot
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked List */}
          <ul className="divide-y divide-[var(--border-row)] md:hidden">
            {adminMetrics.clients.map((client) => {
              const plan = getPlanById(client.planId);
              const statusMeta = CLIENT_STATUS_META[client.status];
              return (
                <li key={client.id} className="px-5 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href="/admin/clients"
                          className="text-[14px] font-semibold text-[var(--text-primary)] hover:text-[var(--tint-blue-text)]"
                        >
                          {client.organizationName}
                        </Link>
                        {client.isPrimaryWorkspace && (
                          <StatusBadge label="Live workspace" tone="blue" />
                        )}
                      </div>
                      <div className="text-[13px] text-[var(--text-secondary)]">
                        {client.ownerName} · {client.city}
                      </div>
                    </div>
                    <StatusBadge
                      label={statusMeta.label}
                      tone={statusMeta.tone}
                      dot
                    />
                  </div>

                  <div className="num flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
                    <span>
                      {plan.name} · {formatPHP(plan.monthlyPrice)}/mo
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {client.activeTenants} / {plan.maxTenants} tenants
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </Card>
    </div>
  );
}
