import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useNotify } from '@/components/feedback/useNotify';
import { Badge } from '@/components/ui/Badge';
import { DetailList } from '@/components/ui/DetailList';
import { CheckboxField, TextAreaField } from '@/components/ui/fields';
import { FormDialog } from '@/components/ui/FormDialog';
import { useI18n } from '@/i18n/context';
import { errorMessageKey } from '@/lib/errors';
import type { ErrorLog } from '@/types/api';
import { useUpdateErrorLog } from './api';
import { LevelBadge } from './LevelBadge';

const schema = z.object({
  resolved: z.boolean(),
  adminNote: z.string().max(1000, 'The note must be at most 1000 characters.'),
});
type Values = z.infer<typeof schema>;

/**
 * Error details + resolve form. The message and stack trace are rendered as text
 * (React escapes them); the stack trace scrolls inside a <pre>.
 */
export function ErrorLogDialog({ log, onClose }: { log: ErrorLog; onClose: () => void }) {
  const { t, formatDate } = useI18n();
  const notify = useNotify();
  const update = useUpdateErrorLog();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { resolved: log.resolved, adminNote: log.adminNote ?? '' },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync({
        id: log.id,
        body: { resolved: values.resolved, adminNote: values.adminNote.trim() || undefined },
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
      size="lg"
      onClose={onClose}
      title={t('Error details')}
      onSubmit={onSubmit}
      submitting={form.formState.isSubmitting}
      submitLabel={t('Save status')}
      error={form.formState.errors.root?.message && t(form.formState.errors.root.message)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <LevelBadge level={log.level} />
        <Badge>{log.source}</Badge>
        <Badge tone={log.resolved ? 'success' : 'warning'}>
          {t(log.resolved ? 'Resolved' : 'Unresolved')}
        </Badge>
      </div>
      <section aria-label={t('Message')}>
        <h3 className="text-xs font-medium tracking-wide text-muted uppercase">{t('Message')}</h3>
        <p className="mt-1 font-medium break-words whitespace-pre-wrap">{log.message}</p>
      </section>
      <DetailList
        items={[
          [t('Time'), formatDate(log.createdAt)],
          [t('Context'), log.context || '—'],
          [t('Platform'), log.platform || '—'],
          [t('App version'), log.appVersion || '—'],
          [t('User'), log.userEmail || log.userId || '—'],
          [
            t('Resolved by'),
            log.resolved ? `${log.resolvedByName || '—'} · ${formatDate(log.resolvedAt)}` : '—',
          ],
        ]}
      />
      <section aria-label={t('Stack trace')}>
        <h3 className="text-xs font-medium tracking-wide text-muted uppercase">
          {t('Stack trace')}
        </h3>
        {log.detail ? (
          <pre
            data-testid="stack-trace"
            tabIndex={0}
            className="mt-1 max-h-72 overflow-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100"
          >
            {log.detail}
          </pre>
        ) : (
          <p className="mt-1 text-[13px] text-muted">{t('No stack trace was sent.')}</p>
        )}
      </section>
      <div className="space-y-3 border-t border-line pt-4">
        <CheckboxField
          form={form}
          name="resolved"
          label={t('Mark as resolved (untick to reopen)')}
        />
        <TextAreaField
          form={form}
          name="adminNote"
          label={t('Admin note')}
          rows={3}
          maxLength={1000}
        />
      </div>
    </FormDialog>
  );
}
