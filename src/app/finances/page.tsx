'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  formatFullDate,
  formatMonthLabel,
  formatPercent,
  formatPHP,
} from '@/lib/domain/format';
import type { ExpenseCategory } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { CashflowChart } from '@/components/finances/cashflow-chart';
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

export default function FinancesPage() {
  const {
    state,
    metrics,
    financialMetrics,
    period,
    openSheet,
    deleteExpense,
  } = useDwellio();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const isMonthly = period === 'monthly';
  const periodLabel = isMonthly
    ? formatMonthLabel(financialMetrics.currentBillingMonth)
    : financialMetrics.currentYear;

  const collectedRevenue = isMonthly
    ? financialMetrics.monthlyRevenue
    : financialMetrics.annualRevenue;
  const operatingExpenses = isMonthly
    ? financialMetrics.monthlyExpenses
    : financialMetrics.annualExpenses;
  const netProfit = isMonthly
    ? financialMetrics.monthlyNetProfit
    : financialMetrics.annualNetProfit;
  const profitMargin = isMonthly
    ? financialMetrics.monthlyProfitMargin
    : financialMetrics.annualProfitMargin;
  const expenseRatio =
    collectedRevenue > 0 ? (operatingExpenses / collectedRevenue) * 100 : 0;

  const companionRevenueSubline = isMonthly
    ? `Annual: ${formatPHP(financialMetrics.annualRevenue)}`
    : `${formatMonthLabel(financialMetrics.currentBillingMonth)}: ${formatPHP(financialMetrics.monthlyRevenue)}`;

  const expensesByCategory = isMonthly
    ? financialMetrics.monthlyExpensesByCategory
    : financialMetrics.annualExpensesByCategory;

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
    <div className="space-y-4">
      {/* Band 1: 4-Column Apple Hairline Financial Strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
          {/* 1. Collected revenue */}
          <div className="p-5 sm:border-b sm:border-r sm:border-[var(--border-separator)] xl:border-b-0 xl:border-r-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Collected revenue ({periodLabel})
            </div>
            <div className="num mt-2 text-[28px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {formatPHP(collectedRevenue)}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {companionRevenueSubline}
            </div>
          </div>

          {/* 2. Operating expenses */}
          <div className="p-5 sm:border-b sm:border-[var(--border-separator)] xl:border-b-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Operating expenses ({isMonthly ? 'Dec' : financialMetrics.currentYear})
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {formatPHP(operatingExpenses)}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {formatPercent(expenseRatio)} of revenue
            </div>
          </div>

          {/* 3. Net profit */}
          <div className="p-5 sm:border-r sm:border-[var(--border-separator)] xl:border-r-0">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Net profit ({isMonthly ? 'Dec' : financialMetrics.currentYear})
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {formatPHP(netProfit)}
            </div>
            <div
              className={`num mt-2 text-[13px] font-medium ${
                netProfit >= 0
                  ? 'text-[var(--status-green-text)]'
                  : 'text-[var(--status-red-text)]'
              }`}
            >
              {formatPercent(profitMargin)} profit margin
            </div>
          </div>

          {/* 4. Outstanding balances */}
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Outstanding balances
            </div>
            <div className="num mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
              {formatPHP(financialMetrics.outstandingBalances)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
              {metrics.overdueCount > 0 ? (
                <span className="num font-medium text-[var(--status-red-text)]">
                  {metrics.overdueCount} overdue ({formatPHP(metrics.overdueTotal)})
                </span>
              ) : (
                <span className="text-[var(--text-secondary)]">0 overdue</span>
              )}
              <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                ·
              </span>
              {metrics.pendingCount > 0 ? (
                <span className="num font-medium text-[var(--status-orange-text)]">
                  {metrics.pendingCount} pending ({formatPHP(metrics.pendingTotal)})
                </span>
              ) : (
                <span className="text-[var(--text-secondary)]">0 pending</span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Band 2: Analytics Pair (Cashflow Chart + Expenses by Category) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8 flex flex-col [&>*]:flex-1">
          <CashflowChart />
        </div>

        <div className="xl:col-span-4 flex flex-col [&>*]:flex-1">
          <Card className="flex flex-col">
            <CardHeader
              title="Expenses by category"
              subtitle={`${isMonthly ? formatMonthLabel(financialMetrics.currentBillingMonth) : `${financialMetrics.currentYear} full year`} · sorted by spend`}
            />

            <div className="flex-1 border-t border-[var(--border-row)] px-5 py-3.5">
              {expensesByCategory.length === 0 ? (
                <EmptyState message="No operating expenses recorded for this period." />
              ) : (
                <ul className="space-y-3.5">
                  {expensesByCategory.map((item) => (
                    <li key={item.category}>
                      <div className="flex items-baseline justify-between gap-2 text-[13px]">
                        <div className="min-w-0 truncate">
                          <span className="font-medium text-[var(--text-primary)]">
                            {item.category}
                          </span>
                          <span className="num ml-1.5 text-[var(--text-secondary)]">
                            ({item.count})
                          </span>
                        </div>
                        <div className="num flex shrink-0 items-baseline gap-2.5 text-right">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {formatPHP(item.amount)}
                          </span>
                          <span className="w-11 text-[var(--text-secondary)]">
                            {formatPercent(item.percentage)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-[var(--bg-surface-secondary)]">
                        <div
                          className="h-full rounded-full bg-[var(--tint-blue)] transition-[width] duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(0, item.percentage))}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-row)] px-5 py-3 text-[13px] text-[var(--text-secondary)]">
              <span className="num">
                {expensesByCategory.length}{' '}
                {expensesByCategory.length === 1 ? 'category' : 'categories'}
              </span>
              <span className="num">
                Total:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {formatPHP(operatingExpenses)}
                </strong>
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Band 3: Operating Expenses Ledger */}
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
                          {exp.note ? ` · ${exp.note}` : ''}
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3 px-3 text-[var(--text-secondary)]">
                        {propertyLabel}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge label={exp.category} tone="neutral" />
                      </td>
                      <td className="num whitespace-nowrap py-3 px-3 text-right font-semibold text-[var(--text-primary)]">
                        {formatPHP(exp.amount)}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right">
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
    </div>
  );
}
