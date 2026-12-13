/**
 * Stand-in for `@/features/map` in page tests: Leaflet needs layout APIs jsdom lacks.
 * Use with `vi.mock('@/features/map', () => import('@/test/fake-map'))`.
 */
import type { LatLng } from '@/lib/geo';

export interface MapReference {
  id: string;
  position: LatLng;
  label: string;
}

/** The point the fake picker "clicks". */
const FAKE_POINT: LatLng = { lat: 10.7741234, lng: 106.6612345 };

export function LocationPicker({
  value,
  onChange,
  originLabel,
  references = [],
}: {
  value: LatLng | null;
  onChange: (point: LatLng) => void;
  origin?: LatLng | null;
  originLabel?: string;
  references?: MapReference[];
}) {
  return (
    <div data-testid="location-picker">
      <button type="button" onClick={() => onChange(FAKE_POINT)}>
        Pick test point
      </button>
      <output aria-label="Picked point">{value ? `${value.lat}, ${value.lng}` : 'none'}</output>
      {originLabel && <span>Origin marker: {originLabel}</span>}
      <ul aria-label="Map references">
        {references.map((reference) => (
          <li key={reference.id}>{reference.label}</li>
        ))}
      </ul>
    </div>
  );
}

export function BuildingsMap() {
  return <div data-testid="buildings-map" />;
}

export function BuildingLocationMap({
  label,
  entrances = [],
}: {
  label: string;
  rooms: MapReference[];
  entrances?: MapReference[];
}) {
  return (
    <ul aria-label={`Map of ${label}`}>
      {entrances.map((entrance) => (
        <li key={entrance.id}>Gate marker: {entrance.label}</li>
      ))}
    </ul>
  );
}
