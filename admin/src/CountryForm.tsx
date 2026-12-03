import { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ADMIN_SOURCE, saveCountry, uploadImage, type CountryRow } from './api';
import { CheckField, ErrorBox, ImageInput, TextField } from './ui';

/**
 * Add or edit one country. Used on the countries page and inside the university
 * form, so it is not a form element itself.
 */
export function CountryForm({
  initial,
  isNew,
  onSaved,
  onCancel,
}: {
  initial: CountryRow;
  isNew: boolean;
  onSaved: (code: string) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const [row, setRow] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const set = <K extends keyof CountryRow>(key: K, value: CountryRow[K]) =>
    setRow((r) => ({ ...r, [key]: value }));

  const submit = async () => {
    const code = row.code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return setError(new Error(t('admin.countries.codeHint')));
    if (!row.name_en.trim())
      return setError(new Error(t('admin.common.required', { field: 'English' })));
    setBusy(true);
    setError(null);
    try {
      await saveCountry({
        code,
        name_en: row.name_en.trim(),
        name_uz: row.name_uz?.trim() || null,
        name_ru: row.name_ru?.trim() || null,
        flag_url: row.flag_url,
        verified: row.verified,
        source_name: row.source_name || ADMIN_SOURCE,
        source_url: row.source_url?.trim() || null,
        fetched_at: new Date().toISOString(),
      });
      onSaved(code);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="space-y-4"
      data-testid="country-form"
      onKeyDown={(e) => {
        // Enter saves the country, never the form around it.
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
          e.preventDefault();
          void submit();
        }
      }}
    >
      <ErrorBox error={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('admin.countries.code')}
          hint={t('admin.countries.codeHint')}
          value={row.code}
          maxLength={2}
          disabled={!isNew}
          required
          autoCapitalize="characters"
          onChange={(e) => set('code', e.target.value.toUpperCase())}
        />
        <TextField
          label={`${t('admin.common.name')} (English)`}
          value={row.name_en}
          required
          onChange={(e) => set('name_en', e.target.value)}
        />
        <TextField
          label={`${t('admin.common.name')} (O'zbekcha)`}
          value={row.name_uz ?? ''}
          onChange={(e) => set('name_uz', e.target.value)}
        />
        <TextField
          label={`${t('admin.common.name')} (Русский)`}
          value={row.name_ru ?? ''}
          onChange={(e) => set('name_ru', e.target.value)}
        />
      </div>
      <ImageInput
        label={t('admin.countries.flag')}
        value={row.flag_url}
        onUpload={async (file) =>
          set('flag_url', await uploadImage('flags', row.code || row.name_en, file))
        }
        onClear={() => set('flag_url', null)}
      />
      <TextField
        label={t('admin.common.sourceUrl')}
        type="url"
        value={row.source_url ?? ''}
        onChange={(e) => set('source_url', e.target.value)}
      />
      <CheckField
        label={t('admin.common.verified')}
        checked={row.verified}
        onChange={(v) => set('verified', v)}
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={submit} disabled={busy}>
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('admin.common.save')}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {t('admin.common.cancel')}
          </Button>
        )}
      </div>
    </div>
  );
}
