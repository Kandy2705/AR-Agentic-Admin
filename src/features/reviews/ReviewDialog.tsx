import { z } from 'zod';
import { TextAreaField } from '@/components/ui/fields';
import { FormDialog } from '@/components/ui/FormDialog';
import { useDialogForm } from '@/hooks/useDialogForm';
import { useI18n } from '@/i18n/context';

const approveSchema = z.object({
  note: z.string().trim().max(1000, 'The note must be at most 1000 characters.'),
});
const rejectSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, 'A note is required to reject.')
    .max(1000, 'The note must be at most 1000 characters.'),
});

/** Approve (optional note) or reject (note required) an event or a change request. */
export function ReviewDialog({
  approve,
  subject,
  onSubmit,
  onClose,
}: {
  approve: boolean;
  /** What is being reviewed (shown under the title). */
  subject: string;
  onSubmit: (note: string | undefined) => Promise<unknown>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { form, onSubmit: submit } = useDialogForm({
    schema: approve ? approveSchema : rejectSchema,
    defaultValues: { note: '' },
    onClose,
    submit: (values) => onSubmit(values.note.trim() || undefined),
    successMessage: approve ? 'Approved.' : 'Rejected.',
  });
  return (
    <FormDialog
      open
      size="sm"
      onClose={onClose}
      title={t(approve ? 'Approve' : 'Reject')}
      description={subject}
      onSubmit={submit}
      submitting={form.formState.isSubmitting}
      submitLabel={t(approve ? 'Approve' : 'Reject')}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <TextAreaField
        form={form}
        name="note"
        label={t(approve ? 'Note (optional)' : 'Reason for rejection')}
        required={!approve}
        rows={3}
        maxLength={1000}
      />
    </FormDialog>
  );
}
