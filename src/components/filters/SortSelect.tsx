import { ArrowUpDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SortKey } from '@/types';
import { Select } from '@/components/ui/Select';

const KEYS: SortKey[] = [
  'rank',
  'tuition-asc',
  'tuition-desc',
  'acceptance-desc',
  'acceptance-asc',
];

export function SortSelect({
  value,
  onChange,
  id = 'sort',
}: {
  value?: SortKey;
  onChange: (v: SortKey) => void;
  id?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-muted flex shrink-0 items-center gap-1.5 text-sm">
        <ArrowUpDown className="size-4" aria-hidden />
        <span className="hidden sm:inline">{t('sort.label')}</span>
      </label>
      <Select
        id={id}
        value={value ?? 'rank'}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="w-56"
      >
        {KEYS.map((k) => (
          <option key={k} value={k}>
            {t(`sort.${k}`)}
          </option>
        ))}
      </Select>
    </div>
  );
}
