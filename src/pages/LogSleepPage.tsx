import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import { OwlieMascot } from '../components/OwlieMascot';
import { StarfieldAccent } from '../components/StarfieldAccent';
import {
  PageRoute,
  SleepFormInput,
  SleepLog,
  SleepLogInput,
  SleepPreferences,
  SleepQuality,
} from '../types/sleep';
import {
  buildBedAndWakeTimestamps,
  crossesMidnight,
  formatClockTime,
  formatDisplayDate,
  formatDuration,
  formatTargetHours,
  getLocalDateString,
  getLogBedtime,
  getLogDate,
  getLogDurationMinutes,
  getLogWakeupTime,
  QUALITY_LABELS,
  validateSleepRecordInput,
} from '../utils/sleepCalculations';

interface LogSleepPageProps {
  records: SleepLog[];
  preferences: SleepPreferences;
  editingRecord: SleepLog | null;
  prefillDate: string | null;
  isSaving?: boolean;
  onSaveRecord: (input: SleepLogInput, existingId?: string) => Promise<boolean>;
  onNavigate: (page: PageRoute, prefillDate?: string) => void;
  onCancelEdit: () => void;
  onSelectExistingForEdit: (record: SleepLog) => void;
}

interface SavedConfirmation {
  wasEdit: boolean;
  date: string;
  bedtime: string;
  wakeupTime: string;
  durationMinutes: number;
  quality: SleepQuality;
}

const PRESET_SCHEDULES = [
  { label: '11:00 PM – 7:00 AM', bedtime: '23:00', wakeupTime: '07:00' },
  { label: '11:30 PM – 6:30 AM', bedtime: '23:30', wakeupTime: '06:30' },
  { label: '12:30 AM – 8:00 AM', bedtime: '00:30', wakeupTime: '08:00' },
  { label: '10:30 PM – 6:30 AM', bedtime: '22:30', wakeupTime: '06:30' },
];

