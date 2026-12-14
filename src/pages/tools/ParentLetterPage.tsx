import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  Copy,
  FileDown,
  HeartPulse,
  House,
  Landmark,
  Link2,
  MapPin,
  MessageSquareQuote,
  Phone,
  Send,
  ShieldCheck,
  Stamp,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/buttonStyles';
import { Flag } from '@/components/ui/Flag';
import { Photo } from '@/components/ui/Photo';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/StateMessage';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { useToast } from '@/context/toast';
import { useDataMeta, useUniversity } from '@/hooks/queries';
import { useParentGuide, usePublishedStories } from '@/hooks/toolQueries';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { useWhere } from '@/hooks/useWhere';
import { formatDate, formatNumber } from '@/lib/format';
import { GUIDE_SECTIONS, type GuideSection } from '@/lib/letters';
import { copyText, escapeHtml, printHtml, textToHtml } from '@/lib/print';

const ICONS: Record<GuideSection | 'stories', LucideIcon> = {
  about: Landmark,
  study: BookOpen,
  facilities: Building2,
  housing: House,
  safety: ShieldCheck,
  health: HeartPulse,
  money: Wallet,
  attractions: MapPin,
  community: Users,
  family: Phone,
  visa: Stamp,
  stories: MessageSquareQuote,
};

interface Block {
  key: GuideSection | 'stories';
  title: string;
  paragraphs: string[];
  photos: string[];
  source?: string;
}

