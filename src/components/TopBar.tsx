import { Menu, Plus } from 'lucide-react';
import { AuthUser, PageRoute } from '../types/sleep';

interface TopBarProps {
  user: AuthUser;
  activePage: PageRoute;
  onOpenMobileMenu: () => void;
  onNavigate: (page: PageRoute) => void;
  isEditingRecord: boolean;
}

const PAGE_TITLES: Record<PageRoute, string> = {
  dashboard: 'Dashboard',
  'log-sleep': 'Log Sleep',
  history: 'Sleep History',
  trends: 'Weekly Analytics',
  preferences: 'Preferences',
};

export function TopBar({
  user,
  activePage,
  onOpenMobileMenu,
  onNavigate,
  isEditingRecord,
}: TopBarProps) {
  const currentTitle =
    activePage === 'log-sleep' && isEditingRecord
      ? 'Edit Sleep Record'
      : PAGE_TITLES[activePage];

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-8 border-b border-[#F5F3FF]/[0.08] bg-[#0E1328]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F5F3FF]/12 bg-[#161C38] text-[#FFF8F0] transition-colors hover:border-[#7DD3FC]/40 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-[#B0B5CC] sm:inline whitespace-nowrap">
            SleepSync
          </span>
          <span
            className="hidden text-[#B0B5CC]/40 sm:inline"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="truncate font-display text-base font-semibold text-[#FFF8F0] sm:text-lg">
            {currentTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {activePage !== 'log-sleep' ? (
          <button
            type="button"
            onClick={() => onNavigate('log-sleep')}
            className="sleepsync-btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Log Sleep</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex h-10 items-center rounded-xl border border-[#F5F3FF]/14 bg-[#161C38] px-4 py-2 text-sm font-medium text-[#FFF8F0] transition-colors duration-150 hover:border-[#7DD3FC]/40 whitespace-nowrap shrink-0"
          >
            View History
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('preferences')}
          title={`${user.name} (${user.email})`}
          aria-label={`Open preferences for ${user.name}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FFF8F0]/45 bg-gradient-to-br from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4] font-display text-xs font-bold tracking-wide text-[#0E1328] shadow-[0_6px_16px_rgba(125,211,252,0.35)] transition-transform duration-150 hover:scale-105"
        >
          {user.initials}
        </button>
      </div>
    </header>
  );
}
