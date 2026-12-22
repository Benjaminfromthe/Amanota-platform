/**
 * data.ts — Shared type re-exports.
 * All catalog data is loaded dynamically from Supabase via AppContext / useLessons().
 */

export type {
  AppLesson, User, Purchase, WalletTransaction, Booking, CreatorLesson, Tier, Category, LessonsStatus,
} from "@/context/AppContext";

export type { Instructor } from "@/lib/instructors";

export {
  CATEGORIES, LEARNING_MODES, TIER_PRICES, TIER_LABELS, TIME_SLOTS,
  BETA_CAMPUS_TAGS, ADMIN_CREATOR,
} from "@/lib/platform";
