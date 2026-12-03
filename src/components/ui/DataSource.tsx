import { AlertTriangle, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { SourceInfo } from '@/types';

interface DataSourceProps {
  source?: SourceInfo;
  /** Official page to check unverified values against. */
  officialUrl?: string;
  className?: string;
}

/**
 * Where a group of values comes from. Official sources are named with a link;
 * anything else is marked unverified, with a link to the official website.
 */
export function DataSource({ source, officialUrl, className }: DataSourceProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();

  if (source?.verified) {
    return (
      <p className={cn('text-muted flex items-start gap-2 text-xs leading-relaxed', className)}>
        <ShieldCheck className="text-success mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          {t('source.official')}:{' '}
          {source.url ? (
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink font-semibold underline-offset-2 hover:underline"
            >
              {source.name}
              <span className="sr-only"> ({t('common.opensInNewTab')})</span>
            </a>
          ) : (
            source.name
          )}
          {source.date && <> · {t('source.updated', { date: formatDate(source.date, locale) })}</>}
        </span>
      </p>
    );
  }

  return (
    <p
      className={cn(
        'bg-accent-soft text-accent-ink flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-relaxed',
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">{t('source.unverified')}.</strong>{' '}
        {t('source.unverifiedText')}
        {officialUrl && (
          <>
            {' '}
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2"
            >
              {t('source.checkOfficialSite')}
              <ArrowUpRight className="size-3" aria-hidden />
              <span className="sr-only">({t('common.opensInNewTab')})</span>
            </a>
          </>
        )}
      </span>
    </p>
  );
}

/** Link shown in place of a value that has no official source. */
export function CheckOfficial({ href, className }: { href?: string; className?: string }) {
  const { t } = useTranslation();
  if (!href) return <span className={cn('text-muted', className)}>{t('source.unknown')}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'text-primary inline-flex items-center gap-0.5 font-semibold underline-offset-2 hover:underline',
        className,
      )}
    >
      {t('source.checkOfficialSite')}
      <ArrowUpRight className="size-3.5" aria-hidden />
      <span className="sr-only">({t('common.opensInNewTab')})</span>
    </a>
  );
}
