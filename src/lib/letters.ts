export interface PublishedStory {
  id: string;
  country_code: string;
  university_id: string | null;
  university_name: string;
  year: number;
  gpa: number | null;
  ielts: number | null;
  sat: number | null;
  activities: string | null;
  result: 'admitted' | 'rejected' | 'waitlisted';
  scholarship: string | null;
  advice: string | null;
}

export const GUIDE_SECTIONS = [
  'about',
  'study',
  'facilities',
  'housing',
  'safety',
  'health',
  'money',
  'attractions',
  'community',
  'family',
  'visa',
] as const;
export type GuideSection = (typeof GUIDE_SECTIONS)[number];

export interface GuideRow {
  section: GuideSection;
  body: { uz: string; ru: string; en: string };
  photos: string[];
  source_url: string;
  updated_at: string;
}

export interface FeeWaiverInput {
  fullName: string;
  university: string;
  program: string;
  intake: string;
  email: string;
  reason: string;
}

/** An editable English fee waiver request. */
export function feeWaiverLetter(f: FeeWaiverInput): string {
  const name = f.fullName.trim() || '[Your full name]';
  return [
    `Dear Admissions Office of ${f.university},`,
    `My name is ${name}, and I am a student from Uzbekistan planning to apply to the ${f.program.trim() || '[programme]'} programme for the ${f.intake.trim() || '[intake]'} intake.`,
    `I am writing to respectfully request a waiver of the application fee. ${f.reason.trim() || '[Explain briefly why paying the fee is difficult for your family.]'} International card payments from Uzbekistan can also be difficult, and the fee is a significant amount for my family.`,
    `I am ready to provide any documents you may need to support this request. I would be very grateful for your consideration, as it would allow me to complete my application.`,
    `Thank you for your time.`,
    `Sincerely,\n${name}\n${f.email.trim() || '[Email]'}`,
  ].join('\n\n');
}
