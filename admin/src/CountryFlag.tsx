import { hasFlag } from '@/lib/flags';
import { cn } from '@/lib/cn';

/** Uploaded flag if there is one, else the bundled SVG. */
export function CountryFlag({
  code,
  url,
  className,
}: {
  code: string;
  url?: string | null;
  className?: string;
}) {
  const src = url || (hasFlag(code) ? `/flags/${code}.svg` : '');
  return (
    <span
      className={cn(
        'bg-surface-2 inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/15',
        className,
      )}
      aria-hidden
    >
      {src && (
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
        />
      )}
    </span>
  );
}
