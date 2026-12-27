'use client';

import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMonthLabel, formatPercent, formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';

export function ExpenseCategoryCard() {
  const { financialMetrics, period } = useDwellio();
  const isMonthly = period === 'monthly';
  const periodLabel = isMonthly
    ? formatMonthLabel(financialMetrics.currentBillingMonth)
    : financialMetrics.currentYear;
  const operatingExpenses = isMonthly
    ? financialMetrics.monthlyExpenses
    : financialMetrics.annualExpenses;
  const expensesByCategory = isMonthly
    ? financialMetrics.monthlyExpensesByCategory
    : financialMetrics.annualExpensesByCategory;

  return (
    <Card className="min-w-0">
      <CardHeader
        title="Expenses by category"
        subtitle={periodLabel}
      />

      <div className="border-t border-[var(--border-row)] px-5 py-4">
        {expensesByCategory.length === 0 ? (
          <EmptyState message="No operating expenses recorded for this period." />
        ) : (
          <ul className="space-y-3.5">
            {expensesByCategory.map((item) => (
              <li key={item.category}>
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <div className="min-w-0">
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

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-row)] px-5 py-3 text-[13px] text-[var(--text-secondary)]">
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
  );
}
