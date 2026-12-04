import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export type AuthStatus = 'loading' | 'guest' | 'authenticated';
export type Profile = Database['public']['Tables']['profiles']['Row'];

export interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  profile: Profile | null;
  /** Name to show: profile name, else the part of the email before "@". */
  displayName: string;
  signIn: (input: SignInInput) => Promise<void>;
  /** confirmEmail: the account waits for the link sent to the address. */
  signUp: (input: SignUpInput) => Promise<{ confirmEmail: boolean }>;
  signOut: () => Promise<void>;
  updateName: (fullName: string) => Promise<void>;
  updatePassword: (current: string, password: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  savePreferences: (prefs: Pick<Partial<Profile>, 'preferred_language' | 'theme'>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
