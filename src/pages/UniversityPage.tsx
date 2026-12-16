import { CanIApply } from '@/components/university/CanIApply';
import { UniversityAdminActions } from '@/components/university/AdminActions';
import type { ComponentType, ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  MapPin,
  Rocket,
  Wallet,
  ClipboardList,
  Users,
  HeartHandshake,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/buttonStyles';
import { Flag } from '@/components/ui/Flag';
import { Photo } from '@/components/ui/Photo';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState, EmptyState } from '@/components/ui/StateMessage';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { CompareButton, SaveButton } from '@/components/university/CollectionButtons';
import { RankBadge } from '@/components/university/RankBadge';
import { TuitionValue } from '@/components/university/UniversityCard';
import { useWhere } from '@/hooks/useWhere';
import { AdmissionTab } from '@/components/university/detail/AdmissionTab';
import { CostsTab } from '@/components/university/detail/CostsTab';
import { DeadlinesTab } from '@/components/university/detail/DeadlinesTab';
import { DocumentsTab } from '@/components/university/detail/DocumentsTab';
import { OverviewTab } from '@/components/university/detail/OverviewTab';
import { PrepareTab } from '@/components/university/detail/PrepareTab';
import { ProgramsTab } from '@/components/university/detail/ProgramsTab';
import { useUniversity } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber } from '@/lib/format';
import type { University } from '@/types';
import { useSeo } from '@/hooks/useSeo';
import { FactCheck } from '@/components/tools/FactCheck';
import { FeeWaiver } from '@/components/tools/FeeWaiver';
import { SimilarStories } from '@/components/tools/SimilarStories';
import { GirlsInfo } from '@/components/tools/GirlsInfo';
import { useCostItems } from '@/hooks/costQueries';

type TabId =
  'overview' | 'admission' | 'documents' | 'deadlines' | 'costs' | 'programs' | 'prepare';

const PANELS: Record<TabId, ComponentType<{ university: University }>> = {
  overview: OverviewTab,
  admission: AdmissionTab,
  documents: DocumentsTab,
  deadlines: DeadlinesTab,
  costs: CostsTab,
  programs: ProgramsTab,
  prepare: PrepareTab,
};

