import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, FileDown, Link2, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/buttonStyles';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/StateMessage';
import { useToast } from '@/context/toast';
import { useDataMeta, useUniversity } from '@/hooks/queries';
import { useParentInfo, usePublishedStories } from '@/hooks/toolQueries';
import { useSeo } from '@/hooks/useSeo';
import { parentLetter } from '@/lib/letters';
import { copyText, printHtml, textToHtml } from '@/lib/print';
import i18n from '@/i18n';

/** A one-page letter for parents about a university (always in Uzbek). */
export default function ParentLetterPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const { notify } = useToast();
  const { data: u, isLoading } = useUniversity(id);
  const meta = useDataMeta();
  const info = useParentInfo(id);
  const stories = usePublishedStories(id);
  useSeo({ page: 'university', path: `/parents/${id}`, title: t('tools.parent.title') });

  const text = useMemo(() => {
    if (!u) return '';
    const uz = i18n.getFixedT('uz');
    const country = i18n.exists(`countries.${u.country}`)
      ? uz(`countries.${u.country}` as 'countries.UZ')
      : u.country;
    const place = [u.city?.uz, country].filter(Boolean).join(', ');
    return parentLetter({
      university: u,
      displayName: u.names.uz ?? u.name,
      place,
      usdUzs: meta.data?.usdUzs,
      rateDate: meta.data?.updated.rates,
      info: info.data,
      stories: stories.data ?? [],
    });
  }, [u, meta.data, info.data, stories.data]);

  if (isLoading || info.isLoading || stories.isLoading)
    return (
      <div className="container-page py-10">
        <Skeleton className="h-[70vh]" />
      </div>
    );
  if (!u)
    return (
      <div className="container-page py-16">
        <EmptyState title={t('university.notFound')} />
      </div>
    );

  const link = `${window.location.origin}/parents/${u.id}`;
  const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t('tools.parent.shareText'))}`;

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <Link
        to={`/university/${u.id}`}
        className="text-muted hover:text-ink inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {u.names.uz ?? u.name}
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t('tools.parent.title')}</h1>
      <p className="text-muted mt-2 text-sm">{t('tools.parent.intro')}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <a href={share} target="_blank" rel="noopener noreferrer" className={buttonClass()}>
          <Send className="size-4" aria-hidden />
          Telegram
        </a>
        <Button
          variant="outline"
          onClick={async () =>
            notify(t((await copyText(link)) ? 'tools.copied' : 'tools.copyFailed'))
          }
        >
          <Link2 className="size-4" aria-hidden />
          {t('tools.copyLink')}
        </Button>
        <Button
          variant="outline"
          onClick={async () =>
            notify(t((await copyText(text)) ? 'tools.copied' : 'tools.copyFailed'))
          }
        >
          <Copy className="size-4" aria-hidden />
          {t('tools.copyText')}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            if (!printHtml(t('tools.parent.title'), `<h1>Ota-onamga xat</h1>${textToHtml(text)}`))
              notify(t('tools.popupBlocked'));
          }}
        >
          <FileDown className="size-4" aria-hidden />
          PDF
        </Button>
      </div>
      <article
        lang="uz"
        data-testid="parent-letter"
        className="card mt-6 p-6 text-[15px] leading-relaxed whitespace-pre-line sm:p-8"
      >
        {text}
      </article>
      <p className="text-muted mt-3 text-xs">{t('tools.parent.note')}</p>
    </div>
  );
}
