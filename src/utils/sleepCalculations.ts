import {
  DailyChartPoint,
  SleepFormInput,
  SleepLog,
  SleepQuality,
  WeeklySummary,
} from '../types/sleep';

const MINUTES_PER_DAY = 24 * 60;

export const QUALITY_LABELS: Record<SleepQuality, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Restful',
};

/**
 * Parses a "HH:MM" 24-hour time string into total minutes since 00:00.
 * Returns null if the format is invalid.
 */
export function parseTimeToMinutes(timeStr: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) {
    return null;
  }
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

/**
 * Calculates sleep duration in minutes between bedtime ("HH:MM") and wake-up time ("HH:MM").
 * Correctly handles crossing midnight:
 *   Example 1: 23:00 -> 07:00 = (1440 - 1380) + 420 = 480 minutes (8 hours)
 *   Example 2: 01:30 -> 08:30 = 510 - 90 = 420 minutes (7 hours)
 */
export function calculateSleepDurationMinutes(
  bedtime: string,
  wakeupTime: string
): number {
  const bedMins = parseTimeToMinutes(bedtime);
  const wakeMins = parseTimeToMinutes(wakeupTime);

  if (bedMins === null || wakeMins === null) {
    return 0;
  }

  if (wakeMins === bedMins) {
    return 0;
  }

  if (wakeMins > bedMins) {
    return wakeMins - bedMins;
  }

  return MINUTES_PER_DAY - bedMins + wakeMins;
}

/**
 * Builds local ISO-8601 `bed_at` and `wake_at` timestamps from a wake-up date,
 * bedtime ("HH:MM"), and wake-up time ("HH:MM").
 * When bedtime is later on the clock than wake-up time (crosses midnight),
 * `bed_at` is placed on the previous calendar day.
 */
export function buildBedAndWakeTimestamps(
  wakeupDate: string,
  bedtime: string,
  wakeupTime: string
): { bed_at: string; wake_at: string } {
  const crosses = crossesMidnight(bedtime, wakeupTime);
  const bedDate = crosses
    ? addDaysToDateString(wakeupDate, -1)
    : wakeupDate;
  return {
    bed_at: `${bedDate}T${bedtime}:00`,
    wake_at: `${wakeupDate}T${wakeupTime}:00`,
  };
}

/**
 * Computes sleep duration in minutes directly from `bed_at` and `wake_at` timestamps.
 */
export function getDurationMinutesFromTimestamps(
  bedAt: string,
  wakeAt: string
): number {
  const bedDate = new Date(bedAt);
  const wakeDate = new Date(wakeAt);
  const bedTime = bedDate.getTime();
  const wakeTime = wakeDate.getTime();

  if (Number.isNaN(bedTime) || Number.isNaN(wakeTime)) {
    return 0;
  }

  const diffMins = Math.round((wakeTime - bedTime) / 60000);
  if (diffMins > 0) {
    return diffMins;
  }

  // Fallback to clock-based midnight calculation if timestamps share a day anomalously
  return calculateSleepDurationMinutes(
    extractTimeFromTimestamp(bedAt),
    extractTimeFromTimestamp(wakeAt)
  );
}

export function getLogDurationMinutes(log: SleepLog): number {
  if (
    typeof log.duration_minutes === 'number' &&
    !Number.isNaN(log.duration_minutes) &&
    log.duration_minutes > 0
  ) {
    return log.duration_minutes;
  }
  return getDurationMinutesFromTimestamps(log.bed_at, log.wake_at);
}

/**
 * Extracts local calendar date ("YYYY-MM-DD") from a timestamp string.
 */
export function extractDateFromTimestamp(timestamp: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})T/.exec(timestamp);
  // If no timezone offset/Z is present, use literal local date portion directly
  if (match && !/[Z+-]\d*:?\d*$/.test(timestamp)) {
    return match[1];
  }
  const dateObj = new Date(timestamp);
  if (Number.isNaN(dateObj.getTime())) {
    return getLocalDateString();
  }
  return getLocalDateString(dateObj);
}

/**
 * Extracts local 24-hour "HH:MM" time string from a timestamp string.
 */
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

export function getLogDate(log: SleepLog): string {
  return extractDateFromTimestamp(log.wake_at);
}

export function getLogBedtime(log: SleepLog): string {
  return extractTimeFromTimestamp(log.bed_at);
}

export function getLogWakeupTime(log: SleepLog): string {
  return extractTimeFromTimestamp(log.wake_at);
}

/**
 * Returns true when wake-up time falls on the calendar day after bedtime.
 */
