import { z } from 'zod';
import { emptyToNull } from '@/lib/utils';
import { optionalNumber, optionalUrl, requiredNumber, toNumberOrNull } from '@/lib/validation';
import type {
  Building,
  BuildingInput,
  Entrance,
  EntranceInput,
  Floor,
  FloorInput,
  Room,
  RoomInput,
} from '@/types/api';

// ---- Building ---------------------------------------------------------------

export const buildingSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(200),
  content: z.string().max(10000),
  latitude: optionalNumber(-90, 90),
  longitude: optionalNumber(-180, 180),
  /** '' = no campus. */
  campusId: z.string(),
});
export type BuildingValues = z.infer<typeof buildingSchema>;

export const toBuildingForm = (building?: Building | null): BuildingValues => ({
  name: building?.name ?? '',
  content: building?.content ?? '',
  latitude: building?.latitude?.toString() ?? '',
  longitude: building?.longitude?.toString() ?? '',
  campusId: building?.campusId ?? '',
});

/** A missing coordinate stays `null` (zero is a valid coordinate). */
export const toBuildingInput = (values: BuildingValues): BuildingInput => ({
  name: values.name.trim(),
  content: values.content.trim(),
  latitude: toNumberOrNull(values.latitude),
  longitude: toNumberOrNull(values.longitude),
  // The API keeps the current campus when campusId is null/missing; an empty string detaches the building.
  campusId: values.campusId,
});

// ---- Floor ------------------------------------------------------------------

export const floorSchema = z.object({
  floorNumber: z
    .string()
    .trim()
    .min(1, 'Floor number is required.')
    .refine((value) => Number.isInteger(Number(value)), 'Floor number must be an integer.'),
  name: z.string().trim().max(200),
  floorPlanUrl: optionalUrl,
  sourceUrl: optionalUrl,
  verified: z.boolean(),
});
export type FloorValues = z.infer<typeof floorSchema>;

export const toFloorForm = (floor?: Floor | null): FloorValues => ({
  floorNumber: String(floor?.floorNumber ?? 0),
  name: floor?.name ?? '',
  floorPlanUrl: floor?.floorPlanUrl ?? '',
  sourceUrl: floor?.sourceUrl ?? '',
  verified: floor?.verified ?? false,
});

export const toFloorInput = (values: FloorValues): FloorInput => ({
  floorNumber: Number(values.floorNumber),
  name: emptyToNull(values.name),
  floorPlanUrl: emptyToNull(values.floorPlanUrl),
  sourceUrl: emptyToNull(values.sourceUrl),
  verified: values.verified,
});

// ---- Room -------------------------------------------------------------------

export const roomSchema = z.object({
  roomCode: z.string().trim().min(1, 'Room code is required.').max(100),
  name: z.string().trim().max(200),
  roomType: z.string().trim().max(200),
  description: z.string().max(5000),
  localX: optionalNumber(),
  localY: optionalNumber(),
  localZ: optionalNumber(),
  sourceUrl: optionalUrl,
  verified: z.boolean(),
});
export type RoomValues = z.infer<typeof roomSchema>;

export const toRoomForm = (room?: Room | null): RoomValues => ({
  roomCode: room?.roomCode ?? '',
  name: room?.name ?? '',
  roomType: room?.roomType ?? '',
  description: room?.description ?? '',
  localX: room?.localX?.toString() ?? '',
  localY: room?.localY?.toString() ?? '',
  localZ: room?.localZ?.toString() ?? '',
  sourceUrl: room?.sourceUrl ?? '',
  verified: room?.verified ?? false,
});

export const toRoomInput = (values: RoomValues): RoomInput => ({
  roomCode: values.roomCode.trim(),
  name: emptyToNull(values.name),
  description: emptyToNull(values.description),
  roomType: emptyToNull(values.roomType),
  localX: toNumberOrNull(values.localX),
  localY: toNumberOrNull(values.localY),
  localZ: toNumberOrNull(values.localZ),
  sourceUrl: emptyToNull(values.sourceUrl),
  verified: values.verified,
});

// ---- Entrance (gate / destination point) -----------------------------------

export const entranceSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(200),
  latitude: requiredNumber(-90, 90, 'Latitude is required.'),
  longitude: requiredNumber(-180, 180, 'Longitude is required.'),
  isPrimary: z.boolean(),
  sortOrder: z
    .string()
    .trim()
    .refine(
      (value) => !value || (Number.isInteger(Number(value)) && Number(value) >= 0),
      'The order must be a whole number (0 or more).',
    ),
});
export type EntranceValues = z.infer<typeof entranceSchema>;

export const toEntranceForm = (
  entrance?: Entrance | null,
  defaults: { isPrimary?: boolean; sortOrder?: number } = {},
): EntranceValues => ({
  name: entrance?.name ?? '',
  latitude: entrance?.latitude?.toString() ?? '',
  longitude: entrance?.longitude?.toString() ?? '',
  isPrimary: entrance?.isPrimary ?? defaults.isPrimary ?? false,
  sortOrder: String(entrance?.sortOrder ?? defaults.sortOrder ?? 0),
});

export const toEntranceInput = (values: EntranceValues): EntranceInput => ({
  name: values.name.trim(),
  latitude: Number(values.latitude),
  longitude: Number(values.longitude),
  isPrimary: values.isPrimary,
  sortOrder: values.sortOrder.trim() ? Number(values.sortOrder) : 0,
});

/** Body that keeps an entrance unchanged except for the given fields (PUT replaces the record). */
export const entranceBody = (entrance: Entrance, patch: Partial<EntranceInput> = {}) => ({
  name: entrance.name ?? '',
  latitude: entrance.latitude,
  longitude: entrance.longitude,
  isPrimary: entrance.isPrimary,
  sortOrder: entrance.sortOrder,
  ...patch,
});
