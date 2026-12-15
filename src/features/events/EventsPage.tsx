import { CalendarDays, Check, Pencil, Plus, RefreshCw, Send, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/form';
import { IconButton } from '@/components/ui/IconButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchBox } from '@/components/ui/SearchBox';
import { EmptyState, QueryView } from '@/components/ui/states';
import { useBuildingAccess } from '@/features/auth/areas';
import { useBuildings } from '@/features/buildings/api';
import { ReviewDialog } from '@/features/reviews/ReviewDialog';
import { useLocalTable } from '@/hooks/useLocalTable';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useI18n } from '@/i18n/context';
import { oneOf } from '@/lib/utils';
import { EVENT_STATUSES, type CampusEvent } from '@/types/api';
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_TONES,
  useDeleteEvent,
  useEvents,
  useReviewEvent,
  useSubmitEvent,
} from './api';
import { EventDialog } from './EventDialog';

const searchFields = (event: CampusEvent) => [
  event.title,
  event.description,
  event.buildingName,
  event.roomCode,
  event.locationNote,
];

type Editing = { event?: CampusEvent } | null;
type Reviewing = { event: CampusEvent; approve: boolean } | null;

/** "Sự kiện": campus events shown in the app once an Admin publishes them. */
export default function EventsPage() {
  const { t, formatDate } = useI18n();
  const filters = useUrlFilters(['status', 'building'] as const);
  const status = oneOf(filters.values.status, EVENT_STATUSES);
  const building = filters.values.building;
  const events = useEvents({ status: status || undefined, buildingId: building || undefined });
  const table = useLocalTable(events.data, searchFields);
  const buildings = useBuildings();
  const access = useBuildingAccess();
  const submit = useSubmitEvent();
  const review = useReviewEvent();
  const remove = useDeleteEvent();
  const runConfirmed = useConfirmedAction();
  const [editing, setEditing] = useState<Editing>(null);
  const [reviewing, setReviewing] = useState<Reviewing>(null);

  const buildingById = useMemo(
    () => new Map((buildings.data ?? []).map((b) => [b.id, b])),
    [buildings.data],
  );
  /** Area rule needs the building's campus; fall back to the id alone while loading. */
  const canManage = (event: CampusEvent) =>
    access.canManage(buildingById.get(event.buildingId) ?? { id: event.buildingId });

  const columns: Column<CampusEvent>[] = [
    {
      header: t('Event'),
      cell: (event) => (
        <div className="flex items-start gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <CalendarDays className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="block font-medium">{event.title}</span>
            {event.description && (
              <span className="line-clamp-1 max-w-md text-xs text-muted">{event.description}</span>
            )}
            {event.reviewNote && (
              <span className="mt-0.5 block text-xs text-rose-600">
                {t('Review note')}: {event.reviewNote}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      header: t('Location'),
      cell: (event) => (
        <div className="min-w-0">
          <span className="block">{event.buildingName || event.buildingId}</span>
          <span className="block text-xs text-muted">
            {[event.roomCode, event.locationNote].filter(Boolean).join(' · ') || '—'}
          </span>
        </div>
      ),
    },
    {
      header: t('Time'),
      cell: (event) => (
        <span className="text-[13px] whitespace-nowrap text-muted">
          {formatDate(event.startTime)}
          <br />→ {formatDate(event.endTime)}
        </span>
      ),
    },
    {
      header: t('Status'),
      cell: (event) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={EVENT_STATUS_TONES[event.status] ?? 'neutral'}>
            {t(EVENT_STATUS_LABELS[event.status] ?? event.status)}
          </Badge>
          {event.isHappeningNow && <Badge tone="brand">{t('Happening now')}</Badge>}
        </div>
      ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (event) => {
        const writable = canManage(event);
        return (
          <div className="flex items-center justify-end gap-1">
            {access.isAdmin && event.status === 'PendingReview' && (
              <>
                <IconButton
                  label={t('Approve')}
                  icon={<Check />}
                  onClick={() => setReviewing({ event, approve: true })}
                />
                <IconButton
                  label={t('Reject')}
                  icon={<X />}
                  tone="danger"
                  onClick={() => setReviewing({ event, approve: false })}
                />
              </>
            )}
            {(event.status === 'Draft' || event.status === 'Rejected') && (
              <IconButton
                label={t('Submit for review')}
                icon={<Send />}
                disabled={!writable || submit.isPending}
                onClick={() =>
                  void runConfirmed({
                    title: t('Submit for review?'),
                    description: `${event.title}. ${t('An administrator will approve or reject it.')}`,
                    confirmLabel: t('Submit for review'),
                    tone: 'primary',
                    successMessage: 'Submitted for review.',
                    run: () => submit.mutateAsync(event.id),
                  })
                }
              />
            )}
            <IconButton
              label={t('Edit event')}
              icon={<Pencil />}
              disabled={!writable}
              onClick={() => setEditing({ event })}
            />
            <IconButton
              label={t('Delete event')}
              icon={<Trash2 />}
              tone="danger"
              disabled={!writable}
              onClick={() =>
                void runConfirmed({
                  title: t('Delete event?'),
                  description: `${event.title}. ${t('This action cannot be undone.')}`,
                  run: () => remove.mutateAsync(event.id),
                })
              }
            />
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Events')}
        description={t('Campus events shown in the app after an administrator publishes them.')}
        actions={
          <>
            <Button
              icon={<RefreshCw />}
              loading={events.isFetching}
              onClick={() => void events.refetch()}
            >
              {t('Refresh')}
            </Button>
            <Button
              variant="primary"
              icon={<Plus />}
              disabled={access.loading}
              onClick={() => setEditing({})}
            >
              {t('Add event')}
            </Button>
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-5">
          <div className="min-w-60 flex-1">
            <SearchBox value={table.search} onChange={table.setSearch} />
          </div>
          <label className="w-full sm:w-52">
            <span className="sr-only">{t('Status')}</span>
            <Select
              value={status}
              onChange={(event) => {
                filters.update({ status: event.target.value });
                table.setPage(1);
              }}
            >
              <option value="">{t('All statuses')}</option>
              {EVENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(EVENT_STATUS_LABELS[value])}
                </option>
              ))}
            </Select>
          </label>
          <label className="w-full sm:w-52">
            <span className="sr-only">{t('Building')}</span>
            <Select
              value={building}
              onChange={(event) => {
                filters.update({ building: event.target.value });
                table.setPage(1);
              }}
            >
              <option value="">{t('All buildings')}</option>
              {(buildings.data ?? []).map(
                (b) =>
                  b.id && (
                    <option key={b.id} value={b.id}>
                      {b.name || b.id}
                    </option>
                  ),
              )}
            </Select>
          </label>
        </div>
        <QueryView query={events}>
          {() => (
            <>
              <DataTable
                caption={t('Events')}
                columns={columns}
                rows={table.page.items}
                rowKey={(event, i) => event.id ?? `row-${i}`}
                empty={
                  <EmptyState
                    title="No events"
                    description="Create an event and submit it for review to show it in the app."
                  />
                }
              />
              <Pagination
                page={table.page.page}
                totalPages={table.page.totalPages}
                totalItems={table.page.totalItems}
                onPageChange={table.setPage}
              />
            </>
          )}
        </QueryView>
      </Card>

      {editing && <EventDialog event={editing.event} onClose={() => setEditing(null)} />}
      {reviewing && (
        <ReviewDialog
          approve={reviewing.approve}
          subject={reviewing.event.title}
          onClose={() => setReviewing(null)}
          onSubmit={(note) =>
            review.mutateAsync({
              id: reviewing.event.id,
              body: { approve: reviewing.approve, note },
            })
          }
        />
      )}
    </>
  );
}
