"use client";

/**
 * AdminControlCenter
 * Tabbed obsidian/emerald control center backed entirely by server-enforced
 * /api/admin/* routes. Every mutation is audited on the server.
 */

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, CalendarCheck,
  ScrollText, Search, Download, ArrowLeft, AlertCircle, CheckCircle2,
  Loader2, Star, ShieldAlert, Receipt, Trash2, Plus, X,
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { FadeUp, StaggerGrid, StaggerItem, LayoutPill, AnimatedDropdown } from "@/components/ui/MotionPrimitives";
import { CATEGORIES, LEARNING_MODES, BETA_CAMPUS_TAGS, PLATFORM_NAME, formatRwf, type CategoryId } from "@/lib/platform";
import { ADMIN_BOOKING_STATUSES, MODERATION_STATUSES, type AdminBookingStatus, type ModerationStatus } from "@/lib/roles";

type Tab = "overview" | "users" | "lessons" | "tutors" | "bookings" | "audit";

interface UserRow {
  id: string; full_name: string; student_id: string; role: "student" | "tutor" | "admin";
  is_suspended: boolean; suspended_reason: string | null; permissions: unknown;
  tutor_approved: boolean; created_at: string; lessonCount: number; bookingCount: number;
}
interface LessonRow {
  id: string; title: string; course_code: string; category: CategoryId;
  campus_tag: string | null; instructor_name: string | null; moderation_status: ModerationStatus;
  featured: boolean; is_published: boolean; created_at: string;
}
interface RegisteredTutor extends UserRow {
  email?: string;
  category?: CategoryId | null;
  headline: string | null;
  avatar_url: string | null;
}
interface ManualTutor {
  id: string; name: string; title: string; bio: string | null; categories: string[];
  campus_tag: string | null; approved: boolean; created_at: string;
  lessonCount: number; bookingCount: number;
}
interface BookingRow {
  id: string; lesson_id: string; student_id: string; tier_type: string; price_rwf: number;
  status: string; payment_method: string | null; phone_number: string | null;
  scheduled_at: string | null; location: string | null; created_at: string;
  lessons: { title: string; course_code: string; category: string } | null;
  profiles: { full_name: string; email: string } | null;
}
interface AuditRow {
  id: string; admin_id: string | null; action: string; target_type: string;
  target_id: string | null; metadata: unknown; created_at: string;
}
interface OverviewData {
  kpis: {
    users: number; activeInstructors: number; publishedLessons: number; hiddenLessons: number;
    featuredLessons: number; bookings: number; gross: number; tutorPayout: number; platformCut: number;
  };
  feed: Array<{ id: string; kind: string; created_at: string; title: string; detail: string; targetId: string }>;
}
interface LedgerSummary {
  total_gross: number; total_tutor: number; total_platform: number; net_margin_pct: number;
  by_category?: Array<{ category: string; transaction_count: number; gross_rwf: number }>;
  by_tier?: Array<{ tier_type: string; transaction_count: number; gross_rwf: number }>;
}

const CARD: React.CSSProperties = {
  backgroundColor: "var(--color-surface-container-lowest)",
  border: "1px solid var(--color-outline-variant)",
  borderRadius: "0.875rem",
};
const TH: React.CSSProperties = {
  padding: "0.625rem 0.75rem", textAlign: "left", fontFamily: "var(--font-label)",
  fontSize: "0.65rem", fontWeight: 700, color: "var(--color-on-surface-variant)",
  textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap",
};
const TD: React.CSSProperties = { padding: "0.625rem 0.75rem", color: "var(--color-on-surface)", fontSize: "0.8125rem", verticalAlign: "middle" };
const INPUT: React.CSSProperties = {
  height: "34px", padding: "0 0.625rem", borderRadius: "0.5rem",
  border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white",
  fontFamily: "var(--font-body)", fontSize: "0.8125rem", color: "var(--color-on-surface)",
  boxSizing: "border-box",
};

function fmtDate(iso: string) {
  try { return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }); }
  catch { return iso?.slice(0, 10) ?? "—"; }
}

