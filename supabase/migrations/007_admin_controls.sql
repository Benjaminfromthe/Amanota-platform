-- ============================================================
-- AMANOTA — Server-Enforced Admin Control Center
-- RUN 007a_user_role_enum.sql FIRST, ALONE, then run this file.
-- Additive & idempotent: run in Supabase SQL Editor AFTER 001–006.
-- Preserves all existing enum values, tables, and trigger behavior.
-- Never references profiles.email (emails live in auth.users).
-- ============================================================

-- ─── 1. Extend existing enums additively ─────────────────────
-- NOTE: user_role 'admin' is added in 007a_user_role_enum.sql.
do $$ begin
  alter type public.booking_status add value if not exists 'pending_verification';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.booking_status add value if not exists 'confirmed';
exception when duplicate_object then null; end $$;
do $$ begin
  alter type public.booking_status add value if not exists 'refunded';
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.moderation_status as enum ('published', 'hidden', 'flagged', 'archived');
exception when duplicate_object then null; end $$;

-- ─── 2. Profile access / suspension fields ───────────────────
alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspended_reason text,
  add column if not exists permissions jsonb not null default '{}'::jsonb,
  add column if not exists tutor_approved boolean not null default true;

-- ─── 3. Lesson moderation fields ────────────────────────────
alter table public.lessons
  add column if not exists moderation_status public.moderation_status not null default 'published',
  add column if not exists featured boolean not null default false;

update public.lessons
   set moderation_status = 'hidden'
 where is_published = false
   and moderation_status = 'published';

create index if not exists idx_lessons_moderation on public.lessons(moderation_status);
create index if not exists idx_lessons_featured   on public.lessons(featured);
create index if not exists idx_profiles_suspended on public.profiles(is_suspended);

-- ─── 4. Admin helper functions (SECURITY DEFINER) ────────────
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
     where id = auth.uid()
       and role = 'admin'
       and coalesce(is_suspended, false) = false
  );
$$;

create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
     where id = auth.uid()
       and coalesce(is_suspended, false) = false
  );
$$;

create or replace function public.has_admin_capability(capability text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
     where id = auth.uid()
       and role = 'admin'
       and coalesce(is_suspended, false) = false
       and (
         coalesce((permissions->'deny') ? capability, false) = false
         and (
           coalesce((permissions->'grant') ? capability, false) = true
           or capability in (
             'manage_users','manage_lessons','manage_bookings',
             'manage_tutors','manage_ledger','view_audit_log'
           )
         )
       )
  );
$$;

