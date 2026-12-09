import {
  SleepLog,
  SleepLogInput,
  SleepPreferences,
  SleepQuality,
  StorageStats,
} from '../types/sleep';
import {
  addDaysToDateString,
  buildBedAndWakeTimestamps,
  getLocalDateString,
} from '../utils/sleepCalculations';

/**
 * Modular Storage Adapter Interface
 * ---------------------------------
 * Separating storage operations behind this interface allows the application
 * to swap browser Local Storage for IndexedDB, SQLite, or a REST backend later
 * without changing any React UI components.
 */
export interface SleepStorageAdapter {
  getRecords(): SleepLog[];
  saveRecord(input: SleepLogInput): SleepLog;
  updateRecord(id: string, input: SleepLogInput): SleepLog;
  deleteRecord(id: string): void;
  clearAllRecords(): void;
  loadSampleData(): SleepLog[];
  getPreferences(): SleepPreferences;
  savePreferences(prefs: SleepPreferences): SleepPreferences;
  getStorageStats(): StorageStats;
}

export const DEFAULT_LOCAL_USER_ID = 'local_user_1';

const STORAGE_KEYS = {
  RECORDS: 'sleep_habit_tracker_records_v1',
  PREFERENCES: 'sleep_habit_tracker_prefs_v1',
  INITIALIZED: 'sleep_habit_tracker_initialized_v1',
  SAMPLE_ACTIVE: 'sleep_habit_tracker_sample_active_v1',
} as const;

export const DEFAULT_PREFERENCES: SleepPreferences = {
  user_id: DEFAULT_LOCAL_USER_ID,
  target_minutes: 480, // 8.0 hours
  reminder_time: '22:30',
  reminder_enabled: true,
  profile_role: 'Student',
};

function generateRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeQuality(value: unknown): SleepQuality {
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) {
    return value;
  }
  const num = Number(value);
  if (num >= 1 && num <= 5) {
    return Math.round(num) as SleepQuality;
  }
  return 3;
}

/**
 * Safely migrates a legacy SleepRecord ({ id, date, bedtime, wakeupTime, notes })
 * or validates a current SleepLog ({ id, user_id, bed_at, wake_at, quality, note }).
 */
function migrateRecordItem(
  raw: unknown
): { log: SleepLog; migrated: boolean } | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || !obj.id) return null;

  // Already in target schema (bed_at + wake_at)
  if (typeof obj.bed_at === 'string' && typeof obj.wake_at === 'string') {
    const hasExactKeys =
      typeof obj.user_id === 'string' &&
      typeof obj.note === 'string' &&
      !('bedtime' in obj) &&
      !('notes' in obj);

    const log: SleepLog = {
      id: obj.id,
      user_id:
        typeof obj.user_id === 'string' && obj.user_id
          ? obj.user_id
          : DEFAULT_LOCAL_USER_ID,
      bed_at: obj.bed_at,
      wake_at: obj.wake_at,
      quality: normalizeQuality(obj.quality),
      note:
        typeof obj.note === 'string'
          ? obj.note
          : typeof obj.notes === 'string'
            ? obj.notes
            : '',
    };

    return { log, migrated: !hasExactKeys };
  }

  // Legacy schema migration: { id, date, bedtime, wakeupTime, quality, notes }
  if (
    typeof obj.date === 'string' &&
    typeof obj.bedtime === 'string' &&
    typeof obj.wakeupTime === 'string'
  ) {
    const { bed_at, wake_at } = buildBedAndWakeTimestamps(
      obj.date,
      obj.bedtime,
      obj.wakeupTime
    );

    const log: SleepLog = {
      id: obj.id,
      user_id:
        typeof obj.user_id === 'string' && obj.user_id
          ? obj.user_id
          : DEFAULT_LOCAL_USER_ID,
      bed_at,
      wake_at,
      quality: normalizeQuality(obj.quality),
      note:
        typeof obj.note === 'string'
          ? obj.note
          : typeof obj.notes === 'string'
            ? obj.notes
            : '',
    };

    return { log, migrated: true };
  }

  return null;
}

