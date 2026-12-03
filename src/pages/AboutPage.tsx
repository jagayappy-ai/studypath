import {
  AlertTriangle,
  ArrowUpRight,
  Database,
  Heart,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { useDataMeta } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { formatDate } from '@/lib/format';
import type { DataMeta } from '@/types';
import { useSeo } from '@/hooks/useSeo';

type SourceKey = keyof DataMeta['sources'];
const SOURCES: SourceKey[] = ['dtm', 'scorecard', 'wikidata', 'media', 'rates', 'hipolabs'];

function DataSources() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { data } = useDataMeta();
  return (
    <section className="card p-6 sm:p-7" aria-labelledby="sources-title">
      <h2 id="sources-title" className="text-xl font-extrabold">
        {t('about.sourcesTitle')}
      </h2>
      <p className="text-muted mt-2 text-sm">{t('about.sourcesText')}</p>
      <ul className="mt-5 space-y-3">
        {SOURCES.map((key) => (
          <li key={key} className="border-line rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href={data?.sources[key]}
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink hover:text-primary inline-flex items-center gap-1 font-semibold"
              >
                {t(`source.names.${key}`)}
                <ArrowUpRight className="size-3.5" aria-hidden />
                <span className="sr-only">({t('common.opensInNewTab')})</span>
              </a>
              {data?.updated[key] && (
                <span className="text-muted text-xs">
                  {t('source.updated', { date: formatDate(data.updated[key]!, locale) })}
                </span>
              )}
            </div>
            <p className="text-muted mt-1.5 flex items-start gap-2 text-sm">
              <ShieldCheck className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
              {t(`about.sources.${key}`)}
            </p>
          </li>
        ))}
      </ul>
      <p className="bg-accent-soft text-accent-ink mt-5 flex items-start gap-2 rounded-xl p-4 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t('about.approxText')}
      </p>
    </section>
  );
}

export default function AboutPage() {
  useSeo({ page: 'about', path: '/about' });
  const { t } = useTranslation();
  const blocks = [
    { icon: Heart, title: t('about.whyTitle'), text: t('about.whyText') },
    { icon: Database, title: t('about.dataTitle'), text: t('about.dataText') },
    { icon: ShieldAlert, title: t('about.disclaimerTitle'), text: t('about.disclaimerText') },
    { icon: Sparkles, title: t('about.next'), text: t('about.nextText') },
  ];
  return (
    <>
      <PageHeader title={t('about.title')} subtitle={t('about.lead')} />
      <div className="container-page grid gap-6 py-12 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <DataSources />
        <div className="space-y-5">
          {blocks.map(({ icon: Icon, title, text }) => (
            <section key={title} className="card p-6 sm:p-7">
              <h2 className="flex items-center gap-3 text-xl font-extrabold">
                <span className="bg-accent-soft text-accent-ink grid size-10 place-items-center rounded-xl">
                  <Icon className="size-5" aria-hidden />
                </span>
                {title}
              </h2>
              <p className="text-muted mt-4 leading-relaxed">{text}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
