import { Download, Pencil, Plus, RefreshCw, School, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { IconButton } from '@/components/ui/IconButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SearchBox } from '@/components/ui/SearchBox';
import { QueryView } from '@/components/ui/states';
import { useLocalTable } from '@/hooks/useLocalTable';
import { useI18n } from '@/i18n/context';
import { datedFilename, downloadCsv } from '@/lib/csv';
import { idOf } from '@/lib/utils';
import type { Campus } from '@/types/api';
import { useCampuses, useDeleteCampus } from './api';
import { CampusDialog } from './CampusDialog';

const searchFields = (campus: Campus) => [campus.name, campus.address];

export default function CampusesPage() {
  const { t, formatNumber } = useI18n();
  const campuses = useCampuses();
  const table = useLocalTable(campuses.data, searchFields);
  const remove = useDeleteCampus();
  const runConfirmed = useConfirmedAction();
  const [editing, setEditing] = useState<{ campus?: Campus } | null>(null);

  const confirmDelete = (campus: Campus) =>
    void runConfirmed({
      title: t('Delete campus?'),
      description: `${campus.name ?? ''}. ${
        campus.buildingCount > 0
          ? t(
              '{count} buildings belong to this campus; the server will reject the deletion until they are moved.',
              { count: campus.buildingCount },
            )
          : t('This action cannot be undone.')
      }`,
      run: () => remove.mutateAsync(idOf(campus)),
    });

  const exportCsv = () =>
    downloadCsv(datedFilename('campuses'), table.filtered, [
      { header: 'ID', value: (c) => c.id },
      { header: t('Name'), value: (c) => c.name },
      { header: t('Address'), value: (c) => c.address },
      { header: t('Latitude'), value: (c) => c.originLatitude },
      { header: t('Longitude'), value: (c) => c.originLongitude },
      { header: t('Altitude (m)'), value: (c) => c.originAltitude },
      { header: t('Radius (m)'), value: (c) => c.radiusMeters },
      { header: t('Buildings'), value: (c) => c.buildingCount },
    ]);

  const columns: Column<Campus>[] = [
    {
      header: t('Name'),
      cell: (c) => (
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <School className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <strong className="block font-medium">{c.name || '—'}</strong>
            <span className="line-clamp-1 max-w-md text-xs text-muted">{c.address || '—'}</span>
          </div>
        </div>
      ),
    },
    {
      header: t('ENU origin (lat, lon, alt)'),
      cell: (c) => (
        <code className="text-[13px] whitespace-nowrap text-muted">
          {c.originLatitude ?? '—'}, {c.originLongitude ?? '—'}, {c.originAltitude ?? '—'}
        </code>
      ),
    },
    {
      header: t('Radius (m)'),
      cell: (c) =>
        c.radiusMeters !== null && c.radiusMeters !== undefined
          ? formatNumber(c.radiusMeters)
          : '—',
    },
    {
      header: t('Buildings'),
      cell: (c) =>
        c.id ? (
          <Link
            to={`/buildings?campus=${encodeURIComponent(c.id)}`}
            className="font-medium text-brand-600 tabular-nums hover:underline"
          >
            {formatNumber(c.buildingCount ?? 0)}
          </Link>
        ) : (
          formatNumber(c.buildingCount ?? 0)
        ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (c) =>
        c.id && (
          <div className="flex justify-end gap-1">
            <IconButton
              label={t('Edit campus')}
              icon={<Pencil />}
              onClick={() => setEditing({ campus: c })}
            />
            <IconButton
              label={t('Delete')}
              icon={<Trash2 />}
              tone="danger"
              onClick={() => confirmDelete(c)}
            />
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Campuses')}
        description={t(
          'Manage campuses and the ENU origin point the mobile app uses on each campus.',
        )}
        actions={
          <>
            <Button icon={<Download />} disabled={!table.filtered.length} onClick={exportCsv}>
              {t('Export CSV')}
            </Button>
            <Button
              icon={<RefreshCw />}
              loading={campuses.isFetching}
              onClick={() => void campuses.refetch()}
            >
              {t('Refresh')}
            </Button>
            <Button variant="primary" icon={<Plus />} onClick={() => setEditing({})}>
              {t('Add campus')}
            </Button>
          </>
        }
      />
      <Card>
        <div className="border-b border-line p-5">
          <SearchBox value={table.search} onChange={table.setSearch} />
        </div>
        <QueryView query={campuses}>
          {() => (
            <>
              <DataTable
                caption={t('Campuses')}
                columns={columns}
                rows={table.page.items}
                rowKey={(c, i) => c.id ?? `row-${i}`}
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
      <p className="mt-3 text-xs text-muted">
        {t(
          'Each campus has its own origin point: the app converts GPS to local East/North/Up metres around it. Keep it identical to the origin of the campus outdoor map.',
        )}
      </p>
      {editing && <CampusDialog campus={editing.campus} onClose={() => setEditing(null)} />}
    </>
  );
}