/**
 * Safely migrates legacy preferences ({ targetHours, reminderTime, reminderEnabled, profileRole })
 * to exact schema ({ user_id, target_minutes, reminder_time, ... }).
 */
function migratePreferencesObject(raw: unknown): {
  prefs: SleepPreferences;
  migrated: boolean;
} {
  if (!raw || typeof raw !== 'object') {
    return { prefs: DEFAULT_PREFERENCES, migrated: false };
  }

  const obj = raw as Record<string, unknown>;
  const hasLegacyKeys =
    'targetHours' in obj ||
    'reminderTime' in obj ||
    'reminderEnabled' in obj ||
    'profileRole' in obj ||
    typeof obj.user_id !== 'string' ||
    typeof obj.target_minutes !== 'number';

  let targetMinutes = DEFAULT_PREFERENCES.target_minutes;
  if (
    typeof obj.target_minutes === 'number' &&
    obj.target_minutes >= 240 &&
    obj.target_minutes <= 720
  ) {
    targetMinutes = Math.round(obj.target_minutes);
  } else if (
    typeof obj.targetHours === 'number' &&
    obj.targetHours >= 4 &&
    obj.targetHours <= 12
  ) {
    targetMinutes = Math.round(obj.targetHours * 60);
  }

  let reminderTime = DEFAULT_PREFERENCES.reminder_time;
  if (
    typeof obj.reminder_time === 'string' &&
    /^\d{2}:\d{2}$/.test(obj.reminder_time)
  ) {
    reminderTime = obj.reminder_time;
  } else if (
    typeof obj.reminderTime === 'string' &&
    /^\d{2}:\d{2}$/.test(obj.reminderTime)
  ) {
    reminderTime = obj.reminderTime;
  }

  const reminderEnabled =
    typeof obj.reminder_enabled === 'boolean'
      ? obj.reminder_enabled
      : typeof obj.reminderEnabled === 'boolean'
        ? obj.reminderEnabled
        : DEFAULT_PREFERENCES.reminder_enabled;

  const profileRole =
    obj.profile_role === 'Adult' || obj.profile_role === 'Student'
      ? obj.profile_role
      : obj.profileRole === 'Adult' || obj.profileRole === 'Student'
        ? obj.profileRole
        : DEFAULT_PREFERENCES.profile_role;

  const userId =
    typeof obj.user_id === 'string' && obj.user_id
      ? obj.user_id
      : DEFAULT_LOCAL_USER_ID;

  return {
    prefs: {
      user_id: userId,
      target_minutes: targetMinutes,
      reminder_time: reminderTime,
      reminder_enabled: reminderEnabled,
      profile_role: profileRole,
    },
    migrated: hasLegacyKeys,
  };
}

/**
 * Generates 10 days of realistic sample sleep logs ending today
 * using the exact sleep_logs(id, user_id, bed_at, wake_at, quality, note) schema.
 */
