import { Award, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber, formatUsd } from '@/lib/format';
import { Panel } from './shared';

export function CostsTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const range =
    u.tuitionUsd.max === 0
      ? t('common.free')
      : u.tuitionUsd.min === u.tuitionUsd.max
        ? formatUsd(u.tuitionUsd.min, locale)
        : `${formatUsd(u.tuitionUsd.min, locale)} – ${formatUsd(u.tuitionUsd.max, locale)}`;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
      <Panel title={t('university.costs.title')}>
        <div className="flex items-start gap-3">
          <span className="bg-primary-soft text-primary grid size-11 shrink-0 place-items-center rounded-xl">
            <Wallet className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-muted text-sm">{t('university.costs.range')}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{range}</p>
            <p className="text-muted text-sm">{t('common.perYear')}</p>
          </div>
        </div>
        {u.local && (
          <p className="bg-bg mt-5 rounded-xl p-4 text-sm">
            <span className="text-muted">{t('university.quotas.fee')}: </span>
            <strong>
              {t('common.contractUzs', { amount: formatNumber(u.local.contractFeeUzs, locale) })}
            </strong>
          </p>
        )}
        <p className="text-muted mt-5 text-sm">{t('university.costs.living')}</p>
      </Panel>
      <Panel title={t('university.costs.scholarships')}>
        {u.scholarships.length === 0 ? (
          <p className="text-muted">{t('university.costs.none')}</p>
        ) : (
          <ul className="space-y-4">
            {u.scholarships.map((s) => (
              <li key={s.id} className="border-line rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-sans text-base font-bold">
                    <Award className="text-accent size-4" aria-hidden />
                    {l(s.name)}
                  </h3>
                  <Badge
                    tone={s.coverage === 'full' || s.coverage === 'grant' ? 'success' : 'accent'}
                  >
                    {t(`coverage.${s.coverage}`)}
                  </Badge>
                </div>
                {s.amount && <p className="text-ink mt-2 text-sm font-semibold">{l(s.amount)}</p>}
                <p className="text-muted mt-1 text-sm">{l(s.description)}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
