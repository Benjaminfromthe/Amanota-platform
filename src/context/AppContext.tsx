"use client";

import React, { createContext, useContext, useReducer, useEffect, useCallback } from "react";
import { getOptionalSupabaseClient, hasSupabaseConfig } from "@/lib/supabase";
import { getProfile, upsertProfile, getLessons } from "@/lib/db";
import { initialsFromName, ADMIN_INSTRUCTOR } from "@/lib/instructors";
import {
  TIER_PRICES,
  normalizeCategory,
  resolveTier,
  tutorCut,
  platformCut,
  type CategoryId,
  type TierId,
} from "@/lib/platform";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Tier = TierId;
export type Category = CategoryId;
export type LessonsStatus = "idle" | "loading" | "loaded" | "error" | "no-supabase";

export interface AppLesson {
  id: string;
  title: string;
  courseCode: string;
  category: CategoryId;
  campusTag: string | null;       // optional beta metadata (e.g. "AUCA Masoro")
  description: string;
  duration: string;
  thumbnail: string;
  thumbnailAlt: string;
  videoUrl: string;
  instructorId: string | null;
  instructorName: string;
  instructorTitle: string;
  instructorAvatarUrl: string | null;
  tutorId: string;
  basePrice: number;
  tiers: typeof TIER_PRICES;
  rating: number;
  reviewCount: number;
  campus: string | null;          // kept as alias for campusTag
  tags: string[];
  instructor: {
    initials: string;
    name: string;
    title: string;
    color?: "primary" | "secondary";
  };
  assets: Array<{ icon: string; label: string; color?: "primary" | "secondary" | "tertiary" }>;
}

export interface User {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: "student" | "tutor" | "admin";
  isAdmin: boolean;
  isSuspended: boolean;
  campusTag?: string | null;      // optional beta metadata
  isOnboarded: boolean;
}

export interface Purchase {
  id: string;
  userId: string;
  lessonId: string;
  tier: TierId;
  pricePaid: number;
  purchasedAt: string;
  status: "active" | "completed";
}

export interface WalletTransaction {
  id: string;
  lessonId: string;
  tutorId: string;
  totalAmount: number;
  tutorCut: number;
  platformCut: number;
  createdAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  lessonId: string;
  tier: TierId;
  scheduledDate: string;
  scheduledTime: string;
  location: string;
  status: "upcoming" | "completed" | "cancelled";
}

export interface CreatorLesson {
  id: string;
  title: string;
  courseCode: string;
  category: CategoryId;
  campusTag: string | null;
  instructorName: string;
  videoUrl: string;
  description: string;
  tiers: TierId[];
  uploadedAt: string;
  tutorId: string;
}

// ─── State ────────────────────────────────────────────────────────────────────

interface AppState {
  lessons: AppLesson[];
  lessonsStatus: LessonsStatus;
  lessonsError: string | null;
  currentUser: User;
  supabaseUserId: string | null;
  purchases: Purchase[];
  walletTransactions: WalletTransaction[];
  bookings: Booking[];
  creatorLessons: CreatorLesson[];
}

// ─── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | {
      type: "PURCHASE_LESSON";
      payload: {
        lessonId: string;
        tier: TierId;
        pricePaid: number;
        bookingDetails?: { scheduledDate: string; scheduledTime: string; location: string };
      };
    }
  | { type: "MARK_BOOKING_COMPLETED"; payload: { bookingId: string } }
  | { type: "UPLOAD_LESSON"; payload: Omit<CreatorLesson, "id" | "uploadedAt"> }
  | { type: "SET_LESSONS"; payload: { lessons: AppLesson[]; status: LessonsStatus; error: string | null } }
  | {
      type: "SET_SUPABASE_USER";
      payload: {
        userId: string;
        name: string;
        email: string;
        role: "student" | "tutor" | "admin";
        campusTag?: string | null;
        isAdmin: boolean;
        isSuspended: boolean;
      };
    }
  | { type: "HYDRATE"; payload: Partial<AppState> };

// ─── Clean initial state — no mock data ───────────────────────────────────────

const SEED_USER: User = {
  id: "",
  name: "",
  initials: "",
  email: "",
  role: "student",
  isAdmin: false,
  isSuspended: false,
  campusTag: null,
  isOnboarded: false,
};

const INITIAL_STATE: AppState = {
  lessons: [],
  lessonsStatus: hasSupabaseConfig() ? "loading" : "no-supabase",
  lessonsError: null,
  currentUser: SEED_USER,
  supabaseUserId: null,
  purchases: [],
  walletTransactions: [],
  bookings: [],
  creatorLessons: [],
};

