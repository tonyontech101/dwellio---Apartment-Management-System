'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Check, Plus, Printer, Trash2 } from 'lucide-react';
import {
  formatDueCountdown,
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatShortDate,
} from '@/lib/domain/format';
import {
  getInvoiceLineItems,
  getInvoiceNumber,
  getLineItemMeta,
  INVOICE_LINE_ITEM_TYPES,
} from '@/lib/domain/invoices';
import { deriveInvoiceStatus } from '@/lib/domain/metrics';
import type {
  InvoiceLineItem,
  InvoiceLineItemType,
  InvoiceStatus,
  Property,
  RentInvoice,
  Tenant,
  Transaction,
  Unit,
} from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { SlideOverSheet } from '@/components/ui/sheet';

const STATUS_META: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  paid: { label: 'Paid', tone: 'green' },
  overdue: { label: 'Overdue', tone: 'red' },
  pending: { label: 'Pending', tone: 'orange' },
  upcoming: { label: 'Upcoming', tone: 'blue' },
};

const CHARGE_OPTIONS = INVOICE_LINE_ITEM_TYPES.filter(
  (item) => item.type !== 'rent'
);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSignedPeso(amount: number): string {
  if (amount < 0) return `-${formatPHP(Math.abs(amount))}`;
  return formatPHP(amount);
}

