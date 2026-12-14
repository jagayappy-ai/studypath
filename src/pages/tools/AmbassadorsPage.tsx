import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Award, Clock, Loader2, MapPin, Megaphone, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useAmbassadorNews, useAmbassadors, useMyAmbassador } from '@/hooks/toolQueries';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { formatDate } from '@/lib/format';
import { escapeHtml, printHtml } from '@/lib/print';
import { supabase } from '@/lib/supabase';

const REGIONS = [
  'Qoraqalpogʻiston Respublikasi',
  'Andijon viloyati',
  'Buxoro viloyati',
  'Fargʻona viloyati',
  'Jizzax viloyati',
  'Xorazm viloyati',
  'Namangan viloyati',
  'Navoiy viloyati',
  'Qashqadaryo viloyati',
  'Samarqand viloyati',
  'Sirdaryo viloyati',
  'Surxondaryo viloyati',
  'Toshkent viloyati',
  'Toshkent shahri',
];

function ApplyForm() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [f, setF] = useState({
    first_name: '',
    region: REGIONS[0],
    district: '',
    contact: '',
    motivation: '',
  });
  const [busy, setBusy] = useState(false);
  const text = (key: 'first_name' | 'district' | 'contact', label: string, max: number) => (
    <label className="text-sm font-semibold">
      {label}
      <input
        required
        minLength={2}
        maxLength={max}
        value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
        className="input mt-1.5"
      />
    </label>
  );
  return (
    <form
      className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { error } = await supabase.from('ambassadors').insert({
          ...f,
          first_name: f.first_name.trim().split(/\s+/)[0],
        });
        setBusy(false);
        if (error) return notify(t('tools.saveFailed'));
        notify(t('tools.amb.applied'));
        await client.invalidateQueries({ queryKey: ['my-ambassador'] });
      }}
    >
      <h2 className="text-lg font-extrabold sm:col-span-2">{t('tools.amb.apply')}</h2>
      {text('first_name', t('tools.amb.firstName'), 40)}
      <label className="text-sm font-semibold">
        {t('tools.amb.region')}
        <select
          value={f.region}
          onChange={(e) => setF({ ...f, region: e.target.value })}
          className="input mt-1.5"
        >
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      {text('district', t('tools.amb.district'), 80)}
      {text('contact', t('tools.amb.contact'), 120)}
      <label className="text-sm font-semibold sm:col-span-2">
        {t('tools.amb.motivation')}
        <textarea
          required
          minLength={10}
          maxLength={1500}
          rows={3}
          value={f.motivation}
          onChange={(e) => setF({ ...f, motivation: e.target.value })}
          className="input mt-1.5 h-auto py-2"
        />
      </label>
      <Button type="submit" disabled={busy} className="justify-self-start">
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Send className="size-4" aria-hidden />
        )}
        {t('tools.amb.send')}
      </Button>
    </form>
  );
}

function Mine() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { notify } = useToast();
  const me = useMyAmbassador();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  if (me.isLoading) return <Skeleton className="h-40" />;
  const a = me.data;
  if (!a) return <ApplyForm />;
  if (a.status !== 'approved')
    return (
      <p className="card flex items-center gap-2.5 p-5 text-sm font-semibold">
        <Clock className="text-accent size-5" aria-hidden />
        {t(a.status === 'pending' ? 'tools.amb.pending' : 'tools.amb.rejected')}
      </p>
    );
  const certificate = () => {
    const date = formatDate(a.approved_at ?? new Date(), 'uz');
    const ok = printHtml(
      'StudyPath Elchi sertifikati',
      `<div class="cert"><p class="muted">StudyPath</p><h1>SERTIFIKAT</h1><p>Ushbu sertifikat</p>
<p class="big">${escapeHtml(a.first_name)}</p>
<p>${escapeHtml(a.district)}, ${escapeHtml(a.region)} hududida StudyPath elchisi ekanini tasdiqlaydi.</p>
<p class="muted">Berilgan sana: ${escapeHtml(date)}</p></div>`,
    );
    if (!ok) notify(t('tools.popupBlocked'));
  };
  return (
    <section className="card space-y-4 p-5 sm:p-6">
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        <Award className="text-accent size-5" aria-hidden />
        {t('tools.amb.youAre', { district: a.district })}
        <span className="text-muted text-sm font-normal">
          {a.approved_at && formatDate(a.approved_at, locale)}
        </span>
      </p>
      <Button variant="outline" onClick={certificate}>
        <Award className="size-4" aria-hidden />
        {t('tools.amb.certificate')}
      </Button>
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const { error } = await supabase.from('ambassador_updates').insert({ body: body.trim() });
          setBusy(false);
          if (error) return notify(t('tools.saveFailed'));
          setBody('');
          notify(t('tools.amb.updateSent'));
        }}
      >
        <label className="text-sm font-semibold">
          {t('tools.amb.update')}
          <textarea
            required
            minLength={10}
            maxLength={1500}
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="input mt-1.5 h-auto py-2"
          />
        </label>
        <Button type="submit" size="sm" disabled={busy} className="justify-self-start">
          <Megaphone className="size-4" aria-hidden />
          {t('tools.amb.sendUpdate')}
        </Button>
      </form>
    </section>
  );
}

/** Ambassadors by region and district, their local news, and the application form. */
export default function AmbassadorsPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { status } = useAuth();
  useSeo({ page: 'about', path: '/ambassadors', title: t('tools.amb.title') });
  const list = useAmbassadors();
  const news = useAmbassadorNews();

  const groups = new Map<string, Map<string, string[]>>();
  for (const a of list.data ?? []) {
    const region = groups.get(a.region) ?? new Map<string, string[]>();
    region.set(a.district, [...(region.get(a.district) ?? []), a.first_name]);
    groups.set(a.region, region);
  }

  return (
    <>
      <PageHeader title={t('tools.amb.title')} subtitle={t('tools.amb.subtitle')} />
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <section data-testid="ambassador-list">
            <h2 className="text-lg font-extrabold">{t('tools.amb.list')}</h2>
            {list.isLoading ? (
              <Skeleton className="mt-3 h-40" />
            ) : groups.size === 0 ? (
              <p className="text-muted mt-2 text-sm">{t('tools.amb.none')}</p>
            ) : (
              <div className="mt-3 space-y-3">
                {[...groups].map(([region, districts]) => (
                  <div key={region} className="card p-4">
                    <h3 className="font-bold">{region}</h3>
                    <ul className="mt-2 space-y-1 text-sm">
                      {[...districts].map(([district, names]) => (
                        <li key={district} className="flex flex-wrap gap-x-2">
                          <span className="text-muted inline-flex items-center gap-1">
                            <MapPin className="size-3.5" aria-hidden />
                            {district}:
                          </span>
                          <span className="font-semibold">{names.join(', ')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="text-lg font-extrabold">{t('tools.amb.news')}</h2>
            {news.data?.length ? (
              <ul className="mt-3 space-y-3">
                {news.data.map((n) => (
                  <li key={n.id} className="card p-4 text-sm">
                    <p className="text-muted text-xs">
                      {n.first_name} · {n.district}, {n.region} · {formatDate(n.created_at, locale)}
                    </p>
                    <p className="mt-1.5 whitespace-pre-line">{n.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted mt-2 text-sm">{t('tools.amb.noNews')}</p>
            )}
          </section>
        </div>
        <aside>
          {status === 'authenticated' ? (
            <Mine />
          ) : (
            <p className="card p-5 text-sm">
              <Link to="/login" className="text-primary font-semibold hover:underline">
                {t('nav.login')}
              </Link>{' '}
              {t('tools.amb.loginHint')}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