// ─── Reducer ──────────────────────────────────────────────────────────────────

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "HYDRATE": {
      // Never restore legacy lesson arrays from localStorage; lessons come from Supabase.
      const { lessons: _ignored, lessonsStatus: _status, lessonsError: _err, ...rest } = action.payload;
      void _ignored; void _status; void _err;
      return { ...state, ...rest };
    }

    case "SET_LESSONS":
      return { ...state, lessons: action.payload.lessons, lessonsStatus: action.payload.status, lessonsError: action.payload.error };

    case "SET_SUPABASE_USER": {
      const { userId, name, email, role, campusTag, isAdmin } = action.payload;
      return {
        ...state,
        supabaseUserId: userId,
        currentUser: {
          ...state.currentUser,
          id: userId,
          name,
          initials: initialsFromName(name),
          email,
          role,
          campusTag: campusTag ?? null,
          isAdmin,
          isOnboarded: true,
        },
      };
    }

    case "PURCHASE_LESSON": {
      const { lessonId, tier, pricePaid, bookingDetails } = action.payload;
      const lesson = state.lessons.find((l) => l.id === lessonId);
      const tutorId = lesson?.tutorId ?? ADMIN_INSTRUCTOR.id;

      const purchase: Purchase = {
        id: `pur-${Date.now()}`,
        userId: state.currentUser.id,
        lessonId,
        tier,
        pricePaid,
        purchasedAt: new Date().toISOString(),
        status: "active",
      };

      const transaction: WalletTransaction = {
        id: `wt-${Date.now()}`,
        lessonId,
        tutorId,
        totalAmount: pricePaid,
        tutorCut: tutorCut(pricePaid),
        platformCut: platformCut(pricePaid),
        createdAt: new Date().toISOString(),
      };

      const newBookings = [...state.bookings];
      if (tier !== "recorded" && bookingDetails) {
        newBookings.push({
          id: `book-${Date.now()}`,
          userId: state.currentUser.id,
          lessonId,
          tier,
          scheduledDate: bookingDetails.scheduledDate,
          scheduledTime: bookingDetails.scheduledTime,
          location: bookingDetails.location,
          status: "upcoming",
        });
      }

      return {
        ...state,
        purchases: [...state.purchases, purchase],
        walletTransactions: [...state.walletTransactions, transaction],
        bookings: newBookings,
      };
    }

    case "MARK_BOOKING_COMPLETED": {
      const { bookingId } = action.payload;
      const linkedLessonId = state.bookings.find((b) => b.id === bookingId)?.lessonId;
      return {
        ...state,
        bookings: state.bookings.map((b) => b.id === bookingId ? { ...b, status: "completed" } : b),
        purchases: state.purchases.map((p) => p.lessonId === linkedLessonId ? { ...p, status: "completed" } : p),
      };
    }

    case "UPLOAD_LESSON":
      return {
        ...state,
        creatorLessons: [
          ...state.creatorLessons,
          { ...action.payload, id: `cl-${Date.now()}`, uploadedAt: new Date().toISOString() },
        ],
      };

    default:
      return state;
  }
}

// ─── Context value ────────────────────────────────────────────────────────────

interface AppContextValue extends AppState {
  purchaseLesson: (
    lessonId: string,
    tier: TierId,
    pricePaid: number,
    bookingDetails?: { scheduledDate: string; scheduledTime: string; location: string }
  ) => void;
  markBookingCompleted: (bookingId: string) => void;
  uploadLesson: (lesson: Omit<CreatorLesson, "id" | "uploadedAt">) => void;
  refreshLessons: () => Promise<void>;
  getTutorWalletBalance: (tutorId: string) => number;
  getPlatformRevenue: () => number;
}

const AppContext = createContext<AppContextValue | null>(null);
const LS_KEY = "amanota-state-v4";

