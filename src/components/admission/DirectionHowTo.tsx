import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, ExternalLink, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Direction, University } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { useSubject } from '@/hooks/useSubject';
import { DTM_MAX } from '@/lib/dtm';
import { formatNumber } from '@/lib/format';
import { DtmTestScheme } from './DtmTestScheme';

const DTM_PORTAL = 'https://my.uzbmb.uz';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-line bg-surface rounded-xl border px-3.5 py-3">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="text-ink mt-1 text-sm font-semibold">{children}</dd>
    </div>
  );
}

/** "Qanday kiriladi" for one DTM direction: test, scores, places, steps. */
export function DirectionHowTo({ d, university }: { d: Direction; university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const subject = useSubject();
  const years = [...d.scores].sort((a, b) => b[0] - a[0]).slice(0, 3);
  const [s1, s2] = d.subjects;
  const checker =
    s1 && s2 && d.degree === 'bachelor'
      ? `/checker?s1=${encodeURIComponent(s1)}&s2=${encodeURIComponent(s2)}`
      : null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {d.degree === 'master' ? (
        <section>
          <h4 className="text-ink text-sm font-bold">{t('howto.master.title')}</h4>
          <ol className="text-muted mt-2 space-y-2 text-sm">
            {[t('howto.master.step1'), t('howto.master.step2'), t('howto.master.step3')].map(
              (step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="bg-primary-soft text-primary grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ),
            )}
          </ol>
          <p className="text-muted mt-3 flex gap-2 text-xs">
            <Info className="mt-px size-3.5 shrink-0" aria-hidden />
            {t('howto.master.note')}
          </p>
        </section>
      ) : (
        <div className="space-y-5">
          <section>
            <h4 className="text-ink text-sm font-bold">{t('howto.dtm.testTitle')}</h4>
            <p className="text-muted mt-1 mb-3 text-xs">
              {t('howto.dtm.testLead', { max: DTM_MAX })}
            </p>
            <DtmTestScheme subjects={d.subjects} />
          </section>
          <section>
            <h4 className="text-ink text-sm font-bold">{t('howto.dtm.stepsTitle')}</h4>
            <ol className="text-muted mt-2 space-y-2 text-sm">
              {[
                t('howto.dtm.step1'),
                s1 && s2
                  ? t('howto.dtm.step2', { s1: subject(s1), s2: subject(s2) })
                  : t('howto.dtm.step2Generic'),
                t('howto.dtm.step3'),
              ].map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="bg-primary-soft text-primary grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
      <div className="space-y-5">
        <section>
          <h4 className="text-ink text-sm font-bold">{t('howto.dtm.scoresTitle')}</h4>
          {years.some((y) => y[2] != null) ? (
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {years.map(([year, , contract]) => (
                <li key={year} className="border-line bg-surface rounded-xl border px-3 py-2.5">
                  <p className="text-muted text-xs">{year}</p>
                  <p className="font-display text-ink mt-0.5 text-lg font-extrabold tabular-nums">
                    {contract != null ? formatNumber(contract, locale) : '—'}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mt-2 text-sm">{t('howto.dtm.noScores')}</p>
          )}
          <p className="text-muted mt-2 text-xs">{t('howto.dtm.grantNote', { max: DTM_MAX })}</p>
        </section>

        <dl className="grid grid-cols-2 gap-2">
          <Fact label={t('howto.dtm.places')}>
            {d.grantQuota != null || d.contractQuota != null ? (
              t('howto.dtm.placesValue', {
                grant: d.grantQuota ?? '—',
                contract: d.contractQuota ?? '—',
              })
            ) : (
              <span className="text-muted font-normal">{t('howto.dtm.placesUnknown')}</span>
            )}
          </Fact>
          <Fact label={t('howto.dtm.fee')}>
            {d.contractFee ? (
              t('howto.dtm.feeValue', { amount: formatNumber(d.contractFee, locale) })
            ) : (
              <span className="text-muted font-normal">{t('howto.dtm.feeUnknown')}</span>
            )}
          </Fact>
          <Fact label={t('howto.dtm.language')}>{t(`instructionLanguages.${d.language}`)}</Fact>
          <Fact label={t('howto.dtm.form')}>{t(`forms.${d.form}`)}</Fact>
        </dl>

        {d.degree === 'bachelor' && (
          <p className="bg-accent-soft text-accent-ink flex gap-2.5 rounded-xl p-3.5 text-xs leading-relaxed">
            <Award className="mt-px size-4 shrink-0" aria-hidden />
            {t('howto.dtm.certificate')}
          </p>
        )}

        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {checker && (
            <Link
              to={checker}
              className="text-primary inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline-offset-2 hover:underline"
            >
              {t('howto.checkChance')}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
          <a
            href={university.sourceUrl ?? DTM_PORTAL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted hover:text-ink inline-flex min-h-11 items-center gap-1.5 text-sm font-medium"
          >
            {t('howto.dtm.official')}
            <ExternalLink className="size-3.5" aria-hidden />
            <span className="sr-only">({t('common.opensInNewTab')})</span>
          </a>
        </div>
      </div>
    </div>
  );
}
