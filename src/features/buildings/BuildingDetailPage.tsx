import {
  ArrowLeft,
  DoorOpen,
  ExternalLink,
  Layers,
  Map as MapIcon,
  MapPinned,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { useNotify } from '@/components/feedback/useNotify';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-styles';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { DetailList } from '@/components/ui/DetailList';
import { IconButton } from '@/components/ui/IconButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryView } from '@/components/ui/states';
import { Notice } from '@/components/ui/Notice';
import { useBuildingAccess } from '@/features/auth/areas';
import { BuildingLocationMap, type MapReference } from '@/features/map';
import { useI18n } from '@/i18n/context';
import { distanceMeters, fromEnu, latLngOf, unityToEnu, type LatLng } from '@/lib/geo';
import { idOf, safeHttpUrl } from '@/lib/utils';
import type { Building, Entrance, Floor, Room } from '@/types/api';
import {
  useBuilding,
  useBuildingStructure,
  useDeleteBuilding,
  useDeleteEntrance,
  useDeleteFloor,
  useDeleteRoom,
  useEntrances,
  useSaveEntrance,
  type FloorWithRooms,
} from './api';
import { BuildingDialog, EntranceDialog, FloorDialog, RoomDialog } from './dialogs';
import { entranceBody } from './schema';

/** Estimated map positions of rooms from their AR local X (east) / Z (north) — report §2.1.4. */
function roomReferences(
  entries: FloorWithRooms[] | undefined,
  origin: LatLng | null,
): MapReference[] {
  if (!origin || !entries) return [];
  return entries.flatMap(({ floor, rooms }) =>
    rooms.flatMap((room) =>
      room.id && room.localX !== null && room.localZ !== null
        ? [
            {
              id: room.id,
              label: `${room.roomCode ?? '—'} · ${floor.name ?? `#${floor.floorNumber}`}`,
              position: fromEnu(unityToEnu({ x: room.localX, y: 0, z: room.localZ }), origin),
            },
          ]
        : [],
    ),
  );
}

/** Map markers for a building's gates. */
function entranceReferences(entrances: Entrance[] | undefined): MapReference[] {
  return (entrances ?? []).flatMap((entrance) => {
    const position = latLngOf(entrance.latitude, entrance.longitude);
    return entrance.id && position
      ? [{ id: entrance.id, position, label: entrance.name ?? entrance.id }]
      : [];
  });
}

type Editing =
  | { kind: 'building'; building: Building }
  | { kind: 'entrance'; entrance?: Entrance }
  | { kind: 'floor'; floor?: Floor }
  | { kind: 'room'; floorId: string; room?: Room }
  | null;

export default function BuildingDetailPage() {
  const { id = '' } = useParams();
  const { t } = useI18n();
  const building = useBuilding(id);
  const structure = useBuildingStructure(id);
  const entrances = useEntrances(id);
  const [editing, setEditing] = useState<Editing>(null);
  const close = () => setEditing(null);
  const latitude = building.data?.latitude;
  const longitude = building.data?.longitude;
  const origin = useMemo(() => latLngOf(latitude, longitude), [latitude, longitude]);
  const rooms = useMemo(() => roomReferences(structure.data, origin), [structure.data, origin]);
  const gates = useMemo(() => entranceReferences(entrances.data), [entrances.data]);
  // Employees may only change buildings in their assigned areas (the server enforces it too).
  const access = useBuildingAccess();
  const readOnly = !access.canManage(building.data);

  return (
    <>
      <PageHeader
        title={t('Building details')}
        description={t('Campus destination, floor and room information.')}
        actions={
          <Link to="/buildings" className={buttonClasses()}>
            <ArrowLeft /> {t('Back')}
          </Link>
        }
      />

      {building.data && readOnly && !access.loading && (
        <Notice className="mb-4">
          {t('You can view this building, but it is outside your assigned areas.')}
        </Notice>
      )}

      <QueryView query={building}>
        {(data) => (
          <BuildingInfo
            id={id}
            building={data}
            readOnly={readOnly}
            canDelete={access.canDelete}
            onEdit={() => setEditing({ kind: 'building', building: data })}
          />
        )}
      </QueryView>

      {building.data && (
        <Card className="mt-6">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <MapIcon className="size-5 text-brand-500" aria-hidden />
                {t('Location on map')}
              </span>
            }
            description={t('Building point and estimated room positions (from AR local X/Z).')}
            actions={
              <Button
                icon={<MapPinned />}
                disabled={readOnly}
                onClick={() =>
                  building.data && setEditing({ kind: 'building', building: building.data })
                }
              >
                {t(origin ? 'Move on map' : 'Pick on map')}
              </Button>
            }
          />
          <CardBody>
            {origin ? (
              <BuildingLocationMap
                position={origin}
                label={building.data.name ?? ''}
                rooms={rooms}
                entrances={gates}
              />
            ) : (
              <EmptyState
                title="No coordinates yet"
                description="Pick the building on the campus map to set its latitude and longitude."
              />
            )}
          </CardBody>
        </Card>
      )}

      <EntrancesSection
        buildingId={id}
        query={entrances}
        origin={origin}
        readOnly={readOnly}
        onEdit={(entrance) => setEditing({ kind: 'entrance', entrance })}
      />

      <Card className="mt-6">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Layers className="size-5 text-brand-500" aria-hidden />
              {t('Floors & rooms')}
            </span>
          }
          description={t('Indoor navigation structure and AR local coordinates.')}
          actions={
            <Button
              variant="primary"
              icon={<Plus />}
              disabled={readOnly}
              onClick={() => setEditing({ kind: 'floor' })}
            >
              {t('Add floor')}
            </Button>
          }
        />
        <QueryView query={structure}>
          {(entries) =>
            entries.length ? (
              <div className="divide-y divide-line">
                {entries.map((entry) => (
                  <FloorSection
                    key={entry.floor.id ?? entry.floor.floorNumber}
                    buildingId={id}
                    entry={entry}
                    readOnly={readOnly}
                    onEditFloor={(floor) => setEditing({ kind: 'floor', floor })}
                    onEditRoom={(floorId, room) => setEditing({ kind: 'room', floorId, room })}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No floors yet"
                description="No floors have been added for this building yet."
              />
            )
          }
        </QueryView>
      </Card>

      {editing?.kind === 'building' && (
        <BuildingDialog building={editing.building} onClose={close} />
      )}
      {editing?.kind === 'entrance' && (
        <EntranceDialog
          buildingId={id}
          entrance={editing.entrance}
          buildingPoint={origin}
          buildingLabel={building.data?.name ?? undefined}
          references={gates.filter((gate) => gate.id !== editing.entrance?.id)}
          defaults={{
            isPrimary: !entrances.data?.length,
            sortOrder: entrances.data?.length ?? 0,
          }}
          onClose={close}
        />
      )}
      {editing?.kind === 'floor' && (
        <FloorDialog buildingId={id} floor={editing.floor} onClose={close} />
      )}
      {editing?.kind === 'room' && (
        <RoomDialog
          buildingId={id}
          floorId={editing.floorId}
          room={editing.room}
          origin={origin}
          originLabel={building.data?.name ?? undefined}
          references={rooms.filter((reference) => reference.id !== editing.room?.id)}
          onClose={close}
        />
      )}
    </>
  );
}

function BuildingInfo({
  id,
  building,
  readOnly,
  canDelete,
  onEdit,
}: {
  id: string;
  building: Building;
  readOnly: boolean;
  canDelete: boolean;
  onEdit: () => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const remove = useDeleteBuilding();
  const runConfirmed = useConfirmedAction();
  const { latitude: lat, longitude: lng } = building;
  const hasCoordinates =
    lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <Card>
      <CardHeader title={building.name || t('Building details')} />
      <CardBody className="space-y-6">
        <DetailList
          items={[
            ['ID', <code className="text-[13px]">{id}</code>],
            [t('Name'), building.name || '—'],
            [t('Campus'), building.campusName || building.campusId || t('No campus')],
            [t('Latitude'), lat ?? '—'],
            [t('Longitude'), lng ?? '—'],
          ]}
        />
        <div>
          <h3 className="text-xs font-medium tracking-wide text-muted uppercase">
            {t('Description')}
          </h3>
          <p className="mt-1 whitespace-pre-wrap">{building.content || '—'}</p>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-5">
          <Button variant="primary" icon={<Pencil />} disabled={readOnly} onClick={onEdit}>
            {t('Edit building')}
          </Button>
          {canDelete && (
            <Button
              variant="danger-outline"
              icon={<Trash2 />}
              onClick={() =>
                void runConfirmed({
                  title: t('Delete building?'),
                  description: `${building.name ?? ''}. ${t('This action cannot be undone.')}`,
                  run: () => remove.mutateAsync(id),
                  onDone: () => navigate('/buildings'),
                })
              }
            >
              {t('Delete')}
            </Button>
          )}
          {hasCoordinates ? (
            <a
              className={buttonClasses()}
              href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPinned /> {t('Open map')}
            </a>
          ) : (
            <span className="self-center text-[13px] text-muted">
              {t('Coordinates are not available.')}
            </span>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

function EntrancesSection({
  buildingId,
  query,
  origin,
  readOnly,
  onEdit,
}: {
  buildingId: string;
  query: ReturnType<typeof useEntrances>;
  /** Building point, for the distance column. */
  origin: LatLng | null;
  /** Outside the Employee's areas: no writes. */
  readOnly: boolean;
  onEdit: (entrance?: Entrance) => void;
}) {
  const { t, formatNumber } = useI18n();
  const runConfirmed = useConfirmedAction();
  const notify = useNotify();
  const remove = useDeleteEntrance(buildingId);
  const save = useSaveEntrance(buildingId);

  const columns: Column<Entrance>[] = [
    {
      header: t('Name'),
      cell: (entrance) => (
        <div className="flex flex-wrap items-center gap-2">
          <strong className="font-medium">{entrance.name || '—'}</strong>
          {entrance.isPrimary && <Badge tone="success">{t('Primary gate')}</Badge>}
        </div>
      ),
    },
    {
      header: t('Coordinates'),
      cell: (entrance) => (
        <code className="text-[13px] text-muted">
          {entrance.latitude ?? '—'}, {entrance.longitude ?? '—'}
        </code>
      ),
    },
    {
      header: t('From building point'),
      cell: (entrance) => {
        const position = latLngOf(entrance.latitude, entrance.longitude);
        return origin && position
          ? `${formatNumber(Math.round(distanceMeters(origin, position)))} m`
          : '—';
      },
    },
    { header: t('Order'), cell: (entrance) => entrance.sortOrder ?? '—' },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (entrance) =>
        entrance.id &&
        !readOnly && (
          <div className="flex justify-end gap-1">
            {!entrance.isPrimary && (
              <IconButton
                label={t('Set as primary gate')}
                icon={<Star />}
                disabled={save.isPending}
                onClick={() =>
                  save.mutate(
                    { id: idOf(entrance), body: entranceBody(entrance, { isPrimary: true }) },
                    { onError: (error) => notify.error(error), onSuccess: () => notify.saved() },
                  )
                }
              />
            )}
            <IconButton label={t('Edit gate')} icon={<Pencil />} onClick={() => onEdit(entrance)} />
            <IconButton
              label={t('Delete gate')}
              icon={<Trash2 />}
              tone="danger"
              onClick={() =>
                void runConfirmed({
                  title: t('Delete gate?'),
                  description: `${entrance.name ?? ''}. ${t('This action cannot be undone.')}`,
                  run: () => remove.mutateAsync(idOf(entrance)),
                })
              }
            />
          </div>
        ),
    },
  ];

  return (
    <Card className="mt-6">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <DoorOpen className="size-5 text-brand-500" aria-hidden />
            {t('Gates / destinations')}
          </span>
        }
        description={t(
          'A building can have several gates. The app guides users to the nearest gate; the primary gate is the default destination.',
        )}
        actions={
          <Button variant="primary" icon={<Plus />} disabled={readOnly} onClick={() => onEdit()}>
            {t('Add gate')}
          </Button>
        }
      />
      <QueryView query={query}>
        {(entrances) =>
          entrances.length ? (
            <DataTable
              caption={t('Gates / destinations')}
              columns={columns}
              rows={entrances}
              rowKey={(entrance, i) => entrance.id ?? `entrance-${i}`}
            />
          ) : (
            <EmptyState
              title="No gates yet"
              description="Without gates, the app guides users to the building point."
            />
          )
        }
      </QueryView>
    </Card>
  );
}

function SourceLink({ url, label }: { url: string | null; label: string }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:underline"
    >
      {label}
      <ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

function VerifiedBadge({ verified }: { verified: boolean }) {
  const { t } = useI18n();
  return (
    <Badge tone={verified ? 'success' : 'neutral'}>{t(verified ? 'Verified' : 'Unverified')}</Badge>
  );
}

function FloorSection({
  buildingId,
  entry: { floor, rooms },
  readOnly,
  onEditFloor,
  onEditRoom,
}: {
  buildingId: string;
  entry: FloorWithRooms;
  readOnly: boolean;
  onEditFloor: (floor: Floor) => void;
  onEditRoom: (floorId: string, room?: Room) => void;
}) {
  const { t } = useI18n();
  const runConfirmed = useConfirmedAction();
  const deleteFloor = useDeleteFloor(buildingId);
  const deleteRoom = useDeleteRoom(buildingId);
  const floorId = idOf(floor);
  const floorName = floor.name || t('Floor {number}', { number: floor.floorNumber });

  const columns: Column<Room>[] = [
    {
      header: t('Room'),
      cell: (room) => (
        <div>
          <strong className="font-semibold">{room.roomCode || '—'}</strong>
          <span className="block text-xs text-muted">{room.name || '—'}</span>
        </div>
      ),
    },
    { header: t('Type'), cell: (room) => room.roomType || '—' },
    {
      header: t('AR local position'),
      cell: (room) => (
        <code className="text-[13px] text-muted">
          {room.localX === null && room.localY === null && room.localZ === null
            ? '—'
            : `${room.localX ?? '—'}, ${room.localY ?? '—'}, ${room.localZ ?? '—'}`}
        </code>
      ),
    },
    {
      header: t('Verification'),
      cell: (room) => (
        <div className="flex items-center gap-2">
          <VerifiedBadge verified={room.verified} />
          <SourceLink url={room.sourceUrl} label={t('Source')} />
        </div>
      ),
    },
    {
      header: t('Actions'),
      className: 'w-px text-right',
      cell: (room) =>
        room.id &&
        !readOnly && (
          <div className="flex justify-end gap-1">
            <IconButton
              label={t('Edit room')}
              icon={<Pencil />}
              onClick={() => onEditRoom(floorId, room)}
            />
            <IconButton
              label={t('Delete room')}
              icon={<Trash2 />}
              tone="danger"
              onClick={() =>
                void runConfirmed({
                  title: t('Delete room?'),
                  description: `${room.roomCode ?? ''}. ${t('This action cannot be undone.')}`,
                  run: () => deleteRoom.mutateAsync(idOf(room)),
                })
              }
            />
          </div>
        ),
    },
  ];

  return (
    <section aria-label={floorName}>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-100 text-sm font-semibold text-brand-700 tabular-nums">
            {floor.floorNumber}
          </span>
          <div>
            <h3 className="font-semibold">{floorName}</h3>
            <p className="text-xs text-muted">{t('{count} rooms', { count: rooms.length })}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <VerifiedBadge verified={floor.verified} />
          <SourceLink url={floor.floorPlanUrl} label={t('Floor plan')} />
          <SourceLink url={floor.sourceUrl} label={t('Source')} />
          {!readOnly && (
            <>
              <Button size="sm" icon={<Plus />} onClick={() => onEditRoom(floorId)}>
                {t('Add room')}
              </Button>
              <IconButton
                label={t('Edit floor')}
                icon={<Pencil />}
                onClick={() => onEditFloor(floor)}
              />
              <IconButton
                label={t('Delete floor')}
                icon={<Trash2 />}
                tone="danger"
                onClick={() =>
                  void runConfirmed({
                    title: t('Delete floor?'),
                    description: `${floorName}. ${t('This also deletes rooms on this floor.')}`,
                    run: () => deleteFloor.mutateAsync(floorId),
                  })
                }
              />
            </>
          )}
        </div>
      </div>
      <DataTable
        caption={t('Rooms')}
        columns={columns}
        rows={rooms}
        rowKey={(room, i) => room.id ?? `room-${i}`}
        empty={
          <p className="px-5 py-4 text-[13px] text-muted">{t('No rooms on this floor yet.')}</p>
        }
      />
    </section>
  );
}
