import { useState } from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { useFaculties } from '@/hooks/queries';

const SHOWN = 8;

/** Where a foreign university's fields come from, with its faculties when listed. */
export function FacultyList({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const listed = u.fieldsSource === 'wikidata';
  const q = useFaculties(u.id, listed);
  const [all, setAll] = useState(false);

  if (u.fieldsSource === 'name')
    return (
      <p className="text-accent-ink bg-accent-soft mt-3 flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed">
        <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />
        {t('university.faculties.guessed')}
      </p>
    );
  if (!listed) return null;
  const list = q.data ?? [];
  const shown = all ? list : list.slice(0, SHOWN);
  return (
    <div className="mt-6">
      <h3 className="text-muted text-sm font-bold">{t('university.faculties.title')}</h3>
      {list.length > 0 && (
        <ul className="border-line mt-3 divide-y divide-[var(--line)] rounded-xl border">
          {shown.map((f) => (
            <li
              key={f.qid}
              className="flex flex-col gap-0.5 px-3.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            >
              <a
                href={`https://www.wikidata.org/wiki/${f.qid}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink hover:text-primary text-sm font-medium"
              >
                {f.name}
              </a>
              <span className="text-muted text-xs sm:text-right">
                {f.fields.map((x) => t(`fields.${x}`)).join(', ')}
              </span>
            </li>
          ))}
        </ul>
      )}
      {list.length > SHOWN && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="text-primary mt-2 inline-flex min-h-11 items-center text-sm font-semibold"
        >
          {all
            ? t('university.faculties.less')
            : t('university.faculties.more', { count: list.length - SHOWN })}
        </button>
      )}
      <p className="text-muted mt-2 flex items-center gap-1.5 text-xs">
        <ExternalLink className="size-3" aria-hidden />
        {t('university.faculties.source')}
      </p>
    </div>
  );
}
