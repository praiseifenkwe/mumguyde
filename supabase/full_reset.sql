-- ═════════════════════════════════════════════════════════════════════════════
-- MumGuide — Full Database Reset + Migration
-- Paste this entire file into the Supabase Dashboard SQL Editor and run once.
--
-- WARNING: This wipes the ENTIRE public schema first — every table, view, and
-- function currently in this database, regardless of name, is dropped. Only
-- use this on a Supabase project you're OK fully resetting.
-- ═════════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────────────
-- STEP 0 — Wipe everything
-- ─────────────────────────────────────────────────────────────────────────────
drop schema public cascade;
create schema public;
grant all on schema public to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;


-- ─────────────────────────────────────────────────────────────────────────────
-- 001_create_tables.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- USERS (extends Supabase auth.users)
create table public.users (
  id                  uuid primary key references auth.users(id) on delete cascade,
  email               text not null,
  language            text not null default 'en' check (language in ('en','yo','ig','ha')),
  status              text not null check (status in ('pregnant','delivered')),
  due_date            date,
  baby_dob            date,
  onboarding_complete boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- PREGNANCY CONTENT (reference: 40 weeks × 4 languages)
create table public.pregnancy_content (
  id               bigserial primary key,
  week             smallint not null check (week between 1 and 40),
  language         text not null check (language in ('en','yo','ig','ha')),
  baby_development text not null,
  mother_actions   text not null,
  nutrition_tip    text,
  exercise_tip     text,
  common_symptoms  text,
  unique(week, language)
);

-- DANGER SIGNS (reference: 4 categories × 4 languages)
create table public.danger_signs (
  id         bigserial primary key,
  category   text not null check (category in ('pregnancy','labour','postpartum','newborn')),
  language   text not null check (language in ('en','yo','ig','ha')),
  sign       text not null,
  action     text not null
);

-- ANTENATAL SCHEDULE (reference: 8 contacts × 4 languages)
create table public.antenatal_schedule (
  id               bigserial primary key,
  contact_number   smallint not null check (contact_number between 1 and 8),
  gestational_week smallint not null,
  language         text not null check (language in ('en','yo','ig','ha')),
  what_happens     text not null,
  tests_due        text,
  unique(contact_number, language)
);

-- VACCINE SCHEDULE — NPHCDA (reference: 8+ age points × 4 languages)
create table public.vaccine_schedule (
  id                 bigserial primary key,
  age_label          text not null,
  age_in_days        integer not null,
  language           text not null check (language in ('en','yo','ig','ha')),
  vaccines           text[] not null,
  diseases_prevented text[],
  is_free            boolean not null default true,
  unique(age_label, language)
);

-- VACCINE HISTORY (per user — tracks what has been given)
create table public.vaccine_history (
  id              bigserial primary key,
  user_id         uuid not null references public.users(id) on delete cascade,
  age_label       text not null,
  administered_at date not null,
  notes           text,
  created_at      timestamptz not null default now()
);

-- PUSH TOKENS
create table public.push_tokens (
  id         bigserial primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  token      text not null unique,
  platform   text not null check (platform in ('ios','android')),
  created_at timestamptz not null default now()
);

-- NOTIFICATIONS LOG
create table public.notifications_log (
  id         bigserial primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  type       text not null,
  sent_at    timestamptz not null default now()
);

-- Auto-update updated_at on users
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at
  before update on public.users
  for each row execute procedure public.handle_updated_at();


-- ─────────────────────────────────────────────────────────────────────────────
-- 002_enable_rls.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.pregnancy_content enable row level security;
alter table public.danger_signs enable row level security;
alter table public.antenatal_schedule enable row level security;
alter table public.vaccine_schedule enable row level security;
alter table public.vaccine_history enable row level security;
alter table public.push_tokens enable row level security;
alter table public.notifications_log enable row level security;

-- ── users: own row only ────────────────────────────────────────────────────
create policy "Users can view own profile"
  on public.users for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert own profile"
  on public.users for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update own profile"
  on public.users for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ── Reference tables: authenticated read ───────────────────────────────────
create policy "Authenticated read pregnancy_content"
  on public.pregnancy_content for select
  to authenticated using (true);

create policy "Authenticated read danger_signs"
  on public.danger_signs for select
  to authenticated using (true);

create policy "Authenticated read antenatal_schedule"
  on public.antenatal_schedule for select
  to authenticated using (true);

create policy "Authenticated read vaccine_schedule"
  on public.vaccine_schedule for select
  to authenticated using (true);

-- ── vaccine_history: own records only ─────────────────────────────────────
create policy "Users can read own vaccine history"
  on public.vaccine_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own vaccine history"
  on public.vaccine_history for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own vaccine history"
  on public.vaccine_history for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ── push_tokens: own tokens only ──────────────────────────────────────────
create policy "Users manage own push tokens"
  on public.push_tokens for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ── notifications_log: read-only for users; writes via service role only ──
create policy "Users can read own notification log"
  on public.notifications_log for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Note: service_role key bypasses RLS — used by backend for notification writes


-- ─────────────────────────────────────────────────────────────────────────────
-- 003_add_content_tables.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Baby developmental milestones ────────────────────────────────────────────
create table public.baby_milestones (
  id               bigserial primary key,
  age_in_months    integer not null,
  language         text not null check (language in ('en','yo','ig','ha')),
  motor_skills     text not null,
  social_skills    text not null,
  communication    text not null,
  what_to_do       text not null,
  red_flags        text,
  unique(age_in_months, language)
);

-- ─── General health content (breastfeeding, labour, newborn care, etc.) ───────
create table public.health_content (
  id           bigserial primary key,
  category     text not null check (category in (
                 'breastfeeding','newborn_care','postpartum_recovery',
                 'labour','complementary_feeding','family_planning',
                 'traditional_practices'
               )),
  subcategory  text not null,
  language     text not null check (language in ('en','yo','ig','ha')),
  title        text not null,
  body         text not null,
  sort_order   integer not null default 0,
  unique(category, subcategory, language)
);

-- ─── Postnatal visit schedule ──────────────────────────────────────────────────
create table public.postnatal_schedule (
  id               bigserial primary key,
  visit_number     smallint not null,
  timing           text not null,
  timing_in_hours  integer not null,
  language         text not null check (language in ('en','yo','ig','ha')),
  what_happens     text not null,
  checks_done      text,
  unique(visit_number, language)
);

-- ─── Postnatal visit history (user tracking) ──────────────────────────────────
create table public.postnatal_history (
  id             bigserial primary key,
  user_id        uuid not null references public.users(id) on delete cascade,
  visit_number   smallint not null,
  attended_at    date not null,
  notes          text,
  created_at     timestamptz not null default now(),
  unique(user_id, visit_number)
);

-- ─── Extend vaccine_schedule with side effects ────────────────────────────────
alter table public.vaccine_schedule
  add column if not exists side_effects      text,
  add column if not exists when_to_seek_care text;

-- ─── RLS ──────────────────────────────────────────────────────────────────────
alter table public.baby_milestones    enable row level security;
alter table public.health_content     enable row level security;
alter table public.postnatal_schedule enable row level security;
alter table public.postnatal_history  enable row level security;

-- Reference tables: authenticated read
create policy "Authenticated read baby_milestones"    on public.baby_milestones    for select to authenticated using (true);
create policy "Authenticated read health_content"     on public.health_content     for select to authenticated using (true);
create policy "Authenticated read postnatal_schedule" on public.postnatal_schedule for select to authenticated using (true);

-- Postnatal history: own records
create policy "Users can read own postnatal history"   on public.postnatal_history for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can insert own postnatal history" on public.postnatal_history for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own postnatal history" on public.postnatal_history for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);


-- ─────────────────────────────────────────────────────────────────────────────
-- 004_extend_health_content.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- Drop old constraint and add three new categories:
--   malaria_prevention, nutrition, birth_preparedness
alter table public.health_content
  drop constraint if exists health_content_category_check;

alter table public.health_content
  add constraint health_content_category_check check (category in (
    'breastfeeding',
    'newborn_care',
    'postpartum_recovery',
    'labour',
    'complementary_feeding',
    'family_planning',
    'traditional_practices',
    'malaria_prevention',
    'nutrition',
    'birth_preparedness'
  ));


-- ─────────────────────────────────────────────────────────────────────────────
-- 005_fix_danger_signs_unique.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- Prevent duplicate danger signs on re-seed
alter table public.danger_signs
  add constraint danger_signs_category_language_sign_key
  unique (category, language, sign);
