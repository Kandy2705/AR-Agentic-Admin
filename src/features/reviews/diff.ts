import type { BuildingChangePayload, ChangeRequest } from '@/types/api';

const FIELDS: [keyof BuildingChangePayload, string][] = [
  ['name', 'Name'],
  ['content', 'Description'],
  ['latitude', 'Latitude'],
  ['longitude', 'Longitude'],
  ['campusId', 'Campus'],
];

export interface DiffRow {
  field: keyof BuildingChangePayload;
  label: string;
  before: string;
  after: string;
  changed: boolean;
}

/**
 * Field-by-field comparison of a change request: `previous` (snapshot when requested)
 * vs `payload` (proposed). A field missing from the payload is unchanged.
 */
export function diffRows(
  request: Pick<ChangeRequest, 'action' | 'payload' | 'previous'>,
  display: (field: keyof BuildingChangePayload, value: unknown) => string,
): DiffRow[] {
  const previous = request.previous ?? {};
  return FIELDS.map(([field, label]) => {
    const proposed = Object.hasOwn(request.payload ?? {}, field);
    const beforeValue = request.action === 'Create' ? undefined : previous[field];
    const afterValue = proposed ? request.payload[field] : beforeValue;
    const before = request.action === 'Create' ? '' : display(field, beforeValue);
    const after = display(field, afterValue);
    return { field, label, before, after, changed: proposed && before !== after };
  });
}
