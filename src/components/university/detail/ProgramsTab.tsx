import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { useLocale } from '@/hooks/useLocale';
import { formatUsd } from '@/lib/format';
import { SourceNote } from '@/components/ui/SourceNote';
import { DirectionsTab } from './DirectionsTab';
import { Panel } from './shared';

export function ProgramsTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (u.kind === 'dtm') return <DirectionsTab university={u} />;
  return (
    <Panel title={t('university.programs.title')}>
      <div className="-mx-5 overflow-x-auto sm:-mx-7">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-line text-muted border-b text-xs">
              <th scope="col" className="px-5 py-2.5 font-semibold sm:px-7">
                {t('university.programs.field')}
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                {t('university.programs.degree')}
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                {t('university.programs.duration')}
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                {t('university.programs.language')}
              </th>
              <th scope="col" className="px-5 py-2.5 text-right font-semibold sm:px-7">
                {t('university.programs.tuition')}
              </th>
            </tr>
          </thead>
          <tbody>
            {u.programs.map((p) => (
              <tr key={p.id} className="border-line hover:bg-bg border-b last:border-b-0">
                <th scope="row" className="text-ink px-5 py-3 font-semibold sm:px-7">
                  {p.name ?? t(`fields.${p.field}`)}
                  {p.name && p.field && (
                    <Link
                      to={`/field/${p.field}`}
                      className="text-muted hover:text-primary block text-xs font-normal underline-offset-2 hover:underline"
                    >
                      {t(`fields.${p.field}`)}
                    </Link>
                  )}
                </th>
                <td className="text-muted px-3 py-3">{t(`degrees.${p.degree}`)}</td>
                <td className="text-muted px-3 py-3">
                  {p.durationYears ? t('common.years', { count: p.durationYears }) : '—'}
                </td>
                <td className="text-muted px-3 py-3">
                  {p.language ? t(`instructionLanguages.${p.language}`) : '—'}
                </td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums sm:px-7">
                  {p.tuitionUsd === undefined
                    ? '—'
                    : p.tuitionUsd === 0
                      ? t('common.free')
                      : formatUsd(p.tuitionUsd, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SourceNote approximate website={u.website} className="mt-5" />
    </Panel>
  );
}
