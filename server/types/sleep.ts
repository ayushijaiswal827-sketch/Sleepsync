export type SleepQuality = 1 | 2 | 3 | 4 | 5;
export type ProfileRole = 'Student' | 'Adult';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  initials: string;
  created_at: string;
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/**
 * Exact SQLite `sleep_logs` table row shape:
 * id, user_id, bed_at, wake_at, quality, note
 */
export interface SleepLogRow {
  id: string;
  user_id: string;
  bed_at: string;
  wake_at: string;
  quality: SleepQuality;
  note: string;
}

/**
 * API response representation of a sleep log, including computed `duration_minutes`
 * calculated cleanly from `bed_at` and `wake_at` in the service layer.
 */
export interface SleepLogDTO extends SleepLogRow {
  duration_minutes: number;
}

export interface CreateSleepLogInput {
  user_id: string;
  bed_at: string;
  wake_at: string;
  quality: SleepQuality;
  note: string;
}

export interface UpdateSleepLogInput {
  bed_at?: string;
  wake_at?: string;
  quality?: SleepQuality;
  note?: string;
}

/**
 * SQLite `preferences` table row shape:
 * user_id, target_minutes, reminder_time (+ routine preferences)
 */
export interface PreferencesDTO {
  user_id: string;
  target_minutes: number;
  reminder_time: string;
  reminder_enabled: boolean;
  profile_role: ProfileRole;
}

export interface UpsertPreferencesInput {
  user_id: string;
  target_minutes: number;
  reminder_time: string;
  reminder_enabled: boolean;
  profile_role: ProfileRole;
}

export interface DailyChartPoint {
  date: string;
  shortDay: string;
  shortDate: string;
  durationMinutes: number | null;
  durationHours: number | null;
  bedtime: string | null;
  wakeupTime: string | null;
  quality: SleepQuality | null;
  meetsGoal: boolean;
  recordId: string | null;
}

export interface WeeklySummary {
  latestRecord: SleepLogDTO | null;
  todayRecord: SleepLogDTO | null;
  averageDurationMinutes: number | null;
  averageQuality: number | null;
  daysLogged: number;
  daysMeetingGoal: number;
  consistencyScore: number | null;
  bedtimeVarianceMinutes: number | null;
  durationVarianceMinutes: number | null;
  averageBedtimeFormatted: string | null;
  averageWakeupFormatted: string | null;
  chartPoints: DailyChartPoint[];
}

export type InsightSeverity = 'positive' | 'caution' | 'attention' | 'neutral';

export interface RuleBasedInsight {
  id: string;
  title: string;
  message: string;
  ruleApplied: string;
  severity: InsightSeverity;
}

export interface InsightsResponse {
  insights: RuleBasedInsight[];
  meta: {
    generated_by: 'deterministic-rules';
    is_ai: false;
    is_medical_advice: false;
    disclaimer: string;
  };
}
