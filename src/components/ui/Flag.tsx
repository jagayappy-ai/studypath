import { cn } from '@/lib/cn';
import { hasFlag } from '@/lib/flags';
import { currentReference } from '@/services/db';

interface FlagProps {
  code: string;
  /** Accessible name; omit when the country name is shown next to the flag. */
  label?: string;
  className?: string;
}

/** Small flag (static SVG from /flags, or one uploaded in the admin panel) with a hairline border. */
export function Flag({ code, label, className }: FlagProps) {
  const src =
    currentReference()?.countryFlags.get(code) ??
    (hasFlag(code) ? `/flags/${code}.svg` : undefined);
  if (!src) return null;
  return (
    <span
      className={cn(
        'bg-surface-2 inline-flex shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/15',
        className ?? 'h-3.5 w-[21px]',
      )}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <img
        src={src}
        alt=""
        width={21}
        height={14}
        loading="lazy"
        decoding="async"
        className="size-full object-cover"
      />
    </span>
  );
}
