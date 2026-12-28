'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { downloadCsv } from '@/components/finances/finance-export';
import { Card, CardHeader } from '@/components/ui/card';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { getInvoiceNumber } from '@/lib/domain/invoices';
import { parseTransfers, reconcileTransfers } from '@/lib/domain/transfer-reconciliation';
import { useDwellio } from '@/lib/store/dwellio-provider';

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const button = 'rounded-lg border border-[var(--border-control)] px-3 py-2 text-[13px] font-medium hover:bg-[var(--bg-hover)]';
const cell = 'border-b border-[var(--border-row)] px-3 py-2.5 text-left';
const buttonPrimary = 'rounded-lg bg-[var(--tint-blue)] px-3 py-2 text-[13px] font-medium text-white';

function statusTone(status: string): BadgeTone {
  if (status === 'Duplicate reference' || status === 'Reference conflict' || status === 'Exceeds invoice balance') return 'red';
  if (status === 'Recorded payment' || status === 'Recorded partial payment') return 'green';
  if (status === 'Invoice match') return 'blue';
  return 'orange';
}

export default function ReconciliationPage() {
  const { state } = useDwellio();
  const [input, setInput] = useState('');
  const [review, setReview] = useState<ReturnType<typeof parseTransfers> | null>(null);
  const [fileError, setFileError] = useState('');
  const results = reconcileTransfers(state, review?.rows ?? []);
  const invoices = new Map(state.invoices.map((invoice) => [invoice.id, invoice]));
  const units = new Map(state.units.map((unit) => [unit.id, unit.code]));

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 256 * 1024) {
      setFileError('Choose a CSV of 256 KB or less.');
      return;
    }
    try {
      const contents = await file.text();
      setFileError('');
      setInput(contents);
      setReview(parseTransfers(contents));
    } catch {
      setFileError('This CSV could not be opened.');
    }
  }

  function reviewTransfers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFileError('');
    setReview(parseTransfers(input));
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Review bank and e-wallet transfers" subtitle="Compare transfer references and amounts with invoices, posted payments, and pending verifications." />
        <form onSubmit={reviewTransfers} className="space-y-3 border-t border-[var(--border-row)] p-5">
          <label className="block text-[13px] font-medium">
            Upload transfer CSV
            <input type="file" accept=".csv,text/csv" onChange={importFile} className="mt-1 block max-w-full text-[13px]" />
          </label>
          <label className="block text-[13px] font-medium">
            Or paste CSV
            <textarea value={input} onChange={(event) => { setInput(event.target.value); setReview(null); }}
              placeholder={'reference,amount,invoice\nBANK-001,12500,INV-202612-204'}
              maxLength={256 * 1024} rows={5} spellCheck={false}
              className="mt-1 block w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] p-3 font-mono" />
          </label>
          <p className="text-[13px] text-[var(--text-secondary)]">Use <code>reference</code> and <code>amount</code> in PHP. Add an <code>invoice</code> number or ID for new transfers. Review results before recording payments in the ledger.</p>
          <button className={buttonPrimary} type="submit">Review transfers</button>
          {fileError && <p role="alert" className="text-[var(--status-red-text)]">{fileError}</p>}
        </form>
      </Card>
      {!!review?.errors.length && (
        <Card className="p-5">
          <h2 className="mb-2 font-semibold">CSV rows to check</h2>
          <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5">
            {review.errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </Card>
      )}
      {!!results.length && (
        <Card>
          <CardHeader title="Transfer review" subtitle={`${results.length} ${results.length === 1 ? 'transfer' : 'transfers'} reviewed`} action={
            <button type="button" className={button} onClick={() => downloadCsv('dwellio-transfer-review.csv', [
              ['CSV row', 'Reference', 'Amount (PHP)', 'Invoice ID', 'Status', 'Details'],
              ...results.map((row) => [row.row, row.reference, row.amount, row.invoiceId ?? row.invoice, row.status, row.detail]),
            ])}>Download review CSV</button>
          } />
          <div className="overflow-x-auto px-3 pb-3">
            <table className="w-full text-[13px]">
              <thead><tr>{['Reference', 'Amount', 'Invoice', 'Result'].map((label) => <th scope="col" className={cell} key={label}>{label}</th>)}</tr></thead>
              <tbody>{results.map((row) => {
                const invoice = row.invoiceId ? invoices.get(row.invoiceId) : undefined;
                return (
                  <tr key={row.row}>
                    <th scope="row" className={`num ${cell}`}>{row.reference}<span className="block font-normal text-[var(--text-secondary)]">Row {row.row}</span></th>
                    <td className={`num whitespace-nowrap ${cell}`}>{currency.format(row.amount)}</td>
                    <td className={cell}>
                      {invoice ? (
                        <Link className="font-medium text-[var(--tint-blue-text)] hover:underline"
                          href={`/owner/payments?invoice=${encodeURIComponent(invoice.id)}`}>
                          {getInvoiceNumber(invoice, units.get(invoice.unitId))}
                        </Link>
                      ) : row.invoice || '—'}
                    </td>
                    <td className={cell}>
                      <StatusBadge label={row.status} tone={statusTone(row.status)} />
                      <p className="mt-1 min-w-36 text-[var(--text-secondary)]">{row.detail}</p>
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
