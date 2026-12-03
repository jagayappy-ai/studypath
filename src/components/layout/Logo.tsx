import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

/** `tone="light"` is for use on top of photos. */
export function Logo({ tone = 'default' }: { tone?: 'default' | 'light' }) {
  const light = tone === 'light';
  return (
    <Link
      to="/"
      className="group inline-flex items-center gap-2.5 rounded-md"
      aria-label="StudyPath"
    >
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" className={light ? 'fill-[#1f2a6b]' : 'fill-primary'} />
        <path
          d="M9.5 23.5H16.5A4 4 0 0 0 16.5 15.5H15.5A4 4 0 0 1 15.5 7.5H19"
          fill="none"
          className={light ? 'stroke-white' : 'stroke-on-primary'}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="7.5" r="2.6" fill="var(--accent)" />
      </svg>
      <span
        className={cn(
          'font-display text-lg font-extrabold tracking-tight',
          light ? 'text-white' : 'text-ink',
        )}
      >
        Study<span className={light ? 'text-accent' : 'text-primary'}>Path</span>
      </span>
    </Link>
  );
}
