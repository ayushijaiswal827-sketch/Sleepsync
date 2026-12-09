import { useId } from 'react';

export type OwlieMood = 'sleeping' | 'happy' | 'thinking' | 'celebrating';

interface OwlieMascotProps {
  mood?: OwlieMood;
  size?: number;
  sticker?: boolean;
  className?: string;
}

/**
 * Owlie — SleepTech pastel owl sticker companion with crescent moon crest,
 * expressive eyes, rosy cheeks, and small colourful accessories per mood.
 */
export function OwlieMascot({
  mood = 'happy',
  size = 56,
  sticker = false,
  className = '',
}: OwlieMascotProps) {
  const uid = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      fill="none"
      className={`shrink-0 select-none ${
        sticker
          ? 'drop-shadow-[0_6px_14px_rgba(14,19,40,0.28)]'
          : 'drop-shadow-[0_6px_16px_rgba(131,116,232,0.28)]'
      } ${className}`}
      role="img"
      aria-label={`Owlie mascot (${mood})`}
    >
      <defs>
        <linearGradient
          id={`${uid}-body`}
          x1="22"
          y1="18"
          x2="66"
          y2="76"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#B8A8FF" />
          <stop offset="55%" stopColor="#8374E8" />
          <stop offset="100%" stopColor="#6558C9" />
        </linearGradient>
        <linearGradient
          id={`${uid}-belly`}
          x1="44"
          y1="44"
          x2="44"
          y2="74"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF8F0" />
          <stop offset="100%" stopColor="#FDE2E9" />
        </linearGradient>
        <linearGradient
          id={`${uid}-cap`}
          x1="28"
          y1="6"
          x2="58"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#F9A8D4" />
        </linearGradient>
      </defs>

      {/* Soft sticker backing halo */}
      {sticker ? (
        <circle
          cx="44"
          cy="47"
          r="35"
          fill="#FFF8F0"
          stroke="#F5F3FF"
          strokeWidth="2.5"
        />
      ) : (
        <circle cx="44" cy="47" r="34" fill="#A995FF" fillOpacity="0.1" />
      )}

      {/* Subtle colourful floating sparkles */}
      <path
        d="M71 15L72.2 18.2L75.4 19.4L72.2 20.6L71 23.8L69.8 20.6L66.6 19.4L69.8 18.2L71 15Z"
        fill="#FDBA74"
      />
      {(mood === 'celebrating' || mood === 'happy') && (
        <path
          d="M15.5 23L16.4 25.4L18.8 26.3L16.4 27.2L15.5 29.6L14.6 27.2L12.2 26.3L14.6 25.4L15.5 23Z"
          fill="#7DD3FC"
        />
      )}
      {mood === 'celebrating' && (
        <>
          <circle cx="66" cy="29" r="2" fill="#F9A8D4" />
          <circle cx="21" cy="17" r="1.8" fill="#E7C98A" />
        </>
      )}

      {/* Sleeping zzz + cozy pastel cloud */}
      {mood === 'sleeping' && (
        <g>
          <path
            d="M59.5 19.5H64.5L59.5 24.5H64.5"
            stroke="#7DD3FC"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M66.5 12.5H70L66.5 16H70"
            stroke="#F9A8D4"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Thinking star bubbles */}
      {mood === 'thinking' && (
        <g>
          <circle cx="62" cy="19" r="2" fill="#7DD3FC" />
          <circle cx="67.5" cy="13.5" r="2.8" fill="#FDBA74" />
        </g>
      )}

      {/* Ear tufts */}
      <path
        d="M27 29L22.5 19.5C22.1 18.6 23.1 17.8 23.9 18.4L33.5 25.2Z"
        fill="#8374E8"
      />
      <path
        d="M61 29L65.5 19.5C65.9 18.6 64.9 17.8 64.1 18.4L54.5 25.2Z"
        fill="#8374E8"
      />

      {/* Main owl body */}
      <rect
        x="23"
        y="22"
        width="42"
        height="48"
        rx="21"
        fill={`url(#${uid}-body)`}
      />

      {/* Mood Accessory 1: Sleeping pastel nightcap */}
      {mood === 'sleeping' && (
        <g>
          <path
            d="M32 23C34 15.5 41 11.5 49.5 12.8C54.5 13.5 57.5 17 59.5 20.5C53.5 19.5 47 21 32 23Z"
            fill={`url(#${uid}-cap)`}
          />
          <circle cx="60" cy="20.5" r="3" fill="#FFF8F0" />
        </g>
      )}

      {/* Mood Accessory 2: Celebrating gold & blush crown */}
      {mood === 'celebrating' && (
        <path
          d="M35.5 22.5L37.8 14.8L41.8 19L44 13.2L46.2 19L50.2 14.8L52.5 22.5Z"
          fill="#E7C98A"
          stroke="#F9A8D4"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      )}

      {/* Wings */}
      {mood === 'celebrating' ? (
        <>
          <path
            d="M24 43C17.5 37.5 15.5 30.5 18.5 28C20.8 26.2 25 31 26.5 37.5"
            fill="#6E5ED4"
          />
          <path
            d="M64 43C70.5 37.5 72.5 30.5 69.5 28C67.2 26.2 63 31 61.5 37.5"
            fill="#6E5ED4"
          />
        </>
      ) : (
        <>
          <path
            d="M23.5 40C19.5 43.5 19.2 52.5 23.8 58.5C25.2 55 25.5 47 23.5 40Z"
            fill="#6E5ED4"
          />
          <path
            d="M64.5 40C68.5 43.5 68.8 52.5 64.2 58.5C62.8 55 62.5 47 64.5 40Z"
            fill="#6E5ED4"
          />
        </>
      )}

      {/* Warm cream belly + crescent moon */}
      <ellipse cx="44" cy="57" rx="13.5" ry="11.5" fill={`url(#${uid}-belly)`} />
      <path
        d="M46.8 51.2C43.2 51.6 40.5 54.6 40.5 58.2C40.5 62.1 43.7 65.2 47.6 65.2C49.2 65.2 50.7 64.6 51.9 63.6C49.1 63.9 46.7 61.6 46.7 58.7C46.7 56.3 48.3 54.2 50.6 53.6C49.5 52.1 48.2 51.3 46.8 51.2Z"
        fill="#A995FF"
        fillOpacity="0.58"
      />

      {/* Mood Accessory 3: Happy cozy coral/sky scarf */}
      {mood === 'happy' && (
        <g>
          <path
            d="M31.5 45.2C36 47.5 52 47.5 56.5 45.2C57 47.5 54.5 49.6 44 49.6C33.5 49.6 31 47.5 31.5 45.2Z"
            fill="#F9A8D4"
          />
          <path
            d="M47 48.2L51.8 55.2L47.8 56.5L44.2 49Z"
            fill="#7DD3FC"
          />
        </g>
      )}

      {/* Facial eye mask */}
      <circle cx="35.5" cy="37.5" r="9.2" fill="#161C38" />
      <circle cx="52.5" cy="37.5" r="9.2" fill="#161C38" />
      <circle
        cx="35.5"
        cy="37.5"
        r="9.2"
        stroke="#F5F3FF"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <circle
        cx="52.5"
        cy="37.5"
        r="9.2"
        stroke="#F5F3FF"
        strokeOpacity="0.28"
        strokeWidth="1"
      />

      {/* Rosy blush cheeks */}
      <ellipse cx="28.5" cy="43.5" rx="2.6" ry="1.5" fill="#F9A8D4" fillOpacity="0.72" />
      <ellipse cx="59.5" cy="43.5" rx="2.6" ry="1.5" fill="#F9A8D4" fillOpacity="0.72" />

      {/* Crescent forehead crest */}
      <path
        d="M45.3 24.8C43.5 25.1 42.2 26.6 42.2 28.4C42.2 30.4 43.8 32 45.8 32C46.6 32 47.4 31.7 48 31.2C46.5 31.3 45.3 30.1 45.3 28.6C45.3 27.4 46.1 26.3 47.2 26C46.7 25.3 46 24.9 45.3 24.8Z"
        fill="#FDBA74"
      />

      {/* Expressive eyes by mood */}
      {mood === 'sleeping' && (
        <g stroke="#FFF8F0" strokeWidth="2.1" strokeLinecap="round">
          <path d="M31.5 37.8C33.4 40.1 37.6 40.1 39.5 37.8" />
          <path d="M48.5 37.8C50.4 40.1 54.6 40.1 56.5 37.8" />
        </g>
      )}

      {mood === 'happy' && (
        <g>
          <circle cx="35.5" cy="37.5" r="4.5" fill="#FFF8F0" />
          <circle cx="52.5" cy="37.5" r="4.5" fill="#FFF8F0" />
          <circle cx="36.4" cy="37.2" r="2.1" fill="#101426" />
          <circle cx="53.4" cy="37.2" r="2.1" fill="#101426" />
          <circle cx="37.4" cy="35.8" r="1.1" fill="#7DD3FC" />
          <circle cx="54.4" cy="35.8" r="1.1" fill="#7DD3FC" />
        </g>
      )}

      {mood === 'thinking' && (
        <g>
          <circle cx="35.5" cy="37.5" r="4.3" fill="#FFF8F0" />
          <circle cx="52.5" cy="37.5" r="4.3" fill="#FFF8F0" />
          <circle cx="37.1" cy="36.1" r="2.1" fill="#101426" />
          <circle cx="54.1" cy="36.1" r="2.1" fill="#101426" />
          <circle cx="37.9" cy="34.9" r="0.95" fill="#FDBA74" />
          <circle cx="54.9" cy="34.9" r="0.95" fill="#FDBA74" />
          {/* Sky-blue eyeglasses accent */}
          <circle cx="35.5" cy="37.5" r="6.8" stroke="#7DD3FC" strokeWidth="1.2" />
          <circle cx="52.5" cy="37.5" r="6.8" stroke="#7DD3FC" strokeWidth="1.2" />
          <line x1="42.3" y1="37.5" x2="45.7" y2="37.5" stroke="#7DD3FC" strokeWidth="1.2" />
        </g>
      )}

      {mood === 'celebrating' && (
        <g stroke="#FDBA74" strokeWidth="2.3" strokeLinecap="round">
          <path d="M31.3 38.6C33.4 35.3 37.6 35.3 39.7 38.6" />
          <path d="M48.3 38.6C50.4 35.3 54.6 35.3 56.7 38.6" />
        </g>
      )}

      {/* Peach-gold beak */}
      <path
        d="M41.5 41.2H46.5L44 45.1L41.5 41.2Z"
        fill="#FDBA74"
        stroke="#E7C98A"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />

      {/* Feet */}
      <path
        d="M36 69.5V72M38.5 69.5V72M49.5 69.5V72M52 69.5V72"
        stroke="#FDBA74"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
