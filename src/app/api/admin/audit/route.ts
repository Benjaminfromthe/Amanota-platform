/**
 * GET /api/admin/audit
 * Read-only admin audit log (server-enforced via view_audit_log capability).
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext } from "@/lib/admin-auth";
import { adminErrorResponse } from "@/lib/admin-api";

export async function GET(req: NextRequest) {
  const auth = await getAdminContext("view_audit_log");
  if (!auth.ok) return adminErrorResponse(auth);
  const { sb } = auth.ctx;

  const limit = Math.min(200, Math.max(1, Number(req.nextUrl.searchParams.get("limit") ?? 100)));
  const { data, error } = await sb
    .from("admin_audit_logs")
    .select("id, admin_id, action, target_type, target_id, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    if (/admin_audit_logs|does not exist/i.test(error.message)) {
      console.warn("[admin/audit] audit log table missing; run migration 007");
      return NextResponse.json({ logs: [] });
    }
    console.error("[admin/audit] query failed:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ logs: data ?? [] });
}
