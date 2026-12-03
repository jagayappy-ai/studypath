import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link
      to="/"
      className="group inline-flex items-center gap-2.5 rounded-md"
      aria-label="StudyPath"
    >
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M9.5 23.5H16.5A4 4 0 0 0 16.5 15.5H15.5A4 4 0 0 1 15.5 7.5H19"
          fill="none"
          className="stroke-on-primary"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="7.5" r="2.6" fill="var(--accent)" />
      </svg>
      <span className="font-display text-ink text-lg font-extrabold tracking-tight">
        Study<span className="text-primary">Path</span>
      </span>
    </Link>
  );
}
