import { useCostItems, type CostItem } from '@/hooks/costQueries';
import { ArrowUpRight, Calculator } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDataMeta } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';

/** Every cost of studying there, in so'm, from admin-entered amounts with sources. */
export function FullCost({
  universityId,
  className,
}: {
  universityId: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const { locale, l } = useLocale();
  const meta = useDataMeta();
  const { data = [] } = useCostItems(universityId);
  const usd = meta.data?.usdUzs;
  const toUzs = (c: CostItem) =>
    c.currency === 'UZS'
      ? Number(c.amount)
      : c.currency === 'USD' && usd
        ? Number(c.amount) * usd
        : null;
  const items = data.filter((c) => toUzs(c) !== null);
  if (!items.length) return null;

  // First year: a monthly cost counts 12 times.
  const yearly = (c: CostItem) => toUzs(c)! * (c.per === 'month' ? 12 : 1);
  const sum = (list: CostItem[]) => list.reduce((a, c) => a + yearly(c), 0);
  const before = items.filter((c) => c.stage === 'before');
  const after = items.filter((c) => c.stage === 'after');
  const som = (n: number) => `${formatNumber(Math.round(n), locale)} ${t('tools.guide.som')}`;
  const totals = [
    { key: 'before', value: sum(before) },
    { key: 'firstYear', value: sum(after) },
    { key: 'withGrant', value: sum(before) + sum(after.filter((c) => !c.grant_covers)) },
  ] as const;

  const table = (list: CostItem[], title: string) =>
    list.length > 0 && (
      <div className="mt-4">
        <h3 className="text-sm font-bold">{title}</h3>
        <ul className="mt-2 divide-y divide-[var(--color-line)] text-sm">
          {list.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2"
            >
              <span className="min-w-0">
                {t(`tools.cost.kinds.${c.kind as 'tuition'}`)}
                {c.note && <span className="text-muted"> · {l(c.note)}</span>}
                {c.grant_covers && (
                  <span className="text-success"> · {t('tools.cost.covered')}</span>
                )}
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('tools.guide.source')}
                  className="text-primary ml-1 inline-flex align-middle"
                >
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              </span>
              <span className="font-semibold tabular-nums">
                {som(toUzs(c)!)}
                {c.per !== 'once' && (
                  <span className="text-muted font-normal"> / {t(`tools.cost.per.${c.per}`)}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <section data-testid="full-cost" className={cn('card p-5 sm:p-7', className)}>
      <h2 className="flex items-center gap-2 text-xl font-extrabold">
        <Calculator className="text-primary size-5" aria-hidden />
        {t('tools.cost.title')}
      </h2>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {totals.map((x) => (
          <div key={x.key} className="bg-surface-2 rounded-xl p-4">
            <dt className="text-muted text-xs">{t(`tools.cost.totals.${x.key}`)}</dt>
            <dd className="mt-1 text-lg font-extrabold tabular-nums">{som(x.value)}</dd>
          </div>
        ))}
      </dl>
      {table(before, t('tools.cost.beforeTitle'))}
      {table(after, t('tools.cost.afterTitle'))}
      {usd && (
        <p className="text-muted mt-4 text-xs">
          {t('tools.guide.rate', {
            rate: formatNumber(usd, locale),
            date: meta.data?.updated.rates ?? '',
          })}
        </p>
      )}
    </section>
  );
}
