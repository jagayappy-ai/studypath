import type { CountryCode } from '@/types';
import { FLAGS } from './flags';
import { cn } from '@/lib/cn';

interface FlagProps {
  code: string;
  /** Accessible name; omit when the country name is shown next to the flag. */
  label?: string;
  className?: string;
}

/** Small SVG flag with a hairline border so white flags stay visible. */
export function Flag({ code, label, className }: FlagProps) {
  const Svg = FLAGS[code as CountryCode];
  if (!Svg) return null;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/15',
        className ?? 'h-3.5 w-[21px]',
      )}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <Svg className="size-full object-cover" />
    </span>
  );
}
