import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { GB, RU, UZ, type FlagComponent } from 'country-flag-icons/react/1x1';
import { useTranslation } from 'react-i18next';
import { LOCALES } from '@/i18n';

type Locale = (typeof LOCALES)[number];
import { cn } from '@/lib/cn';

/** Each language in its own name, with a round flag. */
const LANGS: Record<Locale, { name: string; code: string; Flag: FlagComponent }> = {
  uz: { name: 'Oʻzbekcha', code: 'UZ', Flag: UZ },
  ru: { name: 'Русский', code: 'RU', Flag: RU },
  en: { name: 'English', code: 'EN', Flag: GB },
};

function RoundFlag({ lng, className }: { lng: Locale; className?: string }) {
  const { Flag } = LANGS[lng];
  return (
    <span
      className={cn(
        'ring-line inline-block size-5 shrink-0 overflow-hidden rounded-full ring-1',
        className,
      )}
      aria-hidden
    >
      <Flag className="block size-full" />
    </span>
  );
}

const pill = (active: boolean) =>
  cn(
    'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-semibold whitespace-nowrap transition-colors',
    active
      ? 'border-accent bg-accent text-[#1f1300]'
      : 'border-line bg-surface text-ink hover:border-accent/60',
  );

type Label = 'name' | 'code' | 'auto';

/**
 * Pills with flag and name, always in one row (wrap only where asked).
 * `auto` shows the code on medium screens and the name on wide ones.
 */
function Pills({
  label,
  display = 'flex',
  wrap = false,
}: {
  label: Label;
  /** Display classes, e.g. "hidden lg:flex". */
  display?: string;
  wrap?: boolean;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('language.label')}
      data-testid="language-pills"
      className={cn(display, 'items-center gap-1', wrap ? 'flex-wrap' : 'shrink-0 flex-nowrap')}
    >
      {LOCALES.map((lng) => {
        const active = i18n.language === lng;
        return (
          <button
            key={lng}
            type="button"
            lang={lng}
            aria-pressed={active}
            aria-label={LANGS[lng].name}
            onClick={() => void i18n.changeLanguage(lng)}
            className={pill(active)}
          >
            <RoundFlag lng={lng} />
            {label === 'auto' ? (
              <>
                <span className="min-[120rem]:hidden" aria-hidden>
                  {LANGS[lng].code}
                </span>
                <span className="hidden min-[120rem]:inline" aria-hidden>
                  {LANGS[lng].name}
                </span>
              </>
            ) : (
              <span aria-hidden>{label === 'code' ? LANGS[lng].code : LANGS[lng].name}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Small screens: the current flag and code, the list opens below. */
function Dropdown() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const current = (LOCALES as string[]).includes(i18n.language) ? (i18n.language as Locale) : 'uz';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t('language.label')}: ${LANGS[current].name}`}
        onClick={() => setOpen((v) => !v)}
        className="border-line bg-surface text-ink inline-flex h-11 items-center gap-1.5 rounded-full border pr-2.5 pl-2 text-sm font-bold"
      >
        <RoundFlag lng={current} />
        {LANGS[current].code}
        <ChevronDown
          className={cn('text-muted size-4 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="border-line bg-surface absolute right-0 z-50 mt-2 w-48 rounded-2xl border p-1.5 shadow-xl"
        >
          {LOCALES.map((lng) => {
            const active = lng === current;
            return (
              <button
                key={lng}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                lang={lng}
                onClick={() => {
                  void i18n.changeLanguage(lng);
                  setOpen(false);
                }}
                className={cn(
                  'flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold',
                  active ? 'bg-accent text-[#1f1300]' : 'text-ink hover:bg-surface-2',
                )}
              >
                <RoundFlag lng={lng} />
                <span className="flex-1">{LANGS[lng].name}</span>
                <span className="w-7 text-xs opacity-70">{LANGS[lng].code}</span>
                {active && <Check className="size-4" aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Language choice. In headers (crowded with the nav, search and account
 * buttons): a compact flag + code dropdown below 1536px, flag + code pills
 * from 1536px and flag + name pills from 1920px. `full` always
 * shows pills with names (for menus with room).
 */
export function LanguageSwitcher({ className, full }: { className?: string; full?: boolean }) {
  if (full)
    return (
      <div className={className}>
        <Pills label="name" wrap />
      </div>
    );
  return (
    <div className={cn('flex shrink-0 items-center', className)}>
      <div className="2xl:hidden">
        <Dropdown />
      </div>
      <Pills label="auto" display="hidden 2xl:flex" />
    </div>
  );
}
