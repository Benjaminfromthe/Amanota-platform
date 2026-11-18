import React from "react";
import Link from "next/link";
import { GraduationCap, BookOpen, ArrowRight, Wifi, AlertCircle } from "lucide-react";

interface EmptyLessonsProps {
  noSupabase?: boolean;
  hasError?:   boolean;
  errorMsg?:   string | null;
}

/**
 * EmptyState shown on the Explore feed when there are 0 published lessons.
 * Three variants:
 *  1. Default  — no lessons yet, invite tutor sign-up
 *  2. noSupabase — Supabase not configured (dev mode without .env.local)
 *  3. hasError — network/DB error
 */
export default function EmptyLessonsState({ noSupabase, hasError, errorMsg }: EmptyLessonsProps) {
  if (hasError) {
    return (
      <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5rem 2rem", textAlign: "center" }}>
        <div style={{ width: "64px", height: "64px", borderRadius: "50%", backgroundColor: "var(--color-error-container)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1.25rem" }}>
          <AlertCircle size={32} color="var(--color-error)" />
        </div>
        <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1.25rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.5rem" }}>
          Couldn&apos;t load lessons
        </h3>
        <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface-variant)", maxWidth: "28rem", lineHeight: 1.65, margin: "0 0 1.5rem" }}>
          {errorMsg ?? "A database error occurred. Please try again shortly."}
        </p>
        <button onClick={() => window.location.reload()}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.625rem 1.5rem", borderRadius: "0.625rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontWeight: 700, fontSize: "0.9rem" }}>
          Retry
        </button>
      </div>
    );
  }

  if (noSupabase) {
    return (
      <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5rem 2rem", textAlign: "center" }}>
        <div style={{ width: "64px", height: "64px", borderRadius: "50%", backgroundColor: "var(--color-surface-container-high)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1.25rem" }}>
          <Wifi size={30} color="var(--color-outline)" />
        </div>
        <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1.25rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.5rem" }}>
          Database not connected
        </h3>
        <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface-variant)", maxWidth: "30rem", lineHeight: 1.65, margin: 0 }}>
          Add your <code style={{ backgroundColor: "var(--color-surface-container)", padding: "0.125rem 0.375rem", borderRadius: "0.25rem", fontFamily: "monospace", fontSize: "0.85em" }}>NEXT_PUBLIC_SUPABASE_URL</code> and <code style={{ backgroundColor: "var(--color-surface-container)", padding: "0.125rem 0.375rem", borderRadius: "0.25rem", fontFamily: "monospace", fontSize: "0.85em" }}>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code style={{ backgroundColor: "var(--color-surface-container)", padding: "0.125rem 0.375rem", borderRadius: "0.25rem", fontFamily: "monospace", fontSize: "0.85em" }}>.env.local</code> to load real lessons.
        </p>
      </div>
    );
  }

  // Default: platform is live but no lessons uploaded yet
  return (
    <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5rem 2rem", textAlign: "center" }}>

      {/* Illustration */}
      <div style={{ position: "relative", marginBottom: "2rem" }}>
        {/* Outer ring */}
        <div style={{ width: "120px", height: "120px", borderRadius: "50%", border: "2px dashed var(--color-outline-variant)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {/* Inner circle */}
          <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "linear-gradient(135deg, var(--color-primary-fixed) 0%, rgba(226,223,255,0.4) 100%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <BookOpen size={36} color="var(--color-primary)" />
          </div>
        </div>
        {/* Floating AUCA badge */}
        <div style={{ position: "absolute", bottom: "-4px", right: "-4px", width: "36px", height: "36px", borderRadius: "50%", backgroundColor: "var(--color-secondary)", border: "3px solid white", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <GraduationCap size={16} color="white" />
        </div>
      </div>

      <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.5rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.625rem", letterSpacing: "-0.01em" }}>
        No lessons published yet
      </h2>
      <p style={{ fontFamily: "var(--font-body)", fontSize: "1rem", color: "var(--color-on-surface-variant)", maxWidth: "30rem", lineHeight: 1.7, margin: "0 0 0.5rem" }}>
        Be the first AUCA student to share your knowledge with Masoro &amp; Gishushu campuses.
      </p>
      <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", maxWidth: "26rem", lineHeight: 1.65, margin: "0 0 2rem", opacity: 0.75 }}>
        Upload a recorded lecture, offer live tutoring sessions, or host in-person study groups — earn 80% of every booking through AMANOTA&apos;s escrow system.
      </p>

      {/* CTAs */}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
        <Link href="/creator"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.75rem", borderRadius: "0.75rem", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontSize: "0.9375rem", fontWeight: 700, textDecoration: "none", boxShadow: "0 4px 16px rgba(53,37,205,0.25)", transition: "transform 0.15s" }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(-1px)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.transform = "translateY(0)"; }}
        >
          Go to Creator Studio <ArrowRight size={16} />
        </Link>
        <Link href="/signup"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", borderRadius: "0.75rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", color: "var(--color-on-surface)", fontFamily: "var(--font-label)", fontSize: "0.9375rem", fontWeight: 600, textDecoration: "none" }}>
          Create AUCA Account
        </Link>
      </div>

      {/* Stats strip */}
      <div style={{ display: "flex", gap: "2rem", marginTop: "3rem", paddingTop: "1.5rem", borderTop: "1px solid var(--color-outline-variant)", flexWrap: "wrap", justifyContent: "center" }}>
        {[
          { label: "Recorded Lesson", price: "1,000 RWF" },
          { label: "Online Live 1-on-1", price: "2,000 RWF" },
          { label: "AUCA Campus Session", price: "3,000 RWF" },
          { label: "Custom Location", price: "5,000 RWF" },
        ].map((tier) => (
          <div key={tier.label} style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: "var(--color-primary)", margin: "0 0 0.125rem" }}>{tier.price}</p>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{tier.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
