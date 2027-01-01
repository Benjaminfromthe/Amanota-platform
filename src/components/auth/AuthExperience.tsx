"use client";

/**
 * AuthExperience
 * Unified split-screen Sign In / Create Account workspace shared by /login and /signup.
 * Keeps AMANOTA's brand identity and existing Supabase email/password + optional OAuth logic.
 */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutPill, EASE } from "@/components/ui/MotionPrimitives";
import Link from "next/link";
import {
  PlayCircle, ArrowLeft, ArrowRight, LogIn, Mail, Lock, User, Eye, EyeOff,
  AlertCircle, Loader2, CheckCircle2, ShieldCheck, Scale, Banknote,
  Monitor, Video, Building2, MapPin, BookOpen, Users, X, ChevronRight,
} from "lucide-react";
import {
  useAuth,
  validateEmail,
  validatePassword,
  type UserRole,
} from "@/context/AuthContext";
import {
  CATEGORIES,
  LEARNING_MODES,
  BETA_CAMPUS_TAGS,
  PLATFORM_NAME,
  PLATFORM_TAGLINE,
  formatRwf,
  type CategoryId,
  type TierId,
} from "@/lib/platform";

type AuthMode = "signin" | "signup";
type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

interface Props {
  initialMode: AuthMode;
  returnUrl: string;
  oauthError?: boolean;
}

const MODE_ICONS: Record<TierId, React.ReactNode> = {
  recorded: <Monitor size={18} color="white" />,
  online: <Video size={18} color="white" />,
  campus: <Building2 size={18} color="white" />,
  custom_location: <MapPin size={18} color="white" />,
};

const INPUT_BASE: React.CSSProperties = {
  width: "100%",
  height: "40px",
  padding: "0 0.75rem 0 2.25rem",
  borderRadius: "0.5rem",
  border: "1.5px solid var(--color-outline-variant)",
  backgroundColor: "white",
  fontFamily: "var(--font-body)",
  fontSize: "0.875rem",
  color: "var(--color-on-surface)",
  boxSizing: "border-box",
  transition: "border-color 0.15s, box-shadow 0.15s",
};

const INPUT_ERROR: React.CSSProperties = {
  ...INPUT_BASE,
  borderColor: "var(--color-error)",
  boxShadow: "0 0 0 3px rgba(186,26,26,0.1)",
};

const SELECT_BASE: React.CSSProperties = {
  width: "100%",
  height: "40px",
  padding: "0 0.625rem",
  borderRadius: "0.5rem",
  border: "1.5px solid var(--color-outline-variant)",
  backgroundColor: "white",
  fontFamily: "var(--font-body)",
  fontSize: "0.8125rem",
  color: "var(--color-on-surface)",
  boxSizing: "border-box",
};

function Label({ htmlFor, text }: { htmlFor?: string; text: string }) {
  return (
    <label
      htmlFor={htmlFor}
      style={{
        display: "block",
        fontFamily: "var(--font-label)",
        fontSize: "0.65rem",
        fontWeight: 700,
        color: "var(--color-on-surface-variant)",
        textTransform: "uppercase",
        letterSpacing: "0.06em",
        marginBottom: "0.25rem",
      }}
    >
      {text}
    </label>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p
      role="alert"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.25rem",
        fontFamily: "var(--font-body)",
        fontSize: "0.725rem",
        color: "var(--color-error)",
        margin: "0.1875rem 0 0",
      }}
    >
      <AlertCircle size={12} style={{ flexShrink: 0 }} /> {msg}
    </p>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.36a4.58 4.58 0 0 1-1.99 3.01v2.5h3.22c1.88-1.73 3.01-4.28 3.01-7.34Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.43l-3.22-2.5c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.08v2.58A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.4 13.91a6 6 0 0 1 0-3.82V7.51H3.08a10 10 0 0 0 0 8.98l3.32-2.58Z" />
      <path fill="#EA4335" d="M12 5.97c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.92 5.51l3.32 2.58c.79-2.36 3-4.12 5.6-4.12Z" />
    </svg>
  );
}

