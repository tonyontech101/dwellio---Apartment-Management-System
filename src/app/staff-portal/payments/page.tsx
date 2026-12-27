'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Lock, X } from 'lucide-react';
import {
  formatDueCountdown,
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
  formatTimeStamp,
} from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type PaymentsTab = 'pending' | 'history' | 'unpaid';

export default function StaffPaymentsPage() {
  const {
    state,
    staffMetrics,
    openSheet,
    verifyPaymentSubmission,
    rejectPaymentSubmission,
  } = useDwellio();

  const [tab, setTab] = useState<PaymentsTab>('pending');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [rejectError, setRejectError] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!staffMetrics) {
    return (
      <Card className="p-6">
        <EmptyState message="No active staff profile found." />
      </Card>
    );
  }

  const {
    staff,
    permissions,
    pendingSubmissions,
    recentReviewedSubmissions,
    unpaidInvoices,
  } = staffMetrics;

  if (!permissions.recordPayments) {
    return (
      <Card className="p-6">
        <div className="max-w-[540px] space-y-3">
          <div className="flex items-center gap-2 text-[16px] font-semibold text-[var(--text-primary)]">
            <Lock
              className="h-5 w-5 shrink-0 text-[var(--text-secondary)]"
              strokeWidth={1.75}
            />
            <h2>Access Restricted</h2>
          </div>
          <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
            Your role ({staff.role}) does not have Record Payments permission.
            Sign out to log in with an authorized account or ask the Property
            Owner to grant access.
          </p>
          <div className="pt-1">
            <Link
              href="/staff-portal"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Return to Operations Overview</span>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const reviewerLabel = `${staff.fullName} (${staff.role})`;
  const pendingTotal = pendingSubmissions.reduce(
    (sum, s) => sum + s.submission.amount,
    0
  );
  const unpaidTotal = unpaidInvoices.reduce((sum, i) => sum + i.remaining, 0);

  const handleVerify = (submissionId: string, tenantName: string, amount: number) => {
    verifyPaymentSubmission({
      submissionId,
      reviewedBy: reviewerLabel,
    });
    if (rejectingId === submissionId) {
      setRejectingId(null);
      setRejectReason('');
      setRejectError('');
    }
    setFeedback(
      `Verified and settled ${formatPHP(amount)} from ${tenantName}.`
    );
  };

  const handleOpenReject = (submissionId: string) => {
    setRejectingId(submissionId);
    setRejectReason('');
    setRejectError('');
  };

  const handleConfirmReject = (submissionId: string, tenantName: string) => {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectError('Provide a short reason so the resident knows why it was rejected.');
      return;
    }
    rejectPaymentSubmission({
      submissionId,
      reviewedBy: reviewerLabel,
      reviewNote: trimmed,
    });
    setRejectingId(null);
    setRejectReason('');
    setRejectError('');
    setFeedback(`Rejected payment submission from ${tenantName} with note.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto pb-0.5">
          <SegmentedControl<PaymentsTab>
            ariaLabel="Payment verification sections"
            value={tab}
            onChange={setTab}
            options={[
              {
                value: 'pending',
                label: 'Pending Verification',
                count: pendingSubmissions.length,
              },
              {
                value: 'history',
                label: 'Reviewed History',
                count: recentReviewedSubmissions.length,
              },
              {
                value: 'unpaid',
                label: 'Unpaid Invoices',
                count: unpaidInvoices.length,
              },
            ]}
          />
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[13px] font-medium underline underline-offset-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tab 1: Pending Verification */}
      {tab === 'pending' && (
        <Card>
          <CardHeader
            title="Pending tenant payment verifications"
            subtitle={`${pendingSubmissions.length} awaiting review · ${formatPHP(pendingTotal)} total across your assigned buildings`}
          />

          <div className="border-t border-[var(--border-row)] px-5 py-2">
            {pendingSubmissions.length === 0 ? (
              <div className="py-4">
                <EmptyState message="All online rent submissions in your assigned buildings have been reviewed." />
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {pendingSubmissions.map((item) => {
                  const isRejecting = rejectingId === item.submission.id;
                  return (
                    <li key={item.submission.id} className="py-4 space-y-3">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                              {item.tenant.fullName}
                            </span>
                            <StatusBadge
                              label={item.submission.method}
                              tone="blue"
                            />
                            <StatusBadge
                              label="Pending Verification"
                              tone="orange"
                              dot
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--text-secondary)]">
                            <span>
                              {item.property.name} · Unit {item.unit.code}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-[var(--text-tertiary)]"
                            >
                              ·
                            </span>
                            <span>
                              {item.invoice
                                ? formatMonthLabel(item.invoice.billingMonth)
                                : 'Rent invoice'}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-[var(--text-tertiary)]"
                            >
                              ·
                            </span>
                            <span className="num font-medium text-[var(--text-primary)]">
                              Ref {item.submission.referenceNo}
                            </span>
                          </div>

                          <div className="num text-[13px] text-[var(--text-secondary)]">
                            Submitted {formatFullDate(item.submission.submittedAt)}{' '}
                            at {formatTimeStamp(item.submission.submittedAt)} ·
                            Invoice balance {formatPHP(item.remainingOnInvoice)}
                          </div>

                          {item.submission.note && (
                            <p className="mt-1.5 rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3 py-2 text-[13px] text-[var(--text-secondary)]">
                              Tenant note: {item.submission.note}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end shrink-0">
                          <div className="num text-[20px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                            {formatPHP(item.submission.amount)}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleVerify(
                                  item.submission.id,
                                  item.tenant.fullName,
                                  item.submission.amount
                                )
                              }
                              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Check className="h-4 w-4" strokeWidth={2} />
                              <span>Verify &amp; Settle</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                isRejecting
                                  ? setRejectingId(null)
                                  : handleOpenReject(item.submission.id)
                              }
                              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-[13px] font-medium text-[var(--status-red-text)] hover:bg-[var(--status-red-bg)] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <X className="h-4 w-4" strokeWidth={1.75} />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {isRejecting && (
                        <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
                          <label
                            htmlFor={`reject-reason-${item.submission.id}`}
                            className="block text-[13px] font-medium text-[var(--text-primary)]"
                          >
                            Rejection reason (sent to {item.tenant.fullName})
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              id={`reject-reason-${item.submission.id}`}
                              type="text"
                              value={rejectReason}
                              onChange={(e) => {
                                setRejectReason(e.target.value);
                                setRejectError('');
                              }}
                              placeholder="e.g., Reference number not found in bank statement"
                              aria-describedby={
                                rejectError
                                  ? `reject-error-${item.submission.id}`
                                  : undefined
                              }
                              className="h-9 flex-1 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                  setRejectError('');
                                }}
                                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleConfirmReject(
                                    item.submission.id,
                                    item.tenant.fullName
                                  )
                                }
                                className="h-9 rounded-[8px] border border-[var(--tint-red)] bg-[var(--status-red-bg)] px-3.5 text-[13px] font-medium text-[var(--status-red-text)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                              >
                                Confirm Reject
                              </button>
                            </div>
                          </div>
                          {rejectError && (
                            <p
                              id={`reject-error-${item.submission.id}`}
                              className="text-[13px] font-medium text-[var(--status-red-text)]"
                            >
                              {rejectError}
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      )}

      {/* Tab 2: Reviewed History */}
      {tab === 'history' && (
        <Card>
          <CardHeader
            title="Reviewed payment history"
            subtitle={`${recentReviewedSubmissions.length} verified or rejected submissions in assigned buildings`}
          />
          <div className="border-t border-[var(--border-row)] px-5 py-2">
            {recentReviewedSubmissions.length === 0 ? (
              <div className="py-4">
                <EmptyState message="No reviewed payment submissions yet. Verify or reject a pending submission to record an audit trail." />
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {recentReviewedSubmissions.map((item) => {
                  const isVerified = item.submission.status === 'verified';
                  return (
                    <li
                      key={item.submission.id}
                      className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                            {item.tenant.fullName}
                          </span>
                          <StatusBadge
                            label={isVerified ? 'Verified' : 'Rejected'}
                            tone={isVerified ? 'green' : 'red'}
                            dot
                          />
                          <StatusBadge
                            label={item.submission.method}
                            tone="neutral"
                          />
                        </div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          {item.property.name} · Unit {item.unit.code} ·{' '}
                          {item.invoice
                            ? formatMonthLabel(item.invoice.billingMonth)
                            : 'Rent invoice'}{' '}
                          · Ref {item.submission.referenceNo}
                        </div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          Reviewed by {item.submission.reviewedBy ?? 'Staff'}
                          {item.submission.reviewedAt
                            ? ` · ${formatFullDate(item.submission.reviewedAt)} at ${formatTimeStamp(item.submission.reviewedAt)}`
                            : ''}
                        </div>
                        {item.submission.reviewNote && (
                          <p className="text-[13px] text-[var(--text-secondary)]">
                            Note: {item.submission.reviewNote}
                          </p>
                        )}
                      </div>

                      <div className="num text-[16px] font-semibold text-[var(--text-primary)] shrink-0">
                        {formatPHP(item.submission.amount)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      )}

      {/* Tab 3: Unpaid Invoices */}
      {tab === 'unpaid' && (
        <Card>
          <CardHeader
            title="Unpaid rent invoices in scope"
            subtitle={`${unpaidInvoices.length} unpaid invoices · ${formatPHP(unpaidTotal)} remaining across assigned buildings`}
          />
          <div className="overflow-x-auto border-t border-[var(--border-row)]">
            {unpaidInvoices.length === 0 ? (
              <div className="p-5">
                <EmptyState message="All invoices in your assigned buildings are settled." />
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                    <th scope="col" className="py-2.5 pl-5 pr-3">
                      Tenant &amp; unit
                    </th>
                    <th scope="col" className="py-2.5 px-3">
                      Billing cycle
                    </th>
                    <th scope="col" className="py-2.5 px-3">
                      Due date
                    </th>
                    <th scope="col" className="py-2.5 px-3 text-right">
                      Balance
                    </th>
                    <th scope="col" className="py-2.5 px-3 text-right">
                      Status
                    </th>
                    <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-row)]">
                  {unpaidInvoices.map((item) => {
                    const statusTone =
                      item.status === 'overdue'
                        ? 'red'
                        : item.status === 'pending'
                          ? 'orange'
                          : 'neutral';
                    const statusLabel =
                      item.status === 'overdue'
                        ? 'Overdue'
                        : item.status === 'pending'
                          ? 'Pending'
                          : 'Upcoming';

                    return (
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
                          <div className="text-[13px]">
                            {formatDueCountdown(
                              item.invoice.dueDate,
                              state.referenceDate
                            )}
                          </div>
                        </td>
                        <td className="num py-3 px-3 text-right font-semibold text-[var(--text-primary)]">
                          {formatPHP(item.remaining)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <StatusBadge label={statusLabel} tone={statusTone} />
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              openSheet({
                                type: 'record-payment',
                                invoiceId: item.invoice.id,
                              })
                            }
                            className="h-8 rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Record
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
      )}
    </div>
  );
}
