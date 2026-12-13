import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@/app/query-client';
import { useEntrances, useSaveEntrance } from '@/features/buildings/api';
import { CAMPUS_IN_USE_MESSAGE } from '@/services/campuses.service';
import { http } from '@/services/http';
import { queryKeys } from '@/services/query-keys';
import { createMockFetch, createMockState, type MockState } from '@/test/mock-backend';
import { useCampuses, useDeleteCampus, useSaveCampus } from './api';

let state: MockState;

function setup() {
  const client = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  state = createMockState();
  vi.stubGlobal('fetch', createMockFetch(state));
  http.setToken('mock-token');
});

afterEach(() => {
  http.setToken(null);
  vi.unstubAllGlobals();
});

describe('campus hooks', () => {
  it('loads campuses with their building count', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useCampuses(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((c) => [c.name, c.buildingCount])).toEqual([
      ['Campus 1', 2],
      ['Campus 2', 0],
    ]);
  });

  it('creates a campus and refreshes campuses and buildings', async () => {
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useSaveCampus(), { wrapper });
    await act(() =>
      result.current.mutateAsync({
        body: { name: 'Campus 3', address: null, originLatitude: 10.9, originLongitude: 106.7 },
      }),
    );
    expect(state.campuses.map((c) => c.name)).toContain('Campus 3');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.campuses.all });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.buildings.all });
  });

  it('rejects deleting a campus that still has buildings with a clear message', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useDeleteCampus(), { wrapper });
    await expect(result.current.mutateAsync('cs-1')).rejects.toMatchObject({
      status: 409,
      message: CAMPUS_IN_USE_MESSAGE,
    });
    await act(() => result.current.mutateAsync('cs-2'));
    expect(state.campuses.map((c) => c.id)).toEqual(['cs-1']);
  });
});

describe('entrance hooks', () => {
  it('lists the primary gate first and refetches after making another gate primary', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(
      () => ({ list: useEntrances('b-1'), save: useSaveEntrance('b-1') }),
      {
        wrapper,
      },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    expect(result.current.list.data?.map((e) => e.name)).toEqual(['Main gate', 'Side gate']);

    const side = result.current.list.data![1];
    await act(() =>
      result.current.save.mutateAsync({
        id: 'e-2',
        body: {
          name: side.name ?? '',
          latitude: side.latitude,
          longitude: side.longitude,
          isPrimary: true,
          sortOrder: side.sortOrder,
        },
      }),
    );
    await waitFor(() =>
      expect(result.current.list.data?.map((e) => [e.name, e.isPrimary])).toEqual([
        ['Side gate', true],
        ['Main gate', false],
      ]),
    );
  });
});
