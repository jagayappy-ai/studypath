import type { Locale } from '@/types';

const INTL_LOCALE: Record<Locale, string> = { uz: 'uz-Latn-UZ', ru: 'ru-RU', en: 'en-GB' };

export const intlLocale = (locale: string): string => INTL_LOCALE[locale as Locale] ?? 'en-GB';

export function formatUsd(value: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

const MONTHS: Record<Locale, string[]> = {
  uz: [
    'yanvar',
    'fevral',
    'mart',
    'aprel',
    'may',
    'iyun',
    'iyul',
    'avgust',
    'sentabr',
    'oktabr',
    'noyabr',
    'dekabr',
  ],
  ru: [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

/**
 * Formats an ISO date as "15 January 2027". Done by hand because browser
 * support for Uzbek month names in Intl is inconsistent.
 */
export function formatDate(iso: string | Date, locale: string): string {
  const d = typeof iso === 'string' ? new Date(`${iso}T00:00:00`) : iso;
  const months = MONTHS[(locale as Locale) in MONTHS ? (locale as Locale) : 'en'];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  if (locale === 'uz') return `${year}-yil ${day}-${month}`;
  return `${day} ${month} ${year}`;
}

export function daysUntil(iso: string, now = new Date()): number {
  const target = new Date(`${iso}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Normalises text for search: lower case, unified apostrophes, no diacritics. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ʻʼ'`’‘]/g, '')
    .replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Whole days since a timestamp (0 for the future). */
export function daysSince(iso: string, now = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
}
