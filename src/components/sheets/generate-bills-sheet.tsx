'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { previewMonthlyBills } from '@/lib/domain/financial-metrics';
import {
  formatMonthLabel,
  formatPHP,
  formatShortDate,
} from '@/lib/domain/format';
import type { PropertyScope } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SlideOverSheet } from '@/components/ui/sheet';

const BILLING_MONTH_OPTIONS = ['2026-12', '2027-01', '2027-02', '2027-03'] as const;

interface GenerateBillsSheetProps {
  open: boolean;
  onClose: () => void;
}

export function GenerateBillsSheet({ open, onClose }: GenerateBillsSheetProps) {
  const { state, scope, generateBills } = useDwellio();

  const [billingMonth, setBillingMonth] = useState<string>('2027-01');
  const [targetScope, setTargetScope] = useState<PropertyScope>('all');

  useEffect(() => {
    if (!open) return;
    setBillingMonth('2027-01');
    setTargetScope(scope);
  }, [open, scope]);

  const preview = useMemo(
    () => previewMonthlyBills(state, billingMonth, targetScope),
    [state, billingMonth, targetScope]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (preview.toCreateCount === 0) return;
    generateBills({ billingMonth, scope: targetScope });
    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title="Generate Monthly Bills"
      subtitle="Create rent invoices for occupied units without duplicates."
      footer={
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
            form="generate-bills-form"
            disabled={preview.toCreateCount === 0}
            className="num h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {preview.toCreateCount > 0
              ? `Generate ${preview.toCreateCount} ${preview.toCreateCount === 1 ? 'Bill' : 'Bills'}`
              : 'Generate Bills'}
          </button>
        </div>
      }
    >
      <form id="generate-bills-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="bills-month"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Billing month
            </label>
            <select
              id="bills-month"
              value={billingMonth}
              onChange={(e) => setBillingMonth(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              {BILLING_MONTH_OPTIONS.map((month) => (
                <option key={month} value={month}>
                  {formatMonthLabel(month)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="bills-scope"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Property scope
            </label>
            <select
              id="bills-scope"
              value={targetScope}
              onChange={(e) => setTargetScope(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            >
              <option value="all">All Properties</option>
              {state.properties.map((prop) => (
                <option key={prop.id} value={prop.id}>
                  {prop.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Preview Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-[var(--border-separator)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)]">
          <div className="px-3 py-2.5">
            <div className="text-[13px] text-[var(--text-secondary)]">
              To create
            </div>
            <div className="num mt-0.5 text-[17px] font-semibold text-[var(--text-primary)]">
              {preview.toCreateCount}
            </div>
          </div>
          <div className="px-3 py-2.5">
            <div className="text-[13px] text-[var(--text-secondary)]">
              Skipped
            </div>
            <div className="num mt-0.5 text-[17px] font-semibold text-[var(--text-primary)]">
              {preview.existingCount}
            </div>
          </div>
          <div className="px-3 py-2.5">
            <div className="text-[13px] text-[var(--text-secondary)]">
              Expected
            </div>
            <div className="num mt-0.5 text-[15px] font-semibold text-[var(--text-primary)]">
              {formatPHP(preview.totalAmount)}
            </div>
          </div>
        </div>

        {/* Preview List or Already-Billed State */}
        {preview.toCreateCount === 0 ? (
          <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-4 text-[13px] text-[var(--text-secondary)]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-green-text)]"
                strokeWidth={1.8}
              />
              <div className="space-y-1">
                <p className="font-medium text-[var(--text-primary)]">
                  {preview.existingCount > 0
                    ? 'All occupied units are already billed for this month.'
                    : 'No occupied units with active tenants found in this scope.'}
                </p>
                {preview.existingCount > 0 && (
                  <p className="num">
                    {preview.existingCount} existing{' '}
                    {preview.existingCount === 1 ? 'invoice' : 'invoices'} for{' '}
                    {formatMonthLabel(billingMonth)} will remain unchanged.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">
                Invoices to generate ({preview.toCreateCount})
              </span>
              <span className="text-[var(--text-secondary)]">
                {formatMonthLabel(billingMonth)}
              </span>
            </div>
            <ul className="max-h-[300px] divide-y divide-[var(--border-row)] overflow-y-auto rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-3.5">
              {preview.items.map((item) => (
                <li
                  key={item.unit.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--text-primary)]">
                      {item.property.shortName}{' '}
                      <span className="num">Unit {item.unit.code}</span> ·{' '}
                      {item.tenant.fullName}
                    </div>
                    <div className="num text-[13px] text-[var(--text-secondary)]">
                      Due {formatShortDate(item.dueDate)}
                    </div>
                  </div>
                  <span className="num shrink-0 font-semibold text-[var(--text-primary)]">
                    {formatPHP(item.amountDue)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </SlideOverSheet>
  );
}
