import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Left-aligned page title block with an optional eyebrow and side content. */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  aside,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('border-line bg-surface border-b', className)}>
      <div className="container-page flex flex-col gap-6 py-10 sm:py-12 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
          <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
          {subtitle && <p className="text-muted mt-3 sm:text-lg">{subtitle}</p>}
        </div>
        {aside}
      </div>
    </header>
  );
}
