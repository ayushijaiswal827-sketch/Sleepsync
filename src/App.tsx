import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AlertCircle, Bell, CheckCircle2, RefreshCw, X } from 'lucide-react';
import {
  ApiRequestError,
  authApi,
  DEFAULT_PREFERENCES,
  sleepApi,
} from './api/sleepApi';
import { BrandedLoadingScreen } from './components/BrandedLoadingScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { LogSleepPage } from './pages/LogSleepPage';
import { PreferencesPage } from './pages/PreferencesPage';
import { SleepHistoryPage } from './pages/SleepHistoryPage';
import { WeeklyTrendsPage } from './pages/WeeklyTrendsPage';
import {
  AuthStatus,
  AuthUser,
  PageRoute,
  RuleBasedInsight,
  SleepLog,
  SleepLogInput,
  SleepPreferences,
  StorageStats,
  WeeklySummary,
} from './types/sleep';
import {
  computeWeeklySummary,
  formatClockTime,
  formatTargetHours,
  parseTimeToMinutes,
} from './utils/sleepCalculations';
import { generateRuleBasedInsights } from './utils/sleepInsights';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

const INITIAL_STORAGE_STATS: StorageStats = {
  recordCount: 0,
  estimatedBytes: 0,
  storageAvailable: true,
  usingSampleData: false,
  engine: 'sqlite',
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [activePage, setActivePage] = useState<PageRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<SleepLog[]>([]);
  const [preferences, setPreferences] =
    useState<SleepPreferences>(DEFAULT_PREFERENCES);
  const [storageStats, setStorageStats] = useState<StorageStats>(
    INITIAL_STORAGE_STATS
  );
  const [weeklySummary, setWeeklySummary] = useState<WeeklySummary>(() =>
    computeWeeklySummary([], DEFAULT_PREFERENCES.target_minutes, 7)
  );
  const [biweeklySummary, setBiweeklySummary] = useState<WeeklySummary>(() =>
    computeWeeklySummary([], DEFAULT_PREFERENCES.target_minutes, 14)
  );
  const [ruleInsights, setRuleInsights] = useState<RuleBasedInsight[]>(() =>
    generateRuleBasedInsights(
      [],
      computeWeeklySummary([], DEFAULT_PREFERENCES.target_minutes, 7),
      DEFAULT_PREFERENCES
    )
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);

  const [editingRecord, setEditingRecord] = useState<SleepLog | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const resetUserWorkspaceState = useCallback(() => {
    setRecords([]);
    setPreferences(DEFAULT_PREFERENCES);
    setStorageStats(INITIAL_STORAGE_STATS);
    setWeeklySummary(
      computeWeeklySummary([], DEFAULT_PREFERENCES.target_minutes, 7)
    );
    setBiweeklySummary(
      computeWeeklySummary([], DEFAULT_PREFERENCES.target_minutes, 14)
    );
    setRuleInsights(
      generateRuleBasedInsights(
        [],
        computeWeeklySummary([], DEFAULT_PREFERENCES.target_minutes, 7),
        DEFAULT_PREFERENCES
      )
    );
    setEditingRecord(null);
    setPrefillDate(null);
    setReminderDismissed(false);
    setBackendError(null);
  }, []);

  const handleUnauthorizedError = useCallback(
    async (err: unknown): Promise<boolean> => {
      if (err instanceof ApiRequestError && err.status === 401) {
        setCurrentUser(null);
        resetUserWorkspaceState();
        try {
          const status = await authApi.getAuthStatus();
          setAuthStatus(status);
        } catch {
          // ignore secondary status fetch error
        }
        showToast('Session expired. Please sign in again.', 'error');
        return true;
      }
      return false;
    },
    [resetUserWorkspaceState, showToast]
  );

  const refreshFromBackend = useCallback(async () => {
    try {
      setBackendError(null);
      const [logsPayload, prefsPayload, summary7, summary14, insights] =
        await Promise.all([
          sleepApi.listSleepLogs(),
          sleepApi.getPreferences(),
          sleepApi.getWeeklyAnalytics(7),
          sleepApi.getWeeklyAnalytics(14),
          sleepApi.getRuleBasedInsights(),
        ]);

      setRecords(logsPayload.records);
      setStorageStats(logsPayload.storageStats);
      setPreferences(prefsPayload);
      setWeeklySummary(summary7);
      setBiweeklySummary(summary14);
      setRuleInsights(insights);
    } catch (err) {
      if (await handleUnauthorizedError(err)) {
        return;
      }
      setBackendError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the local SQLite backend API.'
      );
      setStorageStats((prev) => ({ ...prev, storageAvailable: false }));
    } finally {
      setIsLoading(false);
    }
  }, [handleUnauthorizedError]);

  // Restore persistent session on initial load
  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      try {
        const [status, user] = await Promise.all([
          authApi.getAuthStatus(),
          authApi.getCurrentUser(),
        ]);
        if (!active) return;
        setAuthStatus(status);
        setCurrentUser(user);
        if (user) {
          setIsLoading(true);
        }
      } catch (err) {
        if (!active) return;
        setBackendError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to the authentication server.'
        );
      } finally {
        if (active) {
          setIsCheckingAuth(false);
        }
      }
    }
    void bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      void refreshFromBackend();
    }
  }, [currentUser, refreshFromBackend]);

  const handleAuthSuccess = (user: AuthUser, migratedRecordsCount: number) => {
    setIsLoading(true);
    setActivePage('dashboard');
    setCurrentUser(user);
    const firstName = user.name.trim().split(/\s+/)[0] || user.name;
    if (migratedRecordsCount > 0) {
      showToast(
        `Welcome, ${firstName}! Migrated ${migratedRecordsCount} existing sleep ${
          migratedRecordsCount === 1 ? 'record' : 'records'
        } to your account.`
      );
    } else {
      showToast(`Signed in as ${firstName}.`);
    }
  };

  const handleSignOut = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session state regardless of network hiccup
    }
    setCurrentUser(null);
    resetUserWorkspaceState();
    setActivePage('dashboard');
    try {
      const status = await authApi.getAuthStatus();
      setAuthStatus(status);
    } catch {
      // ignore
    }
    showToast('Signed out securely.');
  };

  const handleNavigate = (page: PageRoute, nextPrefillDate?: string) => {
    if (page !== 'log-sleep') {
      setEditingRecord(null);
      setPrefillDate(null);
    } else {
      if (nextPrefillDate) {
        setEditingRecord(null);
        setPrefillDate(nextPrefillDate);
      } else if (!editingRecord) {
        setPrefillDate(null);
      }
    }
    setActivePage(page);
  };

  const handleStartEditRecord = (record: SleepLog) => {
    setEditingRecord(record);
    setPrefillDate(null);
    setActivePage('log-sleep');
  };

  const handleSaveRecord = async (
    input: SleepLogInput,
    existingId?: string
  ): Promise<boolean> => {
    try {
      setIsMutating(true);
      if (existingId) {
        await sleepApi.updateSleepLog(existingId, input);
        showToast('Sleep record updated in SQLite.');
      } else {
        await sleepApi.createSleepLog(input);
        showToast('Sleep record saved to SQLite.');
      }
      setEditingRecord(null);
      setPrefillDate(null);
      await refreshFromBackend();
      return true;
    } catch (err) {
      if (await handleUnauthorizedError(err)) return false;
      showToast(
        err instanceof Error ? err.message : 'Unable to save sleep record.',
        'error'
      );
      return false;
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    try {
      setIsMutating(true);
      await sleepApi.deleteSleepLog(id);
      if (editingRecord?.id === id) {
        setEditingRecord(null);
      }
      await refreshFromBackend();
      showToast('Sleep record deleted from SQLite.');
    } catch (err) {
      if (await handleUnauthorizedError(err)) return;
      showToast(
        err instanceof Error ? err.message : 'Unable to delete record.',
        'error'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleClearAllRecords = async () => {
    try {
      setIsMutating(true);
      await sleepApi.clearAllSleepLogs();
      setEditingRecord(null);
      await refreshFromBackend();
      showToast('All sleep records cleared from SQLite.');
    } catch (err) {
      if (await handleUnauthorizedError(err)) return;
      showToast(
        err instanceof Error ? err.message : 'Unable to clear records.',
        'error'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleLoadSampleData = async () => {
    try {
      setIsMutating(true);
      await sleepApi.loadSampleData();
      setEditingRecord(null);
      await refreshFromBackend();
      showToast('10-day sample dataset loaded into your account.');
    } catch (err) {
      if (await handleUnauthorizedError(err)) return;
      showToast(
        err instanceof Error ? err.message : 'Unable to load sample data.',
        'error'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSavePreferences = async (nextPrefs: SleepPreferences) => {
    try {
      setIsMutating(true);
      await sleepApi.savePreferences(nextPrefs);
      setReminderDismissed(false);
      await refreshFromBackend();
      showToast('Preferences saved to SQLite.');
    } catch (err) {
      if (await handleUnauthorizedError(err)) return;
      showToast(
        err instanceof Error ? err.message : 'Unable to save preferences.',
        'error'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const isWithinReminderWindow = useMemo(() => {
    if (!preferences.reminder_enabled || reminderDismissed) return false;
    const remMins = parseTimeToMinutes(preferences.reminder_time);
    if (remMins === null) return false;
    let delta = nowMinutes - remMins;
    if (delta < -720) delta += 1440;
    if (delta > 720) delta -= 1440;
    return delta >= -30 && delta <= 90;
  }, [
    preferences.reminder_enabled,
    preferences.reminder_time,
    nowMinutes,
    reminderDismissed,
  ]);

  if (isCheckingAuth) {
    return (
      <MotionConfig reducedMotion="user">
        <BrandedLoadingScreen message="Restoring your SleepSync session..." />
      </MotionConfig>
    );
  }

  if (!currentUser) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthPage authStatus={authStatus} onAuthSuccess={handleAuthSuccess} />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="glass-card fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-2xl border-[#7DD3FC]/35 bg-[#161C38]/95 px-4 py-3 text-sm text-[#FFF8F0] shadow-[0_14px_34px_rgba(14,19,40,0.75),0_0_24px_rgba(169,149,255,0.22)]"
          >
            {toast.type === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#67E8F9]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[#FB7185]"
                aria-hidden="true"
              />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="sleepsync-canvas min-h-screen text-[#F5F3FF]">
        <Sidebar
          user={currentUser}
          activePage={activePage}
          onNavigate={(page) => handleNavigate(page)}
          onSignOut={() => void handleSignOut()}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          recordCount={records.length}
          preferences={preferences}
        />

        <div className="flex min-h-screen flex-col lg:pl-[264px]">
          <TopBar
            user={currentUser}
            activePage={activePage}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onNavigate={(page) => handleNavigate(page)}
            isEditingRecord={Boolean(editingRecord)}
          />

          <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {/* Backend Connection Error Warning */}
            {backendError && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FB7185]/40 bg-[#FB7185]/12 px-5 py-3.5 text-sm text-[#FECDD3]">
                <div className="flex items-center gap-3">
                  <AlertCircle
                    className="h-4 w-4 shrink-0 text-[#FB7185]"
                    aria-hidden="true"
                  />
                  <span>
                    Unable to connect to the local SleepSync API ({backendError}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshFromBackend()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5F3FF]/15 bg-[#191D38] px-3 py-1.5 text-xs font-medium text-[#F5F3FF] hover:border-[#A995FF]/40"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}

            {/* Local Bedtime Reminder Banner (when inside scheduled window) */}
            {isWithinReminderWindow && (
              <div className="glass-card card-tint-peach mb-6 flex items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-sm text-[#FFF8F0]">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FDBA74]/18 text-[#FDBA74]">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    Bedtime reminder: Wind-down scheduled for{' '}
                    <strong className="font-mono text-[#FDBA74]">
                      {formatClockTime(preferences.reminder_time)}
                    </strong>{' '}
                    to meet your {formatTargetHours(preferences.target_minutes)}h
                    sleep goal.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReminderDismissed(true)}
                  aria-label="Dismiss reminder"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#B0B5CC] hover:bg-[#191D38] hover:text-[#FFF8F0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Active Page View */}
            {isLoading ? (
              <div className="space-y-6">
                <div className="glass-card h-64 animate-pulse rounded-2xl p-8" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((slot) => (
                    <div
                      key={slot}
                      className="glass-card h-28 animate-pulse rounded-2xl p-5"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <>
                {activePage === 'dashboard' && (
                  <DashboardPage
                    user={currentUser}
                    records={records}
                    summary={weeklySummary}
                    preferences={preferences}
                    insights={ruleInsights}
                    usingSampleData={storageStats.usingSampleData}
                    onNavigate={handleNavigate}
                    onEditRecord={handleStartEditRecord}
                    onClearSampleData={() => void handleClearAllRecords()}
                    onLoadSampleData={() => void handleLoadSampleData()}
                  />
                )}

                {activePage === 'log-sleep' && (
                  <LogSleepPage
                    records={records}
                    preferences={preferences}
                    editingRecord={editingRecord}
                    prefillDate={prefillDate}
                    isSaving={isMutating}
                    onSaveRecord={handleSaveRecord}
                    onNavigate={handleNavigate}
                    onCancelEdit={() => {
                      setEditingRecord(null);
                      setActivePage('history');
                    }}
                    onSelectExistingForEdit={handleStartEditRecord}
                  />
                )}

                {activePage === 'history' && (
                  <SleepHistoryPage
                    records={records}
                    preferences={preferences}
                    onEditRecord={handleStartEditRecord}
                    onDeleteRecord={(id) => void handleDeleteRecord(id)}
                    onClearAllRecords={() => void handleClearAllRecords()}
                    onLoadSampleData={() => void handleLoadSampleData()}
                    onNavigate={(page) => handleNavigate(page)}
                  />
                )}

                {activePage === 'trends' && (
                  <WeeklyTrendsPage
                    records={records}
                    preferences={preferences}
                    summary7={weeklySummary}
                    summary14={biweeklySummary}
                    onNavigate={handleNavigate}
                    onEditRecord={handleStartEditRecord}
                  />
                )}

                {activePage === 'preferences' && (
                  <PreferencesPage
                    user={currentUser}
                    preferences={preferences}
                    storageStats={storageStats}
                    onSavePreferences={(prefs) =>
                      void handleSavePreferences(prefs)
                    }
                    onLoadSampleData={() => void handleLoadSampleData()}
                    onClearAllRecords={() => void handleClearAllRecords()}
                    onSignOut={() => void handleSignOut()}
                  />
                )}
              </>
            )}
          </main>
        </div>

        {/* Inline Feedback Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="glass-card fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-2xl border-[#7DD3FC]/35 bg-[#161C38]/95 px-4 py-3 text-sm text-[#FFF8F0] shadow-[0_14px_34px_rgba(14,19,40,0.75),0_0_24px_rgba(249,168,212,0.22)]"
          >
            {toast.type === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#67E8F9]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[#FB7185]"
                aria-hidden="true"
              />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
