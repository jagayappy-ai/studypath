import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Save, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { normalize } from '@/lib/format';
import type { LocalizedText } from '@/types';
import {
  ADMIN_SOURCE,
  deleteField,
  deleteProfession,
  listFields,
  listProfessions,
  saveField,
  saveProfession,
  slugify,
  type FieldRow,
} from '../api';
import {
  Card,
  CheckField,
  ChipPicker,
  DeleteButton,
  ErrorBox,
  PageTitle,
  TextArea,
  TextField,
} from '../ui';
import { fromList, toList } from '../helpers';

const LANGS = ['uz', 'ru', 'en'] as const;
const SUBJECTS = [
  'math',
  'physics',
  'chemistry',
  'biology',
  'informatics',
  'english',
  'native',
  'literature',
  'history',
  'geography',
  'art',
  'sport',
] as const;
const EXAMS = ['ielts', 'sat', 'portfolio', 'interview', 'gmat'] as const;

type FieldDraft = Omit<FieldRow, 'about'> & { about: LocalizedText; isNew: boolean };
type ProfessionDraft = {
  id: string;
  names: { uz: string; ru: string; en: string };
  fields: string[];
  isNew: boolean;
};

const blankField = (): FieldDraft => ({
  id: '',
  name_uz: '',
  name_ru: '',
  name_en: '',
  about: { uz: '', ru: '', en: '' },
  school_subjects: [],
  abroad_exams: [],
  directory_keyword: null,
  sort: 100,
  source_name: ADMIN_SOURCE,
  source_url: null,
  verified: false,
  fetched_at: null,
  updated_at: '',
  isNew: true,
});

