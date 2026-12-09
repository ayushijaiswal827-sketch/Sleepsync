import { useId } from 'react';

interface SleepSyncLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: 34,
  md: 40,
  lg: 54,
};

export function SleepSyncLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
}: SleepSyncLogoProps) {
  const uid = useId();
  const px = SIZE_MAP[size];

  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      <div
        className="relative flex shrink-0 items-center justify-center rounded-xl border border-[#F5F3FF]/20 bg-gradient-to-br from-[#191D38] via-[#212854] to-[#121833] shadow-[0_10px_24px_-8px_rgba(125,211,252,0.45)]"
        style={{ width: px, height: px }}
        aria-hidden="true"
      >
        <svg
          width={Math.round(px * 0.8)}
          height={Math.round(px * 0.8)}
          viewBox="0 0 40 40"
          fill="none"
        >
          <defs>
            <linearGradient
              id={`${uid}-moon`}
              x1="8"
              y1="6"
              x2="32"
              y2="35"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFF8F0" />
              <stop offset="45%" stopColor="#A995FF" />
              <stop offset="100%" stopColor="#F9A8D4" />
            </linearGradient>
            <linearGradient
              id={`${uid}-cloud`}
              x1="14"
              y1="26"
              x2="34"
              y2="34"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#FFF8F0" />
            </linearGradient>
          </defs>

          {/* Crescent Moon */}
          <path
            d="M21.8 6.4C14.2 7.2 8.4 13.5 8.4 21.1C8.4 29.4 15.1 36 23.4 36C27.1 36 30.5 34.6 33.1 32.3C27.2 32.9 22.1 28.4 22.1 22.4C22.1 17.5 25.5 13.3 30 12C27.8 8.7 25 6.7 21.8 6.4Z"
            fill={`url(#${uid}-moon)`}
          />

          {/* Subtle Sleep Curve */}
          <path
            d="M13.6 21.4C15.4 23.4 18.4 23.4 20.2 21.4"
            stroke="#101426"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Tiny Soft Sky Cloud Accent */}
          <path
            d="M21 32.5H32.2C33.9 32.5 35.2 31.2 35.2 29.6C35.2 28.1 34 26.9 32.5 26.8C31.9 25 30.2 23.8 28.2 23.8C25.8 23.8 23.8 25.7 23.7 28.1C22.2 28.2 21 29.5 21 31C21 31.5 21 32 21 32.5Z"
            fill={`url(#${uid}-cloud)`}
            fillOpacity="0.92"
          />

          {/* Peach-Gold 4-Point Star */}
          <path
            d="M31.6 5.2L32.6 8.1L35.5 9.1L32.6 10.1L31.6 13L30.6 10.1L27.7 9.1L30.6 8.1L31.6 5.2Z"
            fill="#FDBA74"
          />
        </svg>
      </div>

      {showWordmark && (
        <div className="min-w-0">
          <span
            className={`block font-display font-bold tracking-tight whitespace-nowrap text-[#F5F3FF] ${
              size === 'lg'
                ? 'text-2xl'
                : size === 'md'
                  ? 'text-lg'
                  : 'text-base'
            }`}
          >
            SleepSync
          </span>
          {showTagline && (
            <span className="mt-0.5 block text-xs text-[#B0B5CC]">
              Understand Your Nights. Improve Your Days.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
