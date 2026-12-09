import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Clock,
  Download,
  LayoutGrid,
  List,
  Moon,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { OwlieMascot } from '../components/OwlieMascot';
import { StarfieldAccent } from '../components/StarfieldAccent';
import { PageRoute, SleepLog, SleepPreferences } from '../types/sleep';
import {
  formatClockTime,
  formatDisplayDate,
  formatDuration,
  getLogBedtime,
  getLogDate,
  getLogDurationMinutes,
  getLogWakeupTime,
  QUALITY_LABELS,
  recordsToCSV,
} from '../utils/sleepCalculations';

interface SleepHistoryPageProps {
  records: SleepLog[];
  preferences: SleepPreferences;
  onEditRecord: (record: SleepLog) => void;
  onDeleteRecord: (id: string) => void;
  onClearAllRecords: () => void;
  onLoadSampleData: () => void;
  onNavigate: (page: PageRoute) => void;
}

type GoalFilter = 'all' | 'met' | 'below';
type SortOption = 'date-desc' | 'date-asc' | 'duration-desc' | 'duration-asc';
type HistoryViewMode = 'cards' | 'table';

export function SleepHistoryPage({
  records,
  preferences,
  onEditRecord,
  onDeleteRecord,
  onClearAllRecords,
  onLoadSampleData,
  onNavigate,
}: SleepHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [goalFilter, setGoalFilter] = useState<GoalFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [viewMode, setViewMode] = useState<HistoryViewMode>('cards');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const targetMinutes = preferences.target_minutes;

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return records
      .filter((rec) => {
        const durMins = getLogDurationMinutes(rec);
        const recDate = getLogDate(rec);
        if (goalFilter === 'met' && durMins < targetMinutes) {
          return false;
        }
        if (goalFilter === 'below' && durMins >= targetMinutes) {
          return false;
        }
        if (!query) return true;
        return (
          recDate.toLowerCase().includes(query) ||
          formatDisplayDate(recDate).toLowerCase().includes(query) ||
          rec.note.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date-asc':
            return a.wake_at.localeCompare(b.wake_at);
          case 'duration-desc':
            return getLogDurationMinutes(b) - getLogDurationMinutes(a);
          case 'duration-asc':
            return getLogDurationMinutes(a) - getLogDurationMinutes(b);
          case 'date-desc':
          default:
            return b.wake_at.localeCompare(a.wake_at);
        }
      });
  }, [records, searchQuery, goalFilter, sortBy, targetMinutes]);

  const handleExportCSV = () => {
    if (records.length === 0) return;
    const csv = recordsToCSV(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sleepsync-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Toolbar */}
      <div className="glass-card card-tint-sky relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl p-5 lg:flex-row lg:items-center">
        <StarfieldAccent />
        <div className="relative">
          <h2 className="font-display text-lg font-semibold text-[#FFF8F0]">
            Sleep Timeline &amp; History
          </h2>
          <p className="mt-0.5 text-xs text-[#B0B5CC]">
            {records.length} saved{' '}
            {records.length === 1 ? 'record' : 'records'} stored in SQLite
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={records.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#F5F3FF]/15 bg-[#191D38] px-3.5 text-xs font-medium text-[#F5F3FF] transition-colors hover:border-[#A995FF]/40 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex h-9 items-center rounded-xl border border-[#F5F3FF]/15 bg-[#191D38] px-3.5 text-xs font-medium text-[#F5F3FF] transition-colors hover:border-[#A995FF]/40 whitespace-nowrap"
          >
            Load Sample Data
          </button>

          {records.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex h-9 items-center rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/10 px-3.5 text-xs font-medium text-[#FDA4AF] transition-colors hover:bg-[#FB7185]/20 whitespace-nowrap"
            >
              Clear All
            </button>
          )}

          {confirmClearAll && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/15 px-3 py-1.5 text-xs">
              <span className="font-medium text-[#FECDD3]">
                Delete all {records.length} records?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAllRecords();
                  setConfirmClearAll(false);
                }}
                className="rounded-lg bg-[#E11D48] px-2.5 py-1 font-medium text-white hover:bg-[#BE123C]"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="rounded-lg border border-[#F5F3FF]/15 bg-[#191D38] px-2.5 py-1 font-medium text-[#F5F3FF]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Empty State */}
      {records.length === 0 ? (
        <div className="glass-card card-tint-pink relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-dashed border-[#F9A8D4]/30 px-6 py-16 text-center">
          <StarfieldAccent showClouds />
          <div className="relative flex flex-col items-center">
            <OwlieMascot mood="sleeping" size={72} sticker />
            <h3 className="mt-4 font-display text-base font-semibold text-[#FFF8F0]">
              Your sleep history is empty
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#B0B5CC]">
              Log a night of sleep to start building your personal timeline, or
              load the 10-day sample dataset for demonstration.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('log-sleep')}
                className="sleepsync-btn-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Log First Entry
              </button>
              <button
                type="button"
                onClick={onLoadSampleData}
                className="inline-flex h-10 items-center rounded-xl border border-[#7DD3FC]/25 bg-[#161C38] px-4 text-sm font-medium text-[#FFF8F0] transition-colors hover:border-[#7DD3FC]/55"
              >
                Load Sample Data
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Search, Filter, Sort & View Controls */}
          <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#A5A8BD]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search date or note..."
                aria-label="Search sleep records"
                className="sleepsync-input h-10 w-full rounded-xl pr-3 pl-9 text-sm placeholder:text-[#A5A8BD]/55"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Segmented Filter Control */}
              <div
                className="flex items-center gap-1 rounded-xl border border-[#F5F3FF]/10 bg-[#101426] p-1"
                role="group"
                aria-label="Filter by sleep goal"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'met', label: 'Goal Met' },
                    { id: 'below', label: 'Below Goal' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGoalFilter(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      goalFilter === tab.id
                        ? 'sleepsync-btn-primary'
                        : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Sort Select */}
              <select
                aria-label="Sort sleep records"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="sleepsync-input h-9 rounded-xl px-3 text-xs font-medium"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="duration-desc">Longest Duration</option>
                <option value="duration-asc">Shortest Duration</option>
              </select>

              {/* View Mode Switch (Cards / Table) */}
              <div
                className="flex items-center gap-1 rounded-xl border border-[#F5F3FF]/10 bg-[#0E1328] p-1"
                role="group"
                aria-label="History view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-label="Card timeline view"
                  className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                    viewMode === 'cards'
                      ? 'bg-gradient-to-r from-[#7DD3FC]/25 to-[#A995FF]/35 text-[#FFF8F0]'
                      : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Structured table view"
                  className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                    viewMode === 'table'
                      ? 'bg-gradient-to-r from-[#7DD3FC]/25 to-[#A995FF]/35 text-[#FFF8F0]'
                      : 'text-[#B0B5CC] hover:text-[#FFF8F0]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Table</span>
                </button>
              </div>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="glass-card card-tint-lavender flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-12 text-center text-sm text-[#B0B5CC]">
              <OwlieMascot mood="thinking" size={52} sticker />
              <span>No records match your current search or filter.</span>
            </div>
          ) : viewMode === 'table' ? (
            /* Structured Table View */
            <div className="glass-card overflow-x-auto rounded-2xl p-5">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F5F3FF]/10 text-xs font-medium text-[#A5A8BD]">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Bedtime</th>
                    <th className="py-3 pr-4">Wake-up</th>
                    <th className="py-3 pr-4">Duration</th>
                    <th className="py-3 pr-4">Quality</th>
                    <th className="py-3 pr-4">Note</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F3FF]/[0.07]">
                  {filteredRecords.map((rec) => {
                    const recDate = getLogDate(rec);
                    const durationMins = getLogDurationMinutes(rec);
                    const meetsGoal = durationMins >= targetMinutes;
                    const isConfirming = confirmDeleteId === rec.id;

                    return (
                      <tr
                        key={rec.id}
                        className="transition-colors hover:bg-[#F5F3FF]/[0.03]"
                      >
                        <td className="py-3.5 pr-4 font-medium text-[#F5F3FF] whitespace-nowrap">
                          {formatDisplayDate(recDate)}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-[#A5A8BD] whitespace-nowrap">
                          {formatClockTime(getLogBedtime(rec))}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-[#A5A8BD] whitespace-nowrap">
                          {formatClockTime(getLogWakeupTime(rec))}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              meetsGoal ? 'text-[#E7C98A]' : 'text-[#F5F3FF]'
                            }
                          >
                            {formatDuration(durationMins)}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#A5A8BD] tabular-nums whitespace-nowrap">
                          {rec.quality}/5 · {QUALITY_LABELS[rec.quality]}
                        </td>
                        <td className="max-w-[220px] truncate py-3.5 pr-4 text-xs text-[#A5A8BD]">
                          {rec.note || '—'}
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteRecord(rec.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-lg bg-[#E11D48] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#BE123C]"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#F5F3FF]/15 bg-[#191D38] px-2.5 py-1 text-xs font-medium text-[#F5F3FF]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onEditRecord(rec)}
                                className="text-xs font-medium text-[#A995FF] hover:text-[#F5F3FF]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(rec.id)}
                                className="text-xs font-medium text-[#FDA4AF] hover:text-white"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* Vertical Timeline Cards */
            <div className="relative space-y-4 sm:pl-8">
              {/* Vertical Timeline Track */}
              <div
                aria-hidden="true"
                className="absolute top-3 bottom-3 left-3 hidden w-px bg-gradient-to-b from-[#7DD3FC]/70 via-[#A995FF]/45 to-[#F9A8D4]/20 sm:block"
              />

              {filteredRecords.map((rec) => {
                const recDate = getLogDate(rec);
                const durationMins = getLogDurationMinutes(rec);
                const meetsGoal = durationMins >= targetMinutes;
                const isConfirming = confirmDeleteId === rec.id;

                return (
                  <article
                    key={rec.id}
                    className={`glass-card glass-card-hover relative rounded-2xl p-5 ${
                      meetsGoal ? 'card-tint-sky' : ''
                    }`}
                  >
                    {/* Timeline Node Dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute top-6 -left-[25px] hidden h-3 w-3 rounded-full border-2 border-[#0E1328] sm:block ${
                        meetsGoal
                          ? 'bg-[#7DD3FC] shadow-[0_0_12px_rgba(125,211,252,0.8)]'
                          : 'bg-[#FDBA74]/75'
                      }`}
                    />

                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      {/* Left: Date, Window & Note */}
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h3 className="font-display text-base font-semibold text-[#F5F3FF]">
                            {formatDisplayDate(recDate)}
                          </h3>
                          <span className="text-[#A5A8BD]/40" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#7DD3FC]">
                            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatClockTime(getLogBedtime(rec))} →{' '}
                            {formatClockTime(getLogWakeupTime(rec))}
                          </span>
                        </div>

                        {rec.note && (
                          <p className="text-xs leading-relaxed text-[#B0B5CC]">
                            {rec.note}
                          </p>
                        )}
                      </div>

                      {/* Right: Duration, Quality & Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F5F3FF]/[0.08] pt-3 lg:border-t-0 lg:pt-0">
                        <div className="flex items-center gap-6">
                          {/* Duration + Goal Status */}
                          <div>
                            <p className="font-mono text-lg font-semibold tabular-nums text-[#FFF8F0]">
                              {formatDuration(durationMins)}
                            </p>
                            <p
                              className={`flex items-center gap-1 text-xs font-medium ${
                                meetsGoal
                                  ? 'text-[#67E8F9]'
                                  : 'text-[#FDBA74]'
                              }`}
                            >
                              {meetsGoal ? (
                                <CheckCircle2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Clock
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {meetsGoal ? 'Goal met' : 'Below goal'}
                              </span>
                            </p>
                          </div>

                          {/* Quality Meter */}
                          <div>
                            <p className="text-xs font-medium text-[#FFF8F0] tabular-nums">
                              {rec.quality}/5 · {QUALITY_LABELS[rec.quality]}
                            </p>
                            <div
                              className="mt-1.5 flex items-center gap-1"
                              aria-hidden="true"
                            >
                              {[1, 2, 3, 4, 5].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1.5 w-4 rounded-full ${
                                    step <= rec.quality
                                      ? 'bg-gradient-to-r from-[#7DD3FC] via-[#A995FF] to-[#F9A8D4]'
                                      : 'bg-[#F5F3FF]/12'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Edit & Delete Actions */}
                        <div className="flex items-center gap-2">
                          {isConfirming ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteRecord(rec.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#BE123C]"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#F5F3FF]/15 bg-[#191D38] px-3 py-1.5 text-xs font-medium text-[#F5F3FF]"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditRecord(rec)}
                                aria-label={`Edit sleep record for ${recDate}`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#F5F3FF]/15 bg-[#191D38] px-3 text-xs font-medium text-[#F5F3FF] transition-colors hover:border-[#A995FF]/40"
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(rec.id)}
                                aria-label={`Delete sleep record for ${recDate}`}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-3 text-xs font-medium text-[#FDA4AF] transition-colors hover:bg-[#FB7185]/20"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
