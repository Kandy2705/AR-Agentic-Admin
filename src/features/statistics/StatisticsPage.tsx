import {
  CheckCircle2,
  Footprints,
  Gauge,
  Navigation,
  RefreshCw,
  Search,
  UserRound,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BarList, ColumnChart, LineChart } from '@/components/charts/Charts';
import { ExportButtons } from '@/components/report/ExportButtons';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { DateRangeFields, FilterError, FilterSelect } from '@/components/ui/filters';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, LoadingState, QueryView } from '@/components/ui/states';
import { useBuildings } from '@/features/buildings/api';
import { useCampuses } from '@/features/campuses/api';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useI18n } from '@/i18n/context';
import type { ReportDoc } from '@/lib/report';
import { isoRange, oneOf } from '@/lib/utils';
import { vnDateTime } from '@/lib/xlsx';
import { PLATFORMS, type NavigationStatistics, type TopDestination } from '@/types/api';
import { hourLabel, percent, shortDay, useNavigationStatistics } from './api';

const FILTER_KEYS = ['from', 'to', 'campus', 'building', 'platform'] as const;

/** "Thống kê truy cập": how the app's search and AR navigation are used. */
export default function StatisticsPage() {
  const { t, formatNumber } = useI18n();
  const filters = useUrlFilters(FILTER_KEYS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const { from, to, campus, building } = filters.values;
  const platform = oneOf(filters.values.platform, PLATFORMS);
  const campuses = useCampuses();
  const buildings = useBuildings();
  const params = {
    ...isoRange(from, to),
    campusId: campus || undefined,
    buildingId: building || undefined,
    platform: platform || undefined,
  };
  const stats = useNavigationStatistics(params);

  const campusOptions = (campuses.data ?? []).flatMap((c) =>
    c.id ? [{ value: c.id, label: c.name || c.id }] : [],
  );
  const buildingOptions = (buildings.data ?? [])
    .filter((b) => !campus || b.campusId === campus)
    .flatMap((b) => (b.id ? [{ value: b.id, label: b.name || b.id }] : []));
  const nameOf = (options: { value: string; label: string }[], id: string) =>
    options.find((option) => option.value === id)?.label ?? id;

  const destinationColumns: Column<TopDestination>[] = [
    {
      header: t('Destination'),
      cell: (d) => <span className="font-medium">{d.destinationName || '—'}</span>,
    },
    { header: t('Searches'), className: 'text-right', cell: (d) => formatNumber(d.searches) },
    {
      header: t('Navigations'),
      className: 'text-right',
      cell: (d) => formatNumber(d.navigations),
    },
    { header: t('Arrivals'), className: 'text-right', cell: (d) => formatNumber(d.arrivals) },
    {
      header: t('Arrival rate'),
      className: 'text-right',
      cell: (d) => (d.navigations ? percent(d.arrivals / d.navigations, formatNumber) : '—'),
    },
  ];

  const buildReport = async (data: NavigationStatistics): Promise<ReportDoc> => ({
    title: t('Access statistics'),
    filename: `access-statistics-${data.from.slice(0, 10)}-${data.to.slice(0, 10)}`,
    generatedAt: new Date().toISOString(),
    filters: [
      [t('Period'), `${vnDateTime(data.from)} → ${vnDateTime(data.to)}`],
      [t('Campus'), campus ? nameOf(campusOptions, campus) : t('All campuses')],
      [
        t('Building'),
        building
          ? nameOf(
              (buildings.data ?? []).flatMap((b) =>
                b.id ? [{ value: b.id, label: b.name || b.id }] : [],
              ),
              building,
            )
          : t('All buildings'),
      ],
      [t('Platform'), platform || t('All platforms')],
    ],
    kpis: [
      [t('Searches'), data.totalSearches],
      [t('Navigations'), data.totalNavigations],
      [t('Arrivals'), data.totalArrivals],
      [t('Cancellations'), data.totalCancellations],
      [t('Arrival rate'), percent(data.arrivalRate, formatNumber)],
      [t('Unique users'), data.uniqueUsers],
      [t('Guest sessions'), data.guestSessions],
    ],
    tables: [
      {
        title: t('Top destinations'),
        headers: [t('Destination'), t('Searches'), t('Navigations'), t('Arrivals')],
        rows: data.topDestinations.map((d) => [
          d.destinationName,
          d.searches,
          d.navigations,
          d.arrivals,
        ]),
      },
      {
        title: t('Top searches'),
        headers: [t('Search query'), t('Count')],
        rows: data.topQueries.map((q) => [q.query, q.count]),
      },
      {
        title: t('By day'),
        headers: [t('Date'), t('Searches'), t('Navigations'), t('Arrivals')],
        rows: data.byDay.map((d) => [d.date, d.searches, d.navigations, d.arrivals]),
      },
      {
        title: t('By hour'),
        headers: [t('Hour (UTC+7)'), t('Navigations started')],
        rows: data.byHour.map((h) => [hourLabel(h.hour), h.count]),
      },
      {
        title: t('By platform'),
        headers: [t('Platform'), t('Count')],
        rows: data.byPlatform.map((p) => [p.platform, p.count]),
      },
    ],
  });

  return (
    <>
      <PageHeader
        title={t('Access statistics')}
        description={t('How people search and navigate the campus with the app.')}
        actions={
          <>
            <ExportButtons
              disabled={!stats.data}
              build={() => buildReport(stats.data as NavigationStatistics)}
            />
            <Button
              icon={<RefreshCw />}
              loading={stats.isFetching}
              onClick={() => void stats.refetch()}
            >
              {t('Refresh')}
            </Button>
          </>
        }
      />
      <Card className="mb-6">
        <form
          key={filters.formKey}
          onSubmit={(event) => setFilterError(filters.applyForm(event))}
          className="grid gap-3 p-5 md:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] md:items-end"
        >
          <DateRangeFields from={from} to={to} />
          <FilterSelect
            label={t('Campus')}
            name="campus"
            value={campus}
            allLabel={t('All campuses')}
            options={campusOptions}
          />
          <FilterSelect
            label={t('Building')}
            name="building"
            value={building}
            allLabel={t('All buildings')}
            options={buildingOptions}
          />
          <FilterSelect
            label={t('Platform')}
            name="platform"
            value={platform}
            allLabel={t('All platforms')}
            options={PLATFORMS.map((p) => ({ value: p, label: p }))}
          />
          <Button type="submit" variant="primary">
            {t('Apply filters')}
          </Button>
          <FilterError error={filterError} />
        </form>
      </Card>

      <QueryView query={stats} loading={<LoadingState rows={4} className="p-0" />}>
        {(data) => <StatisticsView data={data} destinationColumns={destinationColumns} />}
      </QueryView>
    </>
  );
}

function StatisticsView({
  data,
  destinationColumns,
}: {
  data: NavigationStatistics;
  destinationColumns: Column<TopDestination>[];
}) {
  const { t, formatNumber, formatDate } = useI18n();
  const empty = data.totalSearches + data.totalNavigations === 0;
  const peak = useMemo(
    () =>
      data.byHour.reduce((best, h) => (h.count > best.count ? h : best), { hour: -1, count: 0 }),
    [data.byHour],
  );

  return (
    <>
      <p className="mb-3 text-[13px] text-muted">
        {t('Period')}: {formatDate(data.from)} → {formatDate(data.to)}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label={t('Searches')}
          value={formatNumber(data.totalSearches)}
          icon={Search}
          tone="brand"
        />
        <StatCard
          label={t('Navigations')}
          value={formatNumber(data.totalNavigations)}
          hint={t('{count} cancelled', { count: formatNumber(data.totalCancellations) })}
          icon={Navigation}
          tone="sky"
        />
        <StatCard
          label={t('Arrivals')}
          value={formatNumber(data.totalArrivals)}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label={t('Arrival rate')}
          value={percent(data.arrivalRate, formatNumber)}
          hint={t('Arrivals / navigations')}
          icon={Gauge}
          tone="amber"
        />
        <StatCard
          label={t('Unique users')}
          value={formatNumber(data.uniqueUsers)}
          icon={Users}
          tone="slate"
        />
        <StatCard
          label={t('Guest sessions')}
          value={formatNumber(data.guestSessions)}
          icon={UserRound}
          tone="rose"
        />
      </div>

      {empty ? (
        <Card className="mt-6">
          <EmptyState
            title="No activity in this period"
            description="Nobody searched or navigated with the app for these filters."
          />
        </Card>
      ) : (
        <>
          <Card className="mt-6">
            <CardHeader
              title={t('Activity by day')}
              description={t('Searches, navigations started and arrivals per day (UTC+7).')}
            />
            <CardBody>
              <LineChart
                title={t('Activity by day')}
                labels={data.byDay.map((d) => shortDay(d.date))}
                series={[
                  { name: t('Searches'), values: data.byDay.map((d) => d.searches) },
                  { name: t('Navigations'), values: data.byDay.map((d) => d.navigations) },
                  { name: t('Arrivals'), values: data.byDay.map((d) => d.arrivals) },
                ]}
              />
            </CardBody>
          </Card>

          <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Card>
              <CardHeader
                title={t('Peak hours')}
                description={
                  peak.hour >= 0
                    ? t('Busiest hour: {hour} ({count} navigations).', {
                        hour: hourLabel(peak.hour),
                        count: formatNumber(peak.count),
                      })
                    : t('Navigations started per hour of day (UTC+7).')
                }
              />
              <CardBody>
                <ColumnChart
                  title={t('Navigations by hour')}
                  valueLabel={t('Navigations')}
                  labelEvery={3}
                  data={data.byHour.map((h) => ({ label: hourLabel(h.hour), value: h.count }))}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={t('By platform')} />
              <CardBody>
                {data.byPlatform.length ? (
                  <BarList
                    title={t('By platform')}
                    valueLabel={t('Count')}
                    items={data.byPlatform.map((p) => ({ label: p.platform, value: p.count }))}
                  />
                ) : (
                  <p className="text-[13px] text-muted">{t('No records found')}</p>
                )}
              </CardBody>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <Footprints className="size-5 text-brand-500" aria-hidden />
                    {t('Top destinations')}
                  </span>
                }
              />
              <DataTable
                caption={t('Top destinations')}
                columns={destinationColumns}
                rows={data.topDestinations}
                rowKey={(d, i) => `${d.buildingId ?? ''}-${d.destinationName}-${i}`}
              />
            </Card>
            <Card>
              <CardHeader title={t('Top searches')} />
              <CardBody>
                {data.topQueries.length ? (
                  <BarList
                    title={t('Top searches')}
                    valueLabel={t('Count')}
                    items={data.topQueries.map((q) => ({ label: q.query, value: q.count }))}
                  />
                ) : (
                  <p className="text-[13px] text-muted">{t('No records found')}</p>
                )}
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