function DetailSkeleton() {
  return (
    <div aria-busy="true" role="status">
      <Skeleton className="h-64 rounded-none sm:h-80" />
      <div className="container-page -mt-16 space-y-4">
        <Skeleton className="h-40" />
        <Skeleton className="h-12" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export default function UniversityPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const { locale, name } = useLocale();
  const where = useWhere();
  const [params, setParams] = useSearchParams();
  const { data: u, isLoading, isError, refetch } = useUniversity(id);
  const costItems = useCostItems(id);
  useSeo({
    page: 'university',
    path: `/university/${id}`,
    title: u ? name(u) : undefined,
    description: u ? t('seo.university.about', { name: name(u), where: where(u) }) : undefined,
  });

  const allTabs: TabItem<TabId>[] = [
    { id: 'overview', label: t('university.tabs.overview'), icon: LayoutGrid },
    {
      id: 'programs',
      label: u?.kind === 'dtm' ? t('university.tabs.directions') : t('university.tabs.programs'),
      icon: BookOpen,
    },
    { id: 'admission', label: t('university.tabs.admission'), icon: ClipboardList },
    { id: 'documents', label: t('university.tabs.documents'), icon: FileText },
    { id: 'deadlines', label: t('university.tabs.deadlines'), icon: CalendarDays },
    { id: 'costs', label: t('university.tabs.costs'), icon: Wallet },
    { id: 'prepare', label: t('university.tabs.prepare'), icon: Rocket },
  ];
  const available = new Set<TabId>(
    !u
      ? []
      : [
          'overview',
          ...(u.kind === 'dtm' || u.programs.length ? (['programs'] as const) : []),
          'admission',
          ...(u.documents.length ? (['documents'] as const) : []),
          ...(u.deadlines.length ? (['deadlines'] as const) : []),
          ...(u.feeUzs || u.tuitionUsd || u.scholarships.length || costItems.data?.length
            ? (['costs'] as const)
            : []),
          'prepare',
        ],
  );
  const tabs = allTabs.filter((x) => available.has(x.id));
  const requested = params.get('tab') as TabId | null;
  const tab: TabId = requested && available.has(requested) ? requested : 'overview';
  const setTab = (next: TabId) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (next === 'overview') p.delete('tab');
        else p.set('tab', next);
        return p;
      },
      { replace: true },
    );

  if (isLoading) return <DetailSkeleton />;
  if (isError)
    return (
      <div className="container-page py-16">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  if (!u)
    return (
      <div className="container-page py-16">
        <EmptyState
          title={t('university.notFound')}
          action={
            <ButtonLink to="/universities" variant="outline">
              <ArrowLeft className="size-4" aria-hidden />
              {t('university.backToList')}
            </ButtonLink>
          }
        />
      </div>
    );

  const Panel = PANELS[tab];
  const title = name(u);
  const facts: { label: string; value: ReactNode; icon?: LucideIcon }[] = [];
  if (u.scoreRange)
    facts.push({
      label: t('card.contractScore', { year: u.scoreYear }),
      value: `${formatNumber(u.scoreRange[0], locale)}–${formatNumber(u.scoreRange[1], locale)}`,
    });
  if (u.directionCount) facts.push({ label: t('card.directions'), value: u.directionCount });
  if (u.tuitionUsd || u.feeUzs)
    facts.push({ label: t('common.tuition'), value: <TuitionValue university={u} /> });
  if (u.acceptanceRate !== undefined)
    facts.push({ label: t('common.acceptance'), value: `${u.acceptanceRate}%` });
  if (u.requirements?.ielts)
    facts.push({ label: t('university.requirements.ielts'), value: u.requirements.ielts });
  if (u.founded) facts.push({ label: t('common.founded'), value: u.founded });
  if (u.students)
    facts.push({
      label: t('common.students'),
      value: formatNumber(u.students, locale),
      icon: Users,
    });
  const backTo = u.section === 'local' ? '/uzbekistan' : '/universities';

  return (
    <article>
      <div className="relative">
        {u.photo ? (
          <Photo
            src={u.photo}
            alt={t('card.photoAlt', { name: title })}
            eager
            className="h-56 sm:h-72 lg:h-96"
          />
        ) : (
          <div
            data-testid="cover-gradient"
            className="from-primary relative grid h-40 place-items-center overflow-hidden bg-gradient-to-br to-[#2a3a8f] sm:h-52 lg:h-60"
          >
            <UniversityLogo
              src={u.logo}
              name={u.name}
              shortName={u.shortName}
              className="size-20 opacity-95 sm:size-24"
            />
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent"
          aria-hidden
        />
        <div className="container-page absolute inset-x-0 top-5">
          <Link
            to={backTo}
            className="bg-surface/90 text-ink hover:bg-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold backdrop-blur"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t(`sections.${u.section}.title`)}
          </Link>
        </div>
      </div>

      <div className="container-page">
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="card relative -mt-20 p-5 sm:-mt-24 sm:p-7"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex gap-4 sm:gap-5">
              <UniversityLogo
                src={u.logo}
                name={u.name}
                shortName={u.shortName}
                className="size-16 sm:size-20"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <RankBadge university={u} className="bg-surface-2 shadow-none" />
                </div>
                <h1 className="mt-2 text-2xl leading-tight font-extrabold break-words sm:text-3xl lg:text-4xl">
                  {title}
                </h1>
                {title !== u.name && <p className="text-muted mt-1 text-sm">{u.name}</p>}
                <p className="text-muted mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4" aria-hidden />
                    <span className="sr-only">{t('university.location')}:</span>
                    {where(u)}
                    <Flag code={u.country} />
                  </span>
                  {u.website && (
                    <a
                      href={u.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary inline-flex min-h-11 items-center gap-1 font-semibold hover:underline"
                    >
                      {t('common.website')}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                      <span className="sr-only">({t('common.opensInNewTab')})</span>
                    </a>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SaveButton id={u.id} name={title} />
              <CompareButton id={u.id} name={title} className="border-line border" />
              <UniversityAdminActions
                id={u.id}
                name={title}
                leaveTo={u.section === 'local' ? '/uzbekistan' : '/universities'}
              />
            </div>
          </div>
          {facts.length > 0 && (
            <dl className="border-line mt-6 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-4">
              {facts.slice(0, 4).map((f) => (
                <div key={f.label} className="min-w-0">
                  <dt className="text-muted flex items-center gap-1 text-xs">
                    {f.icon && <f.icon className="size-3.5" aria-hidden />}
                    {f.label}
                  </dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </motion.header>

        <div className="mt-6">
          <CanIApply requirement={u.requirements} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={`/parents/${u.id}`}
            className={buttonClass('outline', 'md')}
            data-testid="parent-letter-link"
          >
            <HeartHandshake className="size-4" aria-hidden />
            {t('tools.parent.button')}
          </Link>
          <Link to={`/tools/next?university=${u.id}`} className={buttonClass('ghost', 'md')}>
            {t('tools.next.link')}
          </Link>
        </div>
        <GirlsInfo university={u} />
        <SimilarStories universityId={u.id} />
        {u.section === 'foreign' && <FeeWaiver university={u.name} />}

        <div className="border-line bg-bg/95 sticky top-16 z-20 mt-6 border-b backdrop-blur">
          <Tabs
            items={tabs}
            value={tab}
            onChange={setTab}
            label={t('university.tabs.label')}
            idPrefix="uni"
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            id={`uni-panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`uni-tab-${tab}`}
            tabIndex={0}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="mt-6 focus-visible:outline-offset-4"
          >
            <Panel university={u} />
            {(tab === 'deadlines' || tab === 'admission') && (
              <FactCheck
                universityId={u.id}
                topic={tab === 'deadlines' ? 'deadlines' : 'requirements'}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <aside className="border-line mt-8 flex flex-col gap-4 rounded-xl border border-dashed p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted flex items-start gap-2.5 text-sm">
            <ClipboardCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('university.dataNote')}
          </p>
          {tab !== 'prepare' && (
            <button
              type="button"
              onClick={() => setTab('prepare')}
              className={buttonClass('accent', 'md', 'shrink-0')}
            >
              <Rocket className="size-4" aria-hidden />
              {t('university.tabs.prepare')}
            </button>
          )}
        </aside>
      </div>
    </article>
  );
}
