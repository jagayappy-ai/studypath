import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { useDebounce } from '@/hooks/useDebounce';

interface CommitInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange'
> {
  value: string;
  onCommit: (value: string) => void;
  delay?: number;
}

/**
 * Text/number input that keeps its own state while typing and reports the
 * value after a short pause, so the URL isn't rewritten on every keystroke.
 * Remount it (via `key`) to reset its value from outside.
 */
export function CommitInput({
  value,
  onCommit,
  delay = 400,
  className,
  ...props
}: CommitInputProps) {
  const [draft, setDraft] = useState(value);
  const debounced = useDebounce(draft, delay);

  useEffect(() => {
    if (debounced !== value) onCommit(debounced);
    // Only react to the user's typing, not to upstream changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <input
      {...props}
      className={className ?? 'input'}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
    />
  );
}
