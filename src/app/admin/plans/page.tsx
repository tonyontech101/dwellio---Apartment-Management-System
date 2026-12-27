'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { formatPercent, formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';

export default function AdminPlansPage() {
  const { adminMetrics } = useDwellio();

  const totalCapacitySlots = adminMetrics.planBreakdown.reduce(
    (sum, row) => sum + row.clientCount * row.plan.maxTenants,
    0
  );
  const platformUtilizationPct =
    totalCapacitySlots > 0
      ? (adminMetrics.totalPlatformTenants / totalCapacitySlots) * 100
      : 0;

  return (
    <div className="space-y-5">
      {/* 4 Balanced Equal-Height Tier Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {adminMetrics.planBreakdown.map((row) => {
          const { plan } = row;
          const tierSlotCapacity = row.clientCount * plan.maxTenants;
          const tierUtilizationPct =
            tierSlotCapacity > 0
              ? (row.activeTenants / tierSlotCapacity) * 100
              : 0;

          return (
            <Card key={plan.id} className="flex h-full flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                  {plan.name}
                </h2>
                <StatusBadge
                  label={`${row.activeClientCount} active`}
                  tone={row.activeClientCount > 0 ? 'blue' : 'neutral'}
                />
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
                Up to {plan.maxTenants} active tenants
              </div>

              <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {plan.tagline}
              </p>

              {/* Tier Live Revenue & Usage Snapshot */}
              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-canvas)] p-3">
                <div>
                  <dt className="text-[13px] text-[var(--text-secondary)]">
                    Tier MRR
                  </dt>
                  <dd className="num mt-0.5 text-[15px] font-semibold text-[var(--text-primary)]">
                    {formatPHP(row.mrr)}
                  </dd>
                  <dd className="num text-[13px] text-[var(--text-secondary)]">
                    {formatPercent(row.mrrSharePercent)} share
                  </dd>
                </div>

                <div>
                  <dt className="text-[13px] text-[var(--text-secondary)]">
                    Tenants
                  </dt>
                  <dd className="num mt-0.5 text-[15px] font-semibold text-[var(--text-primary)]">
                    {row.activeTenants}
                  </dd>
                  <dd className="num text-[13px] text-[var(--text-secondary)]">
                    {row.clientCount}{' '}
                    {row.clientCount === 1 ? 'org' : 'orgs'} total
                  </dd>
                </div>
              </dl>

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

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-row)] pt-3.5 text-[13px]">
                <span className="text-[var(--text-secondary)]">
                  Seat utilization
                </span>
                <span className="num font-medium text-[var(--text-primary)]">
                  {formatPercent(tierUtilizationPct)}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Tier Comparison & Revenue Reconciliation Table */}
      <Card>
        <CardHeader
          title="Tier comparison & revenue reconciliation"
          subtitle={`Reconciles ${adminMetrics.totalClientsCount} subscribed organizations and ${formatPHP(adminMetrics.activeMRR)} active MRR`}
          action={
            <Link
              href="/admin/clients"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
            >
              <span>Manage client plans</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          }
        />

        <div className="overflow-x-auto border-t border-[var(--border-row)]">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                <th scope="col" className="py-2.5 pl-5 pr-3">
                  Plan tier
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Monthly price
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Total orgs
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Active orgs
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Managed tenants
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Tier MRR
                </th>
                <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                  MRR share
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-row)]">
              {adminMetrics.planBreakdown.map((row) => (
                <tr
                  key={row.plan.id}
                  className="hover:bg-[var(--bg-surface-secondary)] transition-colors"
                >
                  <td className="py-3 pl-5 pr-3">
                    <div className="font-medium text-[var(--text-primary)]">
                      {row.plan.name}
                    </div>
                    <div className="num text-[13px] text-[var(--text-secondary)]">
                      Up to {row.plan.maxTenants} tenants
                    </div>
                  </td>
                  <td className="num py-3 px-3 text-right text-[var(--text-secondary)]">
                    {formatPHP(row.plan.monthlyPrice)}
                  </td>
                  <td className="num py-3 px-3 text-right text-[var(--text-primary)]">
                    {row.clientCount}
                  </td>
                  <td className="num py-3 px-3 text-right text-[var(--text-primary)]">
                    {row.activeClientCount}
                  </td>
                  <td className="num py-3 px-3 text-right text-[var(--text-primary)]">
                    {row.activeTenants}
                  </td>
                  <td className="num py-3 px-3 text-right font-medium text-[var(--text-primary)]">
                    {formatPHP(row.mrr)}
                  </td>
                  <td className="num py-3 pl-3 pr-5 text-right text-[var(--text-secondary)]">
                    {formatPercent(row.mrrSharePercent)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-[var(--border-separator)] bg-[var(--bg-canvas)] font-semibold text-[var(--text-primary)]">
                <td className="py-3 pl-5 pr-3">Total reconciled</td>
                <td className="num py-3 px-3 text-right text-[var(--text-secondary)]">
                  —
                </td>
                <td className="num py-3 px-3 text-right">
                  {adminMetrics.totalClientsCount}
                </td>
                <td className="num py-3 px-3 text-right">
                  {adminMetrics.activeClientsCount}
                </td>
                <td className="num py-3 px-3 text-right">
                  {adminMetrics.totalPlatformTenants}
                </td>
                <td className="num py-3 px-3 text-right">
                  {formatPHP(adminMetrics.activeMRR)}
                </td>
                <td className="num py-3 pl-3 pr-5 text-right">
                  {adminMetrics.activeMRR > 0 ? '100.0%' : '0.0%'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="num flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-row)] px-5 py-3 text-[13px] text-[var(--text-secondary)]">
          <span>
            Projected ARR:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {formatPHP(adminMetrics.projectedARR)}
            </strong>{' '}
            · At-risk MRR (past due):{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {formatPHP(adminMetrics.atRiskMRR)}
            </strong>
          </span>
          <span>
            Platform tenant seat utilization:{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {formatPercent(platformUtilizationPct)}
            </strong>
          </span>
        </div>
      </Card>
    </div>
  );
}
