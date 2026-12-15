import { describe, expect, it, vi } from 'vitest';
import type { Page } from '@/types/api';
import { fetchAllPages } from './paging';

const pageOf =
  (total: number) =>
  (page: number, pageSize: number): Promise<Page<number>> => {
    const items = Array.from({ length: total }, (_, i) => i).slice(
      (page - 1) * pageSize,
      page * pageSize,
    );
    return Promise.resolve({
      items,
      page,
      pageSize,
      totalItems: total,
      totalPages: Math.ceil(total / pageSize),
    });
  };

describe('fetchAllPages', () => {
  it('loads every page of the current filter', async () => {
    const load = vi.fn(pageOf(250));
    const result = await fetchAllPages(load);
    expect(result).toMatchObject({ total: 250, capped: false });
    expect(result.items).toHaveLength(250);
    expect(load.mock.calls.map(([page, size]) => [page, size])).toEqual([
      [1, 100],
      [2, 100],
      [3, 100],
    ]);
  });

  it('stops at the cap and reports it', async () => {
    const load = vi.fn(pageOf(1000));
    const result = await fetchAllPages(load, 250);
    expect(result.items).toHaveLength(250);
    expect(result).toMatchObject({ total: 1000, capped: true });
    expect(load).toHaveBeenCalledTimes(3);
  });
});
