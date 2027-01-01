"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { getOptionalSupabaseClient, hasSupabaseConfig } from "@/lib/supabase";
import { getTutorProfiles } from "@/lib/db";
import {
  ADMIN_INSTRUCTOR,
  makeManualInstructor,
  readManualInstructors,
  saveManualInstructors,
  type Instructor,
  type ManualInstructorInput,
} from "@/lib/instructors";
import { DEFAULT_CATEGORY, normalizeCategory } from "@/lib/platform";

/** Merges the admin/creator, manually added tutors, and Supabase tutor profiles. */
export function useInstructors() {
  const [manual, setManual] = useState<Instructor[]>(() => readManualInstructors());
  const [supabaseTutors, setSupabaseTutors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(() => hasSupabaseConfig());

  useEffect(() => {
    const sb = getOptionalSupabaseClient();
    if (!sb) return;
    let active = true;
    void Promise.all([
      getTutorProfiles(sb),
      sb.from("manual_tutors").select("*").eq("approved", true).order("created_at", { ascending: false }),
    ])
      .then(([rows, manualRes]) => {
        if (!active) return;
        const registered: Instructor[] = rows
          .filter((row) => row.full_name?.trim() && !row.is_suspended && row.tutor_approved !== false)
          .map((row) => ({
            id: row.id,
            name: row.full_name,
            title: row.headline || "AMANOTA Instructor",
            bio: row.bio ?? "",
            categories: [normalizeCategory(row.category ?? DEFAULT_CATEGORY)],
            campusTag: row.campus_tag ?? null,
            avatarUrl: row.avatar_url ?? null,
            role: "tutor" as const,
            source: "supabase" as const,
          }));
        const approvedManual: Instructor[] = (manualRes.data ?? [])
          .filter((t) => t.approved)
          .map((t) => ({
            id: t.id,
            name: t.name,
            title: t.title || "Instructor",
            bio: t.bio ?? "",
            categories: (Array.isArray(t.categories) ? t.categories : [DEFAULT_CATEGORY]).map(normalizeCategory),
            campusTag: t.campus_tag ?? null,
            avatarUrl: t.avatar_url ?? null,
            role: "tutor" as const,
            source: "supabase" as const,
          }));
        setSupabaseTutors([...approvedManual, ...registered]);
      })
      .catch((err) => { console.warn("[useInstructors] tutor directory unavailable:", err instanceof Error ? err.message : String(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const instructors = useMemo(() => {
    const result: Instructor[] = [ADMIN_INSTRUCTOR];
    const seen = new Set<string>(["admin-creator", ADMIN_INSTRUCTOR.name.toLowerCase()]);
    for (const item of [...manual, ...supabaseTutors]) {
      const key = item.name.toLowerCase();
      if (seen.has(item.id) || seen.has(key)) continue;
      seen.add(item.id);
      seen.add(key);
      result.push(item);
    }
    return result;
  }, [manual, supabaseTutors]);

  const addInstructor = useCallback((input: ManualInstructorInput) => {
    const created = makeManualInstructor(input);
    setManual((prev) => {
      const next = [...prev, created];
      saveManualInstructors(next);
      return next;
    });
    return created;
  }, []);

  const removeInstructor = useCallback((id: string) => {
    setManual((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveManualInstructors(next);
      return next;
    });
  }, []);

  const findInstructor = useCallback((nameOrId: string | null | undefined): Instructor | undefined => {
    if (!nameOrId) return undefined;
    const target = nameOrId.toLowerCase();
    return instructors.find((item) => item.id.toLowerCase() === target || item.name.toLowerCase() === target);
  }, [instructors]);

  return { instructors, manual, loading, addInstructor, removeInstructor, findInstructor };
}
