import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  className?: string;
}

function pages(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set(
    [1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total),
  );
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

export function Pagination({ page, pageCount, onChange, className }: PaginationProps) {
  const { t } = useTranslation();
  if (pageCount <= 1) return null;
  const btn =
    'grid h-10 min-w-10 place-items-center rounded-lg px-2 text-sm font-semibold transition-colors disabled:opacity-40 disabled:pointer-events-none';
  return (
    <nav
      aria-label={t('pagination.label')}
      className={cn('flex items-center justify-center gap-1', className)}
    >
      <button
        type="button"
        className={cn(btn, 'hover:bg-surface-2')}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label={t('pagination.prev')}
      >
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      {pages(page, pageCount).map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="text-muted px-1" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={t('pagination.page', { page: p })}
            className={cn(btn, p === page ? 'bg-primary text-on-primary' : 'hover:bg-surface-2')}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        className={cn(btn, 'hover:bg-surface-2')}
        onClick={() => onChange(page + 1)}
        disabled={page >= pageCount}
        aria-label={t('pagination.next')}
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
