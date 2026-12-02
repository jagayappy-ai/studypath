import { useTranslation } from 'react-i18next';
import type { Locale, LocalizedText } from '@/types';

/** Current UI language plus a helper to pick a LocalizedText value. */
export function useLocale() {
  const { i18n } = useTranslation();
  const locale = (['uz', 'ru', 'en'].includes(i18n.language) ? i18n.language : 'uz') as Locale;
  const l = (text: LocalizedText) => text[locale] ?? text.en;
  return { locale, l };
}
