"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { MotionDialog, EASE } from "@/components/ui/MotionPrimitives";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import OnboardingModal from "@/components/auth/OnboardingModal";
import LessonPlaceholder from "@/components/ui/LessonPlaceholder";
import { useApp } from "@/context/AppContext";
import { uiTierToDb } from "@/lib/db";
import {
  LEARNING_MODES, TIME_SLOTS, categoryLabel, formatRwf,
  getLearningMode, type TierId,
} from "@/lib/platform";
import {
  ChevronRight, PlayCircle, Building2, Monitor, Video, MapPin,
  Shield, X, Lock, ArrowRight, CheckCircle2, SearchX, Banknote,
  Phone, AlertCircle, MapPinned,
} from "lucide-react";

const MODE_ICONS: Record<TierId, React.ReactNode> = {
  recorded: <Monitor size={22} />,
  online: <Video size={22} />,
  campus: <Building2 size={22} />,
  custom_location: <MapPin size={22} />,
};

function buildSyllabus(title: string): string[] {
  return [
    `Introduction & overview of ${title}`,
    "Core concepts and foundations",
    "Practical walkthroughs with worked examples",
    "Common questions, mistakes, and how to avoid them",
    "Review, exercises, and Q&A",
  ];
}

function toEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith("/embed/")) return url;
    }
    if (host === "youtu.be") return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    if (host === "vimeo.com" && /^\/\d+/.test(parsed.pathname)) {
      return `https://player.vimeo.com/video${parsed.pathname}`;
    }
  } catch { /* not a URL */ }
  return null;
}

function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|ogg|m3u8)(\?|$)/i.test(url);
}

// ─── Payment modal ─────────────────────────────────────────────────────────────

interface PaymentModalProps {
  lessonTitle: string;
  modeLabel: string;
  price: number;
  onConfirm: (phone: string, method: string) => Promise<string | null>;
  onClose: () => void;
}

