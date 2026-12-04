import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useTranslation } from 'react-i18next';
import { AuthFailure } from '@/lib/authErrors';
import {
  checkEmail,
  emailLinkUrl,
  emailStatus,
  mailDomainExists,
  startCooldown,
} from '@/lib/authEmails';
import { setRemember, supabase, supabaseConfigured } from '@/lib/supabase';
import type { Locale } from '@/types';
import {
  AuthContext,
  type AuthStatus,
  type Profile,
  type SignInInput,
  type SignUpInput,
} from './auth';
import { useTheme } from './theme';

const LOCALES = ['uz', 'ru', 'en'];

function ensureConfigured() {
  if (!supabaseConfigured) throw new AuthFailure('notConfigured');
}

/**
 * Signed-in user, their profile row and every account action. The session
 * itself is kept by the Supabase client (src/lib/supabase.ts).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [status, setStatus] = useState<AuthStatus>(supabaseConfigured ? 'loading' : 'guest');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const userId = user?.id;
  // Latest theme, read when the profile arrives (see below).
  const themeRef = useRef(theme);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    if (!supabaseConfigured) return;
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setUser(data.session?.user ?? null);
      setStatus(data.session ? 'authenticated' : 'guest');
    });
    // Keeps every tab in step: sign-in, sign-out, token refresh, user updates.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setStatus(session ? 'authenticated' : 'guest');
      if (!session) setProfile(null);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // Load the profile row whenever the signed-in user changes. Its language and
  // theme win on sign-in; choices it does not have yet come from this device.
  // A choice made while the profile was loading is kept and saved instead.
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const langAtStart = i18n.language;
    const themeAtStart = themeRef.current;
    void supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data) return;
        if (
          i18n.language === langAtStart &&
          data.preferred_language &&
          LOCALES.includes(data.preferred_language)
        )
          void i18n.changeLanguage(data.preferred_language);
        if (themeRef.current === themeAtStart && (data.theme === 'light' || data.theme === 'dark'))
          setTheme(data.theme);
        setProfile(data);
      });
    return () => {
      alive = false;
    };
    // Only when the user changes; language and theme are read once here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const savePreferences = useCallback(
    async (prefs: Pick<Partial<Profile>, 'preferred_language' | 'theme'>) => {
      if (!userId) return;
      const { data, error } = await supabase
        .from('profiles')
        .update(prefs)
        .eq('id', userId)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (data) setProfile(data);
    },
    [userId],
  );

  // Save language and theme changes made while signed in.
  useEffect(() => {
    if (!profile) return;
    const lang = LOCALES.includes(i18n.language) ? (i18n.language as Locale) : null;
    const patch: Pick<Partial<Profile>, 'preferred_language' | 'theme'> = {};
    if (lang && lang !== profile.preferred_language) patch.preferred_language = lang;
    if (theme !== profile.theme) patch.theme = theme;
    if (!Object.keys(patch).length) return;
    void supabase
      .from('profiles')
      .update(patch)
      .eq('id', profile.id)
      .select()
      .maybeSingle()
      .then(({ data }) => {
        if (data) setProfile(data);
      });
  }, [profile, i18n.language, theme]);

  const signIn = useCallback(async ({ email, password, remember }: SignInInput) => {
    ensureConfigured();
    setRemember(remember);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async ({ fullName, email, password }: SignUpInput) => {
      ensureConfigured();
      const problem = await checkEmail(email);
      if (problem)
        throw new AuthFailure(problem === 'disposable' ? 'disposableEmail' : 'emailInvalid');
      if (!(await mailDomainExists(email))) throw new AuthFailure('emailNoDomain');
      // An existing account gets no email at all; the page explains what to do.
      const existing = await emailStatus(email);
      if (existing === 'confirmed') throw new AuthFailure('emailTaken');
      if (existing === 'unconfirmed') throw new AuthFailure('emailUnconfirmed');
      setRemember(true);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), preferred_language: i18n.language },
          emailRedirectTo: emailLinkUrl('/auth/callback'),
        },
      });
      if (error) throw error;
      // An address that already has an account comes back without identities.
      if (data.user && data.user.identities?.length === 0) throw new AuthFailure('emailTaken');
      if (data.session) return { confirmEmail: false };
      if (!data.user) throw new AuthFailure('noSession');
      startCooldown(`signup:${email.trim().toLowerCase()}`);
      return { confirmEmail: true };
    },
    [i18n.language],
  );

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const updateName = useCallback(
    async (fullName: string) => {
      if (!userId) throw new AuthFailure('generic');
      const name = fullName.trim();
      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: name })
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      setProfile(data);
      await supabase.auth.updateUser({ data: { full_name: name } });
    },
    [userId],
  );

  const updatePassword = useCallback(
    async (current: string, password: string) => {
      const email = user?.email;
      if (!email) throw new AuthFailure('generic');
      // Supabase does not ask for the old password, so check it here first.
      const check = await supabase.auth.signInWithPassword({ email, password: current });
      if (check.error) {
        if (check.error.code === 'invalid_credentials') throw new AuthFailure('wrongPassword');
        throw check.error;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    [user?.email],
  );

  const deleteAccount = useCallback(async () => {
    const { error } = await supabase.rpc('delete_account');
    if (error) throw error;
    // The account is gone, so only the local session needs clearing.
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const value = useMemo(() => {
    const metaName = (user?.user_metadata as { full_name?: string } | undefined)?.full_name;
    const displayName =
      profile?.full_name || metaName || (user?.email ? user.email.split('@')[0] : '');
    return {
      status,
      user,
      profile,
      displayName,
      signIn,
      signUp,
      signOut,
      updateName,
      updatePassword,
      deleteAccount,
      savePreferences,
    };
  }, [
    status,
    user,
    profile,
    signIn,
    signUp,
    signOut,
    updateName,
    updatePassword,
    deleteAccount,
    savePreferences,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
