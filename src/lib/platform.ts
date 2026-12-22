/**
 * platform.ts — Single source of truth for AMANOTA's shared catalog & pricing config.
 *
 * Safe to import from both client components and server route handlers.
 * DB enum values are preserved for migration compatibility; UI labels are generic
 * so the platform works for any course, skill, coach, or community.
 */

export const PLATFORM_NAME = "AMANOTA";
export const PLATFORM_TAGLINE = "Learn & teach anything";
export const PLATFORM_DESCRIPTION =
  "A learning and tutoring marketplace for recorded video lessons, live sessions, and in-person meetups.";

// ─── Categories ──────────────────────────────────────────────────────────────

export const CATEGORIES = [
  {
    id: "academics",
    label: "Academics",
    description: "Courses, exam prep, STEM, languages & humanities",
  },
  {
    id: "sports",
    label: "Sports",
    description: "Fitness, coaching, team sports & outdoor skills",
  },
  {
    id: "entertainment",
    label: "Entertainment",
    description: "Music, art, dance, film & creative hobbies",
  },
  {
    id: "other_skills",
    label: "Other Skills",
    description: "Tech, business, crafts & everyday skills",
  },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const DEFAULT_CATEGORY: CategoryId = "academics";

export function isCategoryId(value: unknown): value is CategoryId {
  return CATEGORIES.some((category) => category.id === value);
}

export function normalizeCategory(value: unknown): CategoryId {
  if (isCategoryId(value)) return value;
  const raw = String(value ?? "").toLowerCase();
  if (raw.includes("sport") || raw.includes("fitness") || raw.includes("coach")) return "sports";
  if (raw.includes("music") || raw.includes("art") || raw.includes("entertain") || raw.includes("dance")) {
    return "entertainment";
  }
  if (raw.includes("skill") || raw.includes("business") || raw.includes("tech") || raw.includes("craft")) {
    return "other_skills";
  }
  return DEFAULT_CATEGORY;
}

export function categoryLabel(value: unknown): string {
  const id = normalizeCategory(value);
  return CATEGORIES.find((category) => category.id === id)?.label ?? "Academics";
}

// ─── Learning / pricing modes (canonical DB enum values) ─────────────────────
// The `tier_type` Postgres enum stays ('recorded','online','campus','custom_location').

export const LEARNING_MODES = [
  {
    id: "recorded",
    label: "Recorded / Video Lesson",
    shortLabel: "Recorded",
    priceRwf: 1000,
    tagline: "Instant lifetime access — watch anytime",
    requiresSchedule: false,
    locationPrompt: null,
  },
  {
    id: "online",
    label: "Online Live Session",
    shortLabel: "Online Live",
    priceRwf: 2000,
    tagline: "Live 1-on-1 video session with your instructor",
    requiresSchedule: true,
    locationPrompt: "Meeting link or platform (optional)",
  },
  {
    id: "campus",
    label: "Campus / In-Person Session",
    shortLabel: "In-Person",
    priceRwf: 3000,
    tagline: "Meet on campus or at a shared study space",
    requiresSchedule: true,
    locationPrompt: "Campus or meeting spot",
  },
  {
    id: "custom_location",
    label: "Custom Location Meetup",
    shortLabel: "Custom Meetup",
    priceRwf: 5000,
    tagline: "Meet at a place you choose",
    requiresSchedule: true,
    locationPrompt: "Custom address",
  },
] as const;

export type TierId = (typeof LEARNING_MODES)[number]["id"];

/** Legacy UI alias accepted by older localStorage state and links. */
export type LegacyTierAlias = "custom";

export const TIER_PRICES: Record<TierId, number> = {
  recorded: 1000,
  online: 2000,
  campus: 3000,
  custom_location: 5000,
};

export const TIER_LABELS: Record<TierId, string> = {
  recorded: "Recorded / Video Lesson",
  online: "Online Live Session",
  campus: "Campus / In-Person Session",
  custom_location: "Custom Location Meetup",
};

export function resolveTier(value: string | null | undefined): TierId {
  if (value === "custom") return "custom_location";
  if (value === "recorded" || value === "online" || value === "campus" || value === "custom_location") {
    return value;
  }
  return "recorded";
}

export function getLearningMode(value: string | null | undefined) {
  return LEARNING_MODES.find((mode) => mode.id === resolveTier(value)) ?? LEARNING_MODES[0];
}

export function formatRwf(amount: number): string {
  return `${Math.round(amount ?? 0).toLocaleString("en-US")} RWF`;
}

// ─── 80/20 commission split (preserved from step 5 SQL engine) ───────────────

export const TUTOR_COMMISSION_RATE = 0.8;

export function tutorCut(amount: number): number {
  return Math.round(amount * TUTOR_COMMISSION_RATE);
}

export function platformCut(amount: number): number {
  return amount - tutorCut(amount);
}

// ─── Optional beta campus metadata ───────────────────────────────────────────
// Kept strictly as optional metadata / filter for the 5-month beta — never required.

export const BETA_CAMPUS_TAGS = ["AUCA Masoro", "AUCA Gishushu"] as const;

export const NO_CAMPUS_TAG = "No campus tag";

// ─── Admin / creator identity ────────────────────────────────────────────────

export const ADMIN_CREATOR = {
  name: process.env.NEXT_PUBLIC_ADMIN_NAME ?? "Benjamin Nshimiye",
  email: (process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "benjaminnshimiye633@gmail.com").toLowerCase(),
  title: "Platform Creator & Admin",
} as const;

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const configured = (process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? ADMIN_CREATOR.email).toLowerCase();
  return normalized === configured;
}

export const TIME_SLOTS = [
  "Morning (08:00–10:00)",
  "Afternoon (13:00–15:00)",
  "Evening (17:00–19:00)",
] as const;
