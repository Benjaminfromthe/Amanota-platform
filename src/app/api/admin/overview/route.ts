/**
 * GET /api/admin/overview
 * KPIs + chronological activity feed across users, lessons, bookings, and admin actions.
 */

import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/admin-auth";
import { adminErrorResponse } from "@/lib/admin-api";

export async function GET() {
  const auth = await getAdminContext("view_audit_log");
  if (!auth.ok) return adminErrorResponse(auth);
  const { sb } = auth.ctx;

  let profiles = await sb.from("profiles").select("id, full_name, role, is_suspended, tutor_approved, created_at");
  if (profiles.error && /is_suspended|tutor_approved/i.test(profiles.error.message)) {
    console.warn("[admin/overview] 007 columns missing; using base profile columns");
    profiles = await sb.from("profiles").select("id, full_name, role, created_at");
  }
  let lessons = await sb.from("lessons").select("id, title, category, moderation_status, featured, creator_id, created_at");
  if (lessons.error && /moderation_status|featured/i.test(lessons.error.message)) {
    console.warn("[admin/overview] 007 lesson columns missing; using base lesson columns");
    lessons = await sb.from("lessons").select("id, title, category, is_published, creator_id, created_at") as typeof lessons;
  }
  const [bookings, auditRes, walletTxns] = await Promise.all([
    sb.from("bookings").select("id, lesson_id, student_id, tier_type, price_rwf, status, created_at"),
    sb.from("admin_audit_logs").select("id, admin_id, action, target_type, target_id, metadata, created_at").order("created_at", { ascending: false }).limit(40),
    sb.from("wallet_transactions").select("total_amount, tutor_cut, platform_cut"),
  ]);
  const audit = auditRes.error && /admin_audit_logs|does not exist/i.test(auditRes.error.message)
    ? { data: [], error: null }
    : auditRes;

  if (profiles.error || lessons.error || bookings.error || audit.error || walletTxns.error) {
    const detail = profiles.error?.message || lessons.error?.message || bookings.error?.message || audit.error?.message || walletTxns.error?.message;
    console.error("[admin/overview] query failed:", detail);
    return NextResponse.json({ error: detail }, { status: 500 });
  }

  const profileRows = profiles.data ?? [];
  const lessonRows = lessons.data ?? [];
  const bookingRows = bookings.data ?? [];
  const auditRows = audit.data ?? [];
  const txRows = walletTxns.data ?? [];

  const feed = [
    ...profileRows.map((p) => ({
      id: `signup-${p.id}`, kind: "signup", created_at: p.created_at,
      title: `${p.full_name || "New member"} joined`, detail: `Role: ${p.role}`, targetId: p.id,
    })),
    ...lessonRows.map((l) => ({
      id: `lesson-${l.id}`, kind: "lesson", created_at: l.created_at,
      title: `Lesson published: ${l.title}`, detail: `${l.category} · ${(l as { moderation_status?: string }).moderation_status ?? ((l as { is_published?: boolean }).is_published ? "published" : "hidden")}`, targetId: l.id,
    })),
    ...bookingRows.map((b) => ({
      id: `booking-${b.id}`, kind: "booking", created_at: b.created_at,
      title: `Booking created (${b.price_rwf} RWF)`, detail: `${b.tier_type} · ${b.status}`, targetId: b.id,
    })),
    ...auditRows.map((a) => ({
      id: `audit-${a.id}`, kind: "admin", created_at: a.created_at,
      title: `Admin action: ${a.action}`, detail: `${a.target_type}${a.target_id ? ` · ${a.target_id.slice(0, 8)}` : ""}`, targetId: a.id,
    })),
  ].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 40);

  const gross = txRows.reduce((s, t) => s + Number(t.total_amount ?? 0), 0);
  const tutorPayout = txRows.reduce((s, t) => s + Number(t.tutor_cut ?? 0), 0);
  const platformCut = txRows.reduce((s, t) => s + Number(t.platform_cut ?? 0), 0);

  return NextResponse.json({
    kpis: {
      users: profileRows.length,
      activeInstructors: profileRows.filter((p) => p.role === "tutor" && !(p as { is_suspended?: boolean }).is_suspended && ((p as { tutor_approved?: boolean }).tutor_approved ?? true)).length,
      publishedLessons: lessonRows.filter((l) => (l as { moderation_status?: string }).moderation_status ? l.moderation_status === "published" : (l as { is_published?: boolean }).is_published !== false).length,
      hiddenLessons: lessonRows.filter((l) => (l as { moderation_status?: string }).moderation_status ? l.moderation_status !== "published" : (l as { is_published?: boolean }).is_published === false).length,
      featuredLessons: lessonRows.filter((l) => Boolean((l as { featured?: boolean }).featured)).length,
      bookings: bookingRows.length,
      gross,
      tutorPayout,
      platformCut,
    },
    feed,
  });
}
