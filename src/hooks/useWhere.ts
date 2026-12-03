import type { University } from '@/types';
import { useLocale } from './useLocale';

/** Where the university is: city (or region), country. */
export function useWhere() {
  const { l, country } = useLocale();
  return (u: University) => [l(u.city), country(u.country)].filter(Boolean).join(', ');
}
