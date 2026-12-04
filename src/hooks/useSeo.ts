import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export const SITE_URL = 'https://studypath-uz.vercel.app';

export type SeoPage =
  | 'welcome'
  | 'login'
  | 'register'
  | 'forgotPassword'
  | 'resetPassword'
  | 'authCallback'
  | 'terms'
  | 'privacy'
  | 'home'
  | 'foreign'
  | 'local'
  | 'search'
  | 'university'
  | 'field'
  | 'compare'
  | 'favorites'
  | 'checker'
  | 'about'
  | 'profile'
  | 'notFound';

/** Pages anyone may open; the rest need an account and are kept out of search engines. */
const PUBLIC: SeoPage[] = ['welcome', 'login', 'register', 'forgotPassword', 'terms', 'privacy'];

const OG_LOCALE = { uz: 'uz_UZ', ru: 'ru_RU', en: 'en_US' } as const;

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Title, description, Open Graph tags and canonical link for one page, in the current language. */
export function useSeo({
  page,
  path,
  title,
  description,
}: {
  page: SeoPage;
  path?: string;
  /** Overrides the page's default title (e.g. a university name). */
  title?: string;
  description?: string;
}) {
  const { t, i18n } = useTranslation();
  useEffect(() => {
    const pageTitle = title ?? t(`seo.${page}.title`);
    const desc = description ?? t(`seo.${page}.description`);
    const full = page === 'home' || page === 'welcome' ? pageTitle : `${pageTitle} · StudyPath`;
    const url = `${SITE_URL}${path ?? window.location.pathname}`;
    document.title = full;
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', PUBLIC.includes(page) ? 'index, follow' : 'noindex, nofollow');
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', url);
    setMeta(
      'property',
      'og:locale',
      OG_LOCALE[i18n.language as keyof typeof OG_LOCALE] ?? OG_LOCALE.uz,
    );
    setMeta('name', 'twitter:title', full);
    setMeta('name', 'twitter:description', desc);
    setCanonical(url);
  }, [t, i18n.language, page, path, title, description]);
}
