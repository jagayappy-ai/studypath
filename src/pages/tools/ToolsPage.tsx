import { Link } from 'react-router-dom';
import {
  Award,
  CalendarRange,
  GraduationCap,
  Handshake,
  Languages,
  RotateCcw,
  ShieldAlert,
  BookOpenText,
  Calculator,
  ChevronRight,
  MapPinned,
  MessagesSquare,
  PenLine,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { useSeo } from '@/hooks/useSeo';

const TOOLS: { to: string; key: string; icon: LucideIcon }[] = [
  { to: '/tools/plan', key: 'plan', icon: CalendarRange },
  { to: '/tools/scam', key: 'scam', icon: ShieldAlert },
  { to: '/scholarships', key: 'scholarships', icon: Award },
  { to: '/tools/achievement', key: 'achievement', icon: Languages },
  { to: '/mentors', key: 'mentors', icon: GraduationCap },
  { to: '/tools/buddy', key: 'buddy', icon: Handshake },
  { to: '/tools/next', key: 'next', icon: RotateCcw },
  { to: '/tools/grades', key: 'grades', icon: Calculator },
  { to: '/tools/interview', key: 'interview', icon: MessagesSquare },
  { to: '/tools/story', key: 'story', icon: BookOpenText },
  { to: '/stories/new', key: 'stories', icon: PenLine },
  { to: '/ambassadors', key: 'ambassadors', icon: MapPinned },
];

export default function ToolsPage() {
  const { t } = useTranslation();
  useSeo({ page: 'about', path: '/tools', title: t('tools.title') });
  return (
    <>
      <PageHeader title={t('tools.title')} subtitle={t('tools.subtitle')} />
      <div className="container-page grid gap-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map(({ to, key, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="card group flex gap-4 p-5 transition-shadow hover:shadow-[var(--shadow-lift)]"
          >
            <span className="bg-primary-soft text-primary grid size-11 shrink-0 place-items-center rounded-xl">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-bold">
                {t(`tools.cards.${key}.title` as 'tools.cards.grades.title')}
                <ChevronRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
              <span className="text-muted mt-1 block text-sm">
                {t(`tools.cards.${key}.text` as 'tools.cards.grades.text')}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
