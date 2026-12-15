import { Search } from 'lucide-react';
import { useI18n } from '@/i18n/context';
import { Field, Input, Select } from './form';
import { Notice } from './Notice';

/** `from` / `to` date inputs of a filter form (local dates, converted to ISO by the page). */
export function DateRangeFields({ from, to }: { from: string; to: string }) {
  const { t } = useI18n();
  return (
    <>
      <Field label={t('From date')}>
        {({ id }) => <Input id={id} name="from" type="date" defaultValue={from} />}
      </Field>
      <Field label={t('To date')}>
        {({ id }) => <Input id={id} name="to" type="date" defaultValue={to} />}
      </Field>
    </>
  );
}

/** Select with an "all" option, for an uncontrolled filter form. */
export function FilterSelect({
  label,
  name,
  value,
  allLabel,
  options,
}: {
  label: string;
  name: string;
  value: string;
  allLabel: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <Field label={label}>
      {({ id }) => (
        <Select id={id} name={name} defaultValue={value}>
          <option value="">{allLabel}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          {value && !options.some((option) => option.value === value) && (
            <option value={value}>{value}</option>
          )}
        </Select>
      )}
    </Field>
  );
}

export function FilterSearch({
  label,
  name,
  value,
  placeholder,
}: {
  label: string;
  name: string;
  value: string;
  placeholder?: string;
}) {
  return (
    <Field label={label}>
      {({ id }) => (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <Input
            id={id}
            name={name}
            defaultValue={value}
            maxLength={200}
            placeholder={placeholder}
            className="pl-9"
          />
        </div>
      )}
    </Field>
  );
}

export function FilterError({ error }: { error: string | null }) {
  const { t } = useI18n();
  return error ? (
    <Notice tone="danger" className="col-span-full">
      {t(error)}
    </Notice>
  ) : null;
}
