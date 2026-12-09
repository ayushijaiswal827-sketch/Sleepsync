export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export type AuthMode = 'login' | 'signup';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  created_at: string;
}

export interface AuthStatus {
  hasUsers: boolean;
  legacyRecordCount: number;
}

export type PageRoute =
  | 'dashboard'
  | 'log-sleep'
  | 'history'
  | 'trends'
  | 'preferences';

/**
 * Assignment Sleep Log Schema:
 * sleep_logs(id, user_id, bed_at, wake_at, quality, note)
 */
export interface SleepLog {
  id: string;
  user_id: string;
  /** Local ISO-8601 datetime string, e.g. "2026-12-07T23:00:00" */
  bed_at: string;
  /** Local ISO-8601 datetime string, e.g. "2026-12-08T07:00:00" */
  wake_at: string;
  /** Self-reported sleep quality from 1 (Poor) to 5 (Restful) */
  quality: SleepQuality;
  /** Optional note (caffeine, late study, exercise, etc.) */
  note: string;
  /** Server-calculated duration in minutes (computed from bed_at and wake_at) */
  duration_minutes?: number;
}

export interface SleepLogInput {
  bed_at: string;
  wake_at: string;
  quality: SleepQuality;
  note: string;
}

export interface SleepFormInput {
  date: string;
  bedtime: string;
  wakeupTime: string;
  quality: SleepQuality;
  note: string;
}

/**
 * Assignment Preferences Schema:
 * preferences(user_id, target_minutes, reminder_time)
 * plus UI routine flags preserved across upgrades.
 */
export interface SleepPreferences {
  user_id: string;
  /** Target nightly sleep goal in minutes (e.g. 480 = 8 hours) */
  target_minutes: number;
  /** Preferred bedtime reminder in 24-hour HH:MM format (e.g. "22:30") */
  reminder_time: string;
  /** Whether the local in-app bedtime reminder banner is enabled */
  reminder_enabled: boolean;
  /** User profile label for personalizing dashboard greeting ("Student" | "Adult") */
  profile_role: 'Student' | 'Adult';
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
  latestRecord: SleepLog | null;
  todayRecord: SleepLog | null;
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

export interface StorageStats {
  recordCount: number;
  estimatedBytes: number;
  storageAvailable: boolean;
  usingSampleData: boolean;
  engine?: 'sqlite' | 'localStorage';
}

