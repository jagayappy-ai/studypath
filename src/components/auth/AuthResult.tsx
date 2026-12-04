import type { ReactNode } from 'react';
import { CheckCircle2, Link2Off, Loader2 } from 'lucide-react';

/** Result screen: big icon, title, text and one action. */
export function AuthResult({
  tone,
  title,
  text,
  children,
}: {
  tone: 'success' | 'error';
  title: string;
  text: string;
  children?: ReactNode;
}) {
  const Icon = tone === 'success' ? CheckCircle2 : Link2Off;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} data-testid={`auth-result-${tone}`}>
      <span
        className={
          tone === 'success'
            ? 'bg-success-soft text-success grid size-14 place-items-center rounded-2xl'
            : 'bg-danger/10 text-danger grid size-14 place-items-center rounded-2xl'
        }
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <h1 className="mt-5 text-[1.65rem] leading-tight font-extrabold sm:text-3xl">{title}</h1>
      <p className="text-muted mt-2 text-[15px] leading-relaxed">{text}</p>
      {children && <div className="mt-6 space-y-4">{children}</div>}
    </div>
  );
}

export function Checking({ label }: { label: string }) {
  return (
    <div className="text-muted flex items-center gap-3 py-10" role="status">
      <Loader2 className="text-primary size-5 animate-spin" aria-hidden />
      {label}
    </div>
  );
}
