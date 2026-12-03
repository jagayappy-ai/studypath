import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Loader2, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Flag } from '@/components/ui/Flag';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/cn';
import { searchUniversityNames } from '@/services';
import type { NameSuggestion } from '@/types';

interface NameSearchProps {
  /** Visible label; hidden when hideLabel is set (still read by screen readers). */
  label?: string;
  hideLabel?: boolean;
  autoFocus?: boolean;
  className?: string;
  /** Called after a university is opened (e.g. to close a popover). */
  onPicked?: () => void;
}

/** Instant search by university name in any language, with logo and country. */
export function NameSearch({ label, hideLabel, autoFocus, className, onPicked }: NameSearchProps) {
  const { t } = useTranslation();
  const { l, country } = useLocale();
  const navigate = useNavigate();
  const id = useId();
  const listId = `${id}-list`;
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const q = useDebounce(value.trim(), 150);
  const query = useQuery({
    queryKey: ['names', q],
    queryFn: () => searchUniversityNames(q, 8),
    enabled: q.length >= 2,
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
  const items = q.length >= 2 ? (query.data ?? []) : [];
  const showList = open && value.trim().length >= 2;

  const pick = (u: NameSuggestion) => {
    setOpen(false);
    setActive(-1);
    setValue('');
    navigate(`/university/${u.id}`);
    onPicked?.();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = items[active] ?? items[0];
      if (target) pick(target);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  const text = label ?? t('nameSearch.label');
  return (
    <div className={cn('relative', className)}>
      <label
        htmlFor={id}
        className={cn('text-ink mb-2 block text-sm font-semibold', hideLabel && 'sr-only')}
      >
        {text}
      </label>
      <div className="relative">
        <Search
          className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
          aria-hidden
        />
        <input
          id={id}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          placeholder={t('nameSearch.placeholder')}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            clearTimeout(blurTimer.current);
            setOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 150);
          }}
          onKeyDown={onKeyDown}
          className="border-line bg-surface text-ink placeholder:text-muted focus:border-primary focus:ring-primary/20 h-12 w-full rounded-xl border pr-10 pl-10 text-base outline-none focus:ring-4"
        />
        {query.isFetching && q.length >= 2 && (
          <Loader2
            className="text-muted absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin"
            aria-hidden
          />
        )}
      </div>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={text}
          className="border-line bg-surface absolute inset-x-0 top-full z-50 mt-2 max-h-[min(24rem,70vh)] overflow-y-auto rounded-xl border p-1.5 shadow-[var(--shadow-lift)]"
        >
          {items.length === 0 ? (
            <li className="text-muted px-3 py-3 text-sm" role="presentation">
              {query.isFetching || q !== value.trim()
                ? t('nameSearch.searching')
                : t('nameSearch.noResults')}
            </li>
          ) : (
            items.map((u, i) => {
              const name = l(u.names) || u.name;
              return (
                <li
                  key={u.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(u)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2',
                    i === active ? 'bg-primary-soft' : 'hover:bg-surface-2',
                  )}
                >
                  <UniversityLogo
                    src={u.logo}
                    name={u.name}
                    shortName={u.shortName}
                    className="size-10"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="text-ink block truncate text-sm font-semibold">
                      {name}
                      {u.shortName && u.shortName !== name && (
                        <span className="text-muted font-normal"> · {u.shortName}</span>
                      )}
                    </span>
                    <span className="text-muted flex items-center gap-1.5 text-xs">
                      <Flag code={u.country} />
                      {country(u.country)}
                    </span>
                  </span>
                  <ArrowUpRight className="text-muted size-4 shrink-0" aria-hidden />
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
