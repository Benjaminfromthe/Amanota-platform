-- ============================================================
-- AMANOTA — Flexible Catalog, Categories & Optional Campus Tag
-- Additive migration: run after 001_initial_schema.sql + 005_commission.sql.
-- Does not drop or alter existing enum values or columns.
-- ============================================================

-- ─── Category enum ───────────────────────────────────────────
do $$ begin
  create type public.category_type as enum ('academics', 'sports', 'entertainment', 'other_skills');
exception when duplicate_object then null; end $$;

-- ─── Lessons: broad category + optional beta campus metadata ──
alter table public.lessons
  add column if not exists category public.category_type not null default 'academics',
  add column if not exists campus_tag text,
  add column if not exists instructor_name text;

-- Backfill optional campus metadata from legacy `campus` values ('masoro','gishushu','both')
update public.lessons
   set campus_tag = case
     when lower(campus) = 'masoro' then 'AUCA Masoro'
     when lower(campus) = 'gishushu' then 'AUCA Gishushu'
     else null
   end
 where campus_tag is null;

-- ─── Profiles: optional instructor/beta metadata ─────────────
alter table public.profiles
  add column if not exists headline text,
  add column if not exists bio text,
  add column if not exists category public.category_type,
  add column if not exists campus_tag text;

update public.profiles
   set campus_tag = case
     when lower(campus::text) = 'masoro' then 'AUCA Masoro'
     when lower(campus::text) = 'gishushu' then 'AUCA Gishushu'
     else null
   end
 where campus_tag is null;

-- ─── Platform ledger: tag transactions by category ───────────
alter table public.platform_ledger
  add column if not exists category text;

update public.platform_ledger pl
   set category = coalesce(l.category::text, 'academics')
  from public.lessons l
 where pl.lesson_id = l.id
   and pl.category is null;

update public.platform_ledger
   set category = 'academics'
 where category is null;

-- ─── Indexes ─────────────────────────────────────────────────
create index if not exists idx_lessons_category   on public.lessons(category);
create index if not exists idx_lessons_campus_tag on public.lessons(campus_tag);
create index if not exists idx_pl_category        on public.platform_ledger(category);

-- ─── New-user trigger (preserves legacy columns, adds optional metadata) ──
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles
    (id, full_name, faculty, campus, role, headline, bio, category, campus_tag)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce((new.raw_user_meta_data->>'faculty')::faculty_type, 'Software Engineering'),
    coalesce((new.raw_user_meta_data->>'campus')::campus_type, 'masoro'),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'student'),
    nullif(new.raw_user_meta_data->>'headline', ''),
    nullif(new.raw_user_meta_data->>'bio', ''),
    coalesce((new.raw_user_meta_data->>'category')::category_type, 'academics'),
    nullif(new.raw_user_meta_data->>'campus_tag', '')
  );
  insert into public.wallets (user_id) values (new.id);
  return new;
end;
$$;

-- ─── 80/20 commission trigger (category-aware) ───────────────
create or replace function public.handle_booking_commission()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_tutor_cut     integer;
  v_platform_cut  integer;
  v_category      text;
  v_tutor_id      uuid;
