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
  const step =
    maxValue > 500_000
      ? 200_000
      : maxValue > 200_000
        ? 100_000
        : maxValue > 80_000
          ? 40_000
          : 20_000;
  return Math.ceil((maxValue * 1.12) / step) * step;
}

export function CashflowChart() {
  const { financialMetrics } = useDwellio();
  const [selectedMonth, setSelectedMonth] = useState<string>(
    financialMetrics.currentBillingMonth
  );

  const activePoint = useMemo(
    () =>
      financialMetrics.monthlySeries.find(
        (m) => m.billingMonth === selectedMonth
      ) ??
      financialMetrics.monthlySeries[financialMetrics.monthlySeries.length - 1],
    [financialMetrics.monthlySeries, selectedMonth]
  );

  const maxDataVal = useMemo(
    () =>
      financialMetrics.monthlySeries.reduce(
        (max, m) => Math.max(max, m.revenue, m.expenses),
        0
      ),
    [financialMetrics.monthlySeries]
  );

  const ceiling = computeNiceCeiling(maxDataVal);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(ceiling * r));

  // SVG layout geometry
  const width = 680;
  const height = 256;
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
        title="Collected revenue vs. operating expenses"
        subtitle={`${financialMetrics.currentYear} monthly cashflow · select a month to inspect`}
        action={
          <div className="flex items-center gap-3.5 text-[13px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-[2px] bg-[var(--chart-collected)]"
              />
              Collected Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-[2px] bg-[var(--text-tertiary)] opacity-60"
              />
              Operating Expenses
            </span>
          </div>
        }
      />

      {/* Interactive active-month readout strip */}
      {activePoint && (
        <div className="mx-5 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[var(--bg-surface-secondary)] px-3.5 py-2 text-[13px]">
          <span className="font-medium text-[var(--text-primary)]">
            {formatMonthLabel(activePoint.billingMonth)}
            {activePoint.isCurrent ? ' (Current)' : ''}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-[var(--text-secondary)]">
              Revenue:{' '}
              <strong className="num font-semibold text-[var(--tint-blue-text)]">
                {formatPHP(activePoint.revenue)}
              </strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Expenses:{' '}
              <strong className="num font-semibold text-[var(--text-primary)]">
                {formatPHP(activePoint.expenses)}
              </strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Net profit:{' '}
              <strong
                className={`num font-semibold ${
                  activePoint.netProfit >= 0
                    ? 'text-[var(--status-green-text)]'
                    : 'text-[var(--status-red-text)]'
                }`}
              >
                {formatPHP(activePoint.netProfit)}
              </strong>
            </span>
            <span className="text-[var(--text-secondary)]">
              Margin:{' '}
              <strong className="num font-medium text-[var(--text-primary)]">
                {formatPercent(activePoint.profitMargin)}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* SVG Paired Bar Chart */}
      <div className="flex flex-1 items-center px-4 pt-1 pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Monthly collected revenue versus operating expenses for ${financialMetrics.currentYear}`}
          className="h-[256px] w-full select-none"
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
          {financialMetrics.monthlySeries.map((pt, idx) => {
            const xCenter = padLeft + slotW * idx + slotW / 2;
            const revH = Math.max(0, (pt.revenue / ceiling) * plotH);
            const expH = Math.max(0, (pt.expenses / ceiling) * plotH);
            const revX = xCenter - barW - pairGap / 2;
            const expX = xCenter + pairGap / 2;
            const isSelected = activePoint?.billingMonth === pt.billingMonth;

            return (
              <g
                key={pt.billingMonth}
                tabIndex={0}
                role="button"
                aria-label={`${formatMonthLabel(pt.billingMonth)}: revenue ${formatPHP(pt.revenue)}, expenses ${formatPHP(pt.expenses)}, net profit ${formatPHP(pt.netProfit)} (${formatPercent(pt.profitMargin)} margin)`}
                onMouseEnter={() => setSelectedMonth(pt.billingMonth)}
                onFocus={() => setSelectedMonth(pt.billingMonth)}
                onClick={() => setSelectedMonth(pt.billingMonth)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMonth(pt.billingMonth);
                  }
                }}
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

                {/* Collected revenue bar */}
                <rect
                  x={revX}
                  y={padTop + plotH - revH}
                  width={barW}
                  height={revH}
                  rx={2}
                  fill={
                    pt.isCurrent || isSelected
                      ? 'var(--chart-collected-current)'
                      : 'var(--chart-collected)'
                  }
                />

                {/* Operating expenses bar (restrained neutral contrast) */}
                <rect
                  x={expX}
                  y={padTop + plotH - expH}
                  width={barW}
                  height={expH}
                  rx={2}
                  fill="var(--text-tertiary)"
                  fillOpacity={pt.isCurrent || isSelected ? 0.72 : 0.52}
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

      {/* Annual reconciliation footer */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-[var(--border-row)] px-5 py-3 text-[13px] text-[var(--text-secondary)]">
        <span className="num">
          {financialMetrics.currentYear} revenue:{' '}
          <strong className="font-medium text-[var(--text-primary)]">
            {formatPHP(financialMetrics.annualRevenue)}
          </strong>
        </span>
        <span className="num">
          {financialMetrics.currentYear} expenses:{' '}
          <strong className="font-medium text-[var(--text-primary)]">
            {formatPHP(financialMetrics.annualExpenses)}
          </strong>
        </span>
        <span className="num">
          {financialMetrics.currentYear} net profit:{' '}
          <strong
            className={`font-semibold ${
              financialMetrics.annualNetProfit >= 0
                ? 'text-[var(--status-green-text)]'
                : 'text-[var(--status-red-text)]'
            }`}
          >
            {formatPHP(financialMetrics.annualNetProfit)}
          </strong>{' '}
          ({formatPercent(financialMetrics.annualProfitMargin)})
        </span>
      </div>
    </Card>
  );
}
