import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Flag, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useDebounce } from '@/hooks/useDebounce';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/cn';
import { SCAM_FLAGS, scamRisk, type ScamFlag } from '@/lib/scam';
import { supabase } from '@/lib/supabase';

const VERIFY = ['official', 'university', 'embassy', 'contract', 'cash'] as const;

function ReportForm({ name }: { name: string }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [reason, setReason] = useState('');
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-3 grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { error } = await supabase.from('reported_agencies').insert({
          name: name.trim(),
          reason: reason.trim(),
          source_url: source.trim() || null,
        });
        setBusy(false);
        if (error) return notify(t('tools.saveFailed'));
        setReason('');
        setSource('');
        notify(t('tools.scam.reported'));
      }}
    >
      <label className="text-sm font-semibold">
        {t('tools.scam.reason')}
        <textarea
          required
          minLength={10}
          maxLength={1500}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="input mt-1.5 h-auto py-2"
        />
      </label>
      <label className="text-sm font-semibold">
        {t('tools.scam.proof')}
        <input
          type="url"
          placeholder="https://"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="input mt-1.5"
        />
      </label>
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={busy || name.trim().length < 2}
        className="justify-self-start"
      >
        <Flag className="size-4" aria-hidden />
        {t('tools.scam.report')}
      </Button>
    </form>
  );
}

/** Checks an agency or offer for common scam signs. */
export default function ScamCheckPage() {
  const { t } = useTranslation();
  const { status } = useAuth();
  useSeo({ page: 'about', path: '/tools/scam', title: t('tools.scam.title') });
  const [name, setName] = useState('');
  const [flags, setFlags] = useState<ScamFlag[]>([]);
  const query = useDebounce(name.trim(), 300);
  const reported = useQuery({
    queryKey: ['reported-agencies', query],
    enabled: query.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('find_reported_agencies', { p_query: query });
      if (error) throw error;
      return data;
    },
  });
  const matches = query.length >= 2 ? (reported.data ?? []) : [];
  const risk = scamRisk(flags, matches.length > 0);
  const RiskIcon = risk === 'low' ? ShieldCheck : risk === 'medium' ? AlertTriangle : ShieldAlert;

  return (
    <>
      <PageHeader title={t('tools.scam.title')} subtitle={t('tools.scam.subtitle')} />
      <div className="container-page grid max-w-5xl gap-6 py-10 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <label className="text-sm font-semibold" htmlFor="agency">
              {t('tools.scam.name')}
            </label>
            <div className="relative mt-1.5">
              <Search
                className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <input
                id="agency"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input pl-9"
              />
            </div>
            {matches.length > 0 && (
              <div
                data-testid="reported-match"
                className="bg-danger/10 text-danger mt-4 rounded-xl p-4 text-sm"
              >
                <p className="font-bold">{t('tools.scam.found', { count: matches.length })}</p>
                <ul className="mt-2 space-y-2">
                  {matches.map((m) => (
                    <li key={m.id}>
                      <span className="font-semibold">{m.name}</span>: {m.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          <fieldset className="card p-5 sm:p-6">
            <legend className="sr-only">{t('tools.scam.checklist')}</legend>
            <h2 className="text-lg font-extrabold">{t('tools.scam.checklist')}</h2>
            <ul className="mt-3 space-y-1">
              {SCAM_FLAGS.map((f) => (
                <li key={f}>
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="accent-primary size-4 shrink-0"
                      checked={flags.includes(f)}
                      onChange={(e) =>
                        setFlags(e.target.checked ? [...flags, f] : flags.filter((x) => x !== f))
                      }
                    />
                    {t(`tools.scam.flags.${f}`)}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        </div>
        <aside className="space-y-6">
          <section
            data-testid="scam-risk"
            data-risk={risk}
            className={cn(
              'card p-5 sm:p-6',
              risk === 'high' && 'border-danger/40',
              risk === 'medium' && 'border-accent/50',
            )}
          >
            <p className="flex items-center gap-2 text-lg font-extrabold">
              <RiskIcon
                className={cn(
                  'size-6',
                  risk === 'low'
                    ? 'text-success'
                    : risk === 'medium'
                      ? 'text-accent'
                      : 'text-danger',
                )}
                aria-hidden
              />
              {t(`tools.scam.risk.${risk}`)}
            </p>
            {flags.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {flags.map((f) => (
                  <li key={f} className="text-danger flex gap-2">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {t(`tools.scam.why.${f}`)}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="font-extrabold">{t('tools.scam.verifyTitle')}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {VERIFY.map((v) => (
                <li key={v} className="flex gap-2">
                  <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
                  {t(`tools.scam.verify.${v}`)}
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="font-extrabold">{t('tools.scam.reportTitle')}</h2>
            {status === 'authenticated' ? (
              <ReportForm name={name} />
            ) : (
              <p className="text-muted mt-2 text-sm">
                <Link to="/login" className="text-primary font-semibold hover:underline">
                  {t('nav.login')}
                </Link>{' '}
                {t('tools.scam.loginHint')}
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
