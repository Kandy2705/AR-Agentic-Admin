import { safeId } from '@/lib/http/api-client';
import type {
  DateRangeParams,
  ErrorLog,
  ErrorLogParams,
  ErrorLogSummary,
  ErrorLogUpdate,
  Feedback,
  FeedbackParams,
  FeedbackSummary,
  FeedbackUpdate,
  NavigationLog,
  NavigationLogParams,
  NavigationStatistics,
  NavigationStatisticsParams,
  Page,
} from '@/types/api';
import { http } from './http';

/** Access statistics and route history (navigation logs). */
export const statisticsService = {
  navigation: (params: NavigationStatisticsParams, signal?: AbortSignal) =>
    http.get<NavigationStatistics>('/admin/statistics/navigation', signal, { ...params }),
  logs: (params: NavigationLogParams, signal?: AbortSignal) =>
    http.get<Page<NavigationLog>>('/admin/navigation-logs', signal, { ...params }),
};

export const errorLogsService = {
  list: (params: ErrorLogParams, signal?: AbortSignal) =>
    http.get<Page<ErrorLog>>('/admin/error-logs', signal, { ...params }),
  summary: (params: DateRangeParams, signal?: AbortSignal) =>
    http.get<ErrorLogSummary>('/admin/error-logs/summary', signal, { ...params }),
  update: (id: string, body: ErrorLogUpdate) =>
    http.patch<ErrorLog>(`/admin/error-logs/${safeId(id)}`, body),
};

export const feedbackService = {
  list: (params: FeedbackParams, signal?: AbortSignal) =>
    http.get<Page<Feedback>>('/admin/feedback', signal, { ...params }),
  summary: (params: DateRangeParams, signal?: AbortSignal) =>
    http.get<FeedbackSummary>('/admin/feedback/summary', signal, { ...params }),
  update: (id: string, body: FeedbackUpdate) =>
    http.patch<Feedback>(`/admin/feedback/${safeId(id)}`, body),
};
