import { Printer, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/context';
import type { ReportDoc } from '@/lib/report';
import { vnDateTime, type XlsxCell } from '@/lib/xlsx';

/** Opens the browser's print dialog, where the user picks "Save as PDF". */
function printPage() {
  try {
    window.print();
  } catch {
    /* printing is unavailable (e.g. test environments) */
  }
}

const cellText = (value: XlsxCell) =>
  value === null || value === undefined || value === '' ? '—' : String(value);

/**
 * Print-ready report rendered over the app. `@media print` CSS (styles/index.css) hides the
 * application chrome and prints only this view, so "Save as PDF" needs no PDF library.
 * Everything is rendered as text.
 */
export function PrintReport({ doc, onClose }: { doc: ReportDoc; onClose: () => void }) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    // Let the report paint before the print dialog opens.
    const timer = setTimeout(printPage, 50);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
      className="print-report fixed inset-0 z-[60] overflow-y-auto bg-slate-100 text-ink"
    >
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white/95 px-6 py-3 backdrop-blur">
        <p className="text-[13px] text-muted">
          {t('Choose "Save as PDF" as the printer to download the report.')}
        </p>
        <div className="flex gap-2">
          <Button variant="primary" icon={<Printer />} onClick={printPage}>
            {t('Print / Save as PDF')}
          </Button>
          <Button ref={closeRef} icon={<X />} onClick={onClose}>
            {t('Close')}
          </Button>
        </div>
      </div>

      <article className="report-sheet mx-auto my-6 max-w-[210mm] bg-white p-10 shadow-card">
        <header className="border-b-2 border-ink pb-4">
          <p className="text-xs font-semibold tracking-[0.3em] text-muted">AGENTIC AR</p>
          <h1 className="mt-1 text-2xl font-semibold">{doc.title}</h1>
          <p className="mt-1 text-[13px] text-muted">
            {t('Generated at')}: {vnDateTime(doc.generatedAt)} (UTC+7)
          </p>
        </header>

        <section className="mt-5">
          <h2 className="text-sm font-semibold tracking-wide uppercase">{t('Filters')}</h2>
          {doc.filters.length ? (
            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[13px]">
              {doc.filters.map(([label, value]) => (
                <div key={label} className="flex gap-2">
                  <dt className="text-muted">{label}:</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-[13px] text-muted">{t('None')}</p>
          )}
        </section>

        {doc.kpis.length > 0 && (
          <section className="mt-5">
            <h2 className="text-sm font-semibold tracking-wide uppercase">{t('Summary')}</h2>
            <dl className="mt-2 grid grid-cols-3 gap-3">
              {doc.kpis.map(([label, value]) => (
                <div key={label} className="rounded-lg border border-line px-3 py-2">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="text-lg font-semibold tabular-nums">{cellText(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {doc.tables.map((table) => (
          <section key={table.title} className="report-section mt-6">
            <h2 className="text-sm font-semibold tracking-wide uppercase">{table.title}</h2>
            {table.rows.length ? (
              <table className="mt-2 w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-ink">
                    {table.headers.map((header) => (
                      <th key={header} scope="col" className="px-2 py-1.5 font-semibold">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, r) => (
                    <tr key={r} className="border-b border-line align-top">
                      {table.headers.map((header, c) => (
                        <td key={header} className="px-2 py-1 break-words whitespace-pre-wrap">
                          {cellText(row[c])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-2 text-[13px] text-muted">{t('No records found')}</p>
            )}
          </section>
        ))}

        {doc.notes?.map((note) => (
          <p key={note} className="mt-4 text-[12px] text-muted italic">
            {note}
          </p>
        ))}
      </article>
    </div>,
    document.body,
  );
}
