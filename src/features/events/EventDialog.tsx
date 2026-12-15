import { useEffect, useMemo, useRef } from 'react';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/fields';
import { FormDialog } from '@/components/ui/FormDialog';
import { Notice } from '@/components/ui/Notice';
import { useBuildingAccess } from '@/features/auth/areas';
import { useBuildings, useBuildingStructure } from '@/features/buildings/api';
import { useDialogForm } from '@/hooks/useDialogForm';
import { useI18n } from '@/i18n/context';
import type { CampusEvent } from '@/types/api';
import { useSaveEvent } from './api';
import { eventSchema, toEventForm, toEventInput } from './schema';

/** Create / edit an event. Times are entered in local time and sent as ISO UTC. */
export function EventDialog({ event, onClose }: { event?: CampusEvent; onClose: () => void }) {
  const { t } = useI18n();
  const access = useBuildingAccess();
  const buildings = useBuildings();
  const save = useSaveEvent();
  const manageable = useMemo(
    () => (buildings.data ?? []).filter((b) => b.id && access.canManage(b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- canManage changes with the areas only
    [buildings.data, access.isAdmin, access.loading],
  );
  const { form, onSubmit } = useDialogForm({
    schema: eventSchema,
    defaultValues: toEventForm(event),
    onClose,
    submit: (values) =>
      save.mutateAsync({ id: event?.id, body: toEventInput(values, access.isAdmin && !event) }),
  });
  const buildingId = form.watch('buildingId');
  const structure = useBuildingStructure(buildingId);

  // A room belongs to one building: clear it when the building changes.
  const lastBuilding = useRef(buildingId);
  useEffect(() => {
    if (buildingId !== lastBuilding.current) {
      lastBuilding.current = buildingId;
      form.setValue('roomId', '');
    }
  }, [buildingId, form]);

  const buildingOptions = useMemo(() => {
    const options = manageable.map((b) => ({ value: b.id!, label: b.name || b.id! }));
    if (event && !options.some((o) => o.value === event.buildingId)) {
      options.unshift({ value: event.buildingId, label: event.buildingName || event.buildingId });
    }
    return [{ value: '', label: t('— Choose a building —') }, ...options];
  }, [manageable, event, t]);

  const roomOptions = useMemo(() => {
    const options = (structure.data ?? []).flatMap(({ floor, rooms }) =>
      rooms.flatMap((room) =>
        room.id
          ? [
              {
                value: room.id,
                label: `${floor.name || t('Floor {number}', { number: floor.floorNumber })} · ${
                  room.roomCode ?? '—'
                }${room.name ? ` – ${room.name}` : ''}`,
              },
            ]
          : [],
      ),
    );
    if (
      event?.roomId &&
      buildingId === event.buildingId &&
      !options.some((o) => o.value === event.roomId)
    ) {
      options.unshift({ value: event.roomId, label: event.roomCode || event.roomId });
    }
    return [{ value: '', label: t('— No specific room —') }, ...options];
  }, [structure.data, event, buildingId, t]);

  return (
    <FormDialog
      open
      size="lg"
      onClose={onClose}
      title={t(event ? 'Edit event' : 'Add event')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      {!access.isAdmin && event?.status === 'Published' && (
        <Notice>
          {t('Editing a published event moves it back to draft until it is reviewed again.')}
        </Notice>
      )}
      <TextField form={form} name="title" label={t('Title')} required maxLength={200} />
      <TextAreaField
        form={form}
        name="description"
        label={t('Description')}
        rows={3}
        maxLength={4000}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          form={form}
          name="buildingId"
          label={t('Building')}
          required
          options={buildingOptions}
        />
        <SelectField
          form={form}
          name="roomId"
          label={t('Room')}
          options={roomOptions}
          help={buildingId && structure.isError ? t('Rooms could not be loaded.') : undefined}
        />
      </div>
      <TextField
        form={form}
        name="locationNote"
        label={t('Location note')}
        maxLength={200}
        placeholder={t('e.g. Ground-floor lobby')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          form={form}
          name="startTime"
          label={t('Starts')}
          type="datetime-local"
          required
        />
        <TextField form={form} name="endTime" label={t('Ends')} type="datetime-local" required />
      </div>
      <p className="-mt-2 text-xs text-muted">
        {t('Times use this computer’s time zone and are stored in UTC.')}
      </p>
      {access.isAdmin && !event && (
        <CheckboxField form={form} name="publish" label={t('Publish now (skip review)')} />
      )}
    </FormDialog>
  );
}
