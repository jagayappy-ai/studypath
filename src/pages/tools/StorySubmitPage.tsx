import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/context/toast';
import { useUniversity } from '@/hooks/queries';
import { useSeo } from '@/hooks/useSeo';
import { supabase } from '@/lib/supabase';

type Result = 'admitted' | 'rejected' | 'waitlisted';

/** Share an anonymous admission story; an admin publishes it. */
export default function StorySubmitPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [params] = useSearchParams();
  const uni = useUniversity(params.get('university') ?? '');
  useSeo({ page: 'about', path: '/stories/new', title: t('tools.stories.title') });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [f, setF] = useState({
    country: '',
    university: '',
    year: String(new Date().getFullYear()),
    gpa: '',
    ielts: '',
    sat: '',
    activities: '',
    result: 'admitted' as Result,
    scholarship: '',
    advice: '',
    consent: false,
  });
  const u = uni.data;
  const country = u?.country ?? f.country.trim().toUpperCase();
  const num = (s: string) => (s.trim() ? Number(s.replace(',', '.')) : null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from('admission_stories').insert({
      country_code: country,
      university_id: u?.id ?? null,
      university_name: u?.name ?? f.university.trim(),
      year: Number(f.year),
      gpa: num(f.gpa),
      ielts: num(f.ielts),
      sat: num(f.sat),
      activities: f.activities.trim() || null,
      result: f.result,
      scholarship: f.scholarship.trim() || null,
      advice: f.advice.trim() || null,
      consent: f.consent,
    });
    setBusy(false);
    if (error) return notify(t('tools.saveFailed'));
    setDone(true);
  };

  const input = (
    key: 'gpa' | 'ielts' | 'sat' | 'year',
    label: string,
    step: string,
    min: number,
    max: number,
  ) => (
    <label className="text-sm font-semibold">
      {label}
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        required={key === 'year'}
        value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
        className="input mt-1.5"
      />
    </label>
  );

  return (
    <>
      <PageHeader title={t('tools.stories.title')} subtitle={t('tools.stories.subtitle')} />
      <div className="container-page max-w-3xl py-10">
        {done ? (
          <p className="card flex items-center gap-3 p-6 font-semibold" role="status">
            <CheckCircle2 className="text-success size-6" aria-hidden />
            {t('tools.stories.thanks')}
          </p>
        ) : (
          <form onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
            {u ? (
              <p className="bg-surface-2 rounded-xl p-3 font-semibold sm:col-span-2">{u.name}</p>
            ) : (
              <>
                <label className="text-sm font-semibold">
                  {t('tools.stories.university')}
                  <input
                    required
                    minLength={2}
                    value={f.university}
                    onChange={(e) => setF({ ...f, university: e.target.value })}
                    className="input mt-1.5"
                  />
                </label>
                <label className="text-sm font-semibold">
                  {t('tools.stories.country')}
                  <input
                    required
                    pattern="[A-Za-z]{2}"
                    maxLength={2}
                    placeholder="US, GB, KR, DE"
                    value={f.country}
                    onChange={(e) => setF({ ...f, country: e.target.value })}
                    className="input mt-1.5 uppercase"
                  />
                </label>
              </>
            )}
            {input('year', t('tools.stories.year'), '1', 2000, 2100)}
            {input('gpa', t('tools.stories.gpa'), '0.01', 0, 5)}
            {input('ielts', 'IELTS', '0.5', 0, 9)}
            {input('sat', 'SAT', '10', 400, 1600)}
            <label className="text-sm font-semibold">
              {t('tools.stories.result')}
              <select
                value={f.result}
                onChange={(e) => setF({ ...f, result: e.target.value as Result })}
                className="input mt-1.5"
              >
                {(['admitted', 'rejected', 'waitlisted'] as const).map((r) => (
                  <option key={r} value={r}>
                    {t(`tools.stories.results.${r}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              {t('tools.stories.scholarship')}
              <input
                maxLength={200}
                value={f.scholarship}
                onChange={(e) => setF({ ...f, scholarship: e.target.value })}
                className="input mt-1.5"
              />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              {t('tools.stories.activities')}
              <textarea
                rows={3}
                maxLength={1000}
                value={f.activities}
                onChange={(e) => setF({ ...f, activities: e.target.value })}
                className="input mt-1.5 h-auto py-2"
              />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">
              {t('tools.stories.advice')}
              <textarea
                rows={3}
                maxLength={1500}
                value={f.advice}
                onChange={(e) => setF({ ...f, advice: e.target.value })}
                className="input mt-1.5 h-auto py-2"
              />
            </label>
            <label className="flex min-h-11 items-start gap-2.5 text-sm sm:col-span-2">
              <input
                type="checkbox"
                required
                checked={f.consent}
                onChange={(e) => setF({ ...f, consent: e.target.checked })}
                className="accent-primary mt-0.5 size-4"
              />
              {t('tools.stories.consent')}
            </label>
            <Button type="submit" disabled={busy} className="justify-self-start">
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              {t('tools.stories.submit')}
            </Button>
          </form>
        )}
      </div>
    </>
  );
}
