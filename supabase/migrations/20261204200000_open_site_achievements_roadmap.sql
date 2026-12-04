-- 1. The site is open without an account: guests read the public tables.
do $$
declare
  t text;
  f regprocedure;
begin
  foreach t in array array[
    'data_sources', 'exchange_rates', 'countries', 'cities', 'fields',
    'professions', 'profession_fields', 'universities', 'faculties', 'programs',
    'passing_scores', 'admission_requirements', 'scholarships', 'university_scholarships',
    'preparation_steps'
  ] loop
    execute format('grant select on public.%I to anon', t);
    execute format('drop policy if exists "guests read" on public.%I', t);
    execute format('create policy "guests read" on public.%I for select to anon using (true)', t);
  end loop;
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('search_university_names', 'search_programs', 'university_filter_options',
        'site_stats', 'sp_normalize', 'checker_rows', 'field_overview', 'browse_universities')
  loop
    execute format('grant execute on function %s to anon', f);
  end loop;
end;
$$;
grant select on public.checker_pairs to anon;

-- 2. Achievements: each user sees and edits only their own.
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in
    ('sat', 'act', 'ielts', 'toefl', 'duolingo', 'national_cert', 'gpa', 'dtm', 'olympiad', 'other')),
  score numeric check (score is null or score >= 0),
  subject text check (subject is null or char_length(subject) <= 120),
  level text check (level is null or char_length(level) <= 40),
  place smallint check (place is null or place between 1 and 10),
  title text check (title is null or char_length(title) <= 160),
  taken_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index achievements_user_idx on public.achievements (user_id);
create trigger achievements_updated_at before update on public.achievements
  for each row execute function public.set_updated_at();

alter table public.achievements enable row level security;
revoke all on public.achievements from anon;
grant select, insert, update, delete on public.achievements to authenticated;
create policy "Users read their own achievements" on public.achievements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their own achievements" on public.achievements
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update their own achievements" on public.achievements
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their own achievements" on public.achievements
  for delete to authenticated using (user_id = (select auth.uid()));

-- 3. Preparation roadmap: grade by grade, abroad and in Uzbekistan. Admins edit it.
create table public.roadmap_steps (
  id uuid primary key default gen_random_uuid(),
  track text not null check (track in ('abroad', 'uzbekistan')),
  stage text not null check (stage in ('grade8', 'grade9', 'grade10', 'grade11', 'late')),
  position smallint not null default 0,
  title jsonb not null,
  body jsonb not null,
  source_url text,
  updated_at timestamptz not null default now()
);
create index roadmap_steps_order_idx on public.roadmap_steps (track, stage, position);
create trigger roadmap_steps_updated_at before update on public.roadmap_steps
  for each row execute function public.set_updated_at();

alter table public.roadmap_steps enable row level security;
grant select on public.roadmap_steps to anon;
grant select, insert, update, delete on public.roadmap_steps to authenticated;
create policy "Anyone reads the roadmap" on public.roadmap_steps
  for select to anon, authenticated using (true);
create policy "admins insert" on public.roadmap_steps
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins update" on public.roadmap_steps
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete" on public.roadmap_steps
  for delete to authenticated using ((select public.is_admin()));

insert into public.roadmap_steps (track, stage, position, title, body, source_url) values
-- Uzbekistan
('uzbekistan', 'grade8', 1,
 '{"uz":"Yoʻnalish va DTM fanlarini tanlang","ru":"Выберите направление и предметы DTM","en":"Choose a field and your DTM subjects"}',
 '{"uz":"DTM testi 3 ta majburiy fan (ona tili, matematika, Oʻzbekiston tarixi) va yoʻnalishga qarab 2 ta asosiy fandan iborat. Qaysi yoʻnalishga qaysi fanlar kerakligini hozirdan bilib, shu 2 fanga koʻproq vaqt ajrating.","ru":"Тест DTM состоит из 3 обязательных предметов (родной язык, математика, история Узбекистана) и 2 профильных предметов по направлению. Узнайте профильные предметы заранее и уделяйте им больше времени.","en":"The DTM test has 3 compulsory subjects (native language, mathematics, history of Uzbekistan) and 2 main subjects set by the field. Find out the main subjects for your field now and give them more time."}',
 'https://uzbmb.uz'),
('uzbekistan', 'grade9', 1,
 '{"uz":"Olimpiadalarda qatnashing","ru":"Участвуйте в олимпиадах","en":"Take part in olympiads"}',
 '{"uz":"Fan olimpiadalari maktab, tuman, viloyat va respublika bosqichlarida oʻtadi. Respublika va xalqaro olimpiada gʻoliblariga qabulda imtiyozlar beriladi.","ru":"Предметные олимпиады проходят на школьном, районном, областном и республиканском этапах. Победители республиканских и международных олимпиад получают льготы при поступлении.","en":"Subject olympiads run at school, district, region and national level. National and international winners get admission benefits."}',
 null),
