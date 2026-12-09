import {
  AuthStatus,
  AuthUser,
  RuleBasedInsight,
  SleepLog,
  SleepLogInput,
  SleepPreferences,
  StorageStats,
  WeeklySummary,
} from '../types/sleep';

export const DEFAULT_PREFERENCES: SleepPreferences = {
  user_id: '',
  target_minutes: 480,
  reminder_time: '22:30',
  reminder_enabled: true,
  profile_role: 'Student',
};

interface ApiErrorPayload {
  error?: string;
  details?: Record<string, string>;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(status: number, message: string, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'SleepSync-SPA',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errPayload = (parsed ?? {}) as ApiErrorPayload;
    const firstDetail = errPayload.details
      ? Object.values(errPayload.details)[0]
      : undefined;
    throw new ApiRequestError(
      response.status,
      firstDetail ||
        errPayload.error ||
        `Request failed with status ${response.status}`,
      errPayload.details
    );
  }

  return parsed as T;
}

export interface ListSleepLogsResponse {
  records: SleepLog[];
  count: number;
  storage: {
    engine: 'sqlite';
    sizeBytes: number;
    usingSampleData: boolean;
  };
}

export interface WeeklyAnalyticsResponse {
  windowDays: 7 | 14;
  target_minutes: number;
  summary: WeeklySummary;
}

export interface RuleInsightsResponse {
  insights: RuleBasedInsight[];
  meta: {
    generated_by: 'deterministic-rules';
    is_ai: false;
    is_medical_advice: false;
    disclaimer: string;
  };
}

export const authApi = {
  async getAuthStatus(): Promise<AuthStatus> {
    return requestJson<AuthStatus>('/api/auth/status');
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const res = await requestJson<{ user: AuthUser }>('/api/auth/me');
      return res.user;
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        return null;
      }
      throw err;
    }
  },

  async signup(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ user: AuthUser; migratedRecordsCount: number }> {
    return requestJson<{ user: AuthUser; migratedRecordsCount: number }>(
      '/api/auth/signup',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: AuthUser }> {
    return requestJson<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async logout(): Promise<void> {
    await requestJson<{ signedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  },
};

export const sleepApi = {
  async listSleepLogs(): Promise<{
    records: SleepLog[];
    storageStats: StorageStats;
  }> {
    const data = await requestJson<ListSleepLogsResponse>('/api/sleep-logs');
    return {
      records: data.records,
      storageStats: {
        recordCount: data.count,
        estimatedBytes: data.storage.sizeBytes,
        storageAvailable: true,
        usingSampleData: data.storage.usingSampleData,
        engine: 'sqlite',
      },
    };
  },

  async getSleepLog(id: string): Promise<SleepLog> {
    return requestJson<SleepLog>(
      `/api/sleep-logs/${encodeURIComponent(id)}`
    );
  },

  async createSleepLog(input: SleepLogInput): Promise<SleepLog> {
    return requestJson<SleepLog>('/api/sleep-logs', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateSleepLog(id: string, input: SleepLogInput): Promise<SleepLog> {
    return requestJson<SleepLog>(
      `/api/sleep-logs/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(input),
      }
    );
  },

  async deleteSleepLog(id: string): Promise<void> {
    await requestJson<{ deleted: boolean; id: string }>(
      `/api/sleep-logs/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  async clearAllSleepLogs(): Promise<void> {
    await requestJson<{ cleared: boolean; deletedCount: number }>(
      '/api/sleep-logs',
      { method: 'DELETE' }
    );
  },

  async loadSampleData(): Promise<SleepLog[]> {
    const res = await requestJson<{ records: SleepLog[] }>(
      '/api/sleep-logs/sample',
      {
        method: 'POST',
      }
    );
    return res.records;
  },

  async getPreferences(): Promise<SleepPreferences> {
    return requestJson<SleepPreferences>('/api/preferences');
  },

  async savePreferences(
    prefs: SleepPreferences
  ): Promise<SleepPreferences> {
    return requestJson<SleepPreferences>('/api/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  },

  async getWeeklyAnalytics(days: 7 | 14 = 7): Promise<WeeklySummary> {
    const res = await requestJson<WeeklyAnalyticsResponse>(
      `/api/sleep-logs/analytics?days=${days}`
    );
    return res.summary;
  },

  async getRuleBasedInsights(): Promise<RuleBasedInsight[]> {
    const res = await requestJson<RuleInsightsResponse>(
      '/api/sleep-logs/insights'
    );
    return res.insights;
  },
};
