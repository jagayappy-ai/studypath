import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Loader2, PencilLine, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { daysSince } from '@/lib/format';
import { useToast } from '@/context/toast';
import { useAddFactCheck, useFactSummary, type Topic } from '@/hooks/toolQueries';

/** "Last confirmed X days ago by N students", with confirm / report-a-change buttons. */
export function FactCheck({ universityId, topic }: { universityId: string; topic: Topic }) {
  const { t } = useTranslation();
  const { status } = useAuth();
  const { notify } = useToast();
  const summary = useFactSummary(universityId);
  const add = useAddFactCheck(universityId);
  const [changing, setChanging] = useState(false);
  const [value, setValue] = useState('');
  const [source, setSource] = useState('');

  const row = summary.data?.find((r) => r.topic === topic);
  const days = row?.last_confirmed ? daysSince(row.last_confirmed) : null;

  const send = async (verdict: 'confirm' | 'changed') => {
    try {
      await add.mutateAsync(
        verdict === 'confirm'
          ? { topic, verdict }
          : { topic, verdict, new_value: value.trim(), source_url: source.trim() },
      );
      notify(t(verdict === 'confirm' ? 'tools.check.thanks' : 'tools.check.sent'));
      setChanging(false);
      setValue('');
      setSource('');
    } catch {
      notify(t('tools.saveFailed'));
    }
  };

  return (
    <section data-testid="fact-check" className="border-line mt-4 rounded-xl border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <ShieldCheck className="text-primary size-4 shrink-0" aria-hidden />
        {row && days !== null
          ? t('tools.check.last', { days, count: Number(row.people) })
          : t('tools.check.none')}
      </p>
      {status === 'authenticated' ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={add.isPending}
            onClick={() => send('confirm')}
          >
            {add.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <CheckCheck className="size-4" aria-hidden />
            )}
            {t('tools.check.confirm')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setChanging((v) => !v)}>
            <PencilLine className="size-4" aria-hidden />
            {t('tools.check.changed')}
          </Button>
        </div>
      ) : (
        <p className="text-muted mt-2 text-sm">
          <Link to="/login" className="text-primary font-semibold hover:underline">
            {t('nav.login')}
          </Link>{' '}
          {t('tools.check.loginHint')}
        </p>
      )}
      {changing && (
        <form
          className="mt-3 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send('changed');
          }}
        >
          <label className="text-sm font-semibold">
            {t('tools.check.newValue')}
            <textarea
              required
              maxLength={1000}
              rows={2}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="input mt-1.5 h-auto py-2"
            />
          </label>
          <label className="text-sm font-semibold">
            {t('tools.check.source')}
            <input
              required
              type="url"
              placeholder="https://"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="input mt-1.5"
            />
          </label>
          <Button type="submit" size="sm" disabled={add.isPending} className="justify-self-start">
            {t('tools.check.send')}
          </Button>
        </form>
      )}
    </section>
  );
}
