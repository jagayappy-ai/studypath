import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertTriangle, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';

export function PageTitle({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {text && <p className="text-muted mt-1.5 text-sm">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({
  title,
  text,
  children,
  className,
  action,
}: {
  title?: string;
  text?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section className={cn('card p-5 sm:p-6', className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-lg font-extrabold">{title}</h2>}
            {text && <p className="text-muted mt-1 text-sm">{text}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const labelClass = 'text-ink mb-1.5 block text-sm font-semibold';

export function TextField({
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input id={id} className="input" {...props} />
      {hint && <p className="text-muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

export function TextArea({
  label,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        className="border-line bg-surface text-ink focus:border-primary w-full rounded-lg border px-3 py-2.5 text-[15px] outline-none"
        {...props}
      />
    </div>
  );
}

export function SelectField({
  label,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <Select id={id} {...props}>
        {children}
      </Select>
    </div>
  );
}

export function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-primary size-4"
      />
      {label}
    </label>
  );
}

/** A group of toggle chips (fields, subjects, documents). */
export function ChipPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])
              }
              className={cn(
                'min-h-9 rounded-full border px-3 text-sm font-medium transition-colors',
                on
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-surface text-muted hover:text-ink',
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Delete button that asks once more before deleting. */
export function DeleteButton({
  onConfirm,
  label,
  compact,
}: {
  onConfirm: () => Promise<unknown> | void;
  label?: string;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (asking)
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="text-danger text-xs font-semibold">{t('admin.common.sure')}</span>
        <Button
          variant="danger"
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
              setAsking(false);
            }
          }}
        >
          {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
          {t('admin.common.yesDelete')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setAsking(false)}>
          {t('admin.common.no')}
        </Button>
      </span>
    );
  return (
    <button
      type="button"
      onClick={() => setAsking(true)}
      aria-label={label ?? t('admin.common.delete')}
      className={cn(
        'text-muted hover:text-danger inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-medium',
        compact ? 'min-w-11 justify-center' : 'px-2',
      )}
    >
      <Trash2 className="size-4" aria-hidden />
      {!compact && t('admin.common.delete')}
    </button>
  );
}

/** Picks an image, uploads it and shows a preview. */
export function ImageInput({
  label,
  value,
  onUpload,
  onClear,
  hint,
  maxMb = 5,
}: {
  label: string;
  value?: string | null;
  onUpload: (file: File) => Promise<void>;
  onClear: () => void;
  hint?: string;
  maxMb?: number;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="flex items-center gap-3">
        <span className="border-line bg-bg grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border">
          {value ? (
            <img src={value} alt="" className="size-full object-contain" />
          ) : (
            <ImagePlus className="text-muted size-5" aria-hidden />
          )}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={id}
            className="border-line bg-surface text-ink hover:border-muted/60 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="size-4" aria-hidden />
            )}
            {t('admin.common.upload')}
          </label>
          <input
            id={id}
            type="file"
            accept="image/webp,image/png,image/jpeg,image/svg+xml"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              if (file.size > maxMb * 1024 * 1024) return setError(t('admin.common.tooBig'));
              setError('');
              setBusy(true);
              try {
                await onUpload(file);
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
          {value && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              {t('admin.common.remove')}
            </Button>
          )}
        </div>
      </div>
      {hint && <p className="text-muted mt-1.5 text-xs">{hint}</p>}
      {error && <p className="text-danger mt-1.5 text-xs">{error}</p>}
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      className="border-danger/30 bg-danger/8 text-danger flex items-start gap-2 rounded-xl border p-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {(error as Error).message ?? String(error)}
    </p>
  );
}

/** Wide tables scroll inside their card, never the whole page. */
export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="relative -mx-5 overflow-x-auto sm:-mx-6">{children}</div>;
}

export const th =
  'text-muted px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap first:pl-5 sm:first:pl-6 last:pr-5 sm:last:pr-6';
export const td =
  'border-line border-t px-3 py-2.5 align-middle first:pl-5 sm:first:pl-6 last:pr-5 sm:last:pr-6';
