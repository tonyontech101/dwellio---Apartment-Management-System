'use client';

import React, { useMemo, useState } from 'react';
import {
  formatMonthLabel,
  formatPercent,
  formatPHP,
  formatPHPCompact,
} from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { Card } from '@/components/ui/card';
import { FinancialStrip } from './financial-strip';

function computeNiceCeiling(maxValue: number): number {
  if (maxValue <= 0) return 100_000;
  const step = maxValue > 500_000 ? 200_000 : maxValue > 200_000 ? 100_000 : 50_000;
  return Math.ceil((maxValue * 1.12) / step) * step;
}

export function RevenueChart() {
  const { metrics } = useDwellio();
  const [selectedMonth, setSelectedMonth] = useState<string>(metrics.currentBillingMonth);

  const activePoint = useMemo(
    () =>
      metrics.monthlySeries.find((m) => m.billingMonth === selectedMonth) ??
      metrics.monthlySeries[metrics.monthlySeries.length - 1],
    [metrics.monthlySeries, selectedMonth]
  );

  const maxDataVal = useMemo(
    () =>
      metrics.monthlySeries.reduce(
        (max, m) => Math.max(max, m.expected, m.collected),
        0
      ),
    [metrics.monthlySeries]
  );

  const ceiling = computeNiceCeiling(maxDataVal);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(ceiling * r));

  return (
    <Card className="p-4 sm:p-7">
      <FinancialStrip />
      <div className="mt-7 mb-6 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <h3 className="font-medium">Rental income &middot; {metrics.currentYear}</h3>
        <div className="flex gap-4 text-[var(--text-secondary)]">
          <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-[var(--chart-expected)]" />Expected</span>
          <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-[var(--chart-collected)]" />Collected</span>
        </div>
      </div>
      <div role="group" aria-label="Monthly rental income" className="relative ml-11 mb-10 h-[210px] sm:ml-14 sm:h-[270px]">
        {ticks.map((tick) => (
          <div key={tick} style={{ bottom: (tick / ceiling) * 100 + '%' }}
            className="absolute inset-x-0 border-t border-[var(--chart-grid)]">
            <span className="num absolute right-full -translate-y-1/2 pr-2 text-[11px] text-[var(--text-tertiary)] sm:text-xs">
              {formatPHPCompact(tick)}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 grid grid-cols-12">
          {metrics.monthlySeries.map((point) => {
            const selected = point === activePoint;
            const select = () => setSelectedMonth(point.billingMonth);
            return (
              <button
                type="button"
                key={point.billingMonth}
                aria-pressed={selected}
                aria-label={formatMonthLabel(point.billingMonth) + ', expected ' + formatPHP(point.expected) + ', collected ' + formatPHP(point.collected)}
                onMouseEnter={select}
                onClick={select}
                onFocus={select}
                className="relative flex cursor-pointer items-end justify-center gap-[6%] rounded-t-md aria-pressed:bg-[var(--bg-surface-secondary)]"
              >
                <span className="w-[30%] max-w-7 rounded-t-[3px] bg-[var(--chart-expected)]"
                  style={{ height: point.expected / ceiling * 100 + '%' }} />
                <span className="w-[30%] max-w-7 rounded-t-[3px]"
                  style={{
                    height: point.collected / ceiling * 100 + '%',
                    background: selected ? 'var(--chart-collected-current)' : 'var(--chart-collected)',
                  }} />
                <span className="absolute top-full pt-2 text-xs text-[var(--text-secondary)]">
                  <span className="sm:hidden">{point.shortLabel[0]}</span>
                  <span className="hidden sm:inline">{point.shortLabel}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {activePoint && (
        <div className="num flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border-row)] pt-4 text-[13px] text-[var(--text-secondary)]">
          <strong className="font-semibold text-[var(--text-primary)]">{formatMonthLabel(activePoint.billingMonth)}</strong>
          <span>{formatPHP(activePoint.collected)} of {formatPHP(activePoint.expected)}</span>
          <span className="font-medium text-[var(--tint-blue-text)]">{formatPercent(activePoint.collectionRate)} collected</span>
        </div>
      )}
    </Card>
  );
}
