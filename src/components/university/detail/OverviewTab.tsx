import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber } from '@/lib/format';
import { Fact, Panel } from './shared';

export function OverviewTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Panel title={t('university.about')}>
        <p className="text-ink text-[17px] leading-relaxed">{l(u.description)}</p>
        <h3 className="text-muted mt-8 text-sm font-bold">{t('university.fields')}</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {u.fields.map((f) => (
            <li key={f}>
              <Badge tone="primary" className="px-2.5 py-1 text-sm">
                {t(`fields.${f}`)}
              </Badge>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={t('university.keyFacts')}>
        <dl>
          <Fact
            label={u.section === 'local' ? t('common.nationalRank') : t('common.worldRank')}
            value={`#${u.rank}`}
          />
          <Fact label={t('common.founded')} value={u.founded} />
          <Fact label={t('common.students')} value={formatNumber(u.students, locale)} />
          <Fact label={t('common.acceptance')} value={`${u.acceptanceRate}%`} />
          <Fact
            label={t('university.languages')}
            value={u.languages.map((x) => t(`instructionLanguages.${x}`)).join(', ')}
          />
          <Fact
            label={t('university.intakes')}
            value={u.intakeMonths.map((m) => t(`months.${m}` as 'months.1')).join(', ')}
          />
          <Fact
            label={t('university.degrees')}
            value={u.degreeLevels.map((d) => t(`degrees.${d}`)).join(', ')}
          />
        </dl>
      </Panel>
    </div>
  );
}
