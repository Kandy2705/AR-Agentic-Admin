import { vnDateTime, type XlsxCell, type XlsxSheet } from './xlsx';

/** A titled table inside a report (one Excel sheet, one printed section). */
export interface ReportTable {
  title: string;
  headers: string[];
  rows: XlsxCell[][];
}

/**
 * Everything an export needs, already translated. The same document becomes an Excel
 * workbook (`reportSheets`) or the print view (`PrintReport`).
 */
export interface ReportDoc {
  title: string;
  /** File name without extension. */
  filename: string;
  /** Filters used, as `[label, value]`. */
  filters: [string, string][];
  /** ISO time the report was generated. */
  generatedAt: string;
  kpis: [string, XlsxCell][];
  tables: ReportTable[];
  /** Caveats such as "only the first 10 000 rows". */
  notes?: string[];
}

type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Workbook: a "Summary" sheet (title, filters, KPIs, notes) followed by one sheet per table. */
export function reportSheets(doc: ReportDoc, t: Translate): XlsxSheet[] {
  const summary: XlsxCell[][] = [
    [doc.title],
    [t('Generated at'), `${vnDateTime(doc.generatedAt)} (UTC+7)`],
  ];
  const bold = [0];
  summary.push([]);
  bold.push(summary.length);
  summary.push([t('Filters')]);
  summary.push(...(doc.filters.length ? doc.filters : [[t('Filters'), t('None')]]));
  if (doc.kpis.length) {
    summary.push([]);
    bold.push(summary.length);
    summary.push([t('Summary')]);
    summary.push(...doc.kpis);
  }
  if (doc.notes?.length) {
    summary.push([]);
    summary.push(...doc.notes.map((note) => [note]));
  }
  return [
    { name: t('Summary'), rows: summary, boldRows: bold },
    ...doc.tables.map((table) => ({
      name: table.title,
      rows: [table.headers, ...table.rows],
      freezeHeader: true,
    })),
  ];
}
