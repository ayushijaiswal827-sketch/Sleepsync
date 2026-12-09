import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { authApi } from '../api/sleepApi';
import { OwlieMascot } from '../components/OwlieMascot';
import { SleepSyncLogo } from '../components/SleepSyncLogo';
import { StarfieldAccent } from '../components/StarfieldAccent';
import { AuthMode, AuthStatus, AuthUser } from '../types/sleep';

interface AuthPageProps {
  authStatus: AuthStatus | null;
  onAuthSuccess: (user: AuthUser, migratedRecordsCount: number) => void;
}

export function AuthPage({ authStatus, onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>(
    authStatus && !authStatus.hasUsers ? 'signup' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authStatus && !authStatus.hasUsers) {
      setMode('signup');
    }
  }, [authStatus]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'signup') {
      if (trimmedName.length < 2) {
        setErrorMessage('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setErrorMessage('Password must be at least 8 characters long.');
        return;
      }
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }
      if (!password) {
        setErrorMessage('Please enter your password.');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      if (mode === 'signup') {
        const result = await authApi.signup({
          name: trimmedName,
          email: trimmedEmail,
          password,
        });
        onAuthSuccess(result.user, result.migratedRecordsCount);
      } else {
        const result = await authApi.login({
          email: trimmedEmail,
          password,
        });
        onAuthSuccess(result.user, 0);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="sleepsync-canvas relative flex min-h-screen flex-col justify-center overflow-hidden px-4 py-10 text-[#F5F3FF] sm:px-6 lg:px-8">
      <StarfieldAccent showClouds className="opacity-80" />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto grid w-full max-w-5xl grid-cols-1 items-stretch gap-8 lg:grid-cols-12"
      >
        {/* Left Brand & Product Overview Panel */}
        <section className="glass-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-8 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-[#7DD3FC]/20 via-[#A995FF]/15 to-[#F9A8D4]/20 blur-3xl"
          />

          <div className="relative space-y-6">
            <SleepSyncLogo size="md" showWordmark showTagline />

            <div className="space-y-3 pt-1">
              <h1 className="font-display text-2xl font-bold text-[#FFF8F0] sm:text-3xl text-balance">
                Dreamy, private sleep tracking crafted for calmer mornings.
              </h1>
              <p className="text-sm leading-relaxed text-[#B0B5CC]">
                Sign in or create a personal profile to track bedtime rhythm,
                midnight-crossing duration, weekly trends, and deterministic
                sleep insights.
              </p>
            </div>

            {/* Warm Cream Light Contrast Card with Owlie Sticker */}
            <div className="cream-card flex items-center gap-3.5 rounded-xl p-4">
              <OwlieMascot mood="happy" sticker size={52} />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0E1328]">
                  Meet Owlie, your sleep companion
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#334155]">
                  Celebrates your real nightly goals and consistency streaks—no
                  external AI or cloud tracking.
                </p>
              </div>
            </div>

            <div className="space-y-4 border-t border-[#F5F3FF]/[0.08] pt-5 text-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[#FFF8F0]">
                    Server-verified password &amp; session security
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#B0B5CC]">
                    Passwords are hashed with scrypt on the backend and isolated
                    with HttpOnly session cookies.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <BarChart3
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FDBA74]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[#FFF8F0]">
                    Local SQLite persistence &amp; overnight math
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#B0B5CC]">
                    Your sleep logs remain private to your account with zero
                    external APIs or API keys.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative mt-8 border-t border-[#F5F3FF]/[0.08] pt-4 text-[11px] text-[#B0B5CC]">
            Local SQLite Storage · Deterministic Insights · Zero External APIs
          </p>
        </section>

        {/* Right Auth Form Card */}
        <section className="glass-card flex flex-col justify-center rounded-2xl p-6 sm:p-8 lg:col-span-7">
          {/* Segmented Mode Switch */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F3FF]/[0.08] pb-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#FFF8F0]">
                {mode === 'login'
                  ? 'Welcome back to SleepSync'
                  : 'Create your SleepSync account'}
              </h2>
              <p className="mt-1 text-xs text-[#B0B5CC]">
                {mode === 'login'
                  ? 'Sign in to access your sleep records, targets, and weekly analytics'
                  : 'Set up your profile to begin tracking sleep consistency'}
              </p>
            </div>

            <div
              className="flex items-center gap-1 rounded-xl border border-[#F5F3FF]/12 bg-[#0E1328] p-1"
              role="group"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-[#8374E8] to-[#F472B6] text-white'
                    : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-gradient-to-r from-[#8374E8] to-[#F472B6] text-white'
                    : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          {/* Safe Migration Notice for First Account */}
          {mode === 'signup' &&
            authStatus &&
            !authStatus.hasUsers &&
            authStatus.legacyRecordCount > 0 && (
              <div className="mb-5 rounded-xl border border-[#7DD3FC]/35 bg-[#7DD3FC]/12 px-4 py-3 text-xs leading-relaxed text-[#FFF8F0]">
                <strong>
                  {authStatus.legacyRecordCount} existing sleep{' '}
                  {authStatus.legacyRecordCount === 1 ? 'record' : 'records'}
                </strong>{' '}
                from this workspace will be linked safely to your account upon
                signup.
              </div>
            )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/14 px-4 py-3 text-xs text-[#FECDD3]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          <form
            onSubmit={(e) => void handleSubmit(e)}
            noValidate
            className="space-y-4"
          >
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-medium text-[#FFF8F0]"
                >
                  Full Name
                </label>
                <div className="relative mt-2">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7DD3FC]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ayushi Jaiswal"
                    className="sleepsync-input h-11 w-full rounded-xl pr-4 pl-10 text-sm placeholder:text-[#B0B5CC]/55"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-[#FFF8F0]"
              >
                Email Address
              </label>
              <div className="relative mt-2">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A995FF]"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="sleepsync-input h-11 w-full rounded-xl pr-4 pl-10 text-sm placeholder:text-[#B0B5CC]/55"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-medium text-[#FFF8F0]"
                >
                  Password
                </label>
                {mode === 'signup' && (
                  <span className="text-[11px] text-[#B0B5CC]">
                    Minimum 8 characters
                  </span>
                )}
              </div>
              <div className="relative mt-2">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#F9A8D4]"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'signup'
                      ? 'Create a strong password'
                      : 'Enter your password'
                  }
                  className="sleepsync-input h-11 w-full rounded-xl pr-11 pl-10 text-sm placeholder:text-[#B0B5CC]/55"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#B0B5CC] hover:bg-[#161C38] hover:text-[#FFF8F0]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="sleepsync-btn-primary inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {isSubmitting
                    ? mode === 'signup'
                      ? 'Creating account...'
                      : 'Signing in...'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-[#B0B5CC]">
            {mode === 'login' ? (
              <>
                New to SleepSync?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-medium text-[#7DD3FC] hover:text-[#FFF8F0]"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-medium text-[#7DD3FC] hover:text-[#FFF8F0]"
                >
                  Sign in instead
                </button>
              </>
            )}
          </p>
        </section>
      </motion.div>
    </div>
  );
}