function ShowcasePanel({ mode }: { mode: AuthMode }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setActiveSlide((current) => (current + 1) % LEARNING_MODES.length);
    }, 4500);
    return () => clearInterval(id);
  }, [paused]);

  const slide = LEARNING_MODES[activeSlide];
  const goTo = (index: number) => setActiveSlide((index + LEARNING_MODES.length) % LEARNING_MODES.length);

  return (
    <section
      aria-label="AMANOTA learning modes"
      className={`relative flex min-h-0 min-w-0 flex-col justify-between overflow-hidden p-5 ${
        mode === "signin" ? "gap-3 lg:gap-4 lg:p-6" : "gap-2.5 pb-4 lg:gap-3 lg:pb-4"
      }`}
      style={{
        background: "linear-gradient(155deg, #0f1115 0%, #162b27 50%, #0f766e 100%)",
        color: "white",
      }}
    >
      {/* Ambient decorative glows */}
      <div aria-hidden="true" className="ambient-glow" style={{ position: "absolute", top: "-7rem", right: "-6rem", width: "18rem", height: "18rem", borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.26), transparent 70%)", pointerEvents: "none" }} />
      <div aria-hidden="true" className="ambient-glow-alt" style={{ position: "absolute", bottom: "-9rem", left: "-5rem", width: "20rem", height: "20rem", borderRadius: "50%", background: "radial-gradient(circle, rgba(245,158,11,0.16), transparent 70%)", pointerEvents: "none" }} />

      {/* Headline block */}
      <motion.div key={`headline-${mode}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: EASE }} style={{ position: "relative", zIndex: 1 }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "0.25rem 0.6875rem",
            borderRadius: "9999px",
            backgroundColor: "rgba(255,255,255,0.14)",
            border: "1px solid rgba(255,255,255,0.2)",
            fontFamily: "var(--font-label)",
            fontSize: "0.625rem",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {mode === "signin" ? "Your learning workspace" : "Join the workspace"}
        </span>

        <h2
          className="text-2xl font-bold leading-tight tracking-tight lg:text-3xl"
          style={{
            fontFamily: "var(--font-headline)",
            margin: "0.625rem 0 0.5rem",
            maxWidth: "22rem",
          }}
        >
          {mode === "signin"
            ? "Welcome back to your learning flow."
            : "Start learning or teaching any skill."}
        </h2>
        <p
          style={{
            fontFamily: "var(--font-body)",
            fontSize: "0.8125rem",
            lineHeight: 1.5,
            color: "rgba(255,255,255,0.76)",
            margin: 0,
            maxWidth: "24rem",
          }}
        >
          {mode === "signin"
            ? "Pick up your lessons, manage upcoming sessions, or publish something new."
            : "Browse recorded lessons, book live sessions, and share what you know across any category."}
        </p>
      </motion.div>

      {/* Interactive rotating preview card */}
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label="AMANOTA learning modes and categories"
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); goTo(activeSlide + 1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); goTo(activeSlide - 1); }
        }}
        style={{ position: "relative", zIndex: 1, borderRadius: "0.875rem" }}
      >
        <AnimatePresence mode="wait">
        <motion.div
          key={activeSlide}
          aria-live="polite"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: EASE }}
          style={{
            padding: mode === "signin" ? "0.875rem 1rem" : "0.75rem 0.9375rem",
            borderRadius: "0.875rem",
            backgroundColor: "rgba(255,255,255,0.11)",
            border: "1px solid rgba(255,255,255,0.2)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            boxShadow: "0 12px 28px -12px rgba(15,23,42,0.35)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.625rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", minWidth: 0 }}>
              <div style={{ width: "2.125rem", height: "2.125rem", borderRadius: "0.5rem", backgroundColor: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {MODE_ICONS[slide.id]}
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontFamily: "var(--font-label)", fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "rgba(255,255,255,0.68)", margin: "0 0 0.0625rem" }}>
                  Learning mode {activeSlide + 1} of {LEARNING_MODES.length}
                </p>
                <p style={{ fontFamily: "var(--font-headline)", fontSize: "0.875rem", fontWeight: 700, color: "white", margin: 0 }}>
                  {slide.label}
                </p>
              </div>
            </div>
            <span style={{ padding: "0.25rem 0.625rem", borderRadius: "9999px", backgroundColor: "rgba(255,255,255,0.18)", fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, whiteSpace: "nowrap" }}>
              {formatRwf(slide.priceRwf)}
            </span>
          </div>

          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "rgba(255,255,255,0.76)", margin: mode === "signin" ? "0.625rem 0 0.75rem" : "0.5rem 0 0.625rem", lineHeight: 1.45 }}>
            {slide.tagline}
          </p>

          <div style={{ display: "flex", gap: "0.3125rem", flexWrap: "wrap", paddingTop: mode === "signin" ? "0.625rem" : "0.5rem", borderTop: "1px solid rgba(255,255,255,0.16)" }}>
            {CATEGORIES.map((category, idx) => {
              const highlighted = idx === activeSlide;
              return (
                <span
                  key={category.id}
                  style={{
                    padding: "0.1875rem 0.5625rem",
                    borderRadius: "9999px",
                    backgroundColor: highlighted ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.1)",
                    color: highlighted ? "#0f1115" : "rgba(255,255,255,0.8)",
                    fontFamily: "var(--font-label)",
                    fontSize: "0.65rem",
                    fontWeight: 700,
                  }}
                >
                  {category.label}
                </span>
              );
            })}
          </div>
        </motion.div>
        </AnimatePresence>

        {/* Dot indicators */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginTop: mode === "signin" ? "0.625rem" : "0.5rem" }}>
          {LEARNING_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => goTo(idx)}
              aria-label={`Show ${m.shortLabel} — ${formatRwf(m.priceRwf)}`}
              aria-current={idx === activeSlide ? "true" : undefined}
              style={{
                width: idx === activeSlide ? "1.375rem" : "0.4375rem",
                height: "0.4375rem",
                borderRadius: "9999px",
                border: "none",
                padding: 0,
                cursor: "pointer",
                backgroundColor: idx === activeSlide ? "white" : "rgba(255,255,255,0.38)",
                transition: "width 0.25s ease, background-color 0.25s ease",
              }}
            />
          ))}
          <span style={{ marginLeft: "auto", fontFamily: "var(--font-label)", fontSize: "0.625rem", color: "rgba(255,255,255,0.6)" }}>
            {paused ? "Paused" : "Hover to pause"}
          </span>
        </div>
      </div>

      {/* Compact trust strip */}
      <div
        className="shrink-0"
        style={{ position: "relative", zIndex: 1, display: "flex", gap: "0.375rem", flexWrap: "wrap", paddingTop: mode === "signin" ? "0.75rem" : "0.5rem", borderTop: "1px solid rgba(255,255,255,0.16)" }}
      >
        {[
          { icon: <Scale size={12} />, label: "80/20 fair split" },
          { icon: <ShieldCheck size={12} />, label: "Escrow protected" },
          { icon: <Banknote size={12} />, label: "MTN MoMo & Airtel" },
        ].map((item) => (
          <span
            key={item.label}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.3125rem",
              padding: "0.25rem 0.5625rem",
              borderRadius: "9999px",
              backgroundColor: "rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.88)",
              fontFamily: "var(--font-label)",
              fontSize: "0.65rem",
              fontWeight: 600,
            }}
          >
            {item.icon} {item.label}
          </span>
        ))}
      </div>
    </section>
  );
}

export default function AuthExperience({ initialMode, returnUrl, oauthError = false }: Props) {
  const router = useRouter();
  const { user, profile, signIn, signUp, signInWithGoogle, signOut, suspendedNotice, clearSuspendedNotice } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [role, setRole] = useState<UserRole>("student");
  const [category, setCategory] = useState<CategoryId | "">("");
  const [campusTag, setCampusTag] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState("");
  const [googleNotice, setGoogleNotice] = useState(
    oauthError ? "Google sign-in could not be completed. Please try again or use email and password." : ""
  );
  const [forbiddenError, setForbiddenError] = useState(oauthError);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      await Promise.resolve();
      if (!active) return;
      const err = new URLSearchParams(window.location.search).get("error");
      if (err === "forbidden") {
        setForbiddenError(true);
        setGoogleNotice("");
      } else if (err === "suspended") {
        setGoogleNotice(
          sessionStorage.getItem("amanota-suspended-reason") ||
          suspendedNotice ||
          "This account has been suspended by an administrator."
        );
      }
    })();
    return () => { active = false; };
  }, [suspendedNotice]);

  const clearFieldError = (field: keyof FieldErrors) =>
    setFieldErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });

  const switchMode = useCallback((next: AuthMode) => {
    if (next === mode) return;
    setMode(next);
    setGlobalError("");
    setGoogleNotice("");
    setForbiddenError(false);
    setFieldErrors({});
    setSuccess(false);
    setShowPw(false);
    if (typeof window !== "undefined") {
      const target = next === "signin" ? "/login" : "/signup";
      const params = new URLSearchParams(window.location.search);
      params.delete("error");
      if (returnUrl !== "/") params.set("return", returnUrl);
      else params.delete("return");
      const qs = params.toString();
      window.history.replaceState(null, "", `${target}${qs ? `?${qs}` : ""}`);
    }
  }, [mode, returnUrl]);

  const handleSignOutAndSwitch = async () => {
    setSwitchingAccount(true);
    try {
      await signOut();
      setForbiddenError(false);
      setGoogleNotice("");
      setGlobalError("");
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        params.delete("error");
        const qs = params.toString();
        window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
      }
      router.refresh();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Could not sign out. Please try again.");
    } finally {
      setSwitchingAccount(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleNotice("");
    setGlobalError("");
    setGoogleLoading(true);
    const { error } = await signInWithGoogle(returnUrl);
    setGoogleLoading(false);
    if (error) setGoogleNotice(error);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError("");
    setGoogleNotice("");

    const errs: FieldErrors = {};
    if (mode === "signup" && !name.trim()) errs.name = "Full name is required.";
    const emailErr = validateEmail(email);
    if (emailErr) errs.email = emailErr;
    if (mode === "signup") {
      const pwErr = validatePassword(password);
      if (pwErr) errs.password = pwErr;
    } else if (!password) {
      errs.password = "Password is required.";
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    if (mode === "signin") {
      const { error: signInError } = await signIn({ email: email.trim().toLowerCase(), password });
      setLoading(false);
      if (signInError) {
        if (signInError.includes("Invalid login credentials")) {
          setGlobalError("Incorrect email or password. Try again, or create an account.");
        } else if (signInError.includes("Email not confirmed")) {
          setGlobalError("Please confirm your email first — check your inbox for the confirmation link.");
        } else {
          setGlobalError(signInError);
        }
        return;
      }
      router.replace(returnUrl);
      router.refresh();
      return;
    }

    const { error: signUpError } = await signUp({
      email: email.trim().toLowerCase(),
      password,
      full_name: name.trim(),
      role,
      category: category || undefined,
      campus_tag: campusTag || null,
    });
    setLoading(false);
    if (signUpError) { setGlobalError(signUpError); return; }
    setSuccess(true);
  };

  return (
    <div
      className="auth-page flex min-h-[100dvh] w-full flex-col overflow-x-hidden lg:h-[100dvh] lg:overflow-hidden"
      style={{
        marginTop: "-64px",
        backgroundColor: "var(--color-surface-container-low)",
      }}
    >
      {/* 1. Top slim bar */}
      <div className="shrink-0 border-b" style={{ borderColor: "var(--color-outline-variant)", backgroundColor: "white" }}>
        <div className="mx-auto flex h-12 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", minWidth: 0 }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "0.4375rem", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <PlayCircle size={17} color="white" />
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", flexWrap: "wrap", minWidth: 0 }}>
              <span style={{ fontFamily: "var(--font-headline)", fontWeight: 700, fontSize: "0.875rem", color: "var(--color-primary)", letterSpacing: "-0.02em" }}>
                {PLATFORM_NAME}
              </span>
              <span style={{ fontFamily: "var(--font-label)", fontSize: "0.6875rem", fontWeight: 600, color: "var(--color-on-surface-variant)", letterSpacing: "0.02em" }}>
                {PLATFORM_TAGLINE}
              </span>
            </div>
          </Link>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.3125rem",
              padding: "0.3125rem 0.625rem",
              borderRadius: "0.5rem",
              color: "var(--color-on-surface-variant)",
              fontFamily: "var(--font-label)",
              fontSize: "0.75rem",
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <ArrowLeft size={14} /> Back to Explore
          </Link>
        </div>
      </div>

      {/* 2. Split-screen card */}
      <main className="mx-auto flex w-full min-w-0 max-w-[1120px] flex-1 items-center justify-center p-3 lg:min-h-0 lg:p-4">
        <div
          className="grid w-full min-w-0 grid-cols-1 overflow-hidden rounded-2xl lg:max-h-[calc(100dvh-5.5rem)] lg:grid-cols-[1.05fr_1fr]"
          style={{
            border: "1px solid var(--color-outline-variant)",
            boxShadow: "0 20px 44px -14px rgba(30,41,59,0.18)",
            backgroundColor: "white",
          }}
        >
          <ShowcasePanel mode={mode} />

          {/* Right auth panel */}
          <section className="flex min-w-0 flex-col bg-white lg:min-h-0 lg:overflow-y-auto" aria-label={mode === "signin" ? "Sign In" : "Create Account"}>
            {/* Header banner strip */}
            <div
              className="shrink-0 px-5 py-2.5"
              style={{
                background: mode === "signin"
                  ? "linear-gradient(90deg, #d1fae5 0%, #f7f7f5 100%)"
                  : "linear-gradient(90deg, #fef3c7 0%, #f7f7f5 100%)",
                borderBottom: "1px solid var(--color-outline-variant)",
              }}
            >
              <p style={{ fontFamily: "var(--font-label)", fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", color: "var(--color-primary)", margin: "0 0 0.125rem" }}>
                {mode === "signin" ? "Member access" : "Get started"}
              </p>
              <h1 style={{ fontFamily: "var(--font-headline)", fontSize: "1.2rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0, lineHeight: 1.25 }}>
                {mode === "signin" ? "Sign In" : "Create Account"}
              </h1>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)", margin: "0.125rem 0 0", lineHeight: 1.4 }}>
                {mode === "signin"
                  ? "Sign in to continue watching, learning, and teaching."
                  : "A quick account is all you need to join AMANOTA."}
              </p>
            </div>

            <div className="auth-animate flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-5" key={`form-${mode}-${success}`}>
              {/* Segmented toggle */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.25rem", padding: "0.25rem", borderRadius: "0.625rem", backgroundColor: "var(--color-surface-container-low)", marginBottom: "0.625rem" }}
              >
                {([
                  { id: "signin", label: "Sign In" },
                  { id: "signup", label: "Create Account" },
                ] as const).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(tab.id)}
                      style={{
                        position: "relative",
                        padding: "0.375rem 0.5rem",
                        borderRadius: "0.5rem",
                        border: "none",
                        cursor: "pointer",
                        backgroundColor: "transparent",
                        color: active ? "var(--color-primary)" : "var(--color-on-surface-variant)",
                        fontFamily: "var(--font-label)",
                        fontSize: "0.8125rem",
                        fontWeight: 700,
                        transition: "color 0.2s",
                      }}
                    >
                      <LayoutPill layoutId="auth-mode-pill" active={active} style={{ position: "absolute", inset: 0, borderRadius: "0.5rem", backgroundColor: "white", boxShadow: "0 1px 4px rgba(15,17,21,0.12)", zIndex: 0 }} />
                      <span style={{ position: "relative", zIndex: 1 }}>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {success ? (
                <div style={{ textAlign: "center", padding: "1rem 0" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "50%", backgroundColor: "rgba(0,108,73,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 0.75rem" }}>
                    <CheckCircle2 size={24} color="var(--color-secondary)" />
                  </div>
                  <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.125rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.375rem" }}>
                    Check your email
                  </h2>
                  <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8375rem", color: "var(--color-on-surface-variant)", lineHeight: 1.55, margin: "0 0 1rem" }}>
                    We sent a confirmation link to <strong style={{ color: "var(--color-on-surface)" }}>{email}</strong>. Confirm your email, then sign in.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.5rem 1.25rem", borderRadius: "0.5rem", border: "none", cursor: "pointer", backgroundColor: "var(--color-primary)", color: "white", fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700 }}
                  >
                    Go to Sign In <ArrowRight size={15} />
                  </button>
                </div>
              ) : (
                <>
                  {forbiddenError && (
                    <div
                      role="alert"
                      style={{ marginBottom: "0.75rem", padding: "0.75rem 0.875rem", borderRadius: "0.625rem", backgroundColor: "var(--color-error-container)", color: "var(--color-on-error-container)", fontFamily: "var(--font-body)", fontSize: "0.8125rem", lineHeight: 1.5 }}
                    >
                      <p style={{ fontWeight: 700, margin: "0 0 0.25rem" }}>Admin access required</p>
                      <p style={{ margin: "0 0 0.5rem" }}>
                        {user
                          ? `You are signed in as ${user.email ?? "unknown email"} (ID: ${user.id.slice(0, 8)}…), but this account does not currently have admin access.`
                          : "Sign in with an account that has admin access in public.profiles."}
                      </p>
                      {user ? (
                        <button
                          type="button"
                          onClick={handleSignOutAndSwitch}
                          disabled={switchingAccount}
                          style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", padding: "0.375rem 0.75rem", borderRadius: "0.5rem", border: "1px solid currentColor", backgroundColor: "transparent", color: "inherit", cursor: switchingAccount ? "wait" : "pointer", fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 700 }}
                        >
                          {switchingAccount ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> : <LogIn size={13} />}
                          Sign out &amp; switch account
                        </button>
                      ) : null}
                      {profile?.role && (
                        <p style={{ margin: "0.5rem 0 0", opacity: 0.8, fontSize: "0.75rem" }}>Current profile role: {profile.role}</p>
                      )}
                    </div>
                  )}

                  {/* Google OAuth */}
                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={googleLoading}
                    style={{
                      width: "100%",
                      height: "40px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.5rem",
                      borderRadius: "0.5rem",
                      border: "1.5px solid var(--color-outline-variant)",
                      backgroundColor: "white",
                      color: "var(--color-on-surface)",
                      fontFamily: "var(--font-label)",
                      fontSize: "0.8125rem",
                      fontWeight: 700,
                      cursor: googleLoading ? "wait" : "pointer",
                      opacity: googleLoading ? 0.75 : 1,
                    }}
                  >
                    {googleLoading ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <GoogleIcon />}
                    Continue with Google
                  </button>

                  {googleNotice && (
                    <div
                      role="status"
                      style={{ display: "flex", alignItems: "flex-start", gap: "0.375rem", marginTop: "0.5rem", padding: "0.5rem 0.6875rem", borderRadius: "0.5rem", backgroundColor: "var(--color-primary-fixed)", color: "var(--color-on-primary-fixed-variant)", fontFamily: "var(--font-body)", fontSize: "0.75rem", lineHeight: 1.4 }}
                    >
                      <AlertCircle size={13} style={{ flexShrink: 0, marginTop: "1px" }} />
                      <span style={{ flex: 1 }}>{googleNotice}</span>
                      <button type="button" onClick={() => {
                        setGoogleNotice("");
                        setForbiddenError(false);
                        clearSuspendedNotice();
                        if (typeof window !== "undefined") {
                          try { sessionStorage.removeItem("amanota-suspended-reason"); } catch { /* ignore */ }
                          if (new URLSearchParams(window.location.search).has("error")) {
                            const params = new URLSearchParams(window.location.search);
                            params.delete("error");
                            const qs = params.toString();
                            window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
                          }
                        }
                      }} aria-label="Dismiss notice" style={{ border: "none", background: "transparent", cursor: "pointer", color: "inherit", padding: 0, display: "flex" }}>
                        <X size={13} />
                      </button>
                    </div>
                  )}

                  {/* Divider */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", margin: "0.625rem 0" }}>
                    <span style={{ flex: 1, height: "1px", backgroundColor: "var(--color-outline-variant)" }} />
                    <span style={{ fontFamily: "var(--font-label)", fontSize: "0.65rem", fontWeight: 600, color: "var(--color-on-surface-variant)", whiteSpace: "nowrap" }}>
                      or continue with email
                    </span>
                    <span style={{ flex: 1, height: "1px", backgroundColor: "var(--color-outline-variant)" }} />
                  </div>

                  <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {mode === "signup" ? (
                      <>
                        {/* Compact 2-column rows on desktop; stacked on mobile */}
                        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                          <div style={{ minWidth: 0 }}>
                            <Label htmlFor="auth-name" text="Full Name *" />
                            <div style={{ position: "relative" }}>
                              <User size={15} color="var(--color-outline)" aria-hidden="true" style={{ position: "absolute", left: "0.6875rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                              <input
                                id="auth-name"
                                type="text"
                                value={name}
                                autoComplete="name"
                                onChange={(e) => { setName(e.target.value); clearFieldError("name"); setGlobalError(""); }}
                                placeholder="Your full name"
                                className="auth-input"
                                style={fieldErrors.name ? INPUT_ERROR : INPUT_BASE}
                              />
                            </div>
                            <FieldError msg={fieldErrors.name} />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <Label text="I want to" />
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.375rem" }}>
                              {([
                                { id: "student", icon: <BookOpen size={14} />, label: "Learner", sub: "Watch & book" },
                                { id: "tutor", icon: <Users size={14} />, label: "Instructor", sub: "Teach & publish" },
                              ] as const).map((option) => {
                                const active = role === option.id;
                                return (
                                  <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => setRole(option.id as UserRole)}
                                    aria-pressed={active}
                                    title={option.sub}
                                    style={{
                                      height: "40px",
                                      padding: "0 0.375rem",
                                      borderRadius: "0.5rem",
                                      border: `1.5px solid ${active ? "var(--color-primary)" : "var(--color-outline-variant)"}`,
                                      backgroundColor: active ? "rgba(16,185,129,0.16)" : "white",
                                      cursor: "pointer",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      gap: "0.3125rem",
                                      boxSizing: "border-box",
                                    }}
                                  >
                                    <span style={{ color: active ? "var(--color-primary)" : "var(--color-on-surface-variant)", display: "flex" }}>{option.icon}</span>
                                    <span style={{ fontFamily: "var(--font-label)", fontSize: "0.75rem", fontWeight: 700, color: active ? "var(--color-primary)" : "var(--color-on-surface)" }}>{option.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                          <div style={{ minWidth: 0 }}>
                            <Label htmlFor="auth-email" text="Email Address *" />
                            <div style={{ position: "relative" }}>
                              <Mail size={15} color="var(--color-outline)" aria-hidden="true" style={{ position: "absolute", left: "0.6875rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                              <input
                                id="auth-email"
                                type="email"
                                value={email}
                                autoComplete="email"
                                onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); setGlobalError(""); }}
                                placeholder="yourname@example.com"
                                className="auth-input"
                                style={fieldErrors.email ? INPUT_ERROR : INPUT_BASE}
                              />
                            </div>
                            <FieldError msg={fieldErrors.email} />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <Label htmlFor="auth-password" text="Password *" />
                            <div style={{ position: "relative" }}>
                              <Lock size={15} color="var(--color-outline)" aria-hidden="true" style={{ position: "absolute", left: "0.6875rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                              <input
                                id="auth-password"
                                type={showPw ? "text" : "password"}
                                value={password}
                                autoComplete="new-password"
                                suppressHydrationWarning
                                onChange={(e) => { setPassword(e.target.value); clearFieldError("password"); setGlobalError(""); }}
                                placeholder="Min 8 chars, 1 uppercase, 1 number"
                                className="auth-input"
                                style={{ ...(fieldErrors.password ? INPUT_ERROR : INPUT_BASE), paddingRight: "2.375rem" }}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPw((v) => !v)}
                                aria-label={showPw ? "Hide password" : "Show password"}
                                style={{ position: "absolute", right: "0.375rem", top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", cursor: "pointer", color: "var(--color-outline)", display: "flex", alignItems: "center", padding: "0.1875rem" }}
                              >
                                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                              </button>
                            </div>
                            <FieldError msg={fieldErrors.password} />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                          <div style={{ minWidth: 0 }}>
                            <Label htmlFor="auth-category" text="Category interest (optional)" />
                            <select
                              id="auth-category"
                              value={category}
                              onChange={(e) => setCategory(e.target.value as CategoryId | "")}
                              style={SELECT_BASE}
                            >
                              <option value="">Not sure yet</option>
                              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                            </select>
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <Label htmlFor="auth-campus-tag" text="Campus tag (beta, optional)" />
                            <select
                              id="auth-campus-tag"
                              value={campusTag}
                              onChange={(e) => setCampusTag(e.target.value)}
                              style={SELECT_BASE}
                            >
                              <option value="">None</option>
                              {BETA_CAMPUS_TAGS.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                            </select>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <Label htmlFor="auth-email" text="Email Address *" />
                          <div style={{ position: "relative" }}>
                            <Mail size={15} color="var(--color-outline)" aria-hidden="true" style={{ position: "absolute", left: "0.6875rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                            <input
                              id="auth-email"
                              type="email"
                              value={email}
                              autoComplete="email"
                              onChange={(e) => { setEmail(e.target.value); clearFieldError("email"); setGlobalError(""); }}
                              placeholder="yourname@example.com"
                              className="auth-input"
                              style={fieldErrors.email ? INPUT_ERROR : INPUT_BASE}
                            />
                          </div>
                          <FieldError msg={fieldErrors.email} />
                        </div>

                        <div>
                          <Label htmlFor="auth-password" text="Password *" />
                          <div style={{ position: "relative" }}>
                            <Lock size={15} color="var(--color-outline)" aria-hidden="true" style={{ position: "absolute", left: "0.6875rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                            <input
                              id="auth-password"
                              type={showPw ? "text" : "password"}
                              value={password}
                              autoComplete="current-password"
                              suppressHydrationWarning
                              onChange={(e) => { setPassword(e.target.value); clearFieldError("password"); setGlobalError(""); }}
                              placeholder="Your password"
                              className="auth-input"
                              style={{ ...(fieldErrors.password ? INPUT_ERROR : INPUT_BASE), paddingRight: "2.375rem" }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPw((v) => !v)}
                              aria-label={showPw ? "Hide password" : "Show password"}
                              style={{ position: "absolute", right: "0.375rem", top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", cursor: "pointer", color: "var(--color-outline)", display: "flex", alignItems: "center", padding: "0.1875rem" }}
                            >
                              {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                          <FieldError msg={fieldErrors.password} />
                        </div>
                      </>
                    )}

                    {globalError && (
                      <div
                        role="alert"
                        style={{ display: "flex", alignItems: "flex-start", gap: "0.375rem", padding: "0.5rem 0.6875rem", borderRadius: "0.5rem", backgroundColor: "var(--color-error-container)", color: "var(--color-on-error-container)", fontFamily: "var(--font-body)", fontSize: "0.775rem" }}
                      >
                        <AlertCircle size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
                        <span>{globalError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        width: "100%",
                        height: "40px",
                        marginTop: "0.125rem",
                        borderRadius: "0.5rem",
                        border: "none",
                        cursor: loading ? "wait" : "pointer",
                        backgroundColor: "var(--color-primary)",
                        color: "white",
                        fontFamily: "var(--font-label)",
                        fontSize: "0.875rem",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.5rem",
                        boxShadow: "0 4px 12px rgba(15,118,110,0.28)",
                        opacity: loading ? 0.78 : 1,
                      }}
                    >
                      {loading ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : null}
                      {loading
                        ? (mode === "signin" ? "Signing in…" : "Creating account…")
                        : (mode === "signin" ? "Sign In" : "Create Account")}
                    </button>
                  </form>

                  <div style={{ marginTop: "0.625rem", paddingTop: "0.5rem", borderTop: "1px solid var(--color-outline-variant)", textAlign: "center" }}>
                    <span style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)" }}>
                      {mode === "signin" ? "New to AMANOTA?" : "Already have an account?"}{" "}
                      <button
                        type="button"
                        onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
                        style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", color: "var(--color-primary)", fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.125rem" }}
                      >
                        {mode === "signin" ? "Create an account" : "Sign in"} <ChevronRight size={12} />
                      </button>
                    </span>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* 3. Ultra-compact bottom footer */}
      <footer className="shrink-0 py-2 text-center text-xs" style={{ fontFamily: "var(--font-body)", color: "var(--color-on-surface-variant)" }}>
        © 2026 {PLATFORM_NAME}
      </footer>
    </div>
  );
}
