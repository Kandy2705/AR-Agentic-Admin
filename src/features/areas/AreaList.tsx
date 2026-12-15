import { Building2, School, Trash2 } from 'lucide-react';
import { useConfirmedAction } from '@/components/feedback/useConfirmedAction';
import { IconButton } from '@/components/ui/IconButton';
import { useI18n } from '@/i18n/context';
import type { AreaAssignment } from '@/types/api';
import { areaName, useDeleteAssignment } from './api';

/** The areas of one employee, each removable after confirmation. */
export function AreaList({ assignments }: { assignments: AreaAssignment[] }) {
  const { t, formatDate } = useI18n();
  const remove = useDeleteAssignment();
  const runConfirmed = useConfirmedAction();
  return (
    <ul className="divide-y divide-line">
      {assignments.map((assignment) => {
        const Icon = assignment.campusId ? School : Building2;
        const name = areaName(assignment);
        return (
          <li key={assignment.id} className="flex items-center gap-3 px-5 py-3">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{name}</span>
              <span className="text-xs text-muted">
                {t(assignment.campusId ? 'Whole campus' : 'Single building')} ·{' '}
                {formatDate(assignment.createdAt)}
              </span>
            </span>
            <IconButton
              label={t('Remove {name}', { name })}
              icon={<Trash2 />}
              tone="danger"
              onClick={() =>
                void runConfirmed({
                  title: t('Remove this area?'),
                  description: `${name}. ${t('The employee will no longer be able to edit it.')}`,
                  confirmLabel: t('Remove'),
                  successMessage: 'Area removed.',
                  run: () => remove.mutateAsync(assignment.id),
                })
              }
            />
          </li>
        );
      })}
    </ul>
  );
}
