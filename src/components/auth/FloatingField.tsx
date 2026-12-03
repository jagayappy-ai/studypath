import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import type { ValidationCode } from '@/lib/authSchemas';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  label: string;
  /** A validation code from authSchemas. */
  error?: string;
}

/** Message shown under a field, in the current language. */
export function FieldError({ id, code }: { id: string; code?: string }) {
  const { t } = useTranslation();
  if (!code) return null;
  return (
    <p id={id} className="text-danger mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug">
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
      {t(`auth.validation.${code as ValidationCode}`)}
    </p>
  );
}

const inputClass =
  'peer border-line bg-surface text-ink hover:border-muted/50 focus:border-primary block h-14 w-full rounded-xl border px-4 pt-5 pb-1.5 text-base transition-[border-color,box-shadow] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_18%,transparent)] focus:outline-none aria-[invalid=true]:border-danger aria-[invalid=true]:focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--danger)_18%,transparent)]';

const labelClass =
  'text-muted pointer-events-none absolute top-1/2 left-4 origin-left -translate-y-1/2 text-base transition-all duration-150 peer-focus:top-[1.1rem] peer-focus:text-xs peer-focus:font-medium peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-[1.1rem] peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-medium peer-aria-[invalid=true]:text-danger';

/** Text input whose label sits inside the field and moves up while typing. */
export const FloatingField = forwardRef<HTMLInputElement, FieldProps>(function FloatingField(
  { label, error, id, className, ...props },
  ref,
) {
  const auto = useId();
  const inputId = id ?? auto;
  const errorId = `${inputId}-error`;
  return (
    <div className={className}>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={inputClass}
          {...props}
        />
        <label htmlFor={inputId} className={labelClass}>
          {label}
        </label>
      </div>
      <FieldError id={errorId} code={error} />
    </div>
  );
});

/** Password input with a show / hide button. */
export const PasswordField = forwardRef<HTMLInputElement, FieldProps>(function PasswordField(
  { label, error, id, className, ...props },
  ref,
) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const auto = useId();
  const inputId = id ?? auto;
  const errorId = `${inputId}-error`;
  return (
    <div className={className}>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={visible ? 'text' : 'password'}
          placeholder=" "
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(inputClass, 'pr-14')}
          {...props}
        />
        <label htmlFor={inputId} className={labelClass}>
          {label}
        </label>
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
          aria-pressed={visible}
          aria-controls={inputId}
          className="text-muted hover:text-ink absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-lg transition-colors"
        >
          {visible ? (
            <EyeOff className="size-[18px]" aria-hidden />
          ) : (
            <Eye className="size-[18px]" aria-hidden />
          )}
        </button>
      </div>
      <FieldError id={errorId} code={error} />
    </div>
  );
});
