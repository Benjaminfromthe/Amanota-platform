import React from "react";
import Link from "next/link";
import { PlayCircle, BookOpen, ArrowRight, Wifi, AlertCircle } from "lucide-react";
import { LEARNING_MODES } from "@/lib/platform";

interface EmptyLessonsProps {
  noSupabase?: boolean;
  hasError?: boolean;
  errorMsg?: string | null;
}

/**
 * EmptyState shown on the Explore feed when there are 0 published lessons.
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
          Add <code style={{ backgroundColor: "var(--color-surface-container)", padding: "0.125rem 0.375rem", borderRadius: "0.25rem", fontFamily: "monospace", fontSize: "0.85em" }}>NEXT_PUBLIC_SUPABASE_URL</code> and <code style={{ backgroundColor: "var(--color-surface-container)", padding: "0.125rem 0.375rem", borderRadius: "0.25rem", fontFamily: "monospace", fontSize: "0.85em" }}>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code style={{ backgroundColor: "var(--color-surface-container)", padding: "0.125rem 0.375rem", borderRadius: "0.25rem", fontFamily: "monospace", fontSize: "0.85em" }}>.env.local</code> to load real lessons.
        </p>
      </div>
    );
  }

  // Default: platform is live but no lessons published yet
  return (
    <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5rem 2rem", textAlign: "center" }}>
      <div style={{ position: "relative", marginBottom: "2rem" }}>
        <div style={{ width: "120px", height: "120px", borderRadius: "50%", border: "2px dashed var(--color-outline-variant)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: "80px", height: "80px", borderRadius: "50%", background: "linear-gradient(135deg, var(--color-primary-fixed) 0%, rgba(226,223,255,0.4) 100%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <BookOpen size={36} color="var(--color-primary)" />
          </div>
        </div>
        <div style={{ position: "absolute", bottom: "-4px", right: "-4px", width: "36px", height: "36px", borderRadius: "50%", backgroundColor: "var(--color-secondary)", border: "3px solid white", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <PlayCircle size={16} color="white" />
        </div>
      </div>

      <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.5rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.625rem", letterSpacing: "-0.01em" }}>
        No lessons published yet
      </h2>
      <p style={{ fontFamily: "var(--font-body)", fontSize: "1rem", color: "var(--color-on-surface-variant)", maxWidth: "30rem", lineHeight: 1.7, margin: "0 0 0.5rem" }}>
        Publish the first video lesson or offer a live or in-person session on AMANOTA.
      </p>
      <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", maxWidth: "26rem", lineHeight: 1.65, margin: "0 0 2rem", opacity: 0.75 }}>
        Share what you know across academics, sports, entertainment, or any other skill and keep 80% of every booking.
      </p>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
        <Link href="/creator"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.75rem", borderRadius: "0.75rem", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontSize: "0.9375rem", fontWeight: 700, textDecoration: "none", boxShadow: "0 4px 16px rgba(53,37,205,0.25)" }}
        >
          Go to Creator Studio <ArrowRight size={16} />
        </Link>
        <Link href="/signup"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.5rem", borderRadius: "0.75rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", color: "var(--color-on-surface)", fontFamily: "var(--font-label)", fontSize: "0.9375rem", fontWeight: 600, textDecoration: "none" }}>
          Create an Account
        </Link>
      </div>

      <div style={{ display: "flex", gap: "2rem", marginTop: "3rem", paddingTop: "1.5rem", borderTop: "1px solid var(--color-outline-variant)", flexWrap: "wrap", justifyContent: "center" }}>
        {LEARNING_MODES.map((mode) => (
          <div key={mode.id} style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: "var(--color-primary)", margin: "0 0 0.125rem" }}>{mode.priceRwf.toLocaleString("en-US")} RWF</p>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{mode.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
