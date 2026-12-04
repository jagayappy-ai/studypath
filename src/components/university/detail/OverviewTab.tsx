import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Users, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { DataSource } from '@/components/ui/DataSource';
import { SourceNote } from '@/components/ui/SourceNote';
import { usePhotoCredit } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber } from '@/lib/format';
import { FacultyList } from './FacultyList';
import { Fact, Panel } from './shared';

/** A short description: hand-written, else built from verified facts. */
function useAbout(u: University): string {
  const { t } = useTranslation();
  const { l, country } = useLocale();
  if (u.description) return l(u.description);
  if (u.kind === 'dtm')
    return t('university.aboutDtm', {
      type: t(`ownership.${u.ownership ?? 'state'}`),
      region: l(u.city),
      count: u.directionCount ?? 0,
    });
  if (u.kind === 'branch')
    return u.partner
      ? t('university.aboutBranch', {
          partner: u.partner.name,
          country: country(u.partner.country),
        })
      : t('university.aboutInternational');
  const where = [l(u.city), country(u.country)].filter(Boolean).join(', ');
  const wiki = l(u.wikiDescription);
  return [
    t('university.aboutForeign', { where }),
    u.founded ? t('university.aboutFounded', { year: u.founded }) : '',
    wiki ? `(${wiki})` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function OverviewTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const about = useAbout(u);
  const { data: credit } = usePhotoCredit(u.id, !!u.photo);
  const facts: { label: string; value: ReactNode; icon?: LucideIcon }[] = [];
  const factsVerified = !!u.factsSource?.verified;
  if (u.rank !== undefined)
    facts.push({
      label: t('common.worldRank'),
      value: factsVerified ? `#${u.rank}` : `#${u.rank} (${t('common.approx')})`,
    });
  if (u.ownership)
    facts.push({ label: t('filters.ownership'), value: t(`ownership.${u.ownership}`) });
  if (u.partner) facts.push({ label: t('university.partner'), value: u.partner.name });
  if (u.founded) facts.push({ label: t('common.founded'), value: u.founded });
  if (u.students)
    facts.push({
      label: t('common.students'),
      value: formatNumber(u.students, locale),
      icon: Users,
    });
  if (u.acceptanceRate !== undefined)
    facts.push({
      label: t('common.acceptance'),
      value: factsVerified
        ? `${u.acceptanceRate}%`
        : `${u.acceptanceRate}% (${t('common.approx')})`,
    });
  if (u.directionCount) facts.push({ label: t('card.directions'), value: u.directionCount });
  if (u.languages.length)
    facts.push({
      label: t('university.languages'),
      value: u.languages.map((x) => t(`instructionLanguages.${x}`)).join(', '),
    });
  if (u.degreeLevels.length)
    facts.push({
      label: t('university.degrees'),
      value: u.degreeLevels.map((d) => t(`degrees.${d}`)).join(', '),
    });

  const wikidataUrl = u.qid ? `https://www.wikidata.org/wiki/${u.qid}` : undefined;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <Panel title={t('university.about')}>
        <p className="text-ink text-[17px] leading-relaxed">{about}</p>
        {u.fields.length > 0 && (
          <>
            <h3 className="text-muted mt-8 text-sm font-bold">{t('university.fields')}</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {u.fields.map((f) => (
                <li key={f}>
                  <Link
                    to={`/field/${f}`}
                    className="focus-visible:ring-primary inline-flex min-h-11 items-center rounded-md hover:opacity-80"
                  >
                    <Badge tone="primary" className="px-2.5 py-1 text-sm">
                      {t(`fields.${f}`)}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {u.section === 'foreign' && <FacultyList university={u} />}
        {(u.phone || u.email || u.address) && (
          <>
            <h3 className="text-muted mt-8 text-sm font-bold">{t('university.contacts')}</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {u.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="text-muted mt-0.5 size-4 shrink-0" aria-hidden />
                  {u.address}
                </li>
              )}
              {u.phone && (
                <li className="flex items-center gap-2">
                  <Phone className="text-muted size-4 shrink-0" aria-hidden />
                  <a href={`tel:${u.phone.replace(/[^\d+]/g, '')}`} className="hover:text-primary">
                    {u.phone}
                  </a>
                </li>
              )}
              {u.email && (
                <li className="flex items-center gap-2">
                  <Mail className="text-muted size-4 shrink-0" aria-hidden />
                  <a href={`mailto:${u.email}`} className="hover:text-primary break-all">
                    {u.email}
                  </a>
                </li>
              )}
            </ul>
          </>
        )}
        {u.kind === 'dtm' && <SourceNote source="dtm" href={u.sourceUrl} className="mt-6" />}
      </Panel>
      <Panel title={t('university.keyFacts')}>
        {facts.length ? (
          <dl>
            {facts.map((f) => (
              <Fact
                key={f.label}
                label={
                  f.icon ? (
                    <span className="inline-flex items-center gap-1.5">
                      <f.icon className="size-4" aria-hidden />
                      {f.label}
                    </span>
                  ) : (
                    f.label
                  )
                }
                value={f.value}
              />
            ))}
          </dl>
        ) : (
          <p className="text-muted text-sm">{t('common.noData')}</p>
        )}
        {u.qid && <SourceNote source="wikidata" href={wikidataUrl} className="mt-4" />}
        {u.factsSource && (u.acceptanceRate !== undefined || u.tuitionUsd) && (
          <DataSource
            source={u.factsSource}
            officialUrl={u.admissionsUrl ?? u.website}
            className="mt-3"
          />
        )}
        {credit && (
          <p className="text-muted mt-4 text-xs leading-relaxed">
            {t('university.photoCredit')}:{' '}
            <a
              href={credit.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 hover:underline"
            >
              {credit.author || 'Wikimedia Commons'}
            </a>
            {credit.license && (
              <>
                {', '}
                {credit.licenseUrl ? (
                  <a
                    href={credit.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-2 hover:underline"
                  >
                    {credit.license}
                  </a>
                ) : (
                  credit.license
                )}
              </>
            )}
            {' · '}
            {l({ uz: 'Wikimedia Commons', ru: 'Викисклад', en: 'Wikimedia Commons' })}
          </p>
        )}
      </Panel>
    </div>
  );
}
