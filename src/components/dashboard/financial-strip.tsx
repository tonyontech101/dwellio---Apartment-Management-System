'use client';

import React from 'react';
import { formatMonthLabel, formatPercent, formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { Card } from '@/components/ui/card';

export function FinancialStrip() {
  const { metrics, financialMetrics, period } = useDwellio();

  const isMonthly = period === 'monthly';
  const primaryRevenue = isMonthly
    ? metrics.monthlyCollectedIncome
    : metrics.annualCollectedIncome;
  const netProfit = isMonthly
    ? financialMetrics.monthlyNetProfit
    : financialMetrics.annualNetProfit;
  const secondaryRevenueLabel = isMonthly
    ? `Annual: ${formatPHP(metrics.annualCollectedIncome)}`
    : `${formatMonthLabel(metrics.currentBillingMonth)}: ${formatPHP(metrics.monthlyCollectedIncome)}`;

  const expectedIncome = isMonthly
    ? metrics.monthlyExpectedIncome
    : metrics.annualExpectedIncome;
  const collectedIncome = isMonthly
    ? metrics.monthlyCollectedIncome
    : metrics.annualCollectedIncome;
  const collectionRate = isMonthly
    ? metrics.monthlyCollectionRate
    : metrics.annualCollectionRate;
  const collectionGap = Math.max(0, expectedIncome - collectedIncome);

  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
        {/* 1. Total Monthly / Annual Revenue (Lead figure) */}
        <div className="p-5 sm:border-b sm:border-r sm:border-[var(--border-separator)] xl:border-b-0 xl:border-r-0">
          <div className="text-[13px] font-medium text-[var(--text-secondary)]">
            {isMonthly
              ? `Total monthly revenue (${formatMonthLabel(metrics.currentBillingMonth)})`
              : `Total annual revenue (${metrics.currentYear})`}
          </div>
          <div className="num mt-2 text-[28px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
            {formatPHP(primaryRevenue)}
          </div>
          <div className="num mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-[var(--text-secondary)]">
            <span>
              Net profit:{' '}
              <span
                className={`font-medium ${
                  netProfit >= 0
                    ? 'text-[var(--status-green-text)]'
                    : 'text-[var(--status-red-text)]'
                }`}
              >
                {formatPHP(netProfit)}
              </span>
            </span>
            <span aria-hidden="true" className="text-[var(--text-tertiary)]">
              ·
            </span>
            <span>{secondaryRevenueLabel}</span>
          </div>
        </div>

        {/* 2. Expected vs Collected Rental Income */}
        <div className="p-5 sm:border-b sm:border-[var(--border-separator)] xl:border-b-0">
          <div className="text-[13px] font-medium text-[var(--text-secondary)]">
            Expected vs. collected ({isMonthly ? 'Dec' : metrics.currentYear})
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="num text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {formatPercent(collectionRate)}
            </span>
            <span className="num text-[13px] text-[var(--text-secondary)]">
              of {formatPHP(expectedIncome)}
            </span>
          </div>
          <div
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]"
            role="progressbar"
            aria-label="Rent collection progress"
            aria-valuenow={Math.round(collectionRate)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-[var(--tint-blue)] transition-[width] duration-300"
              style={{ width: `${Math.min(100, Math.max(0, collectionRate))}%` }}
            />
          </div>
          <div className="num mt-1.5 text-[13px] text-[var(--text-secondary)]">
            {collectionGap > 0
              ? `${formatPHP(collectionGap)} uncollected`
              : '100% collected for period'}
          </div>
        </div>

        {/* 3. Pending & Overdue Payments */}
        <div className="p-5 sm:border-r sm:border-[var(--border-separator)] xl:border-r-0">
          <div className="text-[13px] font-medium text-[var(--text-secondary)]">
            Pending &amp; overdue payments
          </div>
          <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
            {formatPHP(metrics.uncollectedTotal)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            {metrics.overdueCount > 0 ? (
              <span className="num font-medium text-[var(--status-red-text)]">
                {metrics.overdueCount} overdue ({formatPHP(metrics.overdueTotal)})
              </span>
            ) : (
              <span className="text-[var(--text-secondary)]">0 overdue</span>
            )}
            <span aria-hidden="true" className="text-[var(--text-tertiary)]">
              ·
            </span>
            {metrics.pendingCount > 0 ? (
              <span className="num font-medium text-[var(--status-orange-text)]">
                {metrics.pendingCount} pending ({formatPHP(metrics.pendingTotal)})
              </span>
            ) : (
              <span className="text-[var(--text-secondary)]">0 pending</span>
            )}
          </div>
        </div>

        {/* 4. Room Occupancy Rate */}
        <div className="p-5">
          <div className="text-[13px] font-medium text-[var(--text-secondary)]">
            Room occupancy rate
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="num text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {formatPercent(metrics.occupancy.rate)}
            </span>
            <span className="num text-[13px] text-[var(--text-secondary)]">
              {metrics.occupancy.occupiedUnits} / {metrics.occupancy.totalUnits} rooms
            </span>
          </div>
          <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
            {metrics.occupancy.vacantUnits} vacant
            {metrics.occupancy.maintenanceUnits > 0
              ? ` · ${metrics.occupancy.maintenanceUnits} maintenance`
              : ' · 0 maintenance'}
          </div>
        </div>
      </div>
    </Card>
  );
}
