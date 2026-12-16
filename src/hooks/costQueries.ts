import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { LocalizedText } from '@/types';

export interface CostItem {
  id: string;
  kind: string;
  stage: 'before' | 'after';
  amount: number;
  currency: string;
  per: 'once' | 'year' | 'month';
  grant_covers: boolean;
  note: LocalizedText | null;
  source_url: string;
}

export function useCostItems(universityId: string) {
  return useQuery({
    queryKey: ['cost-items', universityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cost_items')
        .select('id, kind, stage, amount, currency, per, grant_covers, note, source_url')
        .eq('university_id', universityId)
        .order('stage', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as CostItem[];
    },
  });
}
