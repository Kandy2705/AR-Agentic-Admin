import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchAllPages } from '@/lib/paging';
import { feedbackService } from '@/services/insights.service';
import { queryKeys } from '@/services/query-keys';
import type {
  DateRangeParams,
  FeedbackCategory,
  FeedbackParams,
  FeedbackStatus,
  FeedbackUpdate,
} from '@/types/api';

export function useFeedbackList(params: FeedbackParams) {
  return useQuery({
    queryKey: queryKeys.feedback.list(params),
    queryFn: ({ signal }) => feedbackService.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useFeedbackSummary(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.feedback.summary(params),
    queryFn: ({ signal }) => feedbackService.summary(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: FeedbackUpdate }) =>
      feedbackService.update(id, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.feedback.all }),
  });
}

export const fetchAllFeedback = (params: Omit<FeedbackParams, 'page' | 'pageSize'>) =>
  fetchAllPages((page, pageSize) => feedbackService.list({ ...params, page, pageSize }));

/** English keys (translated with `t`). */
export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  Navigation: 'Navigation',
  Assistant: 'AI assistant',
  Content: 'Content',
  App: 'Application',
  Other: 'Other',
};

export const STATUS_LABELS: Record<FeedbackStatus, string> = {
  New: 'New',
  Reviewed: 'Reviewed',
  Resolved: 'Resolved',
};

/** `4` → `★★★★☆` */
export const stars = (rating: number) => {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
};