export function AppContextProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  const loadLessons = useCallback(async () => {
    const sb = getOptionalSupabaseClient();
    if (!sb) {
      dispatch({ type: "SET_LESSONS", payload: { lessons: [], status: "no-supabase", error: null } });
      return;
    }
    try {
      const rows = await getLessons(sb);
      const lessons: AppLesson[] = rows.map((row) => {
        const name = row.instructor_name || row.profiles?.full_name || ADMIN_INSTRUCTOR.name;
        const category = normalizeCategory(row.category);
        const campusTag = row.campus_tag || null;
        return {
          id: row.id,
          title: row.title,
          courseCode: row.course_code || "",
          category,
          campusTag,
          campus: campusTag,
          description: row.description ?? "",
          duration: row.duration ?? "",
          thumbnail: row.thumbnail_url ?? "",
          thumbnailAlt: row.title,
          videoUrl: row.video_url ?? "",
          instructorId: row.creator_id ?? null,
          instructorName: name,
          instructorTitle: row.profiles?.headline || (row.creator_id ? "AMANOTA Instructor" : "AMANOTA Creator"),
          instructorAvatarUrl: row.profiles?.avatar_url ?? null,
          tutorId: row.creator_id ?? ADMIN_INSTRUCTOR.id,
          basePrice: TIER_PRICES.recorded,
          tiers: TIER_PRICES,
          rating: Number(row.rating ?? 0),
          reviewCount: Number(row.review_count ?? 0),
          tags: row.tags ?? [],
          instructor: {
            initials: initialsFromName(name),
            name,
            title: row.profiles?.headline || "AMANOTA Instructor",
            color: "primary",
          },
          assets: [],
        };
      });
      dispatch({ type: "SET_LESSONS", payload: { lessons, status: "loaded", error: null } });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not load lessons";
      dispatch({ type: "SET_LESSONS", payload: { lessons: [], status: "error", error: message } });
    }
  }, []);

  // Load published lessons once from Supabase (async callback only — no sync setState).
  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  // Hydrate local offline state from localStorage on mount.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AppState>;
        dispatch({ type: "HYDRATE", payload: parsed });
      }
    } catch { /* ignore */ }
  }, []);

  // Listen for Supabase auth session and sync profile into context.
  useEffect(() => {
    const sb = getOptionalSupabaseClient();
    if (!sb) return;

    const syncSession = async (userId: string) => {
      try {
        const { data: { user } } = await sb.auth.getUser();
        const email = user?.email ?? "";
        const metadata = user?.user_metadata ?? {};
        const fallbackName =
          (typeof metadata.full_name === "string" ? metadata.full_name : "") ||
          (typeof metadata.name === "string" ? metadata.name : "") ||
          email.split("@")[0] ||
          "Member";

        let profile = await getProfile(sb, userId).catch(() => null);
        if (!profile) {
          // First-time Google/OAuth users: ensure a valid profile row exists.
          profile = await upsertProfile(sb, {
            id: userId,
            full_name: fallbackName,
            role: "student",
            avatar_url: typeof metadata.avatar_url === "string" ? metadata.avatar_url : null,
          }).catch(() => null);
        }
        if (!profile) return; // OnboardingModal handles missing profile gracefully.

        dispatch({
          type: "SET_SUPABASE_USER",
          payload: {
            userId,
            name: profile.full_name || fallbackName,
            email,
            role: profile.role ?? "student",
            campusTag: profile.campus_tag ?? null,
            isAdmin: profile.role === "admin",
            isSuspended: Boolean(profile.is_suspended),
          },
        });
      } catch { /* profile not yet created — onboarding will handle it */ }
    };

    void sb.auth.getSession().then(({ data }) => {
      if (data.session?.user) return syncSession(data.session.user.id);
    });

    const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void syncSession(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Persist local fallback state (purchases/bookings/creatorLessons) on change.
  useEffect(() => {
    try {
      const { lessons: _l, lessonsStatus: _s, lessonsError: _e, ...persisted } = state;
      void _l; void _s; void _e;
      localStorage.setItem(LS_KEY, JSON.stringify(persisted));
    } catch { /* ignore */ }
  }, [state]);

  const purchaseLesson: AppContextValue["purchaseLesson"] = (lessonId, tier, pricePaid, bookingDetails) =>
    dispatch({ type: "PURCHASE_LESSON", payload: { lessonId, tier: resolveTier(tier), pricePaid, bookingDetails } });

  const markBookingCompleted = (bookingId: string) =>
    dispatch({ type: "MARK_BOOKING_COMPLETED", payload: { bookingId } });

  const uploadLesson = (lesson: Omit<CreatorLesson, "id" | "uploadedAt">) =>
    dispatch({ type: "UPLOAD_LESSON", payload: lesson });

  const getTutorWalletBalance = (tutorId: string) =>
    state.walletTransactions.filter((t) => t.tutorId === tutorId).reduce((s, t) => s + t.tutorCut, 0);

  const getPlatformRevenue = () =>
    state.walletTransactions.reduce((s, t) => s + t.platformCut, 0);

  return (
    <AppContext.Provider value={{
      ...state,
      purchaseLesson,
      markBookingCompleted,
      uploadLesson,
      refreshLessons: loadLessons,
      getTutorWalletBalance,
      getPlatformRevenue,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppContextProvider");
  return ctx;
}
