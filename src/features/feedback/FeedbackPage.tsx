import { Inbox, MessageSquareHeart, RefreshCw, Star } from 'lucide-react';
import { useState } from 'react';
import { BarList } from '@/components/charts/Charts';
import { ExportButtons } from '@/components/report/ExportButtons';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { DateRangeFields, FilterError, FilterSelect } from '@/components/ui/filters';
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
import { feedbackService } from '@/services/insights.service';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  type Feedback,
  type FeedbackStatus,
} from '@/types/api';
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  fetchAllFeedback,
  stars,
  useFeedbackList,
  useFeedbackSummary,
} from './api';
import { FeedbackStatusDialog } from './FeedbackStatusDialog';

const FILTER_KEYS = ['status', 'category', 'rating', 'from', 'to'] as const;
const RATINGS = ['5', '4', '3', '2', '1'] as const;

const STATUS_TONES: Record<FeedbackStatus, BadgeTone> = {
  New: 'warning',
  Reviewed: 'brand',
  Resolved: 'success',
};

/** "Phản hồi": ratings and comments sent from the app (Admin). */
export default function FeedbackPage() {
  const { t, formatDate, formatNumber } = useI18n();
  const filters = useUrlFilters(FILTER_KEYS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Feedback | null>(null);
  const { from, to } = filters.values;
  const status = oneOf(filters.values.status, FEEDBACK_STATUSES);
  const category = oneOf(filters.values.category, FEEDBACK_CATEGORIES);
  const rating = oneOf(filters.values.rating, RATINGS);
  const range = isoRange(from, to);
  const apiFilters = {
    status: status || undefined,
    category: category || undefined,
    rating: rating ? Number(rating) : undefined,
    ...range,
  };
  const list = useFeedbackList({ page: filters.page, pageSize: PAGE_SIZE, ...apiFilters });
  const summary = useFeedbackSummary(range);

  const buildReport = async (): Promise<ReportDoc> => {
    const [all, totals] = await Promise.all([
      fetchAllFeedback(apiFilters),
      feedbackService.summary(range),
    ]);
    return {
      title: t('Feedback'),
      filename: 'feedback',
      generatedAt: new Date().toISOString(),
      filters: [
        [t('Status'), status ? t(STATUS_LABELS[status]) : t('All statuses')],
        [t('Category'), category ? t(CATEGORY_LABELS[category]) : t('All categories')],
        [t('Rating'), rating ? stars(Number(rating)) : t('All ratings')],
        [t('From date'), from || '—'],
        [t('To date'), to || '—'],
      ],
      kpis: [
        [t('Total feedback'), totals.total],
        [t('Average rating'), totals.averageRating],
        [t('New'), totals.newCount],
        [t('Rows exported'), all.items.length],
      ],
      tables: [
        {
          title: t('Feedback'),
          headers: [
            t('Time (UTC+7)'),
            t('Rating'),
            t('Category'),
            t('Comment'),
            t('User'),
            t('Email'),
            t('Building'),
            t('Platform'),
            t('Status'),
            t('Admin note'),
          ],
          rows: all.items.map((f) => [
            vnDateTime(f.createdAt),
            f.rating,
            t(CATEGORY_LABELS[f.category] ?? f.category),
            f.content,
            f.isGuest ? t('Guest') : f.userName,
            f.userEmail,
            f.buildingName,
            f.platform,
            t(STATUS_LABELS[f.status] ?? f.status),
            f.adminNote,
          ]),
        },
        {
          title: t('By rating'),
          headers: [t('Rating'), t('Count')],
          rows: totals.byRating.map((r) => [r.rating, r.count]),
        },
        {
          title: t('By category'),
          headers: [t('Category'), t('Count')],
          rows: totals.byCategory.map((c) => [
            t(CATEGORY_LABELS[c.key as keyof typeof CATEGORY_LABELS] ?? c.key),
            c.count,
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

  const columns: Column<Feedback>[] = [
    {
      header: t('Time'),
      cell: (f) => <span className="whitespace-nowrap text-muted">{formatDate(f.createdAt)}</span>,
    },
    {
      header: t('Rating'),
      cell: (f) => (
        <span
          className="whitespace-nowrap text-amber-500"
          aria-label={t('{count} of 5 stars', { count: f.rating })}
        >
          {stars(f.rating)}
        </span>
      ),
    },
    {
      header: t('Comment'),
      cell: (f) => (
        <div className="max-w-md min-w-0">
          <span className="line-clamp-2 break-words">{f.content || '—'}</span>
          <span className="block truncate text-xs text-muted">
            {t(CATEGORY_LABELS[f.category] ?? f.category)}
            {f.buildingName ? ` · ${f.buildingName}` : ''} · {f.platform}
          </span>
        </div>
      ),
    },
    {
      header: t('User'),
      cell: (f) =>
        f.isGuest ? (
          <span className="text-muted">{t('Guest')}</span>
        ) : (
          <span className="block max-w-48 truncate">{f.userName || f.userEmail || '—'}</span>
        ),
    },
    {
      header: t('Status'),
      cell: (f) => (
        <Badge tone={STATUS_TONES[f.status] ?? 'neutral'}>
          {t(STATUS_LABELS[f.status] ?? f.status)}
        </Badge>
      ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (f) => (
        <Button size="sm" onClick={() => setSelected(f)}>
          {t('Update status')}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Feedback')}
        description={t('Ratings and comments sent from the mobile app.')}
        actions={
          <>
            <ExportButtons build={buildReport} />
            <Button
              icon={<RefreshCw />}
              loading={list.isFetching}
              onClick={() => {
                void list.refetch();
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
          <div className="mb-6 grid gap-4 lg:grid-cols-4">
            <div className="grid gap-4">
              <StatCard
                label={t('Average rating')}
                value={`${formatNumber(data.averageRating)} / 5`}
                hint={t('{count} feedback', { count: formatNumber(data.total) })}
                icon={Star}
                tone="amber"
              />
              <StatCard
                label={t('New')}
                value={formatNumber(data.newCount)}
                hint={t('Waiting for review')}
                icon={Inbox}
                tone="rose"
                to="/feedback?status=New"
              />
            </div>
            <Card className="lg:col-span-2">
              <CardHeader title={t('By rating')} className="py-3" />
              <CardBody className="py-3">
                <BarList
                  title={t('By rating')}
                  valueLabel={t('Count')}
                  items={[5, 4, 3, 2, 1].map((r) => ({
                    label: stars(r),
                    value: data.byRating.find((b) => b.rating === r)?.count ?? 0,
                  }))}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <MessageSquareHeart className="size-4 text-brand-500" aria-hidden />
                    {t('By category')}
                  </span>
                }
                className="py-3"
              />
              <CardBody className="py-3">
                {data.byCategory.length ? (
                  <BarList
                    title={t('By category')}
                    valueLabel={t('Count')}
                    items={data.byCategory.map((c) => ({
                      label: t(CATEGORY_LABELS[c.key as keyof typeof CATEGORY_LABELS] ?? c.key),
                      value: c.count,
                    }))}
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
          className="grid gap-3 border-b border-line p-5 md:grid-cols-3 md:items-end xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]"
        >
          <FilterSelect
            label={t('Status')}
            name="status"
            value={status}
            allLabel={t('All statuses')}
            options={FEEDBACK_STATUSES.map((value) => ({ value, label: t(STATUS_LABELS[value]) }))}
          />
          <FilterSelect
            label={t('Category')}
            name="category"
            value={category}
            allLabel={t('All categories')}
            options={FEEDBACK_CATEGORIES.map((value) => ({
              value,
              label: t(CATEGORY_LABELS[value]),
            }))}
          />
          <FilterSelect
            label={t('Rating')}
            name="rating"
            value={rating}
            allLabel={t('All ratings')}
            options={RATINGS.map((value) => ({ value, label: stars(Number(value)) }))}
          />
          <DateRangeFields from={from} to={to} />
          <Button type="submit" variant="primary">
            {t('Apply filters')}
          </Button>
          <FilterError error={filterError} />
        </form>
        <QueryView query={list}>
          {(page) => (
            <>
              <DataTable
                caption={t('Feedback')}
                columns={columns}
                rows={page.items}
                rowKey={(f, i) => f.id ?? `row-${i}`}
                empty={
                  <EmptyState
                    title="No feedback"
                    description="No feedback matches these filters."
                  />
                }
              />
              <Pagination
                page={page.page}
                totalPages={page.totalPages}
                totalItems={page.totalItems}
                disabled={list.isFetching}
                onPageChange={filters.setPage}
              />
            </>
          )}
        </QueryView>
      </Card>

      {selected && <FeedbackStatusDialog feedback={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
