import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useCostItems } from '@/hooks/costQueries';
import { useToast } from '@/context/toast';
import { supabase } from '@/lib/supabase';
import { Card, CheckField, DeleteButton, SelectField, TextField } from './ui';

const KINDS = [
  'tuition',
  'living',
  'ielts',
  'sat',
  'application',
  'translation',
  'visa',
  'flight',
  'first_month',
  'insurance',
  'other',
] as const;

/** Admin: every cost of a university, each with its source. */
export function CostEditor({ universityId }: { universityId: string }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const { data = [] } = useCostItems(universityId);
  const empty = {
    kind: 'application' as (typeof KINDS)[number],
    stage: 'before' as 'before' | 'after',
    amount: '',
    currency: 'USD',
    per: 'once' as 'once' | 'year' | 'month',
    grant_covers: false,
    note: '',
    source_url: '',
  };
  const [f, setF] = useState(empty);
  const refresh = () => client.invalidateQueries({ queryKey: ['cost-items', universityId] });

  return (
    <Card title={t('tools.cost.title')} text={t('admin.cost.text')}>
      {data.length > 0 && (
        <ul className="mb-4 space-y-2 text-sm">
          {data.map((c) => (
            <li
              key={c.id}
              className="border-line flex flex-wrap items-center gap-2 rounded-lg border p-2"
            >
              <span className="min-w-0 flex-1">
                {t(`tools.cost.kinds.${c.kind as 'tuition'}`)} · {t(`admin.cost.stages.${c.stage}`)}{' '}
                · {c.amount} {c.currency}
                {c.per !== 'once' && ` / ${t(`tools.cost.per.${c.per}`)}`}
                {c.grant_covers && ` · ${t('tools.cost.covered')}`}
              </span>
              <DeleteButton
                compact
                onConfirm={async () => {
                  await supabase.from('cost_items').delete().eq('id', c.id);
                  await refresh();
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <form
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const note = f.note.trim();
          const { error } = await supabase.from('cost_items').insert({
            university_id: universityId,
            kind: f.kind,
            stage: f.stage,
            amount: Number(f.amount),
            currency: f.currency,
            per: f.per,
            grant_covers: f.grant_covers,
            note: note ? { uz: note, ru: note, en: note } : null,
            source_url: f.source_url.trim(),
          });
          if (error) return notify(t('tools.saveFailed'));
          notify(t('admin.common.saved'));
          setF(empty);
          await refresh();
        }}
      >
        <SelectField
          label={t('admin.cost.kind')}
          value={f.kind}
          onChange={(e) => setF({ ...f, kind: e.target.value as typeof f.kind })}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`tools.cost.kinds.${k}`)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('admin.cost.stage')}
          value={f.stage}
          onChange={(e) => setF({ ...f, stage: e.target.value as 'before' })}
        >
          <option value="before">{t('admin.cost.stages.before')}</option>
          <option value="after">{t('admin.cost.stages.after')}</option>
        </SelectField>
        <SelectField
          label={t('admin.cost.per')}
          value={f.per}
          onChange={(e) => setF({ ...f, per: e.target.value as 'once' })}
        >
          {(['once', 'year', 'month'] as const).map((p) => (
            <option key={p} value={p}>
              {t(`tools.cost.per.${p}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('admin.cost.amount')}
          type="number"
          min={0.01}
          step="0.01"
          required
          value={f.amount}
          onChange={(e) => setF({ ...f, amount: e.target.value })}
        />
        <SelectField
          label={t('admin.cost.currency')}
          value={f.currency}
          onChange={(e) => setF({ ...f, currency: e.target.value })}
        >
          <option value="USD">USD</option>
          <option value="UZS">UZS</option>
        </SelectField>
        <TextField
          label={t('admin.cost.note')}
          maxLength={120}
          value={f.note}
          onChange={(e) => setF({ ...f, note: e.target.value })}
        />
        <TextField
          label={t('admin.common.sourceUrl')}
          type="url"
          required
          placeholder="https://"
          className="sm:col-span-2"
          value={f.source_url}
          onChange={(e) => setF({ ...f, source_url: e.target.value })}
        />
        <CheckField
          label={t('admin.cost.grantCovers')}
          checked={f.grant_covers}
          onChange={(v) => setF({ ...f, grant_covers: v })}
        />
        <Button type="submit" className="justify-self-start">
          <Plus className="size-4" aria-hidden />
          {t('admin.common.add')}
        </Button>
      </form>
    </Card>
  );
}
