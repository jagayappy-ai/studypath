import { cn } from '@/lib/cn';
import { hasFlag } from '@/lib/flags';

interface FlagProps {
  code: string;
  /** Accessible name; omit when the country name is shown next to the flag. */
  label?: string;
  className?: string;
}

/** Small flag (static SVG from /flags) with a hairline border so white flags stay visible. */
export function Flag({ code, label, className }: FlagProps) {
  if (!hasFlag(code)) return null;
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
        src={`/flags/${code}.svg`}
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
