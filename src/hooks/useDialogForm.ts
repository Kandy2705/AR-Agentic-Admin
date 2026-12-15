import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form';
import type { z } from 'zod';
import { useNotify } from '@/components/feedback/useNotify';
import { errorMessageKey } from '@/lib/errors';

interface Options<V extends FieldValues, R> {
  schema: z.ZodType<V, V>;
  defaultValues: DefaultValues<V>;
  submit: (values: V) => Promise<R>;
  onClose: () => void;
  /** Toast key; may depend on the server's answer (default "Saved successfully."). */
  successMessage?: string | ((result: R) => string | undefined);
}

/**
 * Create/edit dialog form: zod validation → submit → toast → close.
 * Server errors are shown inside the dialog (sequence diagrams: "Dữ liệu không hợp lệ" branch).
 */
export function useDialogForm<V extends FieldValues, R = unknown>({
  schema,
  defaultValues,
  submit,
  onClose,
  successMessage,
}: Options<V, R>) {
  const notify = useNotify();
  const form = useForm<V>({ resolver: zodResolver(schema), defaultValues });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await submit(values);
      const message =
        typeof successMessage === 'function' ? successMessage(result) : successMessage;
      if (message) notify.success(message);
      else notify.saved();
      onClose();
    } catch (error) {
      form.setError('root', { message: errorMessageKey(error) });
    }
  });
  return { form, onSubmit };
}
