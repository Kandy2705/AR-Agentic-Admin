import { AlertOctagon, Bug, CircleCheck, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { BarList } from '@/components/charts/Charts';
import { ExportButtons } from '@/components/report/ExportButtons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { DateRangeFields, FilterError, FilterSearch, FilterSelect } from '@/components/ui/filters';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, LoadingState, QueryView } from '@/components/ui/states';
import { PAGE_SIZE } from '@/config/env';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useI18n } from '@/i18n/context';
import { EXPORT_ROW_CAP } from '@/lib/paging';
import type { ReportDoc } from '@/lib/report';
import { isoRange, oneOf } from '@/lib/utils';
import { vnDateTime } from '@/lib/xlsx';
import { ERROR_LEVELS, ERROR_SOURCES, type ErrorLog } from '@/types/api';
import { errorLogsService } from '@/services/insights.service';
import { fetchAllErrorLogs, useErrorLogs, useErrorLogSummary } from './api';
import { ErrorLogDialog } from './ErrorLogDialog';
import { LevelBadge } from './LevelBadge';

const FILTER_KEYS = ['source', 'level', 'resolved', 'q', 'from', 'to'] as const;

/** "Nhật ký lỗi": errors reported by the app, the API and the assistant (Admin). */
export default function ErrorLogsPage() {
  const { t, formatDate, formatNumber } = useI18n();
  const filters = useUrlFilters(FILTER_KEYS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ErrorLog | null>(null);
  const { q, from, to } = filters.values;
  const source = oneOf(filters.values.source, ERROR_SOURCES);
  const level = oneOf(filters.values.level, ERROR_LEVELS);
  const resolved = oneOf(filters.values.resolved, ['true', 'false'] as const);
  const range = isoRange(from, to);
  const apiFilters = {
    source: source || undefined,
    level: level || undefined,
    resolved: resolved === '' ? undefined : resolved === 'true',
    search: q || undefined,
    ...range,
  };
  const logs = useErrorLogs({ page: filters.page, pageSize: PAGE_SIZE, ...apiFilters });
  const summary = useErrorLogSummary(range);

  const buildReport = async (): Promise<ReportDoc> => {
    const [all, totals] = await Promise.all([
      fetchAllErrorLogs(apiFilters),
      errorLogsService.summary(range),
    ]);
    return {
      title: t('Error log'),
      filename: 'error-log',
      generatedAt: new Date().toISOString(),
      filters: [
        [t('Source'), source || t('All sources')],
        [t('Level'), level || t('All levels')],
        [
          t('Status'),
          resolved === '' ? t('All statuses') : t(resolved === 'true' ? 'Resolved' : 'Unresolved'),
        ],
        [t('Search'), q || '—'],
        [t('From date'), from || '—'],
        [t('To date'), to || '—'],
      ],
      kpis: [
        [t('Total errors'), totals.total],
        [t('Unresolved'), totals.unresolved],
        ...totals.byLevel.map((b) => [b.key, b.count] as [string, number]),
        [t('Rows exported'), all.items.length],
      ],
      tables: [
        {
          title: t('Error log'),
          headers: [
            t('Time (UTC+7)'),
            t('Level'),
            t('Source'),
            t('Message'),
            t('Context'),
            t('Platform'),
            t('App version'),
            t('User'),
            t('Status'),
            t('Admin note'),
            t('Stack trace'),
          ],
          rows: all.items.map((log) => [
            vnDateTime(log.createdAt),
            log.level,
            log.source,
            log.message,
            log.context,
            log.platform,
            log.appVersion,
            log.userEmail,
            t(log.resolved ? 'Resolved' : 'Unresolved'),
            log.adminNote,
            log.detail,
          ]),
        },
        {
          title: t('By source'),
          headers: [t('Source'), t('Count')],
          rows: totals.bySource.map((b) => [b.key, b.count]),
        },
        {
          title: t('By day'),
          headers: [t('Date'), t('Count')],
          rows: totals.byDay.map((d) => [d.date, d.count]),
        },
      ],
      notes: all.capped
        ? [
            t('Only the first {cap} of {total} rows were exported. Narrow the filters.', {
              cap: formatNumber(EXPORT_ROW_CAP),
              total: formatNumber(all.total),
            }),
          ]
        : [],
    };
  };

  const columns: Column<ErrorLog>[] = [
    {
      header: t('Time'),
      cell: (log) => (
        <span className="whitespace-nowrap text-muted">{formatDate(log.createdAt)}</span>
      ),
    },
    { header: t('Level'), cell: (log) => <LevelBadge level={log.level} /> },
    { header: t('Source'), cell: (log) => <Badge>{log.source}</Badge> },
    {
      header: t('Message'),
      cell: (log) => (
        <div className="max-w-md min-w-0">
          <span className="line-clamp-2 font-medium break-words">{log.message}</span>
          <span className="block truncate text-xs text-muted">
            {[log.context, log.platform, log.appVersion].filter(Boolean).join(' · ')}
          </span>
        </div>
      ),
    },
    {
      header: t('Status'),
      cell: (log) => (
        <Badge tone={log.resolved ? 'success' : 'warning'}>
          {t(log.resolved ? 'Resolved' : 'Unresolved')}
        </Badge>
      ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (log) => (
        <Button size="sm" onClick={() => setSelected(log)}>
          {t('Details')}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Error log')}
        description={t('Errors reported by the mobile app, the API and the assistant.')}
        actions={
          <>
            <ExportButtons build={buildReport} />
            <Button
              icon={<RefreshCw />}
              loading={logs.isFetching}
              onClick={() => {
                void logs.refetch();
                void summary.refetch();
              }}
            >
              {t('Refresh')}
            </Button>
          </>
        }
      />

      <QueryView query={summary} loading={<LoadingState rows={2} className="mb-6 p-0" />}>
        {(data) => (
          <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_1fr_1fr_1.5fr]">
            <StatCard
              label={t('Total errors')}
              value={formatNumber(data.total)}
              icon={Bug}
              tone="slate"
            />
            <StatCard
              label={t('Unresolved')}
              value={formatNumber(data.unresolved)}
              icon={AlertOctagon}
              tone="rose"
              to="/error-logs?resolved=false"
            />
            <StatCard
              label={t('Resolved')}
              value={formatNumber(Math.max(0, data.total - data.unresolved))}
              hint={data.byLevel.map((b) => `${b.key} ${formatNumber(b.count)}`).join(' · ')}
              icon={CircleCheck}
              tone="emerald"
            />
            <Card>
              <CardHeader title={t('By source')} className="py-3" />
              <CardBody className="py-3">
                {data.bySource.length ? (
                  <BarList
                    title={t('By source')}
                    valueLabel={t('Count')}
                    items={data.bySource.map((b) => ({ label: b.key, value: b.count }))}
                  />
                ) : (
                  <p className="text-[13px] text-muted">{t('No records found')}</p>
                )}
              </CardBody>
            </Card>
          </div>
        )}
      </QueryView>

      <Card>
        <form
          key={filters.formKey}
          onSubmit={(event) => setFilterError(filters.applyForm(event))}
          className="grid gap-3 border-b border-line p-5 md:grid-cols-3 md:items-end xl:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1fr_auto]"
        >
          <FilterSearch
            label={t('Search')}
            name="q"
            value={q}
            placeholder={t('Message or context')}
          />
          <FilterSelect
            label={t('Source')}
            name="source"
            value={source}
            allLabel={t('All sources')}
            options={ERROR_SOURCES.map((value) => ({ value, label: value }))}
          />
          <FilterSelect
            label={t('Level')}
            name="level"
            value={level}
            allLabel={t('All levels')}
            options={ERROR_LEVELS.map((value) => ({ value, label: value }))}
          />
          <FilterSelect
            label={t('Status')}
            name="resolved"
            value={resolved}
            allLabel={t('All statuses')}
            options={[
              { value: 'false', label: t('Unresolved') },
              { value: 'true', label: t('Resolved') },
            ]}
          />
          <DateRangeFields from={from} to={to} />
          <Button type="submit" variant="primary">
            {t('Apply filters')}
          </Button>
          <FilterError error={filterError} />
        </form>
        <QueryView query={logs}>
          {(page) => (
            <>
              <DataTable
                caption={t('Error log')}
                columns={columns}
                rows={page.items}
                rowKey={(log, i) => log.id ?? `row-${i}`}
                empty={
                  <EmptyState title="No errors" description="No error matches these filters." />
                }
              />
              <Pagination
                page={page.page}
                totalPages={page.totalPages}
                totalItems={page.totalItems}
                disabled={logs.isFetching}
                onPageChange={filters.setPage}
              />
            </>
          )}
        </QueryView>
      </Card>

      {selected && <ErrorLogDialog log={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
