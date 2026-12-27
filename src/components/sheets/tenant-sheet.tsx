'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import {
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
} from '@/lib/domain/format';
import { deriveInvoiceStatus } from '@/lib/domain/metrics';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { SlideOverSheet } from '@/components/ui/sheet';

interface TenantSheetProps {
  mode: 'add' | 'inspect' | null;
  tenantId?: string;
  initialUnitId?: string;
  onClose: () => void;
}

interface AddTenantErrors {
  unitId?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  leaseStart?: string;
  leaseEnd?: string;
  rentDueDay?: string;
  depositAmount?: string;
}

function addOneYear(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return '2027-12-27';
  const nextYear = Number(match[1]) + 1;
  const month = Number(match[2]);
  const day = Number(match[3]);
  const maxDay = new Date(Date.UTC(nextYear, month, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDay);
  return `${nextYear}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function TenantSheet({
  mode,
  tenantId,
  initialUnitId,
  onClose,
}: TenantSheetProps) {
  const {
    state,
    scope,
    activePlan,
    activeTenantsCount,
    addTenant,
    endLease,
    openSheet,
  } = useDwellio();

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const vacantUnits = useMemo(() => {
    return state.units
      .filter((u) => u.status === 'vacant')
      .slice()
      .sort((a, b) => {
        const pa = propertyById.get(a.propertyId)?.name ?? a.propertyId;
        const pb = propertyById.get(b.propertyId)?.name ?? b.propertyId;
        return pa.localeCompare(pb) || a.code.localeCompare(b.code);
      });
  }, [state.units, propertyById]);

  const atCapacity = activeTenantsCount >= activePlan.maxTenants;
  const capacityPct = Math.min(
    100,
    activePlan.maxTenants > 0
      ? Math.round((activeTenantsCount / activePlan.maxTenants) * 100)
      : 100
  );

  // Add mode form state
  const [unitId, setUnitId] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [leaseStart, setLeaseStart] = useState(state.referenceDate);
  const [leaseEnd, setLeaseEnd] = useState(addOneYear(state.referenceDate));
  const [rentDueDayInput, setRentDueDayInput] = useState('5');
  const [depositInput, setDepositInput] = useState('');
  const [agreementNotes, setAgreementNotes] = useState('');
  const [errors, setErrors] = useState<AddTenantErrors>({});

  // Inspect mode state
  const [confirmingEndLease, setConfirmingEndLease] = useState(false);

  const inspectedTenant =
    mode === 'inspect' && tenantId
      ? state.tenants.find((t) => t.id === tenantId) ?? null
      : null;

  const inspectedProperty = inspectedTenant
    ? propertyById.get(inspectedTenant.propertyId) ?? null
    : null;
  const inspectedUnit = inspectedTenant
    ? state.units.find((u) => u.id === inspectedTenant.unitId) ?? null
    : null;

  const tenantInvoices = useMemo(() => {
    if (!inspectedTenant) return [];
    return state.invoices
      .filter((inv) => inv.tenantId === inspectedTenant.id)
      .slice()
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  }, [inspectedTenant, state.invoices]);

  const tenantTransactions = useMemo(() => {
    if (!inspectedTenant) return [];
    return state.transactions
      .filter((tx) => tx.tenantId === inspectedTenant.id)
      .slice()
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  }, [inspectedTenant, state.transactions]);

  const tenantTotals = useMemo(() => {
    let totalPaid = 0;
    let outstanding = 0;
    for (const inv of tenantInvoices) {
      totalPaid += inv.amountPaid;
      outstanding += Math.max(0, inv.amountDue - inv.amountPaid);
    }
    return { totalPaid, outstanding };
  }, [tenantInvoices]);

  useEffect(() => {
    if (mode === 'add') {
      const preferredUnit =
        (initialUnitId && vacantUnits.find((u) => u.id === initialUnitId)) ||
        (scope !== 'all'
          ? vacantUnits.find((u) => u.propertyId === scope)
          : undefined) ||
        vacantUnits[0];

      setUnitId(preferredUnit?.id ?? '');
      setFullName('');
      setPhone('');
      setEmail('');
      setLeaseStart(state.referenceDate);
      setLeaseEnd(addOneYear(state.referenceDate));
      setRentDueDayInput('5');
      setDepositInput(
        preferredUnit ? String(preferredUnit.monthlyRent * 2) : ''
      );
      setAgreementNotes('');
      setErrors({});
    }
    setConfirmingEndLease(false);
  }, [mode, tenantId, initialUnitId, scope, vacantUnits, state.referenceDate]);

  const selectedVacantUnit =
    vacantUnits.find((u) => u.id === unitId) ?? null;

  const clearError = (field: keyof AddTenantErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleUnitChange = (nextUnitId: string) => {
    setUnitId(nextUnitId);
    clearError('unitId');
    clearError('depositAmount');
    const unit = vacantUnits.find((u) => u.id === nextUnitId);
    if (unit) {
      setDepositInput(String(unit.monthlyRent * 2));
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (atCapacity || vacantUnits.length === 0) return;

    const nextErrors: AddTenantErrors = {};
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const parsedDueDay = Number(rentDueDayInput.trim());
    const parsedDeposit = Number(depositInput.replace(/,/g, '').trim());

    if (!unitId || !selectedVacantUnit) {
      nextErrors.unitId = 'Select an available vacant unit.';
    }
    if (!cleanName) {
      nextErrors.fullName = 'Enter the tenant’s full name.';
    }
    if (!cleanPhone) {
      nextErrors.phone = 'Enter a mobile or contact phone number.';
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!leaseStart) {
      nextErrors.leaseStart = 'Select the lease start date.';
    }
    if (!leaseEnd) {
      nextErrors.leaseEnd = 'Select the lease end date.';
    } else if (leaseStart && leaseEnd <= leaseStart) {
      nextErrors.leaseEnd = 'Lease end date must be after the start date.';
    }
    if (
      !Number.isInteger(parsedDueDay) ||
      parsedDueDay < 1 ||
      parsedDueDay > 30
    ) {
      nextErrors.rentDueDay = 'Enter a whole day between 1 and 30.';
    }
    if (!Number.isInteger(parsedDeposit) || parsedDeposit < 0) {
      nextErrors.depositAmount = 'Enter a valid peso deposit amount (0 or higher).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    addTenant({
      unitId,
      fullName: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      leaseStart,
      leaseEnd,
      rentDueDay: parsedDueDay,
      depositAmount: parsedDeposit,
      agreementNotes: agreementNotes.trim() || undefined,
    });
    onClose();
  };

  const handleConfirmEndLease = () => {
    if (!inspectedTenant || inspectedTenant.status !== 'active') return;
    endLease({ tenantId: inspectedTenant.id });
    setConfirmingEndLease(false);
    onClose();
  };

  const isOpen =
    mode === 'add' || (mode === 'inspect' && Boolean(inspectedTenant));

  const sheetTitle =
    mode === 'add'
      ? 'Add Tenant'
      : inspectedTenant?.fullName ?? 'Tenant Profile';

  const sheetSubtitle =
    mode === 'add'
      ? 'Assign a tenant and record lease agreement terms.'
      : inspectedProperty && inspectedUnit
        ? `${inspectedProperty.name} · Unit ${inspectedUnit.code} · ${inspectedUnit.type}`
        : undefined;

  return (
    <SlideOverSheet
      open={isOpen}
      onClose={onClose}
      title={sheetTitle}
      subtitle={sheetSubtitle}
      footer={
        mode === 'add' ? (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-tenant-form"
              disabled={atCapacity || vacantUnits.length === 0}
              className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              Assign Tenant
            </button>
          </div>
        ) : inspectedTenant ? (
          <div className="flex items-center justify-between gap-2">
            {inspectedUnit ? (
              <button
                type="button"
                onClick={() =>
                  openSheet({ type: 'unit-inspector', unitId: inspectedUnit.id })
                }
                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
              >
                Inspect Unit
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : undefined
      }
    >
      {mode === 'add' && (
        <div className="space-y-4">
          {/* Subscription Capacity Bar */}
          <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3.5">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">
                {activePlan.name} plan capacity
              </span>
              <span className="num font-semibold text-[var(--text-primary)]">
                {activeTenantsCount} / {activePlan.maxTenants} tenants
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-separator)]">
              <div
                className="h-full rounded-full transition-[width]"
                style={{
                  width: `${capacityPct}%`,
                  backgroundColor: atCapacity
                    ? 'var(--tint-red)'
                    : 'var(--tint-blue)',
                }}
              />
            </div>
          </div>

          {atCapacity && (
            <div
              role="alert"
              className="rounded-[10px] border border-[var(--tint-red)] bg-[var(--status-red-bg)] p-3.5 text-[13px] text-[var(--status-red-text)]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
                <div className="space-y-2">
                  <p className="font-medium leading-snug">
                    Active tenant limit reached ({activeTenantsCount} of{' '}
                    {activePlan.maxTenants} on {activePlan.name}).
                  </p>
                  <p className="leading-snug">
                    Upgrade your subscription plan to add more active tenants to your
                    portfolio.
                  </p>
                  <Link
                    href="/owner/account"
                    onClick={onClose}
                    className="inline-flex h-8 items-center rounded-[8px] border border-[var(--tint-red)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--status-red-text)] hover:bg-[var(--bg-surface-secondary)]"
                  >
                    Upgrade Plan in Account
                  </Link>
                </div>
              </div>
            </div>
          )}

          {vacantUnits.length === 0 ? (
            <EmptyState
              message="No vacant units are available right now. Free up a room or add a new unit first."
              action={
                <button
                  type="button"
                  onClick={() => openSheet({ type: 'unit-form' })}
                  className="mt-1 h-8 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                >
                  Add Room / Unit
                </button>
              }
            />
          ) : (
            <form
              id="add-tenant-form"
              onSubmit={handleAddSubmit}
              noValidate
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="tenant-unit"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Vacant unit
                </label>
                <select
                  id="tenant-unit"
                  value={unitId}
                  disabled={atCapacity}
                  onChange={(e) => handleUnitChange(e.target.value)}
                  aria-invalid={Boolean(errors.unitId)}
                  aria-describedby={
                    errors.unitId ? 'tenant-unit-error' : undefined
                  }
                  className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                >
                  {vacantUnits.map((u) => {
                    const prop = propertyById.get(u.propertyId);
                    return (
                      <option key={u.id} value={u.id}>
                        {prop?.name ?? u.propertyId} · Unit {u.code} ({u.type} ·{' '}
                        {formatPHP(u.monthlyRent)}/mo)
                      </option>
                    );
                  })}
                </select>
                {errors.unitId && (
                  <p
                    id="tenant-unit-error"
                    className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                  >
                    {errors.unitId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="tenant-full-name"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Full name
                </label>
                <input
                  id="tenant-full-name"
                  type="text"
                  placeholder="e.g., Camille Villanueva"
                  value={fullName}
                  disabled={atCapacity}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearError('fullName');
                  }}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={
                    errors.fullName ? 'tenant-name-error' : undefined
                  }
                  className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                />
                {errors.fullName && (
                  <p
                    id="tenant-name-error"
                    className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                  >
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tenant-phone"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Phone
                  </label>
                  <input
                    id="tenant-phone"
                    type="tel"
                    placeholder="+63 917 555 0142"
                    value={phone}
                    disabled={atCapacity}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearError('phone');
                    }}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={
                      errors.phone ? 'tenant-phone-error' : undefined
                    }
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                  />
                  {errors.phone && (
                    <p
                      id="tenant-phone-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="tenant-email"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Email
                  </label>
                  <input
                    id="tenant-email"
                    type="email"
                    placeholder="camille.santos@mail.ph"
                    value={email}
                    disabled={atCapacity}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError('email');
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? 'tenant-email-error' : undefined
                    }
                    className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                  />
                  {errors.email && (
                    <p
                      id="tenant-email-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tenant-lease-start"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Lease start
                  </label>
                  <input
                    id="tenant-lease-start"
                    type="date"
                    value={leaseStart}
                    disabled={atCapacity}
                    onChange={(e) => {
                      setLeaseStart(e.target.value);
                      clearError('leaseStart');
                      clearError('leaseEnd');
                    }}
                    aria-invalid={Boolean(errors.leaseStart)}
                    aria-describedby={
                      errors.leaseStart ? 'tenant-lease-start-error' : undefined
                    }
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                  />
                  {errors.leaseStart && (
                    <p
                      id="tenant-lease-start-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {errors.leaseStart}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="tenant-lease-end"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Lease end
                  </label>
                  <input
                    id="tenant-lease-end"
                    type="date"
                    value={leaseEnd}
                    disabled={atCapacity}
                    onChange={(e) => {
                      setLeaseEnd(e.target.value);
                      clearError('leaseEnd');
                    }}
                    aria-invalid={Boolean(errors.leaseEnd)}
                    aria-describedby={
                      errors.leaseEnd ? 'tenant-lease-end-error' : undefined
                    }
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                  />
                  {errors.leaseEnd && (
                    <p
                      id="tenant-lease-end-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {errors.leaseEnd}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tenant-due-day"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Rent due day
                  </label>
                  <input
                    id="tenant-due-day"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={30}
                    step={1}
                    value={rentDueDayInput}
                    disabled={atCapacity}
                    onChange={(e) => {
                      setRentDueDayInput(e.target.value);
                      clearError('rentDueDay');
                    }}
                    aria-invalid={Boolean(errors.rentDueDay)}
                    aria-describedby={
                      errors.rentDueDay
                        ? 'tenant-due-day-error'
                        : 'tenant-due-day-help'
                    }
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)] disabled:opacity-60"
                  />
                  {errors.rentDueDay ? (
                    <p
                      id="tenant-due-day-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {errors.rentDueDay}
                    </p>
                  ) : (
                    <p
                      id="tenant-due-day-help"
                      className="mt-1.5 text-[13px] text-[var(--text-secondary)]"
                    >
                      Day 1 to 30 each month.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="tenant-deposit"
                    className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Security deposit (₱)
                  </label>
                  <input
                    id="tenant-deposit"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={depositInput}
                    disabled={atCapacity}
                    onChange={(e) => {
                      setDepositInput(e.target.value);
                      clearError('depositAmount');
                    }}
                    aria-invalid={Boolean(errors.depositAmount)}
                    aria-describedby={
                      errors.depositAmount
                        ? 'tenant-deposit-error'
                        : 'tenant-deposit-help'
                    }
                    className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)] disabled:opacity-60"
                  />
                  {errors.depositAmount ? (
                    <p
                      id="tenant-deposit-error"
                      className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
                    >
                      {errors.depositAmount}
                    </p>
                  ) : selectedVacantUnit ? (
                    <p
                      id="tenant-deposit-help"
                      className="num mt-1.5 text-[13px] text-[var(--text-secondary)]"
                    >
                      2× rent ({formatPHP(selectedVacantUnit.monthlyRent * 2)}).
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label
                  htmlFor="tenant-notes"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Agreement notes (optional)
                </label>
                <textarea
                  id="tenant-notes"
                  rows={3}
                  disabled={atCapacity}
                  placeholder="e.g., 2 months deposit, 1 month advance, no pets, submeter utilities billed separately."
                  value={agreementNotes}
                  onChange={(e) => setAgreementNotes(e.target.value)}
                  className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)] disabled:opacity-60"
                />
              </div>
            </form>
          )}
        </div>
      )}

      {mode === 'inspect' && inspectedTenant && (
        <div className="space-y-5">
          {/* Contact & Assigned Unit */}
          <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                {inspectedTenant.fullName}
              </span>
              <StatusBadge
                label={
                  inspectedTenant.status === 'active'
                    ? 'Active tenant'
                    : 'Past tenant'
                }
                tone={inspectedTenant.status === 'active' ? 'green' : 'neutral'}
                dot
              />
            </div>
            <div className="space-y-1 text-[13px] text-[var(--text-secondary)]">
              <div className="num">{inspectedTenant.phone}</div>
              <div className="break-all">{inspectedTenant.email}</div>
            </div>
            {inspectedProperty && inspectedUnit && (
              <div className="flex items-center justify-between border-t border-[var(--border-separator)] pt-2 text-[13px]">
                <span className="font-medium text-[var(--text-primary)]">
                  {inspectedProperty.name} · Unit {inspectedUnit.code}
                </span>
                <span className="num text-[var(--text-secondary)]">
                  {formatPHP(inspectedUnit.monthlyRent)}/mo
                </span>
              </div>
            )}
          </div>

          {/* Lease Agreement Card */}
          <div>
            <div className="mb-2 text-[13px] font-medium text-[var(--text-primary)]">
              Lease agreement
            </div>
            <dl className="divide-y divide-[var(--border-row)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3.5 text-[13px]">
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-[var(--text-secondary)]">Lease term</dt>
                <dd className="num font-medium text-[var(--text-primary)]">
                  {formatFullDate(inspectedTenant.leaseStart)} –{' '}
                  {formatFullDate(inspectedTenant.leaseEnd)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-[var(--text-secondary)]">Rent due day</dt>
                <dd className="num font-medium text-[var(--text-primary)]">
                  Day {inspectedTenant.rentDueDay} of each month
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-[var(--text-secondary)]">Security deposit</dt>
                <dd className="num font-medium text-[var(--text-primary)]">
                  {formatPHP(inspectedTenant.depositAmount)}
                </dd>
              </div>
              {inspectedTenant.status === 'past' && inspectedTenant.movedOutAt && (
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-[var(--text-secondary)]">Moved out</dt>
                  <dd className="num font-medium text-[var(--text-primary)]">
                    {formatFullDate(inspectedTenant.movedOutAt)}
                  </dd>
                </div>
              )}
              <div className="py-2.5">
                <dt className="text-[var(--text-secondary)]">Agreement notes</dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-[var(--text-primary)]">
                  {inspectedTenant.agreementNotes ||
                    'Standard residential apartment lease terms.'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Payment Summary Strip */}
          <div className="grid grid-cols-2 divide-x divide-[var(--border-separator)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)]">
            <div className="px-3.5 py-2.5">
              <div className="text-[13px] text-[var(--text-secondary)]">
                Total paid
              </div>
              <div className="num mt-0.5 text-[16px] font-semibold text-[var(--text-primary)]">
                {formatPHP(tenantTotals.totalPaid)}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="text-[13px] text-[var(--text-secondary)]">
                Unpaid balance
              </div>
              <div
                className={`num mt-0.5 text-[16px] font-semibold ${
                  tenantTotals.outstanding > 0
                    ? 'text-[var(--status-red-text)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {formatPHP(tenantTotals.outstanding)}
              </div>
            </div>
          </div>

          {/* Billing History */}
          <div>
            <div className="mb-2 text-[13px] font-medium text-[var(--text-primary)]">
              Billing history ({tenantInvoices.length})
            </div>
            {tenantInvoices.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No rent invoices recorded for this tenant yet.
              </p>
            ) : (
              <ul className="max-h-[220px] divide-y divide-[var(--border-row)] overflow-y-auto rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3.5">
                {tenantInvoices.map((inv) => {
                  const st = deriveInvoiceStatus(inv, state.referenceDate);
                  const tone =
                    st === 'paid'
                      ? 'green'
                      : st === 'overdue'
                        ? 'red'
                        : st === 'pending'
                          ? 'orange'
                          : 'neutral';
                  const remaining = Math.max(0, inv.amountDue - inv.amountPaid);

                  return (
                    <li
                      key={inv.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-[13px]"
                    >
                      <div className="min-w-0">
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
                        {remaining > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              openSheet({
                                type: 'record-payment',
                                invoiceId: inv.id,
                              })
                            }
                            className="rounded-[6px] bg-[var(--tint-blue-soft)] px-2 py-0.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:opacity-85 cursor-pointer"
                          >
                            Pay
                          </button>
                        ) : (
                          <StatusBadge
                            label={st.charAt(0).toUpperCase() + st.slice(1)}
                            tone={tone}
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Payment History */}
          <div>
            <div className="mb-2 text-[13px] font-medium text-[var(--text-primary)]">
              Payment history ({tenantTransactions.length})
            </div>
            {tenantTransactions.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                No payments settled yet.
              </p>
            ) : (
              <ul className="max-h-[200px] divide-y divide-[var(--border-row)] overflow-y-auto rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3.5">
                {tenantTransactions.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'transaction-receipt',
                          transactionId: tx.id,
                        })
                      }
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-[13px] hover:opacity-80 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-primary)]">
                          {tx.method}
                        </div>
                        <div className="num truncate text-[13px] text-[var(--text-secondary)]">
                          {formatFullDate(tx.paidAt)} · {tx.referenceNo}
                        </div>
                      </div>
                      <span className="num shrink-0 font-semibold text-[var(--status-green-text)]">
                        {formatPHP(tx.amount)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Destructive End Lease / Move Out Section */}
          {inspectedTenant.status === 'active' && (
            <div className="border-t border-[var(--border-separator)] pt-4">
              {!confirmingEndLease ? (
                <button
                  type="button"
                  onClick={() => setConfirmingEndLease(true)}
                  className="h-10 w-full rounded-[8px] border border-[var(--tint-red)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--status-red-text)] hover:bg-[var(--status-red-bg)] cursor-pointer"
                >
                  End Lease / Move Out
                </button>
              ) : (
                <div
                  role="alertdialog"
                  aria-label="Confirm lease termination"
                  className="rounded-[10px] border border-[var(--tint-red)] bg-[var(--status-red-bg)] p-3.5 space-y-3"
                >
                  <div className="text-[13px] text-[var(--status-red-text)] space-y-1">
                    <p className="font-semibold">
                      End lease for {inspectedTenant.fullName}?
                    </p>
                    <p className="leading-snug">
                      This archives the tenant into Rental History as of{' '}
                      <span className="num">
                        {formatFullDate(state.referenceDate)}
                      </span>{' '}
                      and marks Unit {inspectedUnit?.code ?? ''} as vacant. All
                      past billing and payment records remain intact.
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingEndLease(false)}
                      className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      Keep Active
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmEndLease}
                      className="h-9 rounded-[8px] border border-[var(--tint-red)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-semibold text-[var(--status-red-text)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      Confirm Move Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </SlideOverSheet>
  );
}
