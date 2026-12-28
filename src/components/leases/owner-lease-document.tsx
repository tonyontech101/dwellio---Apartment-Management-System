'use client';

import { useState, type FormEvent } from 'react';
import { Card, CardHeader } from '@/components/ui/card';
import { getLeaseRecipients, LEASE_PDF_PREFIX, MAX_LEASE_PDF_BYTES } from '@/lib/domain/lease-documents';
import type { LeaseContract, LeaseDocument, Tenant } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { LeaseDocumentView } from './lease-document-view';

const field = 'mt-1 block w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2';
const button = 'rounded-lg border border-[var(--border-control)] px-3 py-2 text-[13px] font-medium hover:bg-[var(--bg-hover)]';
const primary = 'rounded-lg bg-[var(--tint-blue)] px-3 py-2 text-[13px] font-medium text-white hover:opacity-85 disabled:opacity-50';

export function OwnerLeaseDocument({ tenant }: { tenant?: Tenant }) {
  const { state, session, saveLeaseDocument } = useDwellio();
  const [mode, setMode] = useState<'pdf' | 'contract' | 'send' | null>(null);
  const [audience, setAudience] = useState<'all' | 'selected'>('all');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const tenantId = tenant?.id ?? null;
  const document = tenant ? state.leaseDocuments.find((item) => item.tenantId === tenant.id) : state.generalLeaseDocument;
  const recipients = getLeaseRecipients(state, tenantId);
  const recipientCount = document?.published
    ? recipients.filter((recipient) => document.recipientIds?.includes(recipient.id) ?? true).length
    : 0;
  const property = state.properties.find((item) => item.id === tenant?.propertyId);
  const unit = state.units.find((item) => item.id === tenant?.unitId);
  const premises = [unit && 'Unit ' + unit.code, property?.name, property?.address, property?.city].filter(Boolean).join(', ');

  const terms: LeaseContract = document?.kind === 'contract' ? document.terms : {
    agreementDate: tenant ? state.referenceDate : '',
    lessorName: tenant ? session?.displayName ?? '' : '',
    lessorAddress: '',
    lesseeName: tenant?.fullName ?? '',
    lesseeAddress: premises,
    premises,
    start: tenant?.leaseStart ?? '',
    end: tenant?.leaseEnd ?? '',
    monthlyRent: unit?.monthlyRent ?? null,
    dueDay: tenant?.rentDueDay ?? null,
    deposit: tenant?.depositAmount ?? null,
    advance: tenant ? 0 : null,
    utilities: '',
    additionalTerms: '',
  };
  const preview: LeaseDocument | undefined = tenant
    ? { kind: 'contract', tenantId: tenant.id, updatedAt: '', published: false, terms }
    : undefined;

  function save(next: LeaseDocument<string | null>) {
    const message = saveLeaseDocument(next);
    setError(message ?? '');
    if (!message) setMode(null);
  }

  async function uploadPdf(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('pdf');
    if (!(file instanceof File) || !file.size || file.size > MAX_LEASE_PDF_BYTES) {
      setError('Choose a PDF no larger than 2 MB.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (await file.slice(0, 5).text() !== '%PDF-') {
        setError('This file is not a valid PDF.');
        return;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(new Blob([file], { type: 'application/pdf' }));
      });
      if (!dataUrl.startsWith(LEASE_PDF_PREFIX)) throw new Error('PDF encoding failed');
      save({ kind: 'pdf', tenantId, updatedAt: new Date().toISOString(), published: false, fileName: file.name, dataUrl });
    } catch {
      setError('The PDF could not be read. Choose the file again.');
    } finally {
      setSaving(false);
    }
  }

  function generateContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: keyof LeaseContract) => String(form.get(key) ?? '').trim();
    const amount = (key: keyof LeaseContract) => text(key) ? Number(text(key)) : null;
    const next = {
      agreementDate: text('agreementDate'),
      lessorName: text('lessorName'), lessorAddress: text('lessorAddress'),
      lesseeName: text('lesseeName'), lesseeAddress: text('lesseeAddress'),
      premises: text('premises'), start: text('start'), end: text('end'),
      monthlyRent: amount('monthlyRent'), dueDay: amount('dueDay'),
      deposit: amount('deposit'), advance: amount('advance'),
      utilities: text('utilities'), paymentInstructions: text('paymentInstructions'),
      additionalTerms: text('additionalTerms'),
    };
    if (tenant && (!next.lessorName || !next.lessorAddress || !next.lesseeName || !next.lesseeAddress || !next.premises || !next.utilities)) {
      setError('Fill in the parties, premises, and utility terms.');
      return;
    }
    if ((tenant && (!next.start || !next.end)) || (next.start && next.end && next.end < next.start)) {
      setError('Enter a lease end date on or after the start date.');
      return;
    }
    save({ kind: 'contract', tenantId, updatedAt: new Date().toISOString(), published: false, terms: next });
  }

  function openSendForm() {
    const current = document?.recipientIds ?? (tenant ? recipients.map((recipient) => recipient.id) : []);
    const selected = recipients.filter((recipient) => current.includes(recipient.id)).map((recipient) => recipient.id);
    setAudience(!document?.published || selected.length === recipients.length ? 'all' : 'selected');
    setSelectedRecipients(selected);
    setError('');
    setMode('send');
  }

  function sendLease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tenant && !document) return;
    const recipientIds = recipients
      .filter((recipient) => audience === 'all' || selectedRecipients.includes(recipient.id))
      .map((recipient) => recipient.id);
    const updatedAt = new Date().toISOString();
    save({
      ...(document ?? { kind: 'contract', tenantId: null, terms }),
      published: true,
      recipientIds,
      updatedAt,
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title={tenant?.fullName ?? 'General lease'} subtitle={premises || undefined} />
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-row)] px-5 py-4">
          <span role="status" className="mr-auto text-[13px] text-[var(--text-secondary)]">
            {document?.published ? `Shared with ${recipientCount} ${recipientCount === 1 ? 'recipient' : 'recipients'}` : document ? 'Private draft' : 'Contract preview'}
          </span>
          {!document?.published && (
            <>
              <button type="button" disabled={saving} onClick={() => { setMode('pdf'); setError(''); }} className={button}>
                {document ? 'Replace with PDF' : 'Upload PDF'}
              </button>
              <button type="button" disabled={saving} onClick={() => { setMode('contract'); setError(''); }} className={button}>
                {document?.kind === 'contract' ? 'Edit contract' : 'Generate lease'}
              </button>
            </>
          )}
          {(!tenant || document) && !mode && (
            <button type="button" className={primary} onClick={openSendForm}>
              {tenant ? 'Send lease' : 'Share contract'}
            </button>
          )}
          {document?.published && !mode && (
            <button type="button" className={button}
              onClick={() => save({ ...document, published: false, updatedAt: new Date().toISOString() })}>
              Stop sharing
            </button>
          )}
        </div>
        {error && <p role="alert" className="px-5 pb-4 text-[var(--status-red-text)]">{error}</p>}
        {mode === 'send' && (
          <form onSubmit={sendLease} className="space-y-3 border-t border-[var(--border-row)] p-5">
            <fieldset className="space-y-2">
              <legend className="mb-1 font-semibold">{tenant ? 'Send in Dwellio' : 'Share in Dwellio'}</legend>
              <label className="flex items-center gap-2"><input type="radio" name="audience" checked={audience === 'all'} onChange={() => setAudience('all')} /> {tenant ? 'All eligible recipients' : 'All active tenants'} ({recipients.length})</label>
              <label className="flex items-center gap-2"><input type="radio" name="audience" checked={audience === 'selected'} onChange={() => {
                setAudience('selected');
                if (!tenant && selectedRecipients.length > 1) setSelectedRecipients([]);
              }} /> {tenant ? 'Specific people' : 'Specific tenant'}</label>
              {!tenant && audience === 'selected' && (
                <label className="block">
                  Tenant
                  <select className={field} required value={selectedRecipients[0] ?? ''}
                    onChange={(event) => setSelectedRecipients(event.target.value ? [event.target.value] : [])}>
                    <option value="">Choose a tenant</option>
                    {recipients.map((recipient) => <option key={recipient.id} value={recipient.id}>{recipient.name}</option>)}
                  </select>
                </label>
              )}
              {tenant && <ul className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-[var(--border-row)] p-3">
                {recipients.map((recipient) => (
                  <li key={recipient.id}>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={audience === 'all' || selectedRecipients.includes(recipient.id)}
                        disabled={audience === 'all'} onChange={(event) => {
                          const checked = event.target.checked;
                          setSelectedRecipients((ids) => checked ? [...ids, recipient.id] : ids.filter((id) => id !== recipient.id));
                        }} />
                      <span>{recipient.name} <span className="text-[var(--text-secondary)]">({recipient.role})</span></span>
                    </label>
                  </li>
                ))}
              </ul>}
            </fieldset>
            {!tenant && <p className="text-[13px] text-[var(--text-secondary)]">Recipients can view this general contract under My Lease.</p>}
            {document?.published && <p className="text-[13px] text-[var(--text-secondary)]">This replaces the current recipient list.</p>}
            <div className="flex gap-2">
              <button type="submit" className={primary} disabled={!recipients.length || (audience === 'selected' && selectedRecipients.length === 0)}>
                {tenant ? 'Send to recipients' : 'Confirm sharing'}
              </button>
              <button type="button" className={button} onClick={() => { setMode(null); setError(''); }}>Cancel</button>
            </div>
          </form>
        )}
        {mode === 'pdf' && (
          <form onSubmit={uploadPdf} className="space-y-3 border-t border-[var(--border-row)] p-5">
            <label className="block">Lease PDF (up to 2 MB)<input name="pdf" type="file" accept=".pdf,application/pdf" required className={field} /></label>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className={primary}>{saving ? 'Saving…' : 'Save PDF as draft'}</button>
              <button type="button" disabled={saving} className={button} onClick={() => { setMode(null); setError(''); }}>Cancel</button>
            </div>
          </form>
        )}
        {mode === 'contract' && (
          <form onSubmit={generateContract} className="space-y-4 border-t border-[var(--border-row)] p-5">
            <p className="text-[13px] text-[var(--text-secondary)]">{tenant
              ? 'Review the rental terms and applicable rules before signing.'
              : 'Leave fields blank to keep them as placeholders in the general lease.'}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['lessorName', 'Lessor full name'], ['lessorAddress', 'Lessor address'],
                ['lesseeName', 'Lessee full name'], ['lesseeAddress', 'Lessee address'],
                ['premises', 'Rental premises'],
              ] as const).map(([key, label]) => (
                <label key={key}>{label}<input name={key} defaultValue={terms[key]} className={field} required={!!tenant} maxLength={300} /></label>
              ))}
              <label>Lease start<input name="start" type="date" defaultValue={terms.start} className={field} required={!!tenant} /></label>
              <label>Lease end<input name="end" type="date" defaultValue={terms.end} className={field} required={!!tenant} /></label>
              <label>Agreement date<input name="agreementDate" type="date" defaultValue={terms.agreementDate ?? (tenant ? state.referenceDate : '')} className={field} required={!!tenant} /></label>
              {([
                ['monthlyRent', 'Monthly rent (PHP)', 1, 100000000],
                ['dueDay', 'Rent due day', 1, 31],
                ['advance', 'Advance rent (PHP)', 0, 100000000],
                ['deposit', 'Security deposit (PHP)', 0, 100000000],
              ] as const).map(([key, label, min, max]) => (
                <label key={key}>{label}<input name={key} type="number" min={min} max={max} step="1" defaultValue={terms[key] ?? ''} className={field} required={!!tenant} /></label>
              ))}
            </div>
            <label className="block">Payment instructions<textarea name="paymentInstructions" defaultValue={terms.paymentInstructions} className={field} maxLength={2000} /></label>
            <label className="block">Utilities and who pays<textarea name="utilities" defaultValue={terms.utilities} className={field} required={!!tenant} maxLength={2000} /></label>
            <label className="block">Additional terms<textarea name="additionalTerms" defaultValue={terms.additionalTerms} className={field} maxLength={8000} rows={4} /></label>
            <div className="flex gap-2">
              <button type="submit" className={primary}>Save contract draft</button>
              <button type="button" className={button} onClick={() => { setMode(null); setError(''); }}>Cancel</button>
            </div>
          </form>
        )}
      </Card>
      <LeaseDocumentView key={document?.updatedAt ?? 'preview'} document={document ?? preview} isPreview={!!tenant && !document} />
    </div>
  );
}
