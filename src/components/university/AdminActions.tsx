import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openAdminPanel } from '@/admin/panelMode';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/cn';

/** "Add a university", shown to the admin only. */
export function AddUniversityButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const admin = useIsAdmin();
  if (!admin.data) return null;
  return (
    <button
      type="button"
      onClick={() => openAdminPanel('/admin/universities/new')}
      data-testid="add-university"
      className={buttonClass('primary', 'md', cn('rounded-xl', className))}
    >
      <Plus className="size-4" aria-hidden />
      {t('adminActions.add')}
    </button>
  );
}

async function removeUniversity(id: string) {
  const del = await supabase.from('deleted_universities').upsert({ id });
  if (del.error) throw new Error(del.error.message);
  const { error } = await supabase.from('universities').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

function ConfirmDelete({
  name,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  name: string;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const cancel = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    cancel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="fixed inset-0 z-[60] grid place-items-end sm:place-items-center sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('admin.common.cancel')}
        className="absolute inset-0 bg-[#0c1128]/55"
        onClick={onClose}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        data-testid="delete-dialog"
        className="bg-surface border-line relative w-full max-w-md rounded-t-2xl border p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl"
      >
        <span className="bg-danger/10 text-danger grid size-12 place-items-center rounded-2xl">
          <Trash2 className="size-6" aria-hidden />
        </span>
        <h2 id="delete-title" className="mt-4 text-xl font-extrabold">
          {t('adminActions.confirmTitle')}
        </h2>
        <p className="text-muted mt-2 text-sm break-words">
          {t('adminActions.confirmText', { name })}
        </p>
        {error && <p className="text-danger mt-3 text-sm font-semibold">{error}</p>}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            ref={cancel}
            type="button"
            onClick={onClose}
            className={buttonClass('outline', 'lg', 'w-full rounded-xl')}
          >
            {t('admin.common.cancel')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            data-testid="delete-confirm"
            className={buttonClass('primary', 'lg', 'bg-danger w-full rounded-xl text-white')}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-4" aria-hidden />
            )}
            {t('admin.common.yesDelete')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Edit and delete buttons for one university, shown to the admin only. */
export function UniversityAdminActions({
  id,
  name,
  compact,
  leaveTo,
  className,
}: {
  id: string;
  name: string;
  compact?: boolean;
  /** Where to go after deleting (detail pages). */
  leaveTo?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const admin = useIsAdmin();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!admin.data) return null;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await removeUniversity(id);
      setAsking(false);
      if (leaveTo) navigate(leaveTo, { replace: true });
      await client.invalidateQueries();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const size = compact ? 'sm' : 'md';
  return (
    <div className={cn('relative z-10 flex flex-wrap items-center gap-2', className)}>
      <button
        type="button"
        onClick={() => openAdminPanel(`/admin/universities/${id}`)}
        data-testid="edit-university"
        className={buttonClass('outline', size, 'rounded-xl')}
      >
        <Pencil className="size-4" aria-hidden />
        {t('admin.common.edit')}
      </button>
      <button
        type="button"
        onClick={() => setAsking(true)}
        data-testid="delete-university"
        className={buttonClass('outline', size, 'text-danger hover:border-danger rounded-xl')}
      >
        <Trash2 className="size-4" aria-hidden />
        {t('admin.common.delete')}
      </button>
      {asking && (
        <ConfirmDelete
          name={name}
          busy={busy}
          error={error}
          onConfirm={() => void confirm()}
          onClose={() => !busy && setAsking(false)}
        />
      )}
    </div>
  );
}
