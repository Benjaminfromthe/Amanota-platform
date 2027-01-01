import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const STEPS = [
  {
    title: "Step 1 — Run alone: supabase/migrations/007a_user_role_enum.sql",
    code: `do $$ begin
  alter type public.user_role add value if not exists 'admin';
exception when duplicate_object then null; end $$;`,
    note: "Isolated because Postgres disallows using a newly added enum value in the same transaction that adds it.",
  },
  {
    title: "Step 2 — Run: supabase/migrations/007_admin_controls.sql",
    code: `-- Adds is_suspended, suspended_reason, permissions, tutor_approved
-- Adds lessons.moderation_status, featured, admin_audit_logs, manual_tutors
-- Hardens RLS and backfills the owner admin role from auth.users email`,
    note: "Fully idempotent (ADD COLUMN IF NOT EXISTS / CREATE TABLE IF NOT EXISTS). Never references profiles.email.",
  },
];

export default function AdminMigrationPage() {
  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", backgroundColor: "var(--color-canvas)", padding: "2rem" }}>
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          <Link href="/admin" style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: "var(--color-primary)", textDecoration: "none" }}>
            ← Back to Control Center
          </Link>
          <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "1.75rem", fontWeight: 700, margin: "0.75rem 0 0.5rem" }}>
            Admin Migration Steps
          </h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface-variant)", margin: "0 0 1.5rem" }}>
            Run these in the Supabase SQL Editor in order. The admin guard falls back safely until they are applied, so the Control Center stays accessible for existing admins.
          </p>
          {STEPS.map((step) => (
            <section key={step.title} style={{ backgroundColor: "white", border: "1px solid var(--color-outline-variant)", borderRadius: "0.875rem", padding: "1.25rem", marginBottom: "1rem" }}>
              <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, margin: "0 0 0.625rem" }}>{step.title}</h2>
              <pre style={{ backgroundColor: "var(--color-obsidian)", color: "#d1fae5", padding: "1rem", borderRadius: "0.625rem", overflowX: "auto", fontFamily: "monospace", fontSize: "0.8rem", margin: "0 0 0.625rem" }}>
                {step.code}
              </pre>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8125rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{step.note}</p>
            </section>
          ))}
          <section style={{ backgroundColor: "white", border: "1px solid var(--color-outline-variant)", borderRadius: "0.875rem", padding: "1.25rem" }}>
            <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, margin: "0 0 0.625rem" }}>Optional break-glass env (server-only)</h2>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8125rem", color: "var(--color-on-surface-variant)", margin: 0 }}>
              Set <code>ADMIN_EMAILS</code> (comma-separated) or <code>ADMIN_USER_IDS</code> in Vercel/server env for emergency access. DB <code>profiles.role = &apos;admin&apos;</code> remains the primary source of truth.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
