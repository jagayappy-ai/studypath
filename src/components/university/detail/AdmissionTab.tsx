import { ClipboardList, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber } from '@/lib/format';
import { Panel, ScoreTile } from './shared';

export function AdmissionTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const r = u.requirements;
  const tiles: { label: string; value?: number; suffix?: string; highlight?: boolean }[] = [
    {
      label: t('university.requirements.dtmGrant'),
      value: r.dtmGrant,
      suffix: t('university.requirements.dtmMax'),
      highlight: true,
    },
    {
      label: t('university.requirements.dtmContract'),
      value: r.dtmContract,
      suffix: t('university.requirements.dtmMax'),
    },
    { label: t('university.requirements.gpa'), value: r.gpa, suffix: '/ 5' },
    { label: t('university.requirements.ielts'), value: r.ielts, highlight: !r.dtmGrant },
    { label: t('university.requirements.toefl'), value: r.toefl },
    { label: t('university.requirements.duolingo'), value: r.duolingo },
    { label: t('university.requirements.sat'), value: r.sat },
    { label: t('university.requirements.act'), value: r.act },
  ];
  return (
    <div className="space-y-6">
      <Panel
        title={t('university.requirements.title')}
        subtitle={t('university.requirements.subtitle')}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {tiles
            .filter((tile) => tile.value !== undefined)
            .map((tile) => (
              <ScoreTile
                key={tile.label}
                label={tile.label}
                value={tile.value}
                suffix={tile.suffix}
                highlight={tile.highlight}
              />
            ))}
        </div>
        {r.internalExam && (
          <div className="border-line bg-bg mt-5 flex gap-3 rounded-xl border p-4">
            <ClipboardList className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">{t('university.requirements.internalExam')}</p>
              <p className="text-muted mt-1 text-sm">
                {t('university.requirements.internalExamText')}
              </p>
            </div>
          </div>
        )}
        {r.notes && (
          <p className="bg-accent-soft text-accent-ink mt-5 flex gap-2.5 rounded-xl p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <strong>{t('university.requirements.notes')}:</strong> {l(r.notes)}
            </span>
          </p>
        )}
      </Panel>
      {u.local && (
        <Panel title={t('university.quotas.title')}>
          <div className="grid gap-3 sm:grid-cols-3">
            <ScoreTile
              label={t('university.quotas.grant')}
              value={u.local.grantQuota ? formatNumber(u.local.grantQuota, locale) : '—'}
              highlight
            />
            <ScoreTile
              label={t('university.quotas.contract')}
              value={formatNumber(u.local.contractQuota, locale)}
            />
            <ScoreTile
              label={t('university.quotas.fee')}
              value={formatNumber(u.local.contractFeeUzs / 1_000_000, locale)}
              suffix={locale === 'en' ? 'mln so‘m' : locale === 'ru' ? 'млн сум' : 'mln soʻm'}
            />
          </div>
        </Panel>
      )}
    </div>
  );
}
