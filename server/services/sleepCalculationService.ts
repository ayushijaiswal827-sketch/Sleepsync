import type {
  DailyChartPoint,
  InsightsResponse,
  PreferencesDTO,
  RuleBasedInsight,
  SleepLogDTO,
  SleepLogRow,
  WeeklySummary,
} from '../types/sleep.ts';

const MINUTES_PER_DAY = 24 * 60;

export function parseTimeToMinutes(timeStr: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hoursStr, minutesStr] = timeStr.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

export function calculateClockDurationMinutes(
  bedtime: string,
  wakeupTime: string
): number {
  const bedMins = parseTimeToMinutes(bedtime);
  const wakeMins = parseTimeToMinutes(wakeupTime);
  if (bedMins === null || wakeMins === null || wakeMins === bedMins) {
    return 0;
  }
  if (wakeMins > bedMins) {
    return wakeMins - bedMins;
  }
  return MINUTES_PER_DAY - bedMins + wakeMins;
}

export function extractTimeFromTimestamp(timestamp: string): string {
  const match = /T(\d{2}:\d{2})/.exec(timestamp);
  if (match && !/[Z+-]\d*:?\d*$/.test(timestamp)) {
    return match[1];
  }
  const dateObj = new Date(timestamp);
  if (Number.isNaN(dateObj.getTime())) {
    return '00:00';
  }
  return `${String(dateObj.getHours()).padStart(2, '0')}:${String(
    dateObj.getMinutes()
  ).padStart(2, '0')}`;
}

export function getLocalDateString(dateObj: Date = new Date()): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function extractDateFromTimestamp(timestamp: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})T/.exec(timestamp);
  if (match && !/[Z+-]\d*:?\d*$/.test(timestamp)) {
    return match[1];
  }
  const dateObj = new Date(timestamp);
  if (Number.isNaN(dateObj.getTime())) {
    return getLocalDateString();
  }
  return getLocalDateString(dateObj);
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  dateObj.setDate(dateObj.getDate() + deltaDays);
  return getLocalDateString(dateObj);
}

/**
 * Calculates sleep duration in minutes from ISO `bed_at` and `wake_at` timestamps,
 * handling overnight sleep crossing midnight accurately (e.g., 23:00 -> 07:00 = 480m).
 */
export function getDurationMinutesFromTimestamps(
  bedAt: string,
  wakeAt: string
): number {
  const bedMs = new Date(bedAt).getTime();
  const wakeMs = new Date(wakeAt).getTime();
  if (!Number.isNaN(bedMs) && !Number.isNaN(wakeMs)) {
    const diffMins = Math.round((wakeMs - bedMs) / 60000);
    if (diffMins > 0) {
      return diffMins;
    }
  }
  return calculateClockDurationMinutes(
    extractTimeFromTimestamp(bedAt),
    extractTimeFromTimestamp(wakeAt)
  );
}

export function toSleepLogDTO(row: SleepLogRow): SleepLogDTO {
  return {
    id: row.id,
    user_id: row.user_id,
    bed_at: row.bed_at,
    wake_at: row.wake_at,
    quality: row.quality,
    note: row.note,
    duration_minutes: getDurationMinutesFromTimestamps(row.bed_at, row.wake_at),
  };
}

