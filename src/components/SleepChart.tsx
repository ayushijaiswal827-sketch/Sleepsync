import { useState } from 'react';
import { DailyChartPoint } from '../types/sleep';
import {
  formatClockTime,
  formatDuration,
  QUALITY_LABELS,
} from '../utils/sleepCalculations';

interface SleepChartProps {
  points: DailyChartPoint[];
  targetHours: number;
  onSelectDay?: (point: DailyChartPoint) => void;
}

export function SleepChart({
  points,
  targetHours,
  onSelectDay,
}: SleepChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxChartHours = Math.max(
    10,
    Math.ceil(targetHours + 1.5),
    ...points.map((p) => (p.durationHours ? Math.ceil(p.durationHours) : 0))
  );

  const chartHeight = 228;
  const topPadding = 18;
  const bottomPadding = 40;
  const plotHeight = chartHeight - topPadding - bottomPadding;
  const svgWidth = Math.max(560, points.length * 64);

  const yTicks = [0, 3, 6, 9, maxChartHours].filter(
    (v, idx, arr) => v <= maxChartHours && arr.indexOf(v) === idx
  );

  const getY = (hours: number) => {
    const clamped = Math.max(0, Math.min(maxChartHours, hours));
    return topPadding + plotHeight - (clamped / maxChartHours) * plotHeight;
  };

  const targetY = getY(targetHours);
  const activePoint =
    hoveredIndex !== null ? points[hoveredIndex] ?? null : null;

  return (
    <div className="space-y-4">
      {/* Interactive Details Strip */}
      <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5F3FF]/[0.09] bg-[#0E1328]/75 px-4 py-2.5 text-xs">
        {activePoint ? (
          activePoint.durationMinutes !== null ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#FFF8F0]">
              <span className="font-semibold text-[#FFF8F0]">
                {activePoint.shortDay}, {activePoint.shortDate}
              </span>
              <span className="text-[#B0B5CC]/40" aria-hidden="true">
                ·
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  activePoint.meetsGoal ? 'text-[#7DD3FC]' : 'text-[#FDBA74]'
                }`}
              >
                {formatDuration(activePoint.durationMinutes)}
              </span>
              <span className="text-[#B0B5CC]/40" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#B0B5CC]">
                {formatClockTime(activePoint.bedtime)} to{' '}
                {formatClockTime(activePoint.wakeupTime)}
              </span>
              {activePoint.quality && (
                <>
                  <span className="text-[#B0B5CC]/40" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#F9A8D4]">
                    Quality {activePoint.quality}/5 (
                    {QUALITY_LABELS[activePoint.quality]})
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[#B0B5CC]">
              <span className="font-medium text-[#FFF8F0]">
                {activePoint.shortDay}, {activePoint.shortDate}
              </span>
              <span aria-hidden="true">·</span>
              <span>No sleep logged yet. Click column to log this date.</span>
            </div>
          )
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-4 text-[#B0B5CC]">
            <span>Hover or focus any day column to inspect nightly details</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-gradient-to-br from-[#7DD3FC] to-[#A995FF]" />
                Meets {targetHours.toFixed(1)}h goal
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-gradient-to-br from-[#FDBA74] to-[#F9A8D4]" />
                Below goal
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Responsive SVG Bar Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${chartHeight}`}
          className="h-[238px] w-full min-w-[460px] select-none"
          role="img"
          aria-label="Nightly sleep duration chart"
        >
          <defs>
            <linearGradient id="bar-goal-met" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="50%" stopColor="#A995FF" />
              <stop offset="100%" stopColor="#8374E8" />
            </linearGradient>
            <linearGradient id="bar-below-goal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#F9A8D4" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#6E5D9E" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={42}
                  y1={y}
                  x2={svgWidth - 16}
                  y2={y}
                  stroke="rgba(245, 243, 255, 0.08)"
                  strokeWidth={1}
                />
                <text
                  x={34}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#B0B5CC] font-mono text-[11px] tabular-nums"
                >
                  {tick}h
                </text>
              </g>
            );
          })}

          {/* Target Sleep Goal Line */}
          <line
            x1={42}
            y1={targetY}
            x2={svgWidth - 16}
            y2={targetY}
            stroke="#FDBA74"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            opacity={0.85}
          />
          <text
            x={svgWidth - 18}
            y={targetY - 6}
            textAnchor="end"
            className="fill-[#FDBA74] font-mono text-[10px] font-medium tabular-nums"
          >
            Goal {targetHours.toFixed(1)}h
          </text>

          {/* Day Columns */}
          {points.map((point, index) => {
            const plotWidth = svgWidth - 58;
            const slotWidth = plotWidth / points.length;
            const barWidth = Math.min(34, Math.max(18, slotWidth * 0.56));
            const xCenter = 42 + slotWidth * index + slotWidth / 2;
            const xLeft = xCenter - barWidth / 2;

            const hasValue =
              point.durationHours !== null && point.durationHours > 0;
            const barTop = hasValue
              ? getY(point.durationHours!)
              : topPadding + plotHeight - 6;
            const barHeight = hasValue
              ? topPadding + plotHeight - barTop
              : 6;

            const isHovered = hoveredIndex === index;
            const fillValue = !hasValue
              ? 'rgba(245, 243, 255, 0.09)'
              : point.meetsGoal
                ? 'url(#bar-goal-met)'
                : 'url(#bar-below-goal)';

            return (
              <g
                key={point.date}
                className={onSelectDay ? 'cursor-pointer' : undefined}
                tabIndex={0}
                role="button"
                aria-label={`${point.shortDay} ${point.shortDate}: ${
                  point.durationMinutes
                    ? formatDuration(point.durationMinutes)
                    : 'No entry'
                }`}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                onClick={() => onSelectDay?.(point)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDay?.(point);
                  }
                }}
              >
                {/* Hover Column Hitbox */}
                <rect
                  x={xCenter - slotWidth / 2}
                  y={topPadding}
                  width={slotWidth}
                  height={plotHeight + bottomPadding}
                  fill={isHovered ? 'rgba(125, 211, 252, 0.11)' : 'transparent'}
                  rx={8}
                />

                {/* Bar */}
                <rect
                  x={xLeft}
                  y={barTop}
                  width={barWidth}
                  height={Math.max(4, barHeight)}
                  rx={6}
                  fill={fillValue}
                  opacity={isHovered ? 1 : 0.94}
                />

                {/* Top Hour Label when space permits */}
                {hasValue && points.length <= 10 && (
                  <text
                    x={xCenter}
                    y={barTop - 7}
                    textAnchor="middle"
                    className="fill-[#FFF8F0] font-mono text-[10px] font-medium tabular-nums"
                  >
                    {point.durationHours?.toFixed(1)}h
                  </text>
                )}

                {/* X-axis Day + Date */}
                <text
                  x={xCenter}
                  y={chartHeight - 19}
                  textAnchor="middle"
                  className="fill-[#FFF8F0] text-[11px] font-medium"
                >
                  {points.length > 10
                    ? point.shortDate.split(' ')[1]
                    : point.shortDay}
                </text>
                <text
                  x={xCenter}
                  y={chartHeight - 5}
                  textAnchor="middle"
                  className="fill-[#B0B5CC] text-[10px]"
                >
                  {points.length > 10
                    ? point.shortDate.split(' ')[0]
                    : point.shortDate}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
