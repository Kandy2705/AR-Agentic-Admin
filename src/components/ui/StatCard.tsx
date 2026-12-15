import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';

const tones = {
  brand: 'bg-brand-50 text-brand-600',
  sky: 'bg-sky-50 text-sky-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  slate: 'bg-slate-100 text-slate-600',
} as const;

export type StatTone = keyof typeof tones;

/** A KPI tile: label, headline value and an optional hint; a link when `to` is given. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  to,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  to?: string;
  className?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] text-muted">{label}</p>
        {Icon && (
          <span
            className={cn(
              'inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
              tones[tone],
            )}
          >
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <strong className="mt-1 block text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </strong>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </>
  );
  const classes = cn(
    'block rounded-card border border-line bg-white p-4 shadow-card sm:p-5',
    to && 'transition hover:-translate-y-0.5 hover:border-brand-200',
    className,
  );
  return to ? (
    <Link to={to} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
