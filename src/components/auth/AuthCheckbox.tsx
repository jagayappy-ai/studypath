import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check } from 'lucide-react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
}

/** Checkbox with a 44px tall hit area, for use with react-hook-form. */
export const AuthCheckbox = forwardRef<HTMLInputElement, Props>(function AuthCheckbox(
  { label, ...props },
  ref,
) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
      <span className="relative grid size-5 shrink-0 place-items-center">
        <input
          ref={ref}
          type="checkbox"
          className="peer border-line bg-surface checked:border-primary checked:bg-primary hover:border-muted focus-visible:outline-primary aria-[invalid=true]:border-danger absolute inset-0 cursor-pointer appearance-none rounded-md border-[1.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          {...props}
        />
        <Check
          className="text-on-primary pointer-events-none relative size-3.5 opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <span className="text-ink min-w-0 leading-snug">{label}</span>
    </label>
  );
});