function FieldForm({ draft, onDone }: { draft: FieldDraft; onDone: (saved: boolean) => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const set = <K extends keyof FieldDraft>(k: K, v: FieldDraft[K]) =>
    setF((x) => ({ ...x, [k]: v }));
  return (
    <div className="space-y-4" data-testid="field-form">
      <div className="grid gap-3 sm:grid-cols-3">
        {LANGS.map((l) => (
          <TextField
            key={l}
            label={`${t('admin.common.name')} (${l.toUpperCase()})`}
            value={f[`name_${l}`]}
            onChange={(e) => set(`name_${l}`, e.target.value)}
          />
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {LANGS.map((l) => (
          <TextArea
            key={l}
            label={`${t('admin.fields.about')} (${l.toUpperCase()})`}
            value={f.about[l]}
            onChange={(e) => set('about', { ...f.about, [l]: e.target.value })}
          />
        ))}
      </div>
      <ChipPicker
        label={t('admin.fields.subjects')}
        options={SUBJECTS.map((s) => ({ value: s, label: t(`fieldPage.subjects.${s}`) }))}
        value={f.school_subjects}
        onChange={(v) => set('school_subjects', v)}
      />
      <ChipPicker
        label={t('admin.fields.exams')}
        options={EXAMS.map((s) => ({ value: s, label: t(`fieldPage.exams.${s}.name`) }))}
        value={f.abroad_exams}
        onChange={(v) => set('abroad_exams', v)}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField
          label={t('admin.fields.keyword')}
          value={f.directory_keyword ?? ''}
          onChange={(e) => set('directory_keyword', e.target.value || null)}
        />
        <TextField
          label={t('admin.fields.sort')}
          type="number"
          value={String(f.sort)}
          onChange={(e) => set('sort', Number(e.target.value) || 0)}
        />
        <TextField
          label={t('admin.common.sourceUrl')}
          type="url"
          placeholder="https://"
          value={f.source_url ?? ''}
          onChange={(e) => set('source_url', e.target.value || null)}
        />
      </div>
      <CheckField
        label={t('admin.common.verified')}
        checked={f.verified}
        onChange={(v) => set('verified', v)}
      />
      <ErrorBox error={error} />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={busy || !f.name_en.trim() || !f.name_uz.trim() || !f.name_ru.trim()}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const { isNew, updated_at, ...row } = f;
              await saveField({
                ...row,
                id: isNew ? slugify(f.name_en) : f.id,
                about: Object.fromEntries(LANGS.map((l) => [l, f.about[l].trim()])),
                source_name: f.source_name || ADMIN_SOURCE,
                fetched_at: new Date().toISOString(),
              });
              onDone(true);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('admin.common.save')}
        </Button>
        <Button variant="ghost" onClick={() => onDone(false)}>
          {t('admin.common.cancel')}
        </Button>
      </div>
    </div>
  );
}

function ProfessionForm({
  draft,
  fields,
  onDone,
}: {
  draft: ProfessionDraft;
  fields: { value: string; label: string }[];
  onDone: (saved: boolean) => void;
}) {
  const { t } = useTranslation();
  const [p, setP] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return (
    <div className="space-y-4" data-testid="profession-form">
      <div className="grid gap-3 sm:grid-cols-3">
        {LANGS.map((l) => (
          <TextField
            key={l}
            label={`${t('admin.fields.professionNames')} (${l.toUpperCase()})`}
            hint={t('admin.fields.commaHint')}
            value={p.names[l]}
            onChange={(e) => setP({ ...p, names: { ...p.names, [l]: e.target.value } })}
          />
        ))}
      </div>
      <ChipPicker
        label={t('admin.fields.linkedFields')}
        options={fields}
        value={p.fields}
        onChange={(v) => setP({ ...p, fields: v })}
      />
      <ErrorBox error={error} />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={
            busy || !toList(p.names.en).length || !toList(p.names.uz).length || !p.fields.length
          }
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const names = {
                uz: toList(p.names.uz),
                ru: toList(p.names.ru),
                en: toList(p.names.en),
              };
              await saveProfession({ id: p.isNew ? slugify(names.en[0]) : p.id, names }, p.fields);
              onDone(true);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('admin.common.save')}
        </Button>
        <Button variant="ghost" onClick={() => onDone(false)}>
          {t('admin.common.cancel')}
        </Button>
      </div>
    </div>
  );
}

const iconBtn = 'text-muted hover:text-primary grid size-11 place-items-center rounded-lg';

export default function FieldsPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const fields = useQuery({ queryKey: ['admin', 'fields'], queryFn: listFields });
  const professions = useQuery({ queryKey: ['admin', 'professions'], queryFn: listProfessions });
  const [field, setField] = useState<FieldDraft | null>(null);
  const [prof, setProf] = useState<ProfessionDraft | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState<unknown>(null);
  const lang = (i18n.language as 'uz' | 'ru' | 'en') ?? 'uz';

  const options = useMemo(
    () => (fields.data ?? []).map((f) => ({ value: f.id, label: f[`name_${lang}`] || f.name_en })),
    [fields.data, lang],
  );
  const fieldName = new Map(options.map((o) => [o.value, o.label]));
  const profList = useMemo(() => {
    const words = normalize(q);
    return (professions.data ?? []).filter((p) => !words || p.search_text.includes(words));
  }, [professions.data, q]);

  const done = (key: string) => (saved: boolean) => {
    if (key === 'fields') setField(null);
    else setProf(null);
    if (saved) {
      notify(t('admin.common.saved'));
      void client.invalidateQueries({ queryKey: ['admin', key] });
    }
  };
  const remove = (fn: () => Promise<unknown>, key: string) => async () => {
    setError(null);
    try {
      await fn();
      notify(t('admin.common.deleted'));
      await client.invalidateQueries({ queryKey: ['admin', key] });
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      <PageTitle title={t('admin.fields.title')} text={t('admin.fields.text')} />
      <div className="space-y-5">
        <ErrorBox error={error ?? fields.error ?? professions.error} />
        <Card
          title={t('admin.fields.fields')}
          action={
            !field && (
              <Button variant="outline" size="sm" onClick={() => setField(blankField())}>
                <Plus className="size-4" aria-hidden />
                {t('admin.common.add')}
              </Button>
            )
          }
        >
          {field && (
            <div className="border-primary/30 mb-5 rounded-xl border p-4">
              <FieldForm key={field.id || 'new'} draft={field} onDone={done('fields')} />
            </div>
          )}
          {!fields.data ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {fields.data.map((f) => (
                <li
                  key={f.id}
                  className="border-line flex items-center gap-2 rounded-xl border py-1 pr-1 pl-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {f[`name_${lang}`] || f.name_en}
                    </span>
                    <span className="text-muted block truncate text-xs">{f.id}</span>
                  </span>
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`${t('admin.common.edit')}: ${f.name_en}`}
                    onClick={() => {
                      const about = (f.about ?? {}) as Partial<LocalizedText>;
                      setField({
                        ...f,
                        about: { uz: about.uz ?? '', ru: about.ru ?? '', en: about.en ?? '' },
                        isNew: false,
                      });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <DeleteButton
                    compact
                    label={`${t('admin.common.delete')}: ${f.name_en}`}
                    onConfirm={remove(() => deleteField(f.id), 'fields')}
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title={t('admin.fields.professions')}
          text={
            professions.data
              ? t('admin.fields.professionCount', { count: professions.data.length })
              : undefined
          }
          action={
            !prof && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setProf({ id: '', names: { uz: '', ru: '', en: '' }, fields: [], isNew: true })
                }
              >
                <Plus className="size-4" aria-hidden />
                {t('admin.common.add')}
              </Button>
            )
          }
        >
          {prof && (
            <div className="border-primary/30 mb-5 rounded-xl border p-4">
              <ProfessionForm
                key={prof.id || 'new'}
                draft={prof}
                fields={options}
                onDone={done('professions')}
              />
            </div>
          )}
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
              aria-label={t('admin.common.search')}
              className="input pl-9"
            />
          </div>
          {!professions.data ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {profList.map((p) => {
                const names = p.names as { uz: string[]; ru: string[]; en: string[] };
                const links = [...p.links]
                  .sort((a, b) => a.position - b.position)
                  .map((l) => l.field_id);
                return (
                  <li key={p.id} className="flex items-center gap-2 py-1.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {(names[lang] ?? names.en ?? [])[0] ?? p.id}
                      </span>
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {links.map((id) => (
                          <Badge key={id}>{fieldName.get(id) ?? id}</Badge>
                        ))}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={iconBtn}
                      aria-label={t('admin.common.edit')}
                      onClick={() =>
                        setProf({
                          id: p.id,
                          names: {
                            uz: fromList(names.uz),
                            ru: fromList(names.ru),
                            en: fromList(names.en),
                          },
                          fields: links,
                          isNew: false,
                        })
                      }
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <DeleteButton
                      compact
                      onConfirm={remove(() => deleteProfession(p.id), 'professions')}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
