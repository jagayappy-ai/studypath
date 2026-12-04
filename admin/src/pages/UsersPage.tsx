import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MailWarning, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatNumber, normalize } from '@/lib/format';
import { getUsers } from '../api';
import { BlockedDomains } from '../BlockedDomains';
import { Card, ErrorBox, PageTitle, SelectField, TableWrap, td, th } from '../ui';
import { dateTime } from '../helpers';

export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: getUsers });
  const [q, setQ] = useState('');
  const [show, setShow] = useState<'all' | 'confirmed' | 'unconfirmed'>('all');
  const list = useMemo(() => {
    const words = normalize(q);
    return (users.data ?? []).filter(
      (u) =>
        (show === 'all' || u.confirmed === (show === 'confirmed')) &&
        (!words || normalize(`${u.full_name} ${u.email}`).includes(words)),
    );
  }, [users.data, q, show]);
  const unconfirmed = users.data?.filter((u) => !u.confirmed).length ?? 0;

  return (
    <>
      <PageTitle
        title={t('admin.users.title')}
        text={
          users.data ? t('admin.users.count', { count: users.data.length }) : t('admin.users.text')
        }
      />
      <ErrorBox error={users.error} />
      <Card>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="relative w-full max-w-sm">
            <Search
              className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('admin.users.search')}
              aria-label={t('admin.users.search')}
              className="input pl-9"
            />
          </div>
          <SelectField
            label={t('admin.users.show')}
            value={show}
            onChange={(e) => setShow(e.target.value as typeof show)}
            className="w-full sm:w-56"
            data-testid="users-filter"
          >
            <option value="all">{t('admin.common.all')}</option>
            <option value="confirmed">{t('admin.users.confirmed')}</option>
            <option value="unconfirmed">
              {t('admin.users.unconfirmed')} ({unconfirmed})
            </option>
          </SelectField>
        </div>
        {!users.data ? (
          <Skeleton className="h-60 w-full" />
        ) : (
          <TableWrap>
            <table className="w-full text-sm" data-testid="users-table">
              <thead>
                <tr>
                  <th className={th}>{t('admin.users.name')}</th>
                  <th className={th}>{t('admin.users.email')}</th>
                  <th className={th}>{t('admin.users.joined')}</th>
                  <th className={th}>{t('admin.users.lastSeen')}</th>
                  <th className={th}>{t('admin.users.saved')}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td className={td}>
                      <span className="flex items-center gap-2 font-semibold">
                        <span className="max-w-48 truncate">{u.full_name || '-'}</span>
                        {u.is_admin && <Badge tone="accent">{t('admin.badge')}</Badge>}
                      </span>
                    </td>
                    <td className={td}>
                      <span className="block max-w-64 truncate">{u.email}</span>
                      {!u.confirmed && (
                        <span className="mt-1 inline-flex" data-testid="unconfirmed-badge">
                          <Badge tone="accent">
                            <MailWarning className="mr-1 size-3.5" aria-hidden />
                            {t('admin.users.unconfirmed')}
                          </Badge>
                        </span>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {dateTime(u.created_at, i18n.language)}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {dateTime(u.last_sign_in_at, i18n.language)}
                    </td>
                    <td className={`${td} tabular-nums`}>
                      {formatNumber(u.favorites, i18n.language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
      <div className="mt-4">
        <BlockedDomains />
      </div>
    </>
  );
}
