import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ChevronDown, Clock, Globe2, Route, School } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Flag } from '@/components/ui/Flag';
import { useReference } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/cn';
import type { FieldId } from '@/types';
import { fetchRoadmap, roadmapKey, STAGES, type Track } from '@/services/roadmapService';

/** "How to prepare": grade by grade, abroad or in Uzbekistan, plus "Am I late?". */
export function Roadmap({
  fields = [],
  defaultTrack = 'uzbekistan',
  className,
}: {
  fields?: FieldId[];
  defaultTrack?: Track;
  className?: string;
}) {
  const { t } = useTranslation();
  const { l } = useLocale();
  const [track, setTrack] = useState<Track>(defaultTrack);
  const { data: steps = [] } = useQuery({
    queryKey: roadmapKey,
    queryFn: fetchRoadmap,
    staleTime: 30 * 60 * 1000,
  });
  const { data: ref } = useReference();
  const subjects = [
    ...new Set(fields.flatMap((f) => ref?.fields.find((x) => x.id === f)?.schoolSubjects ?? [])),
  ];
  const mine = steps.filter((s) => s.track === track);
  const late = mine.filter((s) => s.stage === 'late');
  if (!steps.length) return null;

  return (
    <section className={cn('card p-5 sm:p-7', className)} data-testid="roadmap">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="bg-primary-soft text-primary grid size-10 shrink-0 place-items-center rounded-xl">
            <Route className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-extrabold sm:text-xl">{t('roadmap.title')}</h2>
            <p className="text-muted mt-0.5 text-sm">{t('roadmap.subtitle')}</p>
          </div>
        </div>
        <div
          role="group"
          aria-label={t('roadmap.track')}
          className="border-line bg-surface-2 inline-flex rounded-full border p-1"
        >
          {(['uzbekistan', 'abroad'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={track === k}
              onClick={() => setTrack(k)}
              className={cn(
                'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors',
                track === k ? 'bg-accent text-[#1f1300]' : 'text-muted hover:text-ink',
              )}
            >
              {k === 'uzbekistan' ? <Flag code="UZ" /> : <Globe2 className="size-4" aria-hidden />}
              {t(`roadmap.tracks.${k}`)}
            </button>
          ))}
        </div>
      </div>

      {subjects.length > 0 && (
        <p className="bg-bg mt-5 flex items-start gap-2 rounded-xl p-3 text-sm">
          <School className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <strong>{t('roadmap.focus')}:</strong>{' '}
            {subjects
              .map((s) => t(`fieldPage.subjects.${s}` as 'fieldPage.subjects.math'))
              .join(', ')}
          </span>
        </p>
      )}

      <ol className="mt-6 space-y-5">
        {STAGES.map((stage) => {
          const list = mine.filter((s) => s.stage === stage);
          if (!list.length) return null;
          return (
            <li key={stage} className="grid gap-3 sm:grid-cols-[7rem_1fr]">
              <span className="text-primary font-display text-base font-extrabold">
                {t(`roadmap.stages.${stage}`)}
              </span>
              <ul className="border-line space-y-3 border-l-2 pl-4">
                {list.map((s) => (
                  <li key={s.id}>
                    <h3 className="font-sans text-base font-bold">{l(s.title)}</h3>
                    <p className="text-muted mt-1 text-sm leading-relaxed">{l(s.body)}</p>
                    {s.source_url && (
                      <a
                        href={s.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary mt-1 inline-flex min-h-8 items-center gap-1 text-xs font-semibold"
                      >
                        {new URL(s.source_url).hostname.replace(/^www\./, '')}
                        <ArrowUpRight className="size-3" aria-hidden />
                        <span className="sr-only">({t('common.opensInNewTab')})</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>

      {late.length > 0 && (
        <details className="group border-line mt-6 rounded-xl border" data-testid="roadmap-late">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-bold">
            <Clock className="text-accent-ink size-4" aria-hidden />
            <span className="flex-1">{t('roadmap.late')}</span>
            <ChevronDown
              className="text-muted size-4 transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <ul className="space-y-3 px-4 pb-4">
            {late.map((s) => (
              <li key={s.id}>
                <h3 className="font-sans text-sm font-bold">{l(s.title)}</h3>
                <p className="text-muted mt-0.5 text-sm leading-relaxed">{l(s.body)}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
