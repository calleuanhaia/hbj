import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, RotateCcw, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  AchievementCategory,
  AchievementTier,
  getAchievementSummary,
  UnlockedAchievementMap,
} from '../game/achievements';
import { ALL_ENDING_IDS } from '../game/endings';
import { playUiTick } from '../game/audio';

interface AchievementsModalProps {
  unlockedMap: UnlockedAchievementMap;
  unlockedEndingsCount: number;
  onResetAchievements?: () => void;
  onClose: () => void;
}

const CATEGORIES: Array<'All' | AchievementCategory> = [
  'All',
  'Story',
  'Combat',
  'Secrets',
  'Arcade',
];

function getTierAccent(tier: AchievementTier): string {
  switch (tier) {
    case 'Platinum':
      return '#38bdf8';
    case 'Gold':
      return '#facc15';
    case 'Silver':
      return '#cbd5e1';
    case 'Bronze':
      return '#fb923c';
  }
}

export function AchievementsModal({
  unlockedMap,
  unlockedEndingsCount,
  onResetAchievements,
  onClose,
}: AchievementsModalProps) {
  const [filter, setFilter] = useState<'All' | AchievementCategory>('All');
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(
    () => getAchievementSummary(unlockedMap),
    [unlockedMap]
  );

  const visibleList = useMemo(() => {
    const filtered =
      filter === 'All'
        ? ACHIEVEMENTS
        : ACHIEVEMENTS.filter((item) => item.category === filter);
    return [...filtered].sort((a, b) => {
      const aUnlocked = Boolean(unlockedMap[a.id]);
      const bUnlocked = Boolean(unlockedMap[b.id]);
      if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1;
      return 0;
    });
  }, [filter, unlockedMap]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-title"
      data-testid="achievements-modal"
      className="fixed inset-0 z-[55] bg-[#07080d]/92 flex justify-center p-4 overflow-y-auto"
    >
      <div className="relative my-auto w-full max-w-4xl bg-[#131722] border-2 border-[#facc15] shadow-[10px_10px_0px_#e11d48] p-5 sm:p-7 text-[#f8f6f0]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#f59e0b] border border-[#f8f6f0] flex items-center justify-center">
              <Trophy className="w-5 h-5 text-[#0e1016]" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#f59e0b]">
                Trophy Vault · Spoiler-Free Hints
              </p>
              <h2
                id="achievements-modal-title"
                className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]"
              >
                Achievements
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onClose();
            }}
            aria-label="Close Achievements"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e2433] hover:bg-[#283044] border border-[#475569] font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Summary Progress Strip */}
        <div className="mb-5 p-4 bg-[#0d1018] border border-[#334155] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
            <div className="flex flex-wrap items-center gap-2 text-[#e2e8f0]">
              <span className="font-bold text-[#fde047]">
                {summary.unlockedCount} / {summary.totalCount} Unlocked
              </span>
              <span aria-hidden="true" className="text-[#475569]">
                ·
              </span>
              <span>
                {summary.earnedPoints} / {summary.totalPoints} PTS
              </span>
              <span aria-hidden="true" className="text-[#475569]">
                ·
              </span>
              <span className="text-[#4ade80]">
                Endings {unlockedEndingsCount} / {ALL_ENDING_IDS.length}
              </span>
            </div>
            <span className="font-bold text-[#facc15]">
              {summary.completionPct}% Complete
            </span>
          </div>
          <div className="h-3 bg-[#05060a] border border-[#334155] overflow-hidden">
            <div
              className="h-full bg-[#f59e0b] transition-all duration-300"
              style={{ width: `${summary.completionPct}%` }}
            />
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div
          className="flex flex-wrap items-center gap-1.5 mb-4"
          role="tablist"
          aria-label="Filter achievements by category"
        >
          {CATEGORIES.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`achievements-filter-${cat.toLowerCase()}`}
                onClick={() => {
                  playUiTick();
                  setFilter(cat);
                }}
                className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#e11d48] border-[#f8f6f0] text-[#f8f6f0] font-bold'
                    : 'bg-[#0d1018] border-[#334155] text-[#cbd5e1] hover:border-[#f59e0b]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Achievement Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[52vh] overflow-y-auto pr-1">
          {visibleList.map((item) => {
            const record = unlockedMap[item.id];
            const isUnlocked = Boolean(record);
            const tierAccent = getTierAccent(item.tier);
            const unlockedLabel = record
              ? new Date(record.unlockedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              : null;

            return (
              <div
                key={item.id}
                data-testid={`achievement-card-${item.id}`}
                data-unlocked={isUnlocked ? 'true' : 'false'}
                className={`p-4 border transition-colors flex items-start gap-3 ${
                  isUnlocked
                    ? 'bg-[#171c2b] border-[#f59e0b]'
                    : 'bg-[#0b0d14] border-[#262e40] opacity-80'
                }`}
              >
                <div
                  className={`w-10 h-10 shrink-0 border flex items-center justify-center ${
                    isUnlocked
                      ? 'bg-[#1e1b2e] border-[#fde047]'
                      : 'bg-[#121622] border-[#334155]'
                  }`}
                >
                  {isUnlocked ? (
                    <Award
                      className="w-5 h-5"
                      style={{ color: tierAccent }}
                    />
                  ) : (
                    <Lock className="w-4 h-4 text-[#64748b]" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-display text-xl font-bold uppercase tracking-wide truncate ${
                        isUnlocked ? 'text-[#f8f6f0]' : 'text-[#cbd5e1]'
                      }`}
                    >
                      {item.title}
                    </h3>
                    {isUnlocked && (
                      <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1 font-mono text-[11px] tabular-nums text-[#94a3b8]">
                    <span
                      className="font-bold uppercase"
                      style={{ color: tierAccent }}
                    >
                      {item.tier}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.points} PTS</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    {unlockedLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4ade80]">
                          Unlocked {unlockedLabel}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Reset Control */}
        {onResetAchievements && summary.unlockedCount > 0 && (
          <div className="mt-4 pt-3 border-t border-[#334155] flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-[#94a3b8]">
              Progress saves automatically in this browser.
            </span>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    onResetAchievements();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 bg-[#e11d48] hover:bg-[#be123c] border border-[#f8f6f0] font-mono text-[11px] uppercase font-bold text-[#f8f6f0] cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 bg-[#1e2433] border border-[#475569] font-mono text-[11px] uppercase text-[#cbd5e1] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playUiTick();
                  setConfirmReset(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141720] hover:bg-[#1e2433] border border-[#334155] font-mono text-[11px] uppercase text-[#94a3b8] hover:text-[#f8f6f0] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Trophies</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
