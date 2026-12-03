import { AlertCircle, Flag as FlagIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/hooks/useLocale';
import { addMonths, formatDate } from '@/lib/format';
import { Panel } from './shared';

/** The deadline a preparation plan counts back from. */
function mainDeadline(u: University): string | undefined {
  const order = ['regular', 'dtm-exam', 'early', 'scholarship'];
  for (const type of order) {
    const d = u.deadlines.find((x) => x.type === type);
    if (d) return d.date;
  }
  return u.deadlines[0]?.date;
}

export function PrepareTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const deadline = mainDeadline(u);
  const today = new Date();
  const steps = [...u.prepPlan].sort((a, b) => b.monthsBefore - a.monthsBefore);

  return (
    <Panel title={t('university.prepare.title')} subtitle={t('university.prepare.subtitle')}>
      <ol className="space-y-4">
        {steps.map((s, i) => {
          const startBy = deadline
            ? addMonths(new Date(`${deadline}T00:00:00`), -s.monthsBefore)
            : null;
          const late = !!startBy && s.monthsBefore > 0 && startBy < today;
          return (
            <li
              key={i}
              className="border-line grid gap-4 rounded-xl border p-4 sm:grid-cols-[150px_1fr] sm:p-5"
            >
              <div>
                <span className="font-display text-primary text-3xl font-extrabold tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="text-muted mt-1 text-xs font-semibold">
                  {s.monthsBefore > 0
                    ? t('university.prepare.monthsBefore', { count: s.monthsBefore })
                    : t('university.prepare.atDeadline')}
                </p>
              </div>
              <div>
                <h3 className="font-sans text-base font-bold">{l(s.title)}</h3>
                <p className="text-muted mt-1 text-sm">{l(s.description)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {startBy && s.monthsBefore > 0 && !late && (
                    <Badge tone="primary">
                      <FlagIcon className="size-3" aria-hidden />
                      {t('university.prepare.startBy', { date: formatDate(startBy, locale) })}
                    </Badge>
                  )}
                  {late && (
                    <Badge tone="accent">
                      <AlertCircle className="size-3" aria-hidden />
                      {t('university.prepare.late')}
                    </Badge>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {!u.curated && u.kind !== 'dtm' && (
        <p className="text-muted mt-6 text-xs">{t('university.generalGuidance')}</p>
      )}
    </Panel>
  );
}
