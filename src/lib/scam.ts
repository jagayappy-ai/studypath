/** Questions about an agency or offer; each "yes" is a red flag. */
export const SCAM_FLAGS = [
  'upfront',
  'guarantee',
  'noWebsite',
  'notRegistered',
  'visaSpeed',
  'pressure',
  'keepsPassport',
] as const;
export type ScamFlag = (typeof SCAM_FLAGS)[number];

/** These alone make an offer high risk. */
const SEVERE: ScamFlag[] = ['guarantee', 'visaSpeed', 'keepsPassport'];

export type Risk = 'low' | 'medium' | 'high';

export function scamRisk(flags: ScamFlag[], reported: boolean): Risk {
  if (reported || flags.some((f) => SEVERE.includes(f)) || flags.length >= 3) return 'high';
  return flags.length ? 'medium' : 'low';
}
