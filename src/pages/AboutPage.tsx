import { Database, Heart, ShieldAlert, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { Photo } from '@/components/ui/Photo';
import { photoFor } from '@/data/photos';

export default function AboutPage() {
  const { t } = useTranslation();
  const blocks = [
    { icon: Heart, title: t('about.whyTitle'), text: t('about.whyText') },
    { icon: Database, title: t('about.dataTitle'), text: t('about.dataText') },
    { icon: ShieldAlert, title: t('about.disclaimerTitle'), text: t('about.disclaimerText') },
    { icon: Sparkles, title: t('about.next'), text: t('about.nextText') },
  ];
  return (
    <>
      <PageHeader title={t('about.title')} subtitle={t('about.lead')} />
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
        <Photo src={photoFor(8)} alt="" className="aspect-[4/5] rounded-2xl lg:sticky lg:top-24" />
        <div className="space-y-5">
          {blocks.map(({ icon: Icon, title, text }) => (
            <section key={title} className="card p-6 sm:p-7">
              <h2 className="flex items-center gap-3 text-xl font-extrabold">
                <span className="bg-accent-soft text-accent-ink grid size-10 place-items-center rounded-xl">
                  <Icon className="size-5" aria-hidden />
                </span>
                {title}
              </h2>
              <p className="text-muted mt-4 leading-relaxed">{text}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
