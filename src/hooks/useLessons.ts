"use client";

/**
 * useLessons
 * Thin reader over the single Supabase-backed lesson catalog held in AppContext.
 * No mock/seed data is ever injected.
 */

import { useApp, type AppLesson, type LessonsStatus } from "@/context/AppContext";

export type LessonsState = LessonsStatus;

export function useLessons() {
  const { lessons, lessonsStatus, lessonsError, refreshLessons } = useApp();

  return {
    lessons,
    refreshLessons,
    loading: lessonsStatus === "loading",
    isEmpty: (lessonsStatus === "loaded" || lessonsStatus === "no-supabase") && lessons.length === 0,
    hasError: lessonsStatus === "error",
    noSupabase: lessonsStatus === "no-supabase",
    status: lessonsStatus as LessonsStatus,
    error: lessonsError,
  };
}

export type Lesson = AppLesson;
