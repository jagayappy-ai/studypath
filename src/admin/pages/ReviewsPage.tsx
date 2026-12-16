import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { formatDate } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { supabase } from '@/lib/supabase';
import { Card, ErrorBox, PageTitle } from '../ui';

type Table =
  | 'fact_checks'
  | 'admission_stories'
  | 'ambassadors'
  | 'ambassador_updates'
  | 'reported_agencies'
  | 'mentors'
  | 'user_reports';
interface Item {
  id: string;
  table: Table;
  created_at: string;
  title: string;
  lines: string[];
  link?: string;
}

async function loadPending(): Promise<Item[]> {
  const [checks, stories, ambassadors, updates, agencies, mentors, reports] = await Promise.all([
    supabase.from('fact_checks').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('admission_stories').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('ambassadors').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('ambassador_updates').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('reported_agencies').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('mentors').select('*').eq('status', 'pending').order('created_at'),
    supabase.from('user_reports').select('*').eq('status', 'pending').order('created_at'),
  ]);
  for (const r of [checks, stories, ambassadors, updates, agencies, mentors, reports])
    if (r.error) throw r.error;
  return [
    ...(checks.data ?? []).map((c) => ({
      id: c.id,
      table: 'fact_checks' as const,
      created_at: c.created_at,
      title: `${c.university_id} · ${c.topic}`,
      lines: [c.new_value ?? ''],
      link: c.source_url ?? undefined,
    })),
    ...(stories.data ?? []).map((s) => ({
      id: s.id,
      table: 'admission_stories' as const,
      created_at: s.created_at,
      title: `${s.university_name} (${s.country_code}) · ${s.year} · ${s.result}`,
      lines: [
        [
          s.gpa != null && `GPA ${s.gpa}`,
          s.ielts != null && `IELTS ${s.ielts}`,
          s.sat != null && `SAT ${s.sat}`,
        ]
          .filter(Boolean)
          .join(' · '),
        s.scholarship ?? '',
        s.activities ?? '',
        s.advice ?? '',
      ].filter(Boolean),
    })),
    ...(ambassadors.data ?? []).map((a) => ({
      id: a.id,
      table: 'ambassadors' as const,
      created_at: a.created_at,
      title: `${a.first_name} · ${a.district}, ${a.region}`,
      lines: [a.contact, a.motivation],
    })),
    ...(updates.data ?? []).map((u) => ({
      id: u.id,
      table: 'ambassador_updates' as const,
      created_at: u.created_at,
      title: '',
      lines: [u.body],
    })),
    ...(agencies.data ?? []).map((a) => ({
      id: a.id,
      table: 'reported_agencies' as const,
      created_at: a.created_at,
      title: a.name,
      lines: [a.reason],
      link: a.source_url ?? undefined,
    })),
    ...(mentors.data ?? []).map((m) => ({
      id: m.id,
      table: 'mentors' as const,
      created_at: m.created_at,
      title: `${m.first_name} · ${m.region} · ${m.university_name} (${m.country_code})`,
      lines: [m.telegram, m.about ?? ''].filter(Boolean),
    })),
    ...(reports.data ?? []).map((r) => ({
      id: r.id,
      table: 'user_reports' as const,
      created_at: r.created_at,
      title: `${r.target_kind} · ${r.target_id}`,
      lines: [r.reason],
    })),
  ];
}

/** Admin: community changes, stories, ambassador applications and updates waiting for review. */
export default function ReviewsPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { notify } = useToast();
  const client = useQueryClient();
  const {
    data = [],
    isLoading,
    error,
  } = useQuery({ queryKey: ['admin-reviews'], queryFn: loadPending });

  const decide = async (item: Item, status: 'approved' | 'rejected') => {
    const values =
      item.table === 'ambassadors' && status === 'approved'
        ? { status, approved_at: new Date().toISOString() }
        : { status };
    // One table at a time; the shared columns are status (and approved_at for ambassadors).
    const { error: err } = await supabase
      .from(item.table as 'ambassadors')
      .update(values)
      .eq('id', item.id);
    if (err) return notify(t('tools.saveFailed'));
    notify(t('admin.common.saved'));
    await client.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  const tables: Table[] = [
    'fact_checks',
    'admission_stories',
    'ambassadors',
    'ambassador_updates',
    'reported_agencies',
    'mentors',
    'user_reports',
  ];
  return (
    <>
      <PageTitle title={t('admin.nav.reviews')} text={t('admin.reviews.text')} />
      <ErrorBox error={error} />
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-6">
          {tables.map((table) => {
            const items = data.filter((i) => i.table === table);
            return (
              <Card key={table} title={`${t(`admin.reviews.${table}`)} (${items.length})`}>
                {items.length === 0 ? (
                  <p className="text-muted text-sm">{t('admin.reviews.empty')}</p>
                ) : (
                  <ul className="space-y-3">
                    {items.map((i) => (
                      <li key={i.id} className="border-line rounded-xl border p-4 text-sm">
                        <p className="text-muted text-xs">{formatDate(i.created_at, locale)}</p>
                        {i.title && <p className="mt-1 font-semibold">{i.title}</p>}
                        {i.lines.map((line, n) => (
                          <p key={n} className="mt-1 whitespace-pre-line">
                            {line}
                          </p>
                        ))}
                        {i.link && (
                          <a
                            href={i.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary mt-1 inline-block break-all hover:underline"
                          >
                            {i.link}
                          </a>
                        )}
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" onClick={() => void decide(i, 'approved')}>
                            <Check className="size-4" aria-hidden />
                            {t('admin.reviews.approve')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void decide(i, 'rejected')}
                          >
                            <X className="size-4" aria-hidden />
                            {t('admin.reviews.reject')}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
