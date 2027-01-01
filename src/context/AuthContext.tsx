"use client";

/**
 * AuthContext
 * Single source of truth for authentication across AMANOTA.
 * Uses Supabase Auth (email + password) and syncs the `profiles` table.
 * Role values remain 'student' | 'tutor' to match the existing DB enum,
 * while the UI presents them as Learner / Instructor.
 */

import React, {
  createContext, useContext, useEffect, useState, useCallback,
} from "react";
import { getOptionalSupabaseClient } from "@/lib/supabase";
import type { User, Session } from "@supabase/supabase-js";
import type { CategoryId } from "@/lib/platform";

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserRole = "student" | "tutor";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole | "admin";
  headline?: string | null;
  bio?: string | null;
  category?: CategoryId | null;
  campus_tag?: string | null;      // optional beta metadata
  avatar_url?: string | null;
  is_suspended?: boolean;
  suspended_reason?: string | null;
  permissions?: unknown;
  tutor_approved?: boolean;
  created_at?: string;
}

export interface SignUpData {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  headline?: string;
  bio?: string;
  category?: CategoryId;
  campus_tag?: string | null;      // optional beta metadata
}

export interface SignInData {
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  isLoggedIn: boolean;
  suspendedNotice: string | null;
  clearSuspendedNotice: () => void;
  signUp: (data: SignUpData) => Promise<{ error: string | null }>;
  signIn: (data: SignInData) => Promise<{ error: string | null }>;
  signInWithGoogle: (redirectTo?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const sb = getOptionalSupabaseClient();

  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(sb));
  const [suspendedNotice, setSuspendedNotice] = useState<string | null>(null);

  const clearSuspendedNotice = useCallback(() => setSuspendedNotice(null), []);

