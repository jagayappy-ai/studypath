import { useTranslation } from 'react-i18next';
import { useLocale } from '@/hooks/useLocale';
import { useSubject } from '@/hooks/useSubject';
import { CREATIVE_EXAM, DTM_BLOCKS, DTM_MAX, blockMax } from '@/lib/dtm';
import { formatNumber } from '@/lib/format';

/** The five-block DTM test for a pair of entrance subjects, with points. */
export function DtmTestScheme({ subjects }: { subjects: string[] }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const subject = useSubject();
  const rows = [
    { key: 'first', label: t('howto.dtm.block1'), name: subjects[0], block: DTM_BLOCKS.first },
    { key: 'second', label: t('howto.dtm.block2'), name: subjects[1], block: DTM_BLOCKS.second },
    {
      key: 'mandatory',
      label: t('howto.dtm.mandatory'),
      name: t('howto.dtm.mandatorySubjects'),
      block: DTM_BLOCKS.mandatory,
    },
  ];
  const creative = subjects.includes(CREATIVE_EXAM);
  return (
    <div>
      <div className="border-line overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('howto.dtm.testTitle')}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{t('howto.dtm.block')}</th>
              <th scope="col">{t('howto.dtm.questionsCol')}</th>
              <th scope="col">{t('howto.dtm.pointsCol')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, label, name, block }) => (
              <tr key={key} className="border-line border-b">
                <th scope="row" className="py-2.5 pr-2 pl-3.5 text-left align-top font-normal">
                  <span className="text-muted block text-xs">{label}</span>
                  <span className="text-ink font-semibold">
                    {key === 'mandatory' ? name : name ? subject(name) : t('howto.dtm.byDirection')}
                  </span>
                </th>
                <td className="text-muted px-2 py-2.5 text-right align-top text-xs whitespace-nowrap tabular-nums">
                  {key === 'mandatory'
                    ? t('howto.dtm.questionsMandatory', {
                        count: block.questions,
                        points: formatNumber(block.points, locale),
                      })
                    : t('howto.dtm.questions', {
                        count: block.questions,
                        points: formatNumber(block.points, locale),
                      })}
                </td>
                <td className="text-ink py-2.5 pr-3.5 pl-2 text-right align-top font-bold whitespace-nowrap tabular-nums">
                  {formatNumber(blockMax(block), locale)}
                </td>
              </tr>
            ))}
            <tr className="bg-primary-soft">
              <th
                scope="row"
                className="text-primary py-2.5 pl-3.5 text-left font-bold"
                colSpan={2}
              >
                {t('howto.dtm.total')}
              </th>
              <td className="text-primary py-2.5 pr-3.5 text-right font-extrabold tabular-nums">
                {DTM_MAX}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {creative && (
        <p className="text-muted mt-2 text-xs leading-relaxed">{t('howto.dtm.creative')}</p>
      )}
    </div>
  );
}
