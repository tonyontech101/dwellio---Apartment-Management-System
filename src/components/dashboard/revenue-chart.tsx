'use client';

import React, { useMemo, useState } from 'react';
import {
  formatMonthLabel,
  formatPercent,
  formatPHP,
  formatPHPCompact,
} from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { Card, CardHeader } from '@/components/ui/card';

function computeNiceCeiling(maxValue: number): number {
  if (maxValue <= 0) return 100_000;
  const step = maxValue > 500_000 ? 200_000 : maxValue > 200_000 ? 100_000 : 50_000;
  return Math.ceil((maxValue * 1.12) / step) * step;
}

export function RevenueChart() {
  const { metrics, setScope } = useDwellio();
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

  // SVG layout geometry
  const width = 680;
  const height = 248;
  const padLeft = 56;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / 12;
  const barW = 14;
  const pairGap = 3;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Expected vs. collected rental income"
        subtitle={`${metrics.currentYear} monthly performance · select a month to inspect`}
        action={
          <div className="flex items-center gap-3.5 text-[13px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-[2px] bg-[var(--chart-expected)]"
              />
              Expected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-[2px] bg-[var(--chart-collected)]"
              />
              Collected
            </span>
          </div>
        }
      />

      {/* Active month readout strip */}
      {activePoint && (
        <div className="mx-5 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[var(--bg-surface-secondary)] px-3.5 py-2 text-[13px]">
          <span className="font-medium text-[var(--text-primary)]">
            {formatMonthLabel(activePoint.billingMonth)}
            {activePoint.isCurrent ? ' (Current)' : ''}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-[var(--text-secondary)]">
              Expected:{' '}
              <strong className="num font-semibold text-[var(--text-primary)]">
                {formatPHP(activePoint.expected)}
              </strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Collected:{' '}
              <strong className="num font-semibold text-[var(--tint-blue-text)]">
                {formatPHP(activePoint.collected)}
              </strong>
            </span>
            <span className="num font-medium text-[var(--text-primary)]">
              {formatPercent(activePoint.collectionRate)}
            </span>
          </div>
        </div>
      )}

      {/* SVG Paired Bar Chart */}
      <div className="px-4 pt-1 pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Monthly expected versus collected rental income for ${metrics.currentYear}`}
          className="h-[244px] w-full select-none"
        >
          {/* Horizontal gridlines & Y ticks */}
          {ticks.map((tickVal) => {
            const y = padTop + plotH - (tickVal / ceiling) * plotH;
            const isBase = tickVal === 0;
            return (
              <g key={tickVal}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                  stroke={isBase ? 'var(--border-control)' : 'var(--chart-grid)'}
                  strokeWidth={isBase ? 1.25 : 1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--text-tertiary)"
                  fontSize="11"
                  className="num"
                >
                  {formatPHPCompact(tickVal)}
                </text>
              </g>
            );
          })}

          {/* 12 Month Groups */}
          {metrics.monthlySeries.map((pt, idx) => {
            const xCenter = padLeft + slotW * idx + slotW / 2;
            const expH = Math.max(0, (pt.expected / ceiling) * plotH);
            const colH = Math.max(0, (pt.collected / ceiling) * plotH);
            const expX = xCenter - barW - pairGap / 2;
            const colX = xCenter + pairGap / 2;
            const isSelected = activePoint?.billingMonth === pt.billingMonth;

            return (
              <g
                key={pt.billingMonth}
                tabIndex={0}
                role="button"
                aria-label={`${formatMonthLabel(pt.billingMonth)}: expected ${formatPHP(pt.expected)}, collected ${formatPHP(pt.collected)} (${formatPercent(pt.collectionRate)})`}
                onMouseEnter={() => setSelectedMonth(pt.billingMonth)}
                onFocus={() => setSelectedMonth(pt.billingMonth)}
                onClick={() => setSelectedMonth(pt.billingMonth)}
                className="cursor-pointer outline-none"
              >
                {/* Selection backdrop band */}
                <rect
                  x={padLeft + slotW * idx + 3}
                  y={padTop}
                  width={slotW - 6}
                  height={plotH}
                  rx={6}
                  fill={isSelected ? 'var(--bg-surface-secondary)' : 'transparent'}
                  opacity={isSelected ? 0.85 : 0}
                />

                {/* Expected bar */}
                <rect
                  x={expX}
                  y={padTop + plotH - expH}
                  width={barW}
                  height={expH}
                  rx={2}
                  fill="var(--chart-expected)"
                />

                {/* Collected bar */}
                <rect
                  x={colX}
                  y={padTop + plotH - colH}
                  width={barW}
                  height={colH}
                  rx={2}
                  fill={
                    pt.isCurrent || isSelected
                      ? 'var(--chart-collected-current)'
                      : 'var(--chart-collected)'
                  }
                />

                {/* X-axis month label */}
                <text
                  x={xCenter}
                  y={height - 8}
                  textAnchor="middle"
                  fill={
                    isSelected || pt.isCurrent
                      ? 'var(--text-primary)'
                      : 'var(--text-tertiary)'
                  }
                  fontSize="11"
                  fontWeight={isSelected || pt.isCurrent ? '600' : '400'}
                >
                  {pt.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Per-Property Dec Collection Breakdown */}
      <div className="grid grid-cols-1 gap-2.5 px-5 pt-2 pb-3 sm:grid-cols-3">
        {metrics.occupancy.byProperty.map((prop) => (
          <button
            key={prop.property.id}
            type="button"
            onClick={() =>
              setScope(
                metrics.scope === prop.property.id ? 'all' : prop.property.id
              )
            }
            className="rounded-[10px] border border-[var(--border-row)] bg-[var(--bg-surface-secondary)] px-3 py-2.5 text-left hover:border-[var(--border-control)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-medium text-[var(--text-primary)] truncate">
                {prop.property.name}
              </span>
              <span className="num font-semibold text-[var(--tint-blue-text)]">
                {formatPercent(prop.collectionRate)}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                className="h-full rounded-full bg-[var(--tint-blue)]"
                style={{ width: `${Math.min(100, Math.max(0, prop.collectionRate))}%` }}
              />
            </div>
            <div className="num mt-1.5 text-[12px] text-[var(--text-secondary)]">
              {formatPHP(prop.monthlyCollected)} of {formatPHP(prop.monthlyExpected)}
            </div>
          </button>
        ))}
      </div>

      {/* Annual reconciliation footer */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-row)] px-5 py-3 text-[13px] text-[var(--text-secondary)]">
        <span className="num">
          {metrics.currentYear} expected:{' '}
          <strong className="font-medium text-[var(--text-primary)]">
            {formatPHP(metrics.annualExpectedIncome)}
          </strong>
        </span>
        <span className="num">
          {metrics.currentYear} collected:{' '}
          <strong className="font-medium text-[var(--text-primary)]">
            {formatPHP(metrics.annualCollectedIncome)}
          </strong>{' '}
          ({formatPercent(metrics.annualCollectionRate)})
        </span>
      </div>
    </Card>
  );
}
