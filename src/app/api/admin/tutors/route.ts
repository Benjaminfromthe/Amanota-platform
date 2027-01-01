/**
 * GET/POST/PATCH/DELETE /api/admin/tutors
 * Manage registered tutor profiles and the server-backed manual tutor directory.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, writeAuditLog } from "@/lib/admin-auth";
import { BETA_CAMPUS_TAGS, isCategoryId } from "@/lib/platform";

export async function GET() {
  const auth = await getAdminContext("manage_tutors");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { sb } = auth.ctx;

  let registered = await sb.from("profiles").select("id, full_name, headline, bio, category, campus_tag, avatar_url, role, is_suspended, tutor_approved, created_at").eq("role", "tutor").order("created_at", { ascending: false });
  if (registered.error && /column.*does not exist|42703/i.test(registered.error.message)) {
    console.warn("[admin/tutors] 007 columns missing; using base profile columns");
    registered = await sb.from("profiles").select("id, full_name, headline, bio, category, campus_tag, avatar_url, role, created_at").eq("role", "tutor").order("created_at", { ascending: false }) as typeof registered;
  }
  const manualRes = await sb.from("manual_tutors").select("*").order("created_at", { ascending: false });
  const manual = manualRes.error && /manual_tutors|does not exist/i.test(manualRes.error.message)
    ? { data: [], error: null }
    : manualRes;
  const [lessons, bookings] = await Promise.all([
    sb.from("lessons").select("creator_id, instructor_name"),
    sb.from("bookings").select("tutor_id"),
  ]);
  if (registered.error || manual.error) {
    const detail = registered.error?.message || manual.error?.message;
    console.error("[admin/tutors] query failed:", detail);
    return NextResponse.json({ error: detail }, { status: 500 });
  }

  const lessonCounts = new Map<string, number>();
  for (const l of lessons.data ?? []) {
    const key = l.creator_id || l.instructor_name || "";
    if (key) lessonCounts.set(key, (lessonCounts.get(key) ?? 0) + 1);
  }
  const bookingCounts = new Map<string, number>();
  for (const b of bookings.data ?? []) {
    if (b.tutor_id) bookingCounts.set(b.tutor_id, (bookingCounts.get(b.tutor_id) ?? 0) + 1);
  }

  return NextResponse.json({
    registered: (registered.data ?? []).map((p) => ({
      ...p,
      lessonCount: lessonCounts.get(p.id) ?? 0,
      bookingCount: bookingCounts.get(p.id) ?? 0,
    })),
    manual: (manual.data ?? []).map((t) => ({
      ...t,
      lessonCount: lessonCounts.get(t.name) ?? 0,
      bookingCount: 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await getAdminContext("manage_tutors");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  let body: { name?: string; title?: string; bio?: string; categories?: string[]; campusTag?: string | null };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body.name?.trim()) return NextResponse.json({ error: "name is required" }, { status: 400 });

  const categories = (body.categories ?? ["academics"]).filter(isCategoryId);
  const { data, error } = await ctx.sb.from("manual_tutors").insert({
    name: body.name.trim(),
    title: body.title?.trim() || "Instructor",
    bio: body.bio?.trim() || null,
    categories: categories.length ? categories : ["academics"],
    campus_tag: body.campusTag && (BETA_CAMPUS_TAGS as readonly string[]).includes(body.campusTag) ? body.campusTag : null,
    approved: true,
  }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "tutor.create", "manual_tutor", data.id, { name: data.name });
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });
  return NextResponse.json({ tutor: data }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await getAdminContext("manage_tutors");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  let body: {
    source?: "manual" | "registered";
    id?: string;
    approved?: boolean;
    categories?: string[];
  };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body.id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.approved !== undefined) patch[body.source === "registered" ? "tutor_approved" : "approved"] = Boolean(body.approved);
  if (body.categories !== undefined) {
    const cats = body.categories.filter(isCategoryId);
    if (!cats.length) return NextResponse.json({ error: "At least one valid category is required" }, { status: 400 });
    patch[body.source === "registered" ? "category" : "categories"] = body.source === "registered" ? cats[0] : cats;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "No updates provided" }, { status: 400 });

  const table = body.source === "registered" ? "profiles" : "manual_tutors";
  const { data, error } = await ctx.sb.from(table).update(patch).eq("id", body.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "tutor.update", table, body.id, { changes: patch });
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });
  return NextResponse.json({ tutor: data });
}

export async function DELETE(req: NextRequest) {
  const auth = await getAdminContext("manage_tutors");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const { error } = await ctx.sb.from("manual_tutors").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "tutor.delete", "manual_tutor", id, {});
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
