-- Student tools: parent letter info, community checks, admission stories,
-- interview practice, story finder, ambassadors.

create or replace function public.sp_status_default() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not (select public.is_admin()) then new.status := 'pending'; end if;
  return new;
end;
$$;

/* 1. Parent letter: what admins wrote about each university (Uzbek, plain text). */
create table public.parent_info (
  university_id text primary key references public.universities (id) on delete cascade,
  covered text check (char_length(covered) <= 1500),
  housing text check (char_length(housing) <= 1500),
  safety text check (char_length(safety) <= 1500),
  source_url text,
  updated_at timestamptz not null default now()
);
create trigger parent_info_updated_at before update on public.parent_info
  for each row execute function public.set_updated_at();
alter table public.parent_info enable row level security;
grant select on public.parent_info to anon;
grant select, insert, update, delete on public.parent_info to authenticated;
create policy "Anyone reads parent info" on public.parent_info
  for select to anon, authenticated using (true);
create policy "admins write parent info" on public.parent_info
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

/* 2. Community checks of deadlines and requirements. */
create table public.fact_checks (
  id uuid primary key default gen_random_uuid(),
  university_id text not null references public.universities (id) on delete cascade,
  topic text not null check (topic in ('deadlines', 'requirements')),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  verdict text not null check (verdict in ('confirm', 'changed')),
  new_value text check (char_length(new_value) <= 1000),
  source_url text check (char_length(source_url) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  check (verdict = 'confirm' or (new_value is not null and source_url is not null))
);
create index fact_checks_uni_idx on public.fact_checks (university_id, topic);

create or replace function public.fact_check_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- A confirmation counts at once; a reported change waits for an admin.
  new.status := case when new.verdict = 'confirm' then 'approved' else 'pending' end;
  return new;
end;
$$;
create trigger fact_checks_status before insert on public.fact_checks
  for each row execute function public.fact_check_status();

alter table public.fact_checks enable row level security;
grant select, insert, update, delete on public.fact_checks to authenticated;
create policy "users add checks" on public.fact_checks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users and admins read checks" on public.fact_checks
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins review checks" on public.fact_checks
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete checks" on public.fact_checks
  for delete to authenticated using ((select public.is_admin()));

create or replace function public.fact_check_summary(p_university text)
returns table (topic text, last_confirmed timestamptz, people bigint)
language sql stable security definer set search_path = '' as $$
  select c.topic, max(c.created_at), count(distinct c.user_id)
  from public.fact_checks c
  where c.university_id = p_university and c.status = 'approved'
  group by c.topic;
$$;
grant execute on function public.fact_check_summary(text) to anon, authenticated;

/* 3. Anonymous admission stories. */
create table public.admission_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  country_code text not null references public.countries (code) on update cascade,
  university_id text references public.universities (id) on delete set null,
  university_name text not null check (char_length(university_name) between 2 and 200),
  year smallint not null check (year between 2000 and 2100),
  gpa numeric check (gpa is null or gpa between 0 and 5),
  ielts numeric check (ielts is null or ielts between 0 and 9),
  sat smallint check (sat is null or sat between 400 and 1600),
  activities text check (char_length(activities) <= 1000),
  result text not null check (result in ('admitted', 'rejected', 'waitlisted')),
  scholarship text check (char_length(scholarship) <= 200),
  advice text check (char_length(advice) <= 1500),
  consent boolean not null check (consent),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index admission_stories_uni_idx on public.admission_stories (university_id) where status = 'approved';
create trigger admission_stories_status before insert on public.admission_stories
  for each row execute function public.sp_status_default();
alter table public.admission_stories enable row level security;
grant select, insert, update, delete on public.admission_stories to authenticated;
create policy "users add stories" on public.admission_stories
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users and admins read stories" on public.admission_stories
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins review stories" on public.admission_stories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owners and admins delete stories" on public.admission_stories
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Published stories, without who wrote them.
create or replace function public.published_stories(p_university text default null, p_country text default null)
returns table (id uuid, country_code text, university_id text, university_name text, year smallint,
  gpa numeric, ielts numeric, sat smallint, activities text, result text, scholarship text, advice text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.country_code, s.university_id, s.university_name, s.year, s.gpa, s.ielts, s.sat,
    s.activities, s.result, s.scholarship, s.advice
  from public.admission_stories s
  where s.status = 'approved'
    and (p_university is null or s.university_id = p_university)
    and (p_country is null or s.country_code = p_country)
  order by s.year desc, s.created_at desc
  limit 200;
$$;
grant execute on function public.published_stories(text, text) to anon, authenticated;

/* 5. Interview practice. */
create table public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  program text not null check (program in ('fulbright', 'chevening', 'gks', 'daad')),
  question text not null check (char_length(question) between 5 and 500),
  position smallint not null default 0,
  updated_at timestamptz not null default now()
);
create trigger interview_questions_updated_at before update on public.interview_questions
  for each row execute function public.set_updated_at();
alter table public.interview_questions enable row level security;
grant select on public.interview_questions to anon;
grant select, insert, update, delete on public.interview_questions to authenticated;
create policy "Anyone reads interview questions" on public.interview_questions
  for select to anon, authenticated using (true);
create policy "admins write interview questions" on public.interview_questions
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.interview_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  program text not null,
  question text not null,
  answer text not null check (char_length(answer) <= 6000),
  seconds integer not null default 0 check (seconds >= 0),
  checks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index interview_attempts_user_idx on public.interview_attempts (user_id, created_at desc);
alter table public.interview_attempts enable row level security;
revoke all on public.interview_attempts from anon;
grant select, insert, delete on public.interview_attempts to authenticated;
create policy "own attempts" on public.interview_attempts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

/* 6. Story finder. */
create table public.story_questions (
  id uuid primary key default gen_random_uuid(),
  theme text not null check (theme in ('challenge', 'family', 'community', 'curiosity', 'identity', 'leadership')),
  question jsonb not null,
  position smallint not null default 0,
  updated_at timestamptz not null default now()
);
create trigger story_questions_updated_at before update on public.story_questions
  for each row execute function public.set_updated_at();
alter table public.story_questions enable row level security;
grant select on public.story_questions to anon;
grant select, insert, update, delete on public.story_questions to authenticated;
create policy "Anyone reads story questions" on public.story_questions
  for select to anon, authenticated using (true);
create policy "admins write story questions" on public.story_questions
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create table public.story_drafts (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger story_drafts_updated_at before update on public.story_drafts
  for each row execute function public.set_updated_at();
alter table public.story_drafts enable row level security;
revoke all on public.story_drafts from anon;
grant select, insert, update, delete on public.story_drafts to authenticated;
create policy "own story draft" on public.story_drafts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

/* 7. Ambassadors. */
create table public.ambassadors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 2 and 40),
  region text not null check (char_length(region) between 2 and 60),
  district text not null check (char_length(district) between 2 and 80),
  contact text not null check (char_length(contact) between 3 and 120),
  motivation text not null check (char_length(motivation) between 10 and 1500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create trigger ambassadors_status before insert on public.ambassadors
  for each row execute function public.sp_status_default();
alter table public.ambassadors enable row level security;
grant select, insert, update, delete on public.ambassadors to authenticated;
create policy "users apply" on public.ambassadors
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users and admins read applications" on public.ambassadors
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins review applications" on public.ambassadors
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owners and admins delete applications" on public.ambassadors
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create table public.ambassador_updates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 10 and 1500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create trigger ambassador_updates_status before insert on public.ambassador_updates
  for each row execute function public.sp_status_default();
alter table public.ambassador_updates enable row level security;
grant select, insert, update, delete on public.ambassador_updates to authenticated;
create policy "approved ambassadors post updates" on public.ambassador_updates
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ambassadors a where a.user_id = (select auth.uid()) and a.status = 'approved'));
create policy "users and admins read updates" on public.ambassador_updates
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins review updates" on public.ambassador_updates
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owners and admins delete updates" on public.ambassador_updates
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Public list: first name and place only.
create or replace function public.ambassador_list()
returns table (id uuid, first_name text, region text, district text, approved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.id, a.first_name, a.region, a.district, a.approved_at
  from public.ambassadors a where a.status = 'approved'
  order by a.region, a.district, a.first_name;
$$;
create or replace function public.ambassador_news()
returns table (id uuid, first_name text, region text, district text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select u.id, a.first_name, a.region, a.district, u.body, u.created_at
  from public.ambassador_updates u
  join public.ambassadors a on a.user_id = u.user_id and a.status = 'approved'
  where u.status = 'approved'
  order by u.created_at desc limit 100;
$$;
grant execute on function public.ambassador_list() to anon, authenticated;
grant execute on function public.ambassador_news() to anon, authenticated;

/* Seed: interview questions (asked in English) and story questions. */
insert into public.interview_questions (program, position, question) values
('fulbright', 1, 'Tell us about yourself and your academic background.'),
('fulbright', 2, 'Why do you want to study in the United States?'),
('fulbright', 3, 'Why did you choose this field and these universities?'),
('fulbright', 4, 'How will your studies help Uzbekistan when you return?'),
('fulbright', 5, 'How would you share Uzbek culture with Americans?'),
('fulbright', 6, 'Describe a challenge you faced and how you overcame it.'),
('fulbright', 7, 'What will you do if you are not selected this year?'),
('chevening', 1, 'Why do you want to study in the United Kingdom?'),
('chevening', 2, 'Give an example of when you showed leadership.'),
('chevening', 3, 'How will you build and use your Chevening network?'),
('chevening', 4, 'Where do you see yourself in five to ten years?'),
('chevening', 5, 'Why did you choose these three courses?'),
('chevening', 6, 'Tell us about a time you influenced someone without authority.'),
('chevening', 7, 'What is a big challenge in your sector in Uzbekistan, and how would you address it?'),
('gks', 1, 'Why do you want to study in Korea?'),
('gks', 2, 'What do you know about Korean culture and society?'),
('gks', 3, 'Why did you choose this university and major?'),
('gks', 4, 'How will you study Korean during the language year?'),
('gks', 5, 'How will your studies in Korea help relations between Korea and Uzbekistan?'),
('gks', 6, 'Describe your study plan and your plans after graduation.'),
('daad', 1, 'Why do you want to study in Germany?'),
('daad', 2, 'Why this programme and this university?'),
('daad', 3, 'How does this programme fit your previous studies and work?'),
('daad', 4, 'What will you do after your studies, and how does it help your home country?'),
('daad', 5, 'How will you prepare for life and study in Germany?'),
('daad', 6, 'Describe your research or project idea.');

insert into public.story_questions (theme, position, question) values
('challenge', 1, '{"uz":"Hayotingizdagi eng qiyin vaziyat qaysi boʻlgan?","ru":"Какая ситуация в вашей жизни была самой трудной?","en":"What was the hardest situation in your life?"}'),
('challenge', 2, '{"uz":"Oʻsha vaziyatda aniq nima qildingiz?","ru":"Что именно вы сделали в той ситуации?","en":"What exactly did you do in that situation?"}'),
('challenge', 3, '{"uz":"Biror marta yiqilib, qayta turgan paytingizni eslang. Nimani oʻrgandingiz?","ru":"Вспомните, как вы упали и снова поднялись. Чему научились?","en":"Recall a time you failed and got back up. What did you learn?"}'),
('family', 4, '{"uz":"Oilangizdagi qaysi odat yoki qadriyat sizni shakllantirgan?","ru":"Какая семейная традиция или ценность сформировала вас?","en":"Which family habit or value shaped you?"}'),
('family', 5, '{"uz":"Oilangiz uchun qilgan, hech kim bilmaydigan bir ishingiz bormi?","ru":"Есть ли дело, которое вы делаете для семьи и о котором никто не знает?","en":"Is there something you do for your family that nobody notices?"}'),
('community', 6, '{"uz":"Mahallangiz yoki tumaningizda nimani oʻzgartirgan boʻlardingiz?","ru":"Что бы вы изменили в своей махалле или районе?","en":"What would you change in your mahalla or district?"}'),
('community', 7, '{"uz":"Boshqalarga yordam bergan bir holatni batafsil yozing.","ru":"Подробно опишите случай, когда вы помогли другим.","en":"Describe in detail a time you helped others."}'),
('curiosity', 8, '{"uz":"Qaysi mavzu haqida soatlab oʻqisangiz ham charchamaysiz?","ru":"О какой теме вы можете читать часами?","en":"Which topic could you read about for hours?"}'),
('curiosity', 9, '{"uz":"Oʻzingiz mustaqil oʻrgangan bir narsa haqida yozing.","ru":"Напишите о том, чему вы научились сами.","en":"Write about something you taught yourself."}'),
('curiosity', 10, '{"uz":"Qaysi savolga hali ham javob izlayapsiz?","ru":"На какой вопрос вы до сих пор ищете ответ?","en":"Which question are you still trying to answer?"}'),
('identity', 11, '{"uz":"Sizni boshqalardan ajratib turadigan bir xususiyat nima?","ru":"Какая черта отличает вас от других?","en":"What one trait sets you apart from others?"}'),
('identity', 12, '{"uz":"Oʻzbekistonning qaysi jihati bilan faxrlanasiz va nega?","ru":"Чем в Узбекистане вы гордитесь и почему?","en":"What about Uzbekistan makes you proud, and why?"}'),
('leadership', 13, '{"uz":"Biror ishni oʻzingiz boshlagan yoki tashkil qilgan paytni yozing.","ru":"Опишите, когда вы что-то начали или организовали сами.","en":"Describe a time you started or organised something yourself."}'),
('leadership', 14, '{"uz":"Jamoada kelishmovchilik boʻlganda nima qildingiz?","ru":"Что вы сделали, когда в команде возник конфликт?","en":"What did you do when your team disagreed?"}'),
('leadership', 15, '{"uz":"10 yildan keyin qanday odam boʻlishni xohlaysiz?","ru":"Каким человеком вы хотите быть через 10 лет?","en":"Who do you want to be in 10 years?"}');
