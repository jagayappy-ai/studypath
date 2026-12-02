import { Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { cn } from '@/lib/cn';

export function RankBadge({
  university,
  className,
}: {
  university: Pick<University, 'rank' | 'section'>;
  className?: string;
}) {
  const { t } = useTranslation();
  const label = university.section === 'local' ? t('common.nationalRank') : t('common.worldRank');
  return (
    <span
      title={label}
      className={cn(
        'bg-surface/95 text-ink inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold shadow-[var(--shadow-soft)]',
        className,
      )}
    >
      <Trophy className="text-accent size-3.5" aria-hidden />
      <span className="sr-only">{label}:</span>#{university.rank}
      <span className="text-muted font-semibold">
        {university.section === 'local' ? 'UZ' : 'QS'}
      </span>
    </span>
  );
}
