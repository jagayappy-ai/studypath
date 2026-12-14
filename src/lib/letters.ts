import type { Scholarship, University } from '@/types';

export interface ParentInfo {
  covered: string | null;
  housing: string | null;
  safety: string | null;
  source_url: string | null;
}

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

const COVERAGE_UZ: Record<Scholarship['coverage'], string> = {
  full: 'toʻliq grant: oʻqish toʻlovi va yashash xarajatlari',
  partial: 'qisman grant: xarajatlarning bir qismi',
  tuition: 'faqat oʻqish toʻlovi qoplanadi',
  grant: 'grant (miqdori dasturga bogʻliq)',
};

const RESULT_UZ = {
  admitted: 'qabul qilindi',
  rejected: 'rad etildi',
  waitlisted: 'kutish roʻyxatida',
};

const som = (n: number) => `${Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ')} soʻm`;

export interface ParentLetterInput {
  university: University;
  displayName: string;
  place: string;
  usdUzs?: number;
  rateDate?: string;
  info?: ParentInfo | null;
  stories: PublishedStory[];
}

/** A one-page letter to parents, in simple Uzbek. Uses only stored data. */
export function parentLetter({
  university: u,
  displayName,
  place,
  usdUzs,
  rateDate,
  info,
  stories,
}: ParentLetterInput): string {
  const parts: string[] = [];
  parts.push('Hurmatli ota-onam,');
  parts.push(
    `Men ${displayName} (${place}) universitetida oʻqishni xohlayman. Quyida siz uchun eng muhim maʼlumotlarni qisqa va aniq yozdim.`,
  );

  const covered: string[] = u.scholarships.map(
    (s) => `- ${s.name.uz || s.name.en}: ${COVERAGE_UZ[s.coverage]}`,
  );
  if (info?.covered) covered.push(`- ${info.covered}`);
  parts.push(
    `1. Nima qoplanadi\n${covered.length ? covered.join('\n') : '- Bu universitet uchun grant maʼlumoti hali kiritilmagan. Rasmiy saytdan birga tekshiramiz.'}`,
  );

  const cost: string[] = [];
  if (u.tuitionUsd) {
    const { min, max } = u.tuitionUsd;
    const usd = min === max ? `${min} AQSh dollari` : `${min}–${max} AQSh dollari`;
    cost.push(`- Oʻqish toʻlovi yiliga: ${usd}`);
    if (usdUzs)
      cost.push(
        `- Soʻmda: ${min === max ? som(min * usdUzs) : `${som(min * usdUzs)} – ${som(max * usdUzs)}`} (Markaziy bank kursi: 1 dollar = ${som(usdUzs)}${rateDate ? `, ${rateDate}` : ''})`,
      );
  }
  if (u.feeUzs) cost.push(`- Kontrakt toʻlovi yiliga: ${som(u.feeUzs[0])} – ${som(u.feeUzs[1])}`);
  if (!cost.length) cost.push('- Narx maʼlumoti hali kiritilmagan.');
  if (u.scholarships.length)
    cost.push('- Grant olsam, bu xarajatlarning bir qismi yoki hammasi qoplanadi.');
  parts.push(`2. Xarajatlar\n${cost.join('\n')}`);

  const safe: string[] = [];
  if (info?.housing) safe.push(`- Yotoqxona: ${info.housing}`);
  if (info?.safety) safe.push(`- Xavfsizlik: ${info.safety}`);
  if (!safe.length)
    safe.push(
      '- Qizlar uchun yotoqxona va xavfsizlik haqida tasdiqlangan maʼlumot hali yoʻq. Universitetga birga yozib, soʻrab bilamiz.',
    );
  parts.push(`3. Yashash joyi va xavfsizlik (qizlar uchun ham)\n${safe.join('\n')}`);

  if (stories.length) {
    const lines = stories.slice(0, 3).map((s) => {
      const scores = [
        s.gpa != null && `GPA ${s.gpa}`,
        s.ielts != null && `IELTS ${s.ielts}`,
        s.sat != null && `SAT ${s.sat}`,
      ]
        .filter(Boolean)
        .join(', ');
      return `- ${s.year}-yil${scores ? `, ${scores}` : ''}: ${RESULT_UZ[s.result]}${s.scholarship ? ` (${s.scholarship})` : ''}.${s.advice ? ` Maslahati: “${s.advice.slice(0, 160)}”` : ''}`;
    });
    parts.push(`4. Shu yerga topshirgan talabalar tajribasi\n${lines.join('\n')}`);
  }

  parts.push(
    'Sizning qoʻllab-quvvatlashingiz men uchun juda muhim. Savollaringiz boʻlsa, birga gaplashamiz.',
  );
  parts.push('Hurmat bilan,\n______________________');
  return parts.join('\n\n');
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
