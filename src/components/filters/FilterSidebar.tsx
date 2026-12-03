import { useTranslation } from 'react-i18next';
import type {
  DegreeLevel,
  InstructionLanguage,
  Ownership,
  Section,
  UniversityFilters,
} from '@/types';
import type { FilterPatch } from '@/hooks/useFilterParams';
import { useFilterOptions } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { FIELD_IDS } from '@/data/fields';
import { Checkbox } from '@/components/ui/Checkbox';
import { Flag } from '@/components/ui/Flag';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { CommitInput } from './CommitInput';
import { Expandable, FilterGroup } from './FilterGroup';

export type FilterKey =
  | 'name'
  | 'country'
  | 'city'
  | 'degree'
  | 'field'
  | 'tuition'
  | 'scholarship'
  | 'intake'
  | 'language'
  | 'ranking'
  | 'ownership';

interface FilterSidebarProps {
  section?: Section;
  filters: UniversityFilters;
  update: (patch: FilterPatch) => void;
  hide?: FilterKey[];
}

const toggle = <T,>(list: T[] | undefined, value: T): T[] =>
  list?.includes(value) ? list.filter((v) => v !== value) : [...(list ?? []), value];

const optNum = (v: string): number | undefined =>
  v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Math.max(0, Number(v));

