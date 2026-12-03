import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { ProgramMatch, University } from '@/types';
import { ErrorState } from '@/components/ui/StateMessage';
import { UniversityCard, UniversityCardSkeleton } from './UniversityCard';

interface UniversityGridProps {
  items?: University[];
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
  empty: ReactNode;
  skeletonCount?: number;
  /** Dim the grid while a new page/filter result is fetching. */
  isFetching?: boolean;
  /** Matching programmes per university id (search results). */
  matches?: Record<string, ProgramMatch[]>;
}

/** Handles loading, error and empty states around a responsive grid of cards. */
export function UniversityGrid({
  items,
  isLoading,
  isError,
  onRetry,
  empty,
  skeletonCount = 6,
  isFetching,
  matches,
}: UniversityGridProps) {
  const grid = 'grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3';
  if (isLoading)
    return (
      <div className={grid} role="status" aria-busy="true">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <UniversityCardSkeleton key={i} />
        ))}
      </div>
    );
  if (isError) return <ErrorState onRetry={onRetry} />;
  if (!items?.length) return <>{empty}</>;
  return (
    <ul
      className={grid}
      aria-busy={isFetching || undefined}
      style={{ opacity: isFetching ? 0.6 : 1, transition: 'opacity .2s' }}
    >
      {items.map((u, i) => (
        <motion.li
          key={u.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.03 }}
          className="flex h-full min-w-0"
        >
          <div className="h-full w-full">
            <UniversityCard university={u} matches={matches?.[u.id]} />
          </div>
        </motion.li>
      ))}
    </ul>
  );
}
