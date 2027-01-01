/**
 * admin-auth.ts — Defensive server-only admin authorization & audit helper.
 *
 * - Verifies Supabase session from SSR cookies OR Authorization: Bearer token.
 * - Queries public.profiles with explicit columns (`id, role`) FIRST.
 * - Reads `is_suspended` / `suspended_reason` only via a guarded fallback
 *   query that tolerates Postgres 42703 (undefined_column) / 42P01.
 * - DB `profiles.role = 'admin'` is primary; server-only ADMIN_EMAILS /
 *   ADMIN_USER_IDS provide a break-glass fallback from auth.getUser().
 * - `profiles` has NO email column — emails live in auth.users only.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { createServerSupabaseClient } from "./supabase-server";
import { DB_ROLE_TO_APP, hasCapability, normalizeAppRole, type AppRole, type Capability } from "./roles";

export type AdminErrorCode =
  | "UNAUTHENTICATED"
  | "SESSION_INVALID"
  | "NOT_ADMIN"
  | "ACCOUNT_SUSPENDED"
  | "NO_PROFILE"
  | "DB_MIGRATION_MISSING"
  | "DB_ERROR"
  | "MISSING_CAPABILITY"
  | "INTERNAL_ERROR";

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
  migrationNotice?: string;
}

export type AdminAuthResult =
  | { ok: true; ctx: AdminContext }
  | { ok: false; status: 401 | 403 | 500; error: string; code: AdminErrorCode };

export function getServiceSupabase(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

function fail(status: 401 | 403 | 500, code: AdminErrorCode, error: string): AdminAuthResult {
  console.error(`[admin-auth] DENIED (${status}/${code}): ${error}`);
  return { ok: false, status, error, code };
}

function isMissingColumnError(message: string): boolean {
  return /42703|undefined_column|column .* does not exist/i.test(message);
}
function isMissingRelationError(message: string): boolean {
  return /42P01|undefined_table|relation .* does not exist|schema cache/i.test(message);
}

function parseEnvList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function isBreakGlass(user: { id: string; email?: string }): boolean {
  const ids = parseEnvList(process.env.ADMIN_USER_IDS);
  const emails = parseEnvList(process.env.ADMIN_EMAILS);
  return ids.includes(user.id.toLowerCase()) || Boolean(user.email && emails.includes(user.email.toLowerCase()));
}

export async function getAdminContext(capability?: Capability): Promise<AdminAuthResult> {
  try {
    const cookieStore = await cookiesSafe();
    const hasSessionCookie = cookieStore.some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"));
    const authHeader = (await headers()).get("authorization");
    const bearer = authHeader?.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : null;

    if (!hasSessionCookie && !bearer) {
      return fail(401, "UNAUTHENTICATED", "No Supabase session cookie or Bearer token present");
    }

    const authClient = await createServerSupabaseClient();
    const { data: { user }, error: authError } = bearer
      ? await authClient.auth.getUser(bearer)
      : await authClient.auth.getUser();

    if (authError || !user) {
      return fail(401, "SESSION_INVALID", `Session verification failed: ${authError?.message ?? "user is null"} (cookie=${hasSessionCookie}, bearer=${Boolean(bearer)})`);
    }

    const sb = getServiceSupabase();
    const breakGlass = isBreakGlass(user);

    // 1) Explicit minimal base query first — never fails on missing 007 columns.
    const { data: base, error: baseError } = await sb
      .from("profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (baseError) {
      const code = isMissingRelationError(baseError.message) ? "DB_MIGRATION_MISSING" : "DB_ERROR";
      if (!breakGlass) return fail(500, code, `profiles query failed for id=${user.id}: ${baseError.message}`);
      console.warn(`[admin-auth] break-glass active despite profiles query error: ${baseError.message}`);
    }

    const dbIsAdmin = base?.role === "admin";
    if (!dbIsAdmin && !breakGlass) {
      if (!base) return fail(403, "NO_PROFILE", `No public.profiles row for auth user id=${user.id}`);
      return fail(403, "NOT_ADMIN", `Insufficient role for id=${user.id}: profiles.role=${base.role}`);
    }

    // 2) Guarded optional suspension/metadata query (tolerates 42703 schema drift).
    let isSuspended = false;
    let suspendedReason: string | null = null;
    let permissions: unknown = {};
    let fullName = "";
    let tutorApproved = true;
    let migrationNotice: string | undefined;

    const { data: statusRow, error: statusError } = await sb
      .from("profiles")
      .select("is_suspended, suspended_reason")
      .eq("id", user.id)
      .maybeSingle();

    if (statusError) {
      if (isMissingColumnError(statusError.message)) {
        migrationNotice = "Migration 007 columns are not applied yet; suspension checks are temporarily unavailable. Run 007a then 007.";
        console.warn(`[admin-auth] 42703 tolerant fallback: ${statusError.message}`);
      } else if (isMissingRelationError(statusError.message)) {
        migrationNotice = "Migration 007 tables are not applied yet.";
        console.warn(`[admin-auth] 42P01 tolerant fallback: ${statusError.message}`);
      } else {
        return fail(500, "DB_ERROR", `Suspension check failed for id=${user.id}: ${statusError.message}`);
      }
    } else if (statusRow) {
      isSuspended = Boolean((statusRow as { is_suspended?: boolean }).is_suspended);
      suspendedReason = (statusRow as { suspended_reason?: string | null }).suspended_reason ?? null;
    }
    if (isSuspended) {
      return fail(403, "ACCOUNT_SUSPENDED", `Admin account is suspended (id=${user.id}): ${suspendedReason ?? "no reason provided"}`);
    }

    const { data: extra, error: extraError } = await sb
      .from("profiles")
      .select("full_name, permissions, tutor_approved")
      .eq("id", user.id)
      .maybeSingle();
    if (extraError) {
      if (!isMissingColumnError(extraError.message)) {
        console.warn("[admin-auth] optional profile metadata unavailable:", extraError.message);
      }
      migrationNotice = migrationNotice ?? "Run migration 007 to enable full admin metadata and audit logging.";
    } else if (extra) {
      fullName = (extra as { full_name?: string }).full_name ?? "";
      permissions = (extra as { permissions?: unknown }).permissions ?? {};
      tutorApproved = (extra as { tutor_approved?: boolean }).tutor_approved ?? true;
    }

    const role: AppRole = dbIsAdmin ? "admin" : breakGlass ? "admin" : (DB_ROLE_TO_APP[base?.role as keyof typeof DB_ROLE_TO_APP] ?? normalizeAppRole(base?.role));
    if (capability && !hasCapability(role, capability, permissions)) {
      return fail(403, "MISSING_CAPABILITY", `Missing capability '${capability}' for admin id=${user.id}`);
    }

    console.log(`[admin-auth] GRANTED id=${user.id} role=${role} source=${dbIsAdmin ? "db_role" : "break_glass"}${capability ? ` capability=${capability}` : ""}`);
    return {
      ok: true,
      ctx: {
        user: { id: user.id, email: user.email },
        profile: {
          id: user.id, full_name: fullName, role: "admin",
          is_suspended: false, suspended_reason: suspendedReason,
          permissions, tutor_approved: tutorApproved,
        },
        role: "admin",
        sb,
        migrationNotice,
      },
    };
  } catch (err) {
    if ((err as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") throw err;
    return fail(500, "INTERNAL_ERROR", `Unexpected verification error: ${err instanceof Error ? err.message : String(err)}`);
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
