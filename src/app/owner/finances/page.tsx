'use client';

import { formatMonthLabel, formatPercent, formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { CashflowChart } from '@/components/finances/cashflow-chart';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export default function OwnerFinancesPage() {
  const { metrics, financialMetrics, period } = useDwellio();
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
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
        <div className="xl:col-span-8">
          <CashflowChart />
        </div>

        <div className="xl:col-span-4 self-start">
          <Card>
            <CardHeader
              title="Expenses by category"
              subtitle={`${isMonthly ? formatMonthLabel(financialMetrics.currentBillingMonth) : `${financialMetrics.currentYear} full year`} · sorted by spend`}
            />

            <div className="border-t border-[var(--border-row)] px-5 py-4">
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
        </div>
      </div>

    </div>
  );
}
