import { Link } from 'react-router-dom';
import { MessageSquareQuote, PenLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAchievements } from '@/hooks/useAchievements';
import { usePublishedStories } from '@/hooks/toolQueries';
import type { PublishedStory } from '@/lib/letters';

/** Stories close to the user's own scores; all stories when the user has none. */
function similar(stories: PublishedStory[], mine: { ielts?: number; sat?: number; gpa?: number }) {
  if (mine.ielts === undefined && mine.sat === undefined && mine.gpa === undefined) return stories;
  return stories.filter(
    (s) =>
      (mine.ielts !== undefined && s.ielts != null && Math.abs(s.ielts - mine.ielts) <= 0.5) ||
      (mine.sat !== undefined && s.sat != null && Math.abs(s.sat - mine.sat) <= 100) ||
      (mine.gpa !== undefined && s.gpa != null && Math.abs(s.gpa - mine.gpa) <= 0.3),
  );
}

export function SimilarStories({ universityId }: { universityId: string }) {
  const { t } = useTranslation();
  const { data: stories = [] } = usePublishedStories(universityId);
  const { data: achievements = [] } = useAchievements();
  const best = (kind: string) => {
    const s = achievements
      .filter((a) => a.kind === kind && a.score != null)
      .map((a) => Number(a.score));
    return s.length ? Math.max(...s) : undefined;
  };
  const list = similar(stories, { ielts: best('ielts'), sat: best('sat'), gpa: best('gpa') });
  if (!list.length) return null;

  return (
    <details data-testid="similar-stories" className="card group mt-6 p-5">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2 font-bold">
        <MessageSquareQuote className="text-primary size-5" aria-hidden />
        {t('tools.stories.similar', { count: list.length })}
      </summary>
      <ul className="mt-4 space-y-3">
        {list.slice(0, 20).map((s) => (
          <li key={s.id} className="border-line rounded-xl border p-4 text-sm">
            <p className="font-semibold">
              {s.year} · {t(`tools.stories.results.${s.result}`)}
              {s.scholarship ? ` · ${s.scholarship}` : ''}
            </p>
            <p className="text-muted mt-1">
              {[
                s.gpa != null && `GPA ${s.gpa}`,
                s.ielts != null && `IELTS ${s.ielts}`,
                s.sat != null && `SAT ${s.sat}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {s.activities && <p className="mt-2">{s.activities}</p>}
            {s.advice && <p className="text-ink mt-2 italic">“{s.advice}”</p>}
          </li>
        ))}
      </ul>
      <Link
        to={`/stories/new?university=${universityId}`}
        className="text-primary mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold hover:underline"
      >
        <PenLine className="size-4" aria-hidden />
        {t('tools.stories.share')}
      </Link>
    </details>
  );
}
