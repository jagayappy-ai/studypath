import type { ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EnglishMin, ExamCode } from '@/data/admissionRules';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber } from '@/lib/format';

export function HowToSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-ink text-sm font-bold">{title}</h3>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

/** IELTS / TOEFL / Duolingo minimums as small tiles. */
export function EnglishTiles({ english, extra }: { english: EnglishMin; extra?: string }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const tiles = [
    { label: 'IELTS Academic', value: english.ielts },
    { label: 'TOEFL iBT', value: english.toefl },
    { label: 'Duolingo', value: english.duolingo },
  ].filter((x) => x.value);
  return (
    <div>
      <ul className="grid grid-cols-3 gap-2">
        {tiles.map((x) => (
          <li key={x.label} className="border-line bg-bg rounded-xl border px-3 py-2.5">
            <p className="text-muted truncate text-xs">{x.label}</p>
            <p className="font-display text-ink mt-0.5 text-lg font-extrabold tabular-nums">
              {formatNumber(x.value!, locale)}+
            </p>
          </li>
        ))}
      </ul>
      {extra && (
        <p className="text-muted mt-2 text-xs">{t('howto.localLanguage', { test: extra })}</p>
      )}
    </div>
  );
}

/** Entrance tests and other steps, each with a one-line explanation. */
export function ExamList({
  exams,
  scores,
}: {
  exams: ExamCode[];
  scores?: Partial<Record<ExamCode, number>>;
}) {
  const { t } = useTranslation();
  if (!exams.length) return <p className="text-muted text-sm">{t('howto.noExtraExams')}</p>;
  return (
    <ul className="space-y-2.5">
      {exams.map((code) => (
        <li key={code} className="flex gap-2.5 text-sm">
          <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="text-ink font-semibold">
              {t(`howto.exam.${code}.name`)}
              {scores?.[code] ? ` · ${scores[code]}+` : ''}
            </span>
            <span className="text-muted block text-[13px] leading-snug">
              {t(`howto.exam.${code}.text`)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
