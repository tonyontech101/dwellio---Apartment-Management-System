'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatPHP, formatShortDate } from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export function RecentTransactionsCard() {
  const { metrics, openSheet } = useDwellio();
  const visible = metrics.recentTransactions.slice(0, 5);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Recent transactions"
        subtitle="Latest rent payments settled across your portfolio"
        action={
          <span className="num text-[13px] text-[var(--text-secondary)]">
            {metrics.recentTransactions.length} total
          </span>
        }
      />

      <div className="flex-1 px-5 pb-3">
        {visible.length === 0 ? (
          <EmptyState message="No rent transactions recorded yet for this property." />
        ) : (
          <ul className="divide-y divide-[var(--border-row)]">
            {visible.map((item) => (
              <li key={item.transaction.id}>
                <button
                  type="button"
                  onClick={() =>
                    openSheet({
                      type: 'transaction-receipt',
                      transactionId: item.transaction.id,
                    })
                  }
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-[var(--bg-surface-secondary)] -mx-2 px-2 rounded-[8px] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                        {item.tenant.fullName}
                      </span>
                      <StatusBadge label={item.transaction.method} tone="neutral" />
                    </div>
                    <div className="num mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                      {item.property.shortName} · Unit {item.unit.code} ·{' '}
                      {formatShortDate(item.transaction.paidAt)}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="num text-[14px] font-semibold text-[var(--text-primary)]">
                      {formatPHP(item.transaction.amount)}
                    </div>
                    <div className="num text-[12px] text-[var(--text-tertiary)]">
                      {item.transaction.referenceNo}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-[var(--border-row)] px-5 py-3 text-[13px]">
        <span className="num text-[var(--text-secondary)]">
          Showing {visible.length} latest entries
        </span>
        <Link
          href="/owner/payments"
          className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline"
        >
          <span>Full ledger</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>
    </Card>
  );
}
