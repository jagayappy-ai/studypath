import { useState } from 'react';
import { Flag as FlagIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/toast';
import { supabase } from '@/lib/supabase';

/** Reports a mentor or study buddy to the admins. */
export function ReportButton({ kind, id }: { kind: 'mentor' | 'buddy'; id: string }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  if (!open)
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <FlagIcon className="size-4" aria-hidden />
        {t('tools.people.report')}
      </Button>
    );
  return (
    <form
      className="mt-2 grid w-full gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase
          .from('user_reports')
          .insert({ target_kind: kind, target_id: id, reason: reason.trim() });
        if (error) return notify(t('tools.saveFailed'));
        notify(t('tools.people.reported'));
        setOpen(false);
        setReason('');
      }}
    >
      <label className="text-sm font-semibold">
        {t('tools.people.reportReason')}
        <textarea
          required
          minLength={5}
          maxLength={1000}
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="input mt-1.5 h-auto py-2"
        />
      </label>
      <Button type="submit" size="sm" variant="danger" className="justify-self-start">
        {t('tools.people.sendReport')}
      </Button>
    </form>
  );
}
