import type {
  CountryCode,
  Deadline,
  DeadlineType,
  DegreeLevel,
  Document,
  DocumentType,
  FieldId,
  InstructionLanguage,
  LocalizedText,
  PrepStep,
  Program,
  Requirement,
  Scholarship,
  University,
} from '@/types';

/** Shorthand for a trilingual string: uz, ru, en. */
export const t = (uz: string, ru: string, en: string): LocalizedText => ({ uz, ru, en });

export const deadlines = (...pairs: [DeadlineType, string][]): Deadline[] =>
  pairs.map(([type, date]) => ({ type, date }));

const DESIGN_FIELDS: FieldId[] = ['architecture', 'design'];

export function buildForeignDocuments(
  req: Requirement,
  fields: FieldId[],
  degrees: DegreeLevel[],
): Document[] {
  const docs: Document[] = [
    { type: 'transcript', required: true },
    { type: 'passport', required: true },
    { type: 'language-certificate', required: true },
    { type: 'motivation-letter', required: true },
    { type: 'recommendation-letters', required: true },
    { type: 'cv', required: false },
  ];
  if (req.sat || req.act) docs.push({ type: 'test-scores', required: true });
  if (fields.some((f) => DESIGN_FIELDS.includes(f)))
    docs.push({ type: 'portfolio', required: true });
  if (degrees.includes('master') || degrees.includes('phd'))
    docs.push({ type: 'diploma', required: false });
  if (degrees.includes('phd')) docs.push({ type: 'research-proposal', required: false });
  docs.push({ type: 'financial-proof', required: false });
  return docs;
}

export function buildLocalDocuments(req: Requirement): Document[] {
  const docs: Document[] = [
    { type: 'passport', required: true },
    { type: 'diploma', required: true },
    { type: 'photo', required: true },
  ];
  if (!req.internalExam) docs.push({ type: 'dtm-certificate', required: true });
  docs.push({ type: 'medical-certificate', required: true });
  if (req.ielts) docs.push({ type: 'language-certificate', required: !!req.internalExam });
  if (req.internalExam) docs.push({ type: 'motivation-letter', required: false });
  docs.push({ type: 'military-id', required: false });
  return docs;
}

function buildPrograms(
  fields: FieldId[],
  degrees: DegreeLevel[],
  language: InstructionLanguage,
  tuition: { min: number; max: number },
  shortBachelor: boolean,
): Program[] {
  const programs: Program[] = [];
  for (const field of fields) {
    for (const degree of degrees) {
      if (
        degree === 'phd' &&
        ['tourism', 'marketing', 'accounting', 'nursing', 'logistics'].includes(field)
      )
        continue;
      const isMed = field === 'medicine' || field === 'dentistry';
      if (isMed && degree === 'master') continue;
      const duration =
        degree === 'bachelor'
          ? isMed
            ? 6
            : shortBachelor
              ? 3
              : 4
          : degree === 'master'
            ? shortBachelor
              ? 1
              : 2
            : 4;
      const base =
        degree === 'bachelor'
          ? tuition.max
          : degree === 'master'
            ? (tuition.min + tuition.max) / 2
            : tuition.min;
      const medExtra = isMed ? 1.25 : 1;
      programs.push({
        id: `${field}-${degree}`,
        field,
        degree,
        durationYears: duration,
        language,
        tuitionUsd: Math.round((base * medExtra) / 100) * 100,
      });
    }
  }
  return programs;
}

