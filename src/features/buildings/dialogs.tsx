import { FormDialog } from '@/components/ui/FormDialog';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/fields';
import { Notice } from '@/components/ui/Notice';
import { useMemo } from 'react';
import { useBuildingAccess } from '@/features/auth/areas';
import { useCurrentUser } from '@/features/auth/auth-context';
import { useCampuses } from '@/features/campuses/api';
import { LocationPicker, type MapReference } from '@/features/map';
import { useDialogForm } from '@/hooks/useDialogForm';
import { useI18n } from '@/i18n/context';
import { fromEnu, latLngOf, round, toEnu, unityToEnu, type LatLng } from '@/lib/geo';
import { idOf } from '@/lib/utils';
import type { Building, Entrance, Floor, Room } from '@/types/api';
import { useBuildings, useSaveBuilding, useSaveEntrance, useSaveFloor, useSaveRoom } from './api';
import {
  buildingSchema,
  entranceSchema,
  floorSchema,
  roomSchema,
  toBuildingForm,
  toBuildingInput,
  toEntranceForm,
  toEntranceInput,
  toFloorForm,
  toFloorInput,
  toRoomForm,
  toRoomInput,
} from './schema';

interface DialogBase {
  onClose: () => void;
}

/** Form strings → number, or null when empty/invalid. */
const parseNumber = (value: string | undefined) =>
  value?.trim() && Number.isFinite(Number(value)) ? Number(value) : null;

const setOptions = { shouldDirty: true, shouldValidate: true } as const;

