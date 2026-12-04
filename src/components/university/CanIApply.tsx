import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CircleAlert, CircleHelp, CircleX, ClipboardCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button } from '@/components/ui/Button';
import { useAchievements } from '@/hooks/useAchievements';
import { matchRequirements, type CheckItem, type Verdict } from '@/lib/achievements';
import { cn } from '@/lib/cn';
import type { Requirement } from '@/types';

const VERDICT_STYLE: Record<Verdict, { icon: typeof CheckCircle2; className: string }> = {
  yes: { icon: CheckCircle2, className: 'bg-success/10 text-success border-success/30' },
  close: { icon: CircleAlert, className: 'bg-accent-soft text-accent-ink border-accent/40' },
  no: { icon: CircleX, className: 'bg-danger/10 text-danger border-danger/30' },
};

const fmt = (key: CheckItem['key'], n: number) =>
  key === 'ielts' ? n.toFixed(1) : key === 'gpa' ? n.toFixed(2) : String(n);

/** "IELTS 7.0 kerak, sizda 6.5". */
function describeCheck(i: CheckItem, t: TFunction) {
  const test = t(`canApply.tests.${i.key}`);
  if (i.have === undefined) return t('canApply.missing', { test, need: fmt(i.key, i.need) });
  if (i.verdict === 'yes')
    return t('canApply.enough', { test, need: fmt(i.key, i.need), have: fmt(i.key, i.have) });
  return t('canApply.short', { test, need: fmt(i.key, i.need), have: fmt(i.key, i.have) });
}

/** "Can I apply?": compares the user's achievements with verified requirements. */
export function CanIApply({ requirement }: { requirement?: Requirement }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data: achievements = [], isLoading } = useAchievements();
  const result = matchRequirements(achievements, requirement);

  return (
    <div className="card p-5 sm:p-6" data-testid="can-apply">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <ClipboardCheck className="text-primary size-5" aria-hidden />
          {t('canApply.title')}
        </h2>
        {!open && (
          <Button onClick={() => setOpen(true)} data-testid="can-apply-button">
            {t('canApply.button')}
          </Button>
        )}
      </div>
      {open && !isLoading && (
        <div className="mt-4" aria-live="polite">
          {achievements.length === 0 ? (
            <p className="text-muted text-sm">
              {t('canApply.noAchievements')}{' '}
              <Link to="/profile#achievements" className="text-primary font-semibold underline">
                {t('canApply.addAchievements')}
              </Link>
            </p>
          ) : result.verdict === null ? (
            <p className="text-muted flex items-start gap-2 text-sm">
              <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t('canApply.noRequirements')}
            </p>
          ) : (
            <>
              <VerdictBadge verdict={result.verdict} />
              <ul className="mt-3 space-y-2">
                {result.items.map((i) => {
                  const { icon: Icon } = VERDICT_STYLE[i.verdict];
                  return (
                    <li key={i.key} className="flex items-start gap-2 text-sm">
                      <Icon
                        className={cn(
                          'mt-0.5 size-4 shrink-0',
                          i.verdict === 'yes'
                            ? 'text-success'
                            : i.verdict === 'close'
                              ? 'text-accent-ink'
                              : 'text-danger',
                        )}
                        aria-hidden
                      />
                      {describeCheck(i, t)}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function VerdictBadge({ verdict, className }: { verdict: Verdict; className?: string }) {
  const { t } = useTranslation();
  const { icon: Icon, className: tone } = VERDICT_STYLE[verdict];
  return (
    <span
      data-testid="verdict"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold',
        tone,
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      {t(`canApply.verdict.${verdict}`)}
    </span>
  );
}
