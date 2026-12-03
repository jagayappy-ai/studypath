import { ApiError } from '@/services/apiClient';

export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'invalidToken'
  | 'wrongPassword'
  | 'rateLimited'
  | 'network'
  | 'generic';

/** Picks the friendly message for a failed request (`auth.errors.<key>`). */
export function authErrorKey(error: unknown): AuthErrorKey {
  if (!(error instanceof ApiError)) return 'generic';
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return 'invalidCredentials';
    case 'EMAIL_TAKEN':
      return 'emailTaken';
    case 'INVALID_TOKEN':
      return 'invalidToken';
    case 'WRONG_PASSWORD':
      return 'wrongPassword';
    case 'RATE_LIMITED':
      return 'rateLimited';
    case 'NETWORK':
      return 'network';
    default:
      return 'generic';
  }
}
