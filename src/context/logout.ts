import { createContext, useContext } from 'react';

export interface LogoutContextValue {
  /** Opens the "sign out?" confirmation. */
  requestLogout: () => void;
}

export const LogoutContext = createContext<LogoutContextValue | null>(null);

export function useLogout(): LogoutContextValue {
  const ctx = useContext(LogoutContext);
  if (!ctx) throw new Error('useLogout must be used inside LogoutProvider');
  return ctx;
}
