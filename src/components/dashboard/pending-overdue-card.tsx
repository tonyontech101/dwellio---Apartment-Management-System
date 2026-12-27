'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatDueCountdown, formatPHP } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type QueueFilter = 'all' | 'overdue' | 'pending';

export function PendingOverdueCard() {
  const { state, metrics, openSheet } = useDwellio();
  const [filter, setFilter] = useState<QueueFilter>('all');

  const items = useMemo(() => {
    if (filter === 'overdue') return metrics.overduePayments;
    if (filter === 'pending') return metrics.pendingPayments;
    return [...metrics.overduePayments, ...metrics.pendingPayments];
  }, [filter, metrics.overduePayments, metrics.pendingPayments]);

  const visible = items.slice(0, 5);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Pending & overdue payments"
        subtitle={`${formatPHP(metrics.uncollectedTotal)} uncollected across ${metrics.overdueCount + metrics.pendingCount} invoices`}
        action={
          <SegmentedControl<QueueFilter>
            size="sm"
            ariaLabel="Filter pending and overdue payments"
            value={filter}
            onChange={setFilter}
            options={[
              {
                value: 'all',
                label: 'All',
                count: metrics.overdueCount + metrics.pendingCount,
              },
              { value: 'overdue', label: 'Overdue', count: metrics.overdueCount },
              { value: 'pending', label: 'Pending', count: metrics.pendingCount },
            ]}
          />
        }
      />

      <div className="flex-1 px-5 pb-3">
        {visible.length === 0 ? (
          <EmptyState message="All rent invoices in this filter are settled." />
        ) : (
          <ul className="divide-y divide-[var(--border-row)]">
            {visible.map((item) => {
              const isOverdue = item.status === 'overdue';
              const isPartial = item.invoice.amountPaid > 0;
              return (
                <li
                  key={item.invoice.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openSheet({ type: 'unit-inspector', unitId: item.unit.id })
                        }
                        className="text-[14px] font-medium text-[var(--text-primary)] hover:text-[var(--tint-blue-text)] truncate cursor-pointer text-left"
                      >
                        {item.tenant.fullName}
                      </button>
                      <StatusBadge
                        label={formatDueCountdown(item.invoice.dueDate, state.referenceDate)}
                        tone={isOverdue ? 'red' : 'orange'}
                      />
                    </div>
                    <div className="mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                      {item.property.shortName} · Unit {item.unit.code}
                      {isPartial
                        ? ` · Partial (${formatPHP(item.invoice.amountPaid)} paid)`
                        : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="num text-[14px] font-semibold text-[var(--text-primary)] text-right">
                      {formatPHP(item.remaining)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'record-payment',
                          invoiceId: item.invoice.id,
                        })
                      }
                      className="h-8 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
                    >
                      Pay
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-[var(--border-row)] px-5 py-3 text-[13px]">
        <span className="num text-[var(--text-secondary)]">
          Showing {visible.length} of {items.length}
        </span>
        <Link
          href="/owner/payments"
          className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline"
        >
          <span>View all in Payments</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>
    </Card>
  );
}