export function FilterSidebar({ section, filters, update, hide = [] }: FilterSidebarProps) {
  const { t } = useTranslation();
  const { l, country } = useLocale();
  const { data: options, isLoading } = useFilterOptions(section);
  const show = (k: FilterKey) => !hide.includes(k);

  if (isLoading || !options) {
    return (
      <div className="space-y-4 py-4" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }

  const fields = FIELD_IDS.filter((f) => options.fields.includes(f));

  return (
    <div>
      {show('name') && (
        <FilterGroup title={t('filters.search')}>
          <label className="sr-only" htmlFor="filter-name">
            {t('filters.searchPlaceholder')}
          </label>
          <CommitInput
            id="filter-name"
            type="search"
            placeholder={t('filters.searchPlaceholder')}
            value={filters.query ?? ''}
            onCommit={(v) => update({ query: v || undefined })}
          />
        </FilterGroup>
      )}

      {show('country') && options.countries.length > 1 && (
        <FilterGroup title={t('filters.country')}>
          <Expandable
            items={options.countries}
            render={(c) => (
              <Checkbox
                key={c.code}
                checked={!!filters.countries?.includes(c.code)}
                onChange={() => update({ countries: toggle(filters.countries, c.code) })}
                label={
                  <span className="flex items-center gap-2">
                    <Flag code={c.code} />
                    {country(c.code)}
                  </span>
                }
                hint={c.count}
              />
            )}
          />
        </FilterGroup>
      )}

      {show('city') && (
        <FilterGroup title={t('filters.city')} defaultOpen={section === 'local'}>
          <Expandable
            items={options.cities}
            limit={5}
            render={(c) => (
              <Checkbox
                key={c.id}
                checked={!!filters.cities?.includes(c.id)}
                onChange={() => update({ cities: toggle(filters.cities, c.id) })}
                label={l(c.name)}
                hint={c.count}
              />
            )}
          />
        </FilterGroup>
      )}

      {show('ownership') && options.hasOwnership && (
        <FilterGroup title={t('filters.ownership')}>
          <div
            role="radiogroup"
            aria-label={t('filters.ownership')}
            className="flex flex-wrap gap-1.5"
          >
            {([undefined, 'state', 'private'] as (Ownership | undefined)[]).map((o) => {
              const active = filters.ownership === o;
              return (
                <button
                  key={o ?? 'any'}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => update({ ownership: o })}
                  className={
                    active
                      ? 'border-primary bg-primary text-on-primary min-h-11 rounded-full border px-4 text-sm font-semibold'
                      : 'border-line bg-surface text-ink hover:border-muted/60 min-h-11 rounded-full border px-4 text-sm font-medium'
                  }
                >
                  {o ? t(`ownership.${o}`) : t('common.any')}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {show('degree') && (
        <FilterGroup title={t('filters.degree')}>
          <div
            role="radiogroup"
            aria-label={t('filters.degree')}
            className="flex flex-wrap gap-1.5"
          >
            {([undefined, 'bachelor', 'master', 'phd'] as (DegreeLevel | undefined)[]).map((d) => {
              const active = filters.degree === d;
              return (
                <button
                  key={d ?? 'any'}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => update({ degree: d })}
                  className={
                    active
                      ? 'border-primary bg-primary text-on-primary min-h-11 rounded-full border px-4 text-sm font-semibold'
                      : 'border-line bg-surface text-ink hover:border-muted/60 min-h-11 rounded-full border px-4 text-sm font-medium'
                  }
                >
                  {d ? t(`degrees.${d}`) : t('common.any')}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {show('field') && (
        <FilterGroup title={t('filters.field')}>
          <Expandable
            items={fields}
            render={(f) => (
              <Checkbox
                key={f}
                checked={!!filters.fields?.includes(f)}
                onChange={() => update({ fields: toggle(filters.fields, f) })}
                label={t(`fields.${f}`)}
              />
            )}
          />
        </FilterGroup>
      )}

      {show('tuition') && options.tuition.max > 0 && (
        <FilterGroup title={t('filters.tuition')}>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-muted text-xs">
              {t('filters.tuitionMin')}
              <CommitInput
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                placeholder={String(options.tuition.min)}
                className="input mt-1"
                value={filters.tuitionMin?.toString() ?? ''}
                onCommit={(v) => update({ tuitionMin: optNum(v) })}
              />
            </label>
            <label className="text-muted text-xs">
              {t('filters.tuitionMax')}
              <CommitInput
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                placeholder={String(options.tuition.max)}
                className="input mt-1"
                value={filters.tuitionMax?.toString() ?? ''}
                onCommit={(v) => update({ tuitionMax: optNum(v) })}
              />
            </label>
          </div>
        </FilterGroup>
      )}

      {show('scholarship') && (
        <FilterGroup title={t('filters.scholarship')}>
          <Checkbox
            checked={!!filters.scholarship}
            onChange={(e) => update({ scholarship: e.target.checked || undefined })}
            label={t('filters.scholarship')}
          />
        </FilterGroup>
      )}

      {show('intake') && (
        <FilterGroup title={t('filters.intake')}>
          <Select
            aria-label={t('filters.intake')}
            value={filters.intakeMonth ?? ''}
            onChange={(e) =>
              update({ intakeMonth: e.target.value ? Number(e.target.value) : undefined })
            }
          >
            <option value="">{t('common.any')}</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {t(`months.${m}` as 'months.1')}
              </option>
            ))}
          </Select>
        </FilterGroup>
      )}

      {show('language') && (
        <FilterGroup title={t('filters.language')}>
          <Select
            aria-label={t('filters.language')}
            value={filters.language ?? ''}
            onChange={(e) =>
              update({ language: (e.target.value || undefined) as InstructionLanguage | undefined })
            }
          >
            <option value="">{t('common.any')}</option>
            {options.languages.map((lng) => (
              <option key={lng} value={lng}>
                {t(`instructionLanguages.${lng}`)}
              </option>
            ))}
          </Select>
        </FilterGroup>
      )}

      {show('ranking') && options.rank.max > 0 && (
        <FilterGroup title={t('filters.ranking')}>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-muted text-xs">
              {t('filters.rankFrom')}
              <CommitInput
                type="number"
                inputMode="numeric"
                min={1}
                placeholder={String(options.rank.min)}
                className="input mt-1"
                value={filters.rankMin?.toString() ?? ''}
                onCommit={(v) => update({ rankMin: optNum(v) })}
              />
            </label>
            <label className="text-muted text-xs">
              {t('filters.rankTo')}
              <CommitInput
                type="number"
                inputMode="numeric"
                min={1}
                placeholder={String(options.rank.max)}
                className="input mt-1"
                value={filters.rankMax?.toString() ?? ''}
                onCommit={(v) => update({ rankMax: optNum(v) })}
              />
            </label>
          </div>
          {section !== 'local' && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                [1, 10],
                [1, 100],
                [101, undefined],
              ].map(([a, b]) => (
                <button
                  key={`${a}-${b}`}
                  type="button"
                  onClick={() => update({ rankMin: a, rankMax: b })}
                  className="bg-surface-2 text-muted hover:text-ink min-h-11 rounded-md px-3 text-xs font-semibold"
                >
                  {b ? `${a}–${b}` : `${a}+`}
                </button>
              ))}
            </div>
          )}
        </FilterGroup>
      )}
    </div>
  );
}
