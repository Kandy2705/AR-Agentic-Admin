import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchAllPages } from '@/lib/paging';
import { statisticsService } from '@/services/insights.service';
import { queryKeys } from '@/services/query-keys';
import type { NavigationLogParams } from '@/types/api';

export function useNavigationLogs(params: NavigationLogParams) {
  return useQuery({
    queryKey: queryKeys.navigationLogs.list(params),
    queryFn: ({ signal }) => statisticsService.logs(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** Every row of the current filter (capped), for exports. */
export const fetchAllNavigationLogs = (params: Omit<NavigationLogParams, 'page' | 'pageSize'>) =>
  fetchAllPages((page, pageSize) => statisticsService.logs({ ...params, page, pageSize }));