export function buildForeignPrep(req: Requirement, hasPortfolio: boolean): PrepStep[] {
  const steps: PrepStep[] = [
    {
      monthsBefore: 18,
      title: t(
        'Yoʻnalish va universitetlarni tanlang',
        'Выберите направление и вузы',
        'Choose your field and shortlist',
      ),
      description: t(
        'Qiziqishlaringizga mos 5–8 ta universitet roʻyxatini tuzing, har birining talablari va muddatlarini yozib boring.',
        'Составьте список из 5–8 вузов, подходящих вашим интересам, и выпишите требования и сроки каждого.',
        'Build a list of 5–8 universities that fit your interests and write down each one’s requirements and deadlines.',
      ),
    },
  ];
  if (req.ielts || req.toefl) {
    const ielts = req.ielts ?? 6.5;
    steps.push({
      monthsBefore: 15,
      title: t(
        `IELTS ${ielts}+ ga tayyorlanishni boshlang`,
        `Начните подготовку к IELTS ${ielts}+`,
        `Start preparing for IELTS ${ielts}+`,
      ),
      description: t(
        `Haftasiga kamida 6 soat ajrating: reading va listening uchun rasmiy testlar, writing uchun haftalik insho. Maqsad — ${ielts} balldan 0.5 yuqori.`,
        `Выделяйте не меньше 6 часов в неделю: официальные тесты по reading и listening, еженедельное эссе для writing. Цель — на 0.5 выше ${ielts}.`,
        `Set aside at least 6 hours a week: official reading and listening tests, one essay a week for writing. Aim 0.5 above ${ielts}.`,
      ),
    });
  }
  if (req.sat || req.act) {
    const sat = req.sat ?? 1400;
    steps.push({
      monthsBefore: 12,
      title: t(
        `SAT ${sat}+ uchun tayyorgarlik`,
        `Подготовка к SAT ${sat}+`,
        `Prepare for SAT ${sat}+`,
      ),
      description: t(
        'Bluebook ilovasidagi rasmiy mashq testlarini oyiga ikki marta ishlang, xatolar daftarini yuriting va matematikani mustahkamlang.',
        'Проходите официальные пробные тесты в приложении Bluebook дважды в месяц, ведите тетрадь ошибок и подтяните математику.',
        'Take official practice tests in the Bluebook app twice a month, keep an error log and strengthen your math.',
      ),
    });
  }
  steps.push(
    {
      monthsBefore: 10,
      title: t(
        'Baholar va faollikni kuchaytiring',
        'Укрепите оценки и активности',
        'Strengthen grades and activities',
      ),
      description: t(
        `Oʻrtacha bahoni ${req.gpa ?? 4.5} dan yuqori ushlang. Olimpiada, loyiha, volontyorlik yoki tadqiqot kabi 2–3 ta chuqur faollikni tanlang.`,
        `Держите средний балл выше ${req.gpa ?? 4.5}. Выберите 2–3 глубоких направления: олимпиады, проекты, волонтёрство или исследования.`,
        `Keep your average above ${req.gpa ?? 4.5}. Pick 2–3 meaningful activities: olympiads, projects, volunteering or research.`,
      ),
    },
    {
      monthsBefore: 8,
      title: t(
        'Rasmiy imtihonlarni topshiring',
        'Сдайте официальные экзамены',
        'Sit the official tests',
      ),
      description: t(
        'Til va standart testlarni muddatdan kamida 3 oy oldin topshiring — kerak boʻlsa qayta topshirishga vaqt qoladi.',
        'Сдайте языковой и стандартизированный тесты минимум за 3 месяца до дедлайна, чтобы успеть пересдать.',
        'Take language and standardized tests at least 3 months before the deadline so there is time for a retake.',
      ),
    },
    {
      monthsBefore: 6,
      title: t(
        'Motivatsion xat va tavsiyanomalar',
        'Мотивационное письмо и рекомендации',
        'Personal statement and references',
      ),
      description: t(
        'Motivatsion xatning birinchi qoralamasini yozing va 2 ta oʻqituvchidan tavsiyanoma soʻrang. Ularga kamida 1 oy vaqt bering.',
        'Напишите первый черновик мотивационного письма и попросите рекомендации у двух учителей. Дайте им минимум месяц.',
        'Write a first draft of your personal statement and ask two teachers for references. Give them at least a month.',
      ),
    },
  );
  if (hasPortfolio) {
    steps.push({
      monthsBefore: 5,
      title: t('Portfolio tayyorlang', 'Соберите портфолио', 'Build your portfolio'),
      description: t(
        '10–20 ta eng yaxshi ishingizni tanlang, har biriga qisqa izoh yozing va PDF koʻrinishida tayyorlang.',
        'Отберите 10–20 лучших работ, добавьте короткое описание к каждой и соберите PDF.',
        'Select your 10–20 strongest pieces, add a short note to each and export a PDF.',
      ),
    });
  }
  steps.push(
    {
      monthsBefore: 4,
      title: t('Hujjatlarni tarjima qiling', 'Переведите документы', 'Translate your documents'),
      description: t(
        'Attestat va transkriptni ingliz tiliga tarjima qilib, notarial tasdiqlating. Pasport muddatini tekshiring.',
        'Переведите аттестат и транскрипт на английский и заверьте у нотариуса. Проверьте срок действия паспорта.',
        'Translate your school certificate and transcript into English and have them notarized. Check your passport’s expiry date.',
      ),
    },
    {
      monthsBefore: 2,
      title: t('Arizani yuboring', 'Подайте заявку', 'Submit the application'),
      description: t(
        'Onlayn arizani toʻldiring, toʻlovni amalga oshiring va grant/stipendiya arizalarini ham shu vaqtda yuboring.',
        'Заполните онлайн-заявку, оплатите сбор и одновременно подайте заявки на гранты и стипендии.',
        'Complete the online form, pay the fee and send scholarship applications at the same time.',
      ),
    },
    {
      monthsBefore: 0,
      title: t(
        'Taklifdan keyin: viza va moliya',
        'После оффера: виза и финансы',
        'After the offer: visa and finances',
      ),
      description: t(
        'Taklifni qabul qiling, depozitni toʻlang, yotoqxonaga ariza bering va viza hujjatlarini yigʻishni boshlang.',
        'Примите оффер, внесите депозит, подайте заявку на общежитие и начните собирать документы на визу.',
        'Accept the offer, pay the deposit, apply for housing and start gathering your visa documents.',
      ),
    },
  );
  return steps;
}

