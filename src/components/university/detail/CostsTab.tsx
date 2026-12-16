import { Award, HeartHandshake, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber, formatUsd } from '@/lib/format';
import { SourceNote } from '@/components/ui/SourceNote';
import { DataSource } from '@/components/ui/DataSource';
import { useDataMeta } from '@/hooks/queries';
import { Panel } from './shared';
import { FullCost } from '@/components/tools/FullCost';

export function CostsTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const meta = useDataMeta();
  const usd = u.tuitionUsd;
  const uzs = (n: number) => t('common.uzs', { amount: formatNumber(n, locale) });
  const range = u.feeUzs
    ? u.feeUzs[0] === u.feeUzs[1]
      ? uzs(u.feeUzs[0])
      : `${uzs(u.feeUzs[0])} – ${uzs(u.feeUzs[1])}`
    : !usd
      ? null
      : usd.max === 0
        ? t('common.free')
        : usd.min === usd.max
          ? formatUsd(usd.min, locale)
          : `${formatUsd(usd.min, locale)} – ${formatUsd(usd.max, locale)}`;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
      <Panel title={t('university.costs.title')}>
        {range && (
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
        )}
        {u.feeUzs && usd && (
          <p className="bg-bg mt-5 rounded-xl p-4 text-sm">
            <span className="text-muted">{t('university.costs.inUsd')}: </span>
            <strong>
              {formatUsd(usd.min, locale)} – {formatUsd(usd.max, locale)}
            </strong>
            {meta.data?.usdUzs && (
              <span className="text-muted mt-1 block text-xs">
                {t('university.costs.rate', { rate: formatNumber(meta.data.usdUzs, locale) })}
              </span>
            )}
          </p>
        )}
        {u.feeUzs ? (
          <>
            <p className="text-muted mt-4 text-xs">{t('university.costs.feeNote')}</p>
            <SourceNote source="dtm" href={u.sourceUrl} className="mt-2" />
            <SourceNote source="rates" className="mt-1.5" />
          </>
        ) : usd && u.factsSource ? (
          <DataSource
            source={u.factsSource}
            officialUrl={u.admissionsUrl ?? u.website}
            className="mt-5"
          />
        ) : null}
        <p className="text-muted mt-5 text-sm">{t('university.costs.living')}</p>
      </Panel>
      {u.scholarships.length > 0 && (
        <Panel title={t('university.costs.scholarships')}>
          {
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
          }
          <Link to={`/parents/${u.id}`} className={buttonClass('outline', 'md', 'mt-4')}>
            <HeartHandshake className="size-4" aria-hidden />
            {t('tools.parent.button')}
          </Link>
        </Panel>
      )}
      <FullCost universityId={u.id} className="lg:col-span-2" />
    </div>
  );
}
