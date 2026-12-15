import { z } from 'zod';
import { SelectField } from '@/components/ui/fields';
import { FormDialog } from '@/components/ui/FormDialog';
import { useBuildings } from '@/features/buildings/api';
import { useCampuses } from '@/features/campuses/api';
import { useDialogForm } from '@/hooks/useDialogForm';
import { useI18n } from '@/i18n/context';
import { useActiveEmployees, useCreateAssignment } from './api';

const schema = z
  .object({
    userId: z.string().min(1, 'Choose an employee.'),
    target: z.enum(['campus', 'building']),
    campusId: z.string(),
    buildingId: z.string(),
  })
  .refine((v) => (v.target === 'campus' ? !!v.campusId : true), {
    path: ['campusId'],
    message: 'Choose a campus.',
  })
  .refine((v) => (v.target === 'building' ? !!v.buildingId : true), {
    path: ['buildingId'],
    message: 'Choose a building.',
  });

/** Assign a campus (all its buildings) or a single building to a support employee. */
export function AssignmentDialog({
  userId,
  userLabel,
  onClose,
}: {
  /** Preselected (and fixed) employee, e.g. from the user detail page. */
  userId?: string;
  userLabel?: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const employees = useActiveEmployees();
  const campuses = useCampuses();
  const buildings = useBuildings();
  const create = useCreateAssignment();
  const { form, onSubmit } = useDialogForm({
    schema,
    defaultValues: { userId: userId ?? '', target: 'campus', campusId: '', buildingId: '' },
    onClose,
    submit: (values) =>
      create.mutateAsync(
        values.target === 'campus'
          ? { userId: values.userId, campusId: values.campusId }
          : { userId: values.userId, buildingId: values.buildingId },
      ),
  });
  const target = form.watch('target');

  const employeeOptions = userId
    ? [{ value: userId, label: userLabel || userId }]
    : [
        { value: '', label: t('— Choose an employee —') },
        ...(employees.data ?? []).flatMap((u) =>
          u.id ? [{ value: u.id, label: `${u.name || '—'} · ${u.email || u.id}` }] : [],
        ),
      ];

  return (
    <FormDialog
      open
      onClose={onClose}
      title={t('Assign area')}
      description={t(
        'The employee may then edit buildings, floors, rooms, gates and events there.',
      )}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <SelectField
        form={form}
        name="userId"
        label={t('Employee')}
        required
        options={employeeOptions}
        help={
          !userId && employees.data && !employees.data.length
            ? t('There is no active Employee account yet.')
            : undefined
        }
      />
      <SelectField
        form={form}
        name="target"
        label={t('Area type')}
        options={[
          { value: 'campus', label: t('Whole campus') },
          { value: 'building', label: t('Single building') },
        ]}
      />
      {target === 'campus' ? (
        <SelectField
          form={form}
          name="campusId"
          label={t('Campus')}
          required
          options={[
            { value: '', label: t('— Choose a campus —') },
            ...(campuses.data ?? []).flatMap((c) =>
              c.id ? [{ value: c.id, label: c.name || c.id }] : [],
            ),
          ]}
        />
      ) : (
        <SelectField
          form={form}
          name="buildingId"
          label={t('Building')}
          required
          options={[
            { value: '', label: t('— Choose a building —') },
            ...(buildings.data ?? []).flatMap((b) =>
              b.id
                ? [
                    {
                      value: b.id,
                      label: `${b.name || b.id}${b.campusName ? ` · ${b.campusName}` : ''}`,
                    },
                  ]
                : [],
            ),
          ]}
        />
      )}
    </FormDialog>
  );
}
