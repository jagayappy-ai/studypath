-- Parent guide: one row per university and section, in three languages, each with its source.
drop table if exists public.parent_info;

create table public.parent_guides (
  university_id text not null references public.universities (id) on delete cascade,
  section text not null check (section in ('about', 'study', 'facilities', 'housing', 'safety',
    'health', 'money', 'attractions', 'community', 'family', 'visa')),
  body jsonb not null check (body ? 'uz' and body ? 'ru' and body ? 'en'),
  photos text[] not null default '{}',
  source_url text not null check (source_url ~ '^https?://'),
  updated_at timestamptz not null default now(),
  primary key (university_id, section)
);
create trigger parent_guides_updated_at before update on public.parent_guides
  for each row execute function public.set_updated_at();
alter table public.parent_guides enable row level security;
grant select on public.parent_guides to anon;
grant select, insert, update, delete on public.parent_guides to authenticated;
create policy "Anyone reads parent guides" on public.parent_guides
  for select to anon, authenticated using (true);
create policy "admins write parent guides" on public.parent_guides
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Facts read on the universities' official websites on 14 December 2026.
insert into public.parent_guides (university_id, section, source_url, body) values
('harvard', 'about', 'https://college.harvard.edu/about', '{
 "uz":"Harvard 1636-yilda ochilgan. Harvard College – katta tadqiqot universiteti ichidagi bakalavriat kolleji: talabalar gumanitar va tabiiy fanlarni keng oʻrganadi. Kollejda 7 103 talaba oʻqiydi, oʻqishni tugatish darajasi 98%.",
 "ru":"Гарвард открыт в 1636 году. Harvard College — бакалавриат внутри крупного исследовательского университета: студенты широко изучают гуманитарные и естественные науки. В колледже учатся 7 103 студента, доля выпускников — 98%.",
 "en":"Harvard opened in 1636. Harvard College is the undergraduate college inside a large research university, offering a broad liberal arts and sciences education. It has 7,103 students and a 98% graduation rate."}'),
('harvard', 'study', 'https://college.harvard.edu/academics', '{
 "uz":"Bir oʻqituvchiga 7 talaba toʻgʻri keladi, darslarning oʻrtacha hajmi – 10 kishi. Birinchi kursdan boshlab oʻqituvchi rahbarligida laboratoriyada tadqiqot qilish mumkin. Oʻqish ingliz tilida, shuning uchun ingliz tilini yaxshi bilish shart.",
 "ru":"На одного преподавателя приходится 7 студентов, медианный размер занятия — 10 человек. С первого курса можно заниматься исследованиями в лаборатории под руководством преподавателя. Обучение на английском, поэтому хорошее знание языка обязательно.",
 "en":"There are 7 students per faculty member and the median class size is 10. Students can do lab research with faculty mentors from the first year. Teaching is in English, so strong English is essential."}'),
('harvard', 'facilities', 'https://college.harvard.edu/about/campus', '{
 "uz":"Harvard kutubxonalari tarmogʻi dunyodagi eng katta universitet kutubxonasi kolleksiyasiga ega. 20 dan ortiq bino faqat ilmiy tadqiqot uchun ishlatiladi. Kampusda ikkita sport zali bor. Birinchi kurs talabalari asosan Annenberg Hall oshxonasida ovqatlanadi.",
 "ru":"Сеть библиотек Гарварда — крупнейшая университетская библиотечная коллекция в мире. Более двух десятков зданий используются только для научных исследований. В кампусе два спортзала. Первокурсники в основном питаются в столовой Annenberg Hall.",
 "en":"Harvard''s library network holds the largest university library collection in the world. More than two dozen buildings are used only for scientific research. The campus has two gyms. First-year students eat most meals in Annenberg Hall."}'),
