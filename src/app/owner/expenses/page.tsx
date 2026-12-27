'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatFullDate, formatMonthLabel, formatPHP } from '@/lib/domain/format';
import type { ExpenseCategory } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Utilities',
  'Maintenance',
  'Staff Payroll',
  'Property Tax',
  'Insurance',
  'Supplies',
  'Other',
];

type CategoryFilter = 'all' | ExpenseCategory;

export default function OwnerExpensesPage() {
  const { state, financialMetrics, period, openSheet, deleteExpense, markExpensePaid } = useDwellio();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const isMonthly = period === 'monthly';
  const periodLabel = isMonthly
    ? formatMonthLabel(financialMetrics.currentBillingMonth)
    : financialMetrics.currentYear;

  const propertyById = useMemo(
    () => new Map(state.properties.map((p) => [p.id, p])),
    [state.properties]
  );

  const periodExpenses = useMemo(() => {
    if (!isMonthly) return financialMetrics.expenses;
    return financialMetrics.expenses.filter(
      (exp) => exp.date.slice(0, 7) === financialMetrics.currentBillingMonth
    );
  }, [financialMetrics.expenses, financialMetrics.currentBillingMonth, isMonthly]);

  const filteredExpenses = useMemo(() => {
    if (categoryFilter === 'all') return periodExpenses;
    return periodExpenses.filter((exp) => exp.category === categoryFilter);
  }, [periodExpenses, categoryFilter]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [filteredExpenses]
  );

  return (
    <Card>
      <CardHeader
        title="Operating expenses ledger"
        subtitle={`${periodLabel} · ${filteredExpenses.length} ${filteredExpenses.length === 1 ? 'entry' : 'entries'} totaling ${formatPHP(filteredTotal)}`}
        action={
          <button
            type="button"
            onClick={() => openSheet({ type: 'add-expense' })}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Record Expense</span>
          </button>
        }
      />

      {/* Category Filter Strip */}
      <div
        role="group"
        aria-label="Filter expenses by category"
        className="flex flex-wrap items-center gap-1.5 px-5 pb-3"
      >
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          aria-pressed={categoryFilter === 'all'}
          className={`h-7 rounded-[7px] border px-2.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            categoryFilter === 'all'
              ? 'border-[var(--border-control)] bg-[var(--bg-surface-secondary)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          All <span className="num ml-1 text-[var(--text-secondary)]">{periodExpenses.length}</span>
        </button>

        {EXPENSE_CATEGORIES.map((category) => {
          const active = categoryFilter === category;
          const count = periodExpenses.filter((e) => e.category === category).length;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              aria-pressed={active}
              className={`h-7 rounded-[7px] border px-2.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[var(--border-control)] bg-[var(--bg-surface-secondary)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {category}
              {count > 0 && (
                <span className="num ml-1 text-[var(--text-secondary)]">{count}</span>
              )}
          </button>
        );
      })}
    </div>

    {/* Ledger Table */}
    <div className="overflow-x-auto border-t border-[var(--border-row)]">
      {filteredExpenses.length === 0 ? (
        <div className="p-5">
          <EmptyState
            message={
              categoryFilter === 'all'
                ? `No operating expenses recorded for ${periodLabel}.`
                : `No ${categoryFilter.toLowerCase()} expenses recorded for ${periodLabel}.`
            }
            action={
              <button
                type="button"
                onClick={() => openSheet({ type: 'add-expense' })}
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Record Expense</span>
              </button>
            }
          />
        </div>
      ) : (
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
              <th scope="col" className="py-2.5 pl-5 pr-3">Date</th>
              <th scope="col" className="py-2.5 px-3">Expense &amp; vendor</th>
              <th scope="col" className="py-2.5 px-3">Property</th>
              <th scope="col" className="py-2.5 px-3">Category</th>
              <th scope="col" className="py-2.5 px-3">Status</th>
              <th scope="col" className="py-2.5 px-3 text-right">Amount</th>
              <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-row)]">
            {filteredExpenses.map((exp) => {
              const propertyLabel =
                exp.propertyId === 'portfolio'
                  ? 'Shared portfolio'
                  : propertyById.get(exp.propertyId)?.name ?? exp.propertyId;
              return (
                <tr
                  key={exp.id}
                  className="hover:bg-[var(--bg-surface-secondary)] transition-colors"
                >
                  <td className="num whitespace-nowrap py-3 pl-5 pr-3 text-[var(--text-secondary)]">
                    {formatFullDate(exp.date)}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-[var(--text-primary)]">
                      {exp.title}
                    </div>
                    <div className="text-[13px] text-[var(--text-secondary)]">
                      {exp.vendor}
                      {exp.receiptReference && <div>Receipt {exp.receiptReference}</div>}
                      {exp.note ? ` · ${exp.note}` : ''}
                    </div>
                  </td>
                  <td className="whitespace-nowrap py-3 px-3 text-[var(--text-secondary)]">
                    {propertyLabel}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge label={exp.category} tone="neutral" />
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge label={exp.paymentStatus === 'unpaid' ? 'Unpaid' : 'Paid'}
                      tone={exp.paymentStatus === 'unpaid' ? 'orange' : 'neutral'} />
                  </td>
                  <td className="num whitespace-nowrap py-3 px-3 text-right font-semibold text-[var(--text-primary)]">
                    {formatPHP(exp.amount)}
                  </td>
                  <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right">
                    {exp.paymentStatus === 'unpaid' && (
                      <button type="button" onClick={() => markExpensePaid(exp.id)}
                        className="mr-2 rounded-md px-2 py-1 text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)]">
                        Mark paid
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteExpense({ expenseId: exp.id })}
                      aria-label={`Delete ${exp.title}`}
                      className="inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--status-red-bg)] hover:text-[var(--status-red-text)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  </Card>
  );
}
