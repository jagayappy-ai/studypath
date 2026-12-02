import type { Scholarship } from '@/types';
import { t } from './builders';

/** Reusable scholarship entries. Amounts are indicative; always check the official page. */
export const S = {
  needBlind: {
    id: 'need-based-aid',
    name: t(
      'Ehtiyojga asoslangan moliyaviy yordam',
      'Финансовая помощь по потребности',
      'Need-based financial aid',
    ),
    coverage: 'full',
    amount: t('Toʻliq ehtiyojgacha', 'До 100% потребности', 'Up to 100% of need'),
    description: t(
      'Universitet oilangiz daromadini baholaydi va toʻlay olmaydigan qismni grant sifatida qoplaydi. Xalqaro talabalar uchun ham amal qiladi.',
      'Университет оценивает доход семьи и покрывает грантом ту часть, которую вы не можете оплатить. Доступно и иностранным студентам.',
      'The university assesses your family income and covers what you cannot pay with a grant. Open to international students.',
    ),
  },
  needAware: {
    id: 'need-aware-aid',
    name: t(
      'Moliyaviy yordam (need-aware)',
      'Финансовая помощь (need-aware)',
      'Financial aid (need-aware)',
    ),
    coverage: 'partial',
    amount: t('Oilaviy daromadga qarab', 'Зависит от дохода семьи', 'Depends on family income'),
    description: t(
      'Yordam berilishi mumkin, lekin moliyaviy ehtiyoj qabul qarorida hisobga olinadi. Arizani erta topshiring.',
      'Помощь возможна, но финансовая потребность учитывается при решении о приёме. Подавайте заявку заранее.',
      'Aid is available, but financial need is considered in the admission decision. Apply early.',
    ),
  },
  chevening: {
    id: 'chevening',
    name: t('Chevening stipendiyasi', 'Стипендия Chevening', 'Chevening Scholarship'),
    coverage: 'full',
    amount: t(
      'Oʻqish, yashash, aviachipta',
      'Обучение, проживание, перелёт',
      'Tuition, living costs, flights',
    ),
    description: t(
      'Buyuk Britaniya hukumatining bir yillik magistratura uchun stipendiyasi. Kamida 2 yil ish tajribasi talab qilinadi.',
      'Стипендия правительства Великобритании на годичную магистратуру. Нужен опыт работы не менее 2 лет.',
      'UK government scholarship for a one-year master’s. Requires at least 2 years of work experience.',
    ),
  },
  daad: {
    id: 'daad',
    name: t('DAAD stipendiyasi', 'Стипендия DAAD', 'DAAD Scholarship'),
    coverage: 'full',
    amount: t('Oyiga 934–1 300 €', '934–1 300 € в месяц', '€934–1,300 per month'),
    description: t(
      'Germaniya akademik almashinuv xizmati magistratura va doktorantura uchun oylik stipendiya beradi.',
      'Германская служба академических обменов выплачивает ежемесячную стипендию магистрантам и аспирантам.',
      'The German Academic Exchange Service pays a monthly stipend for master’s and doctoral students.',
    ),
  },
  mext: {
    id: 'mext',
    name: t(
      'MEXT (Yaponiya hukumati)',
      'MEXT (правительство Японии)',
      'MEXT (Japanese Government)',
    ),
    coverage: 'full',
    amount: t(
      'Oʻqish + oyiga ~117 000 ¥',
      'Обучение + ~117 000 ¥ в месяц',
      'Tuition + ~¥117,000 per month',
    ),
    description: t(
      'Yaponiya elchixonasi orqali tanlov. Bakalavr, magistratura va doktorantura uchun toʻliq grant.',
      'Конкурс через посольство Японии. Полный грант для бакалавриата, магистратуры и докторантуры.',
      'Selection through the Japanese embassy. Full award for bachelor’s, master’s and doctoral study.',
    ),
  },
  gks: {
    id: 'gks',
    name: t('GKS (Koreya hukumati)', 'GKS (правительство Кореи)', 'Global Korea Scholarship'),
    coverage: 'full',
    amount: t(
      'Oʻqish + oyiga 1 000 000 ₩',
      'Обучение + 1 000 000 ₩ в месяц',
      'Tuition + ₩1,000,000 per month',
    ),
    description: t(
      'Bir yillik koreys tili kursi va toʻliq oʻqishni qoplaydi. Oʻzbekiston uchun kvota mavjud.',
      'Покрывает годичный курс корейского языка и всё обучение. Для Узбекистана есть квота.',
      'Covers a one-year Korean language course and the full degree. Uzbekistan has a quota.',
    ),
  },
  hungaricum: {
    id: 'stipendium-hungaricum',
    name: t('Stipendium Hungaricum', 'Stipendium Hungaricum', 'Stipendium Hungaricum'),
    coverage: 'full',
    amount: t(
      'Oʻqish, yotoqxona, stipendiya',
      'Обучение, общежитие, стипендия',
      'Tuition, housing, stipend',
    ),
    description: t(
      'Vengriya hukumati granti. Oʻzbekiston hamkor davlatlar roʻyxatida, ariza odatda yanvargacha.',
      'Грант правительства Венгрии. Узбекистан входит в список стран-партнёров, заявки обычно до января.',
      'Hungarian government grant. Uzbekistan is a partner country; applications usually close in January.',
    ),
  },
  turkiye: {
    id: 'turkiye-burslari',
    name: t('Türkiye Bursları', 'Türkiye Bursları', 'Türkiye Scholarships'),
    coverage: 'full',
    amount: t(
      'Oʻqish, yotoqxona, tibbiy sugʻurta',
      'Обучение, общежитие, страховка',
      'Tuition, housing, insurance',
    ),
    description: t(
      'Turkiya hukumati stipendiyasi, bir yillik turk tili kursi bilan. Ariza har yili yanvar–fevralda.',
      'Стипендия правительства Турции с годичным курсом турецкого. Приём заявок в январе–феврале.',
      'Turkish government scholarship with a one-year Turkish course. Applications open in January–February.',
    ),
  },
  csc: {
    id: 'csc',
    name: t(
      'Xitoy hukumati stipendiyasi (CSC)',
      'Стипендия правительства Китая (CSC)',
      'Chinese Government Scholarship (CSC)',
    ),
    coverage: 'full',
    amount: t('Oyiga 2 500–3 500 ¥', '2 500–3 500 ¥ в месяц', '¥2,500–3,500 per month'),
    description: t(
      'Oʻqish, yotoqxona va oylik stipendiya. Elchixona yoki universitet orqali ariza beriladi.',
      'Обучение, общежитие и ежемесячная стипендия. Заявка через посольство или университет.',
      'Tuition, housing and a monthly stipend. Apply through the embassy or the university.',
    ),
  },
  elYurt: {
    id: 'el-yurt-umidi',
    name: t('“El-yurt umidi” jamgʻarmasi', 'Фонд «Эл-юрт умиди»', 'El-Yurt Umidi Foundation'),
    coverage: 'full',
    amount: t('Toʻliq xarajatlar', 'Все расходы', 'All costs'),
    description: t(
      'Oʻzbekiston davlat jamgʻarmasi xorijda magistratura va doktorantura uchun toʻliq moliyalashtiradi. Bitirgach yurtga qaytish sharti bor.',
      'Государственный фонд Узбекистана полностью финансирует магистратуру и докторантуру за рубежом. После учёбы нужно вернуться и отработать.',
      'Uzbekistan’s state foundation fully funds master’s and doctoral study abroad, with a commitment to return and work.',
    ),
  },
  merit: (id: string, amount: string): Scholarship => ({
    id,
    name: t('Iqtidorli talabalar granti', 'Грант для отличников', 'Merit scholarship'),
    coverage: 'partial',
    amount: t(amount, amount, amount),
    description: t(
      'Kuchli akademik natijalarga ega xalqaro abituriyentlarga avtomatik yoki alohida ariza orqali beriladi.',
      'Присуждается иностранным абитуриентам с сильными результатами — автоматически или по отдельной заявке.',
      'Awarded to international applicants with strong results, automatically or through a separate application.',
    ),
  }),
  stateGrant: {
    id: 'state-grant',
    name: t('Davlat granti', 'Государственный грант', 'State grant'),
    coverage: 'grant',
    amount: t(
      'Toʻliq oʻqish + stipendiya',
      'Полное обучение + стипендия',
      'Full tuition + stipend',
    ),
    description: t(
      'DTM natijasi boʻyicha eng yuqori ball toʻplaganlar bepul oʻqiydi va oylik stipendiya oladi.',
      'Абитуриенты с самыми высокими баллами ДТМ учатся бесплатно и получают ежемесячную стипендию.',
      'Applicants with the highest DTM scores study for free and receive a monthly stipend.',
    ),
  },
  presidential: {
    id: 'presidential',
    name: t('Prezident stipendiyasi', 'Президентская стипендия', 'Presidential scholarship'),
    coverage: 'partial',
    amount: t(
      'Oshirilgan oylik stipendiya',
      'Повышенная ежемесячная стипендия',
      'Higher monthly stipend',
    ),
    description: t(
      'Aʼlo oʻqiydigan va ilmiy faol talabalarga 2-kursdan boshlab beriladi.',
      'Назначается отличникам с научной активностью начиная со второго курса.',
      'Given to top students with research activity from the second year onward.',
    ),
  },
  discount: (id: string, amount: string): Scholarship => ({
    id,
    name: t('Kontrakt chegirmasi', 'Скидка на контракт', 'Tuition discount'),
    coverage: 'tuition',
    amount: t(amount, amount, amount),
    description: t(
      'Kirish imtihoni va IELTS natijasiga qarab kontrakt summasidan chegirma beriladi.',
      'Скидка на стоимость контракта в зависимости от вступительного экзамена и IELTS.',
      'A discount on the tuition fee based on entrance exam and IELTS results.',
    ),
  }),
} satisfies Record<string, Scholarship | ((id: string, amount: string) => Scholarship)>;
