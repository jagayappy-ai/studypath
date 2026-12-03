import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Locale, LocalizedText, University } from '@/types';

const regionNames = new Map<Locale, Intl.DisplayNames | null>();
function displayNames(locale: Locale): Intl.DisplayNames | null {
  if (!regionNames.has(locale)) {
    try {
      regionNames.set(locale, new Intl.DisplayNames([locale, 'en'], { type: 'region' }));
    } catch {
      regionNames.set(locale, null);
    }
  }
  return regionNames.get(locale) ?? null;
}

/** Current UI language plus helpers to pick localized values. */
export function useLocale() {
  const { t, i18n } = useTranslation();
  const locale = (['uz', 'ru', 'en'].includes(i18n.language) ? i18n.language : 'uz') as Locale;
  const l = useCallback(
    (text?: Partial<LocalizedText>) =>
      text ? (text[locale] ?? text.en ?? text.ru ?? text.uz ?? '') : '',
    [locale],
  );
  /** University name in the UI language when known, otherwise its own name. */
  const name = useCallback(
    (u: Pick<University, 'name' | 'names'>) => u.names?.[locale] ?? u.name,
    [locale],
  );
  const country = useCallback(
    (code: string) => {
      const key = `countries.${code}`;
      if (i18n.exists(key)) return t(key as 'countries.UZ');
      return displayNames(locale)?.of(code) ?? code;
    },
    [i18n, locale, t],
  );
  return { locale, l, name, country };
}