export function buildSampleSleepRecords(): SleepLog[] {
  const today = getLocalDateString();

  const template: Array<{
    daysAgo: number;
    bedtime: string;
    wakeupTime: string;
    quality: SleepQuality;
    note: string;
  }> = [
    {
      daysAgo: 0,
      bedtime: '23:15',
      wakeupTime: '07:10',
      quality: 4,
      note: 'Finished algorithms assignment by 10:30 PM, read before bed.',
    },
    {
      daysAgo: 1,
      bedtime: '22:50',
      wakeupTime: '06:55',
      quality: 5,
      note: 'Consistent wind-down routine, felt refreshed in morning lecture.',
    },
    {
      daysAgo: 2,
      bedtime: '00:25',
      wakeupTime: '06:45',
      quality: 3,
      note: 'Late group project call; slightly groggy at wake-up.',
    },
    {
      daysAgo: 3,
      bedtime: '23:30',
      wakeupTime: '07:30',
      quality: 4,
      note: 'Solid 8 hours after evening walk.',
    },
    {
      daysAgo: 4,
      bedtime: '23:05',
      wakeupTime: '07:00',
      quality: 5,
      note: 'No screens 30 mins before sleep.',
    },
    {
      daysAgo: 5,
      bedtime: '01:10',
      wakeupTime: '06:50',
      quality: 2,
      note: 'Stayed up late studying for quiz and drank afternoon coffee.',
    },
    {
      daysAgo: 6,
      bedtime: '23:40',
      wakeupTime: '07:20',
      quality: 4,
      note: 'Recovered well with steady bedtime.',
    },
    {
      daysAgo: 7,
      bedtime: '22:45',
      wakeupTime: '06:50',
      quality: 5,
      note: 'Weekend rest and early morning sunlight.',
    },
    {
      daysAgo: 8,
      bedtime: '00:15',
      wakeupTime: '08:15',
      quality: 4,
      note: 'Slept in slightly on weekend; total 8 hours.',
    },
    {
      daysAgo: 9,
      bedtime: '23:50',
      wakeupTime: '06:40',
      quality: 3,
      note: 'Busy weekday schedule, shorter sleep window.',
    },
  ];

  return template.map((item, idx) => {
    const wakeDate = addDaysToDateString(today, -item.daysAgo);
    const { bed_at, wake_at } = buildBedAndWakeTimestamps(
      wakeDate,
      item.bedtime,
      item.wakeupTime
    );
    return {
      id: `sample_sleep_${idx + 1}`,
      user_id: DEFAULT_LOCAL_USER_ID,
      bed_at,
      wake_at,
      quality: item.quality,
      note: item.note,
    };
  });
}

/**
 * Local Storage Implementation of SleepStorageAdapter
 */
