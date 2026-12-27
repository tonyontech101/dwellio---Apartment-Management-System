'use client';

import React from 'react';
import {
  formatFullDate,
  formatMonthLabel,
  formatPHP,
  formatTimeStamp,
} from '@/lib/domain/format';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { StatusBadge } from '@/components/ui/badge';
import { SlideOverSheet } from '@/components/ui/sheet';

interface TransactionReceiptSheetProps {
  transactionId: string | null;
  onClose: () => void;
}

export function TransactionReceiptSheet({
  transactionId,
  onClose,
}: TransactionReceiptSheetProps) {
  const { state } = useDwellio();

  const tx = transactionId
    ? state.transactions.find((t) => t.id === transactionId) ?? null
    : null;
  const property = tx
    ? state.properties.find((p) => p.id === tx.propertyId)
    : null;
  const unit = tx ? state.units.find((u) => u.id === tx.unitId) : null;
  const tenant = tx ? state.tenants.find((t) => t.id === tx.tenantId) : null;
  const invoice = tx
    ? state.invoices.find((i) => i.id === tx.invoiceId)
    : null;
  const remaining = invoice
    ? Math.max(0, invoice.amountDue - invoice.amountPaid)
    : 0;

  return (
    <SlideOverSheet
      open={Boolean(tx)}
      onClose={onClose}
      title="Payment Receipt"
      subtitle={tx ? `Reference ${tx.referenceNo}` : undefined}
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
          >
            Done
          </button>
        </div>
      }
    >
      {tx && property && unit && tenant && (
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-4 py-5 text-center">
            <div className="text-[12px] font-medium text-[var(--text-secondary)]">
              Amount received
            </div>
            <div className="num mt-1 text-[30px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
              {formatPHP(tx.amount)}
            </div>
            <div className="mt-2">
              <StatusBadge
                label={remaining === 0 ? 'Invoice settled' : 'Partial payment'}
                tone={remaining === 0 ? 'green' : 'orange'}
                dot
              />
            </div>
          </div>

          <dl className="divide-y divide-[var(--border-row)] rounded-[12px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-4 text-[13px]">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--text-secondary)]">Tenant</dt>
              <dd className="font-medium text-[var(--text-primary)]">{tenant.fullName}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--text-secondary)]">Property &amp; unit</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {property.name} · Unit {unit.code}
              </dd>
            </div>
            {invoice && (
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--text-secondary)]">Billing month</dt>
                <dd className="font-medium text-[var(--text-primary)]">
                  {formatMonthLabel(invoice.billingMonth)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--text-secondary)]">Payment channel</dt>
              <dd className="font-medium text-[var(--text-primary)]">{tx.method}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--text-secondary)]">Date settled</dt>
              <dd className="num font-medium text-[var(--text-primary)]">
                {formatFullDate(tx.paidAt)} · {formatTimeStamp(tx.paidAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-[var(--text-secondary)]">Reference no.</dt>
              <dd className="num font-medium text-[var(--text-primary)]">{tx.referenceNo}</dd>
            </div>
            {invoice && (
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--text-secondary)]">Remaining invoice balance</dt>
                <dd className="num font-medium text-[var(--text-primary)]">
                  {formatPHP(remaining)}
                </dd>
              </div>
            )}
          </dl>

          {tx.note && (
            <div className="rounded-[10px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] px-3.5 py-2.5 text-[12px] text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">Note: </span>
              {tx.note}
            </div>
          )}
        </div>
      )}
    </SlideOverSheet>
  );
}
