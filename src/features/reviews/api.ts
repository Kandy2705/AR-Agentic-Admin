import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BadgeTone } from '@/components/ui/Badge';
import { changeRequestsService } from '@/services/content.service';
import { queryKeys } from '@/services/query-keys';
import type { ChangeRequestStatus, ReviewInput } from '@/types/api';

/** Admin: every request; Employee: their own (the server decides). */
export function useChangeRequests(status: ChangeRequestStatus | '') {
  return useQuery({
    queryKey: queryKeys.changeRequests.list(status),
    queryFn: ({ signal }) => changeRequestsService.list(status, signal),
  });
}

/** Approving changes a building, so buildings are refreshed as well. */
function useInvalidateRequests() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.changeRequests.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };
}

export function useReviewChangeRequest() {
  const invalidate = useInvalidateRequests();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ReviewInput }) =>
      changeRequestsService.review(id, body),
    // A 409 (e.g. the building was deleted) also changes the request's status.
    onSettled: invalidate,
  });
}

export function useCancelChangeRequest() {
  const invalidate = useInvalidateRequests();
  return useMutation({ mutationFn: changeRequestsService.cancel, onSuccess: invalidate });
}

export const REQUEST_STATUS_LABELS: Record<ChangeRequestStatus, string> = {
  Pending: 'Pending review',
  Approved: 'Approved',
  Rejected: 'Rejected',
  Cancelled: 'Cancelled',
};

export const REQUEST_STATUS_TONES: Record<ChangeRequestStatus, BadgeTone> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Cancelled: 'neutral',
};
