import { DailyChartPoint } from '../types/sleep';
import {
  formatClockTime,
  parseTimeToMinutes,
  toOvernightBedtimeOffset,
} from '../utils/sleepCalculations';

interface ConsistencyChartProps {
  points: DailyChartPoint[];
  reminderTime: string;
}

/**
 * Visualizes bedtime-to-wakeup windows across an overnight axis
 * centered around midnight (from 20:00 to 12:00 next day).
 */
export function ConsistencyChart({
  points,
  reminderTime,
}: ConsistencyChartProps) {
  const MIN_AXIS = -4 * 60; // 20:00 (8:00 PM)
  const MAX_AXIS = 12 * 60; // 12:00 (12:00 PM)
  const AXIS_SPAN = MAX_AXIS - MIN_AXIS; // 16 hours

  const axisMarks = [
    { offset: -240, label: '8 PM' },
    { offset: -120, label: '10 PM' },
    { offset: 0, label: '12 AM' },
    { offset: 120, label: '2 AM' },
    { offset: 240, label: '4 AM' },
    { offset: 360, label: '6 AM' },
    { offset: 480, label: '8 AM' },
    { offset: 600, label: '10 AM' },
  ];

  const toPercent = (offsetMins: number) => {
    const clamped = Math.max(MIN_AXIS, Math.min(MAX_AXIS, offsetMins));
    return ((clamped - MIN_AXIS) / AXIS_SPAN) * 100;
  };

  const reminderOffset = toOvernightBedtimeOffset(reminderTime);
  const reminderLeftPct = toPercent(reminderOffset);
  const midnightPct = toPercent(0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#B0B5CC]">
        <span>Overnight sleep window (midnight marked in center)</span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3 rounded-xs bg-gradient-to-r from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4]" />
            Sleep span
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-0.5 bg-[#FDBA74]" />
            Reminder ({formatClockTime(reminderTime)})
          </span>
        </div>
      </div>

      {/* Axis Labels */}
      <div className="relative ml-20 hidden h-5 sm:block">
        {axisMarks.map((mark) => (
          <span
            key={mark.offset}
            style={{ left: `${toPercent(mark.offset)}%` }}
            className={`absolute -translate-x-1/2 font-mono text-[10px] tabular-nums ${
              mark.offset === 0
                ? 'font-semibold text-[#7DD3FC]'
                : 'text-[#B0B5CC]'
            }`}
          >
            {mark.label}
          </span>
        ))}
      </div>

      {/* Rows */}
      <div className="space-y-2">
        {points.map((point) => {
          const hasRecord = point.bedtime && point.wakeupTime;
          let startPct = 0;
          let widthPct = 0;

          if (hasRecord && point.bedtime && point.wakeupTime) {
            const bedOffset = toOvernightBedtimeOffset(point.bedtime);
            const wakeRaw = parseTimeToMinutes(point.wakeupTime) ?? 420;
            const wakeOffset =
              wakeRaw < bedOffset
                ? wakeRaw
                : wakeRaw >= 12 * 60
                  ? wakeRaw - 1440
                  : wakeRaw;
            const adjustedWake =
              wakeOffset <= bedOffset ? wakeOffset + 1440 : wakeOffset;

            startPct = toPercent(bedOffset);
            const endPct = toPercent(adjustedWake);
            widthPct = Math.max(2, endPct - startPct);
          }

          return (
            <div key={point.date} className="flex items-center gap-3">
              <div className="w-20 shrink-0 text-xs">
                <span className="font-medium text-[#FFF8F0]">
                  {point.shortDay}
                </span>{' '}
                <span className="text-[#B0B5CC]">{point.shortDate}</span>
              </div>

              <div className="relative h-8 flex-1 overflow-hidden rounded-lg border border-[#F5F3FF]/[0.08] bg-[#0E1328]/70">
                {/* Midnight Reference Line */}
                <div
                  style={{ left: `${midnightPct}%` }}
                  className="absolute inset-y-0 w-px bg-[#7DD3FC]/35"
                  title="Midnight (12:00 AM)"
                />

                {/* Bedtime Reminder Line */}
                <div
                  style={{ left: `${reminderLeftPct}%` }}
                  className="absolute inset-y-0 w-0.5 bg-[#FDBA74]/80"
                  title={`Reminder: ${formatClockTime(reminderTime)}`}
                />

                {hasRecord ? (
                  <div
                    style={{
                      left: `${startPct}%`,
                      width: `${widthPct}%`,
                    }}
                    className={`absolute top-1.5 bottom-1.5 flex items-center justify-between rounded-md px-2 font-mono text-[10px] font-medium tabular-nums ${
                      point.meetsGoal
                        ? 'bg-gradient-to-r from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4] text-[#0E1328] shadow-[0_0_12px_rgba(125,211,252,0.3)]'
                        : 'border border-[#FDBA74]/35 bg-gradient-to-r from-[#5B4D96]/90 to-[#8A5A7E]/85 text-[#FFF8F0]'
                    }`}
                  >
                    <span className="truncate">
                      {formatClockTime(point.bedtime)}
                    </span>
                    <span className="hidden truncate sm:inline">
                      {formatClockTime(point.wakeupTime)}
                    </span>
                  </div>
                ) : (
                  <div className="flex h-full items-center px-3 text-[11px] text-[#B0B5CC]/55">
                    No entry logged
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
