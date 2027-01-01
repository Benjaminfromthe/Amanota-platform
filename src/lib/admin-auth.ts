/**
 * admin-auth.ts — Server-only admin authorization & audit helper.
 *
 * Enforces authorization by verifying the Supabase session (SSR cookies or
 * Authorization: Bearer fallback) and querying public.profiles by id = user.id.
 * `profiles` has NO email column — emails live in auth.users only.
 * Access is granted when profile.role === 'admin' && !profile.is_suspended.
 * Every failure reason is logged server-side for Vercel logs.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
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

function fail(status: 401 | 403, error: string): AdminAuthResult {
  console.error(`[admin-auth] DENIED (${status}): ${error}`);
  return { ok: false, status, error };
}

export async function getAdminContext(capability?: Capability): Promise<AdminAuthResult> {
  try {
    const cookieStore = await cookiesSafe();
    const hasSessionCookie = cookieStore.some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"));
    const authHeader = (await headers()).get("authorization");
    const bearer = authHeader?.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : null;

    if (!hasSessionCookie && !bearer) {
      return fail(401, "No Supabase session cookie or Bearer token present");
    }

    const authClient = await createServerSupabaseClient();
    const { data: { user }, error: authError } = bearer
      ? await authClient.auth.getUser(bearer)
      : await authClient.auth.getUser();

    if (authError || !user) {
      return fail(401, `Session verification failed: ${authError?.message ?? "user is null"} (cookie=${hasSessionCookie}, bearer=${Boolean(bearer)})`);
    }

    const sb = getServiceSupabase();

    // Minimal canonical query first (works whether or not migration 007 has run).
    const { data: initialBase, error: baseError } = await sb
      .from("profiles")
      .select("id, role, is_suspended")
      .eq("id", user.id)
      .maybeSingle();
    let base = initialBase;

    if (baseError) {
      // Fallback for a schema without the is_suspended column (pre-007).
      if (/is_suspended/i.test(baseError.message)) {
        console.warn("[admin-auth] is_suspended column missing; falling back to role-only check. Run migration 007.");
        const { data: legacy, error: legacyError } = await sb
          .from("profiles")
          .select("id, role")
          .eq("id", user.id)
          .maybeSingle();
        if (legacyError || !legacy) {
          return fail(403, `Profile query failed for id=${user.id}: ${legacyError?.message ?? "no profile row"}`);
        }
        base = { ...legacy, is_suspended: false };
      } else {
        return fail(403, `Profile query failed for id=${user.id}: ${baseError.message}`);
      }
    }

    if (!base) {
      return fail(403, `No public.profiles row for auth user id=${user.id} (email=${user.email ?? "unknown"})`);
    }
    if (base.is_suspended) {
      return fail(403, `Admin account is suspended (id=${user.id})`);
    }

    const role = DB_ROLE_TO_APP[base.role as keyof typeof DB_ROLE_TO_APP] ?? normalizeAppRole(base.role);
    if (role !== "admin" && base.role !== "admin") {
      return fail(403, `Insufficient role for id=${user.id}: profiles.role=${base.role}`);
    }

    // Load optional metadata/capabilities when available (migration 007 columns).
    let permissions: unknown = {};
    let fullName = "";
    let suspendedReason: string | null = null;
    let tutorApproved = true;
    const { data: extra, error: extraError } = await sb
      .from("profiles")
      .select("full_name, suspended_reason, permissions, tutor_approved")
      .eq("id", user.id)
      .maybeSingle();
    if (extraError) {
      console.warn("[admin-auth] optional profile metadata unavailable:", extraError.message);
    } else if (extra) {
      fullName = (extra as { full_name?: string }).full_name ?? "";
      suspendedReason = (extra as { suspended_reason?: string | null }).suspended_reason ?? null;
      permissions = (extra as { permissions?: unknown }).permissions ?? {};
      tutorApproved = (extra as { tutor_approved?: boolean }).tutor_approved ?? true;
    }

    if (capability && !hasCapability(role, capability, permissions)) {
      return fail(403, `Missing capability '${capability}' for admin id=${user.id}`);
    }

    console.log(`[admin-auth] GRANTED id=${user.id} role=${base.role}${capability ? ` capability=${capability}` : ""}`);
    return {
      ok: true,
      ctx: {
        user: { id: user.id, email: user.email },
        profile: {
          id: user.id,
          full_name: fullName,
          role: "admin",
          is_suspended: false,
          suspended_reason: suspendedReason,
          permissions,
          tutor_approved: tutorApproved,
        },
        role: "admin",
        sb,
      },
    };
  } catch (err) {
    if ((err as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") throw err;
    return fail(401, `Unexpected verification error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function cookiesSafe() {
  try {
    const { cookies } = await import("next/headers");
    return (await cookies()).getAll();
  } catch (err) {
    console.warn("[admin-auth] cookie store unavailable:", err instanceof Error ? err.message : String(err));
    return [];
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
    if (/admin_audit_logs|does not exist/i.test(error.message)) {
      console.warn("[admin-auth] audit log table missing; run migration 007 to enable audit logging");
      return { error: null };
    }
    console.error("[admin-auth] audit log insert failed:", error.message);
    return { error: error.message };
  }
  return { error: null };
}
