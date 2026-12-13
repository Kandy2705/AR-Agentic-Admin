import { useMemo } from 'react';
import { FormDialog } from '@/components/ui/FormDialog';
import { TextField } from '@/components/ui/fields';
import { Notice } from '@/components/ui/Notice';
import { LocationPicker, type MapReference } from '@/features/map';
import { useDialogForm } from '@/hooks/useDialogForm';
import { useI18n } from '@/i18n/context';
import { latLngOf, round, type LatLng } from '@/lib/geo';
import { idOf } from '@/lib/utils';
import type { Campus } from '@/types/api';
import { useCampuses, useSaveCampus } from './api';
import { campusSchema, RADIUS_MAX, RADIUS_MIN, toCampusForm, toCampusInput } from './schema';

const parseNumber = (value: string | undefined) =>
  value?.trim() && Number.isFinite(Number(value)) ? Number(value) : null;

const setOptions = { shouldDirty: true, shouldValidate: true } as const;

export function CampusDialog({ campus, onClose }: { campus?: Campus; onClose: () => void }) {
  const { t } = useI18n();
  const save = useSaveCampus();
  const campuses = useCampuses();
  const { form, onSubmit } = useDialogForm({
    schema: campusSchema,
    defaultValues: toCampusForm(campus),
    onClose,
    submit: (values) =>
      save.mutateAsync({ id: campus ? idOf(campus) : undefined, body: toCampusInput(values) }),
  });
  const [latitude, longitude] = form.watch(['originLatitude', 'originLongitude']);
  const point = latLngOf(parseNumber(latitude), parseNumber(longitude));
  /** Origins of the other campuses, for orientation. */
  const references = useMemo<MapReference[]>(
    () =>
      (campuses.data ?? []).flatMap((other) => {
        const position = latLngOf(other.originLatitude, other.originLongitude);
        return position && other.id && other.id !== campus?.id
          ? [{ id: other.id, position, label: other.name ?? other.id }]
          : [];
      }),
    [campuses.data, campus?.id],
  );
  const pick = ({ lat, lng }: LatLng) => {
    form.setValue('originLatitude', String(round(lat, 7)), setOptions);
    form.setValue('originLongitude', String(round(lng, 7)), setOptions);
  };

  return (
    <FormDialog
      open
      size="lg"
      onClose={onClose}
      title={t(campus ? 'Edit campus' : 'Add campus')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          form={form}
          name="name"
          label={t('Name')}
          required
          maxLength={200}
          placeholder={t('Campus 1 · Ly Thuong Kiet')}
        />
        <TextField form={form} name="address" label={t('Address')} maxLength={500} />
      </div>
      <Notice>
        {t(
          'The origin point is the reference the mobile app uses to convert GPS positions into its local coordinates (ENU) on this campus. It must match the origin used when the campus outdoor map was built — changing it moves every AR position on this campus.',
        )}
      </Notice>
      <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-1 text-[13px] font-medium">{t('ENU origin point')}</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            form={form}
            name="originLatitude"
            label={t('Latitude')}
            required
            type="number"
            step="any"
            min={-90}
            max={90}
            placeholder="10.7731"
          />
          <TextField
            form={form}
            name="originLongitude"
            label={t('Longitude')}
            required
            type="number"
            step="any"
            min={-180}
            max={180}
            placeholder="106.6598"
          />
          <TextField
            form={form}
            name="originAltitude"
            label={t('Altitude (m)')}
            type="number"
            step="any"
            min={-500}
            max={9000}
            placeholder="0"
          />
        </div>
        <div className="mt-4">
          <LocationPicker value={point} onChange={pick} references={references} />
        </div>
      </fieldset>
      <TextField
        form={form}
        name="radiusMeters"
        label={t('Radius (m)')}
        type="number"
        step="any"
        min={RADIUS_MIN}
        max={RADIUS_MAX}
        placeholder="500"
        help={t('Approximate campus extent around the origin point.')}
      />
    </FormDialog>
  );
}
