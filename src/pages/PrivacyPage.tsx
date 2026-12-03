import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { useSeo } from '@/hooks/useSeo';

const SECTIONS = ['collect', 'use', 'storage', 'browser', 'rights', 'changes'] as const;

export default function PrivacyPage() {
  const { t } = useTranslation();
  useSeo({ page: 'privacy', path: '/privacy' });
  return (
    <>
      <PageHeader title={t('privacy.title')} subtitle={t('privacy.lead')} />
      <div className="container-page max-w-3xl space-y-5 py-12">
        {SECTIONS.map((key) => (
          <section key={key} className="card p-6 sm:p-7">
            <h2 className="text-lg font-extrabold">{t(`privacy.${key}Title`)}</h2>
            <p className="text-muted mt-3 leading-relaxed">{t(`privacy.${key}Text`)}</p>
          </section>
        ))}
        <p className="text-muted text-sm">{t('privacy.updated', { date: '3.12.2026' })}</p>
      </div>
    </>
  );
}
