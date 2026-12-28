import { getInvoiceNumber } from './invoices';
import type { DwellioState, RentInvoice } from './types';

interface TransferRow {
  row: number;
  reference: string;
  amount: number;
  invoice: string;
}

const normalize = (value: string) => value.trim().toUpperCase();

function csvFields(line: string) {
  const fields: string[] = [];
  const cell = /\s*(?:"((?:[^"]|"")*)"|([^",]*))\s*(,|$)/gy;
  for (;;) {
    const match = cell.exec(line);
    if (!match) return null;
    fields.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim());
    if (!match[3]) return fields;
  }
}

export function parseTransfers(input: string): { rows: TransferRow[]; errors: string[] } {
  const [header, ...lines] = input.trim().replace(/^\ufeff/, '').split(/\r?\n/);
  const columns = csvFields(header)?.map((column) => column.toLowerCase()) ?? [];
  const referenceIndex = columns.indexOf('reference');
  const amountIndex = columns.indexOf('amount');
  const invoiceIndex = columns.indexOf('invoice');
  if (referenceIndex < 0 || amountIndex < 0) {
    return { rows: [], errors: ['Use a CSV with reference and amount columns. The invoice column is optional.'] };
  }
  const rows: TransferRow[] = [];
  const errors: string[] = [];
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const row = index + 2;
    const fields = csvFields(line);
    const reference = fields?.[referenceIndex];
    const rawAmount = fields?.[amountIndex] ?? '';
    const amount = Number(rawAmount.replaceAll(',', ''));
    if (fields?.length !== columns.length || !reference ||
        !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(rawAmount) ||
        !Number.isSafeInteger(Math.round(amount * 100)) || amount <= 0) {
      errors.push(`Row ${row} needs a transfer reference and a positive PHP amount.`);
      continue;
    }
    rows.push({ row, reference, amount, invoice: fields[invoiceIndex] ?? '' });
  }
  if (!rows.length && !errors.length) errors.push('Add at least one transfer below the header.');
  return { rows, errors };
}

export function reconcileTransfers(state: DwellioState, rows: TransferRow[]) {
  const unitCodes = new Map(state.units.map((unit) => [unit.id, unit.code]));
  const invoicesById = new Map(state.invoices.map((invoice) => [normalize(invoice.id), invoice]));
  const invoicesByNumber = new Map<string, RentInvoice[]>();
  const references = new Map<string, number>();
  for (const invoice of state.invoices) {
    const number = normalize(getInvoiceNumber(invoice, unitCodes.get(invoice.unitId)));
    const matching = invoicesByNumber.get(number) ?? [];
    matching.push(invoice);
    invoicesByNumber.set(number, matching);
  }
  for (const row of rows) {
    const reference = normalize(row.reference);
    references.set(reference, (references.get(reference) ?? 0) + 1);
  }

  return rows.map((row) => {
    const reference = normalize(row.reference);
    const posted = state.transactions.filter((payment) => normalize(payment.referenceNo) === reference);
    const pending = state.paymentSubmissions.filter((payment) =>
      payment.status === 'pending_verification' && normalize(payment.referenceNo) === reference
    );
    const result = (status: string, detail: string, invoiceId?: string) => ({ ...row, status, detail, invoiceId });
    if ((references.get(reference) ?? 0) > 1 || posted.length > 1 || pending.length > 1 || (posted.length && pending.length)) {
      return result('Duplicate reference', 'Review every entry with this reference before recording another payment.');
    }
    const key = normalize(row.invoice);
    const explicitId = invoicesById.get(key);
    const matches = explicitId ? [explicitId] : invoicesByNumber.get(key) ?? [];
    const referenceMatch = posted[0] ?? pending[0];
    if (referenceMatch) {
      const invoice = invoicesById.get(normalize(referenceMatch.invoiceId));
      if (referenceMatch.amount !== row.amount || (key && !matches.some((item) => item.id === referenceMatch.invoiceId))) {
        return result('Reference conflict', 'The ledger amount or invoice differs from this transfer.', referenceMatch.invoiceId);
      }
      if (pending.length) return result('Awaiting verification', 'A tenant submission already uses this reference.', referenceMatch.invoiceId);
      const partial = invoice && row.amount < invoice.amountDue;
      return result(partial ? 'Recorded partial payment' : 'Recorded payment', 'The transfer matches an existing ledger entry.', referenceMatch.invoiceId);
    }
    if (matches.length > 1) return result('Ambiguous invoice', 'More than one invoice has this number. Use the invoice ID.');
    const invoice = matches[0];
    if (!invoice) return result('Unmatched', key ? 'No invoice or ledger entry matches these details.' : 'Add an invoice number to match this new transfer.');
    const remaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
    if (row.amount > remaining) return result('Exceeds invoice balance', 'Check the transfer amount and the invoice before posting.', invoice.id);
    return result(row.amount < remaining ? 'Partial payment' : 'Invoice match', 'Invoice identified. The transfer has no posted ledger entry.', invoice.id);
  });
}
