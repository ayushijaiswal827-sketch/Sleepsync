import { SleepLog } from '../types/sleep';
import {
  formatClockTime,
  formatDisplayDate,
  formatDuration,
  formatTargetHours,
  getLogBedtime,
  getLogDate,
  getLogDurationMinutes,
  getLogWakeupTime,
  QUALITY_LABELS,
} from '../utils/sleepCalculations';

interface CircularSleepGaugeProps {
  record: SleepLog | null;
  targetMinutes: number;
  isToday: boolean;
}

export function CircularSleepGauge({
  record,
  targetMinutes,
  isToday,
}: CircularSleepGaugeProps) {
  const size = 228;
  const strokeWidth = 15;
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;

  const safeTarget = Math.max(60, targetMinutes);
  const targetHoursLabel = formatTargetHours(safeTarget);
  const durationMinutes = record ? getLogDurationMinutes(record) : 0;
  const rawProgress = durationMinutes / safeTarget;
  const clampedProgress = Math.max(0, Math.min(1, rawProgress));
  const percentage = Math.round(rawProgress * 100);
  const strokeDashoffset = circumference * (1 - clampedProgress);
  const goalMet = durationMinutes >= safeTarget;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center">
        {/* Dual pastel ambient glow behind ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-44 w-44 rounded-full bg-gradient-to-tr from-[#7DD3FC]/25 via-[#A995FF]/22 to-[#F9A8D4]/25 blur-2xl"
        />

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={
            record
              ? `Sleep duration ${formatDuration(durationMinutes)}, ${percentage}% of ${targetHoursLabel} hour goal`
              : `No sleep logged yet against ${targetHoursLabel} hour goal`
          }
        >
          <defs>
            <linearGradient
              id="sleepsync-gauge-gradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="50%" stopColor="#A995FF" />
              <stop offset="100%" stopColor="#F9A8D4" />
            </linearGradient>
            <linearGradient
              id="sleepsync-gauge-met"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="35%" stopColor="#A995FF" />
              <stop offset="70%" stopColor="#F9A8D4" />
              <stop offset="100%" stopColor="#FDBA74" />
            </linearGradient>
          </defs>

          {/* Background Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(245, 243, 255, 0.09)"
            strokeWidth={strokeWidth}
          />

          {/* Progress Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={
              goalMet
                ? 'url(#sleepsync-gauge-met)'
                : 'url(#sleepsync-gauge-gradient)'
            }
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={record ? strokeDashoffset : circumference}
            style={{
              transition:
                'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="text-[11px] font-medium text-[#B0B5CC]">
            {record
              ? isToday
                ? "Today's Sleep"
                : 'Latest Logged'
              : 'Nightly Target'}
          </span>
          <span className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#FFF8F0]">
            {record ? formatDuration(durationMinutes) : `${targetHoursLabel}h`}
          </span>
          <span
            className={`mt-1 font-mono text-xs tabular-nums ${
              record && goalMet ? 'text-[#FDBA74]' : 'text-[#7DD3FC]'
            }`}
          >
            {record
              ? `${percentage}% of ${targetHoursLabel}h goal`
              : 'No entry logged yet'}
          </span>
        </div>
      </div>

      {/* Supporting Window Metadata */}
      {record && (
        <div className="mt-3 text-center text-xs text-[#B0B5CC]">
          <p className="font-mono tabular-nums text-[#FFF8F0]">
            {formatClockTime(getLogBedtime(record))} →{' '}
            {formatClockTime(getLogWakeupTime(record))}
          </p>
          <p className="mt-1 text-[11px] text-[#B0B5CC]">
            {formatDisplayDate(getLogDate(record))} · Quality {record.quality}/5
            ({QUALITY_LABELS[record.quality]})
          </p>
        </div>
      )}
    </div>
  );
}
