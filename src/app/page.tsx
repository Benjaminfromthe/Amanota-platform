"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ExploreLessonCard from "@/components/explore/ExploreLessonCard";
import EmptyLessonsState from "@/components/ui/EmptyState";
import { useLessons } from "@/hooks/useLessons";
import { useInstructors } from "@/hooks/useInstructors";
import { initialsFromName } from "@/lib/instructors";
import {
  CATEGORIES, LEARNING_MODES, BETA_CAMPUS_TAGS, NO_CAMPUS_TAG,
  PLATFORM_NAME, PLATFORM_TAGLINE, isCategoryId, formatRwf,
  type CategoryId,
} from "@/lib/platform";
import {
  Monitor, Video, Building2, MapPin, ShieldCheck, PlayCircle,
  Loader2, MapPinned, Users, Search, X,
} from "lucide-react";

const MODE_ICONS = {
  recorded: <Monitor size={18} color="rgba(255,255,255,0.92)" />,
  online: <Video size={18} color="rgba(255,255,255,0.92)" />,
  campus: <Building2 size={18} color="rgba(255,255,255,0.92)" />,
  custom_location: <MapPin size={18} color="rgba(255,255,255,0.92)" />,
} as const;

function pillStyle(active: boolean, activeBg = "var(--color-primary)", activeText = "white"): React.CSSProperties {
  return {
    padding: "0.375rem 0.875rem", borderRadius: "9999px",
    border: active ? "none" : "1.5px solid var(--color-outline-variant)",
    backgroundColor: active ? activeBg : "transparent",
    color: active ? activeText : "var(--color-on-surface-variant)",
    fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600,
    cursor: "pointer", transition: "all 0.15s", whiteSpace: "nowrap",
  };
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lessons, loading, isEmpty, hasError, noSupabase, error } = useLessons();
  const { instructors } = useInstructors();

  const query = searchParams.get("q") ?? "";
  const categoryParam = searchParams.get("category");
  const initialCategory: "all" | CategoryId = isCategoryId(categoryParam) ? categoryParam : "all";

  const [categoryFilter, setCategoryFilter] = useState<"all" | CategoryId>(initialCategory);
  const [campusTagFilter, setCampusTagFilter] = useState<"all" | "none" | (typeof BETA_CAMPUS_TAGS)[number]>("all");
  const [instructorFilter, setInstructorFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((l) => {
      const mc =
        categoryFilter === "all" || l.category === categoryFilter;
      const mt =
        campusTagFilter === "all" ||
        (campusTagFilter === "none" ? !l.campusTag : l.campusTag === campusTagFilter);
      const mi =
        instructorFilter === "all" ||
        l.instructorName.toLowerCase() === instructorFilter.toLowerCase() ||
        l.instructorId === instructorFilter;
      const mq =
        !q ||
        [l.title, l.description, l.category, l.courseCode, l.instructorName, ...l.tags]
          .some((field) => (field ?? "").toLowerCase().includes(q));
      return mc && mt && mi && mq;
    });
  }, [lessons, categoryFilter, campusTagFilter, instructorFilter, query]);

  const hasFilters = categoryFilter !== "all" || campusTagFilter !== "all" || instructorFilter !== "all" || !!query;

  const clearFilters = () => {
    setCategoryFilter("all");
    setCampusTagFilter("all");
    setInstructorFilter("all");
    if (query) router.replace("/");
  };

  return (
    <>
      <Header />
      <main style={{ width: "100%", minHeight: "100vh", backgroundColor: "var(--color-surface-container-low)" }}>

        {/* ── Hero banner ─────────────────────────────────────────────── */}
        <div style={{
          background: "linear-gradient(135deg, #1e1b4b 0%, #3525cd 55%, #4f46e5 100%)",
          padding: "2.5rem 2rem",
        }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2rem", flexWrap: "wrap" }}>
            <div style={{ maxWidth: "36rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.875rem" }}>
                <div style={{ width: "28px", height: "28px", borderRadius: "0.375rem", backgroundColor: "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <PlayCircle size={16} color="white" />
                </div>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, color: "rgba(255,255,255,0.78)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {PLATFORM_NAME} · {PLATFORM_TAGLINE}
                </span>
              </div>
              <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "clamp(1.5rem,3.5vw,2.25rem)", fontWeight: 700, color: "white", letterSpacing: "-0.02em", lineHeight: 1.2, margin: "0 0 0.75rem" }}>
                Learn anything, from people who know it
              </h1>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "1rem", color: "rgba(255,255,255,0.74)", margin: "0 0 1.25rem", lineHeight: 1.65 }}>
                Browse video lessons and skills across academics, sports, entertainment, and more. Watch a recorded lesson or book an online or in-person session with an instructor.
              </p>
              <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap" }}>
                {[
                  { icon: <ShieldCheck size={13} />, label: "Escrow Protected" },
                  { icon: <Users size={13} />, label: "80% to Instructors" },
                  { icon: <PlayCircle size={13} />, label: "Watch or Book" },
                ].map((b) => (
                  <span key={b.label} style={{
                    display: "flex", alignItems: "center", gap: "0.375rem",
                    padding: "0.3125rem 0.75rem", borderRadius: "9999px",
                    backgroundColor: "rgba(255,255,255,0.12)",
                    color: "rgba(255,255,255,0.88)",
                    fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600,
                  }}>
                    {b.icon} {b.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Four learning modes / prices */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem", flexShrink: 0 }}>
              {LEARNING_MODES.map((mode) => (
                <div key={mode.id} style={{
                  display: "flex", alignItems: "center", gap: "0.625rem",
                  padding: "0.625rem 0.875rem", borderRadius: "0.75rem",
                  backgroundColor: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  minWidth: "165px",
                }}>
                  {MODE_ICONS[mode.id]}
                  <div>
                    <p style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, color: "white", margin: 0 }}>{mode.shortLabel}</p>
                    <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 600, color: "rgba(255,255,255,0.68)", margin: 0 }}>{formatRwf(mode.priceRwf)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Sticky filter bar ────────────────────────────────────────── */}
        <div style={{
          position: "sticky", top: "64px", zIndex: 40,
          backgroundColor: "white",
          borderBottom: "1px solid var(--color-outline-variant)",
          padding: "0.75rem 2rem",
        }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            {/* Category chips */}
            <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
              {(["all", ...CATEGORIES.map((c) => c.id)] as ("all" | CategoryId)[]).map((id) => {
                const active = categoryFilter === id;
                const label = id === "all" ? "All Categories" : CATEGORIES.find((c) => c.id === id)?.label ?? id;
                return (
                  <button key={id} onClick={() => setCategoryFilter(id)} style={pillStyle(active, "var(--color-secondary)", "var(--color-on-secondary)")}>
                    {label}
                  </button>
                );
              })}
            </div>

            <div style={{ width: "1px", height: "20px", backgroundColor: "var(--color-outline-variant)" }} />

            {/* Optional beta campus metadata filter */}
            <label style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)" }}>
              <MapPinned size={14} color="var(--color-outline)" />
              <select
                aria-label="Filter by campus tag (beta metadata)"
                value={campusTagFilter}
                onChange={(e) => setCampusTagFilter(e.target.value as typeof campusTagFilter)}
                style={{ padding: "0.3125rem 0.5rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)", cursor: "pointer" }}
              >
                <option value="all">All campus tags (beta)</option>
                {BETA_CAMPUS_TAGS.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                <option value="none">{NO_CAMPUS_TAG}</option>
              </select>
            </label>

            {/* Instructor filter */}
            <label style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)" }}>
              <Users size={14} color="var(--color-outline)" />
              <select
                aria-label="Filter by instructor"
                value={instructorFilter}
                onChange={(e) => setInstructorFilter(e.target.value)}
                style={{ padding: "0.3125rem 0.5rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)", cursor: "pointer" }}
              >
                <option value="all">All instructors</option>
                {instructors.map((i) => <option key={i.id} value={i.name}>{i.name}</option>)}
              </select>
            </label>

            <span style={{ marginLeft: "auto", fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 600, color: "var(--color-on-surface-variant)", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {loading && <Loader2 size={13} color="var(--color-primary)" style={{ animation: "spin 0.8s linear infinite" }} />}
              {!loading && `${filtered.length} lesson${filtered.length !== 1 ? "s" : ""}`}
              {loading && "Loading…"}
              {hasFilters && (
                <button onClick={clearFilters} title="Clear all filters" style={{ display: "inline-flex", alignItems: "center", gap: "0.1875rem", border: "none", background: "transparent", color: "var(--color-primary)", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>
                  <X size={12} /> Clear
                </button>
              )}
            </span>
          </div>
        </div>

        {/* Grid section */}
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.75rem 2rem 4rem" }}>
          {query && (
            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <Search size={14} /> Results for <strong style={{ color: "var(--color-on-surface)" }}>&ldquo;{query}&rdquo;</strong>
            </p>
          )}

          {/* Instructor directory strip */}
          {!loading && instructors.length > 0 && (
            <div style={{ marginBottom: "2rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0 }}>
                  Instructors &amp; Tutors
                </h2>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)" }}>
                  Select an instructor to see their lessons
                </span>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", overflowX: "auto", paddingBottom: "0.25rem" }}>
                {instructors.map((i) => {
                  const active = instructorFilter.toLowerCase() === i.name.toLowerCase();
                  return (
                    <button key={i.id} onClick={() => setInstructorFilter(active ? "all" : i.name)}
                      style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.625rem 0.875rem", borderRadius: "0.75rem", border: active ? "2px solid var(--color-primary)" : "1px solid var(--color-outline-variant)", backgroundColor: active ? "rgba(226,223,255,0.35)" : "white", cursor: "pointer", flexShrink: 0, textAlign: "left" }}>
                      <div style={{ width: "34px", height: "34px", borderRadius: "50%", backgroundColor: i.isAdmin ? "var(--color-secondary)" : "var(--color-primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>
                        {initialsFromName(i.name)}
                      </div>
                      <div>
                        <p style={{ fontFamily: "var(--font-label)", fontSize: "0.8125rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0 }}>{i.name}</p>
                        <p style={{ fontFamily: "var(--font-label)", fontSize: "0.6875rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{i.title}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {loading && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5rem 2rem", gap: "1rem" }}>
              <Loader2 size={36} color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} />
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface-variant)" }}>Loading lessons…</p>
            </div>
          )}

          {!loading && filtered.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
              {filtered.map((lesson) => (
                <ExploreLessonCard key={lesson.id} lesson={lesson} />
              ))}
            </div>
          )}

          {!loading && !isEmpty && !hasError && filtered.length === 0 && lessons.length > 0 && (
            <div style={{ textAlign: "center", padding: "4rem 2rem", backgroundColor: "white", borderRadius: "0.875rem", border: "1px solid var(--color-outline-variant)" }}>
              <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.125rem", color: "var(--color-on-surface)", marginBottom: "0.5rem" }}>No lessons match these filters</p>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", marginBottom: "1.25rem" }}>Try a different category, instructor, or search term.</p>
              <button onClick={clearFilters} style={{ padding: "0.5rem 1.25rem", borderRadius: "0.5rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontWeight: 600 }}>Clear filters</button>
            </div>
          )}

          {!loading && (isEmpty || hasError) && (
            <EmptyLessonsState noSupabase={noSupabase} hasError={hasError} errorMsg={error} />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}><Loader2 size={28} style={{ animation: "spin 1s linear infinite" }} /></div>}>
      <ExploreContent />
    </Suspense>
  );
}
