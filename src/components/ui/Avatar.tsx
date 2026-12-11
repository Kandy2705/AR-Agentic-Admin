import { useState } from 'react';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/utils';

/**
 * The user's profile picture from the backend's signed `avatarUrl` (valid one day), or their initials when
 * there is none or the link no longer loads.
 */
export function Avatar({
  name,
  src,
  size = 'md',
}: {
  name: string | null | undefined;
  src?: string | null;
  size?: 'md' | 'lg';
}) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const box = cn(
    'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
    size === 'lg' ? 'size-16 text-lg' : 'size-9 text-xs',
  );

  if (src && src !== brokenSrc) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        loading="lazy"
        referrerPolicy="no-referrer"
        className={cn(box, 'bg-slate-100 object-cover')}
        onError={() => setBrokenSrc(src)}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(box, 'bg-gradient-to-br from-brand-400 to-brand-600 font-semibold text-white')}
    >
      {initials(name)}
    </span>
  );
}
