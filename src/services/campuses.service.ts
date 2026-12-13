import { ApiError, safeId } from '@/lib/http/api-client';
import type { Campus, CampusInput } from '@/types/api';
import { http } from './http';

/** English key (translated by the UI) shown when the server refuses to delete a used campus. */
export const CAMPUS_IN_USE_MESSAGE =
  'This campus still has buildings. Move them to another campus (or delete them) before deleting it.';

export const campusesService = {
  list: (signal?: AbortSignal) => http.get<Campus[]>('/campuses', signal),
  get: (id: string, signal?: AbortSignal) => http.get<Campus>(`/campuses/${safeId(id)}`, signal),
  create: (body: CampusInput) => http.post<Campus>('/campuses', body),
  update: (id: string, body: CampusInput) => http.put<Campus>(`/campuses/${safeId(id)}`, body),
  /** The server answers 409 while buildings still reference the campus. */
  remove: async (id: string) => {
    try {
      await http.remove(`/campuses/${safeId(id)}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        throw new ApiError(409, error.code, CAMPUS_IN_USE_MESSAGE);
      }
      throw error;
    }
  },
};
