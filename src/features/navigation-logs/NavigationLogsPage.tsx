import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ExportButtons } from '@/components/report/ExportButtons';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { DateRangeFields, FilterError, FilterSearch, FilterSelect } from '@/components/ui/filters';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, QueryView } from '@/components/ui/states';
import { PAGE_SIZE } from '@/config/env';
import { useBuildings } from '@/features/buildings/api';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useI18n } from '@/i18n/context';
import { EXPORT_ROW_CAP } from '@/lib/paging';
import type { ReportDoc } from '@/lib/report';
import { isoRange, oneOf } from '@/lib/utils';
import { vnDateTime } from '@/lib/xlsx';
import { NAVIGATION_EVENT_TYPES, type NavigationEventType, type NavigationLog } from '@/types/api';
import { fetchAllNavigationLogs, useNavigationLogs } from './api';

const FILTER_KEYS = ['user', 'type', 'building', 'from', 'to'] as const;

const EVENT_LABELS: Record<NavigationEventType, string> = {
  Search: 'Search',
  NavigationStart: 'Navigation started',
  NavigationArrive: 'Arrived',
  NavigationCancel: 'Cancelled',
};

const EVENT_TONES: Record<NavigationEventType, BadgeTone> = {
  Search: 'neutral',
  NavigationStart: 'brand',
  NavigationArrive: 'success',
  NavigationCancel: 'warning',
};

/** "Lịch sử lộ trình": raw search / navigation events sent by the app (Admin). */
export default function NavigationLogsPage() {
  const { t, formatDate, formatNumber } = useI18n();
  const filters = useUrlFilters(FILTER_KEYS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const { user, building, from, to } = filters.values;
  const type = oneOf(filters.values.type, NAVIGATION_EVENT_TYPES);
  const buildings = useBuildings();
  const apiFilters = {
    userId: user || undefined,
    eventType: type || undefined,
    buildingId: building || undefined,
    ...isoRange(from, to),
  };
  const logs = useNavigationLogs({ page: filters.page, pageSize: PAGE_SIZE, ...apiFilters });
  const buildingOptions = (buildings.data ?? []).flatMap((b) =>
    b.id ? [{ value: b.id, label: b.name || b.id }] : [],
  );

  const who = (row: NavigationLog) =>
    row.isGuest || !row.userId ? t('Guest') : row.userName || row.userEmail || row.userId;

  const buildReport = async (): Promise<ReportDoc> => {
    const all = await fetchAllNavigationLogs(apiFilters);
    return {
      title: t('Route history'),
      filename: 'route-history',
      generatedAt: new Date().toISOString(),
      filters: [
        ...(user ? ([[t('User ID'), user]] as [string, string][]) : []),
        [t('Event'), type ? t(EVENT_LABELS[type]) : t('All events')],
        [
          t('Building'),
          building
            ? (buildingOptions.find((o) => o.value === building)?.label ?? building)
            : t('All buildings'),
        ],
        [t('From date'), from || '—'],
        [t('To date'), to || '—'],
      ],
      kpis: [[t('Records'), all.total]],
      tables: [
        {
          title: t('Route history'),
          headers: [
            t('Time (UTC+7)'),
            t('Event'),
            t('User'),
            t('Email'),
            t('Destination'),
            t('Search query'),
            t('Building'),
            t('Platform'),
            t('Distance (m)'),
            t('Duration (s)'),
            t('Session'),
          ],
          rows: all.items.map((row) => [
            vnDateTime(row.createdAt),
            t(EVENT_LABELS[row.eventType] ?? row.eventType),
            who(row),
            row.userEmail,
            row.destinationName,
            row.query,
            row.buildingName,
            row.platform,
            row.distanceMeters,
            row.durationSeconds,
            row.sessionId,
          ]),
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

  const columns: Column<NavigationLog>[] = [
    {
      header: t('Time'),
      cell: (row) => (
        <span className="whitespace-nowrap text-muted">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      header: t('Event'),
      cell: (row) => (
        <Badge tone={EVENT_TONES[row.eventType] ?? 'neutral'}>
          {t(EVENT_LABELS[row.eventType] ?? row.eventType)}
        </Badge>
      ),
    },
    {
      header: t('User'),
      cell: (row) =>
        row.isGuest || !row.userId ? (
          <span className="text-muted">{t('Guest')}</span>
        ) : (
          <div className="min-w-0">
            <Link
              to={`/users/${encodeURIComponent(row.userId)}`}
              className="block truncate font-medium hover:text-brand-600"
            >
              {row.userName || row.userEmail || row.userId}
            </Link>
            {row.userEmail && (
              <span className="block truncate text-xs text-muted">{row.userEmail}</span>
            )}
          </div>
        ),
    },
    {
      header: t('Destination'),
      cell: (row) => (
        <div className="min-w-0">
          <span className="block font-medium">{row.destinationName || '—'}</span>
          {row.query && (
            <span className="block text-xs text-muted">
              {t('Search query')}: “{row.query}”
            </span>
          )}
          {row.buildingName && <span className="block text-xs text-muted">{row.buildingName}</span>}
        </div>
      ),
    },
    { header: t('Platform'), cell: (row) => row.platform || '—' },
    {
      header: t('Distance / duration'),
      className: 'text-right',
      cell: (row) => (
        <span className="whitespace-nowrap text-muted tabular-nums">
          {row.distanceMeters != null ? `${formatNumber(Math.round(row.distanceMeters))} m` : '—'}
          {' · '}
          {row.durationSeconds != null ? `${formatNumber(Math.round(row.durationSeconds))} s` : '—'}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Route history')}
        description={t('Searches and AR navigations recorded by the app.')}
        actions={
          <>
            <ExportButtons build={buildReport} />
            <Button
              icon={<RefreshCw />}
              loading={logs.isFetching}
              onClick={() => void logs.refetch()}
            >
              {t('Refresh')}
            </Button>
          </>
        }
      />
      <Card>
        <form
          key={filters.formKey}
          onSubmit={(event) => setFilterError(filters.applyForm(event))}
          className="grid gap-3 border-b border-line p-5 md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto] md:items-end"
        >
          <FilterSearch label={t('User ID')} name="user" value={user} />
          <FilterSelect
            label={t('Event')}
            name="type"
            value={type}
            allLabel={t('All events')}
            options={NAVIGATION_EVENT_TYPES.map((value) => ({
              value,
              label: t(EVENT_LABELS[value]),
            }))}
          />
          <FilterSelect
            label={t('Building')}
            name="building"
            value={building}
            allLabel={t('All buildings')}
            options={buildingOptions}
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
                caption={t('Route history')}
                columns={columns}
                rows={page.items}
                rowKey={(row, i) => row.id ?? `row-${i}`}
                empty={
                  <EmptyState
                    title="No route history"
                    description="No search or navigation matches these filters."
                  />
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
    </>
  );
}