export function BuildingDialog({ building, onClose }: DialogBase & { building?: Building }) {
  const { t } = useI18n();
  const me = useCurrentUser();
  const access = useBuildingAccess();
  const save = useSaveBuilding();
  const { form, onSubmit } = useDialogForm({
    schema: buildingSchema,
    defaultValues: building
      ? toBuildingForm(building)
      : {
          ...toBuildingForm(),
          campusId: access.campusIds === 'all' ? '' : (access.campusIds[0] ?? ''),
        },
    onClose,
    submit: (values) =>
      save.mutateAsync({
        id: building ? idOf(building) : undefined,
        body: toBuildingInput(values),
        ownerId: me.id,
      }),
    // Employees' edits are queued for review (HTTP 202) instead of being applied.
    successMessage: (result) =>
      result.kind === 'change-request'
        ? 'Change request sent, waiting for an administrator to approve it.'
        : undefined,
  });
  const buildings = useBuildings();
  const campuses = useCampuses();
  const [latitude, longitude, campusId] = form.watch(['latitude', 'longitude', 'campusId']);
  const point = latLngOf(parseNumber(latitude), parseNumber(longitude));
  const { campusIds } = access;
  const campusOptions = useMemo(() => {
    // An Employee may only place buildings on campuses assigned to them.
    const options = (campuses.data ?? []).flatMap((campus) =>
      campus.id && (campusIds === 'all' || campusIds.includes(campus.id))
        ? [{ value: campus.id, label: campus.name || campus.id }]
        : [],
    );
    // Keep the current campus selectable while the list loads (or if it is missing from it).
    if (building?.campusId && !options.some((option) => option.value === building.campusId)) {
      options.unshift({
        value: building.campusId,
        label: building.campusName || building.campusId,
      });
    }
    return campusIds === 'all' || building
      ? [{ value: '', label: t('— No campus —') }, ...options]
      : options;
  }, [campuses.data, building, campusIds, t]);
  const campus = campuses.data?.find((item) => item.id && item.id === campusId);
  const campusOrigin = campus ? latLngOf(campus.originLatitude, campus.originLongitude) : null;
  const references = useMemo<MapReference[]>(
    () =>
      (buildings.data ?? []).flatMap((other) => {
        const position = latLngOf(other.latitude, other.longitude);
        return position && other.id && other.id !== building?.id
          ? [{ id: other.id, position, label: other.name ?? other.id }]
          : [];
      }),
    [buildings.data, building?.id],
  );
  const pick = ({ lat, lng }: LatLng) => {
    form.setValue('latitude', String(round(lat, 7)), setOptions);
    form.setValue('longitude', String(round(lng, 7)), setOptions);
  };

  return (
    <FormDialog
      open
      size="lg"
      onClose={onClose}
      title={t(building ? 'Edit building' : 'Add building')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
      submitLabel={access.isAdmin ? undefined : t('Send for review')}
    >
      {!access.isAdmin && (
        <Notice>
          {t(
            'Your changes are sent to an administrator as a change request and apply after approval.',
          )}
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField form={form} name="name" label={t('Name')} required maxLength={200} />
        <SelectField
          form={form}
          name="campusId"
          label={t('Campus')}
          options={campusOptions}
          help={t('The app converts this building to local coordinates with the campus origin.')}
        />
      </div>
      <TextAreaField form={form} name="content" label={t('Description')} maxLength={10000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          form={form}
          name="latitude"
          label={t('Latitude')}
          type="number"
          step="any"
          min={-90}
          max={90}
          placeholder="10.7725"
        />
        <TextField
          form={form}
          name="longitude"
          label={t('Longitude')}
          type="number"
          step="any"
          min={-180}
          max={180}
          placeholder="106.6580"
        />
      </div>
      <section aria-label={t('Location on map')} className="space-y-2">
        <h3 className="text-[13px] font-medium">{t('Location on map')}</h3>
        <LocationPicker
          value={point}
          onChange={pick}
          origin={campusOrigin}
          originLabel={
            campus ? t('Campus origin · {name}', { name: campus.name ?? '' }) : undefined
          }
          references={references}
        />
      </section>
      <Notice>
        {t(
          'Coordinates are optional. Floors and rooms can be managed from the building detail page.',
        )}
      </Notice>
    </FormDialog>
  );
}

export function FloorDialog({
  buildingId,
  floor,
  onClose,
}: DialogBase & { buildingId: string; floor?: Floor }) {
  const { t } = useI18n();
  const save = useSaveFloor(buildingId);
  const { form, onSubmit } = useDialogForm({
    schema: floorSchema,
    defaultValues: toFloorForm(floor),
    onClose,
    submit: (values) =>
      save.mutateAsync({ id: floor ? idOf(floor) : undefined, body: toFloorInput(values) }),
  });
  return (
    <FormDialog
      open
      onClose={onClose}
      title={t(floor ? 'Edit floor' : 'Add floor')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <TextField
          form={form}
          name="floorNumber"
          label={t('Floor number')}
          type="number"
          step="1"
          required
        />
        <TextField
          form={form}
          name="name"
          label={t('Name')}
          maxLength={200}
          placeholder={t('Ground floor')}
        />
      </div>
      <TextField
        form={form}
        name="floorPlanUrl"
        label={t('Floor plan URL')}
        type="url"
        maxLength={1000}
      />
      <TextField form={form} name="sourceUrl" label={t('Source URL')} type="url" maxLength={1000} />
      <CheckboxField form={form} name="verified" label={t('Verified')} />
    </FormDialog>
  );
}

export function RoomDialog({
  buildingId,
  floorId,
  room,
  origin,
  originLabel,
  references = [],
  onClose,
}: DialogBase & {
  buildingId: string;
  floorId: string;
  room?: Room;
  /** Building coordinates: the ENU origin of the room's AR local position. */
  origin: LatLng | null;
  originLabel?: string;
  /** Other rooms of the building (for orientation on the map). */
  references?: MapReference[];
}) {
  const { t } = useI18n();
  const save = useSaveRoom(buildingId);
  const { form, onSubmit } = useDialogForm({
    schema: roomSchema,
    defaultValues: toRoomForm(room),
    onClose,
    submit: (values) =>
      save.mutateAsync({ id: room ? idOf(room) : undefined, floorId, body: toRoomInput(values) }),
  });
  const [localX, localZ] = form.watch(['localX', 'localZ']);
  const x = parseNumber(localX);
  const z = parseNumber(localZ);
  const point =
    origin && x !== null && z !== null ? fromEnu(unityToEnu({ x, y: 0, z }), origin) : null;
  /** Report §2.1.4: Unity X = East, Z = North, relative to the building origin. */
  const pick = (target: LatLng) => {
    if (!origin) return;
    const { east, north } = toEnu(target, origin);
    form.setValue('localX', String(round(east, 2)), setOptions);
    form.setValue('localZ', String(round(north, 2)), setOptions);
  };

  return (
    <FormDialog
      open
      size="lg"
      onClose={onClose}
      title={t(room ? 'Edit room' : 'Add room')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          form={form}
          name="roomCode"
          label={t('Room code')}
          required
          maxLength={100}
          placeholder="202 / PM1"
        />
        <TextField form={form} name="name" label={t('Name')} maxLength={200} />
        <TextField
          form={form}
          name="roomType"
          label={t('Room type')}
          maxLength={200}
          placeholder={t('Classroom')}
        />
      </div>
      <TextAreaField
        form={form}
        name="description"
        label={t('Description')}
        maxLength={5000}
        rows={3}
      />
      <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-1 text-[13px] font-medium">{t('AR local position')}</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField form={form} name="localX" label={t('X · East (m)')} type="number" step="any" />
          <TextField
            form={form}
            name="localY"
            label={t('Y · Height (m)')}
            type="number"
            step="any"
          />
          <TextField
            form={form}
            name="localZ"
            label={t('Z · North (m)')}
            type="number"
            step="any"
          />
        </div>
        <div className="mt-4">
          {origin ? (
            <LocationPicker
              value={point}
              onChange={pick}
              origin={origin}
              originLabel={originLabel}
              references={references}
            />
          ) : (
            <Notice>{t('Set the building coordinates first to pick this room on the map.')}</Notice>
          )}
        </div>
        <p className="mt-3 text-xs text-muted">
          {t(
            'Picking on the map fills X (east) and Z (north) in metres from the building point, using the ENU → Unity mapping of the report (§2.1.4). Y is the height and stays manual.',
          )}
        </p>
      </fieldset>
      <TextField form={form} name="sourceUrl" label={t('Source URL')} type="url" maxLength={1000} />
      <CheckboxField form={form} name="verified" label={t('Verified')} />
    </FormDialog>
  );
}

export function EntranceDialog({
  buildingId,
  entrance,
  buildingPoint,
  buildingLabel,
  references = [],
  defaults,
  onClose,
}: DialogBase & {
  buildingId: string;
  entrance?: Entrance;
  /** The building's own point, shown on the map (and used for the East/North readout). */
  buildingPoint: LatLng | null;
  buildingLabel?: string;
  /** The building's other entrances. */
  references?: MapReference[];
  /** Initial primary flag / order for a new entrance. */
  defaults?: { isPrimary?: boolean; sortOrder?: number };
}) {
  const { t } = useI18n();
  const save = useSaveEntrance(buildingId);
  const { form, onSubmit } = useDialogForm({
    schema: entranceSchema,
    defaultValues: toEntranceForm(entrance, defaults),
    onClose,
    submit: (values) =>
      save.mutateAsync({
        id: entrance ? idOf(entrance) : undefined,
        body: toEntranceInput(values),
      }),
  });
  const [latitude, longitude] = form.watch(['latitude', 'longitude']);
  const point = latLngOf(parseNumber(latitude), parseNumber(longitude));
  const pick = ({ lat, lng }: LatLng) => {
    form.setValue('latitude', String(round(lat, 7)), setOptions);
    form.setValue('longitude', String(round(lng, 7)), setOptions);
  };

  return (
    <FormDialog
      open
      size="lg"
      onClose={onClose}
      title={t(entrance ? 'Edit gate' : 'Add gate')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <TextField
          form={form}
          name="name"
          label={t('Name')}
          required
          maxLength={200}
          placeholder={t('Main gate')}
        />
        <TextField form={form} name="sortOrder" label={t('Order')} type="number" step="1" min={0} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          form={form}
          name="latitude"
          label={t('Latitude')}
          required
          type="number"
          step="any"
          min={-90}
          max={90}
        />
        <TextField
          form={form}
          name="longitude"
          label={t('Longitude')}
          required
          type="number"
          step="any"
          min={-180}
          max={180}
        />
      </div>
      <section aria-label={t('Location on map')} className="space-y-2">
        <h3 className="text-[13px] font-medium">{t('Location on map')}</h3>
        <LocationPicker
          value={point}
          onChange={pick}
          origin={buildingPoint}
          originLabel={buildingLabel}
          references={references}
        />
      </section>
      <CheckboxField form={form} name="isPrimary" label={t('Primary gate')} />
      <Notice>
        {t(
          'Place the point where people actually enter (outside the door, on the walkway). The app guides users to the nearest gate; the primary gate is the default destination.',
        )}
      </Notice>
    </FormDialog>
  );
}
