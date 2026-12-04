import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Flag } from '@/components/ui/Flag';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { VerdictBadge } from '@/components/university/CanIApply';
import { useAchievements } from '@/hooks/useAchievements';
import { useLocale } from '@/hooks/useLocale';
import { matchRequirements } from '@/lib/achievements';
import { fetchMatchCandidates } from '@/services/matchService';

/** "Universities I can get into": best matches first. */
export function MyMatches() {
  const { t } = useTranslation();
  const { locale, country } = useLocale();
  const { data: achievements = [] } = useAchievements();
  const candidates = useQuery({
    queryKey: ['matchCandidates'],
    queryFn: fetchMatchCandidates,
    enabled: achievements.length > 0,
    staleTime: 30 * 60 * 1000,
  });

  if (!achievements.length)
    return <p className="text-muted text-sm">{t('myMatches.needAchievements')}</p>;
  if (candidates.isLoading)
    return <Loader2 className="text-muted size-5 animate-spin" aria-label={t('common.loading')} />;

  const list = (candidates.data ?? [])
    .map((u) => ({ u, m: matchRequirements(achievements, u.requirement) }))
    .filter(({ m }) => m.verdict === 'yes' || m.verdict === 'close')
    .sort((a, b) => b.m.score - a.m.score || (a.m.verdict === 'yes' ? -1 : 1))
    .slice(0, 40);

  if (!list.length) return <p className="text-muted text-sm">{t('myMatches.none')}</p>;
  return (
    <ul className="divide-line divide-y" data-testid="my-matches">
      {list.map(({ u, m }) => (
        <li key={u.id}>
          <Link
            to={`/university/${u.id}`}
            className="hover:bg-surface-2/60 -mx-2 flex min-h-14 items-center gap-3 rounded-lg px-2 py-2"
          >
            <UniversityLogo src={u.logo} name={u.name} className="size-10 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold break-words">{u.names[locale] ?? u.name}</span>
              <span className="text-muted flex items-center gap-1.5 text-xs">
                <Flag code={u.country} />
                {country(u.country)}
              </span>
            </span>
            <VerdictBadge verdict={m.verdict!} className="shrink-0 text-xs" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
