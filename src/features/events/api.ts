import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { eventsService } from '@/services/content.service';
import { queryKeys } from '@/services/query-keys';
import type { BadgeTone } from '@/components/ui/Badge';
import type { CampusEventInput, EventListParams, EventStatus, ReviewInput } from '@/types/api';

export function useEvents(params: EventListParams, enabled = true) {
  return useQuery({
    enabled,
    queryKey: queryKeys.events.list(params),
    queryFn: ({ signal }) => eventsService.list(params, signal),
  });
}

function useInvalidateEvents() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
}

export function useSaveEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: CampusEventInput }) =>
      id ? eventsService.update(id, body) : eventsService.create(body),
    onSuccess: invalidate,
  });
}

export function useSubmitEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({ mutationFn: eventsService.submit, onSuccess: invalidate });
}

export function useReviewEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ReviewInput }) => eventsService.review(id, body),
    onSuccess: invalidate,
  });
}

export function useDeleteEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({ mutationFn: eventsService.remove, onSuccess: invalidate });
}

/** English keys (translated with `t`). */
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  Draft: 'Draft',
  PendingReview: 'Pending review',
  Published: 'Published',
  Rejected: 'Rejected',
};

export const EVENT_STATUS_TONES: Record<EventStatus, BadgeTone> = {
  Draft: 'neutral',
  PendingReview: 'warning',
  Published: 'success',
  Rejected: 'danger',
};
