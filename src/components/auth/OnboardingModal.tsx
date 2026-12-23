"use client";

/**
 * OnboardingModal
 * Triggered when an unauthenticated user tries to book or publish.
 * Uses EMAIL + PASSWORD auth (not magic link).
 */

import { useState } from "react";
import Link from "next/link";
import {
  PlayCircle, X, UserPlus, LogIn,
  Eye, EyeOff, AlertCircle, MailCheck,
  Loader2, ArrowLeft, ChevronRight,
} from "lucide-react";
import { useAuth, validateEmail, validatePassword } from "@/context/AuthContext";
import {
  CATEGORIES, BETA_CAMPUS_TAGS, PLATFORM_NAME,
  type CategoryId,
} from "@/lib/platform";

type Mode = "choose" | "register" | "signin";

interface Props {
  onClose: () => void;
  reason?: string;
  onSuccess?: () => void;
}

const inp: React.CSSProperties = {
  width: "100%", padding: "0.5625rem 0.8125rem",
  borderRadius: "0.5rem", border: "1.5px solid var(--color-outline-variant)",
  backgroundColor: "white", fontFamily: "var(--font-body)", fontSize: "0.9rem",
  color: "var(--color-on-surface)", outline: "none", boxSizing: "border-box",
};
const btnPrimary: React.CSSProperties = {
  width: "100%", padding: "0.6875rem", borderRadius: "0.625rem", border: "none",
  cursor: "pointer", backgroundColor: "var(--color-primary)", color: "white",
  fontFamily: "var(--font-label)", fontSize: "0.9375rem", fontWeight: 700,
  display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "block" }}>
      <p style={{ fontFamily: "var(--font-label)", fontSize: "0.675rem", fontWeight: 700, color: "var(--color-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "0 0 0.3125rem" }}>{label}</p>
      {children}
    </label>
  );
}

function ErrMsg({ msg }: { msg: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.3125rem", padding: "0.5625rem 0.75rem", borderRadius: "0.5rem", backgroundColor: "var(--color-error-container)", color: "var(--color-on-error-container)" }}>
      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: "1px" }} />
      <span style={{ fontFamily: "var(--font-body)", fontSize: "0.8rem" }}>{msg}</span>
    </div>
  );
}

