import { CalendarCheck2, CalendarClock, CircleCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/hooks/useLocale';
import { daysUntil, formatDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import { SourceNote } from '@/components/ui/SourceNote';
import { Panel } from './shared';

export function DeadlinesTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const sorted = [...u.deadlines].sort((a, b) => a.date.localeCompare(b.date));
  const nextIndex = sorted.findIndex((d) => daysUntil(d.date) >= 0);

  return (
    <Panel title={t('university.deadlines.title')} subtitle={t('university.deadlines.subtitle')}>
      <ol className="relative">
        {sorted.map((d, i) => {
          const days = daysUntil(d.date);
          const passed = days < 0;
          const isNext = i === nextIndex;
          const Icon = passed ? CircleCheck : isNext ? CalendarClock : CalendarCheck2;
          return (
            <li key={`${d.type}-${d.date}`} className="relative flex gap-4 pb-7 last:pb-0">
              {i < sorted.length - 1 && (
                <span
                  className={cn(
                    'absolute top-9 bottom-0 left-[17px] w-0.5',
                    passed ? 'bg-line' : 'bg-primary/25',
                  )}
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  'relative z-10 grid size-9 shrink-0 place-items-center rounded-full border-2',
                  passed && 'border-line bg-surface-2 text-muted',
                  isNext && 'border-accent bg-accent text-[#2b1a00]',
                  !passed && !isNext && 'border-primary/30 bg-surface text-primary',
                )}
              >
                <Icon className="size-4" aria-hidden />
              </span>
              <div className={cn('flex-1 pt-1.5', passed && 'opacity-60')}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-ink font-semibold">{t(`deadlineTypes.${d.type}`)}</p>
                  {passed && <Badge>{t('university.deadlines.passed')}</Badge>}
                  {isNext && <Badge tone="accent">{t('university.deadlines.next')}</Badge>}
                </div>
                <p className="text-muted mt-0.5 text-sm">
                  <time dateTime={d.date}>{formatDate(d.date, locale)}</time>
                  {!passed && <> · {t('university.deadlines.daysLeft', { count: days })}</>}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <SourceNote approximate website={u.website} className="mt-6" />
    </Panel>
  );
}
