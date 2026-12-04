import { z } from 'zod';

/**
 * Form rules. Messages are short codes; the forms translate them with
 * `auth.validation.<code>` so they follow the current language.
 */
export type ValidationCode =
  | 'nameRequired'
  | 'nameShort'
  | 'emailRequired'
  | 'emailInvalid'
  | 'passwordRequired'
  | 'passwordShort'
  | 'passwordLetterNumber'
  | 'passwordMismatch'
  | 'termsRequired';

const email = z.string().trim().min(1, 'emailRequired').pipe(z.email('emailInvalid'));

/** At least 8 characters with at least one letter and one digit. */
export const newPassword = z
  .string()
  .min(1, 'passwordRequired')
  .min(8, 'passwordShort')
  .refine((v) => /\p{L}/u.test(v) && /\d/.test(v), 'passwordLetterNumber');

const name = z.string().trim().min(1, 'nameRequired').min(2, 'nameShort').max(80);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'passwordRequired'),
  remember: z.boolean(),
});

export const registerSchema = z
  .object({
    name,
    email,
    password: newPassword,
    confirm: z.string().min(1, 'passwordRequired'),
    terms: z.boolean().refine((v) => v, 'termsRequired'),
  })
  .refine((v) => v.password === v.confirm, { message: 'passwordMismatch', path: ['confirm'] });

export const profileSchema = z.object({ name });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, 'passwordRequired'),
    password: newPassword,
    confirm: z.string().min(1, 'passwordRequired'),
  })
  .refine((v) => v.password === v.confirm, { message: 'passwordMismatch', path: ['confirm'] });

/** Password reset: only the address the account was made with. */
export const forgotSchema = z.object({ email });

/** New password from a reset link. */
export const resetSchema = z
  .object({
    password: newPassword,
    confirm: z.string().min(1, 'passwordRequired'),
  })
  .refine((v) => v.password === v.confirm, { message: 'passwordMismatch', path: ['confirm'] });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;

/** 0 (empty) to 4 (strong). */
export function passwordStrength(value: string): 0 | 1 | 2 | 3 | 4 {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value) && /[^\p{L}\d]/u.test(value)) score++;
  if (value.length < 8 || !/\p{L}/u.test(value) || !/\d/.test(value)) score = Math.min(score, 1);
  return Math.max(1, score) as 1 | 2 | 3 | 4;
}
