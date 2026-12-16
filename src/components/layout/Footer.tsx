import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/auth';
import { Logo } from './Logo';

interface FooterLink {
  to: string;
  label: string;
}

function Column({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-3 text-sm font-bold">{title}</h2>
      <ul className="text-sm">
        {links.map((l) => (
          <li key={l.to}>
            <Link
              className="text-muted hover:text-ink inline-flex min-h-11 items-center transition-colors"
              to={l.to}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const legal: FooterLink[] = [
    { to: '/privacy', label: t('footer.privacy') },
    { to: '/terms', label: t('footer.terms') },
  ];
  return (
    <footer className="border-line bg-surface mt-24 border-t">
      <div
        className={
          signedIn
            ? 'container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]'
            : 'container-page grid gap-10 py-12 sm:grid-cols-[2fr_1fr_1fr]'
        }
      >
        <div>
          <Logo />
          <p className="text-muted mt-3 max-w-xs">{t('footer.tagline')}</p>
        </div>
        {signedIn ? (
          <>
            <Column
              title={t('footer.sections')}
              links={[
                { to: '/universities', label: t('sections.foreign.title') },
                { to: '/uzbekistan', label: t('sections.local.title') },
                { to: '/search', label: t('search.pageTitle') },
                { to: '/checker', label: t('nav.checker') },
                { to: '/tools', label: t('nav.tools') },
                { to: '/ambassadors', label: t('tools.amb.title') },
                { to: '/scholarships', label: t('tools.scholarships.title') },
                { to: '/mentors', label: t('tools.mentors.title') },
              ]}
            />
            <Column
              title={t('footer.help')}
              links={[
                { to: '/compare', label: t('nav.compare') },
                { to: '/favorites', label: t('nav.favorites') },
                { to: '/profile', label: t('nav.profile') },
                { to: '/about', label: t('nav.about') },
              ]}
            />
          </>
        ) : (
          <Column
            title={t('footer.account')}
            links={[
              { to: '/login', label: t('nav.login') },
              { to: '/register', label: t('auth.register.submit') },
              { to: '/tools', label: t('nav.tools') },
              { to: '/ambassadors', label: t('tools.amb.title') },
              { to: '/scholarships', label: t('tools.scholarships.title') },
              { to: '/mentors', label: t('tools.mentors.title') },
            ]}
          />
        )}
        <Column title={t('footer.legal')} links={legal} />
      </div>
      <div className="border-line border-t">
        <div className="container-page text-muted flex flex-col gap-2 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} StudyPath. {t('footer.rights')}
          </p>
          <p>{t('footer.madeIn')}</p>
        </div>
      </div>
    </footer>
  );
}
