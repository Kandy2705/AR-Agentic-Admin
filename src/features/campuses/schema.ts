import { z } from 'zod';
import { emptyToNull } from '@/lib/utils';
import { optionalNumber, requiredNumber, toNumberOrNull } from '@/lib/validation';
import type { Campus, CampusInput } from '@/types/api';

/** Campus radius bounds (metres). */
export const RADIUS_MIN = 1;
export const RADIUS_MAX = 50_000;

export const campusSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(200),
  address: z.string().trim().max(500),
  originLatitude: requiredNumber(-90, 90, 'Latitude is required.'),
  originLongitude: requiredNumber(-180, 180, 'Longitude is required.'),
  /** Ellipsoidal height in metres; HCMC is a few metres above the ellipsoid. */
  originAltitude: optionalNumber(-500, 9000),
  radiusMeters: z
    .string()
    .trim()
    .refine((value) => {
      if (!value) return true;
      const n = Number(value);
      return Number.isFinite(n) && n >= RADIUS_MIN && n <= RADIUS_MAX;
    }, 'The radius must be between 1 and 50,000 m.'),
});
export type CampusValues = z.infer<typeof campusSchema>;

export const toCampusForm = (campus?: Campus | null): CampusValues => ({
  name: campus?.name ?? '',
  address: campus?.address ?? '',
  originLatitude: campus?.originLatitude?.toString() ?? '',
  originLongitude: campus?.originLongitude?.toString() ?? '',
  originAltitude: campus?.originAltitude?.toString() ?? '',
  radiusMeters: campus?.radiusMeters?.toString() ?? '',
});

/** Empty optional numbers are left out of the request body (the server applies its default). */
export function toCampusInput(values: CampusValues): CampusInput {
  const altitude = toNumberOrNull(values.originAltitude);
  const radius = toNumberOrNull(values.radiusMeters);
  return {
    name: values.name.trim(),
    address: emptyToNull(values.address),
    originLatitude: Number(values.originLatitude),
    originLongitude: Number(values.originLongitude),
    ...(altitude !== null ? { originAltitude: altitude } : {}),
    ...(radius !== null ? { radiusMeters: radius } : {}),
  };
}
