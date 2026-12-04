import { ADMIN_SOURCE, type CountryRow } from './api';

/** Comma list <-> text input helpers. */
export const toList = (text: string) =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
export const fromList = (list?: string[] | null) => (list ?? []).join(', ');

/** Empty input -> null, otherwise a number. */
export const toNum = (text: string) => (text.trim() === '' ? null : Number(text));
export const fromNum = (n?: number | null) => (n === null || n === undefined ? '' : String(n));

/** Date and time in the interface language, or a dash. */
export const dateTime = (iso: string | null, locale: string) =>
  iso
    ? new Date(iso).toLocaleString(
        locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'uz-UZ',
        {
          dateStyle: 'medium',
          timeStyle: 'short',
        },
      )
    : '-';

export const emptyCountry = (): CountryRow => ({
  code: '',
  name_uz: '',
  name_ru: '',
  name_en: '',
  flag_url: null,
  admissions_note: null,
  verified: false,
  source_name: ADMIN_SOURCE,
  source_url: null,
  fetched_at: null,
  updated_at: '',
});