export function formatDuration(totalMinutes: number | null): string {
  if (totalMinutes === null || Number.isNaN(totalMinutes) || totalMinutes <= 0) {
    return '0h 00m';
  }
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function formatClockTime(time24: string | null): string {
  if (!time24) return '—';
  const mins = parseTimeToMinutes(time24);
  if (mins === null) return '—';
  const hours24 = Math.floor(mins / 60);
  const minutes = mins % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

function formatTargetHours(targetMinutes: number): string {
  return (targetMinutes / 60).toFixed(1);
}

function shiftedMinutesToClock24(shiftedMinutes: number): string {
  const normalized =
    ((Math.round(shiftedMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) %
    MINUTES_PER_DAY;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function toOvernightBedtimeOffset(bedtime: string): number {
  const mins = parseTimeToMinutes(bedtime);
  if (mins === null) return 0;
  return mins >= 12 * 60 ? mins - MINUTES_PER_DAY : mins;
}

function getShortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { weekday: 'short' });
}

function getShortMonthDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function calculateStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Computes weekly analytics and consistency score directly from SQLite sleep_logs rows.
 */
export function computeWeeklySummary(
  logs: SleepLogDTO[],
  targetMinutes: number,
  windowDays: 7 | 14 = 7
): WeeklySummary {
  const todayStr = getLocalDateString();
  const sortedDesc = [...logs].sort((a, b) =>
    b.wake_at.localeCompare(a.wake_at)
  );
  const latestRecord = sortedDesc[0] ?? null;
  const todayRecord =
    sortedDesc.find((log) => extractDateFromTimestamp(log.wake_at) === todayStr) ??
    null;

  const logByDate = new Map<string, SleepLogDTO>();
  for (const log of sortedDesc) {
    const logDate = extractDateFromTimestamp(log.wake_at);
    if (!logByDate.has(logDate)) {
      logByDate.set(logDate, log);
    }
  }

  const chartPoints: DailyChartPoint[] = [];
  const windowLogs: SleepLogDTO[] = [];

  for (let offset = windowDays - 1; offset >= 0; offset--) {
    const date = addDaysToDateString(todayStr, -offset);
    const log = logByDate.get(date) ?? null;
    const durMins = log ? log.duration_minutes : null;
    if (log) {
      windowLogs.push(log);
    }
    chartPoints.push({
      date,
      shortDay: getShortDayLabel(date),
      shortDate: getShortMonthDay(date),
      durationMinutes: durMins,
      durationHours: durMins !== null ? Number((durMins / 60).toFixed(2)) : null,
      bedtime: log ? extractTimeFromTimestamp(log.bed_at) : null,
      wakeupTime: log ? extractTimeFromTimestamp(log.wake_at) : null,
      quality: log ? log.quality : null,
      meetsGoal: durMins !== null ? durMins >= targetMinutes : false,
      recordId: log ? log.id : null,
    });
  }

  const daysLogged = windowLogs.length;
  const daysMeetingGoal = windowLogs.filter(
    (log) => log.duration_minutes >= targetMinutes
  ).length;

  const averageDurationMinutes =
    daysLogged > 0
      ? Math.round(
          windowLogs.reduce((sum, log) => sum + log.duration_minutes, 0) /
            daysLogged
        )
      : null;

  const averageQuality =
    daysLogged > 0
      ? Number(
          (
            windowLogs.reduce((sum, log) => sum + log.quality, 0) / daysLogged
          ).toFixed(1)
        )
      : null;

  let consistencyScore: number | null = null;
  let bedtimeVarianceMinutes: number | null = null;
  let durationVarianceMinutes: number | null = null;
  let averageBedtimeFormatted: string | null = null;
  let averageWakeupFormatted: string | null = null;

  if (daysLogged > 0) {
    const bedOffsets = windowLogs.map((log) =>
      toOvernightBedtimeOffset(extractTimeFromTimestamp(log.bed_at))
    );
    const avgBedOffset =
      bedOffsets.reduce((a, b) => a + b, 0) / bedOffsets.length;
    averageBedtimeFormatted = formatClockTime(
      shiftedMinutesToClock24(avgBedOffset)
    );

    const wakeMins = windowLogs.map(
      (log) => parseTimeToMinutes(extractTimeFromTimestamp(log.wake_at)) ?? 420
    );
    const avgWake = wakeMins.reduce((a, b) => a + b, 0) / wakeMins.length;
    averageWakeupFormatted = formatClockTime(shiftedMinutesToClock24(avgWake));

    if (daysLogged >= 2) {
      const bedStd = Math.round(calculateStdDev(bedOffsets));
      const durStd = Math.round(
        calculateStdDev(windowLogs.map((log) => log.duration_minutes))
      );
      bedtimeVarianceMinutes = bedStd;
      durationVarianceMinutes = durStd;

      const bedtimePenalty = Math.min(50, (bedStd / 120) * 50);
      const durationPenalty = Math.min(50, (durStd / 120) * 50);
      consistencyScore = Math.max(
        0,
        Math.round(100 - bedtimePenalty - durationPenalty)
      );
    }
  }

  return {
    latestRecord,
    todayRecord,
    averageDurationMinutes,
    averageQuality,
    daysLogged,
    daysMeetingGoal,
    consistencyScore,
    bedtimeVarianceMinutes,
    durationVarianceMinutes,
    averageBedtimeFormatted,
    averageWakeupFormatted,
    chartPoints,
  };
}

/**
 * Deterministic rule-based insights computed from SQLite records.
 * Not AI-generated and not medical advice.
 */
export function generateRuleBasedInsights(
  logs: SleepLogDTO[],
  summary: WeeklySummary,
  preferences: PreferencesDTO
): InsightsResponse {
  const insights: RuleBasedInsight[] = [];
  const targetMinutes = preferences.target_minutes;
  const targetHoursLabel = formatTargetHours(targetMinutes);

  if (logs.length === 0) {
    insights.push({
      id: 'empty-state',
      title: 'Start logging to unlock rule-based insights',
      message:
        'Add your first bedtime and wake-up record to compute weekly averages, target alignment, and schedule consistency from your SQLite database.',
      ruleApplied: 'Rule: 0 records found in SQLite sleep_logs table',
      severity: 'neutral',
    });
  } else {
    if (summary.averageDurationMinutes !== null) {
      const diffMinutes = summary.averageDurationMinutes - targetMinutes;
      if (diffMinutes >= 0) {
        insights.push({
          id: 'goal-met',
          title: 'Weekly average meets your sleep goal',
          message: `Over the past 7 days (${summary.daysLogged} logged), you averaged ${formatDuration(
            summary.averageDurationMinutes
          )} against your ${targetHoursLabel}h target.`,
          ruleApplied: `Rule: 7-day average (${formatDuration(
            summary.averageDurationMinutes
          )}) ≥ target (${targetHoursLabel}h)`,
          severity: 'positive',
        });
      } else if (diffMinutes >= -45) {
        insights.push({
          id: 'goal-close',
          title: 'Slightly below your nightly goal',
          message: `Your 7-day average (${formatDuration(
            summary.averageDurationMinutes
          )}) is ${formatDuration(
            Math.abs(diffMinutes)
          )} shy of your ${targetHoursLabel}h target. Shifting bedtime 20–30 minutes earlier could close the gap.`,
          ruleApplied: 'Rule: 7-day average is within 45 min below target',
          severity: 'caution',
        });
      } else {
        insights.push({
          id: 'goal-deficit',
          title: 'Noticeable sleep deficit this week',
          message: `Your 7-day average is ${formatDuration(
            summary.averageDurationMinutes
          )}, which is ${formatDuration(
            Math.abs(diffMinutes)
          )} below your ${targetHoursLabel}h target. Prioritizing an earlier wind-down may help restore energy.`,
          ruleApplied: 'Rule: 7-day average is > 45 min below target',
          severity: 'attention',
        });
      }
    }

    const recentSorted = [...logs]
      .sort((a, b) => b.wake_at.localeCompare(a.wake_at))
      .slice(0, 3);
    const consecutiveShort =
      recentSorted.length >= 2 &&
      recentSorted.slice(0, 2).every((r) => r.duration_minutes < 360);

    if (consecutiveShort) {
      insights.push({
        id: 'short-streak',
        title: 'Two or more recent nights under 6 hours',
        message:
          'Your two most recent logs were both shorter than 6 hours. Consider planning a recovery night closer to your target duration.',
        ruleApplied: 'Rule: 2 most recent records < 360 minutes',
        severity: 'attention',
      });
    }

    if (
      summary.consistencyScore !== null &&
      summary.bedtimeVarianceMinutes !== null
    ) {
      if (summary.bedtimeVarianceMinutes <= 35) {
        insights.push({
          id: 'steady-bedtime',
          title: 'Steady bedtime rhythm',
          message: `Your bedtime varies by only ±${summary.bedtimeVarianceMinutes} minutes around ${summary.averageBedtimeFormatted}. A predictable sleep window supports easier wake-ups.`,
          ruleApplied: `Rule: Bedtime standard deviation ≤ 35 min (${summary.bedtimeVarianceMinutes} min)`,
          severity: 'positive',
        });
      } else if (summary.bedtimeVarianceMinutes > 60) {
        insights.push({
          id: 'irregular-bedtime',
          title: 'Wide bedtime variation detected',
          message: `Your bedtime shifts by ±${summary.bedtimeVarianceMinutes} minutes across the week. Aiming near your ${formatClockTime(
            preferences.reminder_time
          )} reminder time can stabilize your schedule.`,
          ruleApplied: `Rule: Bedtime standard deviation > 60 min (${summary.bedtimeVarianceMinutes} min)`,
          severity: 'caution',
        });
      }
    }

    const goalMetRecords = logs.filter(
      (r) => r.duration_minutes >= targetMinutes
    );
    const shortRecords = logs.filter((r) => r.duration_minutes < targetMinutes);

    if (goalMetRecords.length >= 2 && shortRecords.length >= 2) {
      const avgQualityMet =
        goalMetRecords.reduce((s, r) => s + r.quality, 0) /
        goalMetRecords.length;
      const avgQualityShort =
        shortRecords.reduce((s, r) => s + r.quality, 0) / shortRecords.length;

      if (avgQualityMet - avgQualityShort >= 0.6) {
        insights.push({
          id: 'quality-correlation',
          title: 'Higher sleep quality on target nights',
          message: `On nights meeting your ${targetHoursLabel}h goal, your average quality is ${avgQualityMet.toFixed(
            1
          )}/5 compared to ${avgQualityShort.toFixed(1)}/5 on shorter nights.`,
          ruleApplied:
            'Rule: Quality avg (goal met) − Quality avg (below goal) ≥ 0.6',
          severity: 'positive',
        });
      }
    }

    if (insights.length === 1 && summary.daysLogged < 3) {
      insights.push({
        id: 'more-days-needed',
        title: 'Log at least 3 nights for trend comparisons',
        message:
          'Consistency variance and quality-vs-duration comparisons become available once 3 or more nights are saved in SQLite.',
        ruleApplied: 'Rule: Logged days in 7-day window < 3',
        severity: 'neutral',
      });
    }
  }

  return {
    insights,
    meta: {
      generated_by: 'deterministic-rules',
      is_ai: false,
      is_medical_advice: false,
      disclaimer:
        'Computed deterministically from saved SQLite records using transparent if/else thresholds. Not AI-generated and not medical advice.',
    },
  };
}
