import { zodResolver } from '@hookform/resolvers/zod';
import { ClipboardCheck, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNotify } from '@/components/feedback/useNotify';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { SelectField, TextAreaField } from '@/components/ui/fields';
import { useI18n } from '@/i18n/context';
import { errorMessageKey } from '@/lib/errors';
import { idOf } from '@/lib/utils';
import { QUESTION_STATUSES, type Question } from '@/types/api';
import { useUpdateQuestionStatus } from './api';
import { questionStatusSchema, statusLabel, statusOf, type QuestionStatusValues } from './schema';

/**
 * Activity diagram "Quản lý câu hỏi": staff set the processing status
 * (Chưa xử lý / Đang xử lý / Đã xử lý) and an internal note; the server validates and saves.
 */
export function QuestionStatusForm({ question }: { question: Question }) {
  const { t } = useI18n();
  const notify = useNotify();
  const save = useUpdateQuestionStatus(idOf(question));
  const form = useForm<QuestionStatusValues>({
    resolver: zodResolver(questionStatusSchema),
    defaultValues: { status: statusOf(question), note: question.note ?? '' },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ status: values.status, note: values.note.trim() });
      notify.saved();
    } catch (error) {
      form.setError('root', { message: errorMessageKey(error) });
    }
  });
  const rootError = form.formState.errors.root?.message;

  return (
    <Card className="mt-6">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <ClipboardCheck className="size-5 text-brand-500" aria-hidden />
            {t('Processing')}
          </span>
        }
        description={t('Only support staff see the note.')}
      />
      <CardBody>
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <SelectField
            form={form}
            name="status"
            label={t('Processing status')}
            className="sm:max-w-xs"
            options={QUESTION_STATUSES.map((status) => ({
              value: status,
              label: t(statusLabel[status]),
            }))}
          />
          <TextAreaField form={form} name="note" label={t('Note')} rows={3} maxLength={2000} />
          {rootError && (
            <p role="alert" className="text-sm text-rose-600">
              {t(rootError)}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            icon={<Save />}
            loading={form.formState.isSubmitting}
            disabled={!form.formState.isDirty}
          >
            {t('Save status')}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
