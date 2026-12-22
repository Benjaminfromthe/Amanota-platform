import Link from "next/link";
import { PlayCircle, Settings } from "lucide-react";
import { CATEGORIES, PLATFORM_NAME, PLATFORM_TAGLINE } from "@/lib/platform";

const LS: React.CSSProperties = {
  fontFamily: "var(--font-body)", fontSize: "0.8375rem",
  color: "var(--color-on-surface-variant)", textDecoration: "none",
};

const PLATFORM_LINKS = [
  { label: "Explore Lessons", href: "/" },
  { label: "My Learning", href: "/my-learning" },
  { label: "Creator Studio", href: "/creator" },
  { label: "Sign In", href: "/login" },
];

export default function Footer() {
  return (
    <footer style={{
      backgroundColor: "white",
      borderTop: "1px solid var(--color-outline-variant)",
      padding: "3rem 2rem 1.5rem",
    }}>
      <div style={{
        maxWidth: "1280px", margin: "0 auto",
        display: "grid", gridTemplateColumns: "1.5fr repeat(3, 1fr)",
        gap: "2.5rem", alignItems: "start",
      }}>
        {/* Brand */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "0.375rem", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <PlayCircle size={16} color="white" />
            </div>
            <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.9375rem", color: "var(--color-primary)" }}>{PLATFORM_NAME}</span>
          </div>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.825rem", color: "var(--color-on-surface-variant)", maxWidth: "16rem", lineHeight: 1.65, margin: 0 }}>
            {PLATFORM_TAGLINE}. Browse recorded lessons, book live or in-person sessions, and learn from instructors across any field.
          </p>
        </div>

        <div>
          <h4 style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: "var(--color-on-surface)", marginBottom: "0.875rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Categories</h4>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {CATEGORIES.map((c) => (
              <li key={c.id}><Link href={`/?category=${c.id}`} style={LS}>{c.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: "var(--color-on-surface)", marginBottom: "0.875rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Platform</h4>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {PLATFORM_LINKS.map((l) => (
              <li key={l.href}><Link href={l.href} style={LS}>{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: "var(--color-on-surface)", marginBottom: "0.875rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>For Instructors</h4>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <li><Link href="/creator" style={LS}>Publish a Lesson</Link></li>
            <li><Link href="/creator" style={LS}>Manage Tutors</Link></li>
            <li><Link href="/signup" style={LS}>Join as an Instructor</Link></li>
          </ul>
        </div>
      </div>

      <div style={{
        maxWidth: "1280px", margin: "2rem auto 0",
        paddingTop: "1rem", borderTop: "1px solid var(--color-outline-variant)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: "0.75rem",
      }}>
        <span style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)" }}>
          © 2026 {PLATFORM_NAME}. All rights reserved.
        </span>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <Link href="/admin/ledger" style={{
            display: "flex", alignItems: "center", gap: "0.25rem",
            fontFamily: "var(--font-label)", fontSize: "0.725rem", fontWeight: 600,
            color: "var(--color-outline)", textDecoration: "none", opacity: 0.75,
          }}>
            <Settings size={12} /> Platform Ledger
          </Link>
        </div>
      </div>
    </footer>
  );
}
