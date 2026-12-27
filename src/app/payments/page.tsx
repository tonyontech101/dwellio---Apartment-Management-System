'use client';

import React, { useMemo, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import {
  formatDueCountdown,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
} from '@/lib/domain/format';
import type { InvoiceStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type LedgerTab = 'invoices' | 'transactions';
type StatusFilter = 'all' | InvoiceStatus;

export default function PaymentsPage() {
  const { state, metrics, openSheet } = useDwellio();
  const [tab, setTab] = useState<LedgerTab>('invoices');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filteredInvoices = useMemo(() => {
    const activeSet = metrics.allInvoices.filter(
      (i) =>
        i.invoice.billingMonth === metrics.currentBillingMonth ||
        i.invoice.billingMonth === '2027-01' ||
        i.remaining > 0
    );
    if (statusFilter === 'all') return activeSet;
    return activeSet.filter((i) => i.status === statusFilter);
  }, [metrics.allInvoices, metrics.currentBillingMonth, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<LedgerTab>
          ariaLabel="Payments view"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'invoices', label: 'Invoices' },
            {
              value: 'transactions',
              label: 'Transactions',
              count: metrics.recentTransactions.length,
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          {tab === 'invoices' && (
            <SegmentedControl<StatusFilter>
              size="sm"
              ariaLabel="Filter invoices by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'overdue', label: 'Overdue', count: metrics.overdueCount },
                { value: 'pending', label: 'Pending', count: metrics.pendingCount },
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'paid', label: 'Paid' },
              ]}
            />
          )}

          <button
            type="button"
            onClick={() => openSheet({ type: 'generate-bills' })}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Generate Monthly Bills</span>
          </button>
        </div>
      </div>

      {tab === 'invoices' ? (
        <Card>
          <CardHeader
            title="Rent invoices (Dec 2026 & upcoming)"
            subtitle={`${filteredInvoices.length} ${filteredInvoices.length === 1 ? 'invoice' : 'invoices'} · ${formatPHP(metrics.uncollectedTotal)} active uncollected balance`}
          />
          <div className="overflow-x-auto border-t border-[var(--border-row)]">
            {filteredInvoices.length === 0 ? (
              <div className="p-5">
                <EmptyState message="No invoices match this status filter." />
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                    <th scope="col" className="py-2.5 pl-5 pr-3">Tenant &amp; unit</th>
                    <th scope="col" className="py-2.5 px-3">Billing cycle</th>
                    <th scope="col" className="py-2.5 px-3">Due date</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Due</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Balance</th>
                    <th scope="col" className="py-2.5 pl-3 pr-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-row)]">
                  {filteredInvoices.map((item) => (
                    <tr
                      key={item.invoice.id}
                      className="hover:bg-[var(--bg-surface-secondary)] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {item.tenant.fullName}
                        </div>
                        <div className="text-[13px] text-[var(--text-secondary)]">
                          {item.property.shortName} · Unit {item.unit.code}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">
                        {formatMonthLabel(item.invoice.billingMonth)}
                      </td>
                      <td className="num py-3 px-3 text-[var(--text-secondary)]">
                        <div>{formatShortDate(item.invoice.dueDate)}</div>
                        {item.remaining > 0 && (
                          <div className="text-[13px]">
                            {formatDueCountdown(item.invoice.dueDate, state.referenceDate)}
                          </div>
                        )}
                      </td>
                      <td className="num py-3 px-3 text-right text-[var(--text-secondary)]">
                        {formatPHP(item.invoice.amountDue)}
                      </td>
                      <td className="num py-3 px-3 text-right font-semibold text-[var(--text-primary)]">
                        {formatPHP(item.remaining)}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        {item.remaining > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              openSheet({
                                type: 'record-payment',
                                invoiceId: item.invoice.id,
                              })
                            }
                            className="h-8 rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
                          >
                            Record payment
                          </button>
                        ) : (
                          <StatusBadge label="Paid" tone="green" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader
            title="Settled transactions"
            subtitle="Showing latest 40 rent payments in current scope"
          />
          <div className="overflow-x-auto border-t border-[var(--border-row)]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                  <th scope="col" className="py-2.5 pl-5 pr-3">Tenant &amp; unit</th>
                  <th scope="col" className="py-2.5 px-3">Channel</th>
                  <th scope="col" className="py-2.5 px-3">Reference</th>
                  <th scope="col" className="py-2.5 px-3">Date</th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)]">
                {metrics.recentTransactions.slice(0, 40).map((item) => (
                  <tr
                    key={item.transaction.id}
                    tabIndex={0}
                    onClick={() =>
                      openSheet({
                        type: 'transaction-receipt',
                        transactionId: item.transaction.id,
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openSheet({
                          type: 'transaction-receipt',
                          transactionId: item.transaction.id,
                        });
                      }
                    }}
                    className="hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {item.tenant.fullName}
                      </div>
                      <div className="text-[13px] text-[var(--text-secondary)]">
                        {item.property.shortName} · Unit {item.unit.code}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge label={item.transaction.method} tone="neutral" />
                    </td>
                    <td className="num py-3 px-3 text-[var(--text-secondary)]">
                      {item.transaction.referenceNo}
                    </td>
                    <td className="num py-3 px-3 text-[var(--text-secondary)]">
                      {formatShortDate(item.transaction.paidAt)}
                    </td>
                    <td className="num py-3 pl-3 pr-5 text-right font-semibold text-[var(--text-primary)]">
                      {formatPHP(item.transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
