import { useState } from 'react';
import { cn } from '@/lib/cn';
import { initialsOf } from '@/lib/initials';

interface UniversityLogoProps {
  src?: string;
  name: string;
  shortName?: string;
  className?: string;
}

/** Official logo when we have one, otherwise a clean initials badge. */
export function UniversityLogo({ src, name, shortName, className }: UniversityLogoProps) {
  const [failed, setFailed] = useState(false);
  const letters = initialsOf(name, shortName);
  return (
    <span
      className={cn(
        'border-line bg-surface grid shrink-0 place-items-center overflow-hidden rounded-xl border shadow-[var(--shadow-soft)]',
        className ?? 'size-12',
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          width={160}
          height={160}
          onError={() => setFailed(true)}
          className="size-full bg-white object-contain p-1"
        />
      ) : (
        <span
          aria-hidden
          className={cn(
            'font-display text-primary font-extrabold tracking-tight',
            letters.length > 3 ? 'text-[11px]' : 'text-sm',
          )}
        >
          {letters}
        </span>
      )}
    </span>
  );
}
