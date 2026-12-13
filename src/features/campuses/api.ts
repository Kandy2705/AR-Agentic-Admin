import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { campusesService } from '@/services/campuses.service';
import { queryKeys } from '@/services/query-keys';
import type { CampusInput } from '@/types/api';

export function useCampuses() {
  return useQuery({
    queryKey: queryKeys.campuses.list(),
    queryFn: ({ signal }) => campusesService.list(signal),
  });
}

/** Buildings show the campus name, so they are refreshed together with campuses. */
function useInvalidateCampuses() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.campuses.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.buildings.all });
  };
}

export function useSaveCampus() {
  const invalidate = useInvalidateCampuses();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: CampusInput }) =>
      id ? campusesService.update(id, body) : campusesService.create(body),
    onSuccess: invalidate,
  });
}

export function useDeleteCampus() {
  const invalidate = useInvalidateCampuses();
  return useMutation({ mutationFn: campusesService.remove, onSuccess: invalidate });
}
