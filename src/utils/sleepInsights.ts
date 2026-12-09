import {
  RuleBasedInsight,
  SleepLog,
  SleepPreferences,
  WeeklySummary,
} from '../types/sleep';
import {
  formatClockTime,
  formatDuration,
  formatTargetHours,
  getLogDurationMinutes,
} from './sleepCalculations';

/**
 * Rule-Based Local Sleep Insights Engine
 * ---------------------------------------
 * IMPORTANT: All insights below are computed deterministically in the browser
 * using transparent if/else thresholds on the user's logged records.
 * They are NOT AI-generated and do NOT constitute medical advice.
 */
export function generateRuleBasedInsights(
  logs: SleepLog[],
  summary: WeeklySummary,
  preferences: SleepPreferences
): RuleBasedInsight[] {
  const insights: RuleBasedInsight[] = [];
  const targetMinutes = preferences.target_minutes;
  const targetHoursLabel = formatTargetHours(targetMinutes);

  if (logs.length === 0) {
    insights.push({
      id: 'empty-state',
      title: 'Start logging to unlock local pattern rules',
      message:
        'Add your first bedtime and wake-up record to compute weekly averages, target alignment, and schedule consistency directly in your browser.',
      ruleApplied: 'Rule: 0 records found in Local Storage',
      severity: 'neutral',
    });
    return insights;
  }

  // Rule 1: 7-day average vs. user target_minutes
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

  // Rule 2: Consecutive short nights (< 6 hours = 360 mins)
  const recentSorted = [...logs]
    .sort((a, b) => b.wake_at.localeCompare(a.wake_at))
    .slice(0, 3);
  const consecutiveShort =
    recentSorted.length >= 2 &&
    recentSorted.slice(0, 2).every((r) => getLogDurationMinutes(r) < 360);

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

  // Rule 3: Bedtime consistency check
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

  // Rule 4: Quality vs. goal comparison
  const goalMetRecords = logs.filter(
    (r) => getLogDurationMinutes(r) >= targetMinutes
  );
  const shortRecords = logs.filter(
    (r) => getLogDurationMinutes(r) < targetMinutes
  );

  if (goalMetRecords.length >= 2 && shortRecords.length >= 2) {
    const avgQualityMet =
      goalMetRecords.reduce((s, r) => s + r.quality, 0) / goalMetRecords.length;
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
        'Consistency variance and quality-vs-duration comparisons become available once 3 or more nights are saved locally.',
      ruleApplied: 'Rule: Logged days in 7-day window < 3',
      severity: 'neutral',
    });
  }

  return insights;
}
