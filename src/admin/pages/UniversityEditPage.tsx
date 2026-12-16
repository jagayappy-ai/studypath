import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Loader2, Plus, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import type { LocalizedText } from '@/types';
import {
  ADMIN_SOURCE,
  addCity,
  deleteUniversity,
  getUniversity,
  listCities,
  listCountries,
  listFields,
  saveUniversity,
  slugify,
  uploadImage,
  uploadCoverPhoto,
  PhotoTooSmall,
  type UniversityInsert,
} from '../api';
import { CountryForm } from '../CountryForm';
import { ProgramsEditor } from '../ProgramsEditor';
import { ParentGuideEditor } from '../ParentGuideEditor';
import { CostEditor } from '../CostEditor';
import { RequirementsEditor } from '../RequirementsEditor';
import {
  Card,
  CheckField,
  ChipPicker,
  DeleteButton,
  ErrorBox,
  ImageInput,
  PageTitle,
  SelectField,
  TextArea,
  TextField,
} from '../ui';
import { emptyCountry, fromNum, toNum } from '../helpers';

const LANGS = ['uz', 'ru', 'en'] as const;
const LANG_NAMES = { uz: "O'zbekcha", ru: 'Русский', en: 'English' } as const;
const INSTRUCTION = ['en', 'uz', 'ru', 'de', 'fr', 'ja', 'ko', 'zh', 'nl', 'it', 'tr'] as const;
const DEGREES = ['bachelor', 'master', 'phd'] as const;

type Form = Omit<UniversityInsert, 'description'> & { description: LocalizedText };

const empty = (): Form => ({
  id: '',
  name: '',
  name_uz: '',
  name_ru: '',
  name_en: '',
  short_name: '',
  section: 'foreign',
  country_code: '',
  city_id: null,
  website: '',
  admissions_url: '',
  logo_url: null,
  photo_url: null,
  description: { uz: '', ru: '', en: '' },
  fields: [],
  languages: [],
  degree_levels: ['bachelor'],
  intake_months: [],
  ownership: null,
  founded: null,
  students: null,
  tuition_min_usd: null,
  tuition_max_usd: null,
  fee_min_uzs: null,
  fee_max_uzs: null,
  acceptance_rate: null,
  has_scholarship: false,
  verified: false,
  facts_verified: false,
  source_name: ADMIN_SOURCE,
  source_url: '',
});

const blankToNull = (v?: string | null) => (v && v.trim() ? v.trim() : null);

