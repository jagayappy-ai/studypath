import { Compass, Home, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ui/Button';
import { useSeo } from '@/hooks/useSeo';

export default function NotFoundPage() {
  useSeo({ page: 'notFound' });
  const { t } = useTranslation();
  return (
    <section className="container-page grid min-h-[60vh] place-items-center py-16">
      <div className="max-w-lg text-center">
        <p
          className="font-display text-primary/15 text-[7rem] leading-none font-extrabold select-none"
          aria-hidden
        >
          404
        </p>
        <Compass className="text-accent mx-auto -mt-10 size-12" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-6 text-3xl font-extrabold">{t('notFound.title')}</h1>
        <p className="text-muted mt-3">{t('notFound.text')}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to="/">
            <Home className="size-4" aria-hidden />
            {t('notFound.home')}
          </ButtonLink>
          <ButtonLink to="/search" variant="outline">
            <Search className="size-4" aria-hidden />
            {t('notFound.search')}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
