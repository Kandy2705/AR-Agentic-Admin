import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchAllUsers } from '@/features/users/api';
import { areasService } from '@/services/content.service';
import { queryKeys } from '@/services/query-keys';
import type { AreaAssignment, AreaAssignmentInput } from '@/types/api';

export function useAreaAssignments(userId?: string) {
  return useQuery({
    queryKey: queryKeys.areaAssignments.list(userId),
    queryFn: ({ signal }) => areasService.list(userId, signal),
  });
}

function useInvalidateAssignments() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: queryKeys.areaAssignments.all });
}

export function useCreateAssignment() {
  const invalidate = useInvalidateAssignments();
  return useMutation({
    mutationFn: (body: AreaAssignmentInput) => areasService.create(body),
    onSuccess: invalidate,
  });
}

export function useDeleteAssignment() {
  const invalidate = useInvalidateAssignments();
  return useMutation({ mutationFn: areasService.remove, onSuccess: invalidate });
}

/** Active Employee accounts (the only ones an area can be assigned to). */
export function useActiveEmployees() {
  return useQuery({
    queryKey: ['users', 'list', 'active-employees'],
    queryFn: () => fetchAllUsers({ role: 'Employee', isActive: true }),
  });
}

/** "Campus · Cơ sở 1" or "Building · B9". */
export const areaName = (assignment: AreaAssignment) =>
  assignment.campusId
    ? assignment.campusName || assignment.campusId
    : assignment.buildingName || assignment.buildingId || '—';
