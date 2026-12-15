import { CalendarDays, Check, FileClock, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryView } from '@/components/ui/states';
import { useEvents, useReviewEvent } from '@/features/events/api';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useI18n } from '@/i18n/context';
import { cn } from '@/lib/cn';
import { oneOf } from '@/lib/utils';
import { CHANGE_REQUEST_STATUSES, type CampusEvent, type ChangeRequest } from '@/types/api';
import { REQUEST_STATUS_LABELS, useChangeRequests, useReviewChangeRequest } from './api';
import { ChangeRequestCard } from './ChangeRequestCard';
import { ReviewDialog } from './ReviewDialog';

type Reviewing =
  | { kind: 'request'; request: ChangeRequest; approve: boolean }
  | { kind: 'event'; event: CampusEvent; approve: boolean }
  | null;

/** "Xét duyệt" (Admin): building change requests and events waiting for review. */
export default function ReviewsPage() {
  const { t } = useI18n();
  const filters = useUrlFilters(['tab', 'status'] as const);
  const tab = filters.values.tab === 'events' ? 'events' : 'changes';
  // Default to the queue; "all" shows every status.
  const rawStatus = filters.values.status || 'Pending';
  const status = rawStatus === 'all' ? '' : oneOf(rawStatus, CHANGE_REQUEST_STATUSES);
  const requests = useChangeRequests(status);
  const pendingEvents = useEvents({ status: 'PendingReview' });
  const reviewRequest = useReviewChangeRequest();
  const reviewEvent = useReviewEvent();
  const [reviewing, setReviewing] = useState<Reviewing>(null);

  const tabs = [
    {
      value: 'changes',
      label: t('Change requests'),
      icon: FileClock,
      count: status === 'Pending' ? requests.data?.length : undefined,
    },
    {
      value: 'events',
      label: t('Events pending review'),
      icon: CalendarDays,
      count: pendingEvents.data?.length,
    },
  ] as const;

  const eventColumns: Column<CampusEvent>[] = [
    {
      header: t('Event'),
      cell: (event) => (
        <div className="min-w-0">
          <span className="block font-medium">{event.title}</span>
          {event.description && (
            <span className="line-clamp-2 max-w-md text-xs text-muted">{event.description}</span>
          )}
        </div>
      ),
    },
    {
      header: t('Location'),
      cell: (event) =>
        [event.buildingName || event.buildingId, event.roomCode, event.locationNote]
          .filter(Boolean)
          .join(' · '),
    },
    {
      header: t('Time'),
      cell: (event) => <EventTime event={event} />,
    },
    { header: t('Created by'), cell: (event) => event.createdByName || '—' },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (event) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="primary"
            icon={<Check />}
            onClick={() => setReviewing({ kind: 'event', event, approve: true })}
          >
            {t('Approve')}
          </Button>
          <Button
            size="sm"
            variant="danger-outline"
            icon={<X />}
            onClick={() => setReviewing({ kind: 'event', event, approve: false })}
          >
            {t('Reject')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Reviews')}
        description={t(
          'Approve or reject content proposed by support staff before it is published.',
        )}
        actions={
          <Button
            icon={<RefreshCw />}
            loading={requests.isFetching || pendingEvents.isFetching}
            onClick={() => {
              void requests.refetch();
              void pendingEvents.refetch();
            }}
          >
            {t('Refresh')}
          </Button>
        }
      />
      <div
        role="tablist"
        aria-label={t('Reviews')}
        className="mb-4 inline-flex rounded-xl border border-line bg-white p-1 shadow-xs"
      >
        {tabs.map(({ value, label, icon: Icon, count }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => filters.update({ tab: value === 'events' ? 'events' : '' })}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium',
              tab === value ? 'bg-brand-500 text-white' : 'text-muted hover:text-ink',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
            {count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs tabular-nums',
                  tab === value ? 'bg-white/20' : 'bg-slate-100',
                )}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'changes' ? (
        <section role="tabpanel" aria-label={t('Change requests')} className="space-y-4">
          <label className="block w-full sm:w-60">
            <span className="sr-only">{t('Status')}</span>
            <Select
              value={status || 'all'}
              onChange={(event) =>
                filters.update({
                  status: event.target.value === 'Pending' ? '' : event.target.value,
                })
              }
            >
              {CHANGE_REQUEST_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(REQUEST_STATUS_LABELS[value])}
                </option>
              ))}
              <option value="all">{t('All statuses')}</option>
            </Select>
          </label>
          <QueryView query={requests}>
            {(rows) =>
              rows.length ? (
                rows.map((request) => (
                  <ChangeRequestCard
                    key={request.id}
                    request={request}
                    actions={
                      request.status === 'Pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="danger-outline"
                            icon={<X />}
                            onClick={() =>
                              setReviewing({ kind: 'request', request, approve: false })
                            }
                          >
                            {t('Reject')}
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Check />}
                            onClick={() =>
                              setReviewing({ kind: 'request', request, approve: true })
                            }
                          >
                            {t('Approve')}
                          </Button>
                        </>
                      )
                    }
                  />
                ))
              ) : (
                <Card>
                  <EmptyState
                    title="Nothing to review"
                    description="There are no change requests with this status."
                  />
                </Card>
              )
            }
          </QueryView>
        </section>
      ) : (
        <section role="tabpanel" aria-label={t('Events pending review')}>
          <Card>
            <QueryView query={pendingEvents}>
              {(rows) => (
                <DataTable
                  caption={t('Events pending review')}
                  columns={eventColumns}
                  rows={rows}
                  rowKey={(event, i) => event.id ?? `row-${i}`}
                  empty={
                    <EmptyState
                      title="Nothing to review"
                      description="No event is waiting for review."
                    />
                  }
                />
              )}
            </QueryView>
          </Card>
        </section>
      )}

      {reviewing?.kind === 'request' && (
        <ReviewDialog
          approve={reviewing.approve}
          subject={reviewing.request.payload?.name || reviewing.request.entityName || ''}
          onClose={() => setReviewing(null)}
          onSubmit={(note) =>
            reviewRequest.mutateAsync({
              id: reviewing.request.id,
              body: { approve: reviewing.approve, note },
            })
          }
        />
      )}
      {reviewing?.kind === 'event' && (
        <ReviewDialog
          approve={reviewing.approve}
          subject={reviewing.event.title}
          onClose={() => setReviewing(null)}
          onSubmit={(note) =>
            reviewEvent.mutateAsync({
              id: reviewing.event.id,
              body: { approve: reviewing.approve, note },
            })
          }
        />
      )}
    </>
  );
}

function EventTime({ event }: { event: CampusEvent }) {
  const { formatDate } = useI18n();
  return (
    <span className="text-[13px] whitespace-nowrap text-muted">
      {formatDate(event.startTime)}
      <br />→ {formatDate(event.endTime)}
    </span>
  );
}
