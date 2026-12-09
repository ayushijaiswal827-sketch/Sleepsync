import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Clock,
  Info,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { AchievementBadges } from '../components/AchievementBadges';
import { CircularSleepGauge } from '../components/CircularSleepGauge';
import { ConsistencyChart } from '../components/ConsistencyChart';
import { OwlieMascot, OwlieMood } from '../components/OwlieMascot';
import { SleepChart } from '../components/SleepChart';
import { StarfieldAccent } from '../components/StarfieldAccent';
import {
  AuthUser,
  DailyChartPoint,
  PageRoute,
  RuleBasedInsight,
  SleepLog,
  SleepPreferences,
  WeeklySummary,
} from '../types/sleep';
import {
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
} from '../utils/sleepCalculations';

interface DashboardPageProps {
  user: AuthUser;
  records: SleepLog[];
  summary: WeeklySummary;
  preferences: SleepPreferences;
  insights: RuleBasedInsight[];
  usingSampleData: boolean;
  onNavigate: (page: PageRoute, prefillDate?: string) => void;
  onEditRecord: (record: SleepLog) => void;
  onClearSampleData: () => void;
  onLoadSampleData: () => void;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedCurrentDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getOwlieCompanionState(
  records: SleepLog[],
  summary: WeeklySummary,
  targetMinutes: number
): { mood: OwlieMood; headline: string; copy: string } {
  const targetHoursLabel = formatTargetHours(targetMinutes);

  if (records.length === 0) {
    return {
      mood: 'sleeping',
      headline: 'Owlie is ready for your first night',
      copy: `Log last night's bedtime and wake-up time to start tracking toward your ${targetHoursLabel}h goal.`,
    };
  }

  if (
    summary.todayRecord &&
    getLogDurationMinutes(summary.todayRecord) >= targetMinutes
  ) {
    return {
      mood: 'celebrating',
      headline: 'Target reached today',
      copy: `Great rest! You logged ${formatDuration(
        getLogDurationMinutes(summary.todayRecord)
      )} against your ${targetHoursLabel}h target.`,
    };
  }

  if (
    summary.averageDurationMinutes !== null &&
    summary.averageDurationMinutes >= targetMinutes
  ) {
    return {
      mood: 'happy',
      headline: 'Steady 7-day baseline',
      copy: `Your ${summary.daysLogged}-night average (${formatDuration(
        summary.averageDurationMinutes
      )}) meets your ${targetHoursLabel}h goal.`,
    };
  }

  if (
    summary.bedtimeVarianceMinutes !== null &&
    summary.bedtimeVarianceMinutes > 55
  ) {
    return {
      mood: 'thinking',
      headline: 'Owlie spotted schedule drift',
      copy: `Bedtime shifts by ±${summary.bedtimeVarianceMinutes}m across logged nights. Staying closer to your reminder can stabilize your week.`,
    };
  }

  return {
    mood: 'happy',
    headline: 'Keep logging your nights',
    copy: `You've logged ${summary.daysLogged} ${
      summary.daysLogged === 1 ? 'night' : 'nights'
    } this week (${summary.daysMeetingGoal} met your ${targetHoursLabel}h goal).`,
  };
}

export function DashboardPage({
  user,
  records,
  summary,
  preferences,
  insights,
  usingSampleData,
  onNavigate,
  onEditRecord,
  onClearSampleData,
  onLoadSampleData,
}: DashboardPageProps) {
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const todayStr = getLocalDateString();
  const formattedToday = getFormattedCurrentDate();
  const targetMinutes = preferences.target_minutes;
  const targetHoursNumber = targetMinutes / 60;
  const targetHoursLabel = formatTargetHours(targetMinutes);

  const recentRecords = [...records]
    .sort((a, b) => b.wake_at.localeCompare(a.wake_at))
    .slice(0, 5);

  const displayRecord = summary.todayRecord ?? summary.latestRecord;
  const isToday = Boolean(summary.todayRecord);
  const todayMinutes = summary.todayRecord
    ? getLogDurationMinutes(summary.todayRecord)
    : null;
  const todayMeetsGoal =
    todayMinutes !== null && todayMinutes >= targetMinutes;

  const avgMinutes = summary.averageDurationMinutes;
  const avgDiff = avgMinutes !== null ? avgMinutes - targetMinutes : null;

  const displayDuration = displayRecord
    ? getLogDurationMinutes(displayRecord)
    : 0;
  const goalProgressPct = displayRecord
    ? Math.min(100, Math.round((displayDuration / targetMinutes) * 100))
    : 0;

  const owlieState = getOwlieCompanionState(records, summary, targetMinutes);

  const handleChartDayClick = (point: DailyChartPoint) => {
    if (point.recordId) {
      const matched = records.find((r) => r.id === point.recordId);
      if (matched) {
        onEditRecord(matched);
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
      {/* Sample Data Notice */}
      {usingSampleData && records.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#7DD3FC]/30 bg-gradient-to-r from-[#7DD3FC]/12 via-[#A995FF]/12 to-[#F9A8D4]/12 px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 text-sm text-[#FFF8F0]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]"
              aria-hidden="true"
            />
            <p>
              Viewing the <strong>10-day sample dataset</strong> saved in your
              local SQLite database. Log your own sleep or clear sample records
              anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearSampleData}
            className="shrink-0 self-start rounded-lg border border-[#F5F3FF]/18 bg-[#161C38] px-3.5 py-1.5 text-xs font-medium text-[#FFF8F0] transition-colors hover:border-[#7DD3FC]/50 sm:self-center whitespace-nowrap"
          >
            Clear Sample Data
          </button>
        </div>
      )}

      {/* Hero Sleep Overview + Circular Target Visualization */}
      <section
        aria-label="Sleep overview hero"
        className="glass-card relative overflow-hidden rounded-2xl p-6 sm:p-8"
      >
        <StarfieldAccent showClouds className="opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-br from-[#7DD3FC]/20 via-[#A995FF]/16 to-[#F9A8D4]/20 blur-3xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Welcome Copy & Target Progress */}
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#FDBA74]">
                {formattedToday} · {preferences.profile_role} Routine
              </p>
              <h2 className="font-display text-2xl font-bold text-[#FFF8F0] sm:text-3xl text-balance">
                {getTimeOfDayGreeting()}, {firstName}!
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[#B0B5CC]">
                {records.length > 0 && summary.averageDurationMinutes !== null
                  ? `Your 7-day average is ${formatDuration(
                      summary.averageDurationMinutes
                    )} across ${summary.daysLogged} logged nights, with ${
                      summary.consistencyScore !== null
                        ? `${summary.consistencyScore}% schedule consistency`
                        : 'consistency calculated after 2 logged nights'
                    }.`
                  : 'Understand Your Nights. Improve Your Days. Log your bedtime and wake-up time to compute sleep duration and weekly trends.'}
              </p>
            </div>

            {/* Multi-Hue Target Progress Meter */}
            <div className="space-y-2 rounded-xl border border-[#F5F3FF]/[0.1] bg-[#0E1328]/72 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#FFF8F0]">
                  {isToday
                    ? "Today's Target Progress"
                    : displayRecord
                      ? `Latest Entry Progress (${formatDisplayDate(getLogDate(displayRecord))})`
                      : 'Nightly Sleep Target'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#7DD3FC]">
                  {displayRecord
                    ? `${formatDuration(displayDuration)} / ${targetHoursLabel}h`
                    : `Target ${targetHoursLabel}h (${targetMinutes}m)`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F3FF]/10">
                <div
                  style={{ width: `${goalProgressPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4] transition-all duration-500"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#B0B5CC]">
                <span>
                  Bedtime reminder:{' '}
                  <span className="font-mono text-[#FDBA74]">
                    {preferences.reminder_enabled
                      ? formatClockTime(preferences.reminder_time)
                      : 'Off'}
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  {displayRecord ? `${goalProgressPct}% of target` : '0% logged'}
                </span>
              </div>
            </div>

            {/* Primary Hero Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('log-sleep', todayStr)}
                className="sleepsync-btn-primary inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-medium whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Log Sleep</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('trends')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#7DD3FC]/25 bg-[#161C38] px-5 text-sm font-medium text-[#FFF8F0] transition-colors hover:border-[#7DD3FC]/55 whitespace-nowrap"
              >
                <span>Weekly Analytics</span>
                <ArrowRight className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Circular Sleep Target Gauge */}
          <div className="flex justify-center lg:col-span-5">
            <CircularSleepGauge
              record={displayRecord}
              targetMinutes={targetMinutes}
              isToday={isToday}
            />
          </div>
        </div>
      </section>

      {/* Colourful Per-Card Accent KPI Strip */}
      <section aria-label="Sleep summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Today's Sleep (Sky Blue / Cyan accent) */}
          <div className="glass-card card-tint-sky glass-card-hover rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#B0B5CC]">
              <span>Today&apos;s Sleep</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#7DD3FC]/15">
                <BedDouble className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
              </span>
            </div>
            {summary.todayRecord ? (
              <>
                <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-[#FFF8F0]">
                  {formatDuration(todayMinutes)}
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  {todayMeetsGoal ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[#4ADE80]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Goal met
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#FDBA74]">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDuration(
                        targetMinutes - (todayMinutes ?? 0)
                      )}{' '}
                      below goal
                    </span>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-[#B0B5CC]">
                  Not logged
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('log-sleep', todayStr)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#7DD3FC] hover:text-[#FFF8F0]"
                >
                  <span>Log today&apos;s sleep</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {/* Card 2: Sleep Goal (Peach / Coral accent) */}
          <div className="glass-card card-tint-peach glass-card-hover rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#B0B5CC]">
              <span>Sleep Target</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDBA74]/18">
                <Target className="h-4 w-4 text-[#FDBA74]" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-[#FFF8F0]">
              {targetHoursLabel} hrs
            </p>
            <div className="mt-2 flex items-center justify-between text-xs text-[#B0B5CC]">
              <span className="font-mono tabular-nums">
                {targetMinutes} min · {preferences.profile_role}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('preferences')}
                className="font-medium text-[#FDBA74] hover:text-[#FFF8F0]"
              >
                Adjust
              </button>
            </div>
          </div>

          {/* Card 3: 7-Day Average (Soft Pink / Blush accent) */}
          <div className="glass-card card-tint-pink glass-card-hover rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#B0B5CC]">
              <span>7-Day Average</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F9A8D4]/18">
                <TrendingUp className="h-4 w-4 text-[#F9A8D4]" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-[#FFF8F0]">
              {avgMinutes !== null ? formatDuration(avgMinutes) : '—'}
            </p>
            <p className="mt-2 text-xs text-[#B0B5CC]">
              {avgDiff === null ? (
                'Log entries to calculate average'
              ) : avgDiff >= 0 ? (
                <span className="font-medium text-[#4ADE80]">
                  +{formatDuration(avgDiff)} above target
                </span>
              ) : (
                <span className="font-medium text-[#F9A8D4]">
                  {formatDuration(Math.abs(avgDiff))} below target
                </span>
              )}
            </p>
          </div>

          {/* Card 4: Weekly Consistency (Lavender / Violet accent) */}
          <div className="glass-card card-tint-lavender glass-card-hover rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#B0B5CC]">
              <span>Weekly Consistency</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#A995FF]/18">
                <Clock className="h-4 w-4 text-[#A995FF]" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-[#A995FF]">
              {summary.consistencyScore !== null
                ? `${summary.consistencyScore}%`
                : '—'}
            </p>
            <p className="mt-2 text-xs text-[#B0B5CC] tabular-nums">
              {summary.daysLogged > 0
                ? `${summary.daysMeetingGoal} of ${summary.daysLogged} nights met goal`
                : 'Needs at least 2 logged nights'}
            </p>
          </div>
        </div>
      </section>

      {/* Warm Cream Light-Surface Owlie Companion Card for Rich Light/Dark Depth */}
      <section
        aria-label="Owlie companion note"
        className="cream-card flex flex-col justify-between gap-4 rounded-2xl px-6 py-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-4">
          <div className="animate-float-gentle shrink-0">
            <OwlieMascot mood={owlieState.mood} sticker size={56} />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#0E1328]">
              Owlie · {owlieState.headline}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#334155]">
              {owlieState.copy}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('log-sleep', todayStr)}
          className="sleepsync-btn-primary inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl px-4 text-xs font-medium sm:self-center whitespace-nowrap"
        >
          <span>Quick Log</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </section>

      {/* Weekly Sleep Analytics Chart & Consistency Visualization */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Weekly Analytics Bar Chart */}
        <section className="glass-card rounded-2xl p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFF8F0]">
                Weekly Sleep Trend
              </h3>
              <p className="mt-0.5 text-xs text-[#B0B5CC]">
                Last 7 calendar days · Click any bar to inspect or log
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('trends')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7DD3FC] hover:text-[#FFF8F0] whitespace-nowrap"
            >
              <span>Full Analytics</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {records.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#7DD3FC]/25 bg-gradient-to-b from-[#7DD3FC]/[0.06] via-[#A995FF]/[0.05] to-[#F9A8D4]/[0.06] px-6 py-12 text-center">
              <OwlieMascot mood="sleeping" sticker size={64} />
              <h4 className="mt-3 font-display text-sm font-semibold text-[#FFF8F0]">
                No sleep records saved yet
              </h4>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#B0B5CC]">
                Add your first bedtime and wake-up record, or load the 10-day
                sample dataset to explore the charts.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('log-sleep')}
                  className="sleepsync-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
                >
                  Log First Sleep Entry
                </button>
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  className="rounded-xl border border-[#F5F3FF]/16 bg-[#161C38] px-4 py-2 text-xs font-medium text-[#FFF8F0] transition-colors hover:border-[#7DD3FC]/45"
                >
                  Load Sample Data
                </button>
              </div>
            </div>
          ) : (
            <SleepChart
              points={summary.chartPoints}
              targetHours={targetHoursNumber}
              onSelectDay={handleChartDayClick}
            />
          )}
        </section>

        {/* Sleep Consistency Visualization */}
        <section className="glass-card rounded-2xl p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFF8F0]">
                Sleep Consistency Window
              </h3>
              <p className="mt-0.5 text-xs text-[#B0B5CC]">
                {summary.bedtimeVarianceMinutes !== null
                  ? `Bedtime avg ${summary.averageBedtimeFormatted} (±${summary.bedtimeVarianceMinutes}m variance)`
                  : 'Log 2+ nights to measure bedtime rhythm'}
              </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#F9A8D4]">
              {summary.consistencyScore !== null
                ? `${summary.consistencyScore}%`
                : '—'}
            </span>
          </div>

          {records.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#F9A8D4]/25 bg-gradient-to-b from-[#F9A8D4]/[0.05] to-[#7DD3FC]/[0.05] px-4 text-center text-xs text-[#B0B5CC]">
              <OwlieMascot mood="thinking" sticker size={48} />
              <span>
                Sleep window alignment will appear once records are logged.
              </span>
            </div>
          ) : (
            <ConsistencyChart
              points={summary.chartPoints}
              reminderTime={preferences.reminder_time}
            />
          )}
        </section>
      </div>

      {/* Achievement Badges Computed Directly from Saved SQLite Records */}
      <AchievementBadges
        records={records}
        summary={summary}
        targetMinutes={targetMinutes}
      />

      {/* Deterministic Rule-Based Insights + Recent Sleep Logs */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Rule-Based Local Insights */}
        <section className="glass-card rounded-2xl p-6 xl:col-span-5">
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#FDBA74]"
                aria-hidden="true"
              />
              <h3 className="font-display text-base font-semibold text-[#FFF8F0]">
                Rule-Based Local Insights
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#B0B5CC]">
              Computed deterministically from your saved SQLite records—not
              AI-generated and not medical advice.
            </p>
          </div>

          <div className="divide-y divide-[#F5F3FF]/[0.08]">
            {insights.map((insight) => {
              const labelColor =
                insight.severity === 'positive'
                  ? 'text-[#7DD3FC]'
                  : insight.severity === 'caution'
                    ? 'text-[#FDBA74]'
                    : insight.severity === 'attention'
                      ? 'text-[#F9A8D4]'
                      : 'text-[#B0B5CC]';

              const statusText =
                insight.severity === 'positive'
                  ? 'On Track'
                  : insight.severity === 'caution'
                    ? 'Adjust'
                    : insight.severity === 'attention'
                      ? 'Low Sleep'
                      : 'Info';

              return (
                <article
                  key={insight.id}
                  className="py-3.5 first:pt-1 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#FFF8F0]">
                      {insight.title}
                    </h4>
                    <span
                      className={`shrink-0 text-xs font-medium ${labelColor}`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#B0B5CC]">
                    {insight.message}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] text-[#B0B5CC]/70">
                    {insight.ruleApplied}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Recent Sleep Activity */}
        <section className="glass-card rounded-2xl p-6 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#FFF8F0]">
                Recent Sleep Activity
              </h3>
              <p className="mt-0.5 text-xs text-[#B0B5CC]">
                Latest entries saved in SQLite
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7DD3FC] hover:text-[#FFF8F0] whitespace-nowrap"
            >
              <span>Full History ({records.length})</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#A995FF]/20 py-10 text-center">
              <OwlieMascot mood="sleeping" sticker size={52} />
              <p className="mt-3 text-sm text-[#B0B5CC]">
                No sleep entries recorded yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F5F3FF]/[0.08] text-xs font-medium text-[#B0B5CC]">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Sleep Window</th>
                    <th className="py-2.5 pr-4">Duration</th>
                    <th className="py-2.5 pr-4">Quality</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F3FF]/[0.06]">
                  {recentRecords.map((rec) => {
                    const durationMins = getLogDurationMinutes(rec);
                    const meetsGoal = durationMins >= targetMinutes;
                    return (
                      <tr
                        key={rec.id}
                        className="transition-colors hover:bg-[#F5F3FF]/[0.03]"
                      >
                        <td className="py-3 pr-4 font-medium text-[#FFF8F0]">
                          {formatDisplayDate(getLogDate(rec))}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#B0B5CC]">
                          {formatClockTime(getLogBedtime(rec))} →{' '}
                          {formatClockTime(getLogWakeupTime(rec))}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums">
                          <span
                            className={
                              meetsGoal ? 'text-[#7DD3FC]' : 'text-[#FDBA74]'
                            }
                          >
                            {formatDuration(durationMins)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#B0B5CC] tabular-nums">
                          {rec.quality}/5 · {QUALITY_LABELS[rec.quality]}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onEditRecord(rec)}
                            className="text-xs font-medium text-[#F9A8D4] hover:text-[#FFF8F0]"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
