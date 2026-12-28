'use client';

import React, { useEffect, useState } from 'react';
import type { ExpenseCategory, PropertyId } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { SlideOverSheet } from '@/components/ui/sheet';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Utilities',
  'Maintenance',
  'Staff Payroll',
  'Property Tax',
  'Insurance',
  'Supplies',
  'Other',
];

interface ExpenseSheetProps {
  open: boolean;
  onClose: () => void;
}

interface FormErrors {
  title?: string;
  amount?: string;
  date?: string;
  vendor?: string;
}

export function ExpenseSheet({ open, onClose }: ExpenseSheetProps) {
  const { state, scope, addExpense } = useDwellio();

  const [propertyId, setPropertyId] = useState<PropertyId | 'portfolio'>(
    'portfolio'
  );
  const [category, setCategory] = useState<ExpenseCategory>('Utilities');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(state.referenceDate);
  const [vendor, setVendor] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid'>('paid');
  const [receiptReference, setReceiptReference] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!open) return;
    setPropertyId(scope === 'all' ? 'portfolio' : scope);
    setCategory('Utilities');
    setTitle('');
    setAmountInput('');
    setDate(state.referenceDate);
    setVendor('');
    setNote('');
    setPaymentStatus('paid');
    setReceiptReference('');
    setDueDate('');
    setErrors({});
  }, [open, scope, state.referenceDate]);

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    const cleanTitle = title.trim();
    const cleanVendor = vendor.trim();
    const cleanDate = date.trim();
    const parsedAmount = Number(amountInput.replace(/,/g, '').trim());

    if (!cleanTitle) {
      nextErrors.title = 'Enter a short description of this expense.';
    }
    if (!Number.isFinite(parsedAmount) || Math.round(parsedAmount) <= 0) {
      nextErrors.amount = 'Enter a valid peso amount greater than ₱0.';
    }
    if (!cleanDate) {
      nextErrors.date = 'Select the expense date.';
    }
    if (!cleanVendor) {
      nextErrors.vendor = 'Enter the vendor, utility provider, or payee.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    addExpense({
      propertyId,
      category,
      title: cleanTitle,
      amount: Math.round(parsedAmount),
      date: cleanDate,
      vendor: cleanVendor,
      note: note.trim() || undefined,
      paymentStatus,
      receiptReference,
      dueDate: paymentStatus === 'unpaid' ? dueDate : undefined,
    });
    onClose();
  };

  return (
    <SlideOverSheet
      open={open}
      onClose={onClose}
      title="Record Expense"
      subtitle="Log an operating cost and recalculate net profit live."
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
            form="expense-form"
            className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-4 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] cursor-pointer"
          >
            Save Expense
          </button>
        </div>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="expense-property"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Property allocation
          </label>
          <select
            id="expense-property"
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            <option value="portfolio">Shared Portfolio Overhead</option>
            {state.properties.map((prop) => (
              <option key={prop.id} value={prop.id}>
                {prop.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="expense-category"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Category
          </label>
          <select
            id="expense-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="expense-title"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Title
          </label>
          <input
            id="expense-title"
            type="text"
            placeholder="e.g., Meralco hallway & pump electricity"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError('title');
            }}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'expense-title-error' : undefined}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.title && (
            <p
              id="expense-title-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.title}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="expense-amount"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Amount (₱)
            </label>
            <input
              id="expense-amount"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              placeholder="e.g., 12500"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                clearError('amount');
              }}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={
                errors.amount ? 'expense-amount-error' : undefined
              }
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
            />
            {errors.amount && (
              <p
                id="expense-amount-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.amount}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="expense-date"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                clearError('date');
              }}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'expense-date-error' : undefined}
              className="num h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
            />
            {errors.date && (
              <p
                id="expense-date-error"
                className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
              >
                {errors.date}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="expense-vendor"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Vendor / payee
          </label>
          <input
            id="expense-vendor"
            type="text"
            placeholder="e.g., Meralco, Maynilad, Ace Hardware"
            value={vendor}
            onChange={(e) => {
              setVendor(e.target.value);
              clearError('vendor');
            }}
            aria-invalid={Boolean(errors.vendor)}
            aria-describedby={errors.vendor ? 'expense-vendor-error' : undefined}
            className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
          />
          {errors.vendor && (
            <p
              id="expense-vendor-error"
              className="mt-1.5 text-[13px] font-medium text-[var(--status-red-text)]"
            >
              {errors.vendor}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            Payment status
            <select className="block w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] p-2"
              value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value as 'paid' | 'unpaid')}>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </label>
          <label className="space-y-1">
            Receipt reference
            <input className="block w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] p-2"
              value={receiptReference} onChange={(event) => setReceiptReference(event.target.value)} />
          </label>
        </div>
        {paymentStatus === 'unpaid' && (
          <label className="block space-y-1">
            Payment due date (optional)
            <input className="block w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] p-2"
              type="date" min={date || undefined} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </label>
        )}
        <div>
          <label
            htmlFor="expense-note"
            className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
          >
            Note (optional)
          </label>
          <textarea
            id="expense-note"
            rows={3}
            placeholder="Add invoice reference, OR number, or maintenance details..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
          />
        </div>
      </form>
    </SlideOverSheet>
  );
}
