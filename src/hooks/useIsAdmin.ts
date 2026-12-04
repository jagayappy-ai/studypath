import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/auth';
import { supabase } from '@/lib/supabase';

/** True when the signed-in user is in the admins table (false for guests). */
export function useIsAdmin() {
  const { status, user } = useAuth();
  const signedIn = status === 'authenticated' && !!user;
  return useQuery({
    queryKey: ['isAdmin', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', user!.id);
      if (error) throw error;
      return (data ?? []).length > 0;
    },
    enabled: signedIn,
    staleTime: 5 * 60 * 1000,
    placeholderData: signedIn ? undefined : false,
  });
}
