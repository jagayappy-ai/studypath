import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Info } from 'lucide-react';
import { BranchHowTo } from '@/components/admission/BranchHowTo';
import { DtmTestScheme } from '@/components/admission/DtmTestScheme';
import { ForeignHowTo } from '@/components/admission/ForeignHowTo';
import { WhatYouNeed } from '@/components/admission/WhatYouNeed';
import { DataSource } from '@/components/ui/DataSource';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { SourceNote } from '@/components/ui/SourceNote';
import { useLocale } from '@/hooks/useLocale';
import { Panel, ScoreTile } from './shared';

function DtmOverview() {
  const { t } = useTranslation();
  return (
    <Panel title={t('howto.title')} subtitle={t('howto.dtm.overviewLead')}>
      <div className="grid gap-6 lg:grid-cols-2">
        <DtmTestScheme subjects={[]} />
        <div className="space-y-4 text-sm">
          <p className="text-muted">{t('howto.dtm.overviewText')}</p>
          <p className="bg-accent-soft text-accent-ink rounded-xl p-3.5 text-xs leading-relaxed">
            {t('howto.dtm.certificate')}
          </p>
          <Link
            to="/checker"
            className="text-primary inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-2 hover:underline"
          >
            {t('howto.checkChance')}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </Panel>
  );
}

export function AdmissionTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l } = useLocale();
  if (u.section === 'foreign')
    return (
      <div className="space-y-6">
        <ForeignHowTo university={u} />
        <WhatYouNeed university={u} />
      </div>
    );
  if (u.kind === 'branch') return <BranchHowTo university={u} />;
  const r = u.requirements ?? {};
  const tiles: { label: string; value?: number; suffix?: string; highlight?: boolean }[] = [
    {
      label: t('university.requirements.dtmContractMin', { year: u.scoreYear }),
      value: u.scoreRange?.[0],
      suffix: t('university.requirements.dtmMax'),
      highlight: true,
    },
    {
      label: t('university.requirements.dtmContractMax', { year: u.scoreYear }),
      value: u.scoreRange?.[1],
      suffix: t('university.requirements.dtmMax'),
    },
    { label: t('university.requirements.gpa'), value: r.gpa, suffix: '/ 5' },
    { label: t('university.requirements.ielts'), value: r.ielts, highlight: !u.scoreRange },
    { label: t('university.requirements.toefl'), value: r.toefl },
    { label: t('university.requirements.duolingo'), value: r.duolingo },
    { label: t('university.requirements.sat'), value: r.sat },
    { label: t('university.requirements.act'), value: r.act },
  ];
  return (
    <div className="space-y-6">
      {u.kind === 'dtm' && <DtmOverview />}
      <Panel
        title={t('university.requirements.title')}
        subtitle={t('university.requirements.subtitle')}
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {tiles
            .filter((tile) => tile.value !== undefined)
            .map((tile) => (
              <ScoreTile
                key={tile.label}
                label={tile.label}
                value={tile.value}
                suffix={tile.suffix}
                highlight={tile.highlight}
              />
            ))}
        </div>
        {r.internalExam && (
          <div className="border-line bg-bg mt-5 flex gap-3 rounded-xl border p-4">
            <ClipboardList className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">{t('university.requirements.internalExam')}</p>
              <p className="text-muted mt-1 text-sm">
                {t('university.requirements.internalExamText')}
              </p>
            </div>
          </div>
        )}
        {u.kind === 'dtm' && (
          <p className="bg-bg text-muted mt-5 flex gap-2.5 rounded-xl p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('university.requirements.dtmHint')}
          </p>
        )}
        {r.notes && (
          <p className="bg-accent-soft text-accent-ink mt-5 flex gap-2.5 rounded-xl p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <strong>{t('university.requirements.notes')}:</strong> {l(r.notes)}
            </span>
          </p>
        )}
        {u.kind === 'dtm' ? (
          <SourceNote source="dtm" href={u.sourceUrl} className="mt-5" />
        ) : (
          <DataSource
            source={u.requirementSource}
            officialUrl={u.admissionsUrl ?? u.website}
            className="mt-5"
          />
        )}
      </Panel>
    </div>
  );
}
