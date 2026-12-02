import { useRef, type KeyboardEvent } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface TabItem<K extends string> {
  id: K;
  label: string;
  icon?: LucideIcon;
}

interface TabsProps<K extends string> {
  items: TabItem<K>[];
  value: K;
  onChange: (id: K) => void;
  label: string;
  idPrefix: string;
}

/** WAI-ARIA tab list with arrow-key navigation; scrolls horizontally on small screens. */
export function Tabs<K extends string>({ items, value, onChange, label, idPrefix }: TabsProps<K>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (index + 1) % items.length;
    if (e.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = items.length - 1;
    if (next >= 0) {
      e.preventDefault();
      onChange(items[next].id);
      refs.current[next]?.focus();
    }
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mb-px flex [scrollbar-width:none] gap-1 overflow-x-auto"
    >
      {items.map((item, i) => {
        const active = item.id === value;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`${idPrefix}-tab-${item.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            aria-controls={`${idPrefix}-panel-${item.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'flex shrink-0 items-center gap-2 border-b-2 px-3 py-3.5 text-sm font-semibold whitespace-nowrap transition-colors',
              active ? 'border-accent text-ink' : 'text-muted hover:text-ink border-transparent',
            )}
          >
            {Icon && <Icon className={cn('size-4', active ? 'text-primary' : '')} aria-hidden />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
