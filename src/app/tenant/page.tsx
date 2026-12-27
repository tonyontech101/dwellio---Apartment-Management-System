'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import {
  formatDueCountdown,
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
  formatTimeStamp,
} from '@/lib/domain/format';
import type {
  ConcernStatus,
  InvoiceStatus,
  NotificationType,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

const INVOICE_STATUS_META: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  overdue: { label: 'Overdue', tone: 'red' },
  pending: { label: 'Pending', tone: 'orange' },
  upcoming: { label: 'Upcoming', tone: 'blue' },
  paid: { label: 'Paid', tone: 'green' },
};

const CONCERN_STATUS_META: Record<ConcernStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'red' },
  in_progress: { label: 'In progress', tone: 'orange' },
  resolved: { label: 'Resolved', tone: 'green' },
};

const NOTICE_TYPE_META: Record<NotificationType, { label: string; tone: BadgeTone }> = {
  overdue_alert: { label: 'Overdue Alert', tone: 'red' },
  rent_reminder: { label: 'Rent Reminder', tone: 'orange' },
  payment_confirmation: { label: 'Payment Confirmation', tone: 'green' },
  announcement: { label: 'Announcement', tone: 'blue' },
};

export default function TenantHomePage() {
  const { state, tenantMetrics, openSheet } = useDwellio();

  if (!tenantMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="Select an active resident account to view lease details." />
      </Card>
    );
  }

  const currentYear = state.referenceDate.slice(0, 4);
  const recentReceipts = tenantMetrics.transactions.slice(0, 4);
  const recentConcerns = tenantMetrics.concerns.slice(0, 3);
  const recentNotices = tenantMetrics.notices.slice(0, 3);

  const pendingCurrentCount = tenantMetrics.unpaidInvoices.filter(
    (inv) => inv.status === 'pending'
  ).length;

  const balanceStatusLabel = (() => {
    if (tenantMetrics.overdueInvoices.length > 0) {
      return {
        text: `${tenantMetrics.overdueInvoices.length} overdue ${
          tenantMetrics.overdueInvoices.length === 1 ? 'bill' : 'bills'
        }`,
        className: 'font-medium text-[var(--status-red-text)]',
      };
    }
    if (pendingCurrentCount > 0 || tenantMetrics.currentBalanceDue > 0) {
      return {
        text: 'Pending current rent',
        className: 'font-medium text-[var(--status-orange-text)]',
      };
    }
    return {
      text: 'Settled for current cycle',
      className: 'font-medium text-[var(--status-green-text)]',
    };
  })();

  return (
    <div className="space-y-5">
      {/* Band 1: 3-column hairline summary strip */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-separator)] md:grid-cols-3 md:divide-y-0 md:divide-x">
          {/* 1. Current balance due */}
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Current balance due
            </div>
            <div className="num mt-2 text-[28px] font-bold leading-none tracking-[-0.025em] text-[var(--text-primary)]">
              {formatPHP(tenantMetrics.currentBalanceDue)}
            </div>
            <div className="num mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px]">
              <span className={balanceStatusLabel.className}>
                {balanceStatusLabel.text}
              </span>
              {tenantMetrics.pendingSubmissionTotal > 0 && (
                <>
                  <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                    ·
                  </span>
                  <span className="font-medium text-[var(--status-orange-text)]">
                    {formatPHP(tenantMetrics.pendingSubmissionTotal)} pending verification
                  </span>
                </>
              )}
            </div>
          </div>

          {/* 2. Next rent due */}
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              Next rent due
            </div>
            {tenantMetrics.nextDueInvoice ? (
              <>
                <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                  <span className="num text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
                    {formatShortDate(tenantMetrics.nextDueInvoice.invoice.dueDate)}
                  </span>
                  <span
                    className={`num text-[13px] font-medium ${
                      tenantMetrics.nextDueInvoice.status === 'overdue'
                        ? 'text-[var(--status-red-text)]'
                        : tenantMetrics.nextDueInvoice.status === 'pending'
                          ? 'text-[var(--status-orange-text)]'
                          : 'text-[var(--tint-blue-text)]'
                    }`}
                  >
                    {formatDueCountdown(
                      tenantMetrics.nextDueInvoice.invoice.dueDate,
                      state.referenceDate
                    )}
                  </span>
                </div>
                <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
                  {formatMonthLabel(tenantMetrics.nextDueInvoice.invoice.billingMonth)} ·{' '}
                  {formatPHP(tenantMetrics.nextDueInvoice.remaining)} remaining
                </div>
              </>
            ) : (
              <>
                <div className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--text-primary)]">
                  All caught up
                </div>
                <div className="mt-2 text-[13px] text-[var(--status-green-text)]">
                  No unpaid or upcoming rent bills
                </div>
              </>
            )}
          </div>

          {/* 3. My lease & unit */}
          <div className="p-5">
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              My lease &amp; unit
            </div>
            <div className="num mt-2 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-[var(--text-primary)]">
              {tenantMetrics.property.name} · Unit {tenantMetrics.unit.code}
            </div>
            <div className="num mt-2 text-[13px] text-[var(--text-secondary)]">
              {tenantMetrics.unit.type} · {formatPHP(tenantMetrics.unit.monthlyRent)}/mo · Ends{' '}
              {formatFullDate(tenantMetrics.tenant.leaseEnd)}
            </div>
          </div>
        </div>
      </Card>

      {/* Band 2: Unpaid Bills & Pending Submissions + Recent Receipts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {/* Left: Unpaid Bills & Pending Submissions */}
        <Card className="flex flex-col">
          <CardHeader
            title="Unpaid bills & pending submissions"
            subtitle={
              tenantMetrics.unpaidInvoices.length > 0
                ? `${tenantMetrics.unpaidInvoices.length} unpaid ${
                    tenantMetrics.unpaidInvoices.length === 1 ? 'bill' : 'bills'
                  }${
                    tenantMetrics.pendingSubmissions.length > 0
                      ? ` · ${tenantMetrics.pendingSubmissions.length} pending verification`
                      : ''
                  }`
                : 'No outstanding bills on your lease'
            }
            action={
              <Link
                href="/tenant/payments"
                className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
              >
                My Payments
              </Link>
            }
          />

          <div className="flex-1 border-t border-[var(--border-row)] px-5 py-3">
            {tenantMetrics.unpaidInvoices.length === 0 &&
            tenantMetrics.pendingSubmissions.length === 0 ? (
              <EmptyState message="All rent bills are settled with no pending transfers." />
            ) : (
              <div className="space-y-4">
                {tenantMetrics.unpaidInvoices.length > 0 && (
                  <ul className="divide-y divide-[var(--border-row)]">
                    {tenantMetrics.unpaidInvoices.map((item) => {
                      const statusMeta = INVOICE_STATUS_META[item.status];
                      return (
                        <li
                          key={item.invoice.id}
                          className="flex flex-col gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="num text-[14px] font-medium text-[var(--text-primary)]">
                                {formatMonthLabel(item.invoice.billingMonth)} Rent
                              </span>
                              <StatusBadge
                                label={statusMeta.label}
                                tone={statusMeta.tone}
                                dot
                              />
                            </div>
                            <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                              Due {formatFullDate(item.invoice.dueDate)} ·{' '}
                              {formatDueCountdown(item.invoice.dueDate, state.referenceDate)}
                            </div>
                            {item.invoice.amountPaid > 0 && (
                              <div className="num mt-0.5 text-[13px] text-[var(--text-secondary)]">
                                Paid {formatPHP(item.invoice.amountPaid)} of{' '}
                                {formatPHP(item.invoice.amountDue)}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1 shrink-0">
                            <span className="num text-[15px] font-semibold text-[var(--text-primary)]">
                              {formatPHP(item.remaining)}
                            </span>
                            <Link
                              href="/tenant/payments"
                              className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
                            >
                              <span>Pay Online</span>
                              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {tenantMetrics.pendingSubmissions.length > 0 && (
                  <div className="border-t border-[var(--border-row)] pt-3">
                    <div className="mb-2 text-[13px] font-medium text-[var(--text-secondary)]">
                      Awaiting verification
                    </div>
                    <ul className="space-y-2">
                      {tenantMetrics.pendingSubmissions.map((item) => (
                        <li
                          key={item.submission.id}
                          className="flex flex-col gap-1.5 rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="num text-[13px] font-medium text-[var(--text-primary)]">
                                Ref {item.submission.referenceNo}
                              </span>
                              <StatusBadge
                                label="Pending verification"
                                tone="orange"
                                dot
                              />
                            </div>
                            <div className="num mt-0.5 text-[13px] text-[var(--text-secondary)]">
                              {item.submission.method}
                              {item.invoice
                                ? ` · ${formatMonthLabel(item.invoice.billingMonth)}`
                                : ''}{' '}
                              · Submitted {formatShortDate(item.submission.submittedAt)}
                            </div>
                          </div>
                          <div className="num text-[14px] font-semibold text-[var(--text-primary)] shrink-0">
                            {formatPHP(item.submission.amount)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* Right: Recent Receipts & Payment History */}
        <Card className="flex flex-col">
          <CardHeader
            title="Recent receipts & payment history"
            subtitle={`Paid in ${currentYear}: ${formatPHP(tenantMetrics.totalPaidThisYear)}`}
            action={
              <Link
                href="/tenant/payments"
                className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
              >
                All receipts
              </Link>
            }
          />

          <div className="flex-1 border-t border-[var(--border-row)] px-5 py-3">
            {recentReceipts.length === 0 ? (
              <EmptyState message="No settled rent payments recorded yet." />
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {recentReceipts.map((item) => (
                  <li key={item.transaction.id}>
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'transaction-receipt',
                          transactionId: item.transaction.id,
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-surface-secondary)] -mx-2 px-2 rounded-[8px] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num text-[14px] font-medium text-[var(--text-primary)]">
                            {item.invoice
                              ? formatMonthLabel(item.invoice.billingMonth)
                              : 'Rent payment'}
                          </span>
                          <StatusBadge label={item.transaction.method} tone="neutral" />
                        </div>
                        <div className="num mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                          {formatFullDate(item.transaction.paidAt)} · Ref{' '}
                          {item.transaction.referenceNo}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="num text-[14px] font-semibold text-[var(--text-primary)]">
                          {formatPHP(item.transaction.amount)}
                        </span>
                        <ChevronRight
                          className="h-4 w-4 text-[var(--text-tertiary)]"
                          strokeWidth={1.75}
                        />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-[var(--border-row)] px-5 py-3 flex items-center justify-between gap-2 text-[13px]">
            <span className="text-[var(--text-secondary)]">
              Annual rent paid ({currentYear})
            </span>
            <span className="num font-semibold text-[var(--text-primary)]">
              {formatPHP(tenantMetrics.totalPaidThisYear)}
            </span>
          </div>
        </Card>
      </div>

      {/* Band 3: My Recent Concerns + Recent Building Notices */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: My Recent Concerns */}
        <Card className="flex flex-col">
          <CardHeader
            title="My recent concerns"
            subtitle={`${tenantMetrics.openConcernsCount} open · ${tenantMetrics.inProgressConcernsCount} in progress · ${tenantMetrics.resolvedConcernsCount} resolved`}
            action={
              <Link
                href="/tenant/concerns"
                className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
              >
                My Concerns
              </Link>
            }
          />

          <div className="flex-1 border-t border-[var(--border-row)] px-5 py-3">
            {recentConcerns.length === 0 ? (
              <EmptyState
                message="You haven't reported any maintenance issues or concerns."
                action={
                  <Link
                    href="/tenant/concerns"
                    className="inline-flex h-8 items-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors"
                  >
                    Report a concern
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {recentConcerns.map((item) => {
                  const statusMeta = CONCERN_STATUS_META[item.concern.status];
                  return (
                    <li key={item.concern.id} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14px] font-medium text-[var(--text-primary)]">
                              {item.concern.title}
                            </span>
                            {item.concern.isAnonymous && (
                              <StatusBadge label="Anonymous" tone="blue" />
                            )}
                          </div>
                          <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                            {item.concern.category} · Submitted{' '}
                            {formatFullDate(item.concern.createdAt)}
                          </div>
                          {item.concern.ownerNote && (
                            <p className="mt-1 text-[13px] text-[var(--text-secondary)] line-clamp-1">
                              Update: {item.concern.ownerNote}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0">
                          <StatusBadge
                            label={statusMeta.label}
                            tone={statusMeta.tone}
                            dot
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        {/* Right: Recent Building Notices & Reminders */}
        <Card className="flex flex-col">
          <CardHeader
            title="Recent building notices & reminders"
            subtitle={`${tenantMetrics.unreadNoticesCount} unread · ${tenantMetrics.notices.length} total`}
            action={
              <Link
                href="/tenant/notices"
                className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline whitespace-nowrap"
              >
                All notices
              </Link>
            }
          />

          <div className="flex-1 border-t border-[var(--border-row)] px-5 py-3">
            {recentNotices.length === 0 ? (
              <EmptyState message="No building notices or rent reminders yet." />
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {recentNotices.map((notice) => {
                  const typeMeta = NOTICE_TYPE_META[notice.type];
                  return (
                    <li
                      key={notice.id}
                      className="flex items-start gap-2.5 py-3 first:pt-1 last:pb-1"
                    >
                      <span
                        aria-label={notice.read ? undefined : 'Unread notice'}
                        aria-hidden={notice.read ? 'true' : undefined}
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notice.read ? 'bg-transparent' : 'bg-[var(--tint-blue)]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[14px] text-[var(--text-primary)] ${
                              notice.read ? 'font-medium' : 'font-semibold'
                            }`}
                          >
                            {notice.title}
                          </span>
                          <StatusBadge label={typeMeta.label} tone={typeMeta.tone} />
                        </div>
                        <p className="mt-1 text-[13px] text-[var(--text-secondary)] line-clamp-2">
                          {notice.message}
                        </p>
                        <div className="num mt-1 text-[13px] text-[var(--text-secondary)]">
                          {formatShortDate(notice.createdAt)} at{' '}
                          {formatTimeStamp(notice.createdAt)}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
