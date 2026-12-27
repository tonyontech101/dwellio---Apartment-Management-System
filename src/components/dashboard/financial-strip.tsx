'use client';

import React from 'react';
import { formatMonthLabel, formatPercent, formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';

export function FinancialStrip() {
  const { metrics, financialMetrics, period } = useDwellio();

  const isMonthly = period === 'monthly';
  const primaryRevenue = isMonthly
    ? metrics.monthlyCollectedIncome
    : metrics.annualCollectedIncome;
  const netProfit = isMonthly
    ? financialMetrics.monthlyNetProfit
    : financialMetrics.annualNetProfit;
  const expected = isMonthly ? metrics.monthlyExpectedIncome : metrics.annualExpectedIncome;
  const rate = isMonthly ? metrics.monthlyCollectionRate : metrics.annualCollectionRate;

  return (
    <div className="flex flex-wrap items-center justify-between gap-5">
      <div>
        <h2 className="text-[15px] font-medium">
          Total revenue <span className="text-[var(--text-secondary)]">&middot; {isMonthly ? formatMonthLabel(metrics.currentBillingMonth) : metrics.currentYear}</span>
        </h2>
        <div className="num mt-1 text-[clamp(32px,4vw,42px)] font-semibold leading-tight tracking-[-0.045em]">
          {formatPHP(primaryRevenue)}
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-3 sm:gap-x-10">
        {[
          ['Expected', formatPHP(expected)],
          ['Collected', formatPercent(rate)],
          ['Net profit', formatPHP(netProfit)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-[var(--text-secondary)]">{label}</dt>
            <dd className="num mt-1 text-[16px] font-semibold sm:text-[19px]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
