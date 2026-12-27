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

export default function PropertiesPage() {
  const { state, metrics, openSheet } = useDwellio();
  const tenantByUnit = new Map(state.tenants.map((t) => [t.unitId, t]));

  return (
    <div className="space-y-4">
      {metrics.occupancy.byProperty.map((group) => (
        <Card key={group.property.id}>
          <CardHeader
            title={group.property.name}
            subtitle={`${group.property.address}, ${group.property.city} · ${group.property.floors} floors`}
            action={
              <div className="flex flex-wrap items-center gap-4 text-[12px]">
                <span className="num text-[var(--text-secondary)]">
                  Occupancy:{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {formatPercent(group.rate)}
                  </strong>{' '}
                  ({group.occupiedUnits}/{group.totalUnits})
                </span>
                <span className="num text-[var(--text-secondary)]">
                  Dec collected:{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {formatPHP(group.monthlyCollected)}
                  </strong>{' '}
                  of {formatPHP(group.monthlyExpected)}
                </span>
              </div>
            }
          />

          <div className="border-t border-[var(--border-row)] px-5 py-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {group.units.map((unit) => {
                const tenant = tenantByUnit.get(unit.id);
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => openSheet({ type: 'unit-inspector', unitId: unit.id })}
                    className={`flex flex-col rounded-[10px] border p-3 text-left transition-opacity hover:opacity-85 cursor-pointer ${UNIT_STYLE[unit.status]}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="num text-[14px] font-semibold">
                        Unit {unit.code}
                      </span>
                      <span className="text-[11px] opacity-85">{unit.type}</span>
                    </div>
                    <div className="mt-1 text-[12px] truncate font-medium">
                      {tenant
                        ? tenant.fullName
                        : unit.status === 'maintenance'
                          ? 'Under maintenance'
                          : 'Vacant'}
                    </div>
                    <div className="num mt-1.5 text-[11px] opacity-90">
                      {formatPHP(unit.monthlyRent)} / mo
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
