'use client';

import { useState, type FormEvent } from 'react';
import { Card, CardHeader } from '@/components/ui/card';
import { summarizeDeposits, validateDeposit } from '@/lib/domain/deposits';
import { formatFullDate } from '@/lib/domain/format';
import type { DepositEntry } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';

const AMOUNT = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const LABELS = { receipt: 'Received', refund: 'Refunded', deduction: 'Deducted' };
const FIELD = 'w-full min-w-0 rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2';

export function DepositLedger() {
  const { state, scope, recordDeposit } = useDwellio();
  const [tenantId, setTenantId] = useState('');
  const [kind, setKind] = useState<DepositEntry['kind']>('receipt');
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const tenants = state.tenants.filter((tenant) => scope === 'all' || tenant.propertyId === scope);
  const tenantsById = new Map(tenants.map((tenant) => [tenant.id, tenant]));
  const unitsById = new Map(state.units.map((unit) => [unit.id, unit]));
  const tenant = tenantsById.get(tenantId);
  const entries = state.depositEntries.filter((entry) => tenantsById.has(entry.tenantId));
  const ordered = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const totals = summarizeDeposits(entries);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const entry = {
      tenantId: tenant?.id ?? '',
      kind,
      amount: Number(data.get('amount')),
      date: String(data.get('date')),
      reference: String(data.get('reference')).trim(),
      note: String(data.get('note')).trim(),
    };
    const error = validateDeposit(state, entry);
    if (error) {
      setFeedback({ error: true, text: error });
      return;
    }
    recordDeposit(entry);
    form.reset();
    setShowForm(false);
    setFeedback({ error: false, text: 'Deposit transaction recorded.' });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Security deposits" subtitle="Balances across the selected properties" action={
          <button type="button" disabled={!tenants.length} aria-expanded={showForm}
            onClick={() => { setShowForm(!showForm); setFeedback(null); }}
            className="rounded-lg bg-[var(--tint-blue)] px-3 py-2 text-white disabled:opacity-50">
            {showForm ? 'Close form' : 'Record deposit'}
          </button>
        } />
        <dl className="grid grid-cols-2 gap-4 border-t border-[var(--border-row)] p-5 sm:grid-cols-4">
          {Object.entries({ Held: totals.held, Received: totals.received, Refunded: totals.refunded, Deducted: totals.deducted })
            .map(([label, amount]) => (
              <div key={label}>
                <dt className="text-[var(--text-secondary)]">{label}</dt>
                <dd className="num text-lg font-semibold">{AMOUNT.format(amount)}</dd>
              </div>
            ))}
        </dl>
        {showForm && <form onSubmit={submit} className="grid gap-3 border-t border-[var(--border-row)] p-5 sm:grid-cols-2">
          <label className="space-y-1">Tenant
            <select className={FIELD} aria-label="Tenant" required value={tenant?.id ?? ''} onChange={(event) => setTenantId(event.target.value)}>
              <option value="">Choose a tenant</option>
              {tenants.map((item) => (
                <option key={item.id} value={item.id}>{item.fullName} &middot; Unit {unitsById.get(item.unitId)?.code}{item.status === 'past' ? ' (past lease)' : ''}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">Transaction type
            <select className={FIELD} aria-label="Transaction type" value={kind} onChange={(event) => setKind(event.target.value as DepositEntry['kind'])}>
              <option value="receipt">Receive deposit</option>
              <option value="refund">Refund deposit</option>
              <option value="deduction">Record deduction</option>
            </select>
          </label>
          <label className="space-y-1">Amount (PHP)<input className={FIELD} name="amount" type="number" min="0.01" step="0.01" required /></label>
          <label className="space-y-1">Date<input className={FIELD} name="date" type="date" defaultValue={state.referenceDate} required /></label>
          <label className="space-y-1">Payment reference<input className={FIELD} name="reference" /></label>
          <label className="space-y-1">{kind === 'deduction' ? 'Deduction reason' : 'Note'}<input className={FIELD} name="note" required={kind === 'deduction'} /></label>
          <button type="submit" className="w-fit rounded-lg bg-[var(--tint-blue)] px-4 py-2 text-white">Save transaction</button>
        </form>}
        {feedback && <p className="px-5 pb-4" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      </Card>
      <Card>
        <CardHeader title="Transaction history" />
        {!ordered.length && <p className="px-5 pb-4 text-[var(--text-secondary)]">No deposit transactions recorded.</p>}
        <ul className="divide-y divide-[var(--border-row)]">
          {ordered.map((entry) => (
            <li key={entry.id} className="flex flex-wrap justify-between gap-2 px-5 py-3">
              <div className="min-w-0 break-words">
                <div>{tenantsById.get(entry.tenantId)?.fullName} &middot; {LABELS[entry.kind]}</div>
                <div className="text-[13px] text-[var(--text-secondary)]">{[formatFullDate(entry.date), entry.reference, entry.note].filter(Boolean).join(' \u00b7 ')}</div>
              </div>
              <span className="num font-medium">{AMOUNT.format(entry.amount)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardHeader title="Tenant balances" />
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-[13px]">
            <thead><tr className="text-[var(--text-secondary)]">
              <th className="px-5 py-2" scope="col">Tenant</th>
              <th className="px-5 py-2 text-right" scope="col">Required</th>
              <th className="px-5 py-2 text-right" scope="col">Held</th>
            </tr></thead>
            <tbody>{tenants.map((item) => (
              <tr key={item.id} className="border-t border-[var(--border-row)]">
                <th className="px-5 py-2 font-medium" scope="row">{item.fullName} <span className="text-[var(--text-secondary)]">? {unitsById.get(item.unitId)?.code}</span></th>
                <td className="num px-5 py-2 text-right">{AMOUNT.format(item.depositAmount)}</td>
                <td className="num px-5 py-2 text-right">{AMOUNT.format(summarizeDeposits(entries.filter((entry) => entry.tenantId === item.id)).held)}</td>
              </tr>
            ))}{!tenants.length && <tr><td colSpan={3} className="px-5 py-4">No tenants in this scope.</td></tr>}</tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
