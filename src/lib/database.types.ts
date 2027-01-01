/**
 * Supabase database types (hand-authored to mirror supabase/migrations/*).
 * Legacy AUCA enums remain for backwards compatibility with 001–005 migrations;
 * new catalog data uses `category`, `campus_tag` (optional) and `instructor_name`.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

/** Legacy enum kept because 001_initial_schema.sql creates this column as NOT NULL. */
export type FacultyType =
  | "Software Engineering"
  | "Networking"
  | "Information Management"
  | "Business"
  | "Theology"
  | "Nursing"
  | "Education";

/** Legacy enum kept because 001_initial_schema.sql creates this column as NOT NULL. */
export type CampusType = "masoro" | "gishushu";
export type CategoryType = "academics" | "sports" | "entertainment" | "other_skills";
export type UserRole = "student" | "tutor" | "admin";
export type TierType = "recorded" | "online" | "campus" | "custom_location";
export type BookingStatus =
  | "pending"
  | "upcoming"
  | "pending_verification"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "refunded";
export type ModerationStatus = "published" | "hidden" | "flagged" | "archived";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          student_id: string;
          faculty: FacultyType;
          campus: CampusType;
          role: UserRole;
          avatar_url: string | null;
          headline: string | null;
          bio: string | null;
          category: CategoryType | null;
          campus_tag: string | null;
          is_suspended: boolean;
          suspended_reason: string | null;
          permissions: Json;
          tutor_approved: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          student_id?: string;
          faculty?: FacultyType;
          campus?: CampusType;
          role?: UserRole;
          avatar_url?: string | null;
          headline?: string | null;
          bio?: string | null;
          category?: CategoryType | null;
          campus_tag?: string | null;
          is_suspended?: boolean;
          suspended_reason?: string | null;
          permissions?: Json;
          tutor_approved?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          student_id?: string;
          faculty?: FacultyType;
          campus?: CampusType;
          role?: UserRole;
          avatar_url?: string | null;
          headline?: string | null;
          bio?: string | null;
          category?: CategoryType | null;
          campus_tag?: string | null;
          is_suspended?: boolean;
          suspended_reason?: string | null;
          permissions?: Json;
          tutor_approved?: boolean;
          updated_at?: string;
        };
      };
      lessons: {
        Row: {
          id: string;
          title: string;
          course_code: string;
          faculty: FacultyType;
          campus: string;
          category: CategoryType;
          campus_tag: string | null;
          instructor_name: string | null;
          description: string;
          video_url: string;
          thumbnail_url: string | null;
          duration: string | null;
          rating: number;
          review_count: number;
          tags: string[];
          price_recorded: number;
          price_online: number;
          price_campus: number;
          price_custom: number;
          creator_id: string | null;
          is_published: boolean;
          moderation_status: ModerationStatus;
          featured: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          course_code?: string;
          faculty?: FacultyType;
          campus?: string;
          category?: CategoryType;
          campus_tag?: string | null;
          instructor_name?: string | null;
          description?: string;
          video_url?: string;
          thumbnail_url?: string | null;
          duration?: string | null;
          rating?: number;
          review_count?: number;
          tags?: string[];
          price_recorded?: number;
          price_online?: number;
          price_campus?: number;
          price_custom?: number;
          creator_id?: string | null;
          is_published?: boolean;
          moderation_status?: ModerationStatus;
          featured?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          course_code?: string;
          faculty?: FacultyType;
          campus?: string;
          category?: CategoryType;
          campus_tag?: string | null;
          instructor_name?: string | null;
          description?: string;
          video_url?: string;
          thumbnail_url?: string | null;
          duration?: string | null;
          rating?: number;
          review_count?: number;
          tags?: string[];
          price_recorded?: number;
          price_online?: number;
          price_campus?: number;
          price_custom?: number;
          creator_id?: string | null;
          is_published?: boolean;
          moderation_status?: ModerationStatus;
          featured?: boolean;
          updated_at?: string;
        };
      };
      bookings: {
        Row: {
          id: string;
          lesson_id: string;
          student_id: string;
          tutor_id: string | null;
          tier_type: TierType;
          price_rwf: number;
          status: BookingStatus;
          scheduled_at: string | null;
          scheduled_time: string | null;
          location: string | null;
          payment_method: string | null;
          phone_number: string | null;
          tutor_cut_rwf: number;
          platform_cut_rwf: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lesson_id: string;
          student_id: string;
          tutor_id?: string | null;
          tier_type: TierType;
          price_rwf: number;
          status?: BookingStatus;
          scheduled_at?: string | null;
          scheduled_time?: string | null;
          location?: string | null;
          payment_method?: string | null;
          phone_number?: string | null;
          tutor_cut_rwf?: number;
          platform_cut_rwf?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: BookingStatus;
          scheduled_at?: string | null;
          scheduled_time?: string | null;
          location?: string | null;
          updated_at?: string;
        };
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          balance_rwf: number;
          total_earned_rwf: number;
          total_spent_rwf: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          balance_rwf?: number;
          total_earned_rwf?: number;
          total_spent_rwf?: number;
        };
        Update: {
          balance_rwf?: number;
          total_earned_rwf?: number;
          total_spent_rwf?: number;
          updated_at?: string;
        };
      };
      wallet_transactions: {
        Row: {
          id: string;
          booking_id: string | null;
          lesson_id: string | null;
          tutor_id: string | null;
          student_id: string | null;
          total_amount: number;
          tutor_cut: number;
          platform_cut: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id?: string | null;
          lesson_id?: string | null;
          tutor_id?: string | null;
          student_id?: string | null;
          total_amount: number;
          tutor_cut: number;
          platform_cut: number;
          created_at?: string;
        };
        Update: Record<string, never>;
      };
      platform_ledger: {
        Row: {
          id: string;
          booking_id: string | null;
          lesson_id: string | null;
          student_id: string | null;
          tutor_id: string | null;
          faculty: string;
          category: string | null;
          tier_type: string;
          gross_amount: number;
          tutor_payout: number;
          platform_fee: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id?: string | null;
          lesson_id?: string | null;
          student_id?: string | null;
          tutor_id?: string | null;
          faculty?: string;
          category?: string | null;
          tier_type: string;
          gross_amount: number;
          tutor_payout: number;
          platform_fee: number;
          created_at?: string;
        };
        Update: Record<string, never>;
      };
      admin_audit_logs: {
        Row: {
          id: string;
          admin_id: string | null;
          action: string;
          target_type: string;
          target_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_id?: string | null;
          action: string;
          target_type: string;
          target_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Record<string, never>;
      };
      manual_tutors: {
        Row: {
          id: string;
          name: string;
          title: string;
          bio: string | null;
          categories: string[];
          campus_tag: string | null;
          avatar_url: string | null;
          approved: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          title?: string;
          bio?: string | null;
          categories?: string[];
          campus_tag?: string | null;
          avatar_url?: string | null;
          approved?: boolean;
          created_at?: string;
        };
        Update: {
          name?: string;
          title?: string;
          bio?: string | null;
          categories?: string[];
          campus_tag?: string | null;
          avatar_url?: string | null;
          approved?: boolean;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      campus_type: CampusType;
      user_role: UserRole;
      tier_type: TierType;
      booking_status: BookingStatus;
      faculty_type: FacultyType;
      category_type: CategoryType;
      moderation_status: ModerationStatus;
    };
  };
}
