import {
  Award,
  Flame,
  Moon,
  Sparkles,
  Sunrise,
  Target,
} from 'lucide-react';
import { SleepLog, WeeklySummary } from '../types/sleep';
import {
  addDaysToDateString,
  formatTargetHours,
  getLogDate,
  getLogDurationMinutes,
} from '../utils/sleepCalculations';

interface AchievementBadgesProps {
  records: SleepLog[];
  summary: WeeklySummary;
  targetMinutes: number;
}

interface BadgeItem {
  id: string;
  title: string;
  description: string;
  progressText: string;
  unlocked: boolean;
  icon: typeof Award;
  accentBg: string;
  accentBorder: string;
  iconBg: string;
  iconColor: string;
  badgeTextColor: string;
}

function computeBestGoalStreak(
  records: SleepLog[],
  targetMinutes: number
): number {
  const metDates = new Set<string>();
  for (const rec of records) {
    if (getLogDurationMinutes(rec) >= targetMinutes) {
      metDates.add(getLogDate(rec));
    }
  }
  const sortedDates = Array.from(metDates).sort();
  if (sortedDates.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    if (addDaysToDateString(sortedDates[i - 1], 1) === sortedDates[i]) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function AchievementBadges({
  records,
  summary,
  targetMinutes,
}: AchievementBadgesProps) {
  const targetHoursLabel = formatTargetHours(targetMinutes);
  const totalLogs = records.length;
  const goalMetCount = records.filter(
    (r) => getLogDurationMinutes(r) >= targetMinutes
  ).length;
  const bestStreak = computeBestGoalStreak(records, targetMinutes);
  const restfulCount = records.filter((r) => r.quality >= 4).length;
  const steadyUnlocked =
    summary.daysLogged >= 3 &&
    summary.consistencyScore !== null &&
    summary.consistencyScore >= 75;

  const badges: BadgeItem[] = [
    {
      id: 'first-night',
      title: 'First Light',
      description: 'Saved your first sleep entry in SQLite',
      progressText: totalLogs >= 1 ? 'Unlocked' : '0 / 1 night',
      unlocked: totalLogs >= 1,
      icon: Sunrise,
      accentBg: 'from-[#38BDF8]/18 via-[#191D38] to-[#161C38]',
      accentBorder: 'border-[#7DD3FC]/40',
      iconBg: 'bg-[#7DD3FC]/18',
      iconColor: 'text-[#7DD3FC]',
      badgeTextColor: 'text-[#7DD3FC]',
    },
    {
      id: 'goal-keeper',
      title: 'Target Reached',
      description: `Slept at least ${targetHoursLabel}h in a logged night`,
      progressText:
        goalMetCount >= 1
          ? `${goalMetCount} ${goalMetCount === 1 ? 'night' : 'nights'} met`
          : `0 / 1 night ≥ ${targetHoursLabel}h`,
      unlocked: goalMetCount >= 1,
      icon: Target,
      accentBg: 'from-[#FB923C]/18 via-[#191D38] to-[#161C38]',
      accentBorder: 'border-[#FDBA74]/40',
      iconBg: 'bg-[#FDBA74]/18',
      iconColor: 'text-[#FDBA74]',
      badgeTextColor: 'text-[#FDBA74]',
    },
    {
      id: 'three-night-streak',
      title: '3-Night Streak',
      description: `3 consecutive days meeting ${targetHoursLabel}h`,
      progressText:
        bestStreak >= 3
          ? `Best: ${bestStreak} nights`
          : `${Math.min(bestStreak, 3)} / 3 consecutive`,
      unlocked: bestStreak >= 3,
      icon: Flame,
      accentBg: 'from-[#F472B6]/18 via-[#191D38] to-[#161C38]',
      accentBorder: 'border-[#F9A8D4]/40',
      iconBg: 'bg-[#F9A8D4]/18',
      iconColor: 'text-[#F9A8D4]',
      badgeTextColor: 'text-[#F9A8D4]',
    },
    {
      id: 'steady-rhythm',
      title: 'Steady Rhythm',
      description: '7-day consistency ≥ 75% (3+ nights)',
      progressText: steadyUnlocked
        ? `${summary.consistencyScore}% score`
        : summary.consistencyScore !== null
          ? `${summary.consistencyScore}% / 75%`
          : 'Needs ≥ 3 nights',
      unlocked: steadyUnlocked,
      icon: Sparkles,
      accentBg: 'from-[#A995FF]/20 via-[#191D38] to-[#161C38]',
      accentBorder: 'border-[#A995FF]/45',
      iconBg: 'bg-[#A995FF]/18',
      iconColor: 'text-[#A995FF]',
      badgeTextColor: 'text-[#A995FF]',
    },
    {
      id: 'seven-nights',
      title: 'Week of Rest',
      description: '7 or more nights recorded in history',
      progressText:
        totalLogs >= 7 ? `${totalLogs} total nights` : `${totalLogs} / 7 nights`,
      unlocked: totalLogs >= 7,
      icon: Award,
      accentBg: 'from-[#E7C98A]/20 via-[#191D38] to-[#161C38]',
      accentBorder: 'border-[#E7C98A]/45',
      iconBg: 'bg-[#E7C98A]/18',
      iconColor: 'text-[#E7C98A]',
      badgeTextColor: 'text-[#E7C98A]',
    },
    {
      id: 'restful-nights',
      title: 'Deep Recharge',
      description: '3 nights rated 4/5 or 5/5 quality',
      progressText:
        restfulCount >= 3
          ? `${restfulCount} restful nights`
          : `${restfulCount} / 3 nights`,
      unlocked: restfulCount >= 3,
      icon: Moon,
      accentBg: 'from-[#67E8F9]/18 via-[#191D38] to-[#161C38]',
      accentBorder: 'border-[#67E8F9]/40',
      iconBg: 'bg-[#67E8F9]/18',
      iconColor: 'text-[#67E8F9]',
      badgeTextColor: 'text-[#67E8F9]',
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <section
      aria-label="Sleep habit achievement badges"
      className="glass-card rounded-2xl p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[#F5F3FF]">
            Sleep Milestones &amp; Achievement Badges
          </h3>
          <p className="mt-0.5 text-xs text-[#B0B5CC]">
            Earned directly from your saved SQLite records and {targetHoursLabel}h
            nightly target
          </p>
        </div>
        <span className="font-mono text-xs font-medium tabular-nums text-[#E7C98A]">
          {unlockedCount} of {badges.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => {
          const Icon = badge.icon;
          return (
            <div
              key={badge.id}
              className={`rounded-xl border p-4 transition-all duration-150 ${
                badge.unlocked
                  ? `bg-gradient-to-br ${badge.accentBg} ${badge.accentBorder} shadow-[0_10px_24px_-14px_rgba(169,149,255,0.45)]`
                  : 'border-[#F5F3FF]/[0.07] bg-[#0E1328]/55 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    badge.unlocked ? badge.iconBg : 'bg-[#F5F3FF]/[0.06]'
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 ${
                      badge.unlocked ? badge.iconColor : 'text-[#B0B5CC]/60'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="truncate text-sm font-semibold text-[#F5F3FF]">
                      {badge.title}
                    </h4>
                    <span
                      className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${
                        badge.unlocked
                          ? badge.badgeTextColor
                          : 'text-[#B0B5CC]/75'
                      }`}
                    >
                      {badge.unlocked ? 'Earned' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#B0B5CC]">
                    {badge.description}
                  </p>
                  <p
                    className={`mt-2 font-mono text-[11px] tabular-nums ${
                      badge.unlocked ? badge.badgeTextColor : 'text-[#B0B5CC]/80'
                    }`}
                  >
                    {badge.progressText}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