export function crossesMidnight(bedtime: string, wakeupTime: string): boolean {
  const bedMins = parseTimeToMinutes(bedtime);
  const wakeMins = parseTimeToMinutes(wakeupTime);
  if (bedMins === null || wakeMins === null) return false;
  return wakeMins < bedMins;
}

/**
 * Formats minutes as "8h 00m" or "7h 30m".
 */
export function formatDuration(totalMinutes: number | null): string {
  if (totalMinutes === null || Number.isNaN(totalMinutes) || totalMinutes <= 0) {
    return '0h 00m';
  }
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

/**
 * Formats minutes as decimal hours, e.g. "8.0h".
 */
export function formatTargetHours(targetMinutes: number): string {
  return (targetMinutes / 60).toFixed(1);
}

/**
 * Formats 24-hour "HH:MM" into friendly 12-hour "11:00 PM" display.
 */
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

function shiftedMinutesToClock24(shiftedMinutes: number): string {
  const normalized =
    ((Math.round(shiftedMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) %
    MINUTES_PER_DAY;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function toOvernightBedtimeOffset(bedtime: string): number {
  const mins = parseTimeToMinutes(bedtime);
  if (mins === null) return 0;
  return mins >= 12 * 60 ? mins - MINUTES_PER_DAY : mins;
}

export function getLocalDateString(dateObj: Date = new Date()): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  dateObj.setDate(dateObj.getDate() + deltaDays);
  return getLocalDateString(dateObj);
}

export function formatDisplayDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getShortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { weekday: 'short' });
}

export function getShortMonthDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export interface ValidationResult {
  isValid: boolean;
  errors: Partial<Record<keyof SleepFormInput | 'duration', string>>;
  calculatedMinutes: number;
}

/**
 * Validates user input before saving a sleep log.
 */
export function validateSleepRecordInput(
  input: SleepFormInput
): ValidationResult {
  const errors: ValidationResult['errors'] = {};
  const todayStr = getLocalDateString();

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'Please select a valid date.';
  } else if (input.date > todayStr) {
    errors.date =
      'Future dates cannot be logged yet. Choose today or an earlier date.';
  }

  const bedMins = parseTimeToMinutes(input.bedtime);
  if (bedMins === null) {
    errors.bedtime = 'Please enter a valid bedtime (HH:MM).';
  }

  const wakeMins = parseTimeToMinutes(input.wakeupTime);
  if (wakeMins === null) {
    errors.wakeupTime = 'Please enter a valid wake-up time (HH:MM).';
  }

  const calculatedMinutes = calculateSleepDurationMinutes(
    input.bedtime,
    input.wakeupTime
  );

  if (bedMins !== null && wakeMins !== null) {
    if (calculatedMinutes === 0) {
      errors.duration =
        'Bedtime and wake-up time cannot be identical (0 hours of sleep).';
    } else if (calculatedMinutes < 15) {
      errors.duration =
        'Sleep duration must be at least 15 minutes to be logged.';
    } else if (calculatedMinutes > 18 * 60) {
      errors.duration =
        'Duration exceeds 18 hours. Please double-check AM/PM times.';
    }
  }

  if (![1, 2, 3, 4, 5].includes(input.quality)) {
    errors.quality = 'Select a sleep quality rating between 1 and 5.';
  }

  if (input.note.length > 280) {
    errors.note = 'Notes must be 280 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    calculatedMinutes,
  };
}

function calculateStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Computes weekly/window summary statistics, chart points, and consistency score
 * directly from SleepLog records (`bed_at`, `wake_at`, `quality`).
 */
