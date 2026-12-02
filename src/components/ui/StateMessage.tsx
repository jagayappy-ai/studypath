import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, RotateCcw, SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { cn } from '@/lib/cn';

interface StateMessageProps {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
  tone?: 'neutral' | 'danger';
  className?: string;
}

/** Shared layout for empty and error states. */
export function StateMessage({
  icon: Icon,
  title,
  text,
  action,
  tone = 'neutral',
  className,
}: StateMessageProps) {
  return (
    <div className={cn('card flex flex-col items-center px-6 py-14 text-center', className)}>
      <span
        className={cn(
          'mb-4 grid size-12 place-items-center rounded-full',
          tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-accent-soft text-accent-ink',
        )}
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
      {text && <p className="text-muted mt-1.5 max-w-sm">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
  icon = SearchX,
}: Partial<StateMessageProps> & { title: string }) {
  return <StateMessage icon={icon} title={title} text={text} action={action} />;
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert">
      <StateMessage
        tone="danger"
        icon={AlertTriangle}
        title={t('error.title')}
        text={t('error.text')}
        action={
          onRetry && (
            <Button variant="outline" onClick={onRetry}>
              <RotateCcw className="size-4" aria-hidden />
              {t('common.retry')}
            </Button>
          )
        }
      />
    </div>
  );
}