('harvard', 'housing', 'https://college.harvard.edu/student-life/residential-life', '{
 "uz":"Birinchi kurs talabalari Harvard Yard yonidagi yotoqxonalarda, umumiy suite xonalarda yashaydi. Har bir kirish yoʻlagida 20–40 talaba va ularga qaraydigan katta talaba (proctor) bor. Ikkinchi kursdan boshlab talabalar 12 ta Housedan birida yashaydi, har birida 350–500 talaba. 2026–2027 yilda yotoqxona narxi 14 250 dollar, ovqat 8 942 dollar.",
 "ru":"Первокурсники живут в общежитиях рядом с Harvard Yard, в общих блоках (suite). В каждом подъезде 20–40 студентов и старший наставник (proctor). Со второго курса студенты живут в одном из 12 Houses, в каждом 350–500 студентов. В 2026–2027 году жильё стоит 14 250 долларов, питание — 8 942 доллара.",
 "en":"First-year students live in dorms with shared suites next to Harvard Yard. Each entryway has 20 to 40 students and a proctor. From the second year, students live in one of 12 Houses with 350 to 500 students each. In 2026–2027, housing costs $14,250 and food $8,942."}'),
('harvard', 'safety', 'https://college.harvard.edu/about/campus', '{
 "uz":"Kampusda Harvard universiteti politsiyasi (HUPD) ishlaydi. Kechasi kuzatib qoʻyish, kampus avtobusi, tungi eshikdan-eshikkacha xizmat, favqulodda telefonlar va yoritilgan yoʻlaklar bor. Ruhiy yordam liniyasi CAMHS Cares 24 soat ishlaydi: (617) 495-2042.",
 "ru":"В кампусе работает полиция Гарвардского университета (HUPD). Есть сопровождение пешком, кампусный шаттл, ночная доставка до двери, экстренные телефоны и освещённые дорожки. Круглосуточная линия психологической помощи CAMHS Cares: (617) 495-2042.",
 "en":"Harvard University Police (HUPD) is a full campus police force. There are walking escorts, a campus shuttle, a late-night door-to-door service, emergency phones and lit paths. The CAMHS Cares mental health line runs 24/7: (617) 495-2042."}'),
('harvard', 'health', 'https://college.harvard.edu/student-life/health-wellbeing', '{
 "uz":"Harvard University Health Services talabalar uchun koʻp tarmoqli klinika va shoshilinch yordam (Urgent Care) xizmatini koʻrsatadi. Psixolog bilan uchrashuvlar bepul va maxfiy. Tibbiy sugʻurta majburiy: 2026–2027 yilda 4 954 dollar, agar oilaning sugʻurtasi boʻlmasa.",
 "ru":"Harvard University Health Services — многопрофильная клиника для студентов с неотложной помощью (Urgent Care). Встречи с психологом бесплатны и конфиденциальны. Медицинская страховка обязательна: 4 954 доллара в 2026–2027 году, если нет семейной страховки.",
 "en":"Harvard University Health Services is a multi-specialty practice for students, with Urgent Care. Counselling sessions are free and confidential. Health insurance is required: $4,954 in 2026–2027 unless the student is covered by the family''s plan."}'),
('harvard', 'money', 'https://college.harvard.edu/financial-aid/how-aid-works', '{
 "uz":"2026–2027 yilda toʻliq narx (oʻqish, yotoqxona, ovqat va toʻlovlar) 91 634 dollar. Harvard xalqaro talabalarga ham amerikalik talabalar bilan bir xil yordam beradi va oilaning ehtiyojini 100% qoplaydi. Oila daromadi yiliga 100 000 dollar va undan kam boʻlsa, oʻqish odatda bepul.",
 "ru":"В 2026–2027 году полная стоимость (обучение, жильё, питание и сборы) — 91 634 доллара. Гарвард даёт иностранцам такую же помощь, как американцам, и покрывает 100% подтверждённой потребности семьи. При доходе семьи до 100 000 долларов в год обучение обычно бесплатно.",
 "en":"In 2026–2027 the billed cost (tuition, housing, food and fees) is $91,634. Harvard gives international students exactly the same aid as American students and meets 100% of demonstrated need. With a family income of $100,000 or less, it is typically free."}'),
