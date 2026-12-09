import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { ConsistencyChart } from '../components/ConsistencyChart';
import { OwlieMascot } from '../components/OwlieMascot';
import { SleepChart } from '../components/SleepChart';
import { StarfieldAccent } from '../components/StarfieldAccent';
import {
  DailyChartPoint,
  PageRoute,
  SleepLog,
  SleepPreferences,
  SleepQuality,
  WeeklySummary,
} from '../types/sleep';
import {
  computeWeeklyComparison,
  computeWeeklySummary,
  formatDuration,
  formatTargetHours,
  QUALITY_LABELS,
} from '../utils/sleepCalculations';

interface WeeklyTrendsPageProps {
  records: SleepLog[];
  preferences: SleepPreferences;
  summary7?: WeeklySummary;
  summary14?: WeeklySummary;
  onNavigate: (page: PageRoute, prefillDate?: string) => void;
  onEditRecord: (record: SleepLog) => void;
}

function formatSignedDurationDelta(deltaMins: number): string {
  if (deltaMins === 0) return '0m change';
  const sign = deltaMins > 0 ? '+' : '−';
  const abs = Math.abs(deltaMins);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return h > 0 ? `${sign}${h}h ${String(m).padStart(2, '0')}m` : `${sign}${m}m`;
}