function PaymentModal({ lessonTitle, modeLabel, price, onConfirm, onClose }: PaymentModalProps) {
  const [method, setMethod] = useState<"mtn" | "airtel">("mtn");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    const err = await onConfirm(phone.trim(), method);
    setSubmitting(false);
    if (err) { setError(err); return; }
    setSuccess(true);
  };

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [success, onClose]);

  return (
    <MotionDialog open onClose={onClose} maxWidth="26rem">
      <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1.5rem", padding: "2rem", width: "100%", boxShadow: "0 25px 50px -12px rgba(15,17,21,0.3)" }}>
        {success ? (
          <div style={{ textAlign: "center", padding: "1rem 0" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "9999px", backgroundColor: "var(--color-secondary-container)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
              <CheckCircle2 size={36} color="var(--color-secondary)" />
            </div>
            <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1.375rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.5rem" }}>Booking confirmed</h3>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface-variant)", margin: "0 0 1.5rem" }}>
              Your payment is secured in the AMANOTA escrow vault and released to the instructor after completion.
            </p>
            <Link href="/my-learning" style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.625rem 1.5rem", borderRadius: "0.75rem", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontWeight: 600, fontSize: "0.9rem", textDecoration: "none" }}>
              Go to My Learning <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1.25rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.25rem" }}>Complete Payment</h3>
                <p style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", color: "var(--color-on-surface-variant)", margin: 0, display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <Shield size={14} color="var(--color-secondary)" /> Escrow Protected
                </p>
              </div>
              <button onClick={onClose} aria-label="Close payment dialog" style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--color-on-surface-variant)" }}>
                <X size={24} />
              </button>
            </div>

            <div style={{ backgroundColor: "var(--color-surface-container-low)", borderRadius: "0.75rem", padding: "0.875rem 1rem", marginBottom: "1.25rem" }}>
              <p className="line-clamp-1" style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 600, color: "var(--color-on-surface)", margin: "0 0 0.25rem" }}>{lessonTitle}</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "var(--color-on-surface-variant)" }}>{modeLabel}</span>
                <span style={{ fontFamily: "var(--font-headline)", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-primary)" }}>{formatRwf(price)}</span>
              </div>
            </div>

            <p style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 0.625rem" }}>Payment Method</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem", marginBottom: "1.25rem" }}>
              <button type="button" onClick={() => setMethod("mtn")}
                style={{ padding: "0.75rem", borderRadius: "0.75rem", border: `2px solid ${method === "mtn" ? "#FFCC00" : "var(--color-outline-variant)"}`, backgroundColor: method === "mtn" ? "#FFFDE7" : "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.375rem" }}>
                <span style={{ fontSize: "1.5rem" }}>📱</span>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: "#B8860B" }}>MTN MoMo</span>
              </button>
              <button type="button" onClick={() => setMethod("airtel")}
                style={{ padding: "0.75rem", borderRadius: "0.75rem", border: `2px solid ${method === "airtel" ? "#E53935" : "var(--color-outline-variant)"}`, backgroundColor: method === "airtel" ? "#FFF3F3" : "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.375rem" }}>
                <span style={{ fontSize: "1.5rem" }}>💳</span>
                <span style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: "#E53935" }}>Airtel Money</span>
              </button>
            </div>

            <label style={{ display: "block", marginBottom: "1rem" }}>
              <p style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 0.375rem" }}>Mobile Number</p>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.625rem 0.875rem", borderRadius: "0.625rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "var(--color-surface-container-lowest)" }}>
                <Phone size={18} color="var(--color-outline)" />
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0788 000 000"
                  style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--color-on-surface)" }} />
              </div>
            </label>

            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "var(--color-on-surface-variant)", backgroundColor: "rgba(16,185,129,0.12)", borderRadius: "0.5rem", padding: "0.625rem 0.75rem", marginBottom: "1.25rem", display: "flex", alignItems: "flex-start", gap: "0.375rem" }}>
              <Lock size={16} color="var(--color-secondary)" />
              Your funds are held in the <strong style={{ color: "var(--color-on-surface)" }}>AMANOTA Escrow Vault</strong> and released to the instructor only after session completion.
            </p>

            {error && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.375rem", padding: "0.625rem 0.75rem", borderRadius: "0.5rem", backgroundColor: "var(--color-error-container)", color: "var(--color-on-error-container)", marginBottom: "1rem", fontFamily: "var(--font-body)", fontSize: "0.825rem" }}>
                <AlertCircle size={15} style={{ flexShrink: 0, marginTop: "1px" }} /> {error}
              </div>
            )}

            <button onClick={handleConfirm} disabled={submitting}
              style={{ width: "100%", padding: "0.875rem", borderRadius: "0.75rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "1rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", opacity: submitting ? 0.75 : 1 }}>
              <Lock size={18} /> {submitting ? "Processing…" : `Confirm & Pay ${formatRwf(price)}`}
            </button>
          </>
        )}
      </div>
    </MotionDialog>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function LessonPage() {
  const params = useParams();
  const { lessons, purchases, purchaseLesson, currentUser, supabaseUserId } = useApp();

  const lessonId = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";
  const lesson = lessons.find((l) => l.id === lessonId);

  const [activeTab, setActiveTab] = useState<"about" | "syllabus">("about");
  const [selectedTier, setSelectedTier] = useState<TierId>("recorded");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [location, setLocation] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const alreadyPurchased = purchases.some(
    (p) => p.lessonId === lessonId && p.tier === selectedTier
  );
  const mode = getLearningMode(selectedTier);
  const hasRecordedAccess = purchases.some((p) => p.lessonId === lessonId && p.tier === "recorded");
  const canPlayVideo = hasRecordedAccess || currentUser.isAdmin;

  const handleBookClick = () => {
    if (!currentUser.isOnboarded) { setShowOnboarding(true); return; }
    setShowModal(true);
  };

  const handleConfirmPayment = async (phone: string, paymentMethod: string): Promise<string | null> => {
    const bookingDetails = mode.requiresSchedule
      ? {
          scheduledDate: date || "TBD",
          scheduledTime: timeSlot,
          location:
            selectedTier === "online"
              ? location || "Online video call"
              : location || (selectedTier === "campus" ? "Campus meeting spot" : "Custom meeting location"),
        }
      : undefined;

    if (supabaseUserId && lesson) {
      try {
        const res = await fetch("/api/purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lesson_id: lesson.id,
            tier_type: uiTierToDb(selectedTier),
            price_rwf: mode.priceRwf,
            scheduled_at: date ? new Date(date).toISOString() : null,
            scheduled_time: bookingDetails?.scheduledTime ?? null,
            location: bookingDetails?.location ?? null,
            payment_method: paymentMethod,
            phone_number: phone || null,
          }),
        });
        const json = await res.json() as { error?: string; booking_id?: string };
        if (!res.ok) return json.error ?? "Payment could not be completed. Please try again.";
      } catch {
        return "Network error while processing payment. Please try again.";
      }
    }

    // Update local context state for offline / unauthenticated fallback.
    purchaseLesson(lessonId, selectedTier, mode.priceRwf, bookingDetails);
    return null;
  };

  if (!lesson) {
    return (
      <>
        <Header />
        <main style={{ paddingTop: "5rem", minHeight: "100vh", backgroundColor: "var(--color-surface)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ textAlign: "center" }}>
            <SearchX size={48} color="var(--color-outline)" />
            <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.5rem", color: "var(--color-on-surface)", marginBottom: "0.75rem" }}>Lesson not found</h2>
            <Link href="/" style={{ color: "var(--color-primary)", fontFamily: "var(--font-label)", fontWeight: 600 }}>Back to Explore</Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const syllabus = buildSyllabus(lesson.title);
  const stars = "★".repeat(Math.min(5, Math.floor(lesson.rating)));
  const embedUrl = lesson.videoUrl ? toEmbedUrl(lesson.videoUrl) : null;
  const directVideo = lesson.videoUrl ? isDirectVideo(lesson.videoUrl) : false;

  return (
    <>
      <Header />
      <main style={{ width: "100%", paddingTop: "5rem", minHeight: "100vh", backgroundColor: "var(--color-surface)" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2rem" }}>
          {/* Breadcrumb */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem", fontFamily: "var(--font-label)", fontSize: "0.8rem", color: "var(--color-on-surface-variant)" }}>
            <Link href="/" style={{ color: "var(--color-primary)", textDecoration: "none", fontWeight: 600 }}>Explore</Link>
            <ChevronRight size={16} />
            <Link href={`/?category=${lesson.category}`} style={{ color: "var(--color-primary)", textDecoration: "none", fontWeight: 600 }}>{categoryLabel(lesson.category)}</Link>
            <ChevronRight size={16} />
            <span style={{ color: "var(--color-on-surface)", fontWeight: 600 }} className="line-clamp-1">{lesson.title}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: "2rem", alignItems: "start" }}>
            {/* ── LEFT: Video + details ───────────────────────────────────── */}
            <div>
              {/* Video player / preview */}
              <div style={{ width: "100%", aspectRatio: "16/9", borderRadius: "1rem", backgroundColor: "var(--color-obsidian)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", marginBottom: "1.5rem", border: "1px solid var(--color-obsidian-border)", boxShadow: "0 18px 40px -16px rgba(15,17,21,0.45)" }}>
                <div aria-hidden="true" className="ambient-glow" style={{ position: "absolute", top: "-30%", right: "-10%", width: "55%", height: "90%", borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.18), transparent 70%)" }} />
                {canPlayVideo && embedUrl ? (
                  <iframe src={embedUrl} title={lesson.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }} />
                ) : canPlayVideo && directVideo ? (
                  <video src={lesson.videoUrl} controls poster={lesson.thumbnail || undefined} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", backgroundColor: "#000" }} />
                ) : (
                  <>
                    {lesson.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={lesson.thumbnail} alt={lesson.title} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.35 }} />
                    ) : (
                      <div style={{ position: "absolute", inset: 0 }}>
                        <LessonPlaceholder courseCode={lesson.courseCode} categoryKey={lesson.category} title={lesson.title} style={{ opacity: 0.6 }} />
                      </div>
                    )}
                    <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
                      <button onClick={handleBookClick} aria-label="Unlock and play video"
                        style={{ width: "5rem", height: "5rem", borderRadius: "9999px", backgroundColor: "var(--color-primary)", border: "3px solid rgba(255,255,255,0.28)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem", boxShadow: "0 8px 28px rgba(15,118,110,0.45)" }}>
                        <PlayCircle size={40} color="white" />
                      </button>
                      <span style={{ fontFamily: "var(--font-label)", fontSize: "0.8rem", color: "rgba(255,255,255,0.8)", backgroundColor: "rgba(0,0,0,0.45)", padding: "0.375rem 0.875rem", borderRadius: "9999px" }}>
                        {canPlayVideo ? "Open video" : "Unlock from 1,000 RWF"}
                        {lesson.duration ? ` · ${lesson.duration}` : ""}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Title + badges */}
              <div style={{ marginBottom: "1.25rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  {lesson.courseCode && (
                    <span style={{ padding: "0.25rem 0.75rem", borderRadius: "9999px", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>{lesson.courseCode}</span>
                  )}
                  <span style={{ padding: "0.25rem 0.75rem", borderRadius: "9999px", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700 }}>{categoryLabel(lesson.category)}</span>
                  {lesson.campusTag && (
                    <span style={{ padding: "0.25rem 0.75rem", borderRadius: "9999px", backgroundColor: "var(--color-surface-container)", color: "var(--color-on-surface-variant)", fontFamily: "var(--font-label)", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <MapPinned size={14} /> {lesson.campusTag}
                    </span>
                  )}
                </div>
                <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "clamp(1.25rem, 2.5vw, 1.75rem)", fontWeight: 700, color: "var(--color-on-surface)", lineHeight: 1.25, margin: "0 0 0.75rem" }}>{lesson.title}</h1>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.25rem", fontFamily: "var(--font-label)", fontSize: "0.8rem" }}>
                    <span style={{ color: "#B8860B", letterSpacing: "-0.05em" }}>{stars}</span>
                    <strong style={{ color: "var(--color-on-surface)" }}>{lesson.rating.toFixed(1)}</strong>
                    <span style={{ color: "var(--color-on-surface-variant)" }}>({lesson.reviewCount} reviews)</span>
                  </span>
                </div>
              </div>

              {/* Instructor card */}
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", backgroundColor: "var(--color-surface-container-lowest)", padding: "1rem", borderRadius: "1rem", marginBottom: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "9999px", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, flexShrink: 0 }}>
                  {lesson.instructor.initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: "var(--font-label)", fontSize: "1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.125rem" }}>{lesson.instructor.name}</p>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", margin: 0 }}>{lesson.instructor.title}</p>
                </div>
                <span style={{ padding: "0.25rem 0.75rem", borderRadius: "9999px", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700 }}>
                  {currentUser.name === lesson.instructor.name && currentUser.isAdmin ? "Admin / Creator" : "Instructor"}
                </span>
              </div>

              {/* Tabs */}
              <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                <div style={{ display: "flex", borderBottom: "1px solid var(--color-outline-variant)" }}>
                  {(["about", "syllabus"] as const).map((tab) => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                      style={{ flex: 1, padding: "0.875rem", border: "none", cursor: "pointer", backgroundColor: "transparent", fontFamily: "var(--font-label)", fontSize: "0.9rem", fontWeight: 600, color: activeTab === tab ? "var(--color-primary)" : "var(--color-on-surface-variant)", borderBottom: activeTab === tab ? "2px solid var(--color-primary)" : "2px solid transparent" }}>
                      {tab === "about" ? "About" : "What you'll learn"}
                    </button>
                  ))}
                </div>
                <div style={{ padding: "1.25rem" }}>
                  <AnimatePresence mode="wait">
                    <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: EASE }}>
                      {activeTab === "about" ? (
                        <>
                          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9375rem", color: "var(--color-on-surface-variant)", lineHeight: 1.7, margin: "0 0 1rem" }}>
                            {lesson.description || "No description provided yet."}
                          </p>
                          {lesson.tags.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                              {lesson.tags.map((tag) => (
                                <span key={tag} style={{ padding: "0.25rem 0.625rem", borderRadius: "9999px", backgroundColor: "var(--color-surface-container)", color: "var(--color-on-surface-variant)", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 600 }}>{tag}</span>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <ol style={{ padding: "0 0 0 1.25rem", margin: 0 }}>
                          {syllabus.map((item, i) => (
                            <li key={i} style={{ fontFamily: "var(--font-body)", fontSize: "0.9375rem", color: "var(--color-on-surface-variant)", lineHeight: 1.7, marginBottom: "0.5rem" }}>
                              <span style={{ color: "var(--color-on-surface)", fontWeight: 500 }}>{item}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* ── RIGHT: Watch / booking panel ───────────────────────────── */}
            <div style={{ position: "sticky", top: "6rem" }}>
              <div style={{ backgroundColor: "var(--color-surface-container-lowest)", borderRadius: "1rem", overflow: "hidden", border: "1px solid var(--color-outline-variant)", boxShadow: "0 12px 32px -12px rgba(15,17,21,0.14)" }}>
                <div style={{ padding: "1.25rem 1.25rem 0" }}>
                  <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.1rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 1rem" }}>Choose Your Learning Mode</h2>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                    {LEARNING_MODES.map((m) => {
                      const active = selectedTier === m.id;
                      return (
                        <motion.button key={m.id} onClick={() => setSelectedTier(m.id)} whileHover={{ y: -2 }} transition={{ duration: 0.18, ease: EASE }}
                          style={{ display: "flex", alignItems: "flex-start", gap: "0.875rem", padding: "0.875rem", borderRadius: "0.75rem", border: `2px solid ${active ? "var(--color-primary)" : "var(--color-outline-variant)"}`, backgroundColor: active ? "rgba(16,185,129,0.10)" : "transparent", cursor: "pointer", textAlign: "left" }}>
                          <div style={{ width: "2.5rem", height: "2.5rem", borderRadius: "0.625rem", backgroundColor: active ? "var(--color-primary)" : "var(--color-surface-container)", color: active ? "white" : "var(--color-on-surface-variant)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            {MODE_ICONS[m.id]}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                              <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: active ? "var(--color-primary)" : "var(--color-on-surface)", margin: 0, lineHeight: 1.3 }}>{m.label}</p>
                              <span style={{ fontFamily: "var(--font-headline)", fontSize: "0.9rem", fontWeight: 700, color: active ? "var(--color-primary)" : "var(--color-on-surface)", flexShrink: 0 }}>{formatRwf(m.priceRwf)}</span>
                            </div>
                            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)", margin: "0.25rem 0 0" }}>{m.tagline}</p>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>

                  {mode.requiresSchedule && (
                    <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                      <label style={{ display: "block" }}>
                        <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 0.375rem" }}>Preferred Date</p>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                          style={{ width: "100%", padding: "0.5rem 0.75rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "var(--color-surface-container-lowest)", fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface)", boxSizing: "border-box" }} />
                      </label>

                      <label style={{ display: "block" }}>
                        <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 0.375rem" }}>Time Slot</p>
                        <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}
                          style={{ width: "100%", padding: "0.5rem 0.75rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "var(--color-surface-container-lowest)", fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface)" }}>
                          {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </label>

                      {mode.locationPrompt && (
                        <label style={{ display: "block" }}>
                          <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 0.375rem" }}>{mode.locationPrompt}</p>
                          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)}
                            placeholder={selectedTier === "online" ? "e.g. Google Meet / Zoom" : "e.g. Main Library, Room 2"}
                            style={{ width: "100%", padding: "0.5rem 0.75rem", borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "var(--color-surface-container-lowest)", fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface)", boxSizing: "border-box" }} />
                        </label>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ padding: "1rem 1.25rem 1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.625rem 0.75rem", borderRadius: "0.625rem", backgroundColor: "rgba(16,185,129,0.10)", marginBottom: "0.875rem" }}>
                    <Shield size={16} color="var(--color-secondary)" />
                    <span style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)" }}>
                      Payment held in <strong style={{ color: "var(--color-on-surface)" }}>AMANOTA Escrow</strong> — released after session completion.
                    </span>
                  </div>

                  {alreadyPurchased ? (
                    <div style={{ textAlign: "center", padding: "0.75rem", borderRadius: "0.75rem", backgroundColor: "var(--color-secondary-container)", color: "var(--color-on-secondary-container)", fontFamily: "var(--font-label)", fontSize: "0.9rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                      <CheckCircle2 size={20} />
                      Already purchased — <Link href="/my-learning" style={{ color: "var(--color-secondary)", textDecoration: "underline" }}>Go to My Learning</Link>
                    </div>
                  ) : (
                    <button onClick={handleBookClick}
                      style={{ width: "100%", padding: "0.875rem", borderRadius: "0.75rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)", fontFamily: "var(--font-label)", fontSize: "1rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", boxShadow: "0 4px 16px rgba(15,118,110,0.3)" }}>
                      <Lock size={20} /> {selectedTier === "recorded" ? "Watch & Pay" : "Book & Pay"} — {formatRwf(mode.priceRwf)}
                    </button>
                  )}

                  <p style={{ fontFamily: "var(--font-label)", fontSize: "0.7rem", color: "var(--color-on-surface-variant)", textAlign: "center", margin: "0.625rem 0 0", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.25rem" }}>
                    <Banknote size={14} /> MTN MoMo &amp; Airtel Money accepted
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showOnboarding && (
        <OnboardingModal reason="Sign in to watch or book this lesson" onClose={() => setShowOnboarding(false)} />
      )}

      {showModal && (
        <PaymentModal
          lessonTitle={lesson.title}
          modeLabel={mode.label}
          price={mode.priceRwf}
          onConfirm={handleConfirmPayment}
          onClose={() => setShowModal(false)}
        />
      )}

      <Footer />
    </>
  );
}
