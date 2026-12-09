import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  CheckCircle2,
  Database,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DEFAULT_PREFERENCES } from '../api/sleepApi';
import { OwlieMascot } from '../components/OwlieMascot';
import { AuthUser, SleepPreferences, StorageStats } from '../types/sleep';
import { formatClockTime, formatTargetHours } from '../utils/sleepCalculations';

interface PreferencesPageProps {
  user: AuthUser;
  preferences: SleepPreferences;
  storageStats: StorageStats;
  onSavePreferences: (prefs: SleepPreferences) => void;
  onLoadSampleData: () => void;
  onClearAllRecords: () => void;
  onSignOut: () => void;
}

export function PreferencesPage({
  user,
  preferences,
  storageStats,
  onSavePreferences,
  onLoadSampleData,
  onClearAllRecords,
  onSignOut,
}: PreferencesPageProps) {
  const [targetMinutes, setTargetMinutes] = useState<number>(
    preferences.target_minutes
  );
  const [reminderTime, setReminderTime] = useState<string>(
    preferences.reminder_time
  );
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    preferences.reminder_enabled
  );
  const [profileRole, setProfileRole] = useState<'Student' | 'Adult'>(
    preferences.profile_role
  );
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notificationNote, setNotificationNote] = useState<string | null>(null);

  useEffect(() => {
    setTargetMinutes(preferences.target_minutes);
    setReminderTime(preferences.reminder_time);
    setReminderEnabled(preferences.reminder_enabled);
    setProfileRole(preferences.profile_role);
  }, [
    preferences.target_minutes,
    preferences.reminder_time,
    preferences.reminder_enabled,
    preferences.profile_role,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences({
      user_id: preferences.user_id,
      target_minutes: targetMinutes,
      reminder_time: reminderTime,
      reminder_enabled: reminderEnabled,
      profile_role: profileRole,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleResetDefaults = () => {
    setTargetMinutes(DEFAULT_PREFERENCES.target_minutes);
    setReminderTime(DEFAULT_PREFERENCES.reminder_time);
    setReminderEnabled(DEFAULT_PREFERENCES.reminder_enabled);
    setProfileRole(DEFAULT_PREFERENCES.profile_role);
    onSavePreferences({
      ...DEFAULT_PREFERENCES,
      user_id: preferences.user_id,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleTestBrowserReminder = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationNote(
        'Browser Notifications API is not supported in this browser. The in-app reminder banner remains active.'
      );
      return;
    }

    try {
      const permission =
        Notification.permission === 'granted'
          ? 'granted'
          : await Notification.requestPermission();

      if (permission === 'granted') {
        new Notification('SleepSync Bedtime Reminder', {
          body: `Your wind-down reminder is set for ${formatClockTime(
            reminderTime
          )} (target: ${formatTargetHours(targetMinutes)}h / ${targetMinutes}m).`,
        });
        setNotificationNote(
          'Test notification sent via your browser Notification API.'
        );
      } else {
        setNotificationNote(
          'Notification permission was not granted. The local in-app reminder banner will still appear inside SleepSync.'
        );
      }
    } catch {
      setNotificationNote(
        'Embedded preview frames restrict system pop-up notifications; the local in-app reminder banner works instead.'
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-5xl space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Preferences Form */}
        <form
          onSubmit={handleSubmit}
          className="glass-card space-y-6 rounded-2xl p-6 lg:col-span-7"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F3FF]">
              Sleep Target &amp; Routine Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#A5A8BD]">
              Personalize your nightly goal, routine label, and wind-down
              reminder
            </p>
          </div>

          {/* Routine Profile */}
          <div className="border-t border-[#F5F3FF]/[0.08] pt-5">
            <span className="block text-sm font-medium text-[#F5F3FF]">
              Routine Profile
            </span>
            <p className="mt-0.5 text-xs text-[#A5A8BD]">
              Labels your sleep workspace and dashboard overview
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(['Student', 'Adult'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setProfileRole(role)}
                  className={`h-10 rounded-xl border text-sm font-medium transition-all ${
                    profileRole === role
                      ? 'sleepsync-btn-primary border-[#A995FF]'
                      : 'border-[#F5F3FF]/12 bg-[#101426] text-[#A5A8BD] hover:border-[#A995FF]/40 hover:text-[#F5F3FF]'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Target Sleep Duration (target_minutes) */}
          <div className="border-t border-[#F5F3FF]/[0.08] pt-5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="target-minutes"
                className="text-sm font-medium text-[#FFF8F0]"
              >
                Nightly Sleep Target
              </label>
              <span className="font-mono text-base font-semibold tabular-nums text-[#FDBA74]">
                {formatTargetHours(targetMinutes)} hrs ({targetMinutes} min)
              </span>
            </div>
            <input
              id="target-minutes"
              type="range"
              min={240}
              max={720}
              step={30}
              value={targetMinutes}
              onChange={(e) => setTargetMinutes(Number(e.target.value))}
              className="mt-4 h-2 w-full cursor-pointer accent-[#F9A8D4]"
            />
            <div className="mt-2 flex justify-between font-mono text-[11px] text-[#B0B5CC]">
              <span>4.0h (240m)</span>
              <span>8.0h (480m · Standard)</span>
              <span>12.0h (720m)</span>
            </div>
          </div>

          {/* Bedtime Reminder Settings */}
          <div className="space-y-4 border-t border-[#F5F3FF]/[0.08] pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="reminder-time"
                  className="block text-sm font-medium text-[#FFF8F0]"
                >
                  Bedtime Reminder
                </label>
                <p className="text-xs text-[#B0B5CC]">
                  Displayed as a reference marker in Weekly Analytics and as an
                  in-app wind-down banner
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reminderEnabled}
                aria-label="Toggle bedtime reminder"
                onClick={() => setReminderEnabled((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  reminderEnabled
                    ? 'bg-gradient-to-r from-[#8374E8] to-[#F472B6]'
                    : 'bg-[#F5F3FF]/20'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-[#FFF8F0] transition-transform ${
                    reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                id="reminder-time"
                type="time"
                value={reminderTime}
                disabled={!reminderEnabled}
                onChange={(e) => setReminderTime(e.target.value)}
                className="sleepsync-input h-10 rounded-xl px-3.5 font-mono text-sm disabled:opacity-45"
              />
              <button
                type="button"
                onClick={handleTestBrowserReminder}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#F5F3FF]/15 bg-[#191D38] px-3.5 text-xs font-medium text-[#F5F3FF] transition-colors hover:border-[#A995FF]/40"
              >
                <Bell
                  className="h-3.5 w-3.5 text-[#E7C98A]"
                  aria-hidden="true"
                />
                Test Browser Alert
              </button>
            </div>

            {notificationNote && (
              <p className="rounded-xl border border-[#F5F3FF]/10 bg-[#101426] px-3.5 py-2.5 text-xs text-[#A5A8BD]">
                {notificationNote}
              </p>
            )}
          </div>

          {/* Save & Reset Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F5F3FF]/[0.08] pt-5">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#F5F3FF]/15 bg-[#191D38] px-3.5 text-xs font-medium text-[#F5F3FF] transition-colors hover:border-[#A995FF]/40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Defaults
            </button>

            <div className="flex items-center gap-3">
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4ADE80]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Preferences saved
                </span>
              )}
              <button
                type="submit"
                className="sleepsync-btn-primary h-10 rounded-xl px-5 text-sm font-medium"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </form>

        {/* Profile & Local SQLite Storage Panel (no private identifiers exposed) */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Account Profile Section — Warm Cream Light Surface for visual depth */}
          <section
            aria-label="User Profile"
            className="cream-card rounded-2xl p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-4">
                <div
                  aria-hidden="true"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4] font-display text-lg font-bold tracking-wide text-[#0E1328] shadow-[0_8px_20px_rgba(131,116,232,0.35)]"
                >
                  {user.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#6D28D9]">
                    Signed-In Profile
                  </p>
                  <h3 className="truncate font-display text-base font-semibold text-[#0E1328]">
                    {user.name}
                  </h3>
                  <p className="truncate text-xs text-[#475569]">{user.email}</p>
                </div>
              </div>
              <OwlieMascot mood="happy" size={44} sticker />
            </div>

            <dl className="mt-4 space-y-2 border-t border-[#0E1328]/10 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#475569]">Routine Profile</dt>
                <dd className="font-semibold text-[#0E1328]">
                  {preferences.profile_role}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#475569]">Member Since</dt>
                <dd className="font-mono text-[11px] font-medium text-[#0E1328] tabular-nums">
                  {new Date(user.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onSignOut}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#0E1328]/12 bg-white/80 px-4 text-xs font-semibold text-[#0E1328] transition-colors hover:border-[#FB7185]/60 hover:bg-[#FFF1F2] hover:text-[#BE123C]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </section>

          {/* Local SQLite Storage Section (non-sensitive summary only) */}
          <div className="glass-card card-tint-sky rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <Database
                className="h-4 w-4 text-[#7DD3FC]"
                aria-hidden="true"
              />
              <h3 className="font-display text-base font-semibold text-[#FFF8F0]">
                Local SQLite Storage
              </h3>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#F5F3FF]/[0.08] pb-2">
                <dt className="text-[#B0B5CC]">Storage Engine</dt>
                <dd className="font-mono font-medium text-[#FFF8F0]">
                  SQLite (Local)
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F5F3FF]/[0.08] pb-2">
                <dt className="text-[#B0B5CC]">Saved Sleep Records</dt>
                <dd className="font-mono font-medium tabular-nums text-[#7DD3FC]">
                  {storageStats.recordCount}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F5F3FF]/[0.08] pb-2">
                <dt className="text-[#B0B5CC]">Database File Size</dt>
                <dd className="font-mono font-medium tabular-nums text-[#FDBA74]">
                  {(storageStats.estimatedBytes / 1024).toFixed(2)} KB
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#B0B5CC]">External APIs / Keys</dt>
                <dd className="font-medium text-[#67E8F9]">
                  None (Self-Contained)
                </dd>
              </div>
            </dl>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={onLoadSampleData}
                className="w-full rounded-xl border border-[#7DD3FC]/25 bg-[#0E1328]/70 px-4 py-2.5 text-xs font-medium text-[#FFF8F0] transition-colors hover:border-[#7DD3FC]/55"
              >
                Load 10-Day Sample Dataset
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  disabled={storageStats.recordCount === 0}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-4 py-2.5 text-xs font-medium text-[#FDA4AF] transition-colors hover:bg-[#FB7185]/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear All Sleep Records
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/15 p-3 text-xs">
                  <p className="font-medium text-[#FECDD3]">
                    Permanently erase all {storageStats.recordCount} saved sleep
                    records from SQLite?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllRecords();
                        setConfirmClear(false);
                      }}
                      className="flex-1 rounded-lg bg-[#E11D48] py-1.5 font-medium text-white hover:bg-[#BE123C]"
                    >
                      Yes, Clear All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="flex-1 rounded-lg border border-[#F5F3FF]/15 bg-[#191D38] py-1.5 font-medium text-[#FFF8F0]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="glass-card card-tint-lavender rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FFF8F0]">
              <ShieldCheck
                className="h-4 w-4 text-[#A995FF]"
                aria-hidden="true"
              />
              <span>Self-Contained Architecture</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#B0B5CC]">
              SleepSync stores your sleep logs and preferences locally in SQLite
              through the built-in REST API with no external AI services or API
              keys required.
            </p>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
