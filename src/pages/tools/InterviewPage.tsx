import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Pause, Play, RotateCcw, Save, Shuffle, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import {
  PROGRAMS,
  useInterviewAttempts,
  useInterviewQuestions,
  type Program,
} from '@/hooks/toolQueries';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { hasFeedback, requestFeedback } from '@/lib/interviewFeedback';
import { supabase } from '@/lib/supabase';

const CHECKS = ['answered', 'example', 'why', 'future', 'time', 'clear'] as const;
const NAMES: Record<Program, string> = {
  fulbright: 'Fulbright',
  chevening: 'Chevening',
  gks: 'GKS',
  daad: 'DAAD',
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Interview practice: a question, a timer, a typed answer and a self-check list. */
export default function InterviewPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { notify } = useToast();
  const client = useQueryClient();
  useSeo({ page: 'about', path: '/tools/interview', title: t('tools.interview.title') });
  const questions = useInterviewQuestions();
  const history = useInterviewAttempts();
  const [program, setProgram] = useState<Program>('fulbright');
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [checks, setChecks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const list = (questions.data ?? []).filter((q) => q.program === program);
  const q = list.length ? list[index % list.length] : undefined;

  const reset = () => {
    setAnswer('');
    setSeconds(0);
    setRunning(false);
    setChecks([]);
    setFeedback(null);
  };

  const save = async () => {
    if (!q || !answer.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('interview_attempts').insert({
      program,
      question: q.question,
      answer: answer.trim(),
      seconds,
      checks,
    });
    if (!error && hasFeedback())
      setFeedback(await requestFeedback({ program, question: q.question, answer, seconds }));
    setBusy(false);
    if (error) return notify(t('tools.saveFailed'));
    notify(t('tools.interview.saved'));
    setRunning(false);
    await client.invalidateQueries({ queryKey: ['interview-attempts'] });
  };

  const remove = async (id: string) => {
    await supabase.from('interview_attempts').delete().eq('id', id);
    await client.invalidateQueries({ queryKey: ['interview-attempts'] });
  };

  return (
    <>
      <PageHeader title={t('tools.interview.title')} subtitle={t('tools.interview.subtitle')} />
      <div className="container-page max-w-4xl space-y-6 py-10">
        <div role="tablist" className="flex flex-wrap gap-2">
          {PROGRAMS.map((p) => (
            <button
              key={p}
              role="tab"
              type="button"
              aria-selected={p === program}
              onClick={() => {
                setProgram(p);
                setIndex(0);
                reset();
              }}
              className={cn(
                'min-h-11 rounded-full border px-4 text-sm font-semibold',
                p === program
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-surface text-ink hover:border-muted/60',
              )}
            >
              {NAMES[p]}
            </button>
          ))}
        </div>

        {questions.isLoading ? (
          <Skeleton className="h-64" />
        ) : q ? (
          <section className="card p-5 sm:p-7">
            <p className="text-muted text-xs font-semibold uppercase">
              {t('tools.interview.question', { n: (index % list.length) + 1, total: list.length })}
            </p>
            <h2 lang="en" data-testid="interview-question" className="mt-2 text-xl font-extrabold">
              {q.question}
            </h2>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'min-w-20 rounded-lg px-3 py-2 text-center text-lg font-bold tabular-nums',
                  seconds > 120 ? 'bg-danger/10 text-danger' : 'bg-surface-2',
                )}
                aria-live="off"
                data-testid="interview-timer"
              >
                {mmss(seconds)}
              </span>
              <Button variant="secondary" size="sm" onClick={() => setRunning((r) => !r)}>
                {running ? (
                  <Pause className="size-4" aria-hidden />
                ) : (
                  <Play className="size-4" aria-hidden />
                )}
                {running ? t('tools.interview.pause') : t('tools.interview.start')}
              </Button>
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw className="size-4" aria-hidden />
                {t('tools.interview.reset')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIndex((i) => i + 1);
                  reset();
                }}
              >
                <Shuffle className="size-4" aria-hidden />
                {t('tools.interview.next')}
              </Button>
            </div>
            <p className="text-muted mt-2 text-xs">{t('tools.interview.timeHint')}</p>
            <label className="mt-4 block text-sm font-semibold">
              {t('tools.interview.answer')}
              <textarea
                rows={7}
                maxLength={6000}
                value={answer}
                onFocus={() => setRunning(true)}
                onChange={(e) => setAnswer(e.target.value)}
                className="input mt-1.5 h-auto py-3 leading-relaxed"
              />
            </label>
            <fieldset className="mt-5">
              <legend className="text-sm font-bold">{t('tools.interview.checkTitle')}</legend>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {CHECKS.map((c) => (
                  <li key={c}>
                    <label className="flex min-h-11 items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        className="accent-primary size-4"
                        checked={checks.includes(c)}
                        onChange={(e) =>
                          setChecks(
                            e.target.checked ? [...checks, c] : checks.filter((x) => x !== c),
                          )
                        }
                      />
                      {t(`tools.interview.checks.${c}`)}
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
            <Button className="mt-5" onClick={save} disabled={busy || !answer.trim()}>
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              {t('tools.interview.save')}
            </Button>
            {feedback && <p className="bg-surface-2 mt-4 rounded-xl p-4 text-sm">{feedback}</p>}
          </section>
        ) : (
          <p className="text-muted">{t('tools.interview.empty')}</p>
        )}

        <section>
          <h2 className="text-lg font-extrabold">{t('tools.interview.history')}</h2>
          {history.data?.length ? (
            <ul className="mt-3 space-y-3">
              {history.data.map((h) => (
                <li key={h.id} className="card p-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">
                      {NAMES[h.program as Program] ?? h.program} ·{' '}
                      {formatDate(h.created_at, locale)} · {mmss(h.seconds)} ·{' '}
                      {(h.checks as string[]).length}/{CHECKS.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => void remove(h.id)}
                      aria-label={t('admin.common.delete')}
                      className="text-muted hover:text-danger grid size-11 shrink-0 place-items-center rounded-lg"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                  <p lang="en" className="mt-1 font-medium">
                    {h.question}
                  </p>
                  <p className="text-muted mt-1 line-clamp-3 whitespace-pre-line">{h.answer}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mt-2 text-sm">{t('tools.interview.noHistory')}</p>
          )}
        </section>
      </div>
    </>
  );
}
