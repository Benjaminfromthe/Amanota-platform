/**
 * roles.ts — Single source of truth for AMANOTA roles & capabilities.
 *
 * Canonical app roles map cleanly onto the existing Postgres `user_role` enum:
 *   learner    -> 'student'
 *   instructor -> 'tutor'
 *   admin      -> 'admin' (added additively in migration 007)
 *
 * All authorization decisions must be enforced on the server using
 * `profiles.role` + `profiles.permissions`; UI checks are convenience only.
 */

export type AppRole = "learner" | "instructor" | "admin";
export type DbRole = "student" | "tutor" | "admin";

export type Capability =
  | "manage_users"
  | "manage_lessons"
  | "manage_bookings"
  | "manage_tutors"
  | "manage_ledger"
  | "view_audit_log";

export const ALL_CAPABILITIES: readonly Capability[] = [
  "manage_users",
  "manage_lessons",
  "manage_bookings",
  "manage_tutors",
  "manage_ledger",
  "view_audit_log",
] as const;

export const ROLE_CAPABILITIES: Record<AppRole, readonly Capability[]> = {
  learner: [],
  instructor: [],
  admin: ALL_CAPABILITIES,
};

export const DB_ROLE_TO_APP: Record<DbRole, AppRole> = {
  student: "learner",
  tutor: "instructor",
  admin: "admin",
};

export const APP_ROLE_TO_DB: Record<AppRole, DbRole> = {
  learner: "student",
  instructor: "tutor",
  admin: "admin",
};

export function normalizeAppRole(role: unknown): AppRole {
  if (role === "learner" || role === "student") return "learner";
  if (role === "instructor" || role === "tutor") return "instructor";
  if (role === "admin") return "admin";
  return "learner";
}

export function toDbRole(role: AppRole): DbRole {
  return APP_ROLE_TO_DB[role];
}

export interface PermissionOverrides {
  grant?: Capability[];
  deny?: Capability[];
}

export function normalizePermissions(value: unknown): PermissionOverrides {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  return {
    grant: Array.isArray(raw.grant) ? (raw.grant.filter((c) => ALL_CAPABILITIES.includes(c as Capability)) as Capability[]) : [],
    deny: Array.isArray(raw.deny) ? (raw.deny.filter((c) => ALL_CAPABILITIES.includes(c as Capability)) as Capability[]) : [],
  };
}

export function hasCapability(
  role: AppRole,
  capability: Capability,
  permissions?: unknown
): boolean {
  const overrides = normalizePermissions(permissions);
  if (overrides.deny?.includes(capability)) return false;
  if (ROLE_CAPABILITIES[role].includes(capability)) return true;
  return Boolean(overrides.grant?.includes(capability));
}

// ─── Domain status enums (additive in migration 007) ──────────────────────────

export const MODERATION_STATUSES = ["published", "hidden", "flagged", "archived"] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const ADMIN_BOOKING_STATUSES = [
  "pending_verification",
  "confirmed",
  "completed",
  "cancelled",
  "refunded",
] as const;
export type AdminBookingStatus = (typeof ADMIN_BOOKING_STATUSES)[number];

export const LEGACY_BOOKING_STATUSES = ["pending", "upcoming", "completed", "cancelled"] as const;

export function normalizeBookingStatus(value: unknown): AdminBookingStatus {
  if (ADMIN_BOOKING_STATUSES.includes(value as AdminBookingStatus)) return value as AdminBookingStatus;
  if (value === "upcoming" || value === "pending") return "pending_verification";
  return "cancelled";
}
