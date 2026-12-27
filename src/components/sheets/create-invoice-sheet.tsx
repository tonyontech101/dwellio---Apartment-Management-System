'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatMonthLabel, formatPHP } from '@/lib/domain/format';
import {
  getLineItemMeta,
  INVOICE_LINE_ITEM_TYPES,
} from '@/lib/domain/invoices';
import type { InvoiceLineItemType } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SlideOverSheet } from '@/components/ui/sheet';

const BILLING_MONTHS = [
  '2026-12',
  '2027-01',
  '2027-02',
  '2027-03',
  '2027-04',
  '2027-05',
  '2027-06',
] as const;

interface DraftLineItem {
  key: string;
  type: InvoiceLineItemType;
  label: string;
  amountInput: string;
  detail: string;
}

let draftKeySeq = 1;

function makeDraftItem(type: InvoiceLineItemType, amount?: number): DraftLineItem {
  const meta = getLineItemMeta(type);
  return {
    key: `draft-${draftKeySeq++}`,
    type,
    label: meta.defaultDescription,
    amountInput: amount ? String(amount) : '',
    detail: '',
  };
}

interface CreateInvoiceSheetProps {
  open: boolean;
  initialTenantId?: string;
  onClose: () => void;
}

export function CreateInvoiceSheet({
  open,
  initialTenantId,
  onClose,
}: CreateInvoiceSheetProps) {
  const { state, scope, createCustomInvoice } = useDwellio();

  const activeTenants = useMemo(() => {
    const propertyById = new Map(state.properties.map((p) => [p.id, p]));
    const unitById = new Map(state.units.map((u) => [u.id, u]));
    return state.tenants
      .filter(
        (t) =>
          t.status === 'active' &&
          (scope === 'all' || t.propertyId === scope)
      )
      .map((tenant) => ({
        tenant,
        property: propertyById.get(tenant.propertyId)!,
        unit: unitById.get(tenant.unitId)!,
      }))
      .filter((entry) => Boolean(entry.property && entry.unit))
      .sort((a, b) => a.tenant.fullName.localeCompare(b.tenant.fullName));
  }, [state.tenants, state.properties, state.units, scope]);

  const [tenantId, setTenantId] = useState('');
  const [billingMonth, setBillingMonth] = useState<string>('2026-12');
  const [dueDate, setDueDate] = useState<string>('2026-12-30');
  const [items, setItems] = useState<DraftLineItem[]>([
    makeDraftItem('electricity'),
  ]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const defaultTenant =
      initialTenantId &&
      activeTenants.some((entry) => entry.tenant.id === initialTenantId)
        ? initialTenantId
        : activeTenants[0]?.tenant.id ?? '';
    setTenantId(defaultTenant);
    setBillingMonth('2026-12');
    setDueDate('2026-12-30');
    setItems([makeDraftItem('electricity')]);
    setError('');
  }, [open, initialTenantId, activeTenants]);

  const selectedEntry = useMemo(
    () => activeTenants.find((entry) => entry.tenant.id === tenantId) ?? null,
    [activeTenants, tenantId]
  );

  const liveTotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const val = Number(item.amountInput.replace(/,/g, '').trim());
        return sum + (Number.isFinite(val) ? Math.round(val) : 0);
      }, 0),
    [items]
  );

  const updateItem = (
    key: string,
    updater: (prev: DraftLineItem) => DraftLineItem
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? updater(item) : item))
    );
    setError('');
  };

  const handleAddRow = (type: InvoiceLineItemType) => {
    const presetAmount =
      type === 'rent' ? selectedEntry?.unit.monthlyRent : undefined;
    setItems((prev) => [...prev, makeDraftItem(type, presetAmount)]);
    setError('');
  };

  const handleRemoveRow = (key: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.key !== key) : prev));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) {
      setError('Select an active tenant.');
      return;
    }
    if (!dueDate.trim()) {
      setError('Select a due date.');
      return;
    }

    const parsedItems: Array<{
      type: InvoiceLineItemType;
      label: string;
      amount: number;
      detail?: string;
    }> = [];

    for (const item of items) {
      const cleanLabel = item.label.trim();
      const parsed = Number(item.amountInput.replace(/,/g, '').trim());
      const cleanAmount = Math.round(parsed);
      if (!cleanLabel) {
        setError('Every line item needs a description.');
        return;
      }
      if (!Number.isFinite(parsed) || cleanAmount === 0) {
        setError('Enter a non-zero peso amount for every line item.');
        return;
      }
      if (item.type !== 'adjustment' && cleanAmount < 0) {
        setError(
          'Only Credit / Adjustment line items can have a negative amount.'
        );
        return;
      }
      parsedItems.push({
        type: item.type,
        label: cleanLabel,
        amount: cleanAmount,
        detail: item.detail.trim() || undefined,
      });
    }

    const total = parsedItems.reduce((sum, item) => sum + item.amount, 0);
    if (total <= 0) {
      setError('Total invoice amount must be greater than ₱0.');
      return;
    }

    createCustomInvoice({
      tenantId,
      billingMonth,
      dueDate: dueDate.trim(),
      lineItems: parsedItems,
    });
    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title="New Custom Invoice"
      subtitle="Bill standalone utilities, fees, or itemized charges to a tenant."
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="text-[13px]">
            <span className="text-[var(--text-secondary)]">Total: </span>
            <span className="num font-semibold text-[var(--text-primary)]">
              {formatPHP(Math.max(0, liveTotal))}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-custom-invoice-form"
              className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer"
            >
              Create Invoice
            </button>
          </div>
        </div>
      }
    >
      <form
        id="create-custom-invoice-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="custom-inv-tenant"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Tenant &amp; unit
          </label>
          <select
            id="custom-inv-tenant"
            value={tenantId}
            onChange={(e) => {
              setTenantId(e.target.value);
              setError('');
            }}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            {activeTenants.map((entry) => (
              <option key={entry.tenant.id} value={entry.tenant.id}>
                {entry.tenant.fullName} · {entry.property.shortName} Unit{' '}
                {entry.unit.code}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="custom-inv-month"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Billing cycle
            </label>
            <select
              id="custom-inv-month"
              value={billingMonth}
              onChange={(e) => setBillingMonth(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              {BILLING_MONTHS.map((month) => (
                <option key={month} value={month}>
                  {formatMonthLabel(month)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="custom-inv-due"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Due date
            </label>
            <input
              id="custom-inv-due"
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                setError('');
              }}
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        </div>

        {/* Quick add presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              Line items ({items.length})
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAddRow('electricity')}
                className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" strokeWidth={2} />
                <span>Elec</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddRow('water')}
                className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" strokeWidth={2} />
                <span>Water</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddRow('other')}
                className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" strokeWidth={2} />
                <span>Item</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const meta = getLineItemMeta(item.type);
              return (
                <div
                  key={item.key}
                  className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      aria-label={`Line item ${idx + 1} category`}
                      value={item.type}
                      onChange={(e) => {
                        const nextType = e.target.value as InvoiceLineItemType;
                        const prevMeta = getLineItemMeta(item.type);
                        const nextMeta = getLineItemMeta(nextType);
                        updateItem(item.key, (prev) => ({
                          ...prev,
                          type: nextType,
                          label:
                            !prev.label.trim() ||
                            prev.label === prevMeta.defaultDescription
                              ? nextMeta.defaultDescription
                              : prev.label,
                          amountInput:
                            nextType === 'rent' &&
                            !prev.amountInput &&
                            selectedEntry
                              ? String(selectedEntry.unit.monthlyRent)
                              : prev.amountInput,
                        }));
                      }}
                      className="h-9 flex-1 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] text-[var(--text-primary)]"
                    >
                      {INVOICE_LINE_ITEM_TYPES.map((opt) => (
                        <option key={opt.type} value={opt.type}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(item.key)}
                        aria-label={`Remove line item ${idx + 1}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--status-red-bg)] hover:text-[var(--status-red-text)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    <input
                      type="text"
                      aria-label={`Line item ${idx + 1} description`}
                      placeholder="Description"
                      value={item.label}
                      onChange={(e) =>
                        updateItem(item.key, (prev) => ({
                          ...prev,
                          label: e.target.value,
                        }))
                      }
                      className="col-span-3 h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      aria-label={`Line item ${idx + 1} peso amount`}
                      placeholder="₱ Amount"
                      value={item.amountInput}
                      onChange={(e) =>
                        updateItem(item.key, (prev) => ({
                          ...prev,
                          amountInput: e.target.value,
                        }))
                      }
                      className="num col-span-2 h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                    />
                  </div>

                  <input
                    type="text"
                    aria-label={`Line item ${idx + 1} detail note`}
                    placeholder={meta.placeholderDetail}
                    value={item.detail}
                    onChange={(e) =>
                      updateItem(item.key, (prev) => ({
                        ...prev,
                        detail: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="text-[13px] font-medium text-[var(--status-red-text)]">
            {error}
          </p>
        )}
      </form>
    </SlideOverSheet>
  );
}
