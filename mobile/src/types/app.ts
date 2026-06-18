export type Language = 'en' | 'yo' | 'ig' | 'ha';

export type UserStatus = 'pregnant' | 'delivered';

export interface UserProfile {
  id: string;
  email: string;
  language: Language;
  status: UserStatus;
  due_date: string | null;
  baby_dob: string | null;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface PregnancyContent {
  id: number;
  week: number;
  language: Language;
  baby_development: string;
  mother_actions: string;
  nutrition_tip: string | null;
  exercise_tip: string | null;
  common_symptoms: string | null;
}

export interface DangerSign {
  id: number;
  category: 'pregnancy' | 'labour' | 'postpartum' | 'newborn';
  language: Language;
  sign: string;
  action: string;
}

export interface AntenatalContact {
  id: number;
  contact_number: number;
  gestational_week: number;
  language: Language;
  what_happens: string;
  tests_due: string | null;
}

export interface VaccineScheduleEntry {
  id: number;
  age_label: string;
  age_in_days: number;
  language: Language;
  vaccines: string[];
  diseases_prevented: string[] | null;
  is_free: boolean;
  side_effects: string | null;
  when_to_seek_care: string | null;
}

export interface BabyMilestone {
  id: number;
  age_in_months: number;
  language: Language;
  motor_skills: string;
  social_skills: string;
  communication: string;
  what_to_do: string;
  red_flags: string | null;
}

export type HealthContentCategory =
  | 'breastfeeding'
  | 'newborn_care'
  | 'postpartum_recovery'
  | 'labour'
  | 'complementary_feeding'
  | 'family_planning'
  | 'traditional_practices'
  | 'malaria_prevention'
  | 'nutrition'
  | 'birth_preparedness';

export interface HealthContent {
  id: number;
  category: HealthContentCategory;
  subcategory: string;
  language: Language;
  title: string;
  body: string;
  sort_order: number;
}

export interface PostnatalScheduleEntry {
  id: number;
  visit_number: number;
  timing: string;
  timing_in_hours: number;
  language: Language;
  what_happens: string;
  checks_done: string | null;
}

export interface PostnatalHistoryEntry {
  id: number;
  user_id: string;
  visit_number: number;
  attended_at: string;
  notes: string | null;
  created_at: string;
}

export interface VaccineHistoryEntry {
  id: number;
  user_id: string;
  age_label: string;
  administered_at: string;
  notes: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const LANGUAGES: { code: Language; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'yo', label: 'Yoruba', nativeLabel: 'Yorùbá' },
  { code: 'ig', label: 'Igbo', nativeLabel: 'Igbo' },
  { code: 'ha', label: 'Hausa', nativeLabel: 'Hausa' },
];
