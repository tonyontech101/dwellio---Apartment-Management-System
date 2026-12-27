'use client';

import React from 'react';
import { formatPercent, formatPHP } from '@/lib/domain/format';
import type { UnitStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { Card, CardHeader } from '@/components/ui/card';

const UNIT_STYLE: Record<UnitStatus, string> = {
  occupied:
    'bg-[var(--unit-occupied-bg)] border-[var(--unit-occupied-border)] text-[var(--unit-occupied-text)]',
  vacant:
    'bg-[var(--unit-vacant-bg)] border-[var(--unit-vacant-border)] text-[var(--unit-vacant-text)]',
  maintenance:
    'bg-[var(--unit-maint-bg)] border-[var(--unit-maint-border)] text-[var(--unit-maint-text)]',
};

export function OccupancyMatrix() {
  const { metrics, openSheet } = useDwellio();
  const { occupancy } = metrics;

  // Thin SVG ring geometry
  const size = 76;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - Math.min(100, Math.max(0, occupancy.rate)) / 100);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Room occupancy"
        subtitle="Select any unit to inspect lease or status"
      />

      {/* Ring + Breakdown */}
      <div className="flex items-center gap-4 px-5 pb-3.5">
        <div className="relative h-[76px] w-[76px] shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`Room occupancy ${formatPercent(occupancy.rate)}`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="var(--bg-surface-secondary)"
              strokeWidth={stroke}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="var(--tint-blue)"
              strokeWidth={stroke}
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="num text-[14px] font-semibold text-[var(--text-primary)]">
              {formatPercent(occupancy.rate)}
            </span>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-3 gap-2 text-left">
          <div className="rounded-[8px] bg-[var(--bg-surface-secondary)] px-2.5 py-2">
            <div className="text-[12px] text-[var(--text-secondary)]">Occupied</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-[var(--status-green-text)]">
              {occupancy.occupiedUnits}
            </div>
          </div>
          <div className="rounded-[8px] bg-[var(--bg-surface-secondary)] px-2.5 py-2">
            <div className="text-[12px] text-[var(--text-secondary)]">Vacant</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-[var(--text-primary)]">
              {occupancy.vacantUnits}
            </div>
          </div>
          <div className="rounded-[8px] bg-[var(--bg-surface-secondary)] px-2.5 py-2">
            <div className="text-[12px] text-[var(--text-secondary)]">Maint.</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-[var(--status-orange-text)]">
              {occupancy.maintenanceUnits}
            </div>
          </div>
        </div>
      </div>

      {/* Building Room Matrix */}
      <div className="flex-1 space-y-3 border-t border-[var(--border-row)] px-5 py-3.5">
        {occupancy.byProperty.map((group) => (
          <div key={group.property.id}>
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">
                {group.property.name}
              </span>
              <span className="num text-[var(--text-secondary)]">
                {group.occupiedUnits}/{group.totalUnits} ({formatPercent(group.rate)})
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {group.units.map((unit) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => openSheet({ type: 'unit-inspector', unitId: unit.id })}
                  title={`${group.property.shortName} Unit ${unit.code} · ${unit.type} · ${formatPHP(unit.monthlyRent)} · ${unit.status}`}
                  aria-label={`${group.property.name} Unit ${unit.code}, ${unit.status}, ${formatPHP(unit.monthlyRent)} per month`}
                  className={`num flex h-7 items-center justify-center rounded-[6px] border text-[12px] font-medium transition-opacity hover:opacity-80 cursor-pointer ${UNIT_STYLE[unit.status]}`}
                >
                  {unit.code}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Key footer */}
      <div className="mt-auto flex items-center justify-between border-t border-[var(--border-row)] px-5 py-3 text-[13px] text-[var(--text-secondary)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--unit-occupied-border)] bg-[var(--unit-occupied-bg)]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--unit-vacant-border)] bg-[var(--unit-vacant-bg)]" />
            Vacant
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--unit-maint-border)] bg-[var(--unit-maint-bg)]" />
            Maintenance
          </span>
        </div>
        <span className="num">{occupancy.totalUnits} total</span>
      </div>
    </Card>
  );
}