begin
  v_tutor_cut    := round(new.price_rwf * 0.8);
  v_platform_cut := new.price_rwf - v_tutor_cut;

  new.tutor_cut_rwf    := v_tutor_cut;
  new.platform_cut_rwf := v_platform_cut;

  select coalesce(l.category::text, 'academics'), l.creator_id
    into v_category, v_tutor_id
    from public.lessons l
   where l.id = new.lesson_id;

  v_category := coalesce(v_category, 'academics');
  v_tutor_id := coalesce(new.tutor_id, v_tutor_id);

  insert into public.wallet_transactions
    (booking_id, lesson_id, tutor_id, student_id, total_amount, tutor_cut, platform_cut)
  values
    (new.id, new.lesson_id, v_tutor_id, new.student_id,
     new.price_rwf, v_tutor_cut, v_platform_cut);

  insert into public.wallets (user_id, balance_rwf, total_earned_rwf)
  values (v_tutor_id, v_tutor_cut, v_tutor_cut)
  on conflict (user_id) do update
    set balance_rwf      = public.wallets.balance_rwf      + excluded.balance_rwf,
        total_earned_rwf = public.wallets.total_earned_rwf + excluded.total_earned_rwf,
        updated_at       = now();

  insert into public.wallets (user_id, total_spent_rwf)
  values (new.student_id, new.price_rwf)
  on conflict (user_id) do update
    set total_spent_rwf = public.wallets.total_spent_rwf + excluded.total_spent_rwf,
        updated_at      = now();

  insert into public.platform_ledger
    (booking_id, lesson_id, student_id, tutor_id,
     faculty, category, tier_type, gross_amount, tutor_payout, platform_fee)
  values
    (new.id, new.lesson_id, new.student_id, v_tutor_id,
     v_category, v_category, new.tier_type::text,
     new.price_rwf, v_tutor_cut, v_platform_cut);

  return new;
end;
$$;

drop trigger if exists on_booking_created on public.bookings;
create trigger on_booking_created
  before insert on public.bookings
  for each row execute function public.handle_booking_commission();

-- ─── Ledger summary RPC (category-aware, backwards compatible) ──
create or replace function public.get_ledger_summary()
returns json language plpgsql security definer set search_path = public
as $$
declare
  v_total_gross     integer;
  v_total_tutor     integer;
  v_total_platform  integer;
  v_by_category     json;
  v_by_tier         json;
  v_recent          json;
begin
  select
    coalesce(sum(gross_amount), 0),
    coalesce(sum(tutor_payout), 0),
    coalesce(sum(platform_fee), 0)
  into v_total_gross, v_total_tutor, v_total_platform
  from public.platform_ledger;

  select json_agg(row_to_json(c)) into v_by_category from (
    select
      coalesce(category, 'academics') as category,
      count(*)::int            as transaction_count,
      sum(gross_amount)::int   as gross_rwf,
      sum(tutor_payout)::int   as tutor_rwf,
      sum(platform_fee)::int   as platform_rwf
    from public.platform_ledger
    group by coalesce(category, 'academics')
    order by gross_rwf desc
  ) c;

  select json_agg(row_to_json(t)) into v_by_tier from (
    select
      tier_type,
      count(*)::int            as transaction_count,
      sum(gross_amount)::int   as gross_rwf,
      sum(tutor_payout)::int   as tutor_rwf,
      sum(platform_fee)::int   as platform_rwf
    from public.platform_ledger
    group by tier_type
    order by gross_rwf desc
  ) t;

  select json_agg(row_to_json(r)) into v_recent from (
    select
      pl.id,
      coalesce(pl.category, 'academics') as category,
      pl.tier_type,
      pl.gross_amount,
      pl.tutor_payout,
      pl.platform_fee,
      pl.created_at,
      p_student.full_name as student_name,
      p_tutor.full_name   as tutor_name,
      l.title             as lesson_title,
      l.course_code,
      coalesce(l.instructor_name, p_tutor.full_name) as instructor_name
    from public.platform_ledger pl
    left join public.profiles p_student on p_student.id = pl.student_id
    left join public.profiles p_tutor   on p_tutor.id   = pl.tutor_id
    left join public.lessons  l         on l.id          = pl.lesson_id
    order by pl.created_at desc
    limit 50
  ) r;

  return json_build_object(
    'total_gross',    v_total_gross,
    'total_tutor',    v_total_tutor,
    'total_platform', v_total_platform,
    'net_margin_pct', case when v_total_gross > 0
                           then round((v_total_platform::numeric / v_total_gross) * 100, 1)
                           else 0 end,
    'by_category', coalesce(v_by_category, '[]'::json),
    'by_faculty',  coalesce(v_by_category, '[]'::json),
    'by_tier',     coalesce(v_by_tier, '[]'::json),
    'recent',      coalesce(v_recent, '[]'::json)
  );
end;
$$;
