import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { BookOpen, Briefcase, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getSuggestions } from '@/services';
import { useLocale } from '@/hooks/useLocale';
import { useReference } from '@/hooks/queries';
import { useDebounce } from '@/hooks/useDebounce';
import type { SearchSuggestion } from '@/types';
import { cn } from '@/lib/cn';

interface SearchAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  /** Called with the final query when the user presses Enter or picks a suggestion. */
  onSubmit: (value: string) => void;
  label: string;
  hideLabel?: boolean;
  className?: string;
  inputClassName?: string;
  autoFocus?: boolean;
}

/** Combobox with profession and field suggestions in the current language. */
export function SearchAutocomplete({
  value,
  onChange,
  onSubmit,
  label,
  hideLabel,
  className,
  inputClassName,
  autoFocus,
}: SearchAutocompleteProps) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const debounced = useDebounce(value, 120);
  // Suggestions are ready once fields and professions have loaded.
  const reference = useReference();
  const suggestions = useMemo(
    () => (reference.data ? getSuggestions(debounced, locale) : []),
    [debounced, locale, reference.data],
  );
  const showList = open && value.trim().length >= 2;

  const pick = (s: SearchSuggestion) => {
    onChange(s.label);
    setOpen(false);
    setActive(-1);
    onSubmit(s.label);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showList && active >= 0 && suggestions[active]) pick(suggestions[active]);
      else {
        setOpen(false);
        onSubmit(value);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className={cn('relative', className)}>
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'text-muted mb-1.5 block text-xs font-semibold'}
      >
        {label}
      </label>
      <div className="relative">
        <Search
          className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
          aria-hidden
        />
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          placeholder={t('search.placeholder')}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 120);
          }}
          onKeyDown={onKeyDown}
          className={cn('input h-12 pl-11 text-base', inputClassName)}
        />
      </div>
      {showList && (
        <div className="border-line bg-surface absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border shadow-[var(--shadow-lift)]">
          <ul
            id={listId}
            role="listbox"
            aria-label={t('search.suggestions')}
            className="max-h-80 overflow-y-auto py-1.5"
          >
            {suggestions.length === 0 && (
              <li role="presentation" className="text-muted px-4 py-3 text-sm">
                {t('search.noSuggestions')}
              </li>
            )}
            {suggestions.map((s, i) => {
              const Icon = s.kind === 'profession' ? Briefcase : BookOpen;
              return (
                <li
                  key={`${s.kind}-${s.id}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(s)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 px-4 py-2.5',
                    i === active && 'bg-surface-2',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-lg',
                      s.kind === 'profession'
                        ? 'bg-accent-soft text-accent-ink'
                        : 'bg-primary-soft text-primary',
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-ink block truncate font-medium first-letter:uppercase">
                      {s.label}
                    </span>
                    <span className="text-muted block truncate text-xs">
                      {s.kind === 'profession' ? t('search.profession') : t('search.field')}
                      {s.matched && ` · ${s.matched}`}
                      {s.kind === 'profession' &&
                        ` → ${s.fields.map((f) => t(`fields.${f}`)).join(', ')}`}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
