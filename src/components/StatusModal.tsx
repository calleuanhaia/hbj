import { Award, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievements';
import { ALL_ENDING_IDS } from '../game/endings';
import { SocialStats } from '../game/types';

interface StatusModalProps {
  stats: SocialStats;
  achievementsCount?: number;
  achievementsTotal?: number;
  endingsCount?: number;
  onOpenAchievements?: () => void;
  onOpenEndings?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function StatusModal({
  stats,
  achievementsCount = 0,
  achievementsTotal = ACHIEVEMENTS.length,
  endingsCount = 0,
  onOpenAchievements,
  onOpenEndings,
  onResume,
  onRestart,
  onTitle,
}: StatusModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 bg-[#0e1016]/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#141720] border-2 border-[#f8f6f0] shadow-[6px_6px_0px_#e11d48] p-6 sm:p-8 text-[#f8f6f0]">
        <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b] mb-1">
          Velvet Clinic Intermission
        </p>
        <h2
          id="pause-modal-title"
          className="font-display text-4xl font-bold uppercase tracking-wide mb-5"
        >
          Game Paused
        </h2>

        <div className="grid grid-cols-3 gap-3 mb-6 p-3 bg-[#0e1016] border border-[#334155] text-center font-mono tabular-nums">
          <div>
            <div className="text-xs text-[#94a3b8]">Charm</div>
            <div className="text-xl font-bold text-[#f8f6f0]">{stats.charm}</div>
          </div>
          <div>
            <div className="text-xs text-[#94a3b8]">Guts</div>
            <div className="text-xl font-bold text-[#f8f6f0]">{stats.guts}</div>
          </div>
          <div>
            <div className="text-xs text-[#94a3b8]">Confidant</div>
            <div className="text-xl font-bold text-[#f59e0b]">
              {stats.confidantRank === 10 ? 'MAX' : stats.confidantRank}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer transition-colors"
          >
            Resume
          </button>
          {(onOpenAchievements || onOpenEndings) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {onOpenEndings && (
                <button
                  type="button"
                  data-testid="pause-open-endings-btn"
                  onClick={onOpenEndings}
                  className="w-full py-2.5 px-3 bg-[#111927] hover:bg-[#1a253a] text-[#38bdf8] font-display text-lg font-bold uppercase tracking-wider border border-[#38bdf8]/60 cursor-pointer transition-colors inline-flex items-center justify-center gap-2 tabular-nums"
                >
                  <Award className="w-4 h-4" />
                  <span>
                    Endings ({endingsCount}/{ALL_ENDING_IDS.length})
                  </span>
                </button>
              )}
              {onOpenAchievements && (
                <button
                  type="button"
                  data-testid="pause-open-achievements-btn"
                  onClick={onOpenAchievements}
                  className="w-full py-2.5 px-3 bg-[#1d2230] hover:bg-[#283044] text-[#facc15] font-display text-lg font-bold uppercase tracking-wider border border-[#facc15]/60 cursor-pointer transition-colors inline-flex items-center justify-center gap-2 tabular-nums"
                >
                  <Trophy className="w-4 h-4" />
                  <span>
                    Trophies ({achievementsCount}/{achievementsTotal})
                  </span>
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-4 bg-[#1d2230] hover:bg-[#283044] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border border-[#475569] cursor-pointer transition-colors"
          >
            Restart Adventure
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 px-4 bg-transparent hover:bg-[#1d2230] text-[#cbd5e1] font-display text-lg uppercase tracking-wider border border-[#334155] cursor-pointer transition-colors"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
