import { safeId } from '@/lib/http/api-client';
import type {
  Building,
  BuildingInput,
  BuildingSaveResult,
  ChangeRequest,
  Entrance,
  EntranceInput,
  Floor,
  FloorInput,
  Room,
  RoomInput,
} from '@/types/api';
import { http } from './http';

/** `202 Accepted` means the write was queued as a change request for an Admin to review. */
function saveResult({
  status,
  data,
}: {
  status: number;
  data: Building | ChangeRequest;
}): BuildingSaveResult {
  return status === 202
    ? { kind: 'change-request', request: data as ChangeRequest }
    : { kind: 'saved', building: data as Building };
}

export const buildingsService = {
  list: (signal?: AbortSignal) => http.get<Building[]>('/buildings', signal),
  get: (id: string, signal?: AbortSignal) => http.get<Building>(`/buildings/${safeId(id)}`, signal),
  /** Create requires the current user as owner; update must not send it. */
  create: async (body: BuildingInput & { userId: string }) =>
    saveResult(
      await http.requestWithStatus<Building | ChangeRequest>('/buildings', {
        method: 'POST',
        body,
      }),
    ),
  update: async (id: string, body: BuildingInput) =>
    saveResult(
      await http.requestWithStatus<Building | ChangeRequest>(`/buildings/${safeId(id)}`, {
        method: 'PUT',
        body,
      }),
    ),
  remove: (id: string) => http.remove(`/buildings/${safeId(id)}`),
};

export const floorsService = {
  list: (buildingId: string, signal?: AbortSignal) =>
    http.get<Floor[]>(`/buildings/${safeId(buildingId)}/floors`, signal),
  create: (buildingId: string, body: FloorInput) =>
    http.post<Floor>(`/buildings/${safeId(buildingId)}/floors`, body),
  update: (floorId: string, body: FloorInput) =>
    http.put<Floor>(`/floors/${safeId(floorId)}`, body),
  remove: (floorId: string) => http.remove(`/floors/${safeId(floorId)}`),
};

export const roomsService = {
  list: (floorId: string, signal?: AbortSignal) =>
    http.get<Room[]>(`/floors/${safeId(floorId)}/rooms`, signal),
  create: (floorId: string, body: RoomInput) =>
    http.post<Room>(`/floors/${safeId(floorId)}/rooms`, body),
  update: (roomId: string, body: RoomInput) => http.put<Room>(`/rooms/${safeId(roomId)}`, body),
  remove: (roomId: string) => http.remove(`/rooms/${safeId(roomId)}`),
};

/** Gates / destination points of a building. Setting `isPrimary` clears it on the others. */
export const entrancesService = {
  list: (buildingId: string, signal?: AbortSignal) =>
    http.get<Entrance[]>(`/buildings/${safeId(buildingId)}/entrances`, signal),
  create: (buildingId: string, body: EntranceInput) =>
    http.post<Entrance>(`/buildings/${safeId(buildingId)}/entrances`, body),
  update: (entranceId: string, body: EntranceInput) =>
    http.put<Entrance>(`/entrances/${safeId(entranceId)}`, body),
  remove: (entranceId: string) => http.remove(`/entrances/${safeId(entranceId)}`),
};
