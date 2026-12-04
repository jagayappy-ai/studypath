import type { University } from '@/types';
import { Roadmap } from '@/components/roadmap/Roadmap';

/** How to prepare for this university: the grade-by-grade roadmap. */
export function PrepareTab({ university: u }: { university: University }) {
  return (
    <Roadmap fields={u.fields} defaultTrack={u.section === 'local' ? 'uzbekistan' : 'abroad'} />
  );
}
