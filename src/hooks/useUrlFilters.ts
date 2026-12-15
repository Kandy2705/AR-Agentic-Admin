import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { dateRange } from '@/lib/utils';

/**
 * Filters kept in the URL query string (shareable, survive refresh), like the users page.
 * `applyForm` reads the named inputs of a filter <form>, validates `from`/`to` and resets
 * the page; it returns an error key or `null`.
 */
export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? ''])) as Record<
    K,
    string
  >;
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1);

  const update = (next: Partial<Record<K | 'page', string>>) =>
    setParams((current) => {
      const merged = new URLSearchParams(current);
      for (const [key, value] of Object.entries(next) as [string, string | undefined][]) {
        if (value) merged.set(key, value);
        else merged.delete(key);
      }
      return merged;
    });

  const applyForm = (event: FormEvent<HTMLFormElement>): string | null => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = Object.fromEntries(
      keys.map((key) => [key, data.has(key) ? String(data.get(key) ?? '').trim() : values[key]]),
    ) as Record<K, string>;
    const range = next as Partial<Record<string, string>>;
    try {
      dateRange(range.from ?? '', range.to ?? '');
    } catch (error) {
      return (error as Error).message;
    }
    update({ ...next, page: '' });
    return null;
  };

  return {
    values,
    page,
    update,
    setPage: (next: number) =>
      update({ page: next > 1 ? String(next) : '' } as Partial<Record<K | 'page', string>>),
    applyForm,
    /** Use as the filter form `key` so it re-mounts with the URL values. */
    formKey: keys.map((key) => values[key]).join('|'),
  };
}
