import { useState } from 'react';
import { Copy, FileDown, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/toast';
import { feeWaiverLetter, type FeeWaiverInput } from '@/lib/letters';
import { copyText, printHtml, textToHtml } from '@/lib/print';

/** A short form that drafts an editable English fee waiver request. */
export function FeeWaiver({ university }: { university: string }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const [form, setForm] = useState<FeeWaiverInput>({
    fullName: '',
    university,
    program: '',
    intake: '',
    email: '',
    reason: '',
  });
  const [letter, setLetter] = useState<string | null>(null);
  const field = (key: keyof FeeWaiverInput, label: string, type = 'text') => (
    <label className="text-sm font-semibold">
      {label}
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="input mt-1.5"
      />
    </label>
  );

  return (
    <details data-testid="fee-waiver" className="card mt-6 p-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold">
        <Mail className="text-primary size-5" aria-hidden />
        {t('tools.waiver.title')}
      </summary>
      <p className="text-muted mt-2 text-sm">{t('tools.waiver.explain')}</p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setLetter(feeWaiverLetter(form));
        }}
      >
        {field('fullName', t('tools.waiver.fullName'))}
        {field('email', t('tools.waiver.email'), 'email')}
        {field('program', t('tools.waiver.program'))}
        {field('intake', t('tools.waiver.intake'))}
        <label className="text-sm font-semibold sm:col-span-2">
          {t('tools.waiver.reason')}
          <textarea
            rows={2}
            maxLength={600}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="input mt-1.5 h-auto py-2"
          />
        </label>
        <Button type="submit" className="justify-self-start">
          {t('tools.waiver.make')}
        </Button>
      </form>
      {letter !== null && (
        <div className="mt-4">
          <textarea
            aria-label={t('tools.waiver.letter')}
            lang="en"
            rows={14}
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            className="input h-auto py-3 text-sm leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () =>
                notify(t((await copyText(letter)) ? 'tools.copied' : 'tools.copyFailed'))
              }
            >
              <Copy className="size-4" aria-hidden />
              {t('tools.copyText')}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (!printHtml('Fee waiver request', textToHtml(letter)))
                  notify(t('tools.popupBlocked'));
              }}
            >
              <FileDown className="size-4" aria-hidden />
              PDF
            </Button>
          </div>
        </div>
      )}
    </details>
  );
}
