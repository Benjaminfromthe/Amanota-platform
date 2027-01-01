/**
 * GET/PATCH/DELETE /api/admin/lessons
 * Moderate catalog status, featured flag, category, campus tag, and instructor attribution.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, writeAuditLog } from "@/lib/admin-auth";
import { isCategoryId, type CategoryId } from "@/lib/platform";
import { MODERATION_STATUSES, type ModerationStatus } from "@/lib/roles";

export async function GET(req: NextRequest) {
  const auth = await getAdminContext("manage_lessons");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { sb } = auth.ctx;

  let query = sb.from("lessons").select("*").order("created_at", { ascending: false });
  const category = req.nextUrl.searchParams.get("category");
  const status = req.nextUrl.searchParams.get("status");
  const instructor = req.nextUrl.searchParams.get("instructor");
  if (category && isCategoryId(category)) query = query.eq("category", category);
  if (status && MODERATION_STATUSES.includes(status as ModerationStatus)) query = query.eq("moderation_status", status);
  if (instructor && instructor !== "all") query = query.or(`instructor_name.eq.${instructor},creator_id.eq.${instructor}`);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ lessons: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const auth = await getAdminContext("manage_lessons");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  let body: {
    lessonId?: string;
    moderationStatus?: ModerationStatus;
    featured?: boolean;
    category?: CategoryId;
    campusTag?: string | null;
    instructorName?: string | null;
  };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body.lessonId) return NextResponse.json({ error: "lessonId is required" }, { status: 400 });

  const { data: before, error: fetchError } = await ctx.sb.from("lessons").select("*").eq("id", body.lessonId).single();
  if (fetchError || !before) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  const patch: Record<string, unknown> = {};
  if (body.moderationStatus !== undefined) {
    if (!MODERATION_STATUSES.includes(body.moderationStatus)) {
      return NextResponse.json({ error: "Invalid moderation status" }, { status: 400 });
    }
    patch.moderation_status = body.moderationStatus;
    patch.is_published = body.moderationStatus === "published";
  }
  if (body.featured !== undefined) patch.featured = Boolean(body.featured);
  if (body.category !== undefined) {
    if (!isCategoryId(body.category)) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    patch.category = body.category;
  }
  if (body.campusTag !== undefined) patch.campus_tag = body.campusTag?.trim() || null;
  if (body.instructorName !== undefined) patch.instructor_name = body.instructorName?.trim() || null;

  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "No updates provided" }, { status: 400 });

  const { data: updated, error } = await ctx.sb
    .from("lessons")
    .update(patch)
    .eq("id", body.lessonId)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "lesson.update", "lesson", body.lessonId, { changes: patch });
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });
  return NextResponse.json({ lesson: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await getAdminContext("manage_lessons");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  const lessonId = req.nextUrl.searchParams.get("id");
  if (!lessonId) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const { error } = await ctx.sb.from("lessons").delete().eq("id", lessonId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "lesson.delete", "lesson", lessonId, {});
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
