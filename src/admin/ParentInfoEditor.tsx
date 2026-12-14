import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/toast';
import { useParentInfo } from '@/hooks/toolQueries';
import type { ParentInfo } from '@/lib/letters';
import { supabase } from '@/lib/supabase';
import { Card, TextArea, TextField } from './ui';

function Form({ universityId, initial }: { universityId: string; initial: ParentInfo }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [f, setF] = useState(initial);
  const clean = (s: string | null) => s?.trim() || null;
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.from('parent_info').upsert({
          university_id: universityId,
          covered: clean(f.covered),
          housing: clean(f.housing),
          safety: clean(f.safety),
          source_url: clean(f.source_url),
        });
        if (error) return notify(t('tools.saveFailed'));
        notify(t('admin.common.saved'));
        await client.invalidateQueries({ queryKey: ['parent-info', universityId] });
      }}
    >
      {(['covered', 'housing', 'safety'] as const).map((k) => (
        <TextArea
          key={k}
          label={t(`admin.parentInfo.${k}`)}
          maxLength={1500}
          value={f[k] ?? ''}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
        />
      ))}
      <TextField
        label={t('admin.common.sourceUrl')}
        type="url"
        placeholder="https://"
        value={f.source_url ?? ''}
        onChange={(e) => setF({ ...f, source_url: e.target.value })}
      />
      <Button type="submit">
        <Save className="size-4" aria-hidden />
        {t('admin.common.save')}
      </Button>
    </form>
  );
}

/** Admin: what the parent letter says about grants, housing and safety (in Uzbek). */
export function ParentInfoEditor({ universityId }: { universityId: string }) {
  const { t } = useTranslation();
  const info = useParentInfo(universityId);
  return (
    <Card title={t('admin.parentInfo.title')} text={t('admin.parentInfo.text')}>
      {info.isLoading ? null : (
        <Form
          universityId={universityId}
          initial={info.data ?? { covered: null, housing: null, safety: null, source_url: null }}
        />
      )}
    </Card>
  );
}
