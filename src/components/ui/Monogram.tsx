import { cn } from '@/lib/cn';

/** University logo mark: a monogram built from the short name. */
export function Monogram({ name, className }: { name: string; className?: string }) {
  const letters = name.replace(/[^A-Za-zÀ-ž]/g, '').slice(0, 4);
  return (
    <span
      aria-hidden
      className={cn(
        'border-line bg-surface font-display text-primary grid shrink-0 place-items-center rounded-xl border font-extrabold tracking-tight shadow-[var(--shadow-soft)]',
        letters.length > 3 ? 'text-[11px]' : 'text-sm',
        className ?? 'size-12',
      )}
    >
      {letters}
    </span>
  );
}
