import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { CODE_LENGTH } from '@/lib/authEmails';

const digitsOnly = (text: string) => text.replace(/\D/g, '').slice(0, CODE_LENGTH);

/**
 * Six boxes for the code from an email. Typing moves to the next box,
 * Backspace goes back, and a pasted or autofilled code fills all boxes.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  labelId,
  disabled,
  invalid,
  autoFocus = true,
}: {
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  labelId: string;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  // The newest code, also before React re-renders (focus moves in between).
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const focusBox = (i: number) => boxes.current[Math.min(i, CODE_LENGTH - 1)]?.focus();

  useEffect(() => {
    if (autoFocus && !disabled) focusBox(value.length);
    // Only when the boxes appear, are enabled again or are cleared.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus, disabled, value === '']);

  const update = (next: string) => {
    const code = digitsOnly(next);
    latest.current = code;
    onChange(code);
    focusBox(code.length);
    if (code.length === CODE_LENGTH) onComplete?.(code);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !latest.current[i] && i > 0) {
      e.preventDefault();
      update(latest.current.slice(0, i - 1));
    } else if (e.key === 'ArrowLeft' && i > 0) {
      e.preventDefault();
      focusBox(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusBox(Math.min(i + 1, value.length));
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = digitsOnly(e.clipboardData.getData('text'));
    if (!pasted) return;
    e.preventDefault();
    update(pasted);
  };

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="grid grid-cols-6 gap-2 sm:gap-3"
      data-testid="code-input"
    >
      {Array.from({ length: CODE_LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          // The first box takes the code that iOS and Android offer from the email.
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={CODE_LENGTH}
          aria-label={t('auth.code.digit', { n: i + 1 })}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={value[i] ?? ''}
          // Boxes fill in order: a click on a later empty box goes to the first empty one.
          onFocus={(e) => {
            if (i > latest.current.length) focusBox(latest.current.length);
            else e.currentTarget.select();
          }}
          onChange={(e) => {
            const typed = digitsOnly(e.target.value);
            if (!typed) update(latest.current.slice(0, i));
            else if (typed.length > 1 && i === 0) update(typed);
            else update(latest.current.slice(0, i) + typed.slice(-1) + latest.current.slice(i + 1));
          }}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          className={cn(
            'border-line bg-surface text-ink h-14 w-full min-w-0 rounded-xl border-2 text-center text-2xl font-bold tabular-nums transition-colors outline-none sm:h-16 sm:text-3xl',
            'focus:border-primary focus:ring-primary/20 focus:ring-4 disabled:opacity-60',
            invalid && 'border-danger',
          )}
        />
      ))}
    </div>
  );
}
