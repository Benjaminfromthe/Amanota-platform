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
  Loader2, MapPinned, Users, Search, X, ArrowUpRight,
} from "lucide-react";
import { FadeUp, StaggerGrid, StaggerItem, LayoutPill } from "@/components/ui/MotionPrimitives";

const MODE_ICONS = {
  recorded: <Monitor size={18} color="var(--color-primary-container)" />,
  online: <Video size={18} color="var(--color-primary-container)" />,
  campus: <Building2 size={18} color="var(--color-primary-container)" />,
  custom_location: <MapPin size={18} color="var(--color-primary-container)" />,
} as const;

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
      const mc = categoryFilter === "all" || l.category === categoryFilter;
      const mt = campusTagFilter === "all" || (campusTagFilter === "none" ? !l.campusTag : l.campusTag === campusTagFilter);
      const mi = instructorFilter === "all" || l.instructorName.toLowerCase() === instructorFilter.toLowerCase() || l.instructorId === instructorFilter;
      const mq = !q || [l.title, l.description, l.category, l.courseCode, l.instructorName, ...l.tags]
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
      <main style={{ width: "100%", minHeight: "100vh", backgroundColor: "var(--color-canvas)" }}>

        {/* ── Compact editorial dark-charcoal hero ─────────────────────── */}
        <div style={{ position: "relative", overflow: "hidden", backgroundColor: "var(--color-obsidian)", color: "white", padding: "2.25rem 2rem" }}>
          {/* Animated ambient lighting */}
          <div aria-hidden="true" className="ambient-glow" style={{ position: "absolute", top: "-10rem", right: "4%", width: "28rem", height: "28rem", borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.24), transparent 68%)" }} />
          <div aria-hidden="true" className="ambient-glow-alt" style={{ position: "absolute", bottom: "-14rem", left: "12%", width: "30rem", height: "30rem", borderRadius: "50%", background: "radial-gradient(circle, rgba(245,158,11,0.12), transparent 70%)" }} />
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)", backgroundSize: "32px 32px", pointerEvents: "none" }} />

          <div style={{ position: "relative", maxWidth: "1280px", margin: "0 auto" }}>
            <FadeUp>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.875rem" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.25rem 0.6875rem", borderRadius: "9999px", backgroundColor: "rgba(16,185,129,0.16)", border: "1px solid rgba(16,185,129,0.3)", color: "var(--color-primary-container)", fontFamily: "var(--font-label)", fontSize: "0.675rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "var(--color-secondary)" }} />
                  {PLATFORM_NAME} · {PLATFORM_TAGLINE}
                </span>
              </div>
              <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "clamp(1.85rem, 3.6vw, 2.75rem)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.12, margin: "0 0 0.75rem", maxWidth: "38rem" }}>
                Learn anything, from people who know it.
              </h1>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.95rem", color: "rgba(247,247,245,0.66)", margin: "0 0 1.25rem", lineHeight: 1.6, maxWidth: "36rem" }}>
                Watch recorded lessons or book live and in-person sessions across academics, sports, entertainment, and more.
              </p>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {[
                  { icon: <ShieldCheck size={13} />, label: "Escrow Protected" },
                  { icon: <Users size={13} />, label: "80% to Instructors" },
                  { icon: <PlayCircle size={13} />, label: "Watch or Book" },
                ].map((b) => (
                  <span key={b.label} style={{ display: "flex", alignItems: "center", gap: "0.375rem", padding: "0.3125rem 0.75rem", borderRadius: "9999px", backgroundColor: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(247,247,245,0.88)", fontFamily: "var(--font-label)", fontSize: "0.725rem", fontWeight: 600 }}>
                    {b.icon} {b.label}
                  </span>
                ))}
              </div>
            </FadeUp>

            {/* Four interactive mode cards */}
            <StaggerGrid style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.75rem", marginTop: "1.75rem" }}>
              {LEARNING_MODES.map((mode) => (
                <StaggerItem key={mode.id} hoverLift>
                  <div className="card-lift" style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.875rem 1rem", borderRadius: "0.75rem", backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                    <div style={{ width: "2.25rem", height: "2.25rem", borderRadius: "0.5rem", backgroundColor: "rgba(16,185,129,0.16)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {MODE_ICONS[mode.id]}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ fontFamily: "var(--font-headline)", fontSize: "0.8125rem", fontWeight: 700, color: "white", margin: 0 }}>{mode.shortLabel}</p>
                      <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, color: "var(--color-secondary-fixed-dim)", margin: 0 }}>{formatRwf(mode.priceRwf)}</p>
                    </div>
                    <ArrowUpRight size={14} color="rgba(255,255,255,0.35)" />
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </div>

        {/* ── Sticky filter bar ────────────────────────────────────────── */}
        <div className="backdrop-blur-md" style={{
          position: "sticky", top: "64px", zIndex: 40,
          backgroundColor: "rgba(255,255,255,0.92)",
          borderBottom: "1px solid var(--color-outline-variant)",
          padding: "0.75rem 2rem",
        }}>
          <div style={{ maxWidth: "1280px", margin: "0 auto", display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap", position: "relative" }}>
              {(["all", ...CATEGORIES.map((c) => c.id)] as ("all" | CategoryId)[]).map((id) => {
                const active = categoryFilter === id;
                const label = id === "all" ? "All Categories" : CATEGORIES.find((c) => c.id === id)?.label ?? id;
                return (
                  <button key={id} onClick={() => setCategoryFilter(id)}
                    style={{
                      position: "relative", padding: "0.375rem 0.875rem", borderRadius: "9999px",
                      border: active ? "none" : "1.5px solid var(--color-outline-variant)",
                      backgroundColor: active ? "transparent" : "white",
                      color: active ? "white" : "var(--color-on-surface-variant)",
                      fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600,
                      cursor: "pointer", whiteSpace: "nowrap",
                    }}
                  >
                    <LayoutPill layoutId="explore-category-pill" active={active} style={{ position: "absolute", inset: 0, borderRadius: "9999px", backgroundColor: "var(--color-primary)", zIndex: 0 }} />
                    <span style={{ position: "relative", zIndex: 1 }}>{label}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ width: "1px", height: "20px", backgroundColor: "var(--color-outline-variant)" }} />

            <label style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)" }}>
              <MapPinned size={14} color="var(--color-outline)" />
              <select aria-label="Filter by campus tag (beta metadata)" value={campusTagFilter}
                onChange={(e) => setCampusTagFilter(e.target.value as typeof campusTagFilter)}
                style={{ padding: "0.3125rem 0.5rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)", cursor: "pointer" }}>
                <option value="all">All campus tags (beta)</option>
                {BETA_CAMPUS_TAGS.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                <option value="none">{NO_CAMPUS_TAG}</option>
              </select>
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: "0.375rem", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)" }}>
              <Users size={14} color="var(--color-outline)" />
              <select aria-label="Filter by instructor" value={instructorFilter}
                onChange={(e) => setInstructorFilter(e.target.value)}
                style={{ padding: "0.3125rem 0.5rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "white", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: "var(--color-on-surface-variant)", cursor: "pointer" }}>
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
            <FadeUp style={{ marginBottom: "2rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0 }}>
                  Instructors &amp; Tutors
                </h2>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)" }}>
                  Select an instructor to see their lessons
                </span>
              </div>
              <div className="no-scrollbar" style={{ display: "flex", gap: "0.75rem", overflowX: "auto", paddingBottom: "0.25rem" }}>
                {instructors.map((i) => {
                  const active = instructorFilter.toLowerCase() === i.name.toLowerCase();
                  return (
                    <button key={i.id} onClick={() => setInstructorFilter(active ? "all" : i.name)}
                      className="card-lift"
                      style={{ display: "flex", alignItems: "center", gap: "0.625rem", padding: "0.625rem 0.875rem", borderRadius: "0.75rem", border: active ? "2px solid var(--color-primary)" : "1px solid var(--color-outline-variant)", backgroundColor: active ? "var(--color-primary-fixed)" : "white", cursor: "pointer", flexShrink: 0, textAlign: "left" }}>
                      <div style={{ width: "34px", height: "34px", borderRadius: "50%", backgroundColor: i.isAdmin ? "var(--color-obsidian)" : "var(--color-primary)", color: i.isAdmin ? "var(--color-primary-container)" : "white", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>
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
            </FadeUp>
          )}

          {loading && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "5rem 2rem", gap: "1rem" }}>
              <Loader2 size={34} color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} />
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface-variant)" }}>Loading lessons…</p>
            </div>
          )}

          {!loading && filtered.length > 0 && (
            <StaggerGrid style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.25rem" }}>
              {filtered.map((lesson) => (
                <ExploreLessonCard key={lesson.id} lesson={lesson} />
              ))}
            </StaggerGrid>
          )}

          {!loading && !isEmpty && !hasError && filtered.length === 0 && lessons.length > 0 && (
            <div style={{ textAlign: "center", padding: "4rem 2rem", backgroundColor: "white", borderRadius: "0.875rem", border: "1px solid var(--color-outline-variant)" }}>
              <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.125rem", color: "var(--color-on-surface)", marginBottom: "0.5rem" }}>No lessons match these filters</p>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", marginBottom: "1.25rem" }}>Try a different category, instructor, or search term.</p>
              <button onClick={clearFilters} style={{ padding: "0.5rem 1.25rem", borderRadius: "0.5rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontWeight: 700 }}>Clear filters</button>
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
