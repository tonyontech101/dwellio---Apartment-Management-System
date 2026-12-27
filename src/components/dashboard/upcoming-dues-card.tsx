'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  formatDueCountdown,
  formatMonthShort,
  formatPHP,
  formatShortDate,
} from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

export function UpcomingDuesCard() {
  const { state, metrics, openSheet } = useDwellio();
  const visible = metrics.upcomingDueDates.slice(0, 5);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Upcoming rent due dates"
        subtitle={`Next 14 days · ${formatPHP(metrics.upcomingDueTotal)} scheduled`}
        action={
          <span className="num text-[13px] font-medium text-[var(--text-secondary)]">
            {metrics.upcomingDueDates.length} bills
          </span>
        }
      />

      <div className="flex-1 px-5 pb-3">
        {visible.length === 0 ? (
          <EmptyState message="No unpaid rent bills due in the next 14 days." />
        ) : (
          <ul className="divide-y divide-[var(--border-row)]">
            {visible.map((item) => {
              const isCurrentCycle = item.status === 'pending';
              const countdown = formatDueCountdown(
                item.invoice.dueDate,
                state.referenceDate
              );
              return (
                <li
                  key={item.invoice.id}
                  className="flex items-center justify-between gap-2.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="num flex h-9 w-[50px] shrink-0 flex-col items-center justify-center rounded-[8px] bg-[var(--bg-surface-secondary)] text-center">
                      <span className="text-[12px] font-semibold leading-tight text-[var(--text-primary)]">
                        {formatShortDate(item.invoice.dueDate)}
                      </span>
                      <span className="text-[11px] leading-tight text-[var(--text-tertiary)]">
                        {formatMonthShort(item.invoice.billingMonth)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                          {item.tenant.fullName}
                        </span>
                        <span className="hidden sm:inline-flex">
                          <StatusBadge
                            label={countdown}
                            tone={isCurrentCycle ? 'orange' : 'neutral'}
                          />
                        </span>
                      </div>
                      <div className="mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                        {item.property.shortName} · Unit {item.unit.code}
                        <span className="sm:hidden"> · {countdown}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                      className="h-8 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                    >
                      Record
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
          Showing {visible.length} of {metrics.upcomingDueDates.length}
        </span>
        <Link
          href="/owner/payments"
          className="inline-flex items-center gap-1 font-medium text-[var(--tint-blue-text)] hover:underline"
        >
          <span>Full schedule</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>
    </Card>
  );
}
