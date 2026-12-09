import { OwlieMascot } from './OwlieMascot';
import { SleepSyncLogo } from './SleepSyncLogo';
import { StarfieldAccent } from './StarfieldAccent';

interface BrandedLoadingScreenProps {
  message?: string;
}

export function BrandedLoadingScreen({
  message = 'Restoring your SleepSync workspace...',
}: BrandedLoadingScreenProps) {
  return (
    <div className="sleepsync-canvas relative flex min-h-screen items-center justify-center overflow-hidden px-4 text-[#F5F3FF]">
      <StarfieldAccent showClouds className="opacity-85" />

      <div className="glass-card relative w-full max-w-md rounded-2xl p-8 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-gradient-to-tr from-[#7DD3FC]/25 via-[#A995FF]/25 to-[#F9A8D4]/25 blur-3xl"
        />

        <div className="relative flex flex-col items-center">
          <div className="animate-float-gentle mb-3">
            <OwlieMascot mood="sleeping" sticker size={68} />
          </div>

          <SleepSyncLogo size="md" showWordmark showTagline />

          <div className="mt-6 flex items-center justify-center gap-2.5 text-xs text-[#B0B5CC]">
            <span
              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#7DD3FC] border-t-[#F9A8D4]"
              aria-hidden="true"
            />
            <span>{message}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
