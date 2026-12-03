import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, GraduationCap, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useSeo } from '@/hooks/useSeo';

const FEATURES = [
  { icon: GraduationCap, key: 'universities' },
  { icon: Search, key: 'search' },
  { icon: Calculator, key: 'checker' },
] as const;

/** The only content page visitors see before they sign in. */
export default function WelcomePage() {
  const { t } = useTranslation();
  useSeo({ page: 'welcome', path: '/welcome' });
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#0c1128] text-white">
      {/* A fixed layer (not background-attachment, which iOS Safari ignores):
          the photo stays in place while the content scrolls over it. */}
      <div
        aria-hidden
        data-testid="fixed-background"
        className="pointer-events-none fixed inset-x-0 top-0 h-lvh overflow-hidden"
      >
        <picture>
          <source media="(min-width: 64rem)" srcSet="/photos/auth/campus-1920.webp" />
          <img
            src="/photos/auth/campus-960.webp"
            alt=""
            className="size-full object-cover object-[50%_60%]"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c1128]/80 via-[#0c1128]/65 to-[#0c1128]/90 lg:bg-gradient-to-r lg:from-[#0c1128]/90 lg:via-[#0c1128]/70 lg:to-[#0c1128]/35" />
      </div>

      <header className="relative z-10 pt-[env(safe-area-inset-top)]">
        <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-20">
          <Logo tone="light" />
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" className="relative z-10 flex flex-1 items-center">
        <div className="container-page py-10 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-accent text-xs font-semibold tracking-[0.14em] uppercase">
              {t('welcome.eyebrow')}
            </p>
            <h1 className="font-display mt-4 text-4xl leading-[1.08] font-extrabold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl">
              {t('welcome.title')}
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80 sm:text-lg">
              {t('welcome.text')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={buttonClass('accent', 'lg', 'rounded-xl px-6')}>
                {t('welcome.register')}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                {t('welcome.login')}
              </Link>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-3">
              {FEATURES.map(({ icon: Icon, key }) => (
                <li
                  key={key}
                  className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur"
                >
                  <Icon className="text-accent size-5" aria-hidden />
                  <p className="mt-3 text-sm leading-snug font-semibold">
                    {t(`welcome.features.${key}`)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-8 sm:hidden">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-white/70">
          <p>© {new Date().getFullYear()} StudyPath</p>
          <nav aria-label={t('footer.legal')} className="flex gap-4">
            <Link to="/privacy" className="inline-flex min-h-11 items-center hover:text-white">
              {t('footer.privacy')}
            </Link>
            <Link to="/terms" className="inline-flex min-h-11 items-center hover:text-white">
              {t('footer.terms')}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