export function WeeklyTrendsPage({
  records,
  preferences,
  summary7,
  summary14,
  onNavigate,
  onEditRecord,
}: WeeklyTrendsPageProps) {
  const [windowDays, setWindowDays] = useState<7 | 14>(7);

  const targetMinutes = preferences.target_minutes;
  const targetHoursNumber = targetMinutes / 60;
  const targetHoursLabel = formatTargetHours(targetMinutes);

  const summary = useMemo(() => {
    if (windowDays === 7 && summary7) return summary7;
    if (windowDays === 14 && summary14) return summary14;
    return computeWeeklySummary(records, targetMinutes, windowDays);
  }, [records, targetMinutes, windowDays, summary7, summary14]);

  const comparison = useMemo(
    () => computeWeeklyComparison(records, targetMinutes, summary7),
    [records, targetMinutes, summary7]
  );

  const qualityCounts = useMemo(() => {
    const counts: Record<SleepQuality, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    for (const pt of summary.chartPoints) {
      if (pt.quality) {
        counts[pt.quality] += 1;
      }
    }
    return counts;
  }, [summary.chartPoints]);

  const handleSelectDay = (point: DailyChartPoint) => {
    if (point.recordId) {
      const found = records.find((r) => r.id === point.recordId);
      if (found) {
        onEditRecord(found);
        return;
      }
    }
    onNavigate('log-sleep', point.date);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header + Window Toggle */}
      <div className="glass-card card-tint-lavender relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl px-6 py-5">
        <StarfieldAccent showClouds />
        <div className="relative">
          <h2 className="font-display text-lg font-semibold text-[#FFF8F0]">
            Weekly Sleep Analytics &amp; Consistency
          </h2>
          <p className="mt-0.5 text-xs text-[#B0B5CC]">
            Duration averages, target adherence, and bedtime rhythm computed
            from your SQLite records
          </p>
        </div>

        <div
          className="relative flex items-center gap-1 rounded-xl border border-[#F5F3FF]/12 bg-[#0E1328] p-1"
          role="group"
          aria-label="Analytics window"
        >
          <button
            type="button"
            onClick={() => setWindowDays(7)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              windowDays === 7
                ? 'sleepsync-btn-primary'
                : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setWindowDays(14)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              windowDays === 14
                ? 'sleepsync-btn-primary'
                : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
            }`}
          >
            Last 14 Days
          </button>
        </div>
      </div>

      {/* Empty State */}
      {records.length === 0 ? (
        <div className="glass-card card-tint-sky relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-dashed border-[#7DD3FC]/30 px-6 py-16 text-center">
          <StarfieldAccent showClouds />
          <div className="relative flex flex-col items-center">
            <OwlieMascot mood="thinking" size={72} sticker />
            <h3 className="mt-4 font-display text-base font-semibold text-[#FFF8F0]">
              Not enough data to plot analytics
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#B0B5CC]">
              Log your sleep for a few nights to visualize weekly averages,
              overnight schedule consistency, and week-over-week comparisons.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('log-sleep')}
              className="sleepsync-btn-primary mt-5 rounded-xl px-4 py-2.5 text-sm font-medium"
            >
              Log Sleep Entry
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Analytics Summary Strip with Distinct Pastel Card Accents */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-card card-tint-sky glass-card-hover rounded-2xl p-5">
              <p className="text-xs font-medium text-[#7DD3FC]">
                Average Duration ({windowDays}d)
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#FFF8F0]">
                {summary.averageDurationMinutes !== null
                  ? formatDuration(summary.averageDurationMinutes)
                  : '—'}
              </p>
              <p className="mt-1.5 text-xs text-[#B0B5CC]">
                Across {summary.daysLogged} logged{' '}
                {summary.daysLogged === 1 ? 'night' : 'nights'}
              </p>
            </div>

            <div className="glass-card card-tint-lavender glass-card-hover rounded-2xl p-5">
              <p className="text-xs font-medium text-[#A995FF]">
                Consistency Score
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#FFF8F0]">
                {summary.consistencyScore !== null
                  ? `${summary.consistencyScore}%`
                  : '—'}
              </p>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-[#B0B5CC]">
                {summary.bedtimeVarianceMinutes !== null &&
                summary.durationVarianceMinutes !== null
                  ? `±${summary.bedtimeVarianceMinutes}m bed · ±${summary.durationVarianceMinutes}m dur`
                  : 'Needs ≥ 2 nights'}
              </p>
            </div>

            <div className="glass-card card-tint-pink glass-card-hover rounded-2xl p-5">
              <p className="text-xs font-medium text-[#F9A8D4]">
                Average Schedule
              </p>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#FFF8F0]">
                {summary.averageBedtimeFormatted ?? '—'}
              </p>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-[#B0B5CC]">
                Wake-up avg: {summary.averageWakeupFormatted ?? '—'}
              </p>
            </div>

            <div className="glass-card card-tint-peach glass-card-hover rounded-2xl p-5">
              <p className="text-xs font-medium text-[#FDBA74]">
                Sleep Goal Adherence
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#FFF8F0]">
                {summary.daysLogged > 0
                  ? `${Math.round(
                      (summary.daysMeetingGoal / summary.daysLogged) * 100
                    )}%`
                  : '—'}
              </p>
              <p className="mt-1.5 text-xs text-[#B0B5CC] tabular-nums">
                {summary.daysMeetingGoal} of {summary.daysLogged} met{' '}
                {targetHoursLabel}h target
              </p>
            </div>
          </div>

          {/* Duration Bar Chart */}
          <section className="glass-card rounded-2xl p-6">
            <div className="mb-4">
              <h3 className="font-display text-base font-semibold text-[#FFF8F0]">
                Daily Sleep Duration ({windowDays}-Day Window)
              </h3>
              <p className="mt-0.5 text-xs text-[#B0B5CC]">
                Sky-lavender bars meet your {targetHoursLabel}h target; peach
                bars fall slightly below — click any bar to inspect or log
              </p>
            </div>
            <SleepChart
              points={summary.chartPoints}
              targetHours={targetHoursNumber}
              onSelectDay={handleSelectDay}
            />
          </section>

          {/* Current Week vs Previous Week Comparison (Real Data Only) */}
          <section className="glass-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F5F3FF]">
                  Current Week vs. Previous Week
                </h3>
                <p className="mt-0.5 text-xs text-[#A5A8BD]">
                  Compares the last 7 days against the prior 7 days using actual
                  saved SQLite records
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#A5A8BD]">
                {comparison.currentWeek.daysLogged}d this week ·{' '}
                {comparison.previousWeek.daysLogged}d prior week
              </span>
            </div>

            {!comparison.hasSufficientData ? (
              <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-dashed border-[#A995FF]/25 bg-[#0E1328]/60 px-5 py-6 text-center sm:flex-row sm:text-left">
                <OwlieMascot mood="thinking" size={50} sticker />
                <div>
                  <p className="text-sm font-medium text-[#FFF8F0]">
                    Insufficient real records for a two-week comparison
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#B0B5CC]">
                    Log at least 2 nights in both the current 7-day window (
                    {comparison.currentWeek.daysLogged}/2 logged) and the
                    previous 7-day window ({comparison.previousWeek.daysLogged}
                    /2 logged) to compare averages honestly.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Duration Comparison */}
                <div className="rounded-xl border border-[#7DD3FC]/20 bg-[#0E1328]/65 p-4">
                  <p className="text-xs text-[#7DD3FC]">Avg Sleep Duration</p>
                  <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#F5F3FF]">
                    {formatDuration(
                      comparison.currentWeek.averageDurationMinutes
                    )}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#A5A8BD]">
                      Prior:{' '}
                      {formatDuration(
                        comparison.previousWeek.averageDurationMinutes
                      )}
                    </span>
                    {comparison.durationDeltaMinutes !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono font-medium tabular-nums ${
                          comparison.durationDeltaMinutes > 0
                            ? 'text-[#4ADE80]'
                            : comparison.durationDeltaMinutes < 0
                              ? 'text-[#E7C98A]'
                              : 'text-[#A5A8BD]'
                        }`}
                      >
                        {comparison.durationDeltaMinutes > 0 ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : comparison.durationDeltaMinutes < 0 ? (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        ) : (
                          <Minus className="h-3.5 w-3.5" />
                        )}
                        {formatSignedDurationDelta(
                          comparison.durationDeltaMinutes
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Goal Nights Comparison */}
                <div className="rounded-xl border border-[#F5F3FF]/[0.08] bg-[#101426]/65 p-4">
                  <p className="text-xs text-[#A5A8BD]">Nights Meeting Goal</p>
                  <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#F5F3FF]">
                    {comparison.currentWeek.daysMeetingGoal} /{' '}
                    {comparison.currentWeek.daysLogged}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#A5A8BD]">
                      Prior: {comparison.previousWeek.daysMeetingGoal} /{' '}
                      {comparison.previousWeek.daysLogged}
                    </span>
                    {comparison.goalNightsDelta !== null && (
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          comparison.goalNightsDelta > 0
                            ? 'text-[#4ADE80]'
                            : comparison.goalNightsDelta < 0
                              ? 'text-[#E7C98A]'
                              : 'text-[#A5A8BD]'
                        }`}
                      >
                        {comparison.goalNightsDelta > 0
                          ? `+${comparison.goalNightsDelta}`
                          : comparison.goalNightsDelta}{' '}
                        nights
                      </span>
                    )}
                  </div>
                </div>

                {/* Consistency Comparison */}
                <div className="rounded-xl border border-[#F5F3FF]/[0.08] bg-[#101426]/65 p-4">
                  <p className="text-xs text-[#A5A8BD]">Consistency Score</p>
                  <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#A995FF]">
                    {comparison.currentWeek.consistencyScore !== null
                      ? `${comparison.currentWeek.consistencyScore}%`
                      : '—'}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#A5A8BD]">
                      Prior:{' '}
                      {comparison.previousWeek.consistencyScore !== null
                        ? `${comparison.previousWeek.consistencyScore}%`
                        : '—'}
                    </span>
                    {comparison.consistencyDelta !== null && (
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          comparison.consistencyDelta > 0
                            ? 'text-[#4ADE80]'
                            : comparison.consistencyDelta < 0
                              ? 'text-[#E7C98A]'
                              : 'text-[#A5A8BD]'
                        }`}
                      >
                        {comparison.consistencyDelta > 0
                          ? `+${comparison.consistencyDelta}%`
                          : `${comparison.consistencyDelta}%`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quality Comparison */}
                <div className="rounded-xl border border-[#F5F3FF]/[0.08] bg-[#101426]/65 p-4">
                  <p className="text-xs text-[#A5A8BD]">Average Quality</p>
                  <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-[#F5F3FF]">
                    {comparison.currentWeek.averageQuality !== null
                      ? `${comparison.currentWeek.averageQuality}/5`
                      : '—'}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#A5A8BD]">
                      Prior:{' '}
                      {comparison.previousWeek.averageQuality !== null
                        ? `${comparison.previousWeek.averageQuality}/5`
                        : '—'}
                    </span>
                    {comparison.qualityDelta !== null && (
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          comparison.qualityDelta > 0
                            ? 'text-[#4ADE80]'
                            : comparison.qualityDelta < 0
                              ? 'text-[#E7C98A]'
                              : 'text-[#A5A8BD]'
                        }`}
                      >
                        {comparison.qualityDelta > 0
                          ? `+${comparison.qualityDelta}`
                          : comparison.qualityDelta}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Overnight Window Consistency + Quality Distribution */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="glass-card rounded-2xl p-6 xl:col-span-7">
              <div className="mb-4">
                <h3 className="font-display text-base font-semibold text-[#F5F3FF]">
                  Overnight Sleep Window Alignment
                </h3>
                <p className="mt-0.5 text-xs text-[#A5A8BD]">
                  Visualizes bedtime and wake-up timing across midnight
                </p>
              </div>
              <ConsistencyChart
                points={summary.chartPoints}
                reminderTime={preferences.reminder_time}
              />
            </section>

            <section className="space-y-6 xl:col-span-5">
              {/* Quality Breakdown */}
              <div className="glass-card rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-[#F5F3FF]">
                    Quality Distribution
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[#A995FF]">
                    Avg:{' '}
                    {summary.averageQuality !== null
                      ? `${summary.averageQuality}/5`
                      : '—'}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {([5, 4, 3, 2, 1] as SleepQuality[]).map((rating) => {
                    const count = qualityCounts[rating];
                    const pct =
                      summary.daysLogged > 0
                        ? Math.round((count / summary.daysLogged) * 100)
                        : 0;
                    const barColorByRating: Record<SleepQuality, string> = {
                      5: 'from-[#7DD3FC] to-[#A995FF]',
                      4: 'from-[#A995FF] to-[#C084FC]',
                      3: 'from-[#F9A8D4] to-[#A995FF]',
                      2: 'from-[#FDBA74] to-[#F9A8D4]',
                      1: 'from-[#FB7185] to-[#FDBA74]',
                    };
                    return (
                      <div key={rating} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#FFF8F0]">
                            {rating} · {QUALITY_LABELS[rating]}
                          </span>
                          <span className="font-mono tabular-nums text-[#B0B5CC]">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F3FF]/10">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full bg-gradient-to-r ${barColorByRating[rating]}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Consistency Formula Reference */}
              <div className="glass-card rounded-2xl p-6">
                <h3 className="font-display text-sm font-semibold text-[#F5F3FF]">
                  How Consistency Is Computed
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A5A8BD]">
                  SleepSync calculates the population standard deviation of your
                  bedtime (shifted around midnight) and sleep duration across
                  logged nights. Lower variance yields a higher consistency
                  percentage.
                </p>
              </div>
            </section>
          </div>
        </>
      )}
    </motion.div>
  );
}
