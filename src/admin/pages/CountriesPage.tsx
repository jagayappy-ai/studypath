import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { normalize } from '@/lib/format';
import { deleteCountry, listCountries, type CountryRow } from '../api';
import { CountryFlag } from '../CountryFlag';
import { CountryForm } from '../CountryForm';
import { Card, DeleteButton, ErrorBox, PageTitle, TableWrap, td, th } from '../ui';
import { emptyCountry } from '../helpers';

export default function CountriesPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const countries = useQuery({ queryKey: ['admin', 'countries'], queryFn: listCountries });
  const [editing, setEditing] = useState<{ row: CountryRow; isNew: boolean } | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState<unknown>(null);
  const list = useMemo(() => {
    const words = normalize(q);
    return (countries.data ?? []).filter(
      (c) =>
        !words ||
        normalize(`${c.code} ${c.name_en} ${c.name_uz ?? ''} ${c.name_ru ?? ''}`).includes(words),
    );
  }, [countries.data, q]);

  const refresh = () => client.invalidateQueries({ queryKey: ['admin', 'countries'] });

  return (
    <>
      <PageTitle
        title={t('admin.countries.title')}
        text={t('admin.countries.text')}
        action={
          <Button onClick={() => setEditing({ row: emptyCountry(), isNew: true })}>
            <Plus className="size-4" aria-hidden />
            {t('admin.countries.add')}
          </Button>
        }
      />
      <div className="space-y-4">
        {editing && (
          <Card title={editing.isNew ? t('admin.countries.add') : t('admin.countries.edit')}>
            <CountryForm
              key={editing.row.code || 'new'}
              initial={editing.row}
              isNew={editing.isNew}
              onCancel={() => setEditing(null)}
              onSaved={() => {
                setEditing(null);
                notify(t('admin.common.saved'));
                void refresh();
              }}
            />
          </Card>
        )}
        <ErrorBox error={error ?? countries.error} />
        <Card>
          <div className="relative mb-4 max-w-sm">
            <Search
              className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('admin.common.search')}
              aria-label={t('admin.common.search')}
              className="input pl-9"
            />
          </div>
          {!countries.data ? (
            <Skeleton className="h-60 w-full" />
          ) : (
            <TableWrap>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={th}>{t('admin.countries.code')}</th>
                    <th className={th}>{t('admin.common.name')}</th>
                    <th className={th}>{t('admin.common.source')}</th>
                    <th className={th}>
                      <span className="sr-only">{t('admin.common.actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.code}>
                      <td className={td}>
                        <span className="flex items-center gap-2 font-semibold tabular-nums">
                          <CountryFlag code={c.code} url={c.flag_url} />
                          {c.code}
                        </span>
                      </td>
                      <td className={td}>
                        <span className="block font-semibold">{c.name_en}</span>
                        <span className="text-muted block text-xs">
                          {[c.name_uz, c.name_ru].filter(Boolean).join(' / ')}
                        </span>
                      </td>
                      <td className={td}>
                        {c.verified ? (
                          <Badge tone="success">{t('source.official')}</Badge>
                        ) : (
                          <Badge>{t('source.unverified')}</Badge>
                        )}
                      </td>
                      <td className={`${td} text-right whitespace-nowrap`}>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing({ row: c, isNew: false });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-label={`${t('admin.common.edit')}: ${c.name_en}`}
                          className="text-muted hover:text-primary inline-grid size-11 place-items-center rounded-lg"
                        >
                          <Pencil className="size-4" aria-hidden />
                        </button>
                        <DeleteButton
                          compact
                          label={`${t('admin.common.delete')}: ${c.name_en}`}
                          onConfirm={async () => {
                            setError(null);
                            try {
                              await deleteCountry(c.code);
                              notify(t('admin.common.deleted'));
                              await refresh();
                            } catch {
                              setError(new Error(t('admin.countries.inUse')));
                            }
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      </div>
    </>
  );
}
