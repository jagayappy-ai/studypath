import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as auth from '@/services/authService';
import { AuthContext, type AuthStatus } from './auth';

/** Holds the signed-in user. The token itself stays inside authService. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<auth.User | null>(null);

  const signedIn = useCallback((next: auth.User) => {
    setUser(next);
    setStatus('authenticated');
    return next;
  }, []);

  const signedOut = useCallback(() => {
    setUser(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    let alive = true;
    auth.onSessionExpired(signedOut);
    void auth.restoreSession().then((restored) => {
      if (!alive) return;
      if (restored) signedIn(restored);
      else signedOut();
    });
    return () => {
      alive = false;
    };
  }, [signedIn, signedOut]);

  const value = useMemo(
    () => ({
      status,
      user,
      login: (input: auth.LoginInput) => auth.login(input).then(signedIn),
      register: (input: auth.RegisterInput) => auth.register(input).then(signedIn),
      logout: () => auth.logout().finally(signedOut),
      updateProfile: (name: string) => auth.updateProfile(name).then(signedIn),
    }),
    [status, user, signedIn, signedOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
