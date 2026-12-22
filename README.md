# AMANOTA — Learn & teach anything

A Next.js learning and tutoring marketplace: browse recorded video lessons and skills, choose an instructor, and watch a lesson or book a live / in-person session.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide icons
- Supabase Auth + Postgres (RLS, 80/20 commission trigger, `process_purchase` and `get_ledger_summary` RPCs)

## Setup

```bash
npm install
cp .env.local.example .env.local   # fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm run dev
```

Apply the SQL migrations in `supabase/migrations/` in order: `001_initial_schema.sql` (or steps 1–4), `run_step5_commission.sql`, then `006_flexible_catalog.sql`. Migration 006 is additive: it introduces broad categories, optional `campus_tag` metadata, and flexible instructor attribution without altering existing enum values or dropping columns.

Optional admin config: `NEXT_PUBLIC_ADMIN_EMAIL` (defaults to the platform creator), `NEXT_PUBLIC_ADMIN_NAME`.

## Catalog model

- **Categories:** `academics`, `sports`, `entertainment`, `other_skills`
- **Campus tag (optional beta metadata):** e.g. `AUCA Masoro`, `AUCA Gishushu` — stored on lessons/profiles as `campus_tag` and offered as an optional browse filter only. Never required.
- **Instructors:** the platform admin/creator is seeded first; additional tutors can be added manually in Creator Studio ("Add Tutor") and registered tutor profiles (`role = 'tutor'`) are merged into the directory.
- **Learning modes & prices** (single source of truth: `src/lib/platform.ts`):

| DB `tier_type` | UI label | Price |
| --- | --- | --- |
| `recorded` | Recorded / Video Lesson | 1,000 RWF |
| `online` | Online Live Session | 2,000 RWF |
| `campus` | Campus / In-Person Session | 3,000 RWF |
| `custom_location` | Custom Location Meetup | 5,000 RWF |

Every booking runs through `POST /api/purchase` → `process_purchase` RPC → `handle_booking_commission` trigger, which splits 80% to the instructor wallet and 20% to the platform and writes `wallet_transactions` + `platform_ledger` atomically. `/api/admin/ledger` is restricted to the configured admin email.

## Routes

`/` Explore · `/lesson/[id]` Watch or book · `/my-learning` Unlocked lessons & sessions · `/creator` Publish lessons, manage tutors, wallet · `/login` · `/signup` · `/admin` · `/admin/ledger`

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
