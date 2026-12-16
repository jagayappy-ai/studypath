import { Link } from 'react-router-dom';
import { ArrowUpRight, House, ShieldCheck, Venus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useParentGuide } from '@/hooks/toolQueries';
import { useLocale } from '@/hooks/useLocale';
import type { University } from '@/types';

/** Housing and safety for girls (from the parent guide), women's scholarships and the guide link. */
export function GirlsInfo({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { l } = useLocale();
  const { data = [] } = useParentGuide(u.id);
  const rows = data.filter((r) => r.section === 'housing' || r.section === 'safety');
  const women = u.scholarships.filter((s) => s.forWomen);
  if (!rows.length && !women.length) return null;

  return (
    <section data-testid="girls-info" className="card mt-6 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">
        <Venus className="text-primary size-5" aria-hidden />
        {t('tools.girls.title')}
      </h2>
      <div className="mt-3 space-y-3 text-sm">
        {rows.map((r) => {
          const Icon = r.section === 'housing' ? House : ShieldCheck;
          return (
            <div key={r.section} className="flex gap-2.5">
              <Icon className="text-muted mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                <span className="font-semibold">{t(`tools.guide.sections.${r.section}`)}: </span>
                {l(r.body)}{' '}
                <a
                  href={r.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary inline-flex items-center gap-0.5 font-semibold hover:underline"
                >
                  {t('tools.guide.source')}
                  <ArrowUpRight className="size-3" aria-hidden />
                </a>
              </p>
            </div>
          );
        })}
        {women.length > 0 && (
          <p>
            <span className="font-semibold">{t('tools.scholarships.forWomen')}: </span>
            {women.map((s) => l(s.name)).join(', ')}
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4">
        <Link
          to={`/parents/${u.id}`}
          className="text-primary inline-flex min-h-11 items-center text-sm font-semibold hover:underline"
        >
          {t('tools.parent.button')}
        </Link>
        <Link
          to="/scholarships?women=1"
          className="text-primary inline-flex min-h-11 items-center text-sm font-semibold hover:underline"
        >
          {t('tools.scholarships.women')}
        </Link>
      </div>
    </section>
  );
}
