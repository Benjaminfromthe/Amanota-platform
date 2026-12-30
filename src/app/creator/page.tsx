"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FadeUp, EASE } from "@/components/ui/MotionPrimitives";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useApp } from "@/context/AppContext";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { useInstructors } from "@/hooks/useInstructors";
import { getOptionalSupabaseClient } from "@/lib/supabase";
import { insertLesson, getLessonsByCreator, getWalletTransactions, getWallet } from "@/lib/db";
import {
  CATEGORIES, LEARNING_MODES, BETA_CAMPUS_TAGS, ADMIN_CREATOR,
  formatRwf, type CategoryId, type TierId,
} from "@/lib/platform";
import { Loader2, Upload, AlertCircle, CheckCircle2, Library, Receipt, Wallet, Info, Plus, Trash2, Users } from "lucide-react";

type Toast = { message: string; isError: boolean } | null;

function formatDate(iso: string) {
  try { return new Date(iso).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return iso.slice(0, 10); }
}

export default function CreatorPage() {
  const { ready } = useAuthGuard();
  const { walletTransactions, creatorLessons, uploadLesson, getTutorWalletBalance, getPlatformRevenue, currentUser, supabaseUserId } = useApp();
  const { instructors, addInstructor, removeInstructor } = useInstructors();

  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [category, setCategory] = useState<CategoryId>("academics");
  const [campusTag, setCampusTag] = useState<string>("");
  const [instructorName, setInstructorName] = useState<string>(ADMIN_CREATOR.name);
  const [videoUrl, setVideoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [selectedModes, setSelectedModes] = useState<TierId[]>(["recorded"]);
  const [toast, setToast] = useState<Toast>(null);

  // Manual tutor form
  const [showTutorForm, setShowTutorForm] = useState(false);
  const [tutorName, setTutorName] = useState("");
  const [tutorTitle, setTutorTitle] = useState("");
  const [tutorCategories, setTutorCategories] = useState<CategoryId[]>(["academics"]);
  const [tutorCampusTag, setTutorCampusTag] = useState("");

  const [sbBalance, setSbBalance] = useState<number | null>(null);
  const [sbTxns, setSbTxns] = useState<import("@/lib/db").WalletTxWithLesson[] | null>(null);
  const [sbLessons, setSbLessons] = useState<import("@/lib/db").LessonRow[] | null>(null);

  useEffect(() => {
    const sb = getOptionalSupabaseClient();
    if (!supabaseUserId || !sb) return;
    let active = true;
    void getWallet(sb, supabaseUserId).then((w) => { if (active && w) setSbBalance(w.balance_rwf); }).catch(() => {});
    void getWalletTransactions(sb, supabaseUserId).then((t) => { if (active) setSbTxns(t); }).catch(() => {});
    void getLessonsByCreator(sb, supabaseUserId).then((l) => { if (active) setSbLessons(l); }).catch(() => {});
    return () => { active = false; };
  }, [supabaseUserId]);

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 4000);
  };

  const toggleMode = (id: TierId) =>
    setSelectedModes((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const toggleTutorCategory = (id: CategoryId) =>
    setTutorCategories((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const handleAddTutor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorName.trim()) { showToast("Enter the tutor's name.", true); return; }
    addInstructor({
      name: tutorName,
      title: tutorTitle,
      categories: tutorCategories.length ? tutorCategories : ["academics"],
      campusTag: tutorCampusTag || null,
    });
    setTutorName(""); setTutorTitle(""); setTutorCategories(["academics"]); setTutorCampusTag("");
    setShowTutorForm(false);
    showToast("Instructor added to the directory.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { showToast("Please enter a lesson title.", true); return; }
    if (selectedModes.length === 0) { showToast("Select at least one learning mode.", true); return; }

    const sb = getOptionalSupabaseClient();
    if (supabaseUserId && sb) {
      try {
        const inserted = await insertLesson(sb, {
          title: title.trim(),
          course_code: courseCode.trim().toUpperCase(),
          category,
          campus_tag: campusTag || null,
          instructor_name: instructorName || currentUser.name || ADMIN_CREATOR.name,
          description: description.trim(),
          video_url: videoUrl.trim(),
          creator_id: supabaseUserId,
        });
        setSbLessons((prev) => [inserted, ...(prev ?? [])]);
      } catch (err) {
        console.error("Supabase insertLesson error:", err);
        showToast("Could not save to the database. Check your connection and permissions.", true);
        return;
      }
    }

    uploadLesson({
      title: title.trim(),
      courseCode: courseCode.trim().toUpperCase(),
      category,
      campusTag: campusTag || null,
      instructorName: instructorName || ADMIN_CREATOR.name,
      videoUrl: videoUrl.trim(),
      description: description.trim(),
      tiers: selectedModes,
      tutorId: supabaseUserId ?? "admin-creator",
    });
    setTitle(""); setCourseCode(""); setVideoUrl(""); setDescription(""); setCampusTag("");
    setSelectedModes(["recorded"]);
    showToast("Lesson published successfully.");
  };

  const getLessonTitle = (lessonId: string) =>
    sbLessons?.find((l) => l.id === lessonId)?.title ?? creatorLessons.find((l) => l.id === lessonId)?.title ?? lessonId;

  const walletBalance = sbBalance ?? getTutorWalletBalance(currentUser.id || "admin-creator");
  const platformRevenue = getPlatformRevenue();
  const myTransactions = sbTxns ?? walletTransactions.filter((t) => t.tutorId === currentUser.id);

  if (!ready) {
    return (
      <>
        <Header />
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Loader2 size={32} color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} />
        </main>
      </>
    );
  }

  const displayedLessons = sbLessons ?? creatorLessons;

  return (
    <>
      <Header />
      <main style={{ width: "100%", minHeight: "100vh", backgroundColor: "var(--color-surface)" }}>
        <AnimatePresence>
          {toast && (
            <motion.div key={toast.message} initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ duration: 0.22, ease: EASE }}
              style={{ position: "fixed", top: "6rem", right: "1.5rem", zIndex: 300, backgroundColor: toast.isError ? "var(--color-error-container)" : "var(--color-secondary-container)", color: toast.isError ? "var(--color-on-error-container)" : "var(--color-on-secondary-container)", padding: "0.75rem 1.25rem", borderRadius: "0.75rem", fontFamily: "var(--font-label)", fontSize: "0.9rem", fontWeight: 600, boxShadow: "0 8px 24px rgba(15,17,21,0.14)", display: "flex", alignItems: "center", gap: "0.5rem", maxWidth: "24rem" }}>
              {toast.isError ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>

        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2rem" }}>
          <FadeUp style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "clamp(1.5rem, 3vw, 2rem)", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.375rem", letterSpacing: "-0.02em" }}>Creator Studio</h1>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9375rem", color: "var(--color-on-surface-variant)", margin: 0 }}>
              Publish lessons, manage instructors, and track your 80/20 earnings in real time.
            </p>
          </FadeUp>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "2rem", alignItems: "start" }}>
            {/* LEFT: Publish + directory */}
            <div>
              <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", padding: "1.75rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", marginBottom: "1.5rem" }}>
                <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Upload size={22} color="var(--color-primary)" /> Publish a New Lesson
                </h2>
                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <label style={{ display: "block" }}>
                    <span style={labelStyle}>Lesson Title *</span>
                    <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Introduction to Guitar Chords" style={inputStyle} required />
                  </label>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <label style={{ display: "block" }}>
                      <span style={labelStyle}>Category</span>
                      <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)} style={inputStyle}>
                        {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                    </label>
                    <label style={{ display: "block" }}>
                      <span style={labelStyle}>Short Label / Code (optional)</span>
                      <input type="text" value={courseCode} onChange={(e) => setCourseCode(e.target.value.toUpperCase())} placeholder="e.g. GUITAR101" style={inputStyle} />
                    </label>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <label style={{ display: "block" }}>
                      <span style={labelStyle}>Instructor</span>
                      <select value={instructorName} onChange={(e) => setInstructorName(e.target.value)} style={inputStyle}>
                        {instructors.map((i) => <option key={i.id} value={i.name}>{i.name}{i.isAdmin ? " (Admin / Creator)" : ""}</option>)}
                      </select>
                    </label>
                    <label style={{ display: "block" }}>
                      <span style={labelStyle}>Campus Tag (beta, optional)</span>
                      <select value={campusTag} onChange={(e) => setCampusTag(e.target.value)} style={inputStyle}>
                        <option value="">No campus tag</option>
                        {BETA_CAMPUS_TAGS.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                      </select>
                    </label>
                  </div>

                  <label style={{ display: "block" }}>
                    <span style={labelStyle}>Video URL (optional for live / in-person only)</span>
                    <input type="text" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=… or https://…/lesson.mp4" style={inputStyle} />
                  </label>

                  <label style={{ display: "block" }}>
                    <span style={labelStyle}>Description</span>
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What will learners get from this lesson? Cover topics, prerequisites, and outcomes." rows={4} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }} />
                  </label>

                  <div>
                    <span style={labelStyle}>Available Learning Modes</span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.375rem" }}>
                      {LEARNING_MODES.map((m) => (
                        <label key={m.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.625rem 0.875rem", borderRadius: "0.625rem", border: `1.5px solid ${selectedModes.includes(m.id) ? "var(--color-primary)" : "var(--color-outline-variant)"}`, backgroundColor: selectedModes.includes(m.id) ? "rgba(16,185,129,0.12)" : "transparent", cursor: "pointer" }}>
                          <input type="checkbox" checked={selectedModes.includes(m.id)} onChange={() => toggleMode(m.id)} style={{ accentColor: "var(--color-primary)", width: "1rem", height: "1rem" }} />
                          <span style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 600, color: selectedModes.includes(m.id) ? "var(--color-primary)" : "var(--color-on-surface-variant)" }}>
                            {m.label} ({formatRwf(m.priceRwf)})
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button type="submit" style={{ padding: "0.875rem", borderRadius: "0.75rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "1rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", marginTop: "0.25rem" }}>
                    <Upload size={20} /> Publish Lesson
                  </button>
                </form>
              </div>

              {/* Instructor directory */}
              <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", marginBottom: "1.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
                  <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Users size={20} color="var(--color-primary)" /> Instructors ({instructors.length})
                  </h3>
                  <button type="button" onClick={() => setShowTutorForm((v) => !v)} style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.4375rem 0.875rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-primary)", backgroundColor: "transparent", color: "var(--color-primary)", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700 }}>
                    <Plus size={14} /> Add Tutor
                  </button>
                </div>

                {showTutorForm && (
                  <form onSubmit={handleAddTutor} style={{ display: "flex", flexDirection: "column", gap: "0.75rem", padding: "1rem", borderRadius: "0.75rem", backgroundColor: "var(--color-surface-container-low)", marginBottom: "1rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <label><span style={labelStyle}>Name *</span><input value={tutorName} onChange={(e) => setTutorName(e.target.value)} style={inputStyle} placeholder="Full name" required /></label>
                      <label><span style={labelStyle}>Title / Specialty</span><input value={tutorTitle} onChange={(e) => setTutorTitle(e.target.value)} style={inputStyle} placeholder="e.g. Music coach" /></label>
                    </div>
                    <div>
                      <span style={labelStyle}>Categories</span>
                      <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
                        {CATEGORIES.map((c) => (
                          <button key={c.id} type="button" onClick={() => toggleTutorCategory(c.id)} style={{ padding: "0.3125rem 0.75rem", borderRadius: "9999px", border: `1.5px solid ${tutorCategories.includes(c.id) ? "var(--color-primary)" : "var(--color-outline-variant)"}`, backgroundColor: tutorCategories.includes(c.id) ? "rgba(16,185,129,0.16)" : "white", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600, color: tutorCategories.includes(c.id) ? "var(--color-primary)" : "var(--color-on-surface-variant)" }}>
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label><span style={labelStyle}>Campus Tag (beta, optional)</span>
                      <select value={tutorCampusTag} onChange={(e) => setTutorCampusTag(e.target.value)} style={inputStyle}>
                        <option value="">None</option>
                        {BETA_CAMPUS_TAGS.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                      </select>
                    </label>
                    <button type="submit" style={{ padding: "0.625rem", borderRadius: "0.5rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-secondary)", color: "var(--color-on-secondary)", fontFamily: "var(--font-label)", fontSize: "0.85rem", fontWeight: 700 }}>
                      Save Instructor
                    </button>
                  </form>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {instructors.map((i) => (
                    <div key={i.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.625rem 0.875rem", borderRadius: "0.625rem", border: "1px solid var(--color-outline-variant)" }}>
                      <div style={{ width: "32px", height: "32px", borderRadius: "50%", backgroundColor: i.isAdmin ? "var(--color-secondary)" : "var(--color-primary)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700 }}>
                        {i.name.split(/\s+/).map((w) => w[0]?.toUpperCase() ?? "").slice(0, 2).join("")}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontFamily: "var(--font-label)", fontSize: "0.85rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0 }}>{i.name}</p>
                        <p style={{ fontFamily: "var(--font-body)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{i.title}{i.campusTag ? ` · ${i.campusTag}` : ""}</p>
                      </div>
                      <span style={{ padding: "0.125rem 0.5rem", borderRadius: "9999px", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700 }}>
                        {i.isAdmin ? "Admin / Creator" : i.source === "supabase" ? "Registered" : "Manual"}
                      </span>
                      {i.source === "manual" && (
                        <button type="button" onClick={() => removeInstructor(i.id)} title="Remove tutor" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--color-error)", display: "flex", alignItems: "center" }}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Published lessons table */}
              {displayedLessons.length > 0 && (
                <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                  <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Library size={20} color="var(--color-secondary)" /> My Published Lessons ({displayedLessons.length})
                  </h3>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: "0.875rem" }}>
                      <thead>
                        <tr style={{ borderBottom: "2px solid var(--color-outline-variant)" }}>
                          {["Title", "Label", "Category", "Instructor", "Campus Tag", "Uploaded"].map((h) => (
                            <th key={h} style={{ padding: "0.5rem 0.75rem", textAlign: "left", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {displayedLessons.map((cl) => {
                          const isDb = "created_at" in cl;
                          const code = isDb ? cl.course_code : cl.courseCode;
                          const cat = isDb ? cl.category : cl.category;
                          const tag = isDb ? cl.campus_tag : cl.campusTag;
                          const instr = isDb ? cl.instructor_name : cl.instructorName;
                          const created = isDb ? cl.created_at : cl.uploadedAt;
                          return (
                            <tr key={cl.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                              <td style={tdStyle}><span className="line-clamp-1" style={{ display: "block", maxWidth: "14rem" }}>{cl.title}</span></td>
                              <td style={tdStyle}>{code ? <span style={{ padding: "0.125rem 0.5rem", borderRadius: "0.25rem", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700 }}>{code}</span> : "—"}</td>
                              <td style={tdStyle}>{cat}</td>
                              <td style={tdStyle}>{instr || "—"}</td>
                              <td style={tdStyle}>{tag || "—"}</td>
                              <td style={tdStyle}>{formatDate(created)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Wallet dashboard */}
            <div style={{ position: "sticky", top: "6rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", padding: "1rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                  <p style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 0.25rem" }}>Your Balance (80%)</p>
                  <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.375rem", fontWeight: 700, color: "var(--color-primary)", margin: "0 0 0.25rem" }}>{formatRwf(walletBalance)}</p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: "0.75rem", color: "var(--color-secondary)", margin: 0, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <Wallet size={14} /> MTN MoMo / Airtel
                  </p>
                </div>
                <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", padding: "1rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                  <p style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 0.25rem" }}>Platform Fee (20%)</p>
                  <p style={{ fontFamily: "var(--font-headline)", fontSize: "1.375rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.25rem" }}>{formatRwf(platformRevenue)}</p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)", margin: 0 }}>AMANOTA Commission</p>
                </div>
              </div>

              <div style={{ backgroundColor: "var(--color-primary-fixed)", borderRadius: "0.875rem", padding: "0.875rem 1rem", display: "flex", gap: "0.75rem" }}>
                <Info size={22} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "var(--color-on-surface-variant)", margin: 0, lineHeight: 1.6 }}>
                  <strong style={{ color: "var(--color-primary)" }}>80/20 Revenue Split:</strong> Every purchase credits 80% to the instructor wallet and retains 20% as a platform guarantee fee, released after session completion.
                </p>
              </div>

              <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--color-outline-variant)" }}>
                  <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "0.9375rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Receipt size={18} color="var(--color-secondary)" /> Transaction Ledger
                  </h3>
                </div>
                {myTransactions.length === 0 ? (
                  <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-on-surface-variant)", fontFamily: "var(--font-body)", fontSize: "0.875rem" }}>No transactions yet.</div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: "0.8rem" }}>
                      <thead>
                        <tr style={{ backgroundColor: "var(--color-surface-container-low)" }}>
                          {["Date", "Lesson", "Total", "You (80%)", "Platform (20%)"].map((h) => (
                            <th key={h} style={{ padding: "0.5rem 0.75rem", textAlign: "left", fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {myTransactions.map((t) => {
                          const isSb = "total_amount" in t;
                          const total = isSb ? t.total_amount : t.totalAmount;
                          const tutorShare = isSb ? t.tutor_cut : t.tutorCut;
                          const platShare = isSb ? t.platform_cut : t.platformCut;
                          const createdAt = isSb ? t.created_at : t.createdAt;
                          const lessonId = isSb ? (t.lesson_id ?? "") : t.lessonId;
                          return (
                            <tr key={t.id} style={{ borderBottom: "1px solid var(--color-outline-variant)" }}>
                              <td style={tdStyle}>{formatDate(createdAt)}</td>
                              <td style={tdStyle}><span className="line-clamp-1" style={{ display: "block", maxWidth: "8rem", fontSize: "0.775rem" }}>{getLessonTitle(lessonId)}</span></td>
                              <td style={tdStyle}>{total.toLocaleString()}</td>
                              <td style={{ ...tdStyle, color: "var(--color-secondary)", fontWeight: 700 }}>{tutorShare.toLocaleString()}</td>
                              <td style={tdStyle}>{platShare.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block", fontFamily: "var(--font-label)", fontSize: "0.75rem",
  fontWeight: 700, color: "var(--color-on-surface-variant)",
  textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.375rem",
};

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.625rem 0.875rem", borderRadius: "0.5rem",
  border: "1.5px solid var(--color-outline-variant)",
  backgroundColor: "var(--color-surface-container-lowest)",
  fontFamily: "var(--font-body)", fontSize: "0.9rem",
  color: "var(--color-on-surface)", outline: "none", boxSizing: "border-box",
};

const tdStyle: React.CSSProperties = {
  padding: "0.625rem 0.75rem", color: "var(--color-on-surface)", verticalAlign: "middle",
};
