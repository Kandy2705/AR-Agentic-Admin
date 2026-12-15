import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchAllPages } from '@/lib/paging';
import { errorLogsService } from '@/services/insights.service';
import { queryKeys } from '@/services/query-keys';
import type { DateRangeParams, ErrorLogParams, ErrorLogUpdate } from '@/types/api';

export function useErrorLogs(params: ErrorLogParams) {
  return useQuery({
    queryKey: queryKeys.errorLogs.list(params),
    queryFn: ({ signal }) => errorLogsService.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useErrorLogSummary(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.errorLogs.summary(params),
    queryFn: ({ signal }) => errorLogsService.summary(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateErrorLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ErrorLogUpdate }) =>
      errorLogsService.update(id, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.errorLogs.all }),
  });
}

export const fetchAllErrorLogs = (params: Omit<ErrorLogParams, 'page' | 'pageSize'>) =>
  fetchAllPages((page, pageSize) => errorLogsService.list({ ...params, page, pageSize }));
