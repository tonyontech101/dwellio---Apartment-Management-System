'use client';

import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { formatFullDate, formatPHP } from '@/lib/domain/format';
import { LEASE_PDF_PREFIX, MAX_LEASE_PDF_BYTES } from '@/lib/domain/lease-documents';
import type { LeaseDocument } from '@/lib/domain/types';

const actionClass = 'inline-flex rounded-lg border border-[var(--border-control)] px-3 py-2 text-[13px] font-medium hover:bg-[var(--bg-hover)]';

function PdfPreview({ document }: { document: Extract<LeaseDocument<string | null>, { kind: 'pdf' }> }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (typeof document.dataUrl !== 'string' || !document.dataUrl.startsWith(LEASE_PDF_PREFIX)) return;
    const encoded = document.dataUrl.slice(LEASE_PDF_PREFIX.length);
    if (encoded.length > Math.ceil(MAX_LEASE_PDF_BYTES / 3) * 4) return;
    let bytes: string;
    try {
      bytes = atob(encoded);
    } catch {
      return;
    }
    if (!bytes.startsWith('%PDF-')) return;
    const fileUrl = URL.createObjectURL(new Blob(
      [Uint8Array.from(bytes, (character) => character.charCodeAt(0))],
      { type: 'application/pdf' }
    ));
    setUrl(fileUrl);
    return () => URL.revokeObjectURL(fileUrl);
  }, [document.dataUrl]);

  if (!url) return <p role="status">PDF preview unavailable.</p>;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 break-words font-medium">{document.fileName}</p>
        <div className="flex gap-2">
          <a href={url} target="_blank" rel="noreferrer" className={actionClass}>Open PDF</a>
          <a href={url} download={document.fileName} className={actionClass}>Download PDF</a>
        </div>
      </div>
      <iframe src={url} title="Uploaded lease PDF" className="h-[65vh] w-full rounded-lg border border-[var(--border-row)]" />
    </>
  );
}

export function LeaseDocumentView({ document, isPreview = false }: { document?: LeaseDocument<string | null>; isPreview?: boolean }) {
  const paper = useRef<HTMLElement>(null);
  const [printError, setPrintError] = useState(false);
  const terms = document?.kind === 'contract' ? document.terms : undefined;

  function printContract() {
    if (!paper.current) return;
    const preview = window.open('', '_blank');
    if (!preview) {
      setPrintError(true);
      return;
    }
    setPrintError(false);
    preview.opener = null;
    preview.document.title = 'Residential Lease Agreement';
    const style = preview.document.createElement('style');
    style.textContent = '@page{margin:20mm}body{max-width:170mm;margin:24px auto;padding:0 16px;font:12pt/1.55 Georgia,serif;color:#111}h2{text-align:center;border-bottom:1px solid #777;padding-bottom:10px}li{margin-bottom:12px;break-inside:avoid}li strong{display:block}.signatures{margin-top:32px;break-inside:avoid}p,li span{white-space:pre-wrap}@media print{body{margin:0;padding:0}}';
    preview.document.head.append(style);
    preview.document.body.append(preview.document.importNode(paper.current, true));
    preview.focus();
    preview.print();
  }

  return (
    <Card className="min-w-0 p-4 sm:p-6">
      {document?.kind === 'pdf' ? (
        <PdfPreview key={document.updatedAt} document={document} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] text-[var(--text-secondary)]">{!document ? 'General lease template' : isPreview ? 'Unsaved preview' : 'Unsigned contract'}</span>
            {!isPreview && <button type="button" onClick={printContract} className={actionClass}>Print / Save as PDF</button>}
          </div>
          {printError && <p role="alert" className="mb-3">Allow pop-ups to open the print preview.</p>}
          <article ref={paper} className="mx-auto max-w-[46rem] space-y-5 break-words rounded-sm border border-stone-200 bg-white p-5 font-serif text-[15px] leading-relaxed text-stone-900 sm:p-10">
            <h2 className="border-b border-stone-400 pb-3 text-center text-lg font-bold uppercase sm:text-xl">Residential Lease Agreement</h2>
            <p>This agreement is dated {terms?.agreementDate ? formatFullDate(terms.agreementDate) : '[Agreement date]'} and is between <strong>{terms?.lessorName || '[Lessor name]'}</strong>, of {terms?.lessorAddress || '[Lessor address]'} (the lessor), and <strong>{terms?.lesseeName || '[Lessee name]'}</strong>, of {terms?.lesseeAddress || '[Lessee address]'} (the lessee).</p>
            <ol className="list-decimal space-y-3 pl-5 [&_strong]:block [&_strong]:uppercase">
              <li><strong>Premises</strong> The lessor lets the lessee occupy {terms?.premises || '[Rental address]'}.</li>
              <li><strong>Fixed term</strong> The lease begins on {terms?.start ? formatFullDate(terms.start) : '[Start date]'} and ends on {terms?.end ? formatFullDate(terms.end) : '[End date]'}.</li>
              <li><strong>Rent and due date</strong> The monthly rent is {terms?.monthlyRent != null ? formatPHP(terms.monthlyRent) : '[Monthly rent]'}, payable on day {terms?.dueDay ?? '[Due day]'} of each month. If the month has fewer days, payment is due on its last day.</li>
              {(!document?.tenantId || terms?.paymentInstructions) && (
                <li><strong>Payment instructions</strong> <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{terms?.paymentInstructions || '[Payment instructions]'}</span></li>
              )}
              <li><strong>Advance rent and security deposit</strong> The agreed advance rent is {terms?.advance != null ? formatPHP(terms.advance) : '[Advance rent]'} and the security deposit is {terms?.deposit != null ? formatPHP(terms.deposit) : '[Security deposit]'}. Any application, deductions, and refund are subject to the parties’ agreed terms and applicable law.</li>
              <li><strong>Utilities</strong> <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{terms?.utilities || '[Specify utilities and who pays]'}</span></li>
              {(!document?.tenantId || terms?.additionalTerms) && (
                <li><strong>Additional terms</strong> <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{terms?.additionalTerms || '[Other agreed terms]'}</span></li>
              )}
            </ol>
            <div className="signatures space-y-4 pt-5">
              <p>Lessor signature _______________________ Date __________</p>
              <p>Lessee signature ______________________ Date __________</p>
            </div>
          </article>
        </>
      )}
    </Card>
  );
}
