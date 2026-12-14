import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/toast';
import { useParentGuide } from '@/hooks/toolQueries';
import { GUIDE_SECTIONS, type GuideRow, type GuideSection } from '@/lib/letters';
import { supabase } from '@/lib/supabase';
import { Card, TextArea, TextField } from './ui';

const LANGS = ['uz', 'ru', 'en'] as const;

function SectionForm({
  universityId,
  section,
  row,
}: {
  universityId: string;
  section: GuideSection;
  row?: GuideRow;
}) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [body, setBody] = useState(row?.body ?? { uz: '', ru: '', en: '' });
  const [photos, setPhotos] = useState((row?.photos ?? []).join('\n'));
  const [source, setSource] = useState(row?.source_url ?? '');
  const empty = LANGS.every((l) => !body[l].trim());

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = empty
      ? await supabase
          .from('parent_guides')
          .delete()
          .eq('university_id', universityId)
          .eq('section', section)
      : await supabase.from('parent_guides').upsert({
          university_id: universityId,
          section,
          body: { uz: body.uz.trim(), ru: body.ru.trim(), en: body.en.trim() },
          photos: photos
            .split(/\s+/)
            .map((p) => p.trim())
            .filter((p) => /^https?:\/\//.test(p)),
          source_url: source.trim(),
        });
    if (res.error) return notify(t('tools.saveFailed'));
    notify(t('admin.common.saved'));
    await client.invalidateQueries({ queryKey: ['parent-guide', universityId] });
  };

  return (
    <details className="border-line rounded-xl border p-3" open={!!row}>
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">
        {t(`tools.guide.sections.${section}`)}
      </summary>
      <form onSubmit={save} className="mt-2 space-y-3">
        {LANGS.map((l) => (
          <TextArea
            key={l}
            label={l.toUpperCase()}
            required={!empty}
            maxLength={3000}
            value={body[l]}
            onChange={(e) => setBody({ ...body, [l]: e.target.value })}
          />
        ))}
        <TextArea
          label={t('admin.guide.photos')}
          value={photos}
          onChange={(e) => setPhotos(e.target.value)}
        />
        <TextField
          label={t('admin.common.sourceUrl')}
          type="url"
          required={!empty}
          placeholder="https://"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
        <Button type="submit" size="sm">
          <Save className="size-4" aria-hidden />
          {t('admin.common.save')}
        </Button>
      </form>
    </details>
  );
}

/** Admin: the parent guide sections of a university, each with a required source. */
export function ParentGuideEditor({ universityId }: { universityId: string }) {
  const { t } = useTranslation();
  const guide = useParentGuide(universityId);
  if (guide.isLoading) return null;
  const rows = new Map((guide.data ?? []).map((r) => [r.section, r]));
  return (
    <Card title={t('admin.guide.title')} text={t('admin.guide.text')}>
      <div className="space-y-2">
        {GUIDE_SECTIONS.map((s) => (
          <SectionForm key={s} universityId={universityId} section={s} row={rows.get(s)} />
        ))}
      </div>
    </Card>
  );
}
