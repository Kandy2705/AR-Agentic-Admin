import type { Page } from '@/types/api';

/** Exports stop after this many rows (and say so). */
export const EXPORT_ROW_CAP = 10_000;

export interface AllPages<T> {
  items: T[];
  /** Rows matching the filter on the server. */
  total: number;
  /** True when `items` stops at the cap. */
  capped: boolean;
}

/**
 * Loads every page of a paged endpoint for the current filter, one page at a time
 * (the largest page size the API allows), up to `cap` rows.
 */
export async function fetchAllPages<T>(
  load: (page: number, pageSize: number) => Promise<Page<T>>,
  cap = EXPORT_ROW_CAP,
  pageSize = 100,
): Promise<AllPages<T>> {
  const items: T[] = [];
  let total = 0;
  for (let page = 1; ; page += 1) {
    const result = await load(page, pageSize);
    total = result.totalItems;
    items.push(...result.items);
    if (items.length >= cap) {
      return { items: items.slice(0, cap), total, capped: total > cap };
    }
    if (page >= result.totalPages || !result.items.length) break;
  }
  return { items, total, capped: false };
}