('harvard', 'attractions', 'https://college.harvard.edu/about/campus', '{
 "uz":"Harvard Yard – birinchi kurs talabalari yashaydigan va oʻqiydigan tarixiy markaz. Widener kutubxonasi, Harvard sanʼat muzeylari va Arnold botanika bogʻi bor. Harvard Square doʻkonlar, kafe va teatrlarga boy. Bostonga jamoat transporti bilan, Cape Cod va Mainega avtobus yoki poyezdda borish mumkin.",
 "ru":"Harvard Yard — исторический центр, где живут и учатся первокурсники. Есть библиотека Widener, Гарвардские художественные музеи и дендрарий Арнольда. На Harvard Square много магазинов, кафе и театров. До Бостона — общественным транспортом, до Кейп-Кода и Мэна — на автобусе или поезде.",
 "en":"Harvard Yard is the historic hub where first-years live and study. There are Widener Library, the Harvard Art Museums and the Arnold Arboretum. Harvard Square has shops, cafés and theatres. Boston is a short transit ride away; Cape Cod and Maine are reachable by bus or train."}'),
('harvard', 'community', 'https://college.harvard.edu/student-life/health-wellbeing', '{
 "uz":"Harvard Islom jamiyati (Harvard Islamic Society) 1955-yilda tashkil etilgan va kampusdagi islomiy hayot markazi hisoblanadi. Universitetda 30 dan ortiq ruhoniy (chaplain) turli dinlardagi talabalarga yordam beradi.",
 "ru":"Исламское общество Гарварда (Harvard Islamic Society) основано в 1955 году и является центром исламской жизни в кампусе. Более тридцати капелланов поддерживают студентов разных вероисповеданий.",
 "en":"The Harvard Islamic Society was founded in 1955 as a hub for Islamic life on campus. More than thirty chaplains support students of different faiths."}'),

('mit', 'about', 'https://www.mit.edu/about/', '{
 "uz":"MIT 1861-yilda tashkil etilgan, 1916-yildan Kembrij shahrida joylashgan. Shiori – \"Mens et manus\" (\"aql va qoʻl\"). MIT bilan bogʻliq 106 Nobel mukofoti sovrindori bor. Kampus 168 akr maydonni egallaydi.",
 "ru":"MIT основан в 1861 году, с 1916 года находится в Кембридже. Девиз — «Mens et manus» («разум и рука»). С MIT связаны 106 нобелевских лауреатов. Кампус занимает 168 акров.",
 "en":"MIT was founded in 1861 and has been in Cambridge since 1916. Its motto is \"Mens et manus\" (mind and hand). It counts 106 Nobel laureates. The campus covers 168 acres."}'),
('mit', 'study', 'https://mitadmissions.org/discover/the-mit-education/', '{
 "uz":"MIT \"qilib oʻrganish\" usuliga tayanadi: talabalar real muammolarni amalda yechadi. Bir oʻqituvchiga 3 talaba toʻgʻri keladi. Hamma talabalar birinchi yili yoʻnalish tanlamay oʻqiydi va keyin mutaxassislikni tanlaydi.",
 "ru":"MIT учит через практику: студенты решают реальные задачи. На одного преподавателя приходится 3 студента. Все студенты первый год учатся без выбранной специальности и выбирают её позже.",
 "en":"MIT uses a learning-by-doing approach focused on real-world problems. There are 3 students per faculty and instructional staff member. All students start undeclared and choose a major after exploring in the first year."}'),
('mit', 'housing', 'https://housing.mit.edu/', '{
 "uz":"Bakalavrlar uchun Baker House, Maseeh Hall, Simmons Hall, East Campus kabi yotoqxonalar bor. McCormick Hall 2026-yil iyunida taʼmirga yopilishi kutilmoqda. Bir semestr uchun xona narxi taxminan 6 300–7 650 dollar. Baʼzi yotoqxonalarda ovqat rejasi majburiy, baʼzilarida talabalar oʻzi pishiradi.",
 "ru":"Для бакалавров есть общежития Baker House, Maseeh Hall, Simmons Hall, East Campus и другие. McCormick Hall, как ожидается, закроется на ремонт в июне 2026 года. Комната стоит примерно 6 300–7 650 долларов за семестр. В части общежитий план питания обязателен, в других студенты готовят сами.",
 "en":"Undergraduate residences include Baker House, Maseeh Hall, Simmons Hall, East Campus and others. McCormick Hall is expected to close for renovation in June 2026. A room costs about $6,300 to $7,650 per semester. Some halls require a meal plan; others are cook-for-yourself."}'),