  // If an active session resolves to a suspended profile, sign out immediately
  // and surface a clear reason on the sign-in screen.
  const enforceSuspension = useCallback(async (p: UserProfile | null) => {
    if (!p?.is_suspended || !sb) return false;
    const reason = p.suspended_reason?.trim() || "This account has been suspended by an administrator.";
    try { sessionStorage.setItem("amanota-suspended-reason", reason); } catch { /* ignore */ }
    setSuspendedNotice(reason);
    setProfile(null);
    setUser(null);
    setSession(null);
    await sb.auth.signOut();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.replace("/login?error=suspended");
    }
    return true;
  }, [sb]);

  const fetchProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    if (!sb) return null;
    try {
      const { data: { user } } = await sb.auth.getUser();
      const { data, error } = await sb
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      if (!error && data) {
        return { ...(data as UserProfile), email: user?.email ?? "" };
      }

      // First-time Google/OAuth users: ensure a valid profile exists even if the
      // auth.users trigger has not created one yet. Uses only base-schema columns.
      const metadata = user?.user_metadata ?? {};
      const fallbackName =
        (typeof metadata.full_name === "string" ? metadata.full_name : "") ||
        (typeof metadata.name === "string" ? metadata.name : "") ||
        user?.email?.split("@")[0] ||
        "";
      const { data: created, error: upsertError } = await sb
        .from("profiles")
        .upsert({
          id: userId,
          full_name: fallbackName,
          role: "student",
          avatar_url: typeof metadata.avatar_url === "string" ? metadata.avatar_url : null,
        }, { onConflict: "id" })
        .select()
        .single();

      if (upsertError || !created) return null;
      return { ...(created as UserProfile), email: user?.email ?? "" };
    } catch (err) {
      console.error("[AuthContext] profile fetch failed:", err instanceof Error ? err.message : String(err));
      return null;
    }
  }, [sb]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const p = await fetchProfile(user.id);
    if (p) setProfile(p);
  }, [user, fetchProfile]);

  // ── Bootstrap session on mount ───────────────────────────────────────────
  useEffect(() => {
    if (!sb) return;
    void sb.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const p = await fetchProfile(data.session.user.id);
        if (!(await enforceSuspension(p))) {
          setSession(data.session);
          setUser(data.session.user);
          setProfile(p);
        }
      }
      setLoading(false);
    });

    const { data: { subscription } } = sb.auth.onAuthStateChange(async (event, s) => {
      if (s?.user) {
        const p = await fetchProfile(s.user.id);
        if (await enforceSuspension(p)) {
          if (event === "INITIAL_SESSION") setLoading(false);
          return;
        }
        setSession(s);
        setUser(s.user);
        setProfile(p);
      } else {
        setSession(null);
        setUser(null);
        setProfile(null);
      }
      if (event === "INITIAL_SESSION") setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [sb, fetchProfile, enforceSuspension]);

  // ── signUp ───────────────────────────────────────────────────────────────
  const signUp = async (data: SignUpData): Promise<{ error: string | null }> => {
    if (!sb) return { error: "Database is not configured. Add your Supabase credentials to .env.local." };
    const { email, password, full_name, role, headline, bio, category, campus_tag } = data;

    const { data: authData, error: authError } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: { full_name, role, headline: headline ?? "", bio: bio ?? "", category: category ?? null, campus_tag: campus_tag ?? null },
      },
    });

    if (authError) return { error: authError.message };

    // The handle_new_user trigger creates the profile; upsert to ensure fresh metadata.
    if (authData.user) {
      await sb.from("profiles").upsert({
        id: authData.user.id,
        full_name,
        role,
        headline: headline || null,
        bio: bio || null,
        category: category ?? null,
        campus_tag: campus_tag || null,
      }, { onConflict: "id" });
    }

    return { error: null };
  };

  // ── signIn ───────────────────────────────────────────────────────────────
  const signIn = async ({ email, password }: SignInData): Promise<{ error: string | null }> => {
    if (!sb) return { error: "Database is not configured." };
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    if (data.user) {
      const p = await fetchProfile(data.user.id);
      if (await enforceSuspension(p)) {
        return { error: p?.suspended_reason?.trim() || "This account has been suspended by an administrator." };
      }
    }
    return { error: null };
  };

  // ── signInWithGoogle (optional Supabase OAuth provider) ──────────────────
  const signInWithGoogle = useCallback(async (redirectTo = "/"): Promise<{ error: string | null }> => {
    if (!sb) return { error: "Sign-in is not available until the database is configured." };
    try {
      const safeNext = redirectTo.startsWith("/") ? redirectTo : "/";
      const { data, error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          skipBrowserRedirect: true,
        },
      });
      if (error) {
        const message = error.message.toLowerCase();
        if (message.includes("provider") && (message.includes("not enabled") || message.includes("unsupported"))) {
          return { error: "Google sign-in isn't enabled yet for this workspace. Please use email and password instead." };
        }
        return { error: error.message };
      }
      if (!data?.url) {
        return { error: "Google sign-in isn't enabled yet for this workspace. Please use email and password instead." };
      }

      // supabase-js returns an authorize URL even when the Google provider is
      // disabled in Supabase (the 400 happens on navigation). Probe first so we
      // can show a clean inline message instead of sending users to a raw error page.
      try {
        const probe = await fetch(data.url, {
          redirect: "manual",
          headers: { Accept: "application/json" },
        });
        if (probe.type !== "opaqueredirect" && !probe.ok) {
          let detail = "";
          try {
            const payload = await probe.json() as { msg?: string; error_description?: string };
            detail = payload.msg ?? payload.error_description ?? "";
          } catch { /* non-JSON error body */ }
          if (/unsupported provider|provider is not enabled|not enabled/i.test(detail)) {
            return { error: "Google sign-in isn't enabled yet for this workspace. Please use email and password instead." };
          }
          return { error: detail || "Google sign-in could not be started. Please use email and password instead." };
        }
      } catch {
        // Cross-origin probe blocked — fall through and let Supabase handle the redirect.
      }

      window.location.assign(data.url);
      return { error: null };
    } catch {
      return { error: "Google sign-in isn't enabled yet for this workspace. Please use email and password instead." };
    }
  }, [sb]);

  // ── signOut ──────────────────────────────────────────────────────────────
  const signOut = async () => {
    if (!sb) return;
    await sb.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  // ── updateProfile ────────────────────────────────────────────────────────
  const updateProfile = async (data: Partial<UserProfile>): Promise<{ error: string | null }> => {
    if (!sb || !user) return { error: "Not authenticated" };
    const { error } = await sb.from("profiles").update(data).eq("id", user.id);
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  };

  return (
    <AuthContext.Provider value={{
      user, profile, session, loading,
      isLoggedIn: !!user,
      suspendedNotice, clearSuspendedNotice,
      signUp, signIn, signInWithGoogle, signOut, updateProfile, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// ─── Validation helpers ───────────────────────────────────────────────────────

export function validateEmail(email: string): string | null {
  if (!email.trim()) return "Email is required.";
  if (!email.includes("@")) return "Enter a valid email address.";
  return null;
}

export function validatePassword(pw: string): string | null {
  if (!pw) return "Password is required.";
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(pw)) return "Include at least one uppercase letter.";
  if (!/[0-9]/.test(pw)) return "Include at least one number.";
  return null;
}
