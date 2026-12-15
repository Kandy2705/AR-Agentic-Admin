import {
  Building2,
  Download,
  List,
  Map as MapIcon,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/form';
import { IconButton } from '@/components/ui/IconButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { RowLink } from '@/components/ui/RowLink';
import { Pagination } from '@/components/ui/Pagination';
import { SearchBox } from '@/components/ui/SearchBox';
import { QueryView } from '@/components/ui/states';
import { useBuildingAccess } from '@/features/auth/areas';
import { useCampuses } from '@/features/campuses/api';
import { BuildingsMap } from '@/features/map';
import { useLocalTable } from '@/hooks/useLocalTable';
import { cn } from '@/lib/cn';
import { useI18n } from '@/i18n/context';
import { datedFilename, downloadCsv } from '@/lib/csv';
import { idOf } from '@/lib/utils';
import type { Building } from '@/types/api';
import { useBuildings, useDeleteBuilding } from './api';
import { BuildingDialog } from './dialogs';

const searchFields = (building: Building) => [building.name, building.content, building.campusName];

/** Campus filter value for buildings that are not assigned to any campus. */
const NO_CAMPUS = 'none';

type Editing = { building?: Building } | null;

export default function BuildingsPage() {
  const { t } = useI18n();
  const buildings = useBuildings();
  const campuses = useCampuses();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'map' ? 'map' : 'list';
  const campusFilter = params.get('campus') ?? '';
  const rows = useMemo(
    () =>
      campusFilter && buildings.data
        ? buildings.data.filter((b) =>
            campusFilter === NO_CAMPUS ? !b.campusId : b.campusId === campusFilter,
          )
        : buildings.data,
    [buildings.data, campusFilter],
  );
  const table = useLocalTable(rows, searchFields);
  const remove = useDeleteBuilding();
  const runConfirmed = useConfirmedAction();
  const [editing, setEditing] = useState<Editing>(null);
  const access = useBuildingAccess();
  const outsideAreas = t('Outside your assigned areas');

  /** Updates one search param and keeps the others (view + campus filter). */
  const setParam = (key: string, value: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });

  const campusName = (b: Building) =>
    b.campusName ||
    (b.campusId
      ? (campuses.data?.find((campus) => campus.id === b.campusId)?.name ?? b.campusId)
      : null);

  const exportCsv = () =>
    downloadCsv(datedFilename('buildings'), table.filtered, [
      { header: 'ID', value: (b) => b.id },
      { header: t('Name'), value: (b) => b.name },
      { header: t('Description'), value: (b) => b.content },
      { header: t('Campus'), value: (b) => campusName(b) },
      { header: t('Latitude'), value: (b) => b.latitude },
      { header: t('Longitude'), value: (b) => b.longitude },
    ]);

  const columns: Column<Building>[] = [
    {
      header: t('Name'),
      cell: (b) => (
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Building2 className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            {b.id ? (
              <Link
                to={`/buildings/${encodeURIComponent(b.id)}`}
                className="font-medium hover:text-brand-600"
              >
                {b.name || b.id}
              </Link>
            ) : (
              <span className="font-medium">{b.name || '—'}</span>
            )}
            <span className="line-clamp-1 max-w-md text-xs text-muted">{b.content || '—'}</span>
          </div>
        </div>
      ),
    },
    {
      header: t('Campus'),
      cell: (b) => {
        const name = campusName(b);
        return name ? (
          <Badge tone="brand">{name}</Badge>
        ) : (
          <span className="text-muted">{t('No campus')}</span>
        );
      },
    },
    {
      header: t('Coordinates'),
      cell: (b) => (
        <code className="text-[13px] text-muted">
          {b.latitude ?? '—'}, {b.longitude ?? '—'}
        </code>
      ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (b) =>
        b.id && (
          <div className="flex items-center justify-end gap-1">
            <IconButton
              label={t('Edit building')}
              icon={<Pencil />}
              disabled={!access.canManage(b)}
              title={access.canManage(b) ? undefined : outsideAreas}
              onClick={() => setEditing({ building: b })}
            />
            {access.canDelete && (
              <IconButton
                label={t('Delete')}
                icon={<Trash2 />}
                tone="danger"
                onClick={() =>
                  void runConfirmed({
                    title: t('Delete building?'),
                    description: `${b.name ?? ''}. ${t('This action cannot be undone.')}`,
                    run: () => remove.mutateAsync(idOf(b)),
                  })
                }
              />
            )}
            <RowLink to={`/buildings/${encodeURIComponent(b.id)}`}>{t('Details')}</RowLink>
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t('Buildings')}
        description={t('Manage campus destinations, floors, rooms and geographical coordinates.')}
        actions={
          <>
            <Button icon={<Download />} disabled={!table.filtered.length} onClick={exportCsv}>
              {t('Export CSV')}
            </Button>
            <Button
              icon={<RefreshCw />}
              loading={buildings.isFetching}
              onClick={() => void buildings.refetch()}
            >
              {t('Refresh')}
            </Button>
            <Button
              variant="primary"
              icon={<Plus />}
              disabled={!access.canCreate}
              title={access.canCreate ? undefined : t('No campus is assigned to you.')}
              onClick={() => setEditing({})}
            >
              {t('Add building')}
            </Button>
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <div className="min-w-60 flex-1">
            <SearchBox value={table.search} onChange={table.setSearch} />
          </div>
          <label className="w-full sm:w-60">
            <span className="sr-only">{t('Campus')}</span>
            <Select
              value={campusFilter}
              onChange={(event) => {
                setParam('campus', event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">{t('All campuses')}</option>
              {campuses.data
                ?.filter((campus) => campus.id)
                .map((campus) => (
                  <option key={campus.id} value={idOf(campus)}>
                    {campus.name || campus.id}
                  </option>
                ))}
              {campusFilter &&
                campusFilter !== NO_CAMPUS &&
                !campuses.data?.some((campus) => campus.id === campusFilter) && (
                  <option value={campusFilter}>{campusFilter}</option>
                )}
              <option value={NO_CAMPUS}>{t('No campus')}</option>
            </Select>
          </label>
          <div
            role="group"
            aria-label={t('View')}
            className="inline-flex rounded-xl border border-line bg-slate-50 p-1"
          >
            {(
              [
                ['list', 'List', List],
                ['map', 'Map', MapIcon],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setParam('view', value === 'map' ? 'map' : '')}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium',
                  view === value
                    ? 'bg-white text-brand-600 shadow-sm'
                    : 'text-muted hover:text-ink',
                )}
              >
                <Icon className="size-4" aria-hidden />
                {t(label)}
              </button>
            ))}
          </div>
        </div>
        <QueryView query={buildings}>
          {() =>
            view === 'map' ? (
              <BuildingsMap buildings={table.filtered} />
            ) : (
              <>
                <DataTable
                  caption={t('Buildings')}
                  columns={columns}
                  rows={table.page.items}
                  rowKey={(b, i) => b.id ?? `row-${i}`}
                />
                <Pagination
                  page={table.page.page}
                  totalPages={table.page.totalPages}
                  totalItems={table.page.totalItems}
                  onPageChange={table.setPage}
                />
              </>
            )
          }
        </QueryView>
      </Card>
      <p className="mt-3 text-xs text-muted">
        {t('Search and pagination on this page apply to the list returned by the existing API.')}
      </p>
      {editing && <BuildingDialog building={editing.building} onClose={() => setEditing(null)} />}
    </>
  );
}