export function LogSleepPage({
  records,
  preferences,
  editingRecord,
  prefillDate,
  isSaving = false,
  onSaveRecord,
  onNavigate,
  onCancelEdit,
  onSelectExistingForEdit,
}: LogSleepPageProps) {
  const todayStr = getLocalDateString();

  const [date, setDate] = useState<string>(
    editingRecord ? getLogDate(editingRecord) : prefillDate ?? todayStr
  );
  const [bedtime, setBedtime] = useState<string>(
    editingRecord ? getLogBedtime(editingRecord) : '23:00'
  );
  const [wakeupTime, setWakeupTime] = useState<string>(
    editingRecord ? getLogWakeupTime(editingRecord) : '07:00'
  );
  const [quality, setQuality] = useState<SleepQuality>(
    editingRecord?.quality ?? 4
  );
  const [note, setNote] = useState<string>(editingRecord?.note ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [savedConfirmation, setSavedConfirmation] =
    useState<SavedConfirmation | null>(null);

  useEffect(() => {
    if (editingRecord) {
      setDate(getLogDate(editingRecord));
      setBedtime(getLogBedtime(editingRecord));
      setWakeupTime(getLogWakeupTime(editingRecord));
      setQuality(editingRecord.quality);
      setNote(editingRecord.note);
      setSubmitted(false);
      setSavedConfirmation(null);
    } else if (prefillDate) {
      setDate(prefillDate);
      setSavedConfirmation(null);
    }
  }, [editingRecord, prefillDate]);

  const formInput: SleepFormInput = {
    date,
    bedtime,
    wakeupTime,
    quality,
    note,
  };

  const validation = validateSleepRecordInput(formInput);
  const isMidnightCross = crossesMidnight(bedtime, wakeupTime);
  const targetMinutes = preferences.target_minutes;
  const targetHoursLabel = formatTargetHours(targetMinutes);
  const meetsGoal = validation.calculatedMinutes >= targetMinutes;
  const progressPct = Math.min(
    100,
    Math.round(
      (validation.calculatedMinutes / Math.max(60, targetMinutes)) * 100
    )
  );

  const existingSameDate = !editingRecord
    ? records.find((r) => getLogDate(r) === date) ?? null
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setSavedConfirmation(null);

    if (!validation.isValid) {
      return;
    }

    const { bed_at, wake_at } = buildBedAndWakeTimestamps(
      date,
      bedtime,
      wakeupTime
    );

    const wasEdit = Boolean(editingRecord);
    const ok = await onSaveRecord(
      {
        bed_at,
        wake_at,
        quality,
        note,
      },
      editingRecord?.id
    );

    if (ok) {
      setSubmitted(false);
      setSavedConfirmation({
        wasEdit,
        date,
        bedtime,
        wakeupTime,
        durationMinutes: validation.calculatedMinutes,
        quality,
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto max-w-5xl space-y-6"
    >
      {/* Header Banner */}
      <div className="glass-card card-tint-lavender relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl px-6 py-5">
        <StarfieldAccent showClouds />
        <div className="relative">
          <h2 className="font-display text-lg font-semibold text-[#FFF8F0]">
            {editingRecord ? 'Update Sleep Record' : 'Log a Night of Sleep'}
          </h2>
          <p className="mt-0.5 text-sm text-[#B0B5CC]">
            Overnight times crossing midnight (for example{' '}
            <span className="font-mono text-xs text-[#FDBA74]">
              23:00 → 07:00
            </span>{' '}
            = <span className="font-mono text-xs text-[#7DD3FC]">8h 00m</span>)
            are calculated automatically.
          </p>
        </div>
        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="relative rounded-xl border border-[#F5F3FF]/15 bg-[#161C38] px-4 py-2 text-xs font-medium text-[#FFF8F0] transition-colors hover:border-[#F9A8D4]/45"
          >
            Cancel Editing
          </button>
        )}
      </div>

      {/* Inline Success Confirmation after Saving (Warm Cream light contrast surface) */}
      {savedConfirmation && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="cream-card flex flex-col justify-between gap-4 rounded-2xl px-6 py-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-4">
            <OwlieMascot mood="celebrating" size={54} sticker />
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="h-4 w-4 text-[#059669]"
                  aria-hidden="true"
                />
                <h3 className="font-display text-sm font-semibold text-[#0E1328]">
                  {savedConfirmation.wasEdit
                    ? 'Sleep record updated in SQLite'
                    : 'Sleep record saved to SQLite'}
                </h3>
              </div>
              <p className="mt-1 text-xs text-[#334155]">
                {formatDisplayDate(savedConfirmation.date)} ·{' '}
                <span className="font-mono font-medium text-[#0E1328]">
                  {formatClockTime(savedConfirmation.bedtime)} →{' '}
                  {formatClockTime(savedConfirmation.wakeupTime)}
                </span>{' '}
                ·{' '}
                <strong className="font-mono text-[#6D28D9]">
                  {formatDuration(savedConfirmation.durationMinutes)}
                </strong>{' '}
                · Quality {savedConfirmation.quality}/5
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="sleepsync-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-medium whitespace-nowrap"
            >
              <span>View History</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex h-9 items-center rounded-xl border border-[#0E1328]/15 bg-white/80 px-3.5 text-xs font-medium text-[#0E1328] transition-colors hover:border-[#8374E8]/50 hover:bg-white whitespace-nowrap"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setSavedConfirmation(null)}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#0E1328]/12 bg-white/60 px-3 text-xs font-medium text-[#475569] transition-colors hover:text-[#0E1328] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Entry
            </button>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="glass-card space-y-6 rounded-2xl p-6 lg:col-span-7"
        >
          {/* Duplicate date notice */}
          {existingSameDate && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E7C98A]/35 bg-[#E7C98A]/10 px-4 py-3 text-xs text-[#F5F3FF] sm:flex-row sm:items-center">
              <span>
                An entry already exists for{' '}
                <strong>{formatDisplayDate(date)}</strong> (
                <span className="font-mono text-[#E7C98A]">
                  {formatDuration(getLogDurationMinutes(existingSameDate))}
                </span>
                ).
              </span>
              <button
                type="button"
                onClick={() => onSelectExistingForEdit(existingSameDate)}
                className="shrink-0 font-semibold text-[#E7C98A] underline hover:no-underline"
              >
                Edit Existing Instead
              </button>
            </div>
          )}

          {/* Wake-up Date Section */}
          <div>
            <label
              htmlFor="sleep-date"
              className="flex items-center gap-1.5 text-sm font-medium text-[#F5F3FF]"
            >
              <Calendar
                className="h-3.5 w-3.5 text-[#A995FF]"
                aria-hidden="true"
              />
              Wake-up Date
            </label>
            <p className="mt-0.5 text-xs text-[#A5A8BD]">
              Select the morning date you woke up from this sleep session.
            </p>
            <input
              id="sleep-date"
              type="date"
              max={todayStr}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`sleepsync-input mt-2 h-11 w-full rounded-xl px-3.5 font-mono text-sm ${
                submitted && validation.errors.date ? 'border-[#FB7185]' : ''
              }`}
            />
            {submitted && validation.errors.date && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#FDA4AF]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {validation.errors.date}
              </p>
            )}
          </div>

          {/* Bedtime & Wake-up Time Section */}
          <div className="space-y-4 border-t border-[#F5F3FF]/[0.08] pt-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sleep-bedtime"
                  className="flex items-center gap-1.5 text-sm font-medium text-[#F5F3FF]"
                >
                  <Moon
                    className="h-3.5 w-3.5 text-[#A995FF]"
                    aria-hidden="true"
                  />
                  Bedtime
                </label>
                <input
                  id="sleep-bedtime"
                  type="time"
                  value={bedtime}
                  onChange={(e) => setBedtime(e.target.value)}
                  className={`sleepsync-input mt-2 h-11 w-full rounded-xl px-3.5 font-mono text-sm ${
                    submitted && validation.errors.bedtime
                      ? 'border-[#FB7185]'
                      : ''
                  }`}
                />
                {submitted && validation.errors.bedtime && (
                  <p className="mt-1.5 text-xs text-[#FDA4AF]">
                    {validation.errors.bedtime}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sleep-wakeup"
                  className="flex items-center gap-1.5 text-sm font-medium text-[#F5F3FF]"
                >
                  <Sun
                    className="h-3.5 w-3.5 text-[#E7C98A]"
                    aria-hidden="true"
                  />
                  Wake-up Time
                </label>
                <input
                  id="sleep-wakeup"
                  type="time"
                  value={wakeupTime}
                  onChange={(e) => setWakeupTime(e.target.value)}
                  className={`sleepsync-input mt-2 h-11 w-full rounded-xl px-3.5 font-mono text-sm ${
                    submitted && validation.errors.wakeupTime
                      ? 'border-[#FB7185]'
                      : ''
                  }`}
                />
                {submitted && validation.errors.wakeupTime && (
                  <p className="mt-1.5 text-xs text-[#FDA4AF]">
                    {validation.errors.wakeupTime}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Schedule Presets */}
            <div>
              <span className="block text-xs font-medium text-[#A5A8BD]">
                Quick Schedule Presets
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESET_SCHEDULES.map((preset) => {
                  const isActivePreset =
                    bedtime === preset.bedtime &&
                    wakeupTime === preset.wakeupTime;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setBedtime(preset.bedtime);
                        setWakeupTime(preset.wakeupTime);
                      }}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-all whitespace-nowrap ${
                        isActivePreset
                          ? 'border-[#7DD3FC]/65 bg-gradient-to-r from-[#7DD3FC]/20 via-[#A995FF]/25 to-[#F9A8D4]/20 text-[#FFF8F0]'
                          : 'border-[#F5F3FF]/10 bg-[#0E1328]/70 text-[#B0B5CC] hover:border-[#7DD3FC]/40 hover:text-[#FFF8F0]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Duration validation error */}
          {validation.errors.duration && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/12 px-4 py-3 text-xs text-[#FECDD3]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" />
              <span>{validation.errors.duration}</span>
            </div>
          )}

          {/* Sleep Quality Selector */}
          <div className="border-t border-[#F5F3FF]/[0.08] pt-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#FFF8F0]">
                Sleep Quality Rating
              </span>
              <span className="text-xs font-medium text-[#F9A8D4]">
                {quality}/5 · {QUALITY_LABELS[quality]}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as SleepQuality[]).map((rating) => {
                const isSelected = quality === rating;
                return (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setQuality(rating)}
                    className={`flex flex-col items-center justify-center rounded-xl border px-2 py-3 text-center transition-all duration-150 ${
                      isSelected
                        ? 'sleepsync-btn-primary border-[#F9A8D4]/70'
                        : 'border-[#F5F3FF]/10 bg-[#0E1328]/70 text-[#FFF8F0] hover:border-[#7DD3FC]/40'
                    }`}
                  >
                    <span className="font-mono text-base font-semibold">
                      {rating}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] ${
                        isSelected ? 'text-white' : 'text-[#B0B5CC]'
                      }`}
                    >
                      {QUALITY_LABELS[rating]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Note */}
          <div className="border-t border-[#F5F3FF]/[0.08] pt-5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="sleep-note"
                className="block text-sm font-medium text-[#F5F3FF]"
              >
                Note{' '}
                <span className="text-xs font-normal text-[#A5A8BD]">
                  (Optional)
                </span>
              </label>
              <span className="font-mono text-xs tabular-nums text-[#A5A8BD]">
                {note.length}/280
              </span>
            </div>
            <textarea
              id="sleep-note"
              rows={3}
              maxLength={280}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Late study, evening walk, caffeine after 4 PM..."
              className="sleepsync-input mt-2 w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-[#A5A8BD]/55"
            />
            {submitted && validation.errors.note && (
              <p className="mt-1.5 text-xs text-[#FDA4AF]">
                {validation.errors.note}
              </p>
            )}
          </div>

          {/* Submit Action */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#F5F3FF]/[0.08] pt-5">
            {editingRecord && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="h-11 rounded-xl border border-[#F5F3FF]/15 bg-[#191D38] px-4 text-sm font-medium text-[#F5F3FF] transition-colors hover:border-[#A995FF]/40"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving || Boolean(validation.errors.duration)}
              className="sleepsync-btn-primary inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>
                {isSaving
                  ? 'Saving...'
                  : editingRecord
                    ? 'Save Changes'
                    : 'Save Sleep Record'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>

        {/* Live Calculation Summary Column */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="glass-card card-tint-sky relative overflow-hidden rounded-2xl p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#7DD3FC]/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-14 -left-10 h-36 w-36 rounded-full bg-[#F9A8D4]/15 blur-3xl"
            />
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#7DD3FC]">
                  Live Duration Calculation
                </p>
                <Sparkles
                  className="h-4 w-4 text-[#FDBA74]"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-3 font-mono text-4xl font-semibold tabular-nums text-[#FFF8F0]">
                {validation.calculatedMinutes > 0
                  ? formatDuration(validation.calculatedMinutes)
                  : '0h 00m'}
              </p>

              <p className="mt-2 font-mono text-xs text-[#B0B5CC]">
                {formatClockTime(bedtime)} → {formatClockTime(wakeupTime)}
                {isMidnightCross && validation.calculatedMinutes > 0 && (
                  <span className="ml-1.5 text-[#FDBA74]">
                    · Crosses midnight
                  </span>
                )}
              </p>

              {/* Progress Bar */}
              <div className="mt-5 space-y-2">
                <div className="flex justify-between text-xs text-[#B0B5CC]">
                  <span>Goal alignment</span>
                  <span className="font-mono tabular-nums text-[#FFF8F0]">
                    {validation.calculatedMinutes > 0 ? `${progressPct}%` : '0%'}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F3FF]/10">
                  <div
                    style={{
                      width: `${
                        validation.calculatedMinutes > 0 ? progressPct : 0
                      }%`,
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4] transition-all duration-300"
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3 border-t border-[#F5F3FF]/[0.08] pt-4 text-xs">
                <OwlieMascot
                  mood={
                    validation.calculatedMinutes === 0
                      ? 'sleeping'
                      : meetsGoal
                        ? 'celebrating'
                        : 'thinking'
                  }
                  size={48}
                  sticker
                />
                <div className="min-w-0">
                  {validation.calculatedMinutes === 0 ? (
                    <span className="text-[#FDA4AF]">
                      Adjust bedtime or wake-up time to compute sleep duration.
                    </span>
                  ) : meetsGoal ? (
                    <span className="font-medium text-[#67E8F9]">
                      Meets your {targetHoursLabel}h ({targetMinutes}m) nightly
                      target.
                    </span>
                  ) : (
                    <span className="text-[#FDBA74]">
                      {formatDuration(
                        targetMinutes - validation.calculatedMinutes
                      )}{' '}
                      below your {targetHoursLabel}h nightly target.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Transparent Midnight Math Explanation */}
          <div className="glass-card card-tint-peach rounded-2xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#FFF8F0]">
              Midnight-Crossing Calculation
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#B0B5CC]">
              When wake-up time falls earlier on the clock than bedtime, bedtime
              is assigned to the previous evening so overnight sleep is measured
              accurately:
            </p>
            <div className="mt-3 rounded-xl border border-[#7DD3FC]/20 bg-[#0E1328]/85 px-3.5 py-2.5 font-mono text-[11px] text-[#7DD3FC]">
              {isMidnightCross
                ? '(1440 − bedtime_mins) + wakeup_mins'
                : 'wakeup_mins − bedtime_mins'}
            </div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
