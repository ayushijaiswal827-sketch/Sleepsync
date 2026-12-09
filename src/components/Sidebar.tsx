import {
  BarChart3,
  Clock,
  History,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AuthUser, PageRoute, SleepPreferences } from '../types/sleep';
import { formatClockTime, formatTargetHours } from '../utils/sleepCalculations';
import { SleepSyncLogo } from './SleepSyncLogo';

interface SidebarProps {
  user: AuthUser;
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  recordCount: number;
  preferences: SleepPreferences;
}

const NAV_ITEMS: Array<{
  id: PageRoute;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'log-sleep', label: 'Log Sleep', icon: PlusCircle },
  { id: 'history', label: 'Sleep History', icon: History },
  { id: 'trends', label: 'Weekly Analytics', icon: BarChart3 },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
];

export function Sidebar({
  user,
  activePage,
  onNavigate,
  onSignOut,
  mobileOpen,
  onCloseMobile,
  recordCount,
  preferences,
}: SidebarProps) {
  const handleSelect = (page: PageRoute) => {
    onNavigate(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#F5F3FF]/[0.09] bg-[#0E1328]/96 text-[#F5F3FF] backdrop-blur-xl">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[#F5F3FF]/[0.08] px-5 py-5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="text-left transition-opacity hover:opacity-90"
          >
            <SleepSyncLogo size="md" showWordmark />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#B0B5CC] hover:bg-[#161C38] hover:text-[#FFF8F0] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="px-3.5 py-6">
          <p className="mb-2.5 px-3 text-xs font-medium text-[#B0B5CC]">
            Sleep Workspace
          </p>
          <ul className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'sleepsync-btn-primary text-white'
                        : 'text-[#B0B5CC] hover:bg-[#161C38] hover:text-[#FFF8F0]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-[#B0B5CC]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Bottom Summary & User Profile */}
      <div className="space-y-3 border-t border-[#F5F3FF]/[0.08] px-4 py-4">
        <div className="space-y-2 rounded-xl border border-[#F5F3FF]/[0.08] bg-[#161C38]/85 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#B0B5CC]">Nightly Target</span>
            <span className="font-mono font-medium tabular-nums text-[#FDBA74]">
              {formatTargetHours(preferences.target_minutes)}h
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[#B0B5CC]">
              <Clock className="h-3.5 w-3.5 text-[#7DD3FC]" aria-hidden="true" />
              Reminder
            </span>
            <span className="font-mono font-medium tabular-nums text-[#FFF8F0]">
              {preferences.reminder_enabled
                ? formatClockTime(preferences.reminder_time)
                : 'Off'}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#F5F3FF]/[0.08] pt-2 text-[11px] text-[#B0B5CC]">
            <span>Saved Nights</span>
            <span className="font-mono tabular-nums text-[#F9A8D4]">
              {recordCount} {recordCount === 1 ? 'record' : 'records'}
            </span>
          </div>
        </div>

        {/* User Profile & Sign Out */}
        <div className="space-y-2.5 rounded-xl border border-[#F5F3FF]/[0.09] bg-[#161C38]/95 p-3">
          <button
            type="button"
            onClick={() => handleSelect('preferences')}
            className="flex w-full items-center gap-3 rounded-lg text-left transition-opacity hover:opacity-90"
          >
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#FFF8F0]/40 bg-gradient-to-br from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4] font-display text-xs font-bold tracking-wide text-[#0E1328]"
            >
              {user.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#FFF8F0]">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-[#B0B5CC]">
                {user.email}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onSignOut();
            }}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#F5F3FF]/10 bg-[#0E1328]/80 px-3 text-xs font-medium text-[#FFF8F0] transition-colors hover:border-[#FB7185]/45 hover:bg-[#FB7185]/14 hover:text-[#FECDD3] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px]">
        {navContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#0E1328]/82 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 w-[276px] max-w-[82vw]">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
