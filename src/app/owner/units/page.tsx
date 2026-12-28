'use client';

import React, { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Pencil, Plus } from 'lucide-react';
import { formatPercent, formatPHP } from '@/lib/domain/format';
import type { UnitStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const UNIT_STYLE: Record<UnitStatus, string> = {
  occupied:
    'bg-[var(--unit-occupied-bg)] border-[var(--unit-occupied-border)] text-[var(--unit-occupied-text)]',
  vacant:
    'bg-[var(--unit-vacant-bg)] border-[var(--unit-vacant-border)] text-[var(--unit-vacant-text)]',
  maintenance:
    'bg-[var(--unit-maint-bg)] border-[var(--unit-maint-border)] text-[var(--unit-maint-text)]',
};

export default function OwnerUnitsPage() {
  return (
    <Suspense fallback={<p role="status">Loading units…</p>}>
      <OwnerUnits />
    </Suspense>
  );
}

function OwnerUnits() {
  const { state, metrics, openSheet } = useDwellio();
  const requestedStatus = useSearchParams().get('status');
  const status = requestedStatus === 'occupied' || requestedStatus === 'vacant' || requestedStatus === 'maintenance'
    ? requestedStatus
    : null;
  const groups = status
    ? metrics.occupancy.byProperty.map((group) => ({
        ...group,
        units: group.units.filter((unit) => unit.status === status),
      })).filter((group) => group.units.length > 0)
    : metrics.occupancy.byProperty;

  const tenantByUnit = useMemo(
    () =>
      new Map(
        state.tenants
          .filter((t) => t.status === 'active')
          .map((t) => [t.unitId, t])
      ),
    [state.tenants]
  );

  return (
    <div className="space-y-4">
      {/* Portfolio Overview Bar */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-[var(--text-secondary)]">
            <span className="num">
              <strong className="font-semibold text-[var(--text-primary)]">
                {metrics.occupancy.byProperty.length}
              </strong>{' '}
              {metrics.occupancy.byProperty.length === 1 ? 'building' : 'buildings'}
            </span>
            <span className="num">
              <strong className="font-semibold text-[var(--text-primary)]">
                {metrics.occupancy.occupiedUnits}/{metrics.occupancy.totalUnits}
              </strong>{' '}
              units occupied ({formatPercent(metrics.occupancy.rate)})
            </span>
            <span className="num">
              {metrics.occupancy.vacantUnits} vacant · {metrics.occupancy.maintenanceUnits} maintenance
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.occupancy.byProperty.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openSheet({
                    type: 'unit-form',
                    propertyId: metrics.activeProperty?.id,
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Add Unit</span>
              </button>
            )}
          </div>
        </div>
      </Card>

      {status && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="font-semibold">
            {status === 'maintenance' ? 'Units under maintenance' : status === 'occupied' ? 'Occupied units' : 'Vacant units'}
          </h2>
          <Link href="/owner/units" className="text-[var(--tint-blue-text)] hover:underline">Show all units</Link>
        </div>
      )}
      {status && groups.length === 0 ? (
        <Card className="p-5"><EmptyState message="No matching units in the selected properties." /></Card>
      ) : groups.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            message="No units in your portfolio yet."
            action={
              <button
                type="button"
                onClick={() => openSheet({ type: 'property-form' })}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Add Property</span>
              </button>
            }
          />
        </Card>
      ) : (
        groups.map((group) => (
          <Card key={group.property.id}>
            <CardHeader
              title={group.property.name}
              subtitle={`${group.property.address}, ${group.property.city} · ${group.property.floors} ${group.property.floors === 1 ? 'floor' : 'floors'}`}
              action={
                <div className="flex flex-wrap items-center gap-3 text-[13px]">
                  <div className="flex flex-wrap items-center gap-3.5">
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

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'property-form',
                          propertyId: group.property.id,
                        })
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.6} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'unit-form',
                          propertyId: group.property.id,
                        })
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Add Unit</span>
                    </button>
                  </div>
                </div>
              }
            />

            <div className="border-t border-[var(--border-row)] px-5 py-4">
              {group.units.length === 0 ? (
                <EmptyState
                  message="No units added to this building yet."
                  action={
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'unit-form',
                          propertyId: group.property.id,
                        })
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Add First Unit</span>
                    </button>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {group.units.map((unit) => {
                    const tenant = tenantByUnit.get(unit.id);
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() =>
                          openSheet({ type: 'unit-inspector', unitId: unit.id })
                        }
                        className={`flex flex-col rounded-[10px] border p-3 text-left transition-opacity hover:opacity-85 cursor-pointer ${UNIT_STYLE[unit.status]}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="num text-[14px] font-semibold">
                            Unit {unit.code}
                          </span>
                          <span className="text-[13px] font-medium opacity-90">
                            {unit.type}
                          </span>
                        </div>
                        <div className="mt-1 truncate text-[13px] font-medium">
                          {tenant
                            ? tenant.fullName
                            : unit.status === 'maintenance'
                              ? 'Under maintenance'
                              : 'Vacant'}
                        </div>
                        <div className="num mt-1.5 text-[13px] opacity-90">
                          {formatPHP(unit.monthlyRent)} / mo
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
