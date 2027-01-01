/**
 * Typed query helpers for all Supabase tables.
 * Explicit casting is used because the client is created without the generated
 * Database generic in every call site.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SB = any;

import type {
  CategoryType,
  TierType,
  BookingStatus,
} from "./database.types";
import {
  isCategoryId,
  resolveTier,
  TIER_LABELS,
  BETA_CAMPUS_TAGS,
  normalizeCategory,
} from "./platform";

// ─── Row types (mirrors database.types.ts + 006_flexible_catalog.sql) ─────────

export interface ProfileRow {
  id: string;
  full_name: string;
  student_id: string;
  faculty: string;
  campus: string;
  role: "student" | "tutor" | "admin";
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  category: CategoryType | null;
  campus_tag: string | null;
  is_suspended: boolean;
  suspended_reason: string | null;
  permissions: unknown;
  tutor_approved: boolean;
  created_at: string;
  updated_at: string;
}

export interface LessonRow {
  id: string;
  title: string;
  course_code: string;
  faculty: string;
  campus: string;
  category: CategoryType;
  campus_tag: string | null;
  instructor_name: string | null;
  description: string;
  video_url: string;
  thumbnail_url: string | null;
  duration: string | null;
  rating: number;
  review_count: number;
  tags: string[];
  price_recorded: number;
  price_online: number;
  price_campus: number;
  price_custom: number;
  creator_id: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingRow {
  id: string;
  lesson_id: string;
  student_id: string;
  tutor_id: string | null;
  tier_type: TierType;
  price_rwf: number;
  status: BookingStatus;
  scheduled_at: string | null;
  scheduled_time: string | null;
  location: string | null;
  payment_method: string | null;
  phone_number: string | null;
  tutor_cut_rwf: number;
  platform_cut_rwf: number;
  created_at: string;
  updated_at: string;
}

export interface WalletRow {
  id: string;
  user_id: string;
  balance_rwf: number;
  total_earned_rwf: number;
  total_spent_rwf: number;
  created_at: string;
  updated_at: string;
}

export interface WalletTxRow {
  id: string;
  booking_id: string | null;
  lesson_id: string | null;
  tutor_id: string | null;
  student_id: string | null;
  total_amount: number;
  tutor_cut: number;
  platform_cut: number;
  created_at: string;
}

export type LessonWithProfile = LessonRow & {
  profiles: Pick<ProfileRow, "full_name" | "student_id" | "avatar_url" | "headline" | "campus_tag"> | null;
};

export interface LessonFilters {
  category?: CategoryType;
  campusTag?: string | null;
  search?: string;
  instructor?: string;
}

// ─── Profiles ────────────────────────────────────────────────────────────────

export async function getProfile(sb: SB, userId: string): Promise<ProfileRow> {
  const { data, error } = await sb.from("profiles").select("*").eq("id", userId).single();
  if (error) throw error;
  return data as ProfileRow;
}

export async function upsertProfile(sb: SB, profile: Partial<ProfileRow> & { id: string }): Promise<ProfileRow> {
  const { data, error } = await sb.from("profiles").upsert(profile, { onConflict: "id" }).select().single();
  if (error) throw error;
  return data as ProfileRow;
}

export async function getTutorProfiles(sb: SB): Promise<ProfileRow[]> {
  const { data, error } = await sb
    .from("profiles")
    .select("*")
    .eq("role", "tutor")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ProfileRow[];
}

// ─── Lessons ─────────────────────────────────────────────────────────────────

export async function getLessons(sb: SB, filters?: LessonFilters): Promise<LessonWithProfile[]> {
  let query = sb.from("lessons").select("*, profiles(full_name, student_id, avatar_url, headline, campus_tag)").eq("is_published", true);
  // Only pass allowlisted values into the query; free-text search/instructor is filtered below.
  if (filters?.category && isCategoryId(filters.category)) {
    query = query.eq("category", filters.category);
  }
  if (filters?.campusTag && (BETA_CAMPUS_TAGS as readonly string[]).includes(filters.campusTag)) {
    query = query.eq("campus_tag", filters.campusTag);
  }
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;

  let rows = (data ?? []) as LessonWithProfile[];
  const search = filters?.search?.trim().toLowerCase();
  const instructor = filters?.instructor?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((row) =>
      [row.title, row.description, row.category, row.course_code, row.instructor_name, row.profiles?.full_name]
        .some((field) => (field ?? "").toLowerCase().includes(search))
    );
  }
  if (instructor && instructor !== "all") {
    rows = rows.filter((row) =>
      (row.instructor_name ?? row.profiles?.full_name ?? "").toLowerCase() === instructor ||
      row.creator_id === instructor
    );
  }
  return rows;
}

export async function getLessonById(sb: SB, id: string): Promise<LessonWithProfile> {
  const { data, error } = await sb
    .from("lessons")
    .select("*, profiles(full_name, student_id, avatar_url, headline, campus_tag)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as LessonWithProfile;
}

export async function getLessonsByCreator(sb: SB, creatorId: string): Promise<LessonRow[]> {
  const { data, error } = await sb.from("lessons").select("*").eq("creator_id", creatorId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as LessonRow[];
}

export type InsertLessonInput = Omit<
  Partial<LessonRow>,
  "id" | "created_at" | "updated_at"
> & { title: string };

export async function insertLesson(sb: SB, lesson: InsertLessonInput): Promise<LessonRow> {
  // Legacy 001 migration requires `faculty` (NOT NULL, no default on insert),
  // so keep it satisfied without exposing AUCA faculties in the UI.
  const payload = {
    ...lesson,
    faculty: lesson.faculty ?? "Software Engineering",
    campus: lesson.campus ?? "both",
    category: lesson.category ?? "academics",
    course_code: lesson.course_code ?? "",
  };
  const { data, error } = await sb.from("lessons").insert(payload).select().single();
  if (error) throw error;
  return data as LessonRow;
}

// ─── Bookings ─────────────────────────────────────────────────────────────────

export type BookingWithLesson = BookingRow & {
  lessons: { title: string; course_code: string; category: string } | null;
};

export async function getBookingsByStudent(sb: SB, studentId: string): Promise<BookingWithLesson[]> {
  const { data, error } = await sb
    .from("bookings")
    .select("*, lessons(title, course_code, category)")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as BookingWithLesson[];
}

export async function insertBooking(
  sb: SB,
  booking: Omit<Partial<BookingRow>, "id" | "created_at" | "updated_at"> & {
    lesson_id: string;
    student_id: string;
    tier_type: TierType;
    price_rwf: number;
  }
): Promise<BookingRow> {
  const { data, error } = await sb.from("bookings").insert(booking).select().single();
  if (error) throw error;
  return data as BookingRow;
}

export async function updateBookingStatus(
  sb: SB,
  bookingId: string,
  status: "completed" | "cancelled"
): Promise<BookingRow> {
  const { data, error } = await sb
    .from("bookings")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", bookingId)
    .select()
    .single();
  if (error) throw error;
  return data as BookingRow;
}

// ─── Wallets ──────────────────────────────────────────────────────────────────

export async function getWallet(sb: SB, userId: string): Promise<WalletRow | null> {
  const { data, error } = await sb.from("wallets").select("*").eq("user_id", userId).single();
  if (error && error.code !== "PGRST116") throw error;
  return (data ?? null) as WalletRow | null;
}

export async function incrementWallet(sb: SB, userId: string, tutorEarned: number, studentSpent: number): Promise<void> {
  const wallet = await getWallet(sb, userId);
  if (!wallet) return;
  const { error } = await sb.from("wallets").update({
    balance_rwf: wallet.balance_rwf + tutorEarned,
    total_earned_rwf: wallet.total_earned_rwf + tutorEarned,
    total_spent_rwf: wallet.total_spent_rwf + studentSpent,
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
  if (error) throw error;
}

// ─── Wallet Transactions ──────────────────────────────────────────────────────

export type WalletTxWithLesson = WalletTxRow & { lessons: { title: string; course_code: string } | null };

export async function insertWalletTransaction(
  sb: SB,
  tx: Omit<Partial<WalletTxRow>, "id" | "created_at"> & { total_amount: number; tutor_cut: number; platform_cut: number }
): Promise<WalletTxRow> {
  const { data, error } = await sb.from("wallet_transactions").insert(tx).select().single();
  if (error) throw error;
  return data as WalletTxRow;
}

export async function getWalletTransactions(sb: SB, tutorId?: string): Promise<WalletTxWithLesson[]> {
  let query = sb.from("wallet_transactions").select("*, lessons(title, course_code)").order("created_at", { ascending: false });
  if (tutorId) query = query.eq("tutor_id", tutorId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as WalletTxWithLesson[];
}

// ─── Admin aggregates ─────────────────────────────────────────────────────────

export async function getAdminRevenueSummary(sb: SB): Promise<{
  platformRevenue: number;
  tutorPayouts: number;
  gmv: number;
  transactionCount: number;
}> {
  const { data, error } = await sb.from("wallet_transactions").select("total_amount, tutor_cut, platform_cut");
  if (error) throw error;
  const rows = (data ?? []) as Pick<WalletTxRow, "total_amount" | "tutor_cut" | "platform_cut">[];
  return {
    platformRevenue: rows.reduce((s, t) => s + t.platform_cut, 0),
    tutorPayouts: rows.reduce((s, t) => s + t.tutor_cut, 0),
    gmv: rows.reduce((s, t) => s + t.total_amount, 0),
    transactionCount: rows.length,
  };
}

export async function getLessonCountByCategory(sb: SB): Promise<Partial<Record<CategoryType, number>>> {
  const { data, error } = await sb.from("lessons").select("category").eq("is_published", true);
  if (error) throw error;
  const counts: Partial<Record<CategoryType, number>> = {};
  for (const row of (data ?? []) as { category: string }[]) {
    const category = normalizeCategory(row.category);
    counts[category] = (counts[category] ?? 0) + 1;
  }
  return counts;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function uiTierToDb(tier: string): TierType {
  return resolveTier(tier);
}

export function dbTierToUi(tier: TierType): string {
  return TIER_LABELS[resolveTier(tier)];
}