/** A full guide about a university for parents, from verified data only. */
export default function ParentLetterPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const { locale, l, name } = useLocale();
  const where = useWhere();
  const { notify } = useToast();
  const { data: u, isLoading } = useUniversity(id);
  const meta = useDataMeta();
  const guide = useParentGuide(id);
  const stories = usePublishedStories(id);
  const title = u ? t('tools.guide.title', { name: name(u) }) : t('tools.parent.title');
  useSeo({ page: 'university', path: `/parents/${id}`, title });

  if (isLoading || guide.isLoading || stories.isLoading)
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

  const rows = new Map((guide.data ?? []).map((r) => [r.section, r]));
  const rate = meta.data?.usdUzs;
  const som = (usd: number) =>
    `${formatNumber(Math.round(usd * (rate ?? 0)), locale)} ${t('tools.guide.som')}`;

  const blocks: Block[] = [];
  for (const key of GUIDE_SECTIONS) {
    const row = rows.get(key);
    const paragraphs = row ? [l(row.body)].filter(Boolean) : [];
    let source = row?.source_url;
    if (key === 'money') {
      const extra: string[] = [];
      if (u.tuitionUsd) {
        const { min, max } = u.tuitionUsd;
        const usd =
          min === max
            ? `$${formatNumber(min, locale)}`
            : `$${formatNumber(min, locale)}–${formatNumber(max, locale)}`;
        extra.push(
          rate
            ? t('tools.guide.tuition', {
                usd,
                som: min === max ? som(min) : `${som(min)} – ${som(max)}`,
              })
            : t('tools.guide.tuitionUsd', { usd }),
        );
      }
      if (u.feeUzs)
        extra.push(
          t('tools.guide.contract', {
            from: formatNumber(u.feeUzs[0], locale),
            to: formatNumber(u.feeUzs[1], locale),
          }),
        );
      for (const s of u.scholarships) extra.push(`${l(s.name)}: ${t(`coverage.${s.coverage}`)}`);
      if (rate && extra.length)
        extra.push(
          t('tools.guide.rate', {
            rate: formatNumber(rate, locale),
            date: meta.data?.updated.rates ?? '',
          }),
        );
      paragraphs.push(...extra);
      source ??= u.factsSource?.url ?? u.website;
    }
    if (paragraphs.length && source)
      blocks.push({
        key,
        title: t(`tools.guide.sections.${key}`),
        paragraphs,
        photos: row?.photos ?? [],
        source,
      });
  }
  const storyList = (stories.data ?? []).slice(0, 5);
  if (storyList.length)
    blocks.push({
      key: 'stories',
      title: t('tools.guide.sections.stories'),
      paragraphs: storyList.map((s) =>
        [
          `${s.year}: ${t(`tools.stories.results.${s.result}`)}`,
          [
            s.gpa != null && `GPA ${s.gpa}`,
            s.ielts != null && `IELTS ${s.ielts}`,
            s.sat != null && `SAT ${s.sat}`,
          ]
            .filter(Boolean)
            .join(', '),
          s.advice && `“${s.advice}”`,
        ]
          .filter(Boolean)
          .join(' · '),
      ),
      photos: [],
    });

  const footer = `${t('tools.guide.footer')} · ${formatDate(new Date(), locale)}`;
  const plain = [
    title,
    where(u),
    ...blocks.map(
      (b) =>
        `${b.title}\n${b.paragraphs.join('\n')}${b.source ? `\n${t('tools.guide.source')}: ${b.source}` : ''}`,
    ),
    footer,
  ].join('\n\n');
  const link = `${window.location.origin}/parents/${u.id}`;
  const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(title)}`;
  const pdf = () => {
    const html = `<h1>${escapeHtml(title)}</h1><p class="muted">${escapeHtml(where(u))}</p>${blocks
      .map(
        (b) =>
          `<h2>${escapeHtml(b.title)}</h2>${textToHtml(b.paragraphs.join('\n'))}${
            b.source
              ? `<p class="muted">${escapeHtml(t('tools.guide.source'))}: ${escapeHtml(b.source)}</p>`
              : ''
          }`,
      )
      .join('')}<p class="muted">${escapeHtml(footer)}</p>`;
    if (!printHtml(title, html)) notify(t('tools.popupBlocked'));
  };

  return (
    <article data-testid="parent-letter">
      <div className="relative">
        {u.photo ? (
          <Photo
            src={u.photo}
            alt={t('card.photoAlt', { name: name(u) })}
            eager
            className="h-48 sm:h-64"
          />
        ) : (
          <div className="from-primary h-32 bg-gradient-to-br to-[#2a3a8f] sm:h-44" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent"
          aria-hidden
        />
        <div className="container-page absolute inset-x-0 top-5">
          <Link
            to={`/university/${u.id}`}
            className="bg-surface/90 text-ink hover:bg-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold backdrop-blur"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {name(u)}
          </Link>
        </div>
      </div>
      <div className="container-page max-w-3xl">
        <header className="card relative -mt-16 flex gap-4 p-5 sm:p-7">
          <UniversityLogo
            src={u.logo}
            name={u.name}
            shortName={u.shortName}
            className="size-14 shrink-0 sm:size-16"
          />
          <div className="min-w-0">
            <h1 className="text-xl leading-tight font-extrabold break-words sm:text-3xl">
              {title}
            </h1>
            <p className="text-muted mt-2 flex items-center gap-1.5 text-sm">
              <MapPin className="size-4" aria-hidden />
              {where(u)}
              <Flag code={u.country} />
            </p>
          </div>
        </header>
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
              notify(t((await copyText(plain)) ? 'tools.copied' : 'tools.copyFailed'))
            }
          >
            <Copy className="size-4" aria-hidden />
            {t('tools.copyText')}
          </Button>
          <Button variant="outline" onClick={pdf}>
            <FileDown className="size-4" aria-hidden />
            PDF
          </Button>
        </div>

        {blocks.length === 0 ? (
          <p className="card text-muted mt-6 p-6">{t('tools.guide.empty')}</p>
        ) : (
          <div className="mt-6 space-y-4">
            {blocks.map((b) => {
              const Icon = ICONS[b.key];
              return (
                <section key={b.key} data-section={b.key} className="card p-5 sm:p-6">
                  <h2 className="flex items-center gap-2.5 text-lg font-extrabold">
                    <span className="bg-primary-soft text-primary grid size-9 shrink-0 place-items-center rounded-lg">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    {b.title}
                  </h2>
                  <div className="mt-3 space-y-2 text-[15px] leading-relaxed">
                    {b.paragraphs.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  {b.photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {b.photos.map((src) => (
                        <img
                          key={src}
                          src={src}
                          alt={b.title}
                          loading="lazy"
                          className="aspect-[4/3] w-full rounded-lg object-cover"
                        />
                      ))}
                    </div>
                  )}
                  {b.source && (
                    <a
                      href={b.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold hover:underline"
                    >
                      {t('tools.guide.source')}
                      <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                    </a>
                  )}
                </section>
              );
            })}
          </div>
        )}
        <p data-testid="guide-footer" className="text-muted mt-6 text-xs">
          {footer}
        </p>
      </div>
    </article>
  );
}
