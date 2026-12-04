import { useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import {
  addBlockedDomain,
  cleanDomain,
  deleteBlockedDomain,
  isDomain,
  listBlockedDomains,
} from './api';
import { Card, DeleteButton, ErrorBox, TextField } from './ui';

/**
 * Disposable email domains. Sign-up with an address on one of these domains
 * (or a subdomain) is refused by the database.
 */
export function BlockedDomains() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const domains = useQuery({ queryKey: ['admin', 'blocked-domains'], queryFn: listBlockedDomains });
  const [domain, setDomain] = useState('');
  const [note, setNote] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const list = useMemo(() => {
    const words = q.trim().toLowerCase();
    return (domains.data ?? []).filter((d) => !words || d.domain.includes(words));
  }, [domains.data, q]);

  const refresh = () => client.invalidateQueries({ queryKey: ['admin', 'blocked-domains'] });

  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const value = cleanDomain(domain);
    if (!isDomain(value)) {
      setError(new Error(t('admin.blocked.invalid')));
      return;
    }
    if (domains.data?.some((d) => d.domain === value)) {
      setError(new Error(t('admin.blocked.exists')));
      return;
    }
    setBusy(true);
    try {
      await addBlockedDomain(value, note.trim() || null);
      setDomain('');
      setNote('');
      notify(t('admin.common.saved'));
      await refresh();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={t('admin.blocked.title')}
      text={
        domains.data
          ? t('admin.blocked.count', { count: domains.data.length })
          : t('admin.blocked.text')
      }
    >
      <form
        onSubmit={onAdd}
        className="mb-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
        data-testid="blocked-form"
      >
        <TextField
          label={t('admin.blocked.domain')}
          placeholder="tempmail.com"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <TextField
          label={t('admin.blocked.note')}
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button type="submit" disabled={busy} className="min-h-11">
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-4" aria-hidden />
          )}
          {t('admin.common.add')}
        </Button>
      </form>
      <div className="mb-3">
        <ErrorBox error={error ?? domains.error} />
      </div>
      <div className="relative mb-3 max-w-sm">
        <Search
          className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('admin.common.search')}
          aria-label={t('admin.blocked.search')}
          className="input pl-9"
        />
      </div>
      {!domains.data ? (
        <Skeleton className="h-40 w-full" />
      ) : list.length === 0 ? (
        <p className="text-muted text-sm">{t('admin.common.nothing')}</p>
      ) : (
        <ul
          className="border-line divide-line max-h-96 divide-y overflow-y-auto rounded-xl border"
          data-testid="blocked-list"
        >
          {list.map((d) => (
            <li key={d.domain} className="flex items-center justify-between gap-3 py-1 pr-1 pl-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{d.domain}</span>
                {d.note && <span className="text-muted block truncate text-xs">{d.note}</span>}
              </span>
              <DeleteButton
                compact
                label={`${t('admin.common.delete')}: ${d.domain}`}
                onConfirm={async () => {
                  setError(null);
                  try {
                    await deleteBlockedDomain(d.domain);
                    notify(t('admin.common.deleted'));
                    await refresh();
                  } catch (err) {
                    setError(err);
                  }
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