function printStatementOfAccount(params: {
  invoice: RentInvoice;
  invoiceNumber: string;
  statusLabel: string;
  property: Property;
  unit: Unit;
  tenant: Tenant;
  lineItems: InvoiceLineItem[];
  transactions: Transaction[];
  remaining: number;
  referenceDate: string;
}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const {
    invoice,
    invoiceNumber,
    statusLabel,
    property,
    unit,
    tenant,
    lineItems,
    transactions,
    remaining,
    referenceDate,
  } = params;

  const itemRows = lineItems
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;">
          <div style="font-weight:600;color:#111827;">${escapeHtml(item.label)}</div>
          ${
            item.detail
              ? `<div style="font-size:12px;color:#6b7280;margin-top:2px;">${escapeHtml(item.detail)}</div>`
              : ''
          }
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;color:${
          item.amount < 0 ? '#15803d' : '#111827'
        };">
          ${escapeHtml(formatSignedPeso(item.amount))}
        </td>
      </tr>`
    )
    .join('');

  const txSection =
    transactions.length > 0
      ? `
      <div style="margin-top:24px;">
        <div style="font-size:12px;font-weight:600;color:#6b7280;margin-bottom:8px;">Payments Credited</div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="border-bottom:1px solid #d1d5db;color:#6b7280;text-align:left;">
              <th style="padding:6px 0;font-weight:500;">Date</th>
              <th style="padding:6px 0;font-weight:500;">Channel</th>
              <th style="padding:6px 0;font-weight:500;">Reference</th>
              <th style="padding:6px 0;font-weight:500;text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${transactions
              .map(
                (tx) => `
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;">${escapeHtml(formatFullDate(tx.paidAt))}</td>
                <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;">${escapeHtml(tx.method)}</td>
                <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;font-variant-numeric:tabular-nums;">${escapeHtml(tx.referenceNo)}</td>
                <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;">${escapeHtml(formatPHP(tx.amount))}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Statement of Account · ${escapeHtml(invoiceNumber)}</title>
  <style>
    @page { margin: 18mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
      margin: 0;
      padding: 28px;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  </style>
</head>
<body>
  <div style="max-width:680px;margin:0 auto;">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111827;padding-bottom:16px;">
      <div>
        <div style="font-size:22px;font-weight:700;letter-spacing:-0.02em;">Dwellio</div>
        <div style="font-size:13px;color:#4b5563;margin-top:2px;">${escapeHtml(property.name)} · ${escapeHtml(property.address)}, ${escapeHtml(property.city)}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:16px;font-weight:700;">Statement of Account</div>
        <div style="font-size:13px;color:#4b5563;font-variant-numeric:tabular-nums;margin-top:2px;">${escapeHtml(invoiceNumber)} · ${escapeHtml(statusLabel)}</div>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;gap:24px;margin-top:20px;font-size:13px;">
      <div>
        <div style="font-size:12px;font-weight:600;color:#6b7280;margin-bottom:4px;">Billed To</div>
        <div style="font-weight:600;font-size:15px;">${escapeHtml(tenant.fullName)}</div>
        <div style="color:#4b5563;margin-top:2px;">Unit ${escapeHtml(unit.code)} (${escapeHtml(unit.type)})</div>
        <div style="color:#4b5563;">${escapeHtml(tenant.email)} · ${escapeHtml(tenant.phone)}</div>
      </div>
      <div style="text-align:right;font-variant-numeric:tabular-nums;">
        <div style="font-size:12px;font-weight:600;color:#6b7280;margin-bottom:4px;">Statement Details</div>
        <div>Billing Cycle: <strong>${escapeHtml(formatMonthLabel(invoice.billingMonth))}</strong></div>
        <div>Due Date: <strong>${escapeHtml(formatFullDate(invoice.dueDate))}</strong></div>
        <div>Issued / Printed: ${escapeHtml(formatFullDate(referenceDate))}</div>
      </div>
    </div>

    <div style="margin-top:24px;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr style="border-bottom:1px solid #d1d5db;color:#6b7280;font-size:12px;text-align:left;">
            <th style="padding:8px 0;font-weight:600;">Charge Description</th>
            <th style="padding:8px 0;font-weight:600;text-align:right;">Amount (PHP)</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>
    </div>

    <div style="margin-top:18px;margin-left:auto;max-width:280px;font-size:14px;font-variant-numeric:tabular-nums;">
      <div style="display:flex;justify-content:space-between;padding:5px 0;color:#4b5563;">
        <span>Total Billed</span>
        <strong>${escapeHtml(formatPHP(invoice.amountDue))}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:5px 0;color:#4b5563;">
        <span>Payments Received</span>
        <strong>${escapeHtml(formatPHP(invoice.amountPaid))}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:10px 0 4px;border-top:2px solid #111827;margin-top:6px;font-size:16px;font-weight:700;">
        <span>Balance Due</span>
        <span>${escapeHtml(formatPHP(remaining))}</span>
      </div>
    </div>

    ${txSection}

    <div style="margin-top:32px;padding-top:14px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
      Please include invoice reference <strong>${escapeHtml(invoiceNumber)}</strong> on your GCash, Maya, BDO, or BPI payment transfer.
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.remove();
    }, 300);
  };

  win.addEventListener('afterprint', cleanup, { once: true });
  window.setTimeout(() => {
    win.focus();
    win.print();
  }, 120);
  window.setTimeout(cleanup, 60000);
}

interface InvoiceSoaSheetProps {
  invoiceId: string | null;
  onClose: () => void;
}

export function InvoiceSoaSheet({ invoiceId, onClose }: InvoiceSoaSheetProps) {
  const {
    state,
    openSheet,
    addInvoiceLineItem,
    removeInvoiceLineItem,
    sendInvoiceReminder,
  } = useDwellio();

  const [addingCharge, setAddingCharge] = useState(false);
  const [chargeType, setChargeType] = useState<InvoiceLineItemType>('electricity');
  const [label, setLabel] = useState('Electricity (Sub-meter)');
  const [amountInput, setAmountInput] = useState('');
  const [isCredit, setIsCredit] = useState(false);
  const [detail, setDetail] = useState('');
  const [formError, setFormError] = useState('');
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const invoice = invoiceId
    ? state.invoices.find((i) => i.id === invoiceId) ?? null
    : null;
  const property = invoice
    ? state.properties.find((p) => p.id === invoice.propertyId) ?? null
    : null;
  const unit = invoice
    ? state.units.find((u) => u.id === invoice.unitId) ?? null
    : null;
  const tenant = invoice
    ? state.tenants.find((t) => t.id === invoice.tenantId) ?? null
    : null;

  useEffect(() => {
    setAddingCharge(false);
    setChargeType('electricity');
    setLabel(getLineItemMeta('electricity').defaultDescription);
    setAmountInput('');
    setIsCredit(false);
    setDetail('');
    setFormError('');
    setNoticeText(null);
  }, [invoiceId]);

  const linkedTransactions = useMemo(() => {
    if (!invoice) return [];
    return state.transactions
      .filter((tx) => tx.invoiceId === invoice.id)
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  }, [invoice, state.transactions]);

  const lineItems = useMemo(
    () => (invoice ? getInvoiceLineItems(invoice) : []),
    [invoice]
  );

  const invoiceNumber = invoice
    ? getInvoiceNumber(invoice, unit?.code)
    : '';
  const remaining = invoice
    ? Math.max(0, invoice.amountDue - invoice.amountPaid)
    : 0;
  const status = invoice
    ? deriveInvoiceStatus(invoice, state.referenceDate)
    : 'paid';
  const statusMeta = STATUS_META[status];

  const handleTypeChange = (nextType: InvoiceLineItemType) => {
    const prevMeta = getLineItemMeta(chargeType);
    const nextMeta = getLineItemMeta(nextType);
    setChargeType(nextType);
    if (!label.trim() || label === prevMeta.defaultDescription) {
      setLabel(nextMeta.defaultDescription);
    }
    setIsCredit(nextType === 'adjustment');
    setFormError('');
  };

  const handleAddCharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;

    const cleanLabel = label.trim();
    const parsed = Number(amountInput.replace(/,/g, '').trim());
    const cleanMagnitude = Math.round(Math.abs(parsed));

    if (!cleanLabel) {
      setFormError('Enter a charge description.');
      return;
    }
    if (!Number.isFinite(parsed) || cleanMagnitude <= 0) {
      setFormError('Enter a valid peso amount greater than ₱0.');
      return;
    }

    const signedAmount =
      chargeType === 'adjustment' && isCredit ? -cleanMagnitude : cleanMagnitude;
    const nextTotal = invoice.amountDue + signedAmount;
    if (nextTotal <= 0 || nextTotal < invoice.amountPaid) {
      setFormError(
        `Credit cannot reduce the invoice below the ${formatPHP(invoice.amountPaid)} already paid.`
      );
      return;
    }

    addInvoiceLineItem({
      invoiceId: invoice.id,
      type: chargeType,
      label: cleanLabel,
      amount: signedAmount,
      detail: detail.trim() || undefined,
    });

    setAddingCharge(false);
    setAmountInput('');
    setDetail('');
    setFormError('');
    setNoticeText(
      signedAmount < 0
        ? `Applied ${formatPHP(Math.abs(signedAmount))} credit to ${invoiceNumber}.`
        : `Added ${cleanLabel} (${formatPHP(signedAmount)}) to ${invoiceNumber}.`
    );
  };

  const handleRemoveItem = (item: InvoiceLineItem) => {
    if (!invoice) return;
    removeInvoiceLineItem({
      invoiceId: invoice.id,
      lineItemId: item.id,
    });
    setNoticeText(`Removed ${item.label} from ${invoiceNumber}.`);
  };

  const handleSendReminder = () => {
    if (!invoice || !tenant || remaining <= 0) return;
    sendInvoiceReminder({ invoiceId: invoice.id, channel: 'SMS' });
    setNoticeText(
      `Payment reminder sent to ${tenant.fullName} via SMS (${formatPHP(remaining)} balance).`
    );
  };

  const handlePrint = () => {
    if (!invoice || !property || !unit || !tenant) return;
    printStatementOfAccount({
      invoice,
      invoiceNumber,
      statusLabel: statusMeta.label,
      property,
      unit,
      tenant,
      lineItems,
      transactions: linkedTransactions,
      remaining,
      referenceDate: state.referenceDate,
    });
  };

  const selectedMeta = getLineItemMeta(chargeType);

  return (
    <SlideOverSheet
      open={Boolean(invoice && property && unit && tenant)}
      onClose={onClose}
      title="Statement of Account"
      subtitle={invoice ? `${invoiceNumber} · ${formatMonthLabel(invoice.billingMonth)}` : undefined}
      footer={
        invoice && property && unit && tenant ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Print PDF</span>
              </button>
              {remaining > 0 && (
                <button
                  type="button"
                  onClick={handleSendReminder}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bell className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Remind</span>
                </button>
              )}
            </div>

            {remaining > 0 ? (
              <button
                type="button"
                onClick={() =>
                  openSheet({
                    type: 'record-payment',
                    invoiceId: invoice.id,
                  })
                }
                className="h-9 rounded-[8px] bg-[var(--tint-blue)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Record Payment
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      {invoice && property && unit && tenant && (
        <div className="space-y-4">
          {noticeText && (
            <div
              role="status"
              className="flex items-start justify-between gap-2 rounded-[10px] border border-[var(--border-separator)] bg-[var(--status-green-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--status-green-text)]"
            >
              <span className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{noticeText}</span>
              </span>
              <button
                type="button"
                onClick={() => setNoticeText(null)}
                className="shrink-0 text-[13px] underline underline-offset-2 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Header Summary Card */}
          <div className="rounded-[12px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                  {tenant.fullName}
                </div>
                <div className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  {property.name} · Unit {unit.code} ({unit.type})
                </div>
                <div className="num mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  Due {formatFullDate(invoice.dueDate)}
                  {remaining > 0
                    ? ` · ${formatDueCountdown(invoice.dueDate, state.referenceDate)}`
                    : ''}
                </div>
              </div>
              <StatusBadge
                label={statusMeta.label}
                tone={statusMeta.tone}
                dot={remaining > 0}
              />
            </div>

            <div className="grid grid-cols-3 divide-x divide-[var(--border-separator)] rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface)]">
              <div className="px-3 py-2.5">
                <div className="text-[13px] text-[var(--text-secondary)]">Billed</div>
                <div className="num mt-0.5 text-[14px] font-semibold text-[var(--text-primary)]">
                  {formatPHP(invoice.amountDue)}
                </div>
              </div>
              <div className="px-3 py-2.5">
                <div className="text-[13px] text-[var(--text-secondary)]">Paid</div>
                <div className="num mt-0.5 text-[14px] font-semibold text-[var(--status-green-text)]">
                  {formatPHP(invoice.amountPaid)}
                </div>
              </div>
              <div className="px-3 py-2.5">
                <div className="text-[13px] text-[var(--text-secondary)]">Balance</div>
                <div className="num mt-0.5 text-[14px] font-semibold text-[var(--text-primary)]">
                  {formatPHP(remaining)}
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Charges Section */}
          <div className="rounded-[12px] border border-[var(--border-separator)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-row)] px-4 py-3">
              <div>
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Itemized charges
                </h3>
                <p className="num text-[13px] text-[var(--text-secondary)]">
                  {lineItems.length} {lineItems.length === 1 ? 'line item' : 'line items'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddingCharge((prev) => !prev);
                  setFormError('');
                }}
                className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--tint-blue-text)] hover:bg-[var(--tint-blue-soft)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{addingCharge ? 'Close' : 'Add charge'}</span>
              </button>
            </div>

            <ul className="divide-y divide-[var(--border-row)] px-4">
              {lineItems.map((item) => {
                const nextIfRemoved = invoice.amountDue - item.amount;
                const canRemove =
                  lineItems.length > 1 &&
                  nextIfRemoved > 0 &&
                  nextIfRemoved >= invoice.amountPaid;

                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[var(--text-primary)]">
                        {item.label}
                      </div>
                      {item.detail && (
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          {item.detail}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`num font-semibold ${
                          item.amount < 0
                            ? 'text-[var(--status-green-text)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {formatSignedPeso(item.amount)}
                      </span>
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item)}
                          aria-label={`Remove ${item.label}`}
                          title={`Remove ${item.label}`}
                          className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--status-red-bg)] hover:text-[var(--status-red-text)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {addingCharge && (
              <form
                onSubmit={handleAddCharge}
                noValidate
                className="space-y-3 border-t border-[var(--border-row)] bg-[var(--bg-surface-secondary)] p-4"
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="soa-charge-type"
                      className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]"
                    >
                      Charge type
                    </label>
                    <select
                      id="soa-charge-type"
                      value={chargeType}
                      onChange={(e) =>
                        handleTypeChange(e.target.value as InvoiceLineItemType)
                      }
                      className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 text-[13px] text-[var(--text-primary)]"
                    >
                      {CHARGE_OPTIONS.map((opt) => (
                        <option key={opt.type} value={opt.type}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="soa-charge-amount"
                      className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]"
                    >
                      {chargeType === 'adjustment' && isCredit
                        ? 'Credit amount (₱)'
                        : 'Amount (₱)'}
                    </label>
                    <input
                      id="soa-charge-amount"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      placeholder="e.g., 1850"
                      value={amountInput}
                      onChange={(e) => {
                        setAmountInput(e.target.value);
                        setFormError('');
                      }}
                      className="num h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                    />
                  </div>
                </div>

                {chargeType === 'adjustment' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCredit(true)}
                      className={`h-8 flex-1 rounded-[7px] border text-[13px] font-medium transition-colors cursor-pointer ${
                        isCredit
                          ? 'border-[var(--tint-blue)] bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]'
                          : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Deduct credit (-)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCredit(false)}
                      className={`h-8 flex-1 rounded-[7px] border text-[13px] font-medium transition-colors cursor-pointer ${
                        !isCredit
                          ? 'border-[var(--tint-blue)] bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]'
                          : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Add charge (+)
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="soa-charge-label"
                    className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Description
                  </label>
                  <input
                    id="soa-charge-label"
                    type="text"
                    value={label}
                    onChange={(e) => {
                      setLabel(e.target.value);
                      setFormError('');
                    }}
                    className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="soa-charge-detail"
                    className="mb-1 block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Meter reading or note (optional)
                  </label>
                  <input
                    id="soa-charge-detail"
                    type="text"
                    placeholder={selectedMeta.placeholderDetail}
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    className="h-9 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-primary)]"
                  />
                </div>

                {formError && (
                  <p className="text-[13px] font-medium text-[var(--status-red-text)]">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCharge(false);
                      setFormError('');
                    }}
                    className="h-8 rounded-[7px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-8 rounded-[7px] bg-[var(--tint-blue)] px-3.5 text-[13px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer"
                  >
                    Add to Invoice
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Linked Payment Transactions */}
          <div className="rounded-[12px] border border-[var(--border-separator)] bg-[var(--bg-surface)]">
            <div className="border-b border-[var(--border-row)] px-4 py-3">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Payments credited
              </h3>
            </div>
            {linkedTransactions.length === 0 ? (
              <p className="px-4 py-3.5 text-[13px] text-[var(--text-secondary)]">
                No payments credited to this invoice yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-row)] px-4">
                {linkedTransactions.map((tx) => (
                  <li key={tx.id}>
                    <button
                      type="button"
                      onClick={() =>
                        openSheet({
                          type: 'transaction-receipt',
                          transactionId: tx.id,
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-[13px] hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-primary)]">
                          {tx.method} · <span className="num">{tx.referenceNo}</span>
                        </div>
                        <div className="num text-[13px] text-[var(--text-secondary)]">
                          {formatShortDate(tx.paidAt)}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </div>
                      </div>
                      <span className="num shrink-0 font-semibold text-[var(--status-green-text)]">
                        {formatPHP(tx.amount)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </SlideOverSheet>
  );
}
