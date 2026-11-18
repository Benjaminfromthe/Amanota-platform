"use client";

/**
 * useLessons
 * Loads lessons exclusively from Supabase.
 * Returns an empty array when:
 *   - Supabase env vars are not configured
 *   - The lessons table has 0 published rows
 *   - A network error occurs
 *
 * No mock/seed data is ever injected. The platform starts fresh.
 */

import { useState, useEffect } from "react";
import type { AppLesson } from "@/context/AppContext";

interface DbLesson {
  id:            string;
  title:         string;
  course_code:   string;
  faculty:       string;
  campus:        string;
  description:   string;
  video_url:     string;
  thumbnail_url: string | null;
  duration:      string | null;
  rating:        number;
  review_count:  number;
  tags:          string[];
  price_recorded: number;
  price_online:   number;
  price_campus:   number;
  price_custom:   number;
  creator_id:    string | null;
  profiles?: { full_name: string; student_id: string } | null;
}

function dbToAppLesson(row: DbLesson): AppLesson {
  const facultyKeyMap: Record<string, AppLesson["facultyKey"]> = {
    "Software Engineering":   "Software Engineering",
    "Networking":             "Networking",
    "Information Management": "Information Management",
    "Business":               "Business",
    "Theology":               "Theology",
    "Nursing":                "Nursing",
    "Education":              "Education",
  };

  const fk          = facultyKeyMap[row.faculty] ?? "Software Engineering";
  const tutorName   = row.profiles?.full_name ?? "AUCA Peer Tutor";
  const initials    = tutorName.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? "").slice(0, 2).join("") || "AT";

  return {
    id:           row.id,
    courseCode:   row.course_code,
    courseCodeColor: "primary",
    faculty:      row.faculty,
    facultyKey:   fk,
    title:        row.title,
    description:  row.description,
    duration:     row.duration ?? "",
    thumbnail:    row.thumbnail_url ?? "",
    thumbnailAlt: row.title,
    tutorId:      row.creator_id ?? "unknown",
    basePrice:    1000,
    tiers: { recorded: 1000, online: 2000, campus: 3000, custom: 5000 },
    rating:       row.rating ?? 0,
    reviewCount:  row.review_count ?? 0,
    campus:       (row.campus as AppLesson["campus"]) ?? "both",
    tags:         row.tags ?? [],
    instructor: {
      initials,
      name:  tutorName,
      title: "AUCA Verified Peer Tutor",
      color: "primary",
    },
    assets: [],
  };
}

export type LessonsState = "idle" | "loading" | "loaded" | "error" | "no-supabase";

export function useLessons() {
  const [lessons, setLessons]   = useState<AppLesson[]>([]);
  const [status,  setStatus]    = useState<LessonsState>("idle");
  const [error,   setError]     = useState<string | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      // Supabase not configured — show empty state
      setStatus("no-supabase");
      return;
    }

    setStatus("loading");

    import("@/lib/supabase")
      .then(({ getSupabaseClient }) => {
        const sb = getSupabaseClient();
        return sb
          .from("lessons")
          .select("*, profiles(full_name, student_id)")
          .eq("is_published", true)
          .order("created_at", { ascending: false });
      })
      .then(({ data, error: sbError }) => {
        if (sbError) {
          console.error("[useLessons] Supabase error:", sbError.message);
          setError(sbError.message);
          setStatus("error");
          return;
        }
        setLessons((data ?? []).map((row) => dbToAppLesson(row as DbLesson)));
        setStatus("loaded");
      })
      .catch((err) => {
        console.error("[useLessons] Fetch error:", err);
        setStatus("error");
      });
  }, []);

  return {
    lessons,
    loading:    status === "loading",
    isEmpty:    (status === "loaded" || status === "no-supabase") && lessons.length === 0,
    hasError:   status === "error",
    noSupabase: status === "no-supabase",
    status,
    error,
  };
}
