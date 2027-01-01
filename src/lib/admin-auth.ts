/**
 * admin-auth.ts — Server-only admin authorization & audit helper.
 *
 * Authorization is enforced by verifying the Supabase session on the server,
 * then reading `profiles.role` + `profiles.permissions` via the service-role
 * client. Client-side role state is never trusted.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "./supabase-server";
import { DB_ROLE_TO_APP, hasCapability, normalizeAppRole, type AppRole, type Capability } from "./roles";

export interface AdminContext {
  user: { id: string; email?: string };
  profile: {
    id: string;
    full_name: string;
    role: "student" | "tutor" | "admin";
    is_suspended: boolean;
    suspended_reason: string | null;
    permissions: unknown;
    tutor_approved: boolean;
  };
  role: AppRole;
  sb: SupabaseClient;
}

export type AdminAuthResult =
  | { ok: true; ctx: AdminContext }
  | { ok: false; status: 401 | 403; error: string };

export function getServiceSupabase(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export async function getAdminContext(capability?: Capability): Promise<AdminAuthResult> {
  try {
    const authClient = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
      return { ok: false, status: 401, error: "Authentication required" };
    }

    const sb = getServiceSupabase();
    const { data: profile, error: profileError } = await sb
      .from("profiles")
      .select("id, full_name, role, is_suspended, suspended_reason, permissions, tutor_approved")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return { ok: false, status: 403, error: "Profile not found" };
    }
    if (profile.is_suspended) {
      return { ok: false, status: 403, error: "Account suspended" };
    }

    const role = DB_ROLE_TO_APP[profile.role as keyof typeof DB_ROLE_TO_APP] ?? normalizeAppRole(profile.role);
    if (role !== "admin") {
      return { ok: false, status: 403, error: "Admin access required" };
    }
    if (capability && !hasCapability(role, capability, profile.permissions)) {
      return { ok: false, status: 403, error: `Missing capability: ${capability}` };
    }

    return {
      ok: true,
      ctx: { user: { id: user.id, email: user.email }, profile: profile as AdminContext["profile"], role, sb },
    };
  } catch (err) {
    if ((err as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") throw err;
    console.error("[admin-auth] verification failed:", err);
    return { ok: false, status: 401, error: "Could not verify session" };
  }
}

export async function writeAuditLog(
  ctx: AdminContext,
  action: string,
  targetType: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {}
): Promise<{ error: string | null }> {
  const { error } = await ctx.sb.from("admin_audit_logs").insert({
    admin_id: ctx.user.id,
    action,
    target_type: targetType,
    target_id: targetId,
    metadata,
  });
  if (error) {
    console.error("[admin-auth] audit log insert failed:", error);
    return { error: error.message };
  }
  return { error: null };
}