('uzbekistan', 'grade10', 1,
 '{"uz":"Milliy sertifikat va til sertifikati","ru":"Национальный сертификат и языковой сертификат","en":"National certificate and language certificate"}',
 '{"uz":"Asosiy fandan Milliy sertifikat oling: A+ yoki A daraja qabulda shu fandan maksimal ball sifatida hisoblanadi. Chet tili fani boʻlsa, IELTS yoki CEFR sertifikati ham shunday hisoblanadi. Sertifikatni muddati tugamasdan qabulgacha olish kerak.","ru":"Получите Национальный сертификат по профильному предмету: уровень A+ или A засчитывается при поступлении как максимальный балл по этому предмету. Для иностранного языка так же засчитывается IELTS или сертификат CEFR. Сертификат должен быть действителен на момент поступления.","en":"Get a National certificate in a main subject: an A+ or A grade counts as the maximum score for that subject at admission. For a foreign language subject, IELTS or a CEFR certificate counts the same way. It must still be valid when you apply."}',
 'https://uzbmb.uz'),
('uzbekistan', 'grade11', 1,
 '{"uz":"DTM sinov testlari","ru":"Пробные тесты DTM","en":"DTM practice tests"}',
 '{"uz":"Kuzdan boshlab har oy DTM formatidagi sinov testini ishlang va ballingizni tanlagan universitetning oʻtgan yilgi oʻtish ballari bilan solishtiring.","ru":"С осени каждый месяц решайте пробный тест в формате DTM и сравнивайте балл с проходными баллами выбранного вуза за прошлый год.","en":"From autumn, take a DTM-format practice test every month and compare your score with last year''s passing scores of the university you want."}',
 null),
('uzbekistan', 'grade11', 2,
 '{"uz":"Hujjatlar va roʻyxatdan oʻtish","ru":"Документы и регистрация","en":"Documents and registration"}',
 '{"uz":"Pasport, attestat (yoki maʼlumotnoma), rasm va sertifikatlarni tayyorlang. Ariza my.uzbmb.uz orqali odatda yozda topshiriladi, test yoz oxirida boʻladi. Aniq sanalarni DTM eʼlon qiladi.","ru":"Подготовьте паспорт, аттестат (или справку), фото и сертификаты. Заявление подаётся через my.uzbmb.uz обычно летом, тест проходит в конце лета. Точные даты объявляет DTM.","en":"Prepare your passport, school certificate (or a reference), photo and certificates. Applications go through my.uzbmb.uz, usually in summer, and the test is in late summer. DTM announces the exact dates."}',
 'https://my.uzbmb.uz'),
('uzbekistan', 'late', 1,
 '{"uz":"Xalqaro filiallar va keyingi yil","ru":"Международные филиалы и следующий год","en":"International branches and next year"}',
 '{"uz":"DTMdan oʻta olmasangiz, Toshkentdagi xalqaro universitet filiallari oʻz imtihonlarini oʻtkazadi va ularning muddatlari boshqacha. Yoki bir yil tayyorlanib, keyingi yili qayta topshiring.","ru":"Если не прошли по DTM, международные филиалы в Ташкенте проводят свои экзамены в другие сроки. Или подготовьтесь за год и поступайте снова.","en":"If DTM does not work out, international branch universities in Tashkent run their own exams on other dates. Or prepare for a year and apply again."}',
 null),
-- Abroad
('abroad', 'grade8', 1,
 '{"uz":"Ingliz tili poydevori","ru":"Основа английского языка","en":"Build your English"}',
 '{"uz":"Chet elda oʻqish uchun ingliz tili asosiy shart. Har kuni oʻqish, tinglash va yozishni mashq qiling, B1 darajaga chiqishni maqsad qiling.","ru":"Английский — главное условие учёбы за рубежом. Ежедневно тренируйте чтение, аудирование и письмо, цель — уровень B1.","en":"English is the key requirement for studying abroad. Practise reading, listening and writing every day and aim for B1."}',
 null),
('abroad', 'grade9', 1,
 '{"uz":"Baholar va faoliyat","ru":"Оценки и активности","en":"Grades and activities"}',
 '{"uz":"Koʻp xorijiy universitetlar 9–11-sinf baholarini koʻradi, shuning uchun bahoni barqaror yuqori ushlang. Toʻgarak, volontyorlik, loyiha yoki olimpiada kabi 1–2 ta faoliyatni tanlab, uzoq davom ettiring.","ru":"Многие зарубежные вузы смотрят оценки за 9–11 классы, поэтому держите их стабильно высокими. Выберите 1–2 занятия (кружок, волонтёрство, проект, олимпиада) и занимайтесь ими долго.","en":"Many universities abroad look at grades 9 to 11, so keep them consistently high. Pick 1 or 2 activities (a club, volunteering, a project, olympiads) and stick with them."}',
 null),
('abroad', 'grade10', 1,
 '{"uz":"IELTS va SAT","ru":"IELTS и SAT","en":"IELTS and SAT"}',
 '{"uz":"IELTS natijasi 2 yil amal qiladi, shuning uchun 10-sinf oxiri yoki 11-sinf boshida topshirish qulay. AQShga topshirsangiz, SAT yiliga bir necha marta oʻtadi: birinchi urinishni 10-sinfda qiling, qayta topshirishga vaqt qoladi.","ru":"Результат IELTS действует 2 года, поэтому удобно сдавать в конце 10 или начале 11 класса. Для США SAT проводится несколько раз в год: первая попытка в 10 классе оставляет время на пересдачу.","en":"An IELTS result is valid for 2 years, so the end of grade 10 or the start of grade 11 works well. For the US, the SAT runs several times a year: a first attempt in grade 10 leaves time to retake it."}',
 'https://www.ielts.org'),