export default function UniversityEditPage() {
  const { id } = useParams();
  const isNew = !id;
  const { t } = useTranslation();
  const { notify } = useToast();
  const navigate = useNavigate();
  const client = useQueryClient();

  const existing = useQuery({
    queryKey: ['admin', 'university', id],
    queryFn: () => getUniversity(id!),
    enabled: !isNew,
  });
  const countries = useQuery({ queryKey: ['admin', 'countries'], queryFn: listCountries });
  const fields = useQuery({ queryKey: ['admin', 'fields'], queryFn: listFields });

  const [form, setForm] = useState<Form>(empty);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const row = existing.data;
  if (row && loadedId !== row.id) {
    setLoadedId(row.id);
    const d = (row.description ?? {}) as Partial<LocalizedText>;
    setForm({
      ...empty(),
      ...Object.fromEntries(
        Object.entries(row).filter(([k]) => k in empty() && k !== 'description'),
      ),
      description: { uz: d.uz ?? '', ru: d.ru ?? '', en: d.en ?? '' },
    } as Form);
  }
  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const cities = useQuery({
    queryKey: ['admin', 'cities', form.country_code],
    queryFn: () => listCities(form.country_code),
    enabled: !!form.country_code,
  });

  const [addingCountry, setAddingCountry] = useState(false);
  const [newCity, setNewCity] = useState<{ uz: string; ru: string; en: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    document.title = `${isNew ? t('admin.universities.add') : (row?.name ?? '')} - StudyPath Admin`;
  }, [isNew, row?.name, t]);

  const fieldOptions = useMemo(
    () => (fields.data ?? []).map((f) => ({ value: f.id, label: f.name_en })),
    [fields.data],
  );

  if (!isNew && existing.isLoading) return <Skeleton className="h-[60vh] w-full" />;
  if (!isNew && existing.data === null)
    return (
      <Card title={t('admin.common.notFound')}>
        <Link to="/admin/universities" className="text-primary font-semibold">
          {t('admin.universities.back')}
        </Link>
      </Card>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = form.name.trim() || form.name_en?.trim() || form.name_uz?.trim() || '';
    if (!name)
      return setError(new Error(t('admin.common.required', { field: t('admin.common.name') })));
    if (!form.country_code)
      return setError(new Error(t('admin.common.required', { field: t('filters.country') })));
    if (!form.source_url?.trim())
      return setError(
        new Error(t('admin.common.required', { field: t('admin.common.sourceUrl') })),
      );
    const hasFacts =
      form.tuition_min_usd != null || form.fee_min_uzs != null || form.acceptance_rate != null;
    const ownFacts = !row?.facts_source_name || row.facts_source_name === ADMIN_SOURCE;
    const newId = isNew ? `${slugify(name)}-${Date.now().toString(36).slice(-4)}` : form.id;
    const description = Object.fromEntries(
      LANGS.filter((l) => form.description[l].trim()).map((l) => [l, form.description[l].trim()]),
    );
    const payload: UniversityInsert = {
      id: newId,
      name,
      name_uz: blankToNull(form.name_uz),
      name_ru: blankToNull(form.name_ru),
      name_en: blankToNull(form.name_en),
      short_name: blankToNull(form.short_name),
      section: form.section,
      country_code: form.country_code,
      city_id: form.city_id ?? null,
      website: blankToNull(form.website),
      admissions_url: blankToNull(form.admissions_url),
      logo_url: form.logo_url ?? null,
      photo_url: form.photo_url ?? null,
      description: Object.keys(description).length ? description : null,
      fields: form.fields,
      languages: form.languages,
      degree_levels: form.degree_levels,
      intake_months: form.intake_months,
      ownership: form.ownership || null,
      founded: form.founded ?? null,
      students: form.students ?? null,
      tuition_min_usd: form.tuition_min_usd ?? null,
      tuition_max_usd: form.tuition_max_usd ?? null,
      fee_min_uzs: form.fee_min_uzs ?? null,
      fee_max_uzs: form.fee_max_uzs ?? null,
      acceptance_rate: form.acceptance_rate ?? null,
      has_scholarship: !!form.has_scholarship,
      verified: !!form.verified,
      facts_verified: !!form.facts_verified,
      source_name: form.source_name || ADMIN_SOURCE,
      source_url: blankToNull(form.source_url),
      ...(ownFacts && {
        facts_source_name: hasFacts ? form.source_name || ADMIN_SOURCE : null,
        facts_source_url: hasFacts ? blankToNull(form.source_url) : null,
        facts_verified: hasFacts,
      }),
      fetched_at: new Date().toISOString(),
    };
    if (isNew) payload.notability = 1;
    setBusy(true);
    try {
      await saveUniversity(payload, isNew);
      notify(t('admin.common.saved'));
      void client.invalidateQueries({ queryKey: ['admin'] });
      if (isNew) navigate(`/admin/universities/${newId}`, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const numField = (
    key: keyof Form,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <TextField
      label={label}
      type="number"
      inputMode="decimal"
      value={fromNum(form[key] as number | null)}
      onChange={(e) => set(key, toNum(e.target.value) as never)}
      {...props}
    />
  );

  return (
    <>
      <Link
        to="/admin/universities"
        className="text-muted hover:text-ink mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t('admin.universities.back')}
      </Link>
      <PageTitle
        title={isNew ? t('admin.universities.add') : form.name}
        text={isNew ? t('admin.universities.newText') : form.id}
        action={
          !isNew && (
            <DeleteButton
              onConfirm={async () => {
                try {
                  await deleteUniversity(form.id);
                  notify(t('admin.common.deleted'));
                  void client.invalidateQueries({ queryKey: ['admin'] });
                  navigate('/admin/universities', { replace: true });
                } catch (err) {
                  setError(err);
                }
              }}
            />
          )
        }
      />
      <div className="space-y-5">
        <form onSubmit={submit} className="space-y-5" data-testid="university-form">
          <Card title={t('admin.universities.names')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t('admin.universities.mainName')}
                hint={t('admin.universities.mainNameHint')}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                required
                name="name"
              />
              <TextField
                label={t('admin.universities.shortName')}
                value={form.short_name ?? ''}
                onChange={(e) => set('short_name', e.target.value)}
              />
              {LANGS.map((l) => (
                <TextField
                  key={l}
                  label={`${t('admin.common.name')} (${LANG_NAMES[l]})`}
                  value={(form[`name_${l}`] as string | null) ?? ''}
                  onChange={(e) => set(`name_${l}`, e.target.value)}
                  name={`name_${l}`}
                />
              ))}
            </div>
          </Card>

          <Card title={t('admin.universities.place')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={t('admin.universities.section')}
                value={form.section}
                onChange={(e) => set('section', e.target.value)}
              >
                <option value="foreign">{t('sections.foreign.short')}</option>
                <option value="local">{t('admin.dashboard.local')}</option>
              </SelectField>
              <SelectField
                label={t('filters.ownership')}
                value={form.ownership ?? ''}
                onChange={(e) => set('ownership', e.target.value || null)}
              >
                <option value="">-</option>
                <option value="state">{t('ownership.state')}</option>
                <option value="private">{t('ownership.private')}</option>
              </SelectField>
              <div>
                <SelectField
                  label={t('filters.country')}
                  value={form.country_code}
                  name="country"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, country_code: e.target.value, city_id: null }))
                  }
                  required
                >
                  <option value="">{t('admin.common.choose')}</option>
                  {(countries.data ?? []).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name_en} ({c.code})
                    </option>
                  ))}
                </SelectField>
                <button
                  type="button"
                  onClick={() => setAddingCountry(true)}
                  className="text-primary mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
                >
                  <Plus className="size-4" aria-hidden />
                  {t('admin.countries.add')}
                </button>
              </div>
              <div>
                <SelectField
                  label={t('filters.city')}
                  value={form.city_id ? String(form.city_id) : ''}
                  disabled={!form.country_code}
                  onChange={(e) => set('city_id', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">{t('admin.common.choose')}</option>
                  {(cities.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_en}
                    </option>
                  ))}
                </SelectField>
                {form.country_code && !newCity && (
                  <button
                    type="button"
                    onClick={() => setNewCity({ uz: '', ru: '', en: '' })}
                    className="text-primary mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
                  >
                    <Plus className="size-4" aria-hidden />
                    {t('admin.universities.addCity')}
                  </button>
                )}
              </div>
            </div>
            {addingCountry && (
              <div className="border-line bg-surface-2/40 mt-4 rounded-xl border p-4">
                <CountryForm
                  initial={emptyCountry()}
                  isNew
                  onCancel={() => setAddingCountry(false)}
                  onSaved={async (code) => {
                    await client.invalidateQueries({ queryKey: ['admin', 'countries'] });
                    setForm((f) => ({ ...f, country_code: code, city_id: null }));
                    setAddingCountry(false);
                    notify(t('admin.common.saved'));
                  }}
                />
              </div>
            )}
            {newCity && (
              <div className="border-line bg-surface-2/40 mt-4 rounded-xl border p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  {(['en', 'uz', 'ru'] as const).map((l) => (
                    <TextField
                      key={l}
                      label={`${t('filters.city')} (${LANG_NAMES[l]})`}
                      value={newCity[l]}
                      onChange={(e) => setNewCity({ ...newCity, [l]: e.target.value })}
                    />
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    disabled={!newCity.en.trim() && !newCity.uz.trim()}
                    onClick={async () => {
                      try {
                        const city = await addCity(form.country_code, newCity);
                        await client.invalidateQueries({
                          queryKey: ['admin', 'cities', form.country_code],
                        });
                        set('city_id', city.id);
                        setNewCity(null);
                      } catch (err) {
                        setError(err);
                      }
                    }}
                  >
                    {t('admin.common.add')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setNewCity(null)}>
                    {t('admin.common.cancel')}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card title={t('admin.universities.links')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t('admin.universities.website')}
                type="url"
                value={form.website ?? ''}
                onChange={(e) => set('website', e.target.value)}
                placeholder="https://"
              />
              <TextField
                label={t('admin.universities.admissionsUrl')}
                type="url"
                value={form.admissions_url ?? ''}
                onChange={(e) => set('admissions_url', e.target.value)}
                placeholder="https://"
              />
            </div>
            {form.website && (
              <a
                href={form.website}
                target="_blank"
                rel="noreferrer"
                className="text-primary mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
              >
                {t('admin.universities.openSite')}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </Card>

          <Card title={t('admin.universities.media')}>
            <div className="grid gap-5 sm:grid-cols-2">
              <ImageInput
                label={t('admin.universities.logo')}
                value={form.logo_url}
                onUpload={async (file) =>
                  set('logo_url', await uploadImage('logos', form.name || 'logo', file))
                }
                onClear={() => set('logo_url', null)}
              />
              <ImageInput
                label={t('admin.universities.photo')}
                value={form.photo_url}
                hint={t('admin.universities.photoHint')}
                maxMb={30}
                onUpload={async (file) => {
                  try {
                    set('photo_url', await uploadCoverPhoto(form.name || 'photo', file));
                  } catch (err) {
                    if (err instanceof PhotoTooSmall)
                      throw new Error(t('admin.universities.photoTooSmall', { width: err.width }), {
                        cause: err,
                      });
                    throw err;
                  }
                }}
                onClear={() => set('photo_url', null)}
              />
            </div>
          </Card>

          <Card title={t('admin.universities.description')}>
            <div className="space-y-4">
              {LANGS.map((l) => (
                <TextArea
                  key={l}
                  label={LANG_NAMES[l]}
                  rows={4}
                  value={form.description[l]}
                  onChange={(e) => set('description', { ...form.description, [l]: e.target.value })}
                />
              ))}
            </div>
          </Card>

          <Card title={t('admin.universities.study')}>
            <div className="space-y-5">
              <ChipPicker
                label={t('filters.degree')}
                options={DEGREES.map((d) => ({ value: d, label: t(`degrees.${d}`) }))}
                value={form.degree_levels ?? []}
                onChange={(v) => set('degree_levels', v)}
              />
              <ChipPicker
                label={t('filters.field')}
                options={fieldOptions}
                value={form.fields ?? []}
                onChange={(v) => set('fields', v)}
              />
              <ChipPicker
                label={t('filters.language')}
                options={INSTRUCTION.map((l) => ({
                  value: l,
                  label: t(`instructionLanguages.${l}`),
                }))}
                value={form.languages ?? []}
                onChange={(v) => set('languages', v)}
              />
              <ChipPicker
                label={t('filters.intake')}
                options={Array.from({ length: 12 }, (_, i) => ({
                  value: String(i + 1),
                  label: t(`months.${i + 1}` as 'months.1'),
                }))}
                value={(form.intake_months ?? []).map(String)}
                onChange={(v) =>
                  set(
                    'intake_months',
                    v.map(Number).sort((a, b) => a - b),
                  )
                }
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {numField('founded', t('admin.universities.founded'), { min: 800, max: 2100 })}
                {numField('students', t('admin.universities.students'), { min: 0 })}
                {numField('acceptance_rate', t('admin.universities.acceptance'), {
                  min: 0,
                  max: 100,
                  step: 0.1,
                })}
                {numField('tuition_min_usd', t('admin.universities.tuitionMin'), { min: 0 })}
                {numField('tuition_max_usd', t('admin.universities.tuitionMax'), { min: 0 })}
                {numField('fee_min_uzs', t('admin.universities.feeMin'), { min: 0 })}
                {numField('fee_max_uzs', t('admin.universities.feeMax'), { min: 0 })}
              </div>
              <CheckField
                label={t('filters.scholarship')}
                checked={!!form.has_scholarship}
                onChange={(v) => set('has_scholarship', v)}
              />
            </div>
          </Card>

          <Card title={t('admin.common.source')} text={t('admin.universities.sourceText')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t('admin.common.sourceName')}
                value={form.source_name ?? ''}
                onChange={(e) => set('source_name', e.target.value)}
              />
              <TextField
                label={t('admin.common.sourceUrl')}
                type="url"
                value={form.source_url ?? ''}
                onChange={(e) => set('source_url', e.target.value)}
                placeholder="https://"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-6">
              <CheckField
                label={t('admin.common.verified')}
                checked={!!form.verified}
                onChange={(v) => set('verified', v)}
              />
              <CheckField
                label={t('admin.universities.factsVerified')}
                checked={!!form.facts_verified}
                onChange={(v) => set('facts_verified', v)}
              />
            </div>
          </Card>

          <ErrorBox error={error} />
          <div className="bg-bg/90 border-line sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:mx-0 sm:rounded-xl sm:border">
            <Button type="submit" disabled={busy} data-testid="university-save">
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              {t('admin.common.save')}
            </Button>
            <span className="text-muted text-xs">{t('admin.universities.saveHint')}</span>
          </div>
        </form>

        {!isNew && row && (
          <>
            <RequirementsEditor universityId={row.id} section={row.section} />
            <ProgramsEditor universityId={row.id} section={row.section} fields={fieldOptions} />
            <ParentGuideEditor universityId={row.id} />
            <CostEditor universityId={row.id} />
          </>
        )}
      </div>
    </>
  );
}
