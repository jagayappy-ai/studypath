import { AlertTriangle, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDataMeta } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { DataMeta } from '@/types';

export type SourceKey = keyof DataMeta['sources'];

interface SourceNoteProps {
  /** Verified source of the numbers next to this note. */
  source?: SourceKey;
  /** Link to the exact page (defaults to the source's home page). */
  href?: string;
  /** Hand-collected values: show the "approximate" warning instead. */
  approximate?: boolean;
  /** Official website to check approximate values against. */
  website?: string;
  className?: string;
}

/** Where a number comes from and when it was last updated. */
export function SourceNote({ source, href, approximate, website, className }: SourceNoteProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const meta = useDataMeta();

  if (approximate) {
    return (
      <p
        className={cn(
          'bg-accent-soft text-accent-ink flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-relaxed',
          className,
        )}
      >
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          {t('source.approximate')}
          {website && (
            <>
              {' '}
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2"
              >
                {t('source.checkOfficial')}
                <ArrowUpRight className="size-3" aria-hidden />
                <span className="sr-only">({t('common.opensInNewTab')})</span>
              </a>
            </>
          )}
        </span>
      </p>
    );
  }

  if (!source) return null;
  const updated = meta.data?.updated[source];
  const url = href ?? meta.data?.sources[source];
  return (
    <p className={cn('text-muted flex items-start gap-2 text-xs leading-relaxed', className)}>
      <ShieldCheck className="text-success mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        {t('source.label')}:{' '}
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink font-semibold underline-offset-2 hover:underline"
          >
            {t(`source.names.${source}`)}
            <span className="sr-only"> ({t('common.opensInNewTab')})</span>
          </a>
        ) : (
          t(`source.names.${source}`)
        )}
        {updated && <> · {t('source.updated', { date: formatDate(updated, locale) })}</>}
      </span>
    </p>
  );
}
