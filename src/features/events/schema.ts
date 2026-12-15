import { z } from 'zod';
import { emptyToNull } from '@/lib/utils';
import type { CampusEvent, CampusEventInput } from '@/types/api';

export const eventSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required.').max(200),
    description: z.string().max(4000),
    buildingId: z.string().min(1, 'Choose a building.'),
    roomId: z.string(),
    locationNote: z.string().trim().max(200),
    /** `<input type="datetime-local">` values, in the browser's time zone. */
    startTime: z.string().min(1, 'Start time is required.'),
    endTime: z.string().min(1, 'End time is required.'),
    publish: z.boolean(),
  })
  .refine((v) => !v.startTime || !v.endTime || Date.parse(v.endTime) > Date.parse(v.startTime), {
    path: ['endTime'],
    message: 'The end time must be after the start time.',
  });
export type EventValues = z.infer<typeof eventSchema>;

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO (UTC) → `YYYY-MM-DDTHH:mm` in local time for `datetime-local`. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `datetime-local` value (local time) → ISO-8601 UTC. */
export const fromLocalInput = (value: string) => new Date(value).toISOString();

export const toEventForm = (event?: CampusEvent | null, buildingId = ''): EventValues => ({
  title: event?.title ?? '',
  description: event?.description ?? '',
  buildingId: event?.buildingId ?? buildingId,
  roomId: event?.roomId ?? '',
  locationNote: event?.locationNote ?? '',
  startTime: toLocalInput(event?.startTime),
  endTime: toLocalInput(event?.endTime),
  publish: false,
});

export const toEventInput = (values: EventValues, allowPublish: boolean): CampusEventInput => ({
  title: values.title.trim(),
  description: emptyToNull(values.description),
  buildingId: values.buildingId,
  roomId: values.roomId || null,
  locationNote: emptyToNull(values.locationNote),
  startTime: fromLocalInput(values.startTime),
  endTime: fromLocalInput(values.endTime),
  ...(allowPublish && values.publish ? { publish: true } : {}),
});
