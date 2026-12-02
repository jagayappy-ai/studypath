import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Collapsible section of the filter sidebar. */
export function FilterGroup({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="border-line border-b py-4 last:border-b-0">
      <h3 className="text-sm">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="text-ink flex w-full items-center justify-between font-sans font-semibold"
        >
          {title}
          <ChevronDown
            className={cn('text-muted size-4 transition-transform', open && 'rotate-180')}
            aria-hidden
          />
        </button>
      </h3>
      <div id={id} hidden={!open} className="pt-3">
        {children}
      </div>
    </section>
  );
}

/** Shows the first `limit` children and a toggle for the rest. */
export function Expandable<T>({
  items,
  limit = 6,
  render,
}: {
  items: T[];
  limit?: number;
  render: (item: T) => ReactNode;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, limit);
  return (
    <>
      {shown.map(render)}
      {items.length > limit && (
        <ExpandToggle all={all} hidden={items.length - limit} onClick={() => setAll((v) => !v)} />
      )}
    </>
  );
}

function ExpandToggle({
  all,
  hidden,
  onClick,
}: {
  all: boolean;
  hidden: number;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-primary mt-1 text-sm font-semibold hover:underline"
    >
      {all ? t('filters.showLess') : t('filters.showMore', { count: hidden })}
    </button>
  );
}