('mit', 'safety', 'https://police.mit.edu/', '{
 "uz":"MIT politsiyasi kuniga 24 soat, yil davomida ishlaydi va shoshilinch tibbiy yordam ham koʻrsatadi. Favqulodda raqam: (617) 253-1212 yoki MIT telefonidan 100. Xalqaro talabalar ofisi (ISO) viza maqomi va AQShdagi hayotga moslashishda yordam beradi.",
 "ru":"Полиция MIT работает круглосуточно весь год и оказывает экстренную медицинскую помощь. Экстренный номер: (617) 253-1212 или 100 с телефона MIT. Офис иностранных студентов (ISO) помогает с визовым статусом и адаптацией в США.",
 "en":"MIT Police works 24/7 all year and provides emergency medical service. Emergency: (617) 253-1212, or 100 from any MIT phone. The International Students Office (ISO) helps with immigration status and adjusting to life in the US."}'),
('mit', 'health', 'https://health.mit.edu/my-mit/internationals', '{
 "uz":"MIT Health klinikasi kampusda joylashgan, shoshilinch yordam (Urgent Care) dam olish kunlari ham ishlaydi. Tibbiy maslahat telefon orqali kuniga 24 soat, yiliga 365 kun beriladi. 150 dan ortiq tilda tarjimon xizmati bor. Ruhiy salomatlik boʻyicha shoshilinch liniya: 617-253-2916.",
 "ru":"Клиника MIT Health находится в кампусе, неотложная помощь (Urgent Care) работает и в выходные. Медицинская консультация по телефону — 24 часа в сутки, 365 дней в году. Есть переводчики более чем на 150 языков. Срочная психологическая помощь: 617-253-2916.",
 "en":"MIT Health is on campus, with Urgent Care open at weekends too. Medical advice is available by phone 24 hours a day, 365 days a year. Interpreters cover more than 150 languages. Urgent mental health line: 617-253-2916."}'),
('mit', 'money', 'https://mitadmissions.org/afford/cost-aid-basics/access-affordability/', '{
 "uz":"2026–2027 yilda MITning toʻliq narxi 92 760 dollar. MIT qabulda oilaning moliyaviy holatiga qaramaydi va ehtiyojning 100% ini toʻrt yil davomida qoplaydi. Oila daromadi 100 000 dollardan kam boʻlsa, oila hech narsa toʻlamaydi. 2026-yil bitiruvchilarining 88% qarzsiz tugatgan.",
 "ru":"В 2026–2027 году полная стоимость MIT — 92 760 долларов. MIT не учитывает финансы семьи при приёме и покрывает 100% потребности все четыре года. При доходе семьи менее 100 000 долларов семья ничего не платит. 88% выпуска 2026 года закончили без долгов.",
 "en":"The full price of MIT in 2026–2027 is $92,760. MIT is need-blind and meets 100% of demonstrated need for all four years. Families earning under $100,000 are expected to pay nothing. 88% of the Class of 2026 graduated debt-free."}'),
('mit', 'attractions', 'https://www.mit.edu/about/', '{
 "uz":"Kampusda 60 dan ortiq ochiq sanʼat asari va 40 dan ortiq bogʻ va yashil maydon bor. MIT Kembrijda, Charlz daryosining narigi tomonida Bostonning Back Bay mahallasi joylashgan. MIT muzeylari va kutubxonalari hamma uchun ochiq.",
 "ru":"В кампусе более 60 произведений публичного искусства и более 40 садов и зелёных зон. MIT находится в Кембридже, через реку Чарльз от бостонского района Back Bay. Музеи и библиотеки MIT открыты для всех.",
 "en":"The campus has 60+ public works of art and 40+ gardens and green spaces. MIT sits in Cambridge, across the Charles River from Boston''s Back Bay. MIT''s museums and libraries are open to the public."}'),
