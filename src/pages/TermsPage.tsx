import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { useSeo } from '@/hooks/useSeo';

const SECTIONS = ['use', 'data', 'account', 'privacy'] as const;

export default function TermsPage() {
  useSeo({ page: 'terms', path: '/terms' });
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('terms.title')} subtitle={t('terms.lead')} />
      <div className="container-page max-w-3xl space-y-5 py-12">
        {SECTIONS.map((key) => (
          <section key={key} className="card p-6 sm:p-7">
            <h2 className="text-lg font-extrabold">{t(`terms.${key}Title`)}</h2>
            <p className="text-muted mt-3 leading-relaxed">{t(`terms.${key}Text`)}</p>
          </section>
        ))}
      </div>
    </>
  );
}
