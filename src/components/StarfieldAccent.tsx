interface StarPoint {
  top: string;
  left: string;
  size: number;
  color: string;
  delay: string;
}

const STAR_POSITIONS: StarPoint[] = [
  { top: '10%', left: '68%', size: 11, color: '#FDBA74', delay: '0s' },
  { top: '22%', left: '88%', size: 7, color: '#7DD3FC', delay: '0.8s' },
  { top: '16%', left: '52%', size: 6, color: '#F9A8D4', delay: '1.4s' },
  { top: '40%', left: '92%', size: 9, color: '#E7C98A', delay: '2.1s' },
  { top: '66%', left: '82%', size: 7, color: '#A995FF', delay: '1.1s' },
  { top: '78%', left: '58%', size: 6, color: '#7DD3FC', delay: '2.7s' },
];

interface StarfieldAccentProps {
  showClouds?: boolean;
  className?: string;
}

export function StarfieldAccent({
  showClouds = false,
  className = '',
}: StarfieldAccentProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {STAR_POSITIONS.map((star, idx) => (
        <svg
          key={idx}
          width={star.size}
          height={star.size}
          viewBox="0 0 16 16"
          fill="none"
          style={{
            top: star.top,
            left: star.left,
            animationDelay: star.delay,
          }}
          className="animate-twinkle absolute"
        >
          <path
            d="M8 0L9.7 6.3L16 8L9.7 9.7L8 16L6.3 9.7L0 8L6.3 6.3L8 0Z"
            fill={star.color}
            fillOpacity="0.72"
          />
        </svg>
      ))}

      {showClouds && (
        <>
          {/* Soft translucent pastel clouds */}
          <svg
            width="124"
            height="48"
            viewBox="0 0 124 48"
            fill="none"
            className="absolute right-6 bottom-2 opacity-20"
          >
            <path
              d="M16 42H106C114.8 42 122 35.1 122 26.6C122 18.5 115.6 11.9 107.4 11.3C104.2 4.6 97.4 0 89.4 0C78.4 0 69.5 8.5 69 19.2C64.2 15.8 58 14 51.3 14C36.6 14 24.6 25.1 23.6 39.2C19.3 39.4 16 40.5 16 42Z"
              fill="url(#ss-cloud-tint)"
            />
            <defs>
              <linearGradient id="ss-cloud-tint" x1="16" y1="0" x2="122" y2="42" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="50%" stopColor="#A995FF" />
                <stop offset="100%" stopColor="#F9A8D4" />
              </linearGradient>
            </defs>
          </svg>
        </>
      )}
    </div>
  );
}
