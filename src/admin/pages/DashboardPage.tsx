import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Flag,
  Globe2,
  Landmark,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatNumber } from '@/lib/format';
import { getStats, getSyncRuns } from '../api';
import { SyncRuns } from '../SyncRuns';
import { Card, ErrorBox, PageTitle } from '../ui';

const TILES = [
  { key: 'users', icon: Users, to: '/admin/users' },
  { key: 'universities', icon: Building2, to: '/admin/universities' },
  { key: 'foreign', icon: Globe2, to: '/admin/universities?section=foreign' },
  { key: 'local', icon: Landmark, to: '/admin/universities?section=local' },
  { key: 'programs', icon: BookOpen, to: '/admin/universities' },
  { key: 'countries', icon: Flag, to: '/admin/countries' },
  { key: 'unverified', icon: ShieldAlert, to: '/admin/universities' },
] as const;

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: getStats });
  const runs = useQuery({ queryKey: ['admin', 'syncRuns', 5], queryFn: () => getSyncRuns(5) });

  return (
    <>
      <PageTitle title={t('admin.dashboard.title')} text={t('admin.dashboard.text')} />
      <ErrorBox error={stats.error} />
      <ul
        className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4"
        data-testid="admin-stats"
      >
        {TILES.map(({ key, icon: Icon, to }) => (
          <li key={key}>
            <Link
              to={to}
              className="card hover:border-primary/40 flex items-center gap-3 p-4 transition-colors"
            >
              <span className="bg-primary-soft text-primary grid size-11 shrink-0 place-items-center rounded-xl">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="text-muted block truncate text-xs font-semibold">
                  {t(`admin.dashboard.${key}`)}
                </span>
                {stats.data ? (
                  <span className="block text-xl font-extrabold tabular-nums" data-stat={key}>
                    {formatNumber(stats.data[key], i18n.language)}
                  </span>
                ) : (
                  <Skeleton className="mt-1 h-6 w-16" />
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Card
        className="mt-6"
        title={t('admin.dashboard.lastSyncs')}
        action={
          <Link
            to="/admin/sync"
            className="text-primary inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
          >
            {t('admin.dashboard.allSyncs')}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <ErrorBox error={runs.error} />
        {runs.data ? (
          <SyncRuns runs={runs.data} withLog={false} />
        ) : (
          <Skeleton className="h-24 w-full" />
        )}
      </Card>
    </>
  );
}
