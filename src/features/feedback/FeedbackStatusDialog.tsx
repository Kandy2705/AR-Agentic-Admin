import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useNotify } from '@/components/feedback/useNotify';
import { SelectField, TextAreaField } from '@/components/ui/fields';
import { FormDialog } from '@/components/ui/FormDialog';
import { useI18n } from '@/i18n/context';
import { errorMessageKey } from '@/lib/errors';
import { FEEDBACK_STATUSES, type Feedback } from '@/types/api';
import { CATEGORY_LABELS, STATUS_LABELS, stars, useUpdateFeedback } from './api';

const schema = z.object({
  status: z.enum(FEEDBACK_STATUSES),
  adminNote: z.string().max(1000, 'The note must be at most 1000 characters.'),
});
type Values = z.infer<typeof schema>;

export function FeedbackStatusDialog({
  feedback,
  onClose,
}: {
  feedback: Feedback;
  onClose: () => void;
}) {
  const { t, formatDate } = useI18n();
  const notify = useNotify();
  const update = useUpdateFeedback();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { status: feedback.status, adminNote: feedback.adminNote ?? '' },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync({
        id: feedback.id,
        body: { status: values.status, adminNote: values.adminNote.trim() || undefined },
      });
      notify.saved();
      onClose();
    } catch (error) {
      form.setError('root', { message: errorMessageKey(error) });
    }
  });

  return (
    <FormDialog
      open
      onClose={onClose}
      title={t('Feedback')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      submitLabel={t('Save status')}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <div className="rounded-xl bg-slate-50 p-4">
        <p
          className="text-amber-500"
          aria-label={t('{count} of 5 stars', { count: feedback.rating })}
        >
          {stars(feedback.rating)}
        </p>
        <p className="mt-1 text-xs text-muted">
          {t(CATEGORY_LABELS[feedback.category] ?? feedback.category)} ·{' '}
          {feedback.isGuest ? t('Guest') : feedback.userName || feedback.userEmail || '—'} ·{' '}
          {formatDate(feedback.createdAt)}
        </p>
        <p className="mt-2 break-words whitespace-pre-wrap">
          {feedback.content || t('(no comment)')}
        </p>
      </div>
      <SelectField
        form={form}
        name="status"
        label={t('Status')}
        options={FEEDBACK_STATUSES.map((value) => ({ value, label: t(STATUS_LABELS[value]) }))}
      />
      <TextAreaField
        form={form}
        name="adminNote"
        label={t('Admin note')}
        rows={3}
        maxLength={1000}
      />
    </FormDialog>
  );
}
