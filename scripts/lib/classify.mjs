// Maps official direction names (Uzbek) and university names (English) to
// StudyPath field ids, so a search in any language can find them.

export const normalize = (s) =>
  (s ?? '')
    .toLowerCase()
    .replace(/[ʻʼ‘’`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

/** Ordered rules: [pattern, fields]. A name can match several rules. */
const UZ_RULES = [
  [/kiberxavfsizlik|axborot xavfsizligi|kiber huquq|raqamli kriminalistika/, ['cybersecurity']],
  [/sun'iy intel/, ['artificial-intelligence', 'computer-science']],
  [
    /dasturiy injiniring|dasturiy ta'minot|kompyuter tizimlari va ularning dasturiy/,
    ['software-engineering', 'computer-science'],
  ],
  [/statistika|ma'lumotlar ta[x|h]lil|matematik modellashtirish/, ['data-science']],
  [/kompyuter lingvistikasi/, ['linguistics', 'computer-science']],
  [
    /kompyuter (injiniringi|injiringi|ilmlari)|axborot tizimlari|(^|[\s-])informatika|axborot texnologiyalari|information technology/,
    ['computer-science'],
  ],
  [
    /infokommunikatsiya|telekommunikatsiya|simsiz aloqa|pochta aloqasi|televizion texnologiyalar|radioelektron|elektronika|asbobsozlik/,
    ['electrical-engineering'],
  ],
  [
    /elektr muhandisligi|energetika|gidroenergetika|qayta tiklanuvchi energiya|avtomatlashtirish/,
    ['electrical-engineering'],
  ],
  [/mexatronika|robototexnika/, ['mechanical-engineering', 'electrical-engineering']],
  [
    /mexanika muhandisligi|mashinasozlik|texnologik mashinalar|transport vosita|ishlab ch\w*qarish muhandisligi|sanoat muhandisligi|metallurgiya|metallar texnologiyalari|materialshunoslik|mexanizatsiya|agromuhandislik|yengil sanoat muhandisligi|matbaa|metrologiya|elektr mexanikasi|kimyo muhandisligi/,
    ['mechanical-engineering'],
  ],
  [/aviatsiya|aerokosmik|kosmik texnologiyalar|havo kemalari|havodagi harakat/, ['aviation']],
  [/arxitektura|shahar qurilishi/, ['architecture']],
  [
    /qurilish|yo'l muhandisligi|gidrotexnika|muhandislik kommunikatsiyalari|suv ta'minoti|kommunal infratuzilma|qiymat injiniringi/,
    ['civil-engineering'],
  ],
  [/geodeziya|kadastr|kartografiya|geoinformatika|geografiya/, ['geography']],
  [/geolog|konchilik|qazilma|neft|gazni|gaz ishi|rudalar|seysmolog/, ['geology-mining']],
  [/dizayn|grafika|reklama va amaliy/, ['design']],
  [/logistika|логистика|barqaror transport|yo'l harakatini/, ['logistics']],
  [
    /ekologiya|atrof-muhit|meteorolog|gidrologiya|iqlimshunoslik|hayot faoliyati xavfsizligi|mehnat muhofazasi/,
    ['environmental-science'],
  ],
  [/veterinariya/, ['veterinary']],
  [/oziq-ovqat|saqlash va qayta ishlash|parfyumeriya/, ['food-technology']],
  [
    /agro|agronomiya|qishloq xo'jalig|qishloq xo'jalik|meva-sabzavot|o'simliklar|tuproq|ipakchilik|suv xo'jaligi|melioratsiya|meliorativ|seleksiya|zooinjeneriya|akvakultura|suv bioresurslari|o'rmonchilik/,
    ['agriculture'],
  ],
  [/stomatologiya/, ['dentistry']],
  [/farmatsiya|farmasevtik|farmatsevtik/, ['pharmacy']],
  [/hamshiralik/, ['nursing', 'medicine']],
  [
    /davolash ishi|pediatriya|tibbiyot|tibbiy profilaktika|xirurgiya|urologiya|travmatologiya|akusherlik|morfologiya|biotibbiyot/,
    ['medicine'],
  ],
  [/biologiya|biokimyo|biotexnologiya|biotibbiyot/, ['biology']],
  [/kimyo/, ['chemistry']],
  [/fizika|astronomiya/, ['physics']],
  [/matematika|matemetika/, ['mathematics']],
  [/iqtisod|soliq|savdo ishi/, ['economics']],
  [/moliya|bank ishi|finance|banking/, ['finance']],
  [/buxgalteriya|audit|accounting/, ['accounting']],
  [/menejment|biznes|business|mba|inson resurslarini|ta'lim muassasalari/, ['business']],
  [/marketing|pr menejment|jamoatchilik bilan aloqalar|public relations/, ['marketing']],
  [/turizm|mehmonxona|mehmondo'stlik/, ['tourism']],
  [/yurisprudensiya|huquq/, ['law']],
  [
    /xalqaro munosabatlar|xalqaro iqtisodiy munosabatlar|mamlakatshunoslik|xalqaro biznes/,
    ['international-relations'],
  ],
  [/siyosatshunoslik|davlat boshqaruvi|davlat va jamiyat boshqaruvi/, ['political-science']],
  [/psixologiya/, ['psychology']],
  [
    /pedagogika|ta'lim\b|ta'limi|o'qitish|boshlang'ich|maktabgacha|defektologiya|chaqiriqqacha|teaching|tefl|tasviriy san'at va muhandislik grafikasi/,
    ['education'],
  ],
  [
    /filologiya|tarjima|lingvistika|tili va adabiyot|til va adabiyot|ona tili|xorijiy til|english language|rus tili|rustili|koreys filologiyasi/,
    ['linguistics'],
  ],
  [/jurnalistika|noshirlik|axborot xizmati|kutubxona/, ['journalism']],
  [/tarix|arxeolog|arxivshunoslik|muzeyshunoslik|etnolog/, ['history']],
  [/falsafa|dinshunoslik|islomshunoslik|madaniyatshunoslik|milliy g'oya/, ['philosophy']],
  [/sotsiologiya|ijtimoiy ish|antropologiya/, ['sociology']],
  [/sport|jismoniy madaniyat|jismoniy tarbiya/, ['sports']],
  [
    /cholg'u|vokal|bastakorlik|dirijyorlik|musiqa|xalq ijodiyoti|xonandalik|aktyorlik|rejissyorlik|rangtasvir|haykaltaroshlik|amaliy san'at|san'atshunoslik|xoreografiya|texnogen san'at|kino/,
    ['arts'],
  ],
];

export function classifyDirection(name) {
  const n = normalize(name).replace(/^magistratura\s*[-–]\s*/, '');
  const fields = [];
  for (const [re, ids] of UZ_RULES)
    if (re.test(n)) for (const id of ids) if (!fields.includes(id)) fields.push(id);
  return fields;
}

export const isMasters = (name, form) =>
  /^magistratura/i.test(normalize(name)) || form === 'Magistratura';

/** Field hints from an English university name (used for foreign universities). */
const NAME_RULES = [
  [/medical|medicine|health sciences|charit/, ['medicine', 'biology']],
  [/pharma/, ['pharmacy']],
  [/dental|dentistry/, ['dentistry']],
  [
    /technical|technology|polytechnic|politecnico|technion|engineering|institute of science and technology/,
    ['computer-science', 'electrical-engineering', 'mechanical-engineering', 'civil-engineering'],
  ],
  [/economics|business|management|finance|commerce/, ['economics', 'business', 'finance']],
  [/\blaw\b|legal/, ['law']],
  [/agricultur|life sciences|veterinary/, ['agriculture', 'biology']],
  [/music|conservator|arts\b|art\b|fine arts|film|theatre|theater/, ['arts']],
  [/design/, ['design']],
  [/pedagog|education|teachers/, ['education']],
  [/language|linguistic|foreign studies/, ['linguistics']],
  [/aviation|aerospace|aeronaut/, ['aviation', 'mechanical-engineering']],
  [/mining|petroleum|oil and gas|geolog/, ['geology-mining']],
  [/transport|railway|maritime/, ['logistics']],
  [/sport/, ['sports']],
];

export function classifyUniversityName(name) {
  const n = normalize(name);
  const fields = [];
  for (const [re, ids] of NAME_RULES)
    if (re.test(n)) for (const id of ids) if (!fields.includes(id)) fields.push(id);
  return fields;
}

/**
 * Faculties, schools and departments as named on Wikidata (English labels,
 * with a few Russian and German words). Only academic units count: museums,
 * presses, libraries and laboratories are ignored.
 */
const UNIT =
  /faculty|school|department|college of|institute of|division of|academy of|fakult|fachbereich|facult[éeaà]|dipartimento|departamento|факультет|институт|кафедр|высшая школа/;
const NOT_UNIT =
  /research|continuing education|extension school|museum|press\b|library|librar|hospital|laboratory|lab\b|archive|garden|observatory|herbarium|prize|journal|club|stadium|choir|orchestra|bookstore|publishing|music hall|laboratory schools|high school|secondary school|preparatory/;

const FACULTY_RULES = [
  [
    /artificial intelligence|machine learning|искусственн/,
    ['artificial-intelligence', 'computer-science'],
  ],
  [/cyber ?security|information security|информационной безопасности/, ['cybersecurity']],
  [/data science|statistic|статистик/, ['data-science']],
  [
    /computer|computing|informatics|informatik|informatique|software|information technolog|information science|вычислительн|информатик|информационн/,
    ['computer-science'],
  ],
  [
    /electrical|electronic|electrotechn|elektrotechnik|telecommunication|радиотехн|электро|электрон/,
    ['electrical-engineering'],
  ],
  [
    /mechanical|mechatronic|maschinenbau|materials science|машиностро|механик/,
    ['mechanical-engineering'],
  ],
  [/civil engineering|construction|structural|bauingenieur|строител/, ['civil-engineering']],
  [
    /\bengineering|technolog|polytechn|ingenieur|инженер|технич/,
    ['mechanical-engineering', 'electrical-engineering', 'civil-engineering'],
  ],
  [/aerospace|aeronaut|aviation|авиац|аэрокосм/, ['aviation']],
  [/architect|urban planning|urbanism|архитектур/, ['architecture']],
  [/dentist|dental|odontolog|стоматолог/, ['dentistry']],
  [/pharmac|pharmazie|фармац/, ['pharmacy']],
  [/nursing|midwifery/, ['nursing', 'medicine']],
  [/veterinar|ветеринар/, ['veterinary']],
  [
    /medicine|medical|medizin|health science|public health|clinical|biomedical|лечебн|медицин/,
    ['medicine'],
  ],
  [
    /business|management|commerce|wirtschaftswissenschaft|менеджмент|бизнес|управлени/,
    ['business'],
  ],
  [/economic|economy|volkswirtschaft|эконом/, ['economics']],
  [/finance|banking|финанс/, ['finance']],
  [/accounting|accountancy|бухгалтер/, ['accounting']],
  [/marketing|маркетинг/, ['marketing']],
  [/\blaw\b|legal|jurisprudence|rechtswissenschaft|juridic|юрид|прав[оа]/, ['law']],
  [
    /international relations|international affairs|international studies|diplomacy|международн/,
    ['international-relations'],
  ],
  [
    /political|politics|government|public policy|public administration|politikwissenschaft|политолог|государственного управления/,
    ['political-science'],
  ],
  [/psycholog|психолог/, ['psychology']],
  [/education|pedagog|teacher|педагог|образовани/, ['education']],
  [
    /language|linguist|philolog|translation|interpret|literature|english|anglistik|romance|slavic|oriental|asian studies|филолог|лингвист|иностранных языков|перевод/,
    ['linguistics'],
  ],
  [/journalism|(?<!tele)communication|\bmedia\b|журналист/, ['journalism']],
  [/history|archaeolog|истори/, ['history']],
  [/philosoph|theolog|religio|divinity|философ|теолог/, ['philosophy']],
  [/sociolog|social work|anthropolog|social science|социолог/, ['sociology']],
  [/humanities|гуманитарн/, ['history', 'philosophy', 'linguistics']],
  [/mathemat|математ/, ['mathematics']],
  [/physics|astronom|физик|астроном/, ['physics']],
  [/chemi|химi|хими/, ['chemistry']],
  [/biolog|life science|bioscience|biochem|molecular|genetic|биолог/, ['biology']],
  [
    /natural science|faculty of science|school of science|college of science|naturwissenschaft|естественн/,
    ['mathematics', 'physics', 'chemistry', 'biology'],
  ],
  [/agricultur|agronom|forestry|horticultur|сельскохозяйствен|агроном/, ['agriculture']],
  [/food|nutrition|пищев/, ['food-technology']],
  [/environment|earth science|geoscience|climate|ecolog|экологи/, ['environmental-science']],
  [/geograph|география|географ/, ['geography']],
  [/geolog|mining|petroleum|mineral|геолог|горн|нефт/, ['geology-mining']],
  [/design|дизайн/, ['design']],
  [
    /music|fine art|performing art|theatre|theater|film|cinema|conservator|dance|art and design|visual art|искусств|музык/,
    ['arts'],
  ],
  [/\bsports?\b|kinesiolog|physical education|спорт|физической культуры/, ['sports']],
  [/tourism|hospitality|hotel|туризм/, ['tourism']],
  [/logistic|transport|maritime|логист|транспорт/, ['logistics']],
];

export function classifyFaculty(name) {
  const n = normalize(name);
  if (!UNIT.test(n) || NOT_UNIT.test(n)) return [];
  const fields = [];
  for (const [re, ids] of FACULTY_RULES)
    if (re.test(n)) for (const id of ids) if (!fields.includes(id)) fields.push(id);
  return fields;
}

/** Wikidata "field of work" labels (P101) of the university itself. */
export function classifyDiscipline(name) {
  const n = normalize(name);
  const fields = [];
  for (const [re, ids] of FACULTY_RULES)
    if (re.test(n)) for (const id of ids) if (!fields.includes(id)) fields.push(id);
  return fields;
}
