// Auto-generated types from Supabase.
// Regenerate with: npx supabase gen types typescript --project-id YOUR_ID > src/types/database.ts
// This file contains manual types until you connect a Supabase project.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          language: string;
          status: string;
          due_date: string | null;
          baby_dob: string | null;
          onboarding_complete: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          language?: string;
          status: string;
          due_date?: string | null;
          baby_dob?: string | null;
          onboarding_complete?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          language?: string;
          status?: string;
          due_date?: string | null;
          baby_dob?: string | null;
          onboarding_complete?: boolean;
          updated_at?: string;
        };
      };
      pregnancy_content: {
        Row: {
          id: number;
          week: number;
          language: string;
          baby_development: string;
          mother_actions: string;
          nutrition_tip: string | null;
          exercise_tip: string | null;
          common_symptoms: string | null;
        };
        Insert: {
          week: number;
          language: string;
          baby_development: string;
          mother_actions: string;
          nutrition_tip?: string | null;
          exercise_tip?: string | null;
          common_symptoms?: string | null;
        };
        Update: Partial<Database['public']['Tables']['pregnancy_content']['Insert']>;
      };
      danger_signs: {
        Row: {
          id: number;
          category: string;
          language: string;
          sign: string;
          action: string;
        };
        Insert: {
          category: string;
          language: string;
          sign: string;
          action: string;
        };
        Update: Partial<Database['public']['Tables']['danger_signs']['Insert']>;
      };
      antenatal_schedule: {
        Row: {
          id: number;
          contact_number: number;
          gestational_week: number;
          language: string;
          what_happens: string;
          tests_due: string | null;
        };
        Insert: {
          contact_number: number;
          gestational_week: number;
          language: string;
          what_happens: string;
          tests_due?: string | null;
        };
        Update: Partial<Database['public']['Tables']['antenatal_schedule']['Insert']>;
      };
      vaccine_schedule: {
        Row: {
          id: number;
          age_label: string;
          age_in_days: number;
          language: string;
          vaccines: string[];
          diseases_prevented: string[] | null;
          is_free: boolean;
        };
        Insert: {
          age_label: string;
          age_in_days: number;
          language: string;
          vaccines: string[];
          diseases_prevented?: string[] | null;
          is_free?: boolean;
        };
        Update: Partial<Database['public']['Tables']['vaccine_schedule']['Insert']>;
      };
      vaccine_history: {
        Row: {
          id: number;
          user_id: string;
          age_label: string;
          administered_at: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          age_label: string;
          administered_at: string;
          notes?: string | null;
        };
        Update: Partial<Database['public']['Tables']['vaccine_history']['Insert']>;
      };
      push_tokens: {
        Row: {
          id: number;
          user_id: string;
          token: string;
          platform: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          token: string;
          platform: string;
        };
        Update: Partial<Database['public']['Tables']['push_tokens']['Insert']>;
      };
      notifications_log: {
        Row: {
          id: number;
          user_id: string;
          type: string;
          sent_at: string;
        };
        Insert: {
          user_id: string;
          type: string;
          sent_at?: string;
        };
        Update: Partial<Database['public']['Tables']['notifications_log']['Insert']>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
