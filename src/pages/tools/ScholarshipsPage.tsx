import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Award, ExternalLink, Venus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { Flag } from '@/components/ui/Flag';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/cn';
import { supabase } from '@/lib/supabase';
import type { LocalizedText, ScholarshipCoverage } from '@/types';

interface Row {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  coverage: ScholarshipCoverage;
  url: string | null;
  country_code: string | null;
  for_women: boolean;
}

/** All verified scholarships, with a filter for scholarships for women. */
export default function ScholarshipsPage() {
  const { t } = useTranslation();
  const { l, country } = useLocale();
  const [params, setParams] = useSearchParams();
  const women = params.get('women') === '1';
  useSeo({ page: 'about', path: '/scholarships', title: t('tools.scholarships.title') });
  const { data = [], isLoading } = useQuery({
    queryKey: ['scholarships-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scholarships')
        .select('id, name, description, coverage, url, country_code, for_women')
        .eq('verified', true)
        .order('id');
      if (error) throw error;
      return data as unknown as Row[];
    },
  });
  const list = women ? data.filter((s) => s.for_women) : data;

  return (
    <>
      <PageHeader
        title={t('tools.scholarships.title')}
        subtitle={t('tools.scholarships.subtitle')}
      />
      <div className="container-page max-w-4xl py-10">
        <button
          type="button"
          aria-pressed={women}
          onClick={() => setParams(women ? {} : { women: '1' }, { replace: true })}
          className={cn(
            'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold',
            women ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink',
          )}
        >
          <Venus className="size-4" aria-hidden />
          {t('tools.scholarships.women')}
        </button>
        {isLoading ? (
          <Skeleton className="mt-6 h-64" />
        ) : list.length === 0 ? (
          <p className="text-muted mt-6">
            {t(women ? 'tools.scholarships.noneWomen' : 'tools.scholarships.none')}
          </p>
        ) : (
          <ul data-testid="scholarship-list" className="mt-6 space-y-3">
            {list.map((s) => (
              <li key={s.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-sans text-base font-bold">
                    <Award className="text-accent size-4" aria-hidden />
                    {l(s.name)}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {s.for_women && <Badge tone="accent">{t('tools.scholarships.forWomen')}</Badge>}
                    <Badge tone={s.coverage === 'full' ? 'success' : 'accent'}>
                      {t(`coverage.${s.coverage}`)}
                    </Badge>
                  </div>
                </div>
                {s.country_code && (
                  <p className="text-muted mt-1 flex items-center gap-1.5 text-sm">
                    {country(s.country_code)} <Flag code={s.country_code} />
                  </p>
                )}
                <p className="text-muted mt-1 text-sm">{l(s.description)}</p>
                {s.url && (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold hover:underline"
                  >
                    {t('common.website')}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
