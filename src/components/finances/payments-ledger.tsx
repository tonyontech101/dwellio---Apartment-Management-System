'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  FilePlus2,
  FileText,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatDueCountdown,
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
  formatTimeStamp,
} from '@/lib/domain/format';
import { getInvoiceLineItems, getInvoiceNumber } from '@/lib/domain/invoices';
import { enrichPaymentSubmissions } from '@/lib/domain/portal-metrics';
import type { InvoiceStatus, PaymentSubmissionStatus } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';

type LedgerTab = 'invoices' | 'verifications' | 'transactions';
type StatusFilter = 'all' | InvoiceStatus;
type VerificationFilter = 'all' | PaymentSubmissionStatus;

const INVOICE_STATUS_META: Record<
  InvoiceStatus,
  { label: string; tone: BadgeTone }
> = {
  paid: { label: 'Paid', tone: 'green' },
  overdue: { label: 'Overdue', tone: 'red' },
  pending: { label: 'Pending', tone: 'orange' },
  upcoming: { label: 'Upcoming', tone: 'blue' },
};

const SUBMISSION_STATUS_META: Record<
  PaymentSubmissionStatus,
  { label: string; tone: BadgeTone }
> = {
  pending_verification: { label: 'Pending verification', tone: 'orange' },
  verified: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export function PaymentsLedger({ invoicesOnly = false }: { invoicesOnly?: boolean }) {
  const {
    state,
    metrics,
    scope,
    pendingVerificationsCount,
    openSheet,
    verifyPaymentSubmission,
    rejectPaymentSubmission,
  } = useDwellio();

  const [tab, setTab] = useState<LedgerTab>('invoices');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [periodFilter, setPeriodFilter] = useState<string>('active');
  const [invoiceQuery, setInvoiceQuery] = useState('');
  const [verificationFilter, setVerificationFilter] =
    useState<VerificationFilter>('all');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (invoicesOnly) return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('tab');
    const status = params.get('status');
    const invoice = params.get('invoice');
    if (invoice) setInvoiceQuery(invoice);
    if (status === 'overdue') setStatusFilter('overdue');
    if (status === 'pending_verification') setVerificationFilter('pending_verification');
    if (requested === 'verifications' || requested === 'transactions' || requested === 'invoices') {
      setTab(requested);
    }
  }, [invoicesOnly]);

  const unpaidByTenantId = useMemo(() => {
    const map = new Map<
      string,
      { count: number; overdueCount: number; total: number }
    >();
    for (const item of metrics.unpaidInvoices) {
      const prev = map.get(item.tenant.id) ?? {
        count: 0,
        overdueCount: 0,
        total: 0,
      };
      prev.count += 1;
      if (item.status === 'overdue') prev.overdueCount += 1;
      prev.total += item.remaining;
      map.set(item.tenant.id, prev);
    }
    return map;
  }, [metrics.unpaidInvoices]);

  const availableBillingMonths = useMemo(() => {
    const months = new Set<string>();
    for (const item of metrics.allInvoices) {
      months.add(item.invoice.billingMonth);
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [metrics.allInvoices]);

  const isSearchingHistory =
    periodFilter === 'active' && invoiceQuery.trim().length > 0;

  const filteredInvoices = useMemo(() => {
    const q = invoiceQuery.trim().toLowerCase();
    let baseSet = metrics.allInvoices;

    if (periodFilter === 'active' && !q) {
      baseSet = metrics.allInvoices.filter(
        (i) =>
          i.invoice.billingMonth === metrics.currentBillingMonth ||
          i.invoice.billingMonth === '2027-01' ||
          i.remaining > 0
      );
    } else if (periodFilter !== 'active' && periodFilter !== 'all_history') {
      baseSet = metrics.allInvoices.filter(
        (i) => i.invoice.billingMonth === periodFilter
      );
    }

    const byStatus =
      statusFilter === 'all'
        ? baseSet
        : baseSet.filter((i) => i.status === statusFilter);
    if (!q) return byStatus;
    return byStatus.filter((i) => {
      const invNum = getInvoiceNumber(i.invoice, i.unit.code).toLowerCase();
      return (
        i.tenant.fullName.toLowerCase().includes(q) ||
        i.unit.code.toLowerCase().includes(q) ||
        i.property.name.toLowerCase().includes(q) ||
        i.property.shortName.toLowerCase().includes(q) ||
        i.invoice.id.toLowerCase() === q ||
        invNum.includes(q)
      );
    });
  }, [
    metrics.allInvoices,
    metrics.currentBillingMonth,
    periodFilter,
    statusFilter,
    invoiceQuery,
  ]);

  const invoicesCardTitle = useMemo(() => {
    if (periodFilter === 'all_history' || isSearchingHistory) {
      return 'Billing history (all cycles)';
    }
    if (periodFilter !== 'active') {
      return `Invoices · ${formatMonthLabel(periodFilter)}`;
    }
    return 'Rent & utility invoices (Dec 2026 & upcoming)';
  }, [periodFilter, isSearchingHistory]);

  const filteredUnpaidTotal = useMemo(
    () => filteredInvoices.reduce((sum, i) => sum + i.remaining, 0),
    [filteredInvoices]
  );

  const submissions = useMemo(
    () => enrichPaymentSubmissions(state, scope),
    [state, scope]
  );

  const pendingTotal = useMemo(
    () =>
      submissions
        .filter((s) => s.submission.status === 'pending_verification')
        .reduce((sum, s) => sum + s.submission.amount, 0),
    [submissions]
  );

  const verifiedCount = useMemo(
    () => submissions.filter((s) => s.submission.status === 'verified').length,
    [submissions]
  );

  const rejectedCount = useMemo(
    () => submissions.filter((s) => s.submission.status === 'rejected').length,
    [submissions]
  );

  const filteredSubmissions = useMemo(() => {
    if (verificationFilter === 'all') return submissions;
    return submissions.filter((s) => s.submission.status === verificationFilter);
  }, [submissions, verificationFilter]);

  const handleVerify = (submissionId: string, tenantName: string, amount: number) => {
    verifyPaymentSubmission({
      submissionId,
      reviewedBy: 'Property Owner',
      reviewNote: 'Verified against settlement record.',
    });
    if (rejectingId === submissionId) {
      setRejectingId(null);
      setRejectReason('');
      setRejectError('');
    }
    setFeedback(
      `Verified ${formatPHP(amount)} payment from ${tenantName}. Invoice and ledger updated.`
    );
  };

  const openRejectPrompt = (submissionId: string) => {
    setRejectingId(submissionId);
    setRejectReason('');
    setRejectError('');
  };

  const handleConfirmReject = (submissionId: string, tenantName: string) => {
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectError('Provide a short reason so the resident knows what to fix.');
      return;
    }
    rejectPaymentSubmission({
      submissionId,
      reviewedBy: 'Property Owner',
      reviewNote: reason,
    });
    setRejectingId(null);
    setRejectReason('');
    setRejectError('');
    setFeedback(`Rejected payment submission from ${tenantName} and sent a notice.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!invoicesOnly && <SegmentedControl<LedgerTab>
          ariaLabel="Payments view"
          value={tab}
          onChange={(next) => {
            setTab(next);
            setFeedback(null);
          }}
          options={[
            { value: 'invoices', label: 'Invoices' },
            {
              value: 'verifications',
              label: 'Verifications',
              count: pendingVerificationsCount,
            },
            {
              value: 'transactions',
              label: 'Transactions',
              count: metrics.recentTransactions.length,
            },
          ]}
        />}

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

          {tab === 'verifications' && (
            <SegmentedControl<VerificationFilter>
              size="sm"
              ariaLabel="Filter payment submissions by status"
              value={verificationFilter}
              onChange={setVerificationFilter}
              options={[
                { value: 'all', label: 'All', count: submissions.length },
                {
                  value: 'pending_verification',
                  label: 'Pending',
                  count: pendingVerificationsCount,
                },
                { value: 'verified', label: 'Verified', count: verifiedCount },
                { value: 'rejected', label: 'Rejected', count: rejectedCount },
              ]}
            />
          )}

          {tab === 'invoices' && (
            <button
              type="button"
              onClick={() => openSheet({ type: 'create-invoice' })}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>New Invoice</span>
            </button>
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

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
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

      {tab === 'invoices' ? (
        <Card>
          <CardHeader
            title={invoicesCardTitle}
            subtitle={`${filteredInvoices.length} ${filteredInvoices.length === 1 ? 'invoice' : 'invoices'} · ${formatPHP(
              periodFilter === 'active' && !isSearchingHistory
                ? metrics.uncollectedTotal
                : filteredUnpaidTotal
            )} ${periodFilter === 'active' && !isSearchingHistory ? 'active uncollected balance' : 'remaining in view'} · Click any row to open Statement of Account`}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-row)] px-5 py-3">
            <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-[240px]">
              <div className="relative w-full max-w-md flex-1 min-w-[220px]">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                  strokeWidth={2}
                />
                <input
                  type="text"
                  role="searchbox"
                  value={invoiceQuery}
                  onChange={(e) => setInvoiceQuery(e.target.value)}
                  placeholder="Search tenant, unit, building, or invoice #..."
                  aria-label="Filter invoices by tenant or invoice number"
                  className="h-10 w-full rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface-secondary)] pl-10 pr-10 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition-colors hover:border-[var(--text-tertiary)] focus:border-[var(--tint-blue)] focus:bg-[var(--bg-surface)]"
                />
                {invoiceQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setInvoiceQuery('')}
                    aria-label="Clear invoice search"
                    className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                )}
              </div>

              <select
                aria-label="Filter invoices by billing period"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                className="num h-10 rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--text-tertiary)] transition-colors cursor-pointer"
              >
                <option value="active">Current &amp; upcoming</option>
                <option value="all_history">
                  All history ({metrics.allInvoices.length} bills)
                </option>
                {availableBillingMonths.map((month) => (
                  <option key={month} value={month}>
                    {formatMonthLabel(month)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              {isSearchingHistory && (
                <span className="text-[13px] text-[var(--text-secondary)]">
                  Showing all billing months
                </span>
              )}
              {(invoiceQuery.trim().length > 0 || periodFilter !== 'active') && (
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceQuery('');
                    setPeriodFilter('active');
                    setStatusFilter('all');
                  }}
                  className="text-[13px] font-medium text-[var(--tint-blue-text)] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto border-t border-[var(--border-row)]">
            {filteredInvoices.length === 0 ? (
              <div className="p-5">
                <EmptyState message="No invoices match this period or status filter." />
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-row)] text-[13px] font-medium text-[var(--text-secondary)]">
                    <th scope="col" className="py-2.5 pl-5 pr-3">Tenant &amp; unit</th>
                    <th scope="col" className="py-2.5 px-3">Billing cycle</th>
                    <th scope="col" className="py-2.5 px-3">Due date</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Billed</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Balance</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Status</th>
                    <th scope="col" className="py-2.5 pl-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-row)]">
                  {filteredInvoices.map((item) => {
                    const statusMeta = INVOICE_STATUS_META[item.status];
                    const tenantUnpaid = unpaidByTenantId.get(item.tenant.id);
                    const hasMultipleUnpaid =
                      tenantUnpaid !== undefined && tenantUnpaid.count >= 2;
                    const lineItems = getInvoiceLineItems(item.invoice);
                    const invoiceNo = getInvoiceNumber(item.invoice, item.unit.code);

                    return (
                      <tr
                        key={item.invoice.id}
                        tabIndex={0}
                        onClick={() =>
                          openSheet({
                            type: 'invoice-soa',
                            invoiceId: item.invoice.id,
                          })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openSheet({
                              type: 'invoice-soa',
                              invoiceId: item.invoice.id,
                            });
                          }
                        }}
                        className="hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors"
                      >
                        <td className="py-3 pl-5 pr-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-[var(--text-primary)]">
                              {item.tenant.fullName}
                            </span>
                            {hasMultipleUnpaid && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setInvoiceQuery(item.tenant.fullName);
                                }}
                                title={`Filter full billing history for ${item.tenant.fullName} (${formatPHP(tenantUnpaid.total)} unpaid)`}
                                className={`num inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium cursor-pointer transition-opacity hover:opacity-80 ${
                                  tenantUnpaid.overdueCount > 0
                                    ? 'bg-[var(--status-red-bg)] text-[var(--status-red-text)]'
                                    : 'bg-[var(--status-orange-bg)] text-[var(--status-orange-text)]'
                                }`}
                              >
                                {tenantUnpaid.count} unpaid bills
                              </button>
                            )}
                          </div>
                          <div className="text-[13px] text-[var(--text-secondary)]">
                            {item.property.shortName} · Unit {item.unit.code}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-[var(--text-primary)]">
                            {formatMonthLabel(item.invoice.billingMonth)}
                          </div>
                          <div className="num text-[13px] text-[var(--text-secondary)]">
                            {invoiceNo}
                          </div>
                        </td>
                        <td className="num py-3 px-3 text-[var(--text-secondary)]">
                          <div>{formatShortDate(item.invoice.dueDate)}</div>
                          {item.remaining > 0 && (
                            <div className="text-[13px]">
                              {formatDueCountdown(item.invoice.dueDate, state.referenceDate)}
                            </div>
                          )}
                        </td>
                        <td className="num py-3 px-3 text-right">
                          <div className="text-[var(--text-secondary)]">
                            {formatPHP(item.invoice.amountDue)}
                          </div>
                          {lineItems.length > 1 && (
                            <div className="text-[13px] text-[var(--tint-blue-text)]">
                              {lineItems.length} items
                            </div>
                          )}
                        </td>
                        <td className="num py-3 px-3 text-right font-semibold text-[var(--text-primary)]">
                          {formatPHP(item.remaining)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <StatusBadge
                            label={statusMeta.label}
                            tone={statusMeta.tone}
                            dot={item.status === 'overdue' || item.status === 'pending'}
                          />
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.remaining > 0 ? (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openSheet({
                                      type: 'invoice-soa',
                                      invoiceId: item.invoice.id,
                                    });
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-[7px] px-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  <span>SOA</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openSheet({
                                      type: 'record-payment',
                                      invoiceId: item.invoice.id,
                                    });
                                  }}
                                  className="h-8 rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  Record payment
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openSheet({
                                    type: 'invoice-soa',
                                    invoiceId: item.invoice.id,
                                  });
                                }}
                                className="inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>View SOA</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      ) : tab === 'verifications' ? (
        <Card>
          <CardHeader
            title="Tenant payment verifications"
            subtitle={
              pendingVerificationsCount > 0
                ? `${pendingVerificationsCount} awaiting review (${formatPHP(pendingTotal)}) · verifying posts directly to invoices & transactions`
                : 'All tenant-submitted online payments have been reviewed'
            }
          />
          <div className="border-t border-[var(--border-row)] px-5 py-2">
            {filteredSubmissions.length === 0 ? (
              <div className="py-4">
                <EmptyState message="No online payment submissions match this filter." />
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-row)]">
                {filteredSubmissions.map((item) => {
                  const { submission, invoice, property, unit, tenant } = item;
                  const statusMeta = SUBMISSION_STATUS_META[submission.status];
                  const isPending = submission.status === 'pending_verification';
                  const isRejecting = rejectingId === submission.id;

                  return (
                    <li key={submission.id} className="py-4 space-y-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                              {tenant.fullName}
                            </span>
                            <StatusBadge
                              label={statusMeta.label}
                              tone={statusMeta.tone}
                              dot
                            />
                            <StatusBadge label={submission.method} tone="neutral" />
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[var(--text-secondary)]">
                            <span>
                              {property.name} · Unit {unit.code}
                            </span>
                            {invoice && (
                              <>
                                <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                                  ·
                                </span>
                                <span>{formatMonthLabel(invoice.billingMonth)}</span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                              ·
                            </span>
                            <span className="num">Ref {submission.referenceNo}</span>
                            <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                              ·
                            </span>
                            <span className="num">
                              Submitted {formatFullDate(submission.submittedAt)} at{' '}
                              {formatTimeStamp(submission.submittedAt)}
                            </span>
                          </div>

                          {submission.note && (
                            <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
                              Tenant note: {submission.note}
                            </p>
                          )}

                          {!isPending && submission.reviewedBy && (
                            <p className="num mt-1.5 text-[13px] text-[var(--text-secondary)]">
                              {submission.status === 'verified' ? 'Verified' : 'Rejected'} by{' '}
                              <strong className="font-medium text-[var(--text-primary)]">
                                {submission.reviewedBy}
                              </strong>
                              {submission.reviewedAt
                                ? ` on ${formatFullDate(submission.reviewedAt)}`
                                : ''}
                              {submission.reviewNote ? ` — ${submission.reviewNote}` : ''}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end shrink-0">
                          <div className="text-left sm:text-right">
                            <div className="num text-[16px] font-semibold text-[var(--text-primary)]">
                              {formatPHP(submission.amount)}
                            </div>
                            {invoice && isPending && (
                              <div className="num text-[13px] text-[var(--text-secondary)]">
                                Balance: {formatPHP(item.remainingOnInvoice)}
                              </div>
                            )}
                          </div>

                          {isPending && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleVerify(
                                    submission.id,
                                    tenant.fullName,
                                    submission.amount
                                  )
                                }
                                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--tint-blue)] px-3 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                                <span>Verify</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  isRejecting
                                    ? setRejectingId(null)
                                    : openRejectPrompt(submission.id)
                                }
                                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--status-red-text)] hover:bg-[var(--status-red-bg)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <XCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                                <span>Reject</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isPending && isRejecting && (
                        <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-3.5 space-y-2.5">
                          <label
                            htmlFor={`reject-reason-${submission.id}`}
                            className="block text-[13px] font-medium text-[var(--text-primary)]"
                          >
                            Rejection reason (shared with {tenant.fullName})
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              id={`reject-reason-${submission.id}`}
                              type="text"
                              value={rejectReason}
                              onChange={(e) => {
                                setRejectReason(e.target.value);
                                setRejectError('');
                              }}
                              placeholder="e.g., Reference number not found in GCash settlement log"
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
                                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleConfirmReject(submission.id, tenant.fullName)
                                }
                                className="h-9 rounded-[8px] border border-[var(--tint-red)] bg-[var(--bg-surface)] px-3 text-[13px] font-semibold text-[var(--status-red-text)] hover:bg-[var(--status-red-bg)] cursor-pointer"
                              >
                                Confirm Reject
                              </button>
                            </div>
                          </div>
                          {rejectError && (
                            <p className="text-[13px] font-medium text-[var(--status-red-text)]">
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
