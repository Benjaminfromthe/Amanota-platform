/**
 * GET/PATCH /api/admin/users
 * Search/filter users, change roles, suspend/unsuspend, update permission overrides.
 * Every mutation is audit-logged and guarded against removing the last admin.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, writeAuditLog } from "@/lib/admin-auth";
import { APP_ROLE_TO_DB, normalizeAppRole, normalizePermissions, type AppRole } from "@/lib/roles";

export async function GET(req: NextRequest) {
  const auth = await getAdminContext("manage_users");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { sb } = auth.ctx;

  let profiles = await sb.from("profiles").select("id, full_name, student_id, role, is_suspended, suspended_reason, permissions, tutor_approved, created_at").order("created_at", { ascending: false });
  if (profiles.error && /column.*does not exist|42703/i.test(profiles.error.message)) {
    console.warn("[admin/users] 007 columns missing; using base profile columns");
    profiles = await sb.from("profiles").select("id, full_name, student_id, role, created_at").order("created_at", { ascending: false }) as typeof profiles;
  }
  const [lessons, bookings] = await Promise.all([
    sb.from("lessons").select("creator_id"),
    sb.from("bookings").select("student_id"),
  ]);
  if (profiles.error) {
    console.error("[admin/users] profiles query failed:", profiles.error.message);
    return NextResponse.json({ error: profiles.error.message }, { status: 500 });
  }

  const search = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const roleFilter = req.nextUrl.searchParams.get("role") ?? "all";
  const lessonCounts = new Map<string, number>();
  for (const l of lessons.data ?? []) lessonCounts.set(l.creator_id, (lessonCounts.get(l.creator_id) ?? 0) + 1);
  const bookingCounts = new Map<string, number>();
  for (const b of bookings.data ?? []) bookingCounts.set(b.student_id, (bookingCounts.get(b.student_id) ?? 0) + 1);

  const users = (profiles.data ?? [])
    .filter((u) => roleFilter === "all" || u.role === roleFilter)
    .filter((u) => !search || [u.full_name, u.student_id, u.id].some((f) => (f ?? "").toLowerCase().includes(search)))
    .map((u) => ({
      ...u,
      lessonCount: lessonCounts.get(u.id) ?? 0,
      bookingCount: bookingCounts.get(u.id) ?? 0,
    }));

  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const auth = await getAdminContext("manage_users");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  let body: {
    userId?: string;
    role?: AppRole;
    isSuspended?: boolean;
    suspendedReason?: string | null;
    permissions?: unknown;
  };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  if (!body.userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });

  let targetQuery = await ctx.sb
    .from("profiles")
    .select("id, role, is_suspended, suspended_reason, permissions")
    .eq("id", body.userId)
    .single();
  if (targetQuery.error && /column.*does not exist|42703/i.test(targetQuery.error.message)) {
    targetQuery = await ctx.sb.from("profiles").select("id, role").eq("id", body.userId).single();
  }
  const { data: target, error: fetchError } = targetQuery;
  if (fetchError || !target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const countActiveAdmins = async () => {
    let res = await ctx.sb.from("profiles").select("id").eq("role", "admin").eq("is_suspended", false);
    if (res.error && /column.*does not exist|42703/i.test(res.error.message)) {
      res = await ctx.sb.from("profiles").select("id").eq("role", "admin");
    }
    return res;
  };

  const patch: Record<string, unknown> = {};
  if (body.role !== undefined) {
    const nextRole = normalizeAppRole(body.role);
    patch.role = APP_ROLE_TO_DB[nextRole];
    // Last-admin guard: never let the final admin lose admin rights or be suspended.
    if (target.role === "admin" && (nextRole !== "admin" || body.isSuspended === true)) {
      const { data: admins, error: adminErr } = await countActiveAdmins();
      if (adminErr) return NextResponse.json({ error: adminErr.message }, { status: 500 });
      if ((admins ?? []).length <= 1) {
        return NextResponse.json({ error: "Cannot demote or suspend the last active admin." }, { status: 409 });
      }
    }
  }
  if (body.isSuspended !== undefined) {
    if (target.role === "admin" && body.isSuspended === true) {
      const { data: admins } = await countActiveAdmins();
      if ((admins ?? []).length <= 1) {
        return NextResponse.json({ error: "Cannot suspend the last active admin." }, { status: 409 });
      }
    }
    patch.is_suspended = Boolean(body.isSuspended);
    patch.suspended_reason = body.isSuspended ? (body.suspendedReason?.trim() || "Suspended by administrator") : null;
  }
  if (body.permissions !== undefined) {
    patch.permissions = normalizePermissions(body.permissions);
  }

  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "No updates provided" }, { status: 400 });

  const { data: updated, error } = await ctx.sb
    .from("profiles")
    .update(patch)
    .eq("id", body.userId)
    .select("id, full_name, role")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "user.update", "profile", body.userId, { before: target, changes: patch });
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });

  return NextResponse.json({ user: updated });
}
