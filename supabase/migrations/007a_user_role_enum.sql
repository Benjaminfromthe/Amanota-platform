-- ============================================================
-- AMANOTA — RUN THIS FIRST, ALONE (separate SQL Editor execution)
-- Adds the 'admin' value to public.user_role.
-- Isolated because Postgres disallows using a newly added enum value
-- in the same transaction that adds it.
-- ============================================================

do $$ begin
  alter type public.user_role add value if not exists 'admin';
exception when duplicate_object then null; end $$;

-- Verify: select unnest(enum_range(null::public.user_role));
