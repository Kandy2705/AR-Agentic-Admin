import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/http/api-client';
import { entrancesService } from './buildings.service';
import { CAMPUS_IN_USE_MESSAGE, campusesService } from './campuses.service';
import { http } from './http';

const reply = (data: unknown, status = 200, message = 'ok') =>
  new Response(JSON.stringify({ success: status < 400, data, message, errorCode: null }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

let fetcher: ReturnType<typeof vi.fn>;
const lastCall = () => {
  const [url, init] = fetcher.mock.calls.at(-1) as [string, RequestInit];
  return {
    path: new URL(url, 'http://localhost').pathname.replace(/^.*\/api\/v1/, ''),
    method: init.method,
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  };
};

beforeEach(() => {
  fetcher = vi.fn(async () => reply(true));
  vi.stubGlobal('fetch', fetcher);
  http.setToken('fixture-token');
});

afterEach(() => {
  http.setToken(null);
  vi.unstubAllGlobals();
});

describe('campusesService', () => {
  it('lists, creates, updates and deletes campuses on /campuses', async () => {
    fetcher.mockResolvedValueOnce(reply([{ id: 'cs-1', buildingCount: 2 }]));
    await expect(campusesService.list()).resolves.toEqual([{ id: 'cs-1', buildingCount: 2 }]);
    expect(lastCall()).toMatchObject({ path: '/campuses', method: 'GET' });

    const body = { name: 'CS3', address: null, originLatitude: 10.9, originLongitude: 106.8 };
    fetcher.mockResolvedValueOnce(reply({ id: 'cs-3', ...body }));
    await campusesService.create(body);
    expect(lastCall()).toEqual({ path: '/campuses', method: 'POST', body });

    fetcher.mockResolvedValueOnce(reply({ id: 'cs/3', ...body }));
    await campusesService.update('cs/3', { ...body, radiusMeters: 300 });
    expect(lastCall()).toMatchObject({ path: '/campuses/cs%2F3', method: 'PUT' });
    expect(lastCall().body.radiusMeters).toBe(300);

    await campusesService.remove('cs-3');
    expect(lastCall()).toMatchObject({ path: '/campuses/cs-3', method: 'DELETE' });
  });

  it('turns a 409 "campus in use" answer into a clear message', async () => {
    fetcher.mockResolvedValueOnce(reply(null, 409, 'FK constraint violated'));
    const error = await campusesService.remove('cs-1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: CAMPUS_IN_USE_MESSAGE });
  });

  it('keeps other errors unchanged', async () => {
    fetcher.mockResolvedValueOnce(reply(null, 400, 'Invalid id'));
    await expect(campusesService.remove('cs-1')).rejects.toMatchObject({
      status: 400,
      message: 'Invalid id',
    });
  });
});

describe('entrancesService', () => {
  it('uses the building-scoped list/create and the entrance-scoped update/delete routes', async () => {
    fetcher.mockResolvedValueOnce(reply([]));
    await entrancesService.list('b-1');
    expect(lastCall()).toMatchObject({ path: '/buildings/b-1/entrances', method: 'GET' });

    const body = { name: 'Gate 1', latitude: 10.77, longitude: 106.66, isPrimary: true };
    fetcher.mockResolvedValueOnce(reply({ id: 'e-9', ...body }));
    await entrancesService.create('b-1', body);
    expect(lastCall()).toEqual({ path: '/buildings/b-1/entrances', method: 'POST', body });

    fetcher.mockResolvedValueOnce(reply({ id: 'e-9', ...body }));
    await entrancesService.update('e-9', body);
    expect(lastCall()).toEqual({ path: '/entrances/e-9', method: 'PUT', body });

    await entrancesService.remove('e-9');
    expect(lastCall()).toMatchObject({ path: '/entrances/e-9', method: 'DELETE' });
  });
});