-- ─── 5. Audit log & manual tutor directory ───────────────────
create table if not exists public.admin_audit_logs (
  id          uuid        primary key default uuid_generate_v4(),
  admin_id    uuid        references public.profiles(id) on delete set null,
  action      text        not null,
  target_type text        not null,
  target_id   text,
  metadata    jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;
drop policy if exists "Admins read audit logs" on public.admin_audit_logs;
create policy "Admins read audit logs"
  on public.admin_audit_logs for select
  using (public.is_admin());

create index if not exists idx_audit_created_at on public.admin_audit_logs(created_at desc);
create index if not exists idx_audit_target     on public.admin_audit_logs(target_type, target_id);

create table if not exists public.manual_tutors (
  id          uuid        primary key default uuid_generate_v4(),
  name        text        not null,
  title       text        not null default 'Instructor',
  bio         text,
  categories  text[]      not null default '{academics}',
  campus_tag  text,
  avatar_url  text,
  approved    boolean     not null default false,
  created_at  timestamptz not null default now()
);

alter table public.manual_tutors enable row level security;
drop policy if exists "Approved tutors visible to all" on public.manual_tutors;
create policy "Approved tutors visible to all"
  on public.manual_tutors for select
  using (approved = true or public.is_admin());
drop policy if exists "Admins manage manual tutors" on public.manual_tutors;
create policy "Admins manage manual tutors"
  on public.manual_tutors for all
  using (public.is_admin())
  with check (public.is_admin());

-- ─── 6. Tighten RLS: suspended users & admin authority ───────
-- Profiles: users may still edit their own non-privileged columns,
-- but cannot change role/suspension/permissions (column revoke below).
revoke update (role, is_suspended, suspended_reason, permissions, tutor_approved)
  on public.profiles from authenticated, anon;

drop policy if exists "Admins update all profiles" on public.profiles;
create policy "Admins update all profiles"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Lessons: public sees only published + non-hidden; suspended users cannot publish.
drop policy if exists "Public lessons select" on public.lessons;
drop policy if exists "Creator insert lesson" on public.lessons;
drop policy if exists "Creator update lesson" on public.lessons;
drop policy if exists "Anyone can view published lessons" on public.lessons;
create policy "Anyone can view published lessons"
  on public.lessons for select
  using ((is_published = true and moderation_status = 'published') or public.is_admin());

drop policy if exists "Creators can insert their own lessons" on public.lessons;
create policy "Creators can insert their own lessons"
  on public.lessons for insert
  with check (auth.uid() = creator_id and public.is_active_user());

drop policy if exists "Creators can update their own lessons" on public.lessons;
create policy "Creators can update their own lessons"
  on public.lessons for update
  using (auth.uid() = creator_id and public.is_active_user())
  with check (auth.uid() = creator_id and public.is_active_user());

drop policy if exists "Admins manage all lessons" on public.lessons;
create policy "Admins manage all lessons"
  on public.lessons for all
  using (public.is_admin())
  with check (public.is_admin());

-- Bookings: suspended users cannot create bookings; admins can read/update all.
drop policy if exists "Students can insert bookings" on public.bookings;
drop policy if exists "Students can update their own bookings" on public.bookings;
drop policy if exists "Student update booking" on public.bookings;
drop policy if exists "Student insert booking" on public.bookings;
create policy "Student insert booking"
  on public.bookings for insert
  with check (auth.uid() = student_id and public.is_active_user());

drop policy if exists "Admins manage all bookings" on public.bookings;
create policy "Admins manage all bookings"
  on public.bookings for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins read all wallet transactions" on public.wallet_transactions;
create policy "Admins read all wallet transactions"
  on public.wallet_transactions for select
  using (public.is_admin());

drop policy if exists "Admins read platform ledger" on public.platform_ledger;
create policy "Admins read platform ledger"
  on public.platform_ledger for select
  using (public.is_admin());

-- ─── 7. Harden process_purchase against suspended accounts ───
create or replace function public.process_purchase(
  p_lesson_id      uuid,
  p_student_id     uuid,
  p_tutor_id       uuid,
  p_tier_type      text,
  p_price_rwf      integer,
  p_scheduled_at   timestamptz default null,
  p_scheduled_time text        default null,
  p_location       text        default null,
  p_payment_method text        default null,
  p_phone_number   text        default null
)
returns json language plpgsql security definer set search_path = public
as $$
declare
  v_booking       public.bookings;
  v_tutor_cut     integer;
  v_platform_cut  integer;
begin
  if exists (select 1 from public.profiles where id = p_student_id and coalesce(is_suspended, false) = true)
     or (p_tutor_id is not null and exists (select 1 from public.profiles where id = p_tutor_id and coalesce(is_suspended, false) = true)) then
    return json_build_object('status', 'error', 'message', 'Suspended accounts cannot complete purchases.');
  end if;

  v_tutor_cut    := round(p_price_rwf * 0.8);
  v_platform_cut := p_price_rwf - v_tutor_cut;

  insert into public.bookings (
    lesson_id, student_id, tutor_id, tier_type,
    price_rwf, status,
    scheduled_at, scheduled_time, location,
    payment_method, phone_number,
    tutor_cut_rwf, platform_cut_rwf
  ) values (
    p_lesson_id, p_student_id, p_tutor_id, p_tier_type::tier_type,
    p_price_rwf, 'upcoming',
    p_scheduled_at, p_scheduled_time, p_location,
    p_payment_method, p_phone_number,
    v_tutor_cut, v_platform_cut
  )
  returning * into v_booking;

  return json_build_object(
    'booking_id',    v_booking.id,
    'tutor_cut',     v_tutor_cut,
    'platform_cut',  v_platform_cut,
    'status',        'ok'
  );
exception when others then
  return json_build_object('status', 'error', 'message', sqlerrm);
end;
$$;

-- ─── 8. One-time admin bootstrap from configured owner email ─
-- Authorizes by DB profile role thereafter; this only seeds the first admin.
-- Requires 007a_user_role_enum.sql to have been run first.
do $$
begin
  if exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
              where t.typname = 'user_role' and e.enumlabel = 'admin') then
    update public.profiles p
       set role = 'admin'
      from auth.users u
     where p.id = u.id
       and lower(u.email) = 'benjaminnshimiye633@gmail.com'
       and p.role::text <> 'admin';
  else
    raise notice 'Skipping admin bootstrap: run 007a_user_role_enum.sql first to add user_role.admin';
  end if;
end $$;
