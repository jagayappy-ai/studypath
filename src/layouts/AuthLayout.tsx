import { Suspense, useEffect } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { PageLoader } from '@/components/ui/PageLoader';
import { useAuth } from '@/context/auth';
import { redirectTarget } from '@/lib/redirect';

const PHOTO = {
  author: 'Bekhruzbek Ochilov',
  license: 'CC BY-SA 4.0',
  page: 'https://commons.wikimedia.org/wiki/File:Westminster_International_University_in_Tashkent.jpg',
};

function PhotoCredit({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={className}>
      {t('auth.photoCaption')} ·{' '}
      <a
        href={PHOTO.page}
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-2 hover:underline"
      >
        {t('auth.photoCredit', { author: PHOTO.author, license: PHOTO.license })}
      </a>
    </p>
  );
}

/**
 * Sign-in pages: a campus photo fills the screen with the form card on the
 * right. On phones the photo shrinks to a banner and the card spans the width.
 */
export function AuthLayout() {
  const { t, i18n } = useTranslation();
  const { status } = useAuth();
  const location = useLocation();
  const guestOnly = location.pathname === '/login' || location.pathname === '/register';

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    document.title = t('meta.title');
  }, [t, i18n.language]);

  if (guestOnly && status === 'authenticated')
    return <Navigate to={redirectTarget(location.state)} replace />;

  return (
    <div className="bg-bg relative min-h-dvh lg:bg-[#0c1128]">
      <div className="relative h-[calc(11.5rem+env(safe-area-inset-top))] overflow-hidden sm:h-64 lg:fixed lg:inset-0 lg:h-auto">
        <picture>
          <source media="(min-width: 64rem)" srcSet="/photos/auth/campus-1920.webp" />
          <img
            src="/photos/auth/campus-960.webp"
            alt=""
            className="size-full object-cover object-[50%_60%]"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c1128]/70 via-[#0c1128]/35 to-[#0c1128]/65 lg:bg-gradient-to-r lg:from-[#0c1128]/80 lg:via-[#0c1128]/45 lg:to-[#0c1128]/30" />
        <div className="absolute bottom-10 left-0 px-[max(1.25rem,env(safe-area-inset-left))] sm:bottom-14 sm:px-8 lg:hidden">
          <Logo tone="light" />
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 z-10 pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] sm:px-6 lg:px-10">
          <Link
            to="/"
            className="inline-flex h-11 items-center gap-2 rounded-lg pr-2 text-sm font-semibold text-white/90 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span className="hidden sm:inline">{t('auth.backToSite')}</span>
            <span className="sr-only sm:hidden">{t('auth.backToSite')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </div>

      <div className="pointer-events-none fixed bottom-0 left-0 hidden max-w-[min(36rem,48vw)] p-10 pb-12 text-white lg:block xl:p-14">
        <p className="text-accent text-xs font-semibold tracking-[0.14em] uppercase">
          {t('auth.asideEyebrow')}
        </p>
        <p className="font-display mt-3 text-4xl leading-[1.1] font-extrabold tracking-tight text-balance xl:text-5xl">
          {t('auth.asideTitle')}
        </p>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/80">
          {t('auth.asideText')}
        </p>
        <PhotoCredit className="pointer-events-auto mt-8 text-xs text-white/60" />
      </div>

      <main
        id="main"
        className="relative -mt-6 sm:-mt-10 lg:mt-0 lg:flex lg:min-h-dvh lg:justify-end"
      >
        <div className="mx-auto w-full sm:max-w-[34rem] sm:px-6 lg:mx-0 lg:flex lg:w-[min(36rem,50vw)] lg:max-w-none lg:flex-col lg:justify-center lg:px-12 lg:pt-24 lg:pb-12 xl:pr-20">
          <div className="mb-6 hidden lg:block">
            <Logo tone="light" />
          </div>
          <div className="bg-surface border-line rounded-t-[1.75rem] px-5 pt-8 pb-10 sm:rounded-3xl sm:border sm:px-9 sm:py-10 sm:shadow-[var(--shadow-lift)] lg:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)]">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
          <PhotoCredit className="text-muted px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs sm:pt-5 lg:hidden" />
        </div>
      </main>
    </div>
  );
}
