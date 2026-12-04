/** Friendly message keys for failed account requests (`auth.errors.<key>`). */
export type AuthErrorKey =
  | 'invalidCredentials'
  | 'wrongPassword'
  | 'emailTaken'
  | 'rateLimited'
  | 'weakPassword'
  | 'samePassword'
  | 'emailInvalid'
  | 'emailNotConfirmed'
  | 'disposableEmail'
  | 'linkExpired'
  | 'emailNoDomain'
  | 'emailUnconfirmed'
  | 'codeWrong'
  | 'codeExpired'
  | 'tooManyAttempts'
  | 'noSession'
  | 'network'
  | 'notConfigured'
  | 'generic';

/** Thrown by the app itself, e.g. when sign-up returns no session. */
export class AuthFailure extends Error {
  readonly key: AuthErrorKey;
  constructor(key: AuthErrorKey) {
    super(key);
    this.key = key;
    this.name = 'AuthFailure';
  }
}

export function authErrorKey(error: unknown): AuthErrorKey {
  if (error instanceof AuthFailure) return error.key;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'network';
  const e = error as { code?: string; name?: string; status?: number; message?: string } | null;
  // Refusals from the sign-up hook in the database.
  if (e?.message?.includes('disposable_email_domain')) return 'disposableEmail';
  if (e?.message?.includes('invalid_email_format')) return 'emailInvalid';
  switch (e?.code) {
    case 'email_not_confirmed':
      return 'emailNotConfirmed';
    case 'otp_expired':
    case 'flow_state_not_found':
    case 'flow_state_expired':
    case 'bad_code_verifier':
      return 'linkExpired';
    case 'invalid_credentials':
      return 'invalidCredentials';
    case 'user_already_exists':
    case 'email_exists':
      return 'emailTaken';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rateLimited';
    case 'weak_password':
      return 'weakPassword';
    case 'same_password':
      return 'samePassword';
    case 'email_address_invalid':
      return 'emailInvalid';
  }
  if (e?.status === 429) return 'rateLimited';
  if (
    e?.name === 'AuthRetryableFetchError' ||
    e?.status === 0 ||
    (e instanceof TypeError && /fetch|network/i.test(e.message ?? ''))
  )
    return 'network';
  return 'generic';
}
