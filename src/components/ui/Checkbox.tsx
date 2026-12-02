import type { InputHTMLAttributes, ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  hint?: ReactNode;
}

export function Checkbox({ label, hint, className, ...props }: CheckboxProps) {
  return (
    <label className={cn('group flex cursor-pointer items-start gap-2.5 py-1 text-sm', className)}>
      <span className="relative mt-0.5 grid size-[18px] shrink-0 place-items-center">
        <input
          type="checkbox"
          className="peer border-line bg-surface checked:border-primary checked:bg-primary hover:border-muted focus-visible:outline-primary absolute inset-0 cursor-pointer appearance-none rounded-[5px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          {...props}
        />
        <Check
          className="text-on-primary pointer-events-none relative size-3 opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <span className="text-ink min-w-0 flex-1">{label}</span>
      {hint !== undefined && <span className="text-muted text-xs tabular-nums">{hint}</span>}
    </label>
  );
}
