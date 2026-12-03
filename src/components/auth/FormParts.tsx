import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { buttonClass } from '@/components/ui/buttonStyles';
import { cn } from '@/lib/cn';

/** Full-width submit button with a spinner while the request runs. */
export function SubmitButton({
  loading,
  children,
  loadingText,
  className,
}: {
  loading: boolean;
  children: ReactNode;
  loadingText: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading}
      className={buttonClass('primary', 'lg', cn('w-full rounded-xl', className))}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Banner above a form for server errors and confirmations. */
export function FormAlert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  const Icon = tone === 'error' ? AlertTriangle : CheckCircle2;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-snug',
        tone === 'error'
          ? 'border-danger/30 bg-danger/8 text-danger'
          : 'border-success/30 bg-success-soft text-success',
      )}
    >
      <Icon className="mt-px size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-[1.65rem] leading-tight font-extrabold sm:text-3xl">{title}</h1>
      {subtitle && <p className="text-muted mt-2 text-[15px] leading-relaxed">{subtitle}</p>}
    </div>
  );
}