export function buildLocalPrep(req: Requirement): PrepStep[] {
  if (req.internalExam) {
    return [
      {
        monthsBefore: 12,
        title: t('Yoʻnalishni tanlang', 'Выберите направление', 'Choose your programme'),
        description: t(
          'Universitet saytidagi yoʻnalishlar va kirish imtihoni formatini oʻrganing, ochiq eshiklar kuniga boring.',
          'Изучите направления и формат вступительного экзамена на сайте вуза, сходите на день открытых дверей.',
          'Study the programmes and entrance exam format on the university website and attend an open day.',
        ),
      },
      {
        monthsBefore: 10,
        title: t(
          `IELTS ${req.ielts ?? 5.5}+ ga tayyorlaning`,
          `Готовьтесь к IELTS ${req.ielts ?? 5.5}+`,
          `Prepare for IELTS ${req.ielts ?? 5.5}+`,
        ),
        description: t(
          'Oʻqish ingliz tilida boʻladi: har kuni 1 soat ingliz tili, haftada bitta toʻliq mashq testi.',
          'Обучение идёт на английском: по часу английского в день и один полный пробный тест в неделю.',
          'Teaching is in English: one hour of English a day and one full practice test a week.',
        ),
      },
      {
        monthsBefore: 6,
        title: t(
          'Matematika va ichki testga tayyorgarlik',
          'Математика и внутренний тест',
          'Maths and the internal test',
        ),
        description: t(
          'Universitetning namunaviy testlarini ishlang, matematik mantiq va esse yozishni mashq qiling.',
          'Решайте образцы тестов университета, тренируйте математическую логику и написание эссе.',
          'Work through the university’s sample tests and practise mathematical reasoning and essay writing.',
        ),
      },
      {
        monthsBefore: 3,
        title: t(
          'Onlayn ariza va imtihon',
          'Онлайн-заявка и экзамен',
          'Online application and exam',
        ),
        description: t(
          'Sayt orqali roʻyxatdan oʻting, hujjatlarni yuklang va imtihon sanasini tanlang.',
          'Зарегистрируйтесь на сайте, загрузите документы и выберите дату экзамена.',
          'Register on the website, upload your documents and book an exam date.',
        ),
      },
      {
        monthsBefore: 0,
        title: t('Shartnoma va toʻlov', 'Контракт и оплата', 'Contract and payment'),
        description: t(
          'Natijadan soʻng shartnomani imzolang va birinchi semestr toʻlovini amalga oshiring. Chegirmalar haqida soʻrang.',
          'После результатов подпишите договор и оплатите первый семестр. Уточните возможные скидки.',
          'Once results are out, sign the contract and pay for the first semester. Ask about available discounts.',
        ),
      },
    ];
  }
  return [
    {
      monthsBefore: 12,
      title: t(
        'Yoʻnalish va fan blokini aniqlang',
        'Определите направление и блок предметов',
        'Pick your programme and subject block',
      ),
      description: t(
        'Tanlangan yoʻnalish uchun DTM test fanlarini aniqlang va har biriga alohida reja tuzing.',
        'Узнайте, какие предметы ДТМ сдаются на выбранное направление, и составьте план по каждому.',
        'Find out which DTM test subjects your programme requires and make a plan for each one.',
      ),
    },
    {
      monthsBefore: 10,
      title: t(
        'Oʻtish ballaridan yuqori maqsad qoʻying',
        'Цельтесь выше проходного балла',
        'Aim above the passing score',
      ),
      description: req.dtmContract
        ? t(
            `Oxirgi yili bu universitetda kontrakt uchun eng past oʻtish bali ${req.dtmContract} edi. Grant uchun ancha yuqori ball kerak boʻladi. Har kuni 30–40 ta test yeching.`,
            `В последний год минимальный проходной балл на контракт здесь был ${req.dtmContract}. Для гранта нужен заметно более высокий балл. Решайте 30–40 тестов в день.`,
            `In the latest year the lowest contract passing score here was ${req.dtmContract}. A grant needs a noticeably higher score. Solve 30–40 test questions a day.`,
          )
        : t(
            'Yoʻnalishlar jadvalidagi oʻtgan yillar ballarini koʻrib chiqing va ulardan yuqori maqsad qoʻying. Har kuni 30–40 ta test yeching.',
            'Посмотрите баллы прошлых лет в таблице направлений и ставьте цель выше них. Решайте 30–40 тестов в день.',
            'Check past passing scores in the directions table and aim above them. Solve 30–40 test questions a day.',
          ),
    },
    {
      monthsBefore: 7,
      title: t(
        'Chet tili sertifikati',
        'Сертификат по иностранному языку',
        'Foreign language certificate',
      ),
      description: t(
        'IELTS yoki milliy sertifikat (CEFR B2 va yuqori) chet tili bloki uchun maksimal ball sifatida hisoblanishi mumkin. Joriy qoidalarni tekshiring.',
        'IELTS или национальный сертификат (CEFR B2 и выше) может засчитываться как максимальный балл за блок иностранного языка. Проверьте актуальные правила.',
        'An IELTS or national certificate (CEFR B2 or higher) can count as full marks for the foreign-language block. Check the current rules.',
      ),
    },
    {
      monthsBefore: 5,
      title: t('Har oy sinov testi', 'Пробный тест каждый месяц', 'A mock test every month'),
      description: t(
        'Haqiqiy vaqt sharoitida toʻliq sinov testini ishlang va natijalarni jadvalga yozib boring.',
        'Решайте полный пробный тест в реальном времени и записывайте результаты в таблицу.',
        'Sit a full mock test under real timing and track your results in a table.',
      ),
    },
    {
      monthsBefore: 2,
      title: t(
        'my.uzbmb.uz da roʻyxatdan oʻting',
        'Регистрация на my.uzbmb.uz',
        'Register on my.uzbmb.uz',
      ),
      description: t(
        'Roʻyxatdan oʻtish odatda iyun oyida ochiladi. 5 tagacha yoʻnalishni ustuvorlik tartibida tanlang.',
        'Регистрация обычно открывается в июне. Выберите до 5 направлений в порядке приоритета.',
        'Registration usually opens in June. Choose up to 5 programmes in order of priority.',
      ),
    },
    {
      monthsBefore: 0,
      title: t('Imtihon va natijalar', 'Экзамен и результаты', 'Exam and results'),
      description: t(
        'Imtihon kuni pasport va ruxsatnomani olib boring. Natijalar chiqqach, tavsiya etilganlar roʻyxatini kuzating.',
        'В день экзамена возьмите паспорт и пропуск. После результатов следите за списками рекомендованных.',
        'Bring your passport and exam pass on test day. After results, watch the lists of recommended applicants.',
      ),
    },
  ];
}

