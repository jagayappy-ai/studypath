import { supabase } from '@/lib/supabase';
import type { LocalizedText } from '@/types';

export type Track = 'abroad' | 'uzbekistan';
export const STAGES = ['grade8', 'grade9', 'grade10', 'grade11'] as const;

export interface RoadmapStep {
  id: string;
  track: Track;
  stage: (typeof STAGES)[number] | 'late';
  position: number;
  title: LocalizedText;
  body: LocalizedText;
  source_url: string | null;
}

export const roadmapKey = ['roadmap'] as const;

export async function fetchRoadmap(): Promise<RoadmapStep[]> {
  const { data, error } = await supabase
    .from('roadmap_steps')
    .select('id, track, stage, position, title, body, source_url')
    .order('position');
  if (error) throw error;
  return (data ?? []) as unknown as RoadmapStep[];
}