class LocalStorageSleepAdapter implements SleepStorageAdapter {
  private isStorageAvailable(): boolean {
    try {
      const testKey = '__sleep_storage_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  private ensureInitialized(): void {
    if (!this.isStorageAvailable()) return;
    const alreadyInit = window.localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!alreadyInit) {
      const samples = buildSampleSleepRecords();
      window.localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(samples));
      window.localStorage.setItem(
        STORAGE_KEYS.PREFERENCES,
        JSON.stringify(DEFAULT_PREFERENCES)
      );
      window.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      window.localStorage.setItem(STORAGE_KEYS.SAMPLE_ACTIVE, 'true');
    }
  }

  getRecords(): SleepLog[] {
    if (!this.isStorageAvailable()) return [];
    this.ensureInitialized();

    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.RECORDS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      let needsRewrite = false;
      const logs: SleepLog[] = [];

      for (const item of parsed) {
        const result = migrateRecordItem(item);
        if (result) {
          logs.push(result.log);
          if (result.migrated) {
            needsRewrite = true;
          }
        } else {
          needsRewrite = true;
        }
      }

      logs.sort((a, b) => b.wake_at.localeCompare(a.wake_at));

      // Persist migrated schema in-place safely without losing existing data
      if (needsRewrite) {
        this.writeRecords(logs);
      }

      return logs;
    } catch {
      return [];
    }
  }

  private writeRecords(records: SleepLog[], sampleActive?: boolean): void {
    if (!this.isStorageAvailable()) {
      throw new Error('Browser Local Storage is unavailable or full.');
    }
    window.localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    window.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    if (typeof sampleActive === 'boolean') {
      window.localStorage.setItem(
        STORAGE_KEYS.SAMPLE_ACTIVE,
        sampleActive ? 'true' : 'false'
      );
    }
  }

  saveRecord(input: SleepLogInput): SleepLog {
    const existing = this.getRecords();
    const prefs = this.getPreferences();

    const newLog: SleepLog = {
      id: generateRecordId(),
      user_id: prefs.user_id || DEFAULT_LOCAL_USER_ID,
      bed_at: input.bed_at,
      wake_at: input.wake_at,
      quality: input.quality,
      note: input.note.trim(),
    };

    const updatedList = [newLog, ...existing].sort((a, b) =>
      b.wake_at.localeCompare(a.wake_at)
    );
    this.writeRecords(updatedList);
    return newLog;
  }

  updateRecord(id: string, input: SleepLogInput): SleepLog {
    const existing = this.getRecords();
    const targetIndex = existing.findIndex((r) => r.id === id);
    if (targetIndex === -1) {
      throw new Error('Record could not be found in Local Storage.');
    }

    const updatedLog: SleepLog = {
      id: existing[targetIndex].id,
      user_id: existing[targetIndex].user_id || DEFAULT_LOCAL_USER_ID,
      bed_at: input.bed_at,
      wake_at: input.wake_at,
      quality: input.quality,
      note: input.note.trim(),
    };

    const nextRecords = [...existing];
    nextRecords[targetIndex] = updatedLog;
    nextRecords.sort((a, b) => b.wake_at.localeCompare(a.wake_at));
    this.writeRecords(nextRecords);
    return updatedLog;
  }

  deleteRecord(id: string): void {
    const existing = this.getRecords();
    const filtered = existing.filter((r) => r.id !== id);
    this.writeRecords(filtered, filtered.length === 0 ? false : undefined);
  }

  clearAllRecords(): void {
    this.writeRecords([], false);
  }

  loadSampleData(): SleepLog[] {
    const samples = buildSampleSleepRecords();
    this.writeRecords(samples, true);
    return samples;
  }

  getPreferences(): SleepPreferences {
    if (!this.isStorageAvailable()) return DEFAULT_PREFERENCES;
    this.ensureInitialized();

    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.PREFERENCES);
      if (!raw) return DEFAULT_PREFERENCES;
      const parsed = JSON.parse(raw);
      const { prefs, migrated } = migratePreferencesObject(parsed);

      // Persist migrated preferences schema in-place safely
      if (migrated) {
        window.localStorage.setItem(
          STORAGE_KEYS.PREFERENCES,
          JSON.stringify(prefs)
        );
      }

      return prefs;
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  savePreferences(prefs: SleepPreferences): SleepPreferences {
    if (!this.isStorageAvailable()) {
      throw new Error('Browser Local Storage is unavailable.');
    }
    const normalized: SleepPreferences = {
      user_id: prefs.user_id || DEFAULT_LOCAL_USER_ID,
      target_minutes: Math.round(prefs.target_minutes),
      reminder_time: prefs.reminder_time,
      reminder_enabled: prefs.reminder_enabled,
      profile_role: prefs.profile_role,
    };
    window.localStorage.setItem(
      STORAGE_KEYS.PREFERENCES,
      JSON.stringify(normalized)
    );
    window.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    return normalized;
  }

  getStorageStats(): StorageStats {
    const storageAvailable = this.isStorageAvailable();
    if (!storageAvailable) {
      return {
        recordCount: 0,
        estimatedBytes: 0,
        storageAvailable: false,
        usingSampleData: false,
      };
    }

    const recordsRaw = window.localStorage.getItem(STORAGE_KEYS.RECORDS) ?? '';
    const prefsRaw = window.localStorage.getItem(STORAGE_KEYS.PREFERENCES) ?? '';
    const sampleFlag =
      window.localStorage.getItem(STORAGE_KEYS.SAMPLE_ACTIVE) === 'true';

    return {
      recordCount: this.getRecords().length,
      estimatedBytes: new Blob([recordsRaw, prefsRaw]).size,
      storageAvailable: true,
      usingSampleData: sampleFlag,
    };
  }
}

export const sleepStorage: SleepStorageAdapter = new LocalStorageSleepAdapter();