export function computeWeeklySummary(
  logs: SleepLog[],
  targetMinutes: number,
  windowDays = 7,
  endOffsetDays = 0
): WeeklySummary {
  const todayStr = getLocalDateString();
  const sortedDesc = [...logs].sort((a, b) =>
    b.wake_at.localeCompare(a.wake_at)
  );
  const latestRecord = sortedDesc[0] ?? null;
  const todayRecord =
    sortedDesc.find((log) => getLogDate(log) === todayStr) ?? null;

  const logByDate = new Map<string, SleepLog>();
  for (const log of sortedDesc) {
    const logDate = getLogDate(log);
    if (!logByDate.has(logDate)) {
      logByDate.set(logDate, log);
    }
  }

  const chartPoints: DailyChartPoint[] = [];
  const windowLogs: SleepLog[] = [];

  for (
    let offset = endOffsetDays + windowDays - 1;
    offset >= endOffsetDays;
    offset--
  ) {
    const date = addDaysToDateString(todayStr, -offset);
    const log = logByDate.get(date) ?? null;
    const durMins = log ? getLogDurationMinutes(log) : null;
    if (log) {
      windowLogs.push(log);
    }
    chartPoints.push({
      date,
      shortDay: getShortDayLabel(date),
      shortDate: getShortMonthDay(date),
      durationMinutes: durMins,
      durationHours: durMins !== null ? Number((durMins / 60).toFixed(2)) : null,
      bedtime: log ? getLogBedtime(log) : null,
      wakeupTime: log ? getLogWakeupTime(log) : null,
      quality: log ? log.quality : null,
      meetsGoal: durMins !== null ? durMins >= targetMinutes : false,
      recordId: log ? log.id : null,
    });
  }

  const daysLogged = windowLogs.length;
  const daysMeetingGoal = windowLogs.filter(
    (log) => getLogDurationMinutes(log) >= targetMinutes
  ).length;

  const averageDurationMinutes =
    daysLogged > 0
      ? Math.round(
          windowLogs.reduce(
            (sum, log) => sum + getLogDurationMinutes(log),
            0
          ) / daysLogged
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
      toOvernightBedtimeOffset(getLogBedtime(log))
    );
    const avgBedOffset =
      bedOffsets.reduce((a, b) => a + b, 0) / bedOffsets.length;
    averageBedtimeFormatted = formatClockTime(
      shiftedMinutesToClock24(avgBedOffset)
    );

    const wakeMins = windowLogs.map(
      (log) => parseTimeToMinutes(getLogWakeupTime(log)) ?? 420
    );
    const avgWake = wakeMins.reduce((a, b) => a + b, 0) / wakeMins.length;
    averageWakeupFormatted = formatClockTime(shiftedMinutesToClock24(avgWake));

    if (daysLogged >= 2) {
      const bedStd = Math.round(calculateStdDev(bedOffsets));
      const durStd = Math.round(
        calculateStdDev(windowLogs.map((log) => getLogDurationMinutes(log)))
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

export interface WeeklyComparisonMetrics {
  currentWeek: WeeklySummary;
  previousWeek: WeeklySummary;
  hasSufficientData: boolean;
  durationDeltaMinutes: number | null;
  qualityDelta: number | null;
  consistencyDelta: number | null;
  goalNightsDelta: number | null;
}

/**
 * Compares the current 7-day window (days -6..0) with the previous 7-day window
 * (days -13..-7) using only real saved sleep records.
 */
export function computeWeeklyComparison(
  logs: SleepLog[],
  targetMinutes: number,
  currentSummary?: WeeklySummary
): WeeklyComparisonMetrics {
  const currentWeek =
    currentSummary && currentSummary.chartPoints.length === 7
      ? currentSummary
      : computeWeeklySummary(logs, targetMinutes, 7, 0);
  const previousWeek = computeWeeklySummary(logs, targetMinutes, 7, 7);

  const hasSufficientData =
    currentWeek.daysLogged >= 2 && previousWeek.daysLogged >= 2;

  const durationDeltaMinutes =
    hasSufficientData &&
    currentWeek.averageDurationMinutes !== null &&
    previousWeek.averageDurationMinutes !== null
      ? currentWeek.averageDurationMinutes - previousWeek.averageDurationMinutes
      : null;

  const qualityDelta =
    hasSufficientData &&
    currentWeek.averageQuality !== null &&
    previousWeek.averageQuality !== null
      ? Number(
          (currentWeek.averageQuality - previousWeek.averageQuality).toFixed(1)
        )
      : null;

  const consistencyDelta =
    hasSufficientData &&
    currentWeek.consistencyScore !== null &&
    previousWeek.consistencyScore !== null
      ? currentWeek.consistencyScore - previousWeek.consistencyScore
      : null;

  const goalNightsDelta = hasSufficientData
    ? currentWeek.daysMeetingGoal - previousWeek.daysMeetingGoal
    : null;

  return {
    currentWeek,
    previousWeek,
    hasSufficientData,
    durationDeltaMinutes,
    qualityDelta,
    consistencyDelta,
    goalNightsDelta,
  };
}

/**
 * Generates a downloadable CSV string from SleepLog records (RFC 4180 escaped).
 */
export function recordsToCSV(logs: SleepLog[]): string {
  const header = [
    'id',
    'user_id',
    'bed_at',
    'wake_at',
    'duration_minutes',
    'duration_formatted',
    'quality',
    'note',
  ];

  const sorted = [...logs].sort((a, b) => b.wake_at.localeCompare(a.wake_at));

  const escapeCell = (value: string | number) => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = sorted.map((log) => {
    const durationMins = getLogDurationMinutes(log);
    return [
      log.id,
      log.user_id,
      log.bed_at,
      log.wake_at,
      durationMins,
      formatDuration(durationMins),
      log.quality,
      log.note,
    ]
      .map(escapeCell)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}