('abroad', 'grade10', 2,
 '{"uz":"Universitet va grantlarni tanlang","ru":"Выберите вузы и стипендии","en":"Shortlist universities and scholarships"}',
 '{"uz":"8–12 ta universitet roʻyxatini tuzing: talablar, narx, grantlar va muddatlarni rasmiy saytlardan yozib oling.","ru":"Составьте список из 8–12 вузов: выпишите требования, стоимость, стипендии и сроки с официальных сайтов.","en":"Make a list of 8 to 12 universities and note their requirements, costs, scholarships and deadlines from the official websites."}',
 null),
('abroad', 'grade11', 1,
 '{"uz":"Insho va tavsiyanomalar","ru":"Эссе и рекомендации","en":"Essays and recommendations"}',
 '{"uz":"Sentabr–oktabrda motivatsion xat va insholarni yozing, 2–3 oʻqituvchidan tavsiyanoma soʻrang, attestat va baholarni ingliz tiliga tarjima qildiring.","ru":"В сентябре–октябре напишите мотивационное письмо и эссе, попросите рекомендации у 2–3 учителей, переведите табель на английский.","en":"In September and October, write your motivation letter and essays, ask 2 or 3 teachers for recommendations, and get your grades translated into English."}',
 null),
('abroad', 'grade11', 2,
 '{"uz":"Muddatlar","ru":"Сроки","en":"Deadlines"}',
 '{"uz":"AQShda erta muddat odatda 1-noyabr, asosiysi 1–15-yanvar. Buyuk Britaniyada UCAS muddati yanvar oxirida (Oksford, Kembrij va tibbiyot uchun 15-oktabr). Yevropa va Osiyoda muddatlar odatda bahorda. Har bir universitetning rasmiy saytida tekshiring.","ru":"В США ранний срок обычно 1 ноября, основной — 1–15 января. В Великобритании срок UCAS в конце января (для Оксфорда, Кембриджа и медицины — 15 октября). В Европе и Азии сроки обычно весной. Проверяйте на сайте каждого вуза.","en":"In the US, early deadlines are usually 1 November and regular ones 1 to 15 January. In the UK, the UCAS deadline is in late January (15 October for Oxford, Cambridge and medicine). In Europe and Asia deadlines are usually in spring. Check each university''s website."}',
 'https://www.ucas.com'),
('abroad', 'late', 1,
 '{"uz":"Foundation va pathway dasturlari","ru":"Foundation и pathway-программы","en":"Foundation and pathway programmes"}',
 '{"uz":"Maktab 11 yillik boʻlgani uchun Buyuk Britaniya va baʼzi boshqa davlatlar 1 yillik foundation dasturini talab qilishi mumkin. Bu dastur kech qolganlar uchun ham yoʻl: undan keyin bakalavriatga oʻtiladi.","ru":"Поскольку школа 11-летняя, Великобритания и некоторые другие страны могут требовать годовую foundation-программу. Это и путь для опоздавших: после неё переходят на бакалавриат.","en":"Because school here lasts 11 years, the UK and some other countries may ask for a 1-year foundation programme. It is also a route if you are late: you move on to the bachelor''s afterwards."}',
 null),
('abroad', 'late', 2,
 '{"uz":"Gap year va keyingi qabul","ru":"Gap year и следующий набор","en":"Gap year and later intakes"}',
 '{"uz":"Bir yil IELTS/SAT natijasini oshirishga va hujjatlarni yaxshilashga sarflab, keyingi yili topshiring. Baʼzi davlatlarda (Germaniya, Koreya, Malayziya va boshqalar) bahorgi qabul ham bor.","ru":"Потратьте год на улучшение IELTS/SAT и документов и подайте на следующий год. В некоторых странах (Германия, Корея, Малайзия и др.) есть и весенний набор.","en":"Use a year to raise your IELTS or SAT and improve your application, then apply next year. Some countries (Germany, Korea, Malaysia and others) also have a spring intake."}',
 null),
('abroad', 'late', 3,
 '{"uz":"Avval Oʻzbekistonda oʻqish","ru":"Сначала учёба в Узбекистане","en":"Study in Uzbekistan first"}',
 '{"uz":"Oʻzbekistondagi universitet yoki xalqaro filialda oʻqishni boshlab, 1–2 yildan keyin chet elga transfer qilish yoki bakalavrdan keyin magistraturaga topshirish mumkin.","ru":"Можно начать учёбу в вузе или международном филиале в Узбекистане и через 1–2 года перевестись за рубеж или поступить туда в магистратуру после бакалавриата.","en":"You can start at a university or an international branch in Uzbekistan and transfer abroad after 1 or 2 years, or go abroad for a master''s after your bachelor''s."}',
 null);
