import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { statisticsService } from '@/services/insights.service';
import { queryKeys } from '@/services/query-keys';
import type { NavigationStatisticsParams } from '@/types/api';

export function useNavigationStatistics(params: NavigationStatisticsParams) {
  return useQuery({
    queryKey: queryKeys.statistics.navigation(params),
    queryFn: ({ signal }) => statisticsService.navigation(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** `0.7625` → `76.3%` (one decimal). */
export const percent = (ratio: number, formatNumber: (n: number) => string) =>
  `${formatNumber(Math.round((Number.isFinite(ratio) ? ratio : 0) * 1000) / 10)}%`;

/** `2026-12-14` → `14/12`. */
export const shortDay = (date: string) => {
  const [, month, day] = date.split('-');
  return month && day ? `${day}/${month}` : date;
};

/** `7` → `07:00`. */
export const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
