import { safeId } from '@/lib/http/api-client';
import type {
  AreaAssignment,
  AreaAssignmentInput,
  CampusEvent,
  CampusEventInput,
  ChangeRequest,
  ChangeRequestStatus,
  EventListParams,
  MyAreas,
  ReviewInput,
} from '@/types/api';
import { http } from './http';

/** Campus events (Employee + Admin; writes follow the area rule, review is Admin only). */
export const eventsService = {
  list: (params: EventListParams, signal?: AbortSignal) =>
    http.get<CampusEvent[]>('/events', signal, { ...params }),
  get: (id: string, signal?: AbortSignal) => http.get<CampusEvent>(`/events/${safeId(id)}`, signal),
  create: (body: CampusEventInput) => http.post<CampusEvent>('/events', body),
  update: (id: string, body: CampusEventInput) =>
    http.put<CampusEvent>(`/events/${safeId(id)}`, body),
  submit: (id: string) => http.post<CampusEvent>(`/events/${safeId(id)}/submit`),
  review: (id: string, body: ReviewInput) =>
    http.post<CampusEvent>(`/events/${safeId(id)}/review`, body),
  remove: (id: string) => http.remove(`/events/${safeId(id)}`),
};

/** Building edits waiting for review. Admin sees all, an Employee only their own. */
export const changeRequestsService = {
  list: (status: ChangeRequestStatus | '', signal?: AbortSignal) =>
    http.get<ChangeRequest[]>('/change-requests', signal, { status }),
  get: (id: string, signal?: AbortSignal) =>
    http.get<ChangeRequest>(`/change-requests/${safeId(id)}`, signal),
  review: (id: string, body: ReviewInput) =>
    http.post<ChangeRequest>(`/change-requests/${safeId(id)}/review`, body),
  cancel: (id: string) => http.post<ChangeRequest>(`/change-requests/${safeId(id)}/cancel`),
};

/** Which campuses / buildings a support employee may edit. */
export const areasService = {
  mine: (signal?: AbortSignal) => http.get<MyAreas>('/users/me/areas', signal),
  list: (userId: string | undefined, signal?: AbortSignal) =>
    http.get<AreaAssignment[]>('/admin/area-assignments', signal, { userId }),
  create: (body: AreaAssignmentInput) => http.post<AreaAssignment>('/admin/area-assignments', body),
  remove: (id: string) => http.remove(`/admin/area-assignments/${safeId(id)}`),
};
