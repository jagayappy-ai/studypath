import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { useFilterOptions } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import type { DegreeLevel } from '@/types';
import { SearchAutocomplete } from './SearchAutocomplete';

/** The big search form on the home page: field/profession + country + degree. */
export function HeroSearch() {
  const { t } = useTranslation();
  const { country: countryName } = useLocale();
  const navigate = useNavigate();
  const { data: options } = useFilterOptions();
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
  const [degree, setDegree] = useState<DegreeLevel | ''>('');

  const go = (q: string) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (country) params.set('country', country);
    if (degree) params.set('degree', degree);
    navigate(`/search?${params.toString()}`);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    go(query);
  };

  return (
    <form onSubmit={onSubmit} role="search" className="card relative z-10 p-3 sm:p-4">
      <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_auto] md:items-end">
        <SearchAutocomplete
          label={t('search.fieldLabel')}
          value={query}
          onChange={setQuery}
          onSubmit={go}
        />
        <label className="text-muted block text-xs font-semibold">
          <span className="mb-1.5 block">{t('search.countryLabel')}</span>
          <Select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="[&_select]:h-12"
          >
            <option value="">{t('search.anyCountry')}</option>
            {options?.countries.map((c) => (
              <option key={c.code} value={c.code}>
                {countryName(c.code)}
              </option>
            ))}
          </Select>
        </label>
        <label className="text-muted block text-xs font-semibold">
          <span className="mb-1.5 block">{t('search.degreeLabel')}</span>
          <Select
            value={degree}
            onChange={(e) => setDegree(e.target.value as DegreeLevel | '')}
            className="[&_select]:h-12"
          >
            <option value="">{t('search.anyDegree')}</option>
            {(['bachelor', 'master', 'phd'] as const).map((d) => (
              <option key={d} value={d}>
                {t(`degrees.${d}`)}
              </option>
            ))}
          </Select>
        </label>
        <Button type="submit" size="lg" className="h-12 w-full md:w-auto">
          {t('search.submit')}
          <ArrowRight className="size-4" aria-hidden />
        </Button>
      </div>
    </form>
  );
}