('mit', 'community', 'https://mitadmissions.org/discover/life-culture/', '{
 "uz":"Bakalavrlar AQShning barcha 50 shtati va 100 dan ortiq davlatdan keladi. 2025–2026 yilda MITda 137 davlat vakillari oʻqigan. Bir nechta madaniy yotoqxonalar (affinity houses) bor.",
 "ru":"Бакалавры приезжают из всех 50 штатов и более чем 100 стран. В 2025–2026 году в MIT учились представители 137 стран. Есть несколько культурных общежитий (affinity houses).",
 "en":"Undergraduates come from all 50 states and more than 100 countries. In 2025–2026, 137 countries were represented at MIT. There are several cultural affinity houses."}'),
('mit', 'visa', 'https://iso.mit.edu/common-questions', '{
 "uz":"Xalqaro talabalar F-1 talaba vizasi bilan oʻqiydi. Viza uchun AQSh elchixonasi yoki konsulligiga murojaat qilinadi: AQSh ichida yangi F-1 viza olib boʻlmaydi. Hujjatlar boʻyicha MIT xalqaro talabalar ofisi (ISO) yordam beradi.",
 "ru":"Иностранные студенты учатся по студенческой визе F-1. Визу оформляют в посольстве или консульстве США: получить новую визу F-1 внутри США нельзя. С документами помогает офис иностранных студентов MIT (ISO).",
 "en":"International students study on an F-1 student visa. It is applied for at a US embassy or consulate: a new F-1 visa cannot be obtained inside the US. MIT''s International Students Office (ISO) helps with the documents."}'),

('oxford', 'about', 'https://www.ashmolean.org/about', '{
 "uz":"Oksford universiteti oʻz muzeylari bilan mashhur: Ashmolean – universitetning sanʼat va arxeologiya muzeyi – 1683-yilda tashkil etilgan. Bodleian kutubxonasi Yevropadagi eng qadimgi kutubxonalardan biri.",
 "ru":"Оксфордский университет известен своими музеями: Ашмолеан — университетский музей искусства и археологии — основан в 1683 году. Бодлианская библиотека — одна из старейших в Европе.",
 "en":"The University of Oxford is known for its museums: the Ashmolean, the university''s museum of art and archaeology, was founded in 1683. The Bodleian is one of the oldest libraries in Europe."}'),
('oxford', 'facilities', 'https://www.sport.ox.ac.uk/', '{
 "uz":"Bodleian kutubxonalari tizimiga markaziy kutubxonalar va har bir kollejning oʻz kutubxonasi kiradi. Oxford University Sport sport zali, basseyn, guruh mashgʻulotlari va kollejlararo musobaqalarni taklif qiladi; asosiy markaz Iffley Roadda.",
 "ru":"В систему Бодлианских библиотек входят центральные библиотеки, а у каждого колледжа есть своя. Oxford University Sport предлагает спортзал, бассейн, групповые занятия и межколледжные соревнования; главный центр — на Iffley Road.",
 "en":"The Bodleian Libraries include central libraries, and every college has its own library. Oxford University Sport offers a gym, swimming, group exercise classes and inter-college sport, based at the Iffley Road Sports Centre."}'),
('oxford', 'attractions', 'https://www.glam.ox.ac.uk/', '{
 "uz":"Universitetning oltita muzey va bogʻi bor: Ashmolean muzeyi, Bodleian kutubxonalari, Botanika bogʻi va Arboretum, Fan tarixi muzeyi, Tabiat tarixi muzeyi va Pitt Rivers muzeyi. Pitt Rivers, Tabiat tarixi va Fan tarixi muzeylariga kirish bepul.",
 "ru":"У университета шесть музеев и садов: музей Ашмолеан, Бодлианские библиотеки, Ботанический сад и дендрарий, Музей истории науки, Музей естественной истории и музей Питт-Риверса. Вход в музеи Питт-Риверса, естественной истории и истории науки бесплатный.",
 "en":"The university has six museums and gardens: the Ashmolean, the Bodleian Libraries, the Botanic Garden and Arboretum, the History of Science Museum, the Museum of Natural History and the Pitt Rivers Museum. Pitt Rivers, Natural History and History of Science are free to enter."}');
