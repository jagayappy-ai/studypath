import { useState } from 'react';
import { CheckCircle2, ChevronDown, Clock, Loader2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { SyncRun } from './api';
import { dateTime } from './helpers';
import { TableWrap, td, th } from './ui';

const STATUS = {
  requested: { icon: Clock, cls: 'bg-accent-soft text-accent-ink' },
  running: { icon: Loader2, cls: 'bg-primary-soft text-primary' },
  success: { icon: CheckCircle2, cls: 'bg-success-soft text-success' },
  failed: { icon: XCircle, cls: 'bg-danger/10 text-danger' },
} as const;

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const s = STATUS[status as keyof typeof STATUS] ?? STATUS.requested;
  const Icon = s.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold',
        s.cls,
      )}
    >
      <Icon className={cn('size-3.5', status === 'running' && 'animate-spin')} aria-hidden />
      {t(`admin.sync.status.${status as keyof typeof STATUS}`)}
    </span>
  );
}

function duration(run: SyncRun) {
  if (!run.finished_at) return '-';
  const s = Math.round((+new Date(run.finished_at) - +new Date(run.started_at)) / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
}

/** Table of data syncs; a row opens to show its counts and log. */
export function SyncRuns({ runs, withLog = true }: { runs: SyncRun[]; withLog?: boolean }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);
  if (!runs.length) return <p className="text-muted text-sm">{t('admin.sync.none')}</p>;
  return (
    <TableWrap>
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className={th}>#</th>
            <th className={th}>{t('admin.sync.started')}</th>
            <th className={th}>{t('admin.sync.trigger')}</th>
            <th className={th}>{t('admin.sync.statusLabel')}</th>
            <th className={th}>{t('admin.sync.duration')}</th>
            {withLog && (
              <th className={th}>
                <span className="sr-only">{t('admin.sync.log')}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => {
            const counts = Object.entries((run.counts ?? {}) as Record<string, unknown>).filter(
              ([, v]) => typeof v === 'number',
            ) as [string, number][];
            const isOpen = open === run.id;
            return [
              <tr key={run.id}>
                <td className={cn(td, 'text-muted tabular-nums')}>{run.id}</td>
                <td className={cn(td, 'whitespace-nowrap')}>
                  {dateTime(run.started_at, i18n.language)}
                </td>
                <td className={td}>
                  {t(`admin.sync.triggers.${run.trigger as 'admin'}`, {
                    defaultValue: run.trigger,
                  })}
                </td>
                <td className={td}>
                  <StatusBadge status={run.status} />
                </td>
                <td className={cn(td, 'whitespace-nowrap tabular-nums')}>{duration(run)}</td>
                {withLog && (
                  <td className={cn(td, 'text-right')}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : run.id)}
                      className="text-primary inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
                    >
                      {t('admin.sync.log')}
                      <ChevronDown
                        className={cn('size-4 transition-transform', isOpen && 'rotate-180')}
                        aria-hidden
                      />
                    </button>
                  </td>
                )}
              </tr>,
              isOpen && (
                <tr key={`${run.id}-log`}>
                  <td colSpan={6} className={cn(td, 'bg-surface-2/50')}>
                    {counts.length > 0 && (
                      <dl className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
                        {counts.map(([k, v]) => (
                          <div key={k} className="flex gap-1.5">
                            <dt className="text-muted">{k}</dt>
                            <dd className="font-semibold tabular-nums">
                              {formatNumber(v, i18n.language)}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <pre className="bg-bg border-line max-h-80 overflow-auto rounded-lg border p-3 text-xs leading-relaxed whitespace-pre-wrap">
                      {run.log || t('admin.sync.emptyLog')}
                    </pre>
                  </td>
                </tr>
              ),
            ];
          })}
        </tbody>
      </table>
    </TableWrap>
  );
}
