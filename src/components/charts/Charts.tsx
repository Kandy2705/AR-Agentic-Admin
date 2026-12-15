import { useId, useState, type MouseEvent } from 'react';
import { useI18n } from '@/i18n/context';
import { cn } from '@/lib/cn';
import { niceMax, SERIES } from './scale';

/**
 * Small dependency-free charts (plain SVG / CSS). Every chart has an accessible name, a
 * hover tooltip and a visually hidden data table, so values never depend on colour alone.
 */

function DataTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {row.map((cell, c) => (c === 0 ? <th key={c}>{cell}</th> : <td key={c}>{cell}</td>))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export interface ColumnDatum {
  label: string;
  value: number;
}

/** Vertical bars (e.g. navigations by hour of day). */
export function ColumnChart({
  title,
  data,
  valueLabel,
  labelEvery = 1,
  height = 176,
}: {
  title: string;
  data: readonly ColumnDatum[];
  valueLabel: string;
  /** Show every n-th category label under the axis. */
  labelEvery?: number;
  height?: number;
}) {
  const { formatNumber } = useI18n();
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const peak = data.reduce((best, d, i) => (d.value > (data[best]?.value ?? -1) ? i : best), 0);

  return (
    <figure aria-label={title} className="relative">
      <div className="flex gap-2">
        <div
          aria-hidden
          className="flex flex-col justify-between text-right text-[11px] text-muted tabular-nums"
          style={{ height }}
        >
          <span>{formatNumber(max)}</span>
          <span>{formatNumber(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            aria-hidden
            className="relative flex items-end gap-[2px] border-b border-slate-300"
            style={{ height }}
            onMouseLeave={() => setActive(null)}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
            {data.map((d, index) => (
              <div
                key={d.label}
                onMouseEnter={() => setActive(index)}
                className="relative flex h-full min-w-0 flex-1 items-end"
              >
                <div
                  className={cn(
                    'w-full rounded-t-[4px] transition-colors',
                    active === index || (active === null && index === peak && d.value > 0)
                      ? 'bg-brand-600'
                      : 'bg-brand-400/80',
                  )}
                  style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }}
                />
              </div>
            ))}
            {active !== null && data[active] && (
              <div
                className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-pop"
                style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
              >
                <strong>{data[active].label}</strong> · {valueLabel}:{' '}
                {formatNumber(data[active].value)}
              </div>
            )}
          </div>
          <div aria-hidden className="mt-1 flex gap-[2px] text-[11px] text-muted">
            {data.map((d, index) => (
              <span key={d.label} className="min-w-0 flex-1 overflow-visible text-center">
                {index % labelEvery === 0 ? d.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
      <DataTable
        caption={title}
        headers={['', valueLabel]}
        rows={data.map((d) => [d.label, d.value])}
      />
    </figure>
  );
}

export interface LineSeries {
  name: string;
  values: readonly number[];
}

/** Several series over the same categories (e.g. searches / navigations / arrivals by day). */
export function LineChart({
  title,
  labels,
  series,
  height = 200,
}: {
  title: string;
  labels: readonly string[];
  series: readonly LineSeries[];
  height?: number;
}) {
  const { formatNumber } = useI18n();
  const clipId = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const width = 1000;
  const count = labels.length;
  const x = (index: number) => (count <= 1 ? width / 2 : (index / (count - 1)) * width);
  const y = (value: number) => height - (value / max) * height;

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !count) return;
    const ratio = (event.clientX - box.left) / box.width;
    setActive(Math.max(0, Math.min(count - 1, Math.round(ratio * (count - 1)))));
  };

  return (
    <figure aria-label={title}>
      <ul aria-hidden className="mb-3 flex flex-wrap gap-4 text-xs text-muted">
        {series.map((s, index) => (
          <li key={s.name} className="flex items-center gap-1.5">
            <span className={cn('h-0.5 w-4 rounded-full', SERIES[index % SERIES.length].dot)} />
            {s.name}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <div
          aria-hidden
          className="flex flex-col justify-between text-right text-[11px] text-muted tabular-nums"
          style={{ height }}
        >
          <span>{formatNumber(max)}</span>
          <span>{formatNumber(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            aria-hidden
            className="relative"
            style={{ height }}
            onMouseMove={onMove}
            onMouseLeave={() => setActive(null)}
          >
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y="-2" width={width} height={height + 4} />
                </clipPath>
              </defs>
              {[0, 0.5, 1].map((f) => (
                <line
                  key={f}
                  x1="0"
                  x2={width}
                  y1={height * f}
                  y2={height * f}
                  className={f === 1 ? 'stroke-slate-300' : 'stroke-line'}
                  strokeDasharray={f === 1 ? undefined : '4 4'}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <g clipPath={`url(#${clipId})`}>
                {series.map((s, index) => (
                  <polyline
                    key={s.name}
                    fill="none"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    className={SERIES[index % SERIES.length].stroke}
                    points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
                  />
                ))}
              </g>
              {active !== null && (
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1="0"
                  y2={height}
                  className="stroke-slate-400"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
            {active !== null && labels[active] !== undefined && (
              <div
                className={cn(
                  'pointer-events-none absolute top-2 z-10 rounded-lg bg-ink px-3 py-2 text-xs whitespace-nowrap text-white shadow-pop',
                  active > count / 2 ? '-translate-x-[calc(100%+8px)]' : 'translate-x-2',
                )}
                style={{ left: `${(x(active) / width) * 100}%` }}
              >
                <strong className="block">{labels[active]}</strong>
                {series.map((s, index) => (
                  <span key={s.name} className="mt-0.5 flex items-center gap-1.5">
                    <span
                      className={cn('size-2 rounded-full', SERIES[index % SERIES.length].dot)}
                    />
                    {s.name}: {formatNumber(s.values[active] ?? 0)}
                  </span>
                ))}
              </div>
            )}
          </div>
          {count > 0 && (
            <div aria-hidden className="mt-1 flex justify-between text-[11px] text-muted">
              <span>{labels[0]}</span>
              {count > 2 && <span>{labels[Math.floor((count - 1) / 2)]}</span>}
              {count > 1 && <span>{labels[count - 1]}</span>}
            </div>
          )}
        </div>
      </div>
      <DataTable
        caption={title}
        headers={['', ...series.map((s) => s.name)]}
        rows={labels.map((label, i) => [label, ...series.map((s) => s.values[i] ?? 0)])}
      />
    </figure>
  );
}

export interface BarListItem {
  label: string;
  value: number;
}

/** Ranked horizontal bars with value and share (platforms, categories, ratings…). */
export function BarList({
  title,
  items,
  valueLabel,
}: {
  title: string;
  items: readonly BarListItem[];
  valueLabel: string;
}) {
  const { formatNumber } = useI18n();
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <figure aria-label={title}>
      <ul aria-hidden className="space-y-2.5">
        {items.map((item) => (
          <li key={item.label} title={`${item.label}: ${formatNumber(item.value)}`}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="truncate">{item.label}</span>
              <span className="shrink-0 text-muted tabular-nums">
                <strong className="font-semibold text-ink">{formatNumber(item.value)}</strong>
                {total > 0 && ` · ${Math.round((item.value / total) * 100)}%`}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-500"
                style={{ width: `${(item.value / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <DataTable
        caption={title}
        headers={['', valueLabel]}
        rows={items.map((item) => [item.label, item.value])}
      />
    </figure>
  );
}
