import { cn } from '@/lib/cn';

export type Variant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'outline' | 'danger';
export type Size = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary shadow-[var(--shadow-soft)] hover:bg-primary-hover',
  accent: 'bg-accent text-[#2b1a00] shadow-[var(--shadow-soft)] hover:brightness-95',
  secondary: 'bg-primary-soft text-primary hover:bg-primary-soft/70',
  outline: 'border border-line bg-surface text-ink hover:border-muted/60',
  ghost: 'text-ink hover:bg-surface-2',
  danger: 'bg-danger text-on-primary shadow-[var(--shadow-soft)] hover:brightness-95',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-[15px]',
  lg: 'h-12 px-5 text-base',
};

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', className?: string) =>
  cn(base, variants[variant], sizes[size], className);
