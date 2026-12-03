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