function StatusPill({ label, tone = "neutral" }: { label: string; tone?: "emerald" | "amber" | "red" | "neutral" }) {
  const bg = tone === "emerald" ? "var(--color-primary-fixed)" : tone === "amber" ? "var(--color-secondary-container)" : tone === "red" ? "var(--color-error-container)" : "var(--color-surface-container)";
  const color = tone === "emerald" ? "var(--color-on-primary-fixed)" : tone === "amber" ? "var(--color-on-secondary-container)" : tone === "red" ? "var(--color-on-error-container)" : "var(--color-on-surface-variant)";
  return <span style={{ padding: "0.125rem 0.5rem", borderRadius: "9999px", backgroundColor: bg, color, fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, whiteSpace: "nowrap" }}>{label}</span>;
}

export default function AdminControlCenter() {
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [registered, setRegistered] = useState<RegisteredTutor[]>([]);
  const [manual, setManual] = useState<ManualTutor[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [ledger, setLedger] = useState<LedgerSummary | null>(null);

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [lessonCategory, setLessonCategory] = useState("all");
  const [lessonStatus, setLessonStatus] = useState("all");
  const [lessonInstructor, setLessonInstructor] = useState("all");
  const [suspendUserId, setSuspendUserId] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [newTutor, setNewTutor] = useState({ name: "", title: "", categories: ["academics"] as string[] });
  const [showTutorForm, setShowTutorForm] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [o, u, l, t, b, a, led] = await Promise.all([
        fetch("/api/admin/overview"), fetch("/api/admin/users"), fetch("/api/admin/lessons"),
        fetch("/api/admin/tutors"), fetch("/api/admin/bookings"), fetch("/api/admin/audit"), fetch("/api/admin/ledger"),
      ]);
      const [oj, uj, lj, tj, bj, aj, ledj] = await Promise.all([o, u, l, t, b, a, led].map((r) => r.json()));
      if (!o.ok) throw new Error(oj.error || "Failed to load overview");
      setOverview(oj); setUsers(uj.users ?? []); setLessons(lj.lessons ?? []);
      setRegistered(tj.registered ?? []); setManual(tj.manual ?? []);
      setBookings(bj.bookings ?? []); setAudit(aj.logs ?? []); setLedger(ledj);
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Failed to load admin data" });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      await Promise.resolve();
      if (active) await loadAll();
    })();
    return () => { active = false; };
  }, [loadAll]);

  const mutate = async (url: string, method: "PATCH" | "POST" | "DELETE", body?: unknown) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
      setFeedback({ ok: true, text: "Saved and logged to audit trail." });
      await loadAll();
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Update failed" });
    } finally { setBusy(false); }
  };

  const TABS: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={15} /> },
    { id: "users", label: "Users & Access", icon: <Users size={15} /> },
    { id: "lessons", label: "Lessons", icon: <BookOpen size={15} /> },
    { id: "tutors", label: "Tutors", icon: <GraduationCap size={15} /> },
    { id: "bookings", label: "Bookings", icon: <CalendarCheck size={15} /> },
    { id: "audit", label: "Ledger & Audit", icon: <ScrollText size={15} /> },
  ];

  const filteredUsers = users.filter((u) =>
    (userRoleFilter === "all" || u.role === userRoleFilter) &&
    (!userSearch.trim() || [u.full_name, u.student_id, u.id].some((f) => (f ?? "").toLowerCase().includes(userSearch.toLowerCase())))
  );
  const filteredLessons = lessons.filter((l) =>
    (lessonCategory === "all" || l.category === lessonCategory) &&
    (lessonStatus === "all" || l.moderation_status === lessonStatus) &&
    (lessonInstructor === "all" || (l.instructor_name ?? "") === lessonInstructor)
  );
  const instructorOptions = [...new Set(lessons.map((l) => l.instructor_name).filter(Boolean) as string[])];

  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", backgroundColor: "var(--color-canvas)" }}>
        {/* Obsidian header band */}
        <div style={{ position: "relative", overflow: "hidden", backgroundColor: "var(--color-obsidian)", color: "white", padding: "2rem 2rem 1.75rem" }}>
          <div aria-hidden="true" className="ambient-glow" style={{ position: "absolute", top: "-9rem", right: "5%", width: "24rem", height: "24rem", borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.24), transparent 70%)" }} />
          <div style={{ position: "relative", maxWidth: "1280px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem", flexWrap: "wrap" }}>
            <FadeUp>
              <p style={{ fontFamily: "var(--font-label)", fontSize: "0.675rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: "var(--color-primary-container)", margin: "0 0 0.375rem" }}>
                {PLATFORM_NAME} · Server-Enforced Admin
              </p>
              <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "clamp(1.5rem, 3vw, 2.125rem)", fontWeight: 700, letterSpacing: "-0.02em", margin: 0 }}>
                Control Center
              </h1>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "rgba(247,247,245,0.65)", margin: "0.375rem 0 0" }}>
                Inspect and manage users, catalog, tutors, bookings, and the 80/20 ledger.
              </p>
            </FadeUp>
            <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap" }}>
              <a href="/api/admin/ledger?format=csv" style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.5rem 0.875rem", borderRadius: "0.5rem", backgroundColor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)", color: "white", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, textDecoration: "none" }}>
                <Download size={15} /> Export CSV
              </a>
              <Link href="/admin/ledger" style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.5rem 0.875rem", borderRadius: "0.5rem", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none" }}>
                <Receipt size={15} /> Full Ledger View <ArrowLeft size={13} style={{ transform: "rotate(180deg)" }} />
              </Link>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.5rem 2rem 4rem" }}>
          <AnimatedDropdown open={!!feedback} style={{ marginBottom: "1rem" }}>
            <div role="status" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", padding: "0.75rem 1rem", borderRadius: "0.625rem", backgroundColor: feedback?.ok ? "var(--color-primary-fixed)" : "var(--color-error-container)", color: feedback?.ok ? "var(--color-on-primary-fixed)" : "var(--color-on-error-container)", fontFamily: "var(--font-body)", fontSize: "0.85rem", fontWeight: 600 }}>
              <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                {feedback?.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {feedback?.text}
              </span>
              <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss message" style={{ border: "none", background: "transparent", cursor: "pointer", color: "inherit", display: "flex" }}><X size={15} /></button>
            </div>
          </AnimatedDropdown>

          {/* Tabs */}
          <div className="no-scrollbar" style={{ display: "flex", gap: "0.375rem", overflowX: "auto", padding: "0.375rem", backgroundColor: "white", border: "1px solid var(--color-outline-variant)", borderRadius: "0.875rem", marginBottom: "1.5rem", width: "fit-content", maxWidth: "100%" }}>
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)}
                  style={{ position: "relative", display: "flex", alignItems: "center", gap: "0.4375rem", padding: "0.5rem 0.9375rem", borderRadius: "0.625rem", border: "none", cursor: "pointer", backgroundColor: "transparent", color: active ? "white" : "var(--color-on-surface-variant)", fontFamily: "var(--font-label)", fontSize: "0.8125rem", fontWeight: 700, whiteSpace: "nowrap" }}>
                  <LayoutPill layoutId="admin-center-tab" active={active} style={{ position: "absolute", inset: 0, borderRadius: "0.625rem", backgroundColor: "var(--color-primary)", zIndex: 0 }} />
                  <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: "0.4375rem" }}>{t.icon} {t.label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}><Loader2 size={28} color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} /></div>
          ) : (
            <>
              {/* ── OVERVIEW ── */}
              {tab === "overview" && overview && (
                <FadeUp>
                  <StaggerGrid style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: "0.875rem", marginBottom: "1.5rem" }}>
                    {[
                      { label: "Users", value: String(overview.kpis.users), sub: `${overview.kpis.activeInstructors} active instructors`, icon: <Users size={18} /> },
                      { label: "Published Lessons", value: String(overview.kpis.publishedLessons), sub: `${overview.kpis.hiddenLessons} hidden/archived`, icon: <BookOpen size={18} /> },
                      { label: "Bookings", value: String(overview.kpis.bookings), sub: `${overview.kpis.featuredLessons} featured lessons`, icon: <CalendarCheck size={18} /> },
                      { label: "Gross Volume", value: formatRwf(overview.kpis.gross), sub: "All purchases", icon: <Receipt size={18} />, dark: true },
                      { label: "Instructors (80%)", value: formatRwf(overview.kpis.tutorPayout), sub: "Escrow payouts", icon: <GraduationCap size={18} /> },
                      { label: "Platform (20%)", value: formatRwf(overview.kpis.platformCut), sub: "Commission", icon: <Star size={18} /> },
                    ].map((kpi) => (
                      <StaggerItem key={kpi.label}>
                        <div style={{ ...CARD, backgroundColor: kpi.dark ? "var(--color-obsidian)" : "var(--color-surface-container-lowest)", color: kpi.dark ? "white" : "var(--color-on-surface)", padding: "1rem", display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                          <div>
                            <p style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: kpi.dark ? "rgba(255,255,255,0.65)" : "var(--color-on-surface-variant)", margin: "0 0 0.25rem" }}>{kpi.label}</p>
                            <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.25rem", fontWeight: 700, margin: "0 0 0.1875rem" }}>{kpi.value}</p>
                            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.7rem", color: kpi.dark ? "rgba(255,255,255,0.55)" : "var(--color-on-surface-variant)", margin: 0 }}>{kpi.sub}</p>
                          </div>
                          <span style={{ color: kpi.dark ? "var(--color-primary-container)" : "var(--color-primary)" }}>{kpi.icon}</span>
                        </div>
                      </StaggerItem>
                    ))}
                  </StaggerGrid>

                  <div style={CARD}>
                    <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--color-outline-variant)" }}>
                      <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, margin: 0 }}>Recent Activity Feed</h2>
                    </div>
                    <div style={{ maxHeight: "480px", overflowY: "auto" }}>
                      {overview.feed.length === 0 && <p style={{ padding: "2rem", textAlign: "center", color: "var(--color-on-surface-variant)" }}>No activity yet.</p>}
                      {overview.feed.map((item) => (
                        <div key={item.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 1.25rem", borderBottom: "1px solid var(--color-outline-variant)" }}>
                          <StatusPill label={item.kind} tone={item.kind === "admin" ? "emerald" : item.kind === "booking" ? "amber" : "neutral"} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.85rem", fontWeight: 600, margin: 0, color: "var(--color-on-surface)" }}>{item.title}</p>
                            <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{item.detail}</p>
                          </div>
                          <span style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", color: "var(--color-on-surface-variant)", whiteSpace: "nowrap" }}>{fmtDate(item.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </FadeUp>
              )}

              {/* ── USERS & ACCESS ── */}
              {tab === "users" && (
                <FadeUp>
                  <div style={{ ...CARD, padding: "1rem", marginBottom: "1rem", display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
                    <div style={{ position: "relative", flex: "1 1 240px", maxWidth: "330px" }}>
                      <Search size={15} style={{ position: "absolute", left: "0.625rem", top: "50%", transform: "translateY(-50%)", color: "var(--color-outline)" }} />
                      <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search name, ID, or UUID…" style={{ ...INPUT, width: "100%", paddingLeft: "2rem" }} />
                    </div>
                    <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} style={INPUT}>
                      <option value="all">All roles</option>
                      <option value="student">Learner</option>
                      <option value="tutor">Instructor</option>
                      <option value="admin">Admin</option>
                    </select>
                    <span style={{ marginLeft: "auto", fontFamily: "var(--font-label)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)" }}>{filteredUsers.length} users</span>
                  </div>

                  <div style={{ ...CARD, overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>{["User", "Role", "Activity", "Status", "Actions"].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {filteredUsers.map((u) => (
                          <tr key={u.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                            <td style={TD}>
                              <p style={{ fontWeight: 700, margin: 0 }}>{u.full_name || "Unnamed"}</p>
                              <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{u.id.slice(0, 8)} · {fmtDate(u.created_at)}</p>
                            </td>
                            <td style={TD}>
                              <select disabled={busy} value={u.role} onChange={(e) => void mutate("/api/admin/users", "PATCH", { userId: u.id, role: e.target.value })} style={INPUT}>
                                <option value="student">Learner</option><option value="tutor">Instructor</option><option value="admin">Admin</option>
                              </select>
                            </td>
                            <td style={TD}><span style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)" }}>{u.lessonCount} lessons · {u.bookingCount} bookings</span></td>
                            <td style={TD}>{u.is_suspended ? <StatusPill label="Suspended" tone="red" /> : <StatusPill label="Active" tone="emerald" />}</td>
                            <td style={TD}>
                              <button type="button" disabled={busy} onClick={() => { setSuspendUserId(suspendUserId === u.id ? null : u.id); setSuspendReason(""); }}
                                style={{ padding: "0.375rem 0.6875rem", borderRadius: "0.5rem", border: "1px solid var(--color-outline-variant)", backgroundColor: "white", cursor: "pointer", color: u.is_suspended ? "var(--color-primary)" : "var(--color-error)", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>
                                {u.is_suspended ? "Unsuspend" : "Suspend"}
                              </button>
                            </td>
                          </tr>
                        ))}
                        {suspendUserId && (
                          <tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                            <td colSpan={5} style={TD}>
                              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                                <input value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} placeholder="Suspension reason (optional)" style={{ ...INPUT, flex: "1 1 220px" }} />
                                <button type="button" disabled={busy} onClick={async () => {
                                  const target = users.find((x) => x.id === suspendUserId);
                                  await mutate("/api/admin/users", "PATCH", { userId: suspendUserId, isSuspended: !(target?.is_suspended ?? false), suspendedReason: suspendReason || null });
                                  setSuspendUserId(null);
                                }} style={{ padding: "0.375rem 0.875rem", borderRadius: "0.5rem", border: "none", backgroundColor: "var(--color-primary)", color: "white", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>
                                  Confirm
                                </button>
                                <button type="button" onClick={() => setSuspendUserId(null)} style={{ padding: "0.375rem 0.625rem", borderRadius: "0.5rem", border: "1px solid var(--color-outline-variant)", backgroundColor: "white", cursor: "pointer", fontSize: "0.75rem" }}>Cancel</button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </FadeUp>
              )}

              {/* ── LESSONS & CATALOG ── */}
              {tab === "lessons" && (
                <FadeUp>
                  <div style={{ ...CARD, padding: "1rem", marginBottom: "1rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                    <select value={lessonCategory} onChange={(e) => setLessonCategory(e.target.value)} style={INPUT}>
                      <option value="all">All categories</option>
                      {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                    <select value={lessonStatus} onChange={(e) => setLessonStatus(e.target.value)} style={INPUT}>
                      <option value="all">All statuses</option>
                      {MODERATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select value={lessonInstructor} onChange={(e) => setLessonInstructor(e.target.value)} style={INPUT}>
                      <option value="all">All instructors</option>
                      {instructorOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                    </select>
                    <span style={{ marginLeft: "auto", fontFamily: "var(--font-label)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)" }}>{filteredLessons.length} lessons</span>
                  </div>
                  <div style={{ ...CARD, overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>{["Lesson", "Category", "Instructor", "Campus Tag", "Status", "Featured", "Delete"].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {filteredLessons.map((l) => (
                          <tr key={l.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                            <td style={{ ...TD, maxWidth: "200px" }}><p className="line-clamp-1" style={{ fontWeight: 700, margin: 0 }}>{l.title}</p><p style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{l.course_code || l.id.slice(0, 8)}</p></td>
                            <td style={TD}><select disabled={busy} value={l.category} onChange={(e) => void mutate("/api/admin/lessons", "PATCH", { lessonId: l.id, category: e.target.value })} style={INPUT}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></td>
                            <td style={TD}><input disabled={busy} defaultValue={l.instructor_name ?? ""} onBlur={(e) => { if (e.target.value !== (l.instructor_name ?? "")) void mutate("/api/admin/lessons", "PATCH", { lessonId: l.id, instructorName: e.target.value }); }} style={{ ...INPUT, width: "145px" }} /></td>
                            <td style={TD}><select disabled={busy} value={l.campus_tag ?? ""} onChange={(e) => void mutate("/api/admin/lessons", "PATCH", { lessonId: l.id, campusTag: e.target.value || null })} style={{ ...INPUT, maxWidth: "150px" }}><option value="">None</option>{BETA_CAMPUS_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}</select></td>
                            <td style={TD}><select disabled={busy} value={l.moderation_status} onChange={(e) => void mutate("/api/admin/lessons", "PATCH", { lessonId: l.id, moderationStatus: e.target.value })} style={INPUT}>{MODERATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></td>
                            <td style={TD}><button type="button" disabled={busy} onClick={() => void mutate("/api/admin/lessons", "PATCH", { lessonId: l.id, featured: !l.featured })} style={{ padding: "0.3125rem 0.5rem", borderRadius: "0.5rem", border: "1px solid var(--color-outline-variant)", backgroundColor: l.featured ? "var(--color-secondary-container)" : "white", color: l.featured ? "var(--color-on-secondary-container)" : "var(--color-on-surface-variant)", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.25rem", fontSize: "0.75rem", fontWeight: 700 }}><Star size={13} fill={l.featured ? "currentColor" : "none"} /> {l.featured ? "Featured" : "Feature"}</button></td>
                            <td style={TD}><button type="button" disabled={busy} onClick={() => { if (window.confirm(`Delete "${l.title}"? This cannot be undone.`)) void mutate(`/api/admin/lessons?id=${l.id}`, "DELETE"); }} title="Delete lesson" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--color-error)" }}><Trash2 size={16} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </FadeUp>
              )}

              {/* ── TUTORS ── */}
              {tab === "tutors" && (
                <FadeUp>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.875rem", flexWrap: "wrap", gap: "0.75rem" }}>
                    <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.0625rem", fontWeight: 700, margin: 0 }}>Manual Tutors Directory</h2>
                    <button type="button" onClick={() => setShowTutorForm((v) => !v)} style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.5rem 0.875rem", borderRadius: "0.5rem", backgroundColor: "var(--color-primary)", color: "white", border: "none", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700 }}><Plus size={15} /> Add Tutor</button>
                  </div>

                  {showTutorForm && (
                    <div style={{ ...CARD, padding: "1rem", marginBottom: "1rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.75rem", alignItems: "end" }}>
                      <label><p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, margin: "0 0 0.25rem" }}>Name</p><input value={newTutor.name} onChange={(e) => setNewTutor({ ...newTutor, name: e.target.value })} style={{ ...INPUT, width: "100%" }} /></label>
                      <label><p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, margin: "0 0 0.25rem" }}>Title</p><input value={newTutor.title} onChange={(e) => setNewTutor({ ...newTutor, title: e.target.value })} style={{ ...INPUT, width: "100%" }} /></label>
                      <div><p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, margin: "0 0 0.25rem" }}>Categories</p><div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>{CATEGORIES.map((c) => (
                        <button key={c.id} type="button" onClick={() => setNewTutor({ ...newTutor, categories: newTutor.categories.includes(c.id) ? newTutor.categories.filter((x) => x !== c.id) : [...newTutor.categories, c.id] })} style={{ padding: "0.25rem 0.5rem", borderRadius: "9999px", border: "1px solid var(--color-outline-variant)", backgroundColor: newTutor.categories.includes(c.id) ? "var(--color-primary-fixed)" : "white", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.675rem", fontWeight: 700 }}>{c.label}</button>
                      ))}</div></div>
                      <button type="button" disabled={busy || !newTutor.name.trim()} onClick={async () => {
                        await mutate("/api/admin/tutors", "POST", newTutor);
                        setNewTutor({ name: "", title: "", categories: ["academics"] }); setShowTutorForm(false);
                      }} style={{ height: "34px", borderRadius: "0.5rem", border: "none", backgroundColor: "var(--color-primary)", color: "white", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700 }}>Save Tutor</button>
                    </div>
                  )}

                  <div style={{ ...CARD, overflowX: "auto", marginBottom: "1.5rem" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>{["Tutor", "Categories", "Lessons", "Approved", "Delete"].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {manual.map((t) => (
                          <tr key={t.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                            <td style={TD}><p style={{ fontWeight: 700, margin: 0 }}>{t.name}</p><p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{t.title} · {fmtDate(t.created_at)}</p></td>
                            <td style={TD}><div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>{t.categories.map((c) => <StatusPill key={c} label={c} tone="neutral" />)}</div></td>
                            <td style={TD}>{t.lessonCount}</td>
                            <td style={TD}><button type="button" disabled={busy} onClick={() => void mutate("/api/admin/tutors", "PATCH", { source: "manual", id: t.id, approved: !t.approved })}><StatusPill label={t.approved ? "Approved" : "Disabled"} tone={t.approved ? "emerald" : "red"} /></button></td>
                            <td style={TD}><button type="button" disabled={busy} onClick={() => { if (window.confirm(`Remove ${t.name}?`)) void mutate(`/api/admin/tutors?id=${t.id}`, "DELETE"); }} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--color-error)" }}><Trash2 size={16} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.0625rem", fontWeight: 700, margin: "0 0 0.875rem" }}>Registered Instructors</h2>
                  <div style={{ ...CARD, overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>{["Instructor", "Category", "Lessons", "Bookings", "Approved", "Suspended"].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {registered.map((r) => (
                          <tr key={r.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                            <td style={TD}><p style={{ fontWeight: 700, margin: 0 }}>{r.full_name || "Unnamed"}</p><p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{r.headline || r.email}</p></td>
                            <td style={TD}><select disabled={busy} value={r.category ?? "academics"} onChange={(e) => void mutate("/api/admin/tutors", "PATCH", { source: "registered", id: r.id, categories: [e.target.value] })} style={INPUT}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></td>
                            <td style={TD}>{r.lessonCount}</td>
                            <td style={TD}>{r.bookingCount}</td>
                            <td style={TD}><button type="button" disabled={busy} onClick={() => void mutate("/api/admin/tutors", "PATCH", { source: "registered", id: r.id, approved: !r.tutor_approved })}><StatusPill label={r.tutor_approved ? "Approved" : "Disabled"} tone={r.tutor_approved ? "emerald" : "red"} /></button></td>
                            <td style={TD}>{r.is_suspended ? <StatusPill label="Suspended" tone="red" /> : <StatusPill label="Active" tone="emerald" />}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </FadeUp>
              )}

              {/* ── BOOKINGS & PAYMENT VERIFICATION ── */}
              {tab === "bookings" && (
                <FadeUp>
                  <div style={{ ...CARD, overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>{["Date", "Lesson", "Learner", "Mode / Price", "Payment / Contact", "Status"].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {bookings.map((b) => {
                          const mode = LEARNING_MODES.find((m) => m.id === b.tier_type);
                          return (
                            <tr key={b.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                              <td style={TD}>{fmtDate(b.created_at)}</td>
                              <td style={TD}><p className="line-clamp-1" style={{ fontWeight: 700, margin: 0, maxWidth: "190px" }}>{b.lessons?.title ?? b.lesson_id.slice(0, 8)}</p></td>
                              <td style={TD}>{b.profiles?.full_name || b.student_id.slice(0, 8)}</td>
                              <td style={TD}><StatusPill label={`${mode?.shortLabel ?? b.tier_type} · ${formatRwf(b.price_rwf)}`} tone="amber" /></td>
                              <td style={TD}><span style={{ fontFamily: "var(--font-label)", fontSize: "0.72rem", color: "var(--color-on-surface-variant)" }}>{b.payment_method || "—"} {b.phone_number || ""}</span></td>
                              <td style={TD}><select disabled={busy} value={b.status} onChange={(e) => void mutate("/api/admin/bookings", "PATCH", { bookingId: b.id, status: e.target.value })} style={INPUT}>{ADMIN_BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}{!ADMIN_BOOKING_STATUSES.includes(b.status as AdminBookingStatus) && <option value={b.status}>{b.status}</option>}</select></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </FadeUp>
              )}

              {/* ── LEDGER & AUDIT LOG ── */}
              {tab === "audit" && (
                <FadeUp>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.875rem", marginBottom: "1.5rem" }}>
                    {[
                      { label: "Gross Volume", value: formatRwf(ledger?.total_gross ?? 0) },
                      { label: "Instructor Payouts (80%)", value: formatRwf(ledger?.total_tutor ?? 0) },
                      { label: "Platform Revenue (20%)", value: formatRwf(ledger?.total_platform ?? 0) },
                      { label: "Net Margin", value: `${ledger?.net_margin_pct ?? 0}%` },
                    ].map((k) => (
                      <div key={k.label} style={CARD}>
                        <p style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--color-on-surface-variant)", margin: "0 0 0.25rem" }}>{k.label}</p>
                        <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>{k.value}</p>
                      </div>
                    ))}
                  </div>

                  <div style={{ ...CARD, overflowX: "auto" }}>
                    <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--color-outline-variant)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}><ShieldAlert size={18} color="var(--color-primary)" /> Admin Audit Log</h2>
                      <Link href="/admin/ledger" style={{ fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 700, color: "var(--color-primary)", textDecoration: "none" }}>Open category ledger →</Link>
                    </div>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead><tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>{["Time", "Action", "Target", "Admin", "Details"].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                      <tbody>
                        {audit.map((a) => (
                          <tr key={a.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                            <td style={TD}>{fmtDate(a.created_at)}</td>
                            <td style={TD}><StatusPill label={a.action} tone="emerald" /></td>
                            <td style={TD}>{a.target_type}{a.target_id ? ` · ${a.target_id.slice(0, 8)}` : ""}</td>
                            <td style={TD}>{a.admin_id?.slice(0, 8) ?? "system"}</td>
                            <td style={{ ...TD, maxWidth: "220px", color: "var(--color-on-surface-variant)" }} className="line-clamp-1">{typeof a.metadata === "object" ? JSON.stringify(a.metadata).slice(0, 120) : String(a.metadata ?? "")}</td>
                          </tr>
                        ))}
                        {audit.length === 0 && <tr><td colSpan={5} style={{ padding: "2rem", textAlign: "center", color: "var(--color-on-surface-variant)" }}>No admin mutations recorded yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </FadeUp>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
