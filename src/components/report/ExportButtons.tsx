import { FileSpreadsheet, Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useNotify } from '@/components/feedback/useNotify';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/context';
import { reportSheets, type ReportDoc } from '@/lib/report';
import { downloadXlsx } from '@/lib/xlsx';
import { PrintReport } from './PrintReport';

/**
 * "Xuất Excel" / "Xuất PDF". `build` loads the data for the current filters (all pages)
 * and returns the translated report.
 */
export function ExportButtons({
  build,
  disabled,
}: {
  build: () => Promise<ReportDoc>;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const notify = useNotify();
  const [busy, setBusy] = useState<'xlsx' | 'pdf' | null>(null);
  const [printing, setPrinting] = useState<ReportDoc | null>(null);
  const close = useCallback(() => setPrinting(null), []);

  const run = async (kind: 'xlsx' | 'pdf') => {
    setBusy(kind);
    try {
      const doc = await build();
      if (kind === 'xlsx') downloadXlsx(doc.filename, reportSheets(doc, t));
      else setPrinting(doc);
      for (const note of doc.notes ?? []) notify.warning(note);
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Button
        icon={<FileSpreadsheet />}
        loading={busy === 'xlsx'}
        disabled={disabled || busy !== null}
        onClick={() => void run('xlsx')}
      >
        {t('Export Excel')}
      </Button>
      <Button
        icon={<Printer />}
        loading={busy === 'pdf'}
        disabled={disabled || busy !== null}
        onClick={() => void run('pdf')}
      >
        {t('Export PDF')}
      </Button>
      {printing && <PrintReport doc={printing} onClose={close} />}
    </>
  );
}
