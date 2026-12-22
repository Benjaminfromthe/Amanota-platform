/**
 * instructors.ts — Flexible instructor / tutor directory helpers.
 *
 * Starts with the platform admin/creator and lets admins add tutors manually.
 * Supabase profiles with role='tutor' are merged in at runtime by useInstructors().
 */

import { ADMIN_CREATOR, DEFAULT_CATEGORY, normalizeCategory, type CategoryId } from "./platform";

export interface Instructor {
  id: string;
  name: string;
  title: string;
  bio?: string;
  categories: CategoryId[];
  campusTag?: string | null;
  avatarUrl?: string | null;
  role: "admin" | "tutor";
  isAdmin?: boolean;
  source: "admin" | "manual" | "supabase";
}

export const ADMIN_INSTRUCTOR: Instructor = {
  id: "admin-creator",
  name: ADMIN_CREATOR.name,
  title: ADMIN_CREATOR.title,
  bio: "Creator of AMANOTA. Publishing lessons and onboarding instructors across all categories.",
  categories: ["academics", "sports", "entertainment", "other_skills"],
  campusTag: null,
  role: "admin",
  isAdmin: true,
  source: "admin",
};

export const MANUAL_INSTRUCTORS_KEY = "amanota-instructors-v1";

export interface ManualInstructorInput {
  name: string;
  title?: string;
  bio?: string;
  categories: CategoryId[];
  campusTag?: string | null;
  avatarUrl?: string | null;
}

export function initialsFromName(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .slice(0, 2)
      .join("") || "AM"
  );
}

export function readManualInstructors(): Instructor[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MANUAL_INSTRUCTORS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Instructor => !!item && typeof item === "object" && typeof (item as Instructor).name === "string")
      .map((item) => ({
        id: item.id || `manual-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: item.name,
        title: item.title || "Instructor",
        bio: item.bio ?? "",
        categories: (Array.isArray(item.categories) ? item.categories : [DEFAULT_CATEGORY]).map(normalizeCategory),
        campusTag: item.campusTag ?? null,
        avatarUrl: item.avatarUrl ?? null,
        role: "tutor",
        isAdmin: false,
        source: "manual",
      }));
  } catch {
    return [];
  }
}

export function saveManualInstructors(instructors: Instructor[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MANUAL_INSTRUCTORS_KEY, JSON.stringify(instructors));
  } catch {
    /* storage unavailable — ignore */
  }
}

export function makeManualInstructor(input: ManualInstructorInput): Instructor {
  const name = input.name.trim();
  return {
    id: `manual-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
    name,
    title: input.title?.trim() || "Instructor",
    bio: input.bio?.trim() || "",
    categories: input.categories.length ? input.categories : [DEFAULT_CATEGORY],
    campusTag: input.campusTag?.trim() || null,
    avatarUrl: input.avatarUrl?.trim() || null,
    role: "tutor",
    isAdmin: false,
    source: "manual",
  };
}
