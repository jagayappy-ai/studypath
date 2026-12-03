import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import { useLocale } from '@/hooks/useLocale';
import { Panel } from './shared';

export function DocumentsTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l } = useLocale();
  const [done, setDone] = useLocalStorageState<string[]>(`studypath.docs.${u.id}`, []);
  const total = u.documents.length;
  const ready = u.documents.filter((d) => done.includes(d.type)).length;
  const pct = Math.round((ready / total) * 100);

  return (
    <Panel title={t('university.documents.title')} subtitle={t('university.documents.subtitle')}>
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">
            {t('university.documents.progress', { done: ready, total })}
          </span>
          <span className="text-muted tabular-nums">{pct}%</span>
        </div>
        <div
          className="bg-surface-2 mt-2 h-2 overflow-hidden rounded-full"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={ready}
          aria-label={t('university.documents.title')}
        >
          <div
            className="bg-accent h-full rounded-full transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <ul className="divide-line divide-y">
        {u.documents.map((d) => {
          const checked = done.includes(d.type);
          return (
            <li key={d.type} className="py-2">
              <Checkbox
                checked={checked}
                onChange={() =>
                  setDone((prev) =>
                    prev.includes(d.type) ? prev.filter((x) => x !== d.type) : [...prev, d.type],
                  )
                }
                label={
                  <span className="block">
                    <span
                      className={
                        checked ? 'text-muted font-semibold line-through' : 'font-semibold'
                      }
                    >
                      {t(`docs.${d.type}.name`)}
                    </span>
                    <span className="text-muted mt-0.5 block text-sm">
                      {d.note ? l(d.note) : t(`docs.${d.type}.hint`)}
                    </span>
                  </span>
                }
                hint={
                  <Badge tone={d.required ? 'primary' : 'neutral'}>
                    {d.required ? t('common.required') : t('common.optional')}
                  </Badge>
                }
              />
            </li>
          );
        })}
      </ul>
      {!u.curated && <p className="text-muted mt-6 text-xs">{t('university.generalGuidance')}</p>}
    </Panel>
  );
}
