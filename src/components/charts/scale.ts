/** Series colours, fixed order (validated for colour-vision deficiencies). */
export const SERIES = [
  { bar: 'bg-brand-500', stroke: 'stroke-brand-500', dot: 'bg-brand-500' },
  { bar: 'bg-sky-500', stroke: 'stroke-sky-500', dot: 'bg-sky-500' },
  { bar: 'bg-amber-500', stroke: 'stroke-amber-500', dot: 'bg-amber-500' },
] as const;

/** A round "nice" maximum for the value axis. */
export function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= value) ?? 10;
  return step * magnitude;
}
