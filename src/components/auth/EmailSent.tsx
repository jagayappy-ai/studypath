import type { ReactNode } from 'react';
import { MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * "Check your email": the address in large type so a typo is easy to see,
 * and a reminder to look in the spam folder.
 */
export function EmailSent({
  title,
  text,
  email,
  children,
}: {
  title: string;
  text: string;
  email: string;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div data-testid="email-sent">
      <span className="bg-primary-soft text-primary grid size-14 place-items-center rounded-2xl">
        <MailCheck className="size-6" aria-hidden />
      </span>
      <h1 className="mt-5 text-[1.65rem] leading-tight font-extrabold sm:text-3xl">{title}</h1>
      <p className="text-muted mt-2 text-[15px] leading-relaxed">{text}</p>
      <p
        className="border-line bg-surface-2/60 text-ink mt-4 rounded-xl border px-4 py-3 text-lg font-bold break-all sm:text-xl"
        data-testid="sent-to"
      >
        {email}
      </p>
      <p className="text-muted mt-3 text-sm">{t('auth.email.spam')}</p>
      {children && <div className="mt-6 space-y-4">{children}</div>}
    </div>
  );
}
