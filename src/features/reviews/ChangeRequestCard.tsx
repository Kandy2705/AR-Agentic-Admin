import { FilePlus2, FilePen } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useCampuses } from '@/features/campuses/api';
import { useI18n } from '@/i18n/context';
import { cn } from '@/lib/cn';
import type { BuildingChangePayload, ChangeRequest } from '@/types/api';
import { REQUEST_STATUS_LABELS, REQUEST_STATUS_TONES } from './api';
import { diffRows } from './diff';

/** One change request with its before/after diff; `actions` holds the buttons. */
export function ChangeRequestCard({
  request,
  actions,
}: {
  request: ChangeRequest;
  actions?: ReactNode;
}) {
  const { t, formatDate } = useI18n();
  const campuses = useCampuses();
  const display = (field: keyof BuildingChangePayload, value: unknown) => {
    if (value === null || value === undefined || value === '') return '';
    if (field === 'campusId') {
      return campuses.data?.find((c) => c.id === value)?.name ?? String(value);
    }
    return String(value);
  };
  const rows = diffRows(request, display);
  const name = request.payload?.name || request.entityName || request.entityId || '—';
  const Icon = request.action === 'Create' ? FilePlus2 : FilePen;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold">
              {t(request.action === 'Create' ? 'New building' : 'Building update')}:{' '}
              {request.entityId && request.action === 'Update' ? (
                <Link
                  to={`/buildings/${encodeURIComponent(request.entityId)}`}
                  className="hover:text-brand-600"
                >
                  {name}
                </Link>
              ) : (
                name
              )}
            </h3>
            <p className="text-xs text-muted">
              {t('Requested by {name} · {date}', {
                name: request.requestedByName || request.requestedById,
                date: formatDate(request.createdAt),
              })}
            </p>
          </div>
        </div>
        <Badge tone={REQUEST_STATUS_TONES[request.status] ?? 'neutral'}>
          {t(REQUEST_STATUS_LABELS[request.status] ?? request.status)}
        </Badge>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <caption className="sr-only">{t('Proposed changes')}</caption>
          <thead>
            <tr className="border-b border-line bg-slate-50/70 text-xs tracking-wide text-muted uppercase">
              <th scope="col" className="px-5 py-2 font-semibold">
                {t('Field')}
              </th>
              <th scope="col" className="px-5 py-2 font-semibold">
                {t('Current')}
              </th>
              <th scope="col" className="px-5 py-2 font-semibold">
                {t('Proposed')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.field} className={cn(row.changed && 'bg-amber-50/60')}>
                <th scope="row" className="px-5 py-2 align-top font-medium whitespace-nowrap">
                  {t(row.label)}
                  {row.changed && (
                    <span className="ml-2 align-middle">
                      <Badge tone="warning">{t('Changed')}</Badge>
                    </span>
                  )}
                </th>
                <td className="max-w-xs px-5 py-2 align-top break-words whitespace-pre-wrap text-muted">
                  {row.before || '—'}
                </td>
                <td
                  className={cn(
                    'max-w-xs px-5 py-2 align-top break-words whitespace-pre-wrap',
                    row.changed && 'font-semibold',
                  )}
                >
                  {row.after || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(request.reviewNote || request.reviewedByName || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3">
          <p className="text-[13px] text-muted">
            {request.reviewedByName &&
              t('Reviewed by {name} · {date}', {
                name: request.reviewedByName,
                date: formatDate(request.reviewedAt),
              })}
            {request.reviewNote && (
              <span className="block text-ink">
                {t('Review note')}: {request.reviewNote}
              </span>
            )}
          </p>
          {actions && <div className="flex gap-2">{actions}</div>}
        </div>
      )}
    </Card>
  );
}
