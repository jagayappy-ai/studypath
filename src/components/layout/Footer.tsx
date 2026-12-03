import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Logo } from './Logo';

export function Footer() {
  const { t } = useTranslation();
  const linkCls = 'text-muted transition-colors hover:text-ink';
  return (
    <footer className="border-line bg-surface mt-24 border-t">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="text-muted mt-3 max-w-xs">{t('footer.tagline')}</p>
        </div>
        <nav aria-label={t('footer.sections')}>
          <h2 className="mb-3 text-sm font-bold">{t('footer.sections')}</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className={linkCls} to="/universities">
                {t('sections.foreign.title')}
              </Link>
            </li>
            <li>
              <Link className={linkCls} to="/uzbekistan">
                {t('sections.local.title')}
              </Link>
            </li>
            <li>
              <Link className={linkCls} to="/search">
                {t('search.pageTitle')}
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label={t('footer.help')}>
          <h2 className="mb-3 text-sm font-bold">{t('footer.help')}</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className={linkCls} to="/compare">
                {t('nav.compare')}
              </Link>
            </li>
            <li>
              <Link className={linkCls} to="/favorites">
                {t('nav.favorites')}
              </Link>
            </li>
            <li>
              <Link className={linkCls} to="/about">
                {t('nav.about')}
              </Link>
            </li>
          </ul>
        </nav>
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
