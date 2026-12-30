"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FadeUp, StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useApp } from "@/context/AppContext";
import { getOptionalSupabaseClient } from "@/lib/supabase";
import { getAdminRevenueSummary, getLessonCountByCategory, getWalletTransactions } from "@/lib/db";
import { CATEGORIES, PLATFORM_NAME, formatRwf, type CategoryId } from "@/lib/platform";
import { Settings, Receipt, ArrowLeft, Banknote, ArrowLeftRight, ShoppingBag, CalendarCheck, BarChart3, Users } from "lucide-react";

function fmt(n: number) {
  return n.toLocaleString("en-US");
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
  } catch { return iso.slice(0, 10); }
}

export default function AdminPage() {
  const { walletTransactions: ctxTxns, lessons, purchases, bookings, creatorLessons, getPlatformRevenue } = useApp();

  const [sbRevenue, setSbRevenue] = useState<{ platformRevenue: number; tutorPayouts: number; gmv: number; transactionCount: number } | null>(null);
  const [sbCategories, setSbCategories] = useState<Partial<Record<CategoryId, number>> | null>(null);
  const [sbTxns, setSbTxns] = useState<Array<{ id: string; total_amount: number; tutor_cut: number; platform_cut: number; created_at: string; lessons: { title: string; course_code: string } | null; tutor_id: string | null }> | null>(null);

  useEffect(() => {
    const sb = getOptionalSupabaseClient();
    if (!sb) return;
    let active = true;
    void getAdminRevenueSummary(sb).then((r) => { if (active) setSbRevenue(r); }).catch(() => {});
    void getLessonCountByCategory(sb).then((c) => { if (active) setSbCategories(c); }).catch(() => {});
    void getWalletTransactions(sb).then((t) => { if (active) setSbTxns(t as typeof sbTxns); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const totalRevenue = sbRevenue?.platformRevenue ?? getPlatformRevenue();
  const totalTutorPayout = sbRevenue?.tutorPayouts ?? ctxTxns.reduce((s, t) => s + t.tutorCut, 0);
  const totalGMV = sbRevenue?.gmv ?? ctxTxns.reduce((s, t) => s + t.totalAmount, 0);
  const totalTransactions = sbRevenue?.transactionCount ?? ctxTxns.length;
  const totalPurchases = purchases.length;
  const totalBookings = bookings.length;
  const completedBookings = bookings.filter((b) => b.status === "completed").length;

  const walletTransactions = sbTxns ?? ctxTxns;

  const byCategory = CATEGORIES.map((c) => {
    const catalogCount = lessons.filter((l) => l.category === c.id).length;
    const sbCount = sbCategories?.[c.id] ?? 0;
    const localCreatorCount = creatorLessons.filter((cl) => cl.category === c.id).length;
    const published = Math.max(sbCount, catalogCount);
    return { id: c.id, label: c.label, lessons: published, creatorLessons: localCreatorCount, total: published + localCreatorCount };
  }).sort((a, b) => b.total - a.total);

  const maxCategoryTotal = Math.max(...byCategory.map((c) => c.total), 1);

  const uniqueTutors = [...new Set(walletTransactions.map((t) => "tutor_id" in t ? (t as { tutor_id: string | null }).tutor_id ?? "" : (t as { tutorId: string }).tutorId).filter(Boolean))];
  const tutorRows = uniqueTutors.map((tutorId) => {
    const txns = walletTransactions.filter((t) => ("tutor_id" in t ? (t as { tutor_id: string | null }).tutor_id : (t as { tutorId: string }).tutorId) === tutorId);
    const lesson = lessons.find((l) => l.tutorId === tutorId);
    const tutorCutKey = (t: typeof txns[0]) => "tutor_cut" in t ? (t as { tutor_cut: number }).tutor_cut : (t as { tutorCut: number }).tutorCut;
    const platformCutKey = (t: typeof txns[0]) => "platform_cut" in t ? (t as { platform_cut: number }).platform_cut : (t as { platformCut: number }).platformCut;
    const totalAmountKey = (t: typeof txns[0]) => "total_amount" in t ? (t as { total_amount: number }).total_amount : (t as { totalAmount: number }).totalAmount;
    return {
      tutorId,
      name: lesson?.instructor.name ?? tutorId,
      sessions: txns.length,
      earned: txns.reduce((s, t) => s + tutorCutKey(t), 0),
      platformFees: txns.reduce((s, t) => s + platformCutKey(t), 0),
      gmv: txns.reduce((s, t) => s + totalAmountKey(t), 0),
    };
  }).sort((a, b) => b.earned - a.earned);

  return (
    <>
      <Header />
      <main style={{ width: "100%", minHeight: "100vh", backgroundColor: "var(--color-surface)" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2rem" }}>
          {/* Page header */}
          <FadeUp style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", marginBottom: "2rem" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.5rem" }}>
                <div style={{ width: "2.5rem", height: "2.5rem", borderRadius: "0.75rem", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Settings size={22} color="white" />
                </div>
                <div>
                  <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "1.5rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0 }}>Platform Admin</h1>
                  <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, color: "var(--color-on-surface-variant)", margin: 0, textTransform: "uppercase", letterSpacing: "0.08em" }}>{PLATFORM_NAME} · Commission &amp; Revenue</p>
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link href="/admin/ledger" style={{ display: "flex", alignItems: "center", gap: "0.375rem", padding: "0.5rem 1rem", borderRadius: "0.625rem", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, textDecoration: "none" }}>
                <Receipt size={16} /> Full Commission Ledger
              </Link>
              <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.375rem", padding: "0.5rem 1rem", borderRadius: "0.625rem", backgroundColor: "var(--color-surface-container-lowest)", color: "var(--color-on-surface-variant)", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, textDecoration: "none" }}>
                <ArrowLeft size={16} /> Back to Explore
              </Link>
            </div>
          </FadeUp>

          {/* KPI bento */}
          <StaggerGrid style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
            {[
              { label: "Platform Revenue (20%)", value: `${fmt(totalRevenue)} RWF`, iconNode: <Banknote size={22} color="var(--color-primary)" />, iconBg: "var(--color-primary-fixed)", highlight: true },
              { label: "Total Instructor Payouts (80%)", value: `${fmt(totalTutorPayout)} RWF`, iconNode: <Banknote size={22} color="var(--color-secondary)" />, iconBg: "var(--color-secondary-container)", highlight: false },
              { label: "Gross Merchandise Value", value: `${fmt(totalGMV)} RWF`, iconNode: <Receipt size={22} color="var(--color-on-surface-variant)" />, iconBg: "var(--color-surface-container-highest)", highlight: false },
              { label: "Transactions", value: String(totalTransactions), iconNode: <ArrowLeftRight size={22} color="var(--color-on-surface-variant)" />, iconBg: "var(--color-surface-container-high)", highlight: false },
              { label: "Total Purchases", value: String(totalPurchases), iconNode: <ShoppingBag size={22} color="var(--color-on-surface-variant)" />, iconBg: "var(--color-surface-container-high)", highlight: false },
              { label: "Sessions Completed", value: `${completedBookings} / ${totalBookings}`, iconNode: <CalendarCheck size={22} color="var(--color-secondary)" />, iconBg: "var(--color-secondary-container)", highlight: false },
            ].map((kpi) => (
              <StaggerItem key={kpi.label} hoverLift className="card-lift" style={{ backgroundColor: kpi.highlight ? "var(--color-obsidian)" : "var(--color-surface-container-lowest)", border: "1px solid var(--color-outline-variant)", borderRadius: "1rem", padding: "1rem", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <p style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: kpi.highlight ? "rgba(255,255,255,0.75)" : "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 0.3rem" }}>{kpi.label}</p>
                  <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.25rem", fontWeight: 700, color: kpi.highlight ? "white" : "var(--color-on-surface)", margin: 0, lineHeight: 1.2 }}>{kpi.value}</p>
                </div>
                <div style={{ width: "2.5rem", height: "2.5rem", borderRadius: "0.625rem", backgroundColor: kpi.highlight ? "rgba(255,255,255,0.2)" : kpi.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {kpi.iconNode}
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>

          {/* Two-column section */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
            <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", padding: "1.5rem" }}>
              <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <BarChart3 size={20} color="var(--color-primary)" /> Active Lessons by Category
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                {byCategory.map((c) => (
                  <div key={c.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                      <span style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-on-surface)" }}>{c.label}</span>
                      <span style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", color: "var(--color-on-surface-variant)" }}>
                        {c.total} lesson{c.total !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <div style={{ height: "0.5rem", borderRadius: "9999px", backgroundColor: "var(--color-surface-container)", overflow: "hidden" }}>
                      <div style={{ height: "100%", borderRadius: "9999px", backgroundColor: c.total > 0 ? "var(--color-primary)" : "transparent", width: `${(c.total / maxCategoryTotal) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", overflow: "hidden" }}>
              <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--color-outline-variant)" }}>
                <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Users size={20} color="var(--color-secondary)" /> Instructor Earnings
                </h2>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: "0.8rem" }}>
                  <thead>
                    <tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                      {["Instructor", "Sessions", "Earned (80%)", "Platform (20%)"].map((h) => (
                        <th key={h} style={{ padding: "0.625rem 1rem", textAlign: "left", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tutorRows.length === 0 && (
                      <tr><td colSpan={4} style={{ padding: "2rem", textAlign: "center", color: "var(--color-on-surface-variant)" }}>No transactions yet.</td></tr>
                    )}
                    {tutorRows.map((r) => (
                      <tr key={r.tutorId} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 600, color: "var(--color-on-surface)" }}>{r.name}</td>
                        <td style={{ padding: "0.625rem 1rem", color: "var(--color-on-surface-variant)" }}>{r.sessions}</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-secondary)" }}>{formatRwf(r.earned)}</td>
                        <td style={{ padding: "0.625rem 1rem", color: "var(--color-on-surface-variant)" }}>{formatRwf(r.platformFees)}</td>
                      </tr>
                    ))}
                  </tbody>
                  {tutorRows.length > 0 && (
                    <tfoot>
                      <tr style={{ backgroundColor: "var(--color-surface-container-low)", borderTop: "2px solid var(--color-outline-variant)" }}>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-on-surface)" }}>Total</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700 }}>{tutorRows.reduce((s, r) => s + r.sessions, 0)}</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-secondary)" }}>{formatRwf(totalTutorPayout)}</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700 }}>{formatRwf(totalRevenue)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>

          {/* Full transaction ledger */}
          <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", overflow: "hidden" }}>
            <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--color-outline-variant)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Receipt size={20} color="var(--color-primary)" /> Full Transaction Ledger
              </h2>
              <span style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)" }}>{walletTransactions.length} record{walletTransactions.length !== 1 ? "s" : ""}</span>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                    {["Date", "Transaction ID", "Lesson", "Instructor", "Total Paid", "Instructor (80%)", "Platform (20%)"].map((h) => (
                      <th key={h} style={{ padding: "0.625rem 1rem", textAlign: "left", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {walletTransactions.length === 0 && (
                    <tr><td colSpan={7} style={{ padding: "2.5rem", textAlign: "center", color: "var(--color-on-surface-variant)" }}>No transactions yet.</td></tr>
                  )}
                  {[...walletTransactions].reverse().map((t) => {
                    const isSb = "total_amount" in t;
                    const lessonId = isSb ? ((t as { lesson_id?: string | null }).lesson_id ?? "") : (t as { lessonId: string }).lessonId;
                    const tutorId = isSb ? ((t as { tutor_id?: string | null }).tutor_id ?? "") : (t as { tutorId: string }).tutorId;
                    const total = isSb ? (t as { total_amount: number }).total_amount : (t as { totalAmount: number }).totalAmount;
                    const tutor = isSb ? (t as { tutor_cut: number }).tutor_cut : (t as { tutorCut: number }).tutorCut;
                    const platform = isSb ? (t as { platform_cut: number }).platform_cut : (t as { platformCut: number }).platformCut;
                    const lesson = lessons.find((l) => l.id === lessonId);
                    const tutorInfo = lessons.find((l) => l.tutorId === tutorId);
                    const lessonTitle = isSb
                      ? ((t as { lessons?: { title: string } | null }).lessons?.title ?? lessonId)
                      : (lesson?.title ?? lessonId);
                    return (
                      <tr key={t.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                        <td style={{ padding: "0.625rem 1rem", color: "var(--color-on-surface-variant)", whiteSpace: "nowrap" }}>{formatDate("created_at" in t ? (t as { created_at: string }).created_at : (t as { createdAt: string }).createdAt)}</td>
                        <td style={{ padding: "0.625rem 1rem" }}>
                          <span style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", backgroundColor: "var(--color-surface-container)", color: "var(--color-on-surface-variant)", padding: "0.125rem 0.5rem", borderRadius: "0.25rem" }}>{t.id}</span>
                        </td>
                        <td style={{ padding: "0.625rem 1rem", maxWidth: "14rem" }}>
                          <span className="line-clamp-1" style={{ display: "block", color: "var(--color-on-surface)" }}>{lessonTitle}</span>
                        </td>
                        <td style={{ padding: "0.625rem 1rem", color: "var(--color-on-surface-variant)" }}>{tutorInfo?.instructor.name ?? tutorId}</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 600 }}>{formatRwf(total)}</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-secondary)" }}>{formatRwf(tutor)}</td>
                        <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-primary)" }}>{formatRwf(platform)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                {walletTransactions.length > 0 && (
                  <tfoot>
                    <tr style={{ backgroundColor: "var(--color-surface-container-low)", borderTop: "2px solid var(--color-outline-variant)" }}>
                      <td colSpan={4} style={{ padding: "0.625rem 1rem", fontWeight: 700, fontFamily: "var(--font-label)" }}>Grand Total</td>
                      <td style={{ padding: "0.625rem 1rem", fontWeight: 700, fontFamily: "var(--font-label)" }}>{formatRwf(totalGMV)}</td>
                      <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-secondary)", fontFamily: "var(--font-label)" }}>{formatRwf(totalTutorPayout)}</td>
                      <td style={{ padding: "0.625rem 1rem", fontWeight: 700, color: "var(--color-primary)", fontFamily: "var(--font-label)" }}>{formatRwf(totalRevenue)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