interface BaseInput {
  id: string;
  name: string;
  shortName: string;
  country: CountryCode;
  city: LocalizedText;
  /** QS world rank (approximate). */
  rank: number;
  founded: number;
  website: string;
  students: number;
  acceptanceRate: number;
  tuitionUsd: { min: number; max: number };
  languages: InstructionLanguage[];
  intakeMonths?: number[];
  degreeLevels?: DegreeLevel[];
  fields: FieldId[];
  description: LocalizedText;
  requirements: Requirement;
  deadlines: Deadline[];
  scholarships: Scholarship[];
  /** Real programmes with their exact names (added to the generated list). */
  namedPrograms?: Omit<Program, 'language' | 'tuitionUsd'>[];
  /** 3-year bachelor / 1-year master (UK-style). */
  shortCycle?: boolean;
}

/** Hand-collected admission details for a foreign university (approximate). */
export function foreign({ namedPrograms = [], ...input }: BaseInput): University {
  const degreeLevels = input.degreeLevels ?? ['bachelor', 'master', 'phd'];
  const generic = buildPrograms(
    input.fields,
    degreeLevels,
    input.languages[0],
    input.tuitionUsd,
    !!input.shortCycle,
  );
  const named: Program[] = namedPrograms.map((p) => ({
    ...p,
    language: input.languages[0],
    tuitionUsd: generic.find((g) => g.degree === p.degree)?.tuitionUsd ?? input.tuitionUsd.max,
  }));
  return {
    ...input,
    names: { en: input.name },
    section: 'foreign',
    curated: true,
    notability: 0,
    intakeMonths: input.intakeMonths ?? [9],
    degreeLevels,
    fields: [...new Set([...input.fields, ...named.map((p) => p.field)])],
    hasScholarship: input.scholarships.length > 0,
    documents: buildForeignDocuments(input.requirements, input.fields, degreeLevels),
    programs: [...named, ...generic],
    prepPlan: buildForeignPrep(
      input.requirements,
      input.fields.some((f) => DESIGN_FIELDS.includes(f)),
    ),
  };
}

export const documentTypes: DocumentType[] = [
  'transcript',
  'diploma',
  'passport',
  'photo',
  'motivation-letter',
  'recommendation-letters',
  'cv',
  'language-certificate',
  'test-scores',
  'portfolio',
  'medical-certificate',
  'financial-proof',
  'research-proposal',
  'dtm-certificate',
  'military-id',
];