export default function OnboardingModal({ onClose, reason, onSuccess }: Props) {
  const { signUp, signIn } = useAuth();
  const [mode, setMode] = useState<Mode>("choose");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPw, setShowPw] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId | "">("");
  const [campusTag, setCampusTag] = useState("");
  const [role, setRole] = useState<"student" | "tutor">("student");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    const pwErr = validatePassword(password);
    if (eErr) { setError(eErr); return; }
    if (pwErr) { setError(pwErr); return; }
    if (!name.trim()) { setError("Full name is required."); return; }
    setError(""); setLoading(true);

    const { error: err } = await signUp({
      email: email.trim().toLowerCase(),
      password,
      full_name: name.trim(),
      role,
      category: category || undefined,
      campus_tag: campusTag || null,
    });

    setLoading(false);
    if (err) { setError(err); return; }
    setSuccess(`Account created! Check ${email.trim()} for a confirmation link, then sign in.`);
    onSuccess?.();
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    if (eErr) { setError(eErr); return; }
    if (!password) { setError("Password is required."); return; }
    setError(""); setLoading(true);

    const { error: err } = await signIn({ email: email.trim().toLowerCase(), password });
    setLoading(false);

    if (err) {
      if (err.includes("Invalid login credentials")) setError("Incorrect email or password.");
      else if (err.includes("Email not confirmed")) setError("Please confirm your email first — check your inbox.");
      else setError(err);
      return;
    }

    onSuccess?.();
    onClose();
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 300, backgroundColor: "rgba(15,23,42,0.65)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ backgroundColor: "white", borderRadius: "1.25rem", width: "100%", maxWidth: "27rem", boxShadow: "0 24px 48px -8px rgba(30,41,59,0.28)", overflow: "hidden", maxHeight: "92vh", overflowY: "auto" }}>
        <div style={{ background: "linear-gradient(135deg, #1e1b4b 0%, var(--color-primary) 100%)", padding: "1.25rem 1.5rem 1rem", position: "sticky", top: 0, zIndex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.1875rem" }}>
                <PlayCircle size={17} color="rgba(255,255,255,0.9)" />
                <span style={{ fontFamily: "var(--font-headline)", fontSize: "1rem", fontWeight: 700, color: "white" }}>{PLATFORM_NAME}</span>
              </div>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8125rem", color: "rgba(255,255,255,0.72)", margin: 0 }}>
                {reason ?? "Sign in to watch, learn, and teach"}
              </p>
            </div>
            <button onClick={onClose} aria-label="Close" style={{ border: "none", background: "rgba(255,255,255,0.15)", borderRadius: "0.4375rem", cursor: "pointer", color: "white", width: "28px", height: "28px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ padding: "1.375rem 1.5rem" }}>
          {success && (
            <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
              <div style={{ width: "52px", height: "52px", borderRadius: "50%", backgroundColor: "rgba(0,108,73,0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 0.875rem" }}>
                <MailCheck size={26} color="var(--color-secondary)" />
              </div>
              <h3 style={{ fontFamily: "var(--font-headline)", fontSize: "1.125rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.5rem" }}>Check your email</h3>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", margin: "0 0 1.125rem", lineHeight: 1.65 }}>{success}</p>
              <button onClick={() => { setSuccess(""); setMode("signin"); }} style={{ ...btnPrimary, width: "auto", padding: "0.5rem 1.5rem" }}>
                <LogIn size={15} /> Sign In Now
              </button>
            </div>
          )}

          {!success && mode === "choose" && (
            <div>
              <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.125rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.3125rem" }}>Join {PLATFORM_NAME}</h2>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--color-on-surface-variant)", margin: "0 0 1.125rem" }}>
                Sign in or create an account with your email address.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                <button onClick={() => setMode("register")}
                  style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.9375rem", borderRadius: "0.75rem", border: "2px solid var(--color-primary)", backgroundColor: "rgba(226,223,255,0.08)", cursor: "pointer", textAlign: "left", width: "100%" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "0.5rem", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <UserPlus size={17} color="white" />
                  </div>
                  <div>
                    <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: "var(--color-primary)", margin: "0 0 0.125rem" }}>Create New Account</p>
                    <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)", margin: 0 }}>Learn or teach any subject or skill</p>
                  </div>
                </button>
                <button onClick={() => setMode("signin")}
                  style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.9375rem", borderRadius: "0.75rem", border: "1.5px solid var(--color-outline-variant)", backgroundColor: "transparent", cursor: "pointer", textAlign: "left", width: "100%" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "0.5rem", backgroundColor: "var(--color-surface-container)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <LogIn size={17} color="var(--color-on-surface-variant)" />
                  </div>
                  <div>
                    <p style={{ fontFamily: "var(--font-label)", fontSize: "0.875rem", fontWeight: 700, color: "var(--color-on-surface)", margin: "0 0 0.125rem" }}>Sign In</p>
                    <p style={{ fontFamily: "var(--font-body)", fontSize: "0.775rem", color: "var(--color-on-surface-variant)", margin: 0 }}>Sign in with email &amp; password</p>
                  </div>
                </button>
              </div>
              <div style={{ display: "flex", gap: "0.375rem", marginTop: "1rem", flexWrap: "wrap" }}>
                {["All Categories", "Email Auth", "80/20 Escrow"].map((b) => (
                  <span key={b} style={{ padding: "0.1875rem 0.5625rem", borderRadius: "9999px", backgroundColor: "var(--color-surface-container)", color: "var(--color-on-surface-variant)", fontFamily: "var(--font-label)", fontSize: "0.675rem", fontWeight: 600 }}>{b}</span>
                ))}
              </div>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8125rem", color: "var(--color-on-surface-variant)", marginTop: "1rem", textAlign: "center" }}>
                Want the full signup flow?{" "}
                <Link href="/signup" onClick={onClose} style={{ color: "var(--color-primary)", fontWeight: 700, textDecoration: "none" }}>
                  Create account <ChevronRight size={12} style={{ display: "inline", verticalAlign: "middle" }} />
                </Link>
              </p>
            </div>
          )}

          {!success && mode === "register" && (
            <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
              <BackBtn onClick={() => { setMode("choose"); setError(""); }} label="Create Account" />
              <Field label="Email Address *">
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} placeholder="yourname@example.com" style={inp} required />
              </Field>
              <Field label="Password *">
                <div style={{ position: "relative" }}>
                  <input type={showPw ? "text" : "password"} value={password} autoComplete="new-password" suppressHydrationWarning onChange={(e) => { setPassword(e.target.value); setError(""); }} placeholder="Min 8 chars, 1 uppercase, 1 number" style={{ ...inp, paddingRight: "2.5rem" }} required />
                  <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: "0.625rem", top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", cursor: "pointer", color: "var(--color-outline)", display: "flex", alignItems: "center" }}>
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </Field>
              <Field label="Full Name *">
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" style={inp} required />
              </Field>
              <Field label="I want to">
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {([
                    { id: "student", label: "Learn" },
                    { id: "tutor", label: "Teach" },
                  ] as const).map((r) => (
                    <button key={r.id} type="button" onClick={() => setRole(r.id)}
                      style={{ flex: 1, padding: "0.5rem", borderRadius: "0.5rem", border: `2px solid ${role === r.id ? "var(--color-primary)" : "var(--color-outline-variant)"}`, backgroundColor: role === r.id ? "rgba(226,223,255,0.2)" : "white", cursor: "pointer", fontFamily: "var(--font-label)", fontSize: "0.8rem", fontWeight: 700, color: role === r.id ? "var(--color-primary)" : "var(--color-on-surface-variant)" }}>
                      {r.label}
                    </button>
                  ))}
                </div>
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem" }}>
                <Field label="Primary Category (optional)">
                  <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId | "")} style={inp}>
                    <option value="">Not sure yet</option>
                    {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </Field>
                <Field label="Campus Tag (beta, optional)">
                  <select value={campusTag} onChange={(e) => setCampusTag(e.target.value)} style={inp}>
                    <option value="">None</option>
                    {BETA_CAMPUS_TAGS.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                  </select>
                </Field>
              </div>
              {error && <ErrMsg msg={error} />}
              <button type="submit" disabled={loading} style={{ ...btnPrimary, opacity: loading ? 0.72 : 1 }}>
                {loading ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <UserPlus size={16} />}
                {loading ? "Creating account…" : "Create Account"}
              </button>
            </form>
          )}

          {!success && mode === "signin" && (
            <form onSubmit={handleSignIn} style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
              <BackBtn onClick={() => { setMode("choose"); setError(""); }} label="Sign In" />
              <Field label="Email Address">
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} placeholder="yourname@example.com" style={inp} required />
              </Field>
              <Field label="Password">
                <div style={{ position: "relative" }}>
                  <input type={showPw ? "text" : "password"} value={password} autoComplete="current-password" suppressHydrationWarning onChange={(e) => { setPassword(e.target.value); setError(""); }} placeholder="Your password" style={{ ...inp, paddingRight: "2.5rem" }} required />
                  <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: "0.625rem", top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", cursor: "pointer", color: "var(--color-outline)", display: "flex", alignItems: "center" }}>
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </Field>
              {error && <ErrMsg msg={error} />}
              <button type="submit" disabled={loading} style={{ ...btnPrimary, opacity: loading ? 0.72 : 1 }}>
                {loading ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <LogIn size={16} />}
                {loading ? "Signing in…" : "Sign In"}
              </button>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.8125rem", color: "var(--color-on-surface-variant)", textAlign: "center", margin: 0 }}>
                No account?{" "}
                <Link href="/signup" onClick={onClose} style={{ color: "var(--color-primary)", fontWeight: 700, textDecoration: "none" }}>Create one</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function BackBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
      <button type="button" onClick={onClick} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--color-primary)", display: "flex", alignItems: "center", gap: "0.1875rem", fontFamily: "var(--font-label)", fontSize: "0.775rem", fontWeight: 600, padding: 0 }}>
        <ArrowLeft size={14} /> Back
      </button>
      <h2 style={{ fontFamily: "var(--font-headline)", fontSize: "1.0625rem", fontWeight: 700, color: "var(--color-on-surface)", margin: 0 }}>{label}</h2>
    </div>
  );
}
