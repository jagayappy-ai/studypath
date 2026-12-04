import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Panel({
  title,
  subtitle,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('card p-5 sm:p-7', className)}>
      {title && <h2 className="text-xl font-extrabold">{title}</h2>}
      {subtitle && <p className="text-muted mt-1.5 text-sm">{subtitle}</p>}
      <div className={title || subtitle ? 'mt-6' : undefined}>{children}</div>
    </section>
  );
}

export function Fact({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="border-line flex items-baseline justify-between gap-4 border-b py-3 last:border-b-0">
      <dt className="text-muted text-sm">{label}</dt>
      <dd className="text-ink text-right text-sm font-semibold">{value}</dd>
    </div>
  );
}

/** Big number tile used for test scores. */
export function ScoreTile({
  label,
  value,
  suffix,
  highlight,
}: {
  label: string;
  value: ReactNode;
  suffix?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border p-4',
        highlight ? 'bg-primary-soft border-transparent' : 'border-line bg-bg',
      )}
    >
      <p className="text-muted text-xs font-medium">{label}</p>
      <p className="font-display text-ink mt-2 text-3xl font-extrabold tabular-nums">
        {value}
        {suffix && <span className="text-muted ml-1 text-sm font-semibold">{suffix}</span>}
      </p>
    </div>
  );
}
