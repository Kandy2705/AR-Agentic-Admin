import { useQuery } from '@tanstack/react-query';
import { areasService } from '@/services/content.service';
import { queryKeys } from '@/services/query-keys';
import type { Building } from '@/types/api';
import { useAuth } from './auth-context';

/**
 * `/users/me/areas`, loaded once per session for Employees (Admins manage everything, so
 * nothing is fetched for them). The server enforces the same rule; this only disables buttons.
 */
export function useMyAreas() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.myAreas,
    queryFn: ({ signal }) => areasService.mine(signal),
    enabled: user?.role === 'Employee',
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export interface BuildingAccess {
  isAdmin: boolean;
  /** Areas are still loading (writes stay disabled meanwhile). */
  loading: boolean;
  /** Area rule `CanManageBuilding`: the building, or its campus, is assigned to the user. */
  canManage: (building: Pick<Building, 'id' | 'campusId'> | null | undefined) => boolean;
  /** Campuses where the user may propose a new building (all for Admin). */
  campusIds: readonly string[] | 'all';
  canCreate: boolean;
  /** Deleting a building is Admin only. */
  canDelete: boolean;
}

export function useBuildingAccess(): BuildingAccess {
  const { user } = useAuth();
  const areas = useMyAreas();
  const isAdmin = user?.role === 'Admin' || areas.data?.isAdmin === true;
  const campusIds = areas.data?.campusIds ?? [];
  const buildingIds = areas.data?.buildingIds ?? [];
  return {
    isAdmin,
    loading: !isAdmin && areas.isPending,
    canManage: (building) =>
      isAdmin ||
      (!!building &&
        ((!!building.id && buildingIds.includes(building.id)) ||
          (!!building.campusId && campusIds.includes(building.campusId)))),
    campusIds: isAdmin ? 'all' : campusIds,
    canCreate: isAdmin || campusIds.length > 0,
    canDelete: isAdmin,
  };
}
