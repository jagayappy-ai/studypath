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
          d="M8 21.5c3-1.6 5.6-1.6 8 0s5-1.6 8 0"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path d="M16 8l8 4-8 4-8-4z" className="fill-on-primary" />
      </svg>
      <span className="font-display text-ink text-lg font-extrabold tracking-tight">
        Study<span className="text-primary">Path</span>
      </span>
    </Link>
  );
}
