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
  const outstanding = Math.max(0, expected - primaryRevenue);
  const rate = isMonthly ? metrics.monthlyCollectionRate : metrics.annualCollectionRate;

  return (
    <div className="grid gap-3 md:grid-cols-[minmax(max-content,1.45fr)_3fr]">
      <div className="brand-panel rounded-[14px] px-5 py-5">
        <h2 className="text-[15px] font-medium">
          Total revenue <span className="text-white/90">&middot; {isMonthly ? formatMonthLabel(metrics.currentBillingMonth) : metrics.currentYear}</span>
        </h2>
        <div className="num mt-1 text-[clamp(32px,4vw,42px)] font-semibold leading-tight tracking-[-0.045em]">
          {formatPHP(primaryRevenue)}
        </div>
        <p className="num mt-2 text-[13px] text-white/90">
          of {formatPHP(expected)} billed
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-2 sm:gap-3 max-[370px]:grid-cols-1">
        {[
          ['Outstanding', formatPHP(outstanding)],
          ['Collection rate', formatPercent(rate)],
          ['Net profit', formatPHP(netProfit)],
        ].map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col justify-center max-[370px]:flex-row max-[370px]:items-center max-[370px]:justify-between max-[370px]:py-2 rounded-[14px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-2.5 py-4 sm:px-3 xl:px-5">
            <dt className="text-[13px] text-[var(--text-secondary)]">
              {label === 'Collection rate' ? (
                <><span className="sm:hidden">Collected</span><span className="hidden sm:inline">{label}</span></>
              ) : label}
            </dt>
            <dd className="num mt-1 max-[370px]:mt-0 break-words text-[clamp(13px,3.55vw,19px)] md:text-[17px] font-semibold tracking-tight xl:text-[24px]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
