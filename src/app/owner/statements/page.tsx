'use client';

import { useRef, useState } from 'react';
import { downloadCsv, printStatement } from '@/components/finances/finance-export';
import { Card, CardHeader } from '@/components/ui/card';
import { formatFullDate, formatMonthLabel } from '@/lib/domain/format';
import { selectMonthlyStatement } from '@/lib/domain/monthly-statement';
import type { PropertyScope } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const control = 'rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-[13px]';
const cell = 'whitespace-nowrap border-b border-[var(--border-row)] px-2.5 py-2 text-right first:text-left';

export default function MonthlyStatementPage() {
  const { state, scope } = useDwellio();
  const [month, setMonth] = useState(state.referenceDate.slice(0, 7));
  const [property, setProperty] = useState<PropertyScope>(scope);
  const [printError, setPrintError] = useState(false);
  const report = useRef<HTMLElement>(null);
  const statement = selectMonthlyStatement(state, month, property);
  const propertyLabel = state.properties.find((item) => item.id === property)?.name ?? 'All properties';
  const totals = [
    ['Billed for month', statement.billed],
    ['Payments received', statement.collected],
    ['Outstanding for month', statement.outstanding],
    ['Paid expenses', statement.paidExpenses],
    ['Net cash income', statement.netIncome],
  ] as const;
  const deposits = [
    ['Opening balance', statement.deposits.opening],
    ['Received', statement.deposits.received],
    ['Refunded', statement.deposits.refunded],
    ['Deducted', statement.deposits.deducted],
    ['Closing balance', statement.deposits.closing],
  ] as const;

  function exportCsv() {
    downloadCsv(`dwellio-statement-${month}.csv`, [
      ['Monthly statement', month, propertyLabel, 'Through', statement.cutoff],
      [],
      ['Summary', 'Amount (PHP)'], ...totals,
      [],
      ['Property', 'Billed (PHP)', 'Received (PHP)', 'Outstanding (PHP)'],
      ...statement.rows.map((row) => [row.property, row.billed, row.collected, row.outstanding]),
      [],
      ['Paid expense category', 'Amount (PHP)'], ...statement.expensesByCategory,
      [],
      ['Current unpaid bill', 'Property', 'Vendor', 'Due date', 'Amount (PHP)'],
      ...statement.unpaid.map((bill) => [bill.title, bill.property, bill.vendor, bill.dueDate ?? '', bill.amount]),
      [],
      ['Security deposits', 'Amount (PHP)'], ...deposits,
    ]);
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 p-4">
          <div className="flex flex-wrap gap-3">
            <label className="grid gap-1 text-[13px] font-medium">Statement month
              <input type="month" className={control} value={month}
                min="2000-01" max={state.referenceDate.slice(0, 7)}
                onChange={(event) => {
                  const value = event.target.value;
                  if (event.target.validity.valid && /^\d{4}-\d{2}$/.test(value)) setMonth(value);
                }} />
            </label>
            <label className="grid min-w-0 gap-1 text-[13px] font-medium">Property
              <select className={control} value={property} onChange={(event) => setProperty(event.target.value)}>
                <option value="all">All properties</option>
                {state.properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={control} onClick={exportCsv}>Download CSV</button>
            <button type="button" className="rounded-lg bg-[var(--tint-blue)] px-3 py-2 text-[13px] font-medium text-white"
              onClick={() => { if (report.current) setPrintError(!printStatement(report.current)); }}>Print / Save as PDF</button>
          </div>
        </div>
        {printError && <p role="alert" className="px-4 pb-4">Allow pop-ups to open the print preview.</p>}
      </Card>
      <article ref={report} className="space-y-4">
        <Card>
          <CardHeader title={formatMonthLabel(month)} subtitle={`${propertyLabel} · Through ${formatFullDate(statement.cutoff)}`} />
          <dl className="grid grid-cols-2 gap-4 border-t border-[var(--border-row)] p-5 sm:grid-cols-3 xl:grid-cols-5">
            {totals.map(([label, amount]) => (
              <div key={label}>
                <dt className="text-[13px] text-[var(--text-secondary)]">{label}</dt>
                <dd className="num font-semibold sm:text-lg">{currency.format(amount)}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader title="Rent and other invoice charges" subtitle="Receipts follow the payment date. Outstanding covers invoices billed for the selected month." />
          <div className="overflow-x-auto px-3 pb-3">
            <table className="w-full text-[13px]">
              <thead><tr>{['Property', 'Billed', 'Received', 'Outstanding'].map((title) => <th key={title} scope="col" className={cell}>{title}</th>)}</tr></thead>
              <tbody>{statement.rows.map((row, index) => (
                <tr key={index}>
                  <th scope="row" className={cell}>{row.property}</th>
                  {[row.billed, row.collected, row.outstanding].map((amount, index) => <td key={index} className={`num ${cell}`}>{currency.format(amount)}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Paid expenses by category" />
            <dl className="space-y-2 border-t border-[var(--border-row)] px-5 py-4">
              {statement.expensesByCategory.map(([category, amount]) => (
                <div className="flex justify-between gap-2" key={category}>
                  <dt>{category}</dt><dd className="num font-medium">{currency.format(amount)}</dd>
                </div>
              ))}
              {!statement.expensesByCategory.length && <div>No paid expenses for this month.</div>}
            </dl>
          </Card>
          <Card>
            <CardHeader title="Security deposits" subtitle="Separate from net cash income" />
            <dl className="space-y-2 border-t border-[var(--border-row)] px-5 py-4">
              {deposits.map(([label, amount]) => (
                <div className="flex justify-between gap-2" key={label}>
                  <dt>{label}</dt><dd className="num font-medium">{currency.format(amount)}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
        <Card>
          <CardHeader title="Current unpaid bills" subtitle={`As of ${formatFullDate(state.referenceDate)} · earliest due first`} />
          {statement.unpaid.length ? (
            <div className="overflow-x-auto px-3 pb-3">
              <table className="w-full text-[13px]">
                <thead><tr>{['Bill', 'Property', 'Due date', 'Amount'].map((title) => <th key={title} scope="col" className={cell}>{title}</th>)}</tr></thead>
                <tbody>{statement.unpaid.map((bill) => (
                  <tr key={bill.id}>
                    <th scope="row" className={cell}>{bill.title}<small className="block text-[var(--text-secondary)]">{bill.vendor}</small></th>
                    <td className={cell}>{bill.property}</td>
                    <td className={cell}>{bill.dueDate ? formatFullDate(bill.dueDate) : 'No due date'}</td>
                    <td className={`num ${cell}`}>{currency.format(bill.amount)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="px-5 pb-4 text-[var(--text-secondary)]">No unpaid bills in this scope.</p>}
        </Card>
      </article>
    </div>
  );
}
