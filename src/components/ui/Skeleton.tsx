import { cn } from '@/lib/cn';

/** Neutral placeholder block with a soft shimmer. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'bg-surface-2 relative overflow-hidden rounded-md',
        'after:absolute after:inset-0 after:-translate-x-full after:animate-[shimmer_1.4s_infinite] after:bg-gradient-to-r after:from-transparent after:via-white/40 after:to-transparent dark:after:via-white/5',
        className,
      )}
    />
  );
}
