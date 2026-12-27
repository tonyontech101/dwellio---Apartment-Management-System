'use client';

import React from 'react';
import {
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
} from '@/lib/domain/format';
import { deriveInvoiceStatus } from '@/lib/domain/metrics';
import type { UnitStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SlideOverSheet } from '@/components/ui/sheet';

interface UnitInspectorSheetProps {
  unitId: string | null;
  onClose: () => void;
}

export function UnitInspectorSheet({ unitId, onClose }: UnitInspectorSheetProps) {
  const { state, openSheet, updateUnitStatus } = useDwellio();

  const unit = unitId ? state.units.find((u) => u.id === unitId) ?? null : null;
  const property = unit
    ? state.properties.find((p) => p.id === unit.propertyId) ?? null
    : null;
  const tenant = unit
    ? state.tenants.find((t) => t.unitId === unit.id && t.status === 'active') ??
      null
    : null;

  const unitInvoices = unit
    ? state.invoices
        .filter((i) => i.unitId === unit.id)
        .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
        .slice(0, 4)
    : [];

  const unitConcerns = unit
    ? state.concerns
        .filter((c) => c.unitId === unit.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  const unpaidCurrent = unitInvoices.find((i) => i.amountPaid < i.amountDue);

  return (
    <SlideOverSheet
      open={Boolean(unit)}
      onClose={onClose}
      title={unit && property ? `${property.name} · Unit ${unit.code}` : 'Unit Inspector'}
      subtitle={
        unit
          ? `Floor ${unit.floor} · ${unit.type} · ${formatPHP(unit.monthlyRent)}/mo`
          : undefined
      }
      footer={
        unit ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openSheet({ type: 'unit-form', unitId: unit.id })}
                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
              >
                Edit Unit
              </button>
              <button
                type="button"
                onClick={() => openSheet({ type: 'new-concern', unitId: unit.id })}
                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
              >
                Log Concern
              </button>
            </div>
            {unit.status === 'vacant' ? (
              <button
                type="button"
                onClick={() => openSheet({ type: 'add-tenant', unitId: unit.id })}
                className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
              >
                Assign Tenant
              </button>
            ) : unpaidCurrent ? (
              <button
                type="button"
                onClick={() =>
                  openSheet({ type: 'record-payment', invoiceId: unpaidCurrent.id })
                }
                className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
              >
                Record Payment
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      {unit && property && (
        <div className="space-y-5">
          {/* Live Room Status Control */}
          <div>
            <div className="mb-2 text-[13px] font-medium text-[var(--text-primary)]">
              Room status
            </div>
            <SegmentedControl<UnitStatus>
              ariaLabel="Unit occupancy status"
              value={unit.status}
              onChange={(status) => updateUnitStatus({ unitId: unit.id, status })}
              options={[
                { value: 'occupied', label: 'Occupied' },
                { value: 'vacant', label: 'Vacant' },
                { value: 'maintenance', label: 'Maintenance' },
              ]}
            />
          </div>

          {/* Tenant & Lease */}
          <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                Lease &amp; tenant
              </span>
              {tenant && (
                <button
                  type="button"
                  onClick={() =>
                    openSheet({ type: 'tenant-inspector', tenantId: tenant.id })
                  }
                  className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline cursor-pointer"
                >
                  View Lease
                </button>
              )}
            </div>
            {tenant ? (
              <div className="mt-2 space-y-1.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {tenant.fullName}
                  </span>
                  <span className="num text-[13px] text-[var(--text-secondary)]">
                    Due day {tenant.rentDueDay}
                  </span>
                </div>
                <div className="num text-[13px] text-[var(--text-secondary)]">
                  {tenant.phone} · {tenant.email}
                </div>
                <div className="num border-t border-[var(--border-separator)] pt-1.5 text-[13px] text-[var(--text-secondary)]">
                  Lease: {formatFullDate(tenant.leaseStart)} –{' '}
                  {formatFullDate(tenant.leaseEnd)}
                </div>
              </div>
            ) : (
              <div className="mt-2 space-y-2.5">
                <p className="text-[13px] text-[var(--text-secondary)]">
                  No active tenant assigned to Unit {unit.code}.
                </p>
                {unit.status === 'vacant' && (
                  <button
                    type="button"
                    onClick={() =>
                      openSheet({ type: 'add-tenant', unitId: unit.id })
                    }
                    className="h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    Assign Tenant
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Recent Invoices */}
          <div>
            <div className="mb-2 text-[13px] font-medium text-[var(--text-primary)]">
              Recent rent billing
            </div>
            {unitInvoices.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No billing records yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-row)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3.5">
                {unitInvoices.map((inv) => {
                  const st = deriveInvoiceStatus(inv, state.referenceDate);
                  const tone =
                    st === 'paid'
                      ? 'green'
                      : st === 'overdue'
                        ? 'red'
                        : st === 'pending'
                          ? 'orange'
                          : 'neutral';
                  return (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-[13px]"
                    >
                      <div>
                        <div className="font-medium text-[var(--text-primary)]">
                          {formatMonthLabel(inv.billingMonth)}
                        </div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          Due {formatShortDate(inv.dueDate)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="num font-medium text-[var(--text-primary)]">
                          {formatPHP(inv.amountPaid)} / {formatPHP(inv.amountDue)}
                        </span>
                        <StatusBadge
                          label={st.charAt(0).toUpperCase() + st.slice(1)}
                          tone={tone}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Unit Concerns */}
          <div>
            <div className="mb-2 text-[13px] font-medium text-[var(--text-primary)]">
              Unit concerns ({unitConcerns.length})
            </div>
            {unitConcerns.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No reported concerns for this unit.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-row)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3.5">
                {unitConcerns.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({ type: 'concern-inspector', concernId: c.id })
                      }
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-[13px] hover:opacity-80 cursor-pointer"
                    >
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {c.title}
                      </span>
                      <StatusBadge
                        label={
                          c.status === 'in_progress'
                            ? 'In progress'
                            : c.status === 'open'
                              ? 'Open'
                              : 'Resolved'
                        }
                        tone={
                          c.status === 'resolved'
                            ? 'green'
                            : c.status === 'in_progress'
                              ? 'orange'
                              : 'red'
                        }
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </SlideOverSheet>
  );
}
