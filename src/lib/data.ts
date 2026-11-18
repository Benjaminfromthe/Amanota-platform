/**
 * data.ts — Type definitions only.
 * All mock lesson/session/purchase arrays have been removed.
 * Real data is loaded dynamically from Supabase via useLessons() hook.
 */

// ─── Re-export all shared types from AppContext ───────────────────────────────
export type {
  AppLesson, User, Purchase, WalletTransaction, Booking,
  CreatorLesson, Tier, Campus, Faculty,
} from "@/context/AppContext";

// ─── Legacy types used by dashboard components ────────────────────────────────

export type LessonStatus = "in-progress" | "completed" | "not-started";

export interface Instructor {
  initials: string;
  name: string;
  title: string;
  color?: "primary" | "secondary";
}

export interface LessonAsset {
  icon: string;
  label: string;
  color?: "primary" | "secondary" | "tertiary";
}

export interface Lesson {
  id: string;
  courseCode: string;
  courseCodeColor: "primary" | "secondary";
  faculty: string;
  title: string;
  description: string;
  duration: string;
  progress: number;
  status: LessonStatus;
  resumeAt?: string;
  instructor: Instructor;
  assets: LessonAsset[];
  thumbnail: string;
  thumbnailAlt: string;
}

export interface SessionCard {
  id: string;
  courseCode: string;
  type: "campus" | "online" | "cafe";
  subject: string;
  mentorName: string;
  mentorImg: string;
  mentorImgAlt: string;
  rating: string;
  sessionCount: number;
  price: number;
  date: string;
  time: string;
  locationTitle: string;
  locationDetail: string;
  accentColor: "primary" | "secondary";
  badge?: string;
  badgeColor?: "error" | "primary" | "secondary";
  whatsapp?: string;
  meetLink?: string;
  fellow?: string;
  tutorPayout: number;
}

// ─── Empty arrays — real data comes from Supabase ─────────────────────────────
export const lessons: Lesson[]      = [];
export const sessions: SessionCard[] = [];

// appLessons is kept as an empty array; useLessons() populates from Supabase
import type { AppLesson } from "@/context/AppContext";
export const appLessons: AppLesson[] = [];
