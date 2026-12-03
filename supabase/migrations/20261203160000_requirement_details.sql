-- Minimum ACT score and the structured rules of a country or branch
-- (exams, English minimums, application portal and window).
alter table public.admission_requirements
  add column act_min integer,
  add column details jsonb;
