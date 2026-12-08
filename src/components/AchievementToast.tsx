import { Trophy } from 'lucide-react';
import { AchievementDefinition } from '../game/achievements';

interface AchievementToastProps {
  achievement: AchievementDefinition | null;
}

export function AchievementToast({ achievement }: AchievementToastProps) {
  if (!achievement) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      data-testid="achievement-toast"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] max-w-sm bg-[#141720] border-2 border-[#facc15] shadow-[6px_6px_0px_#e11d48] p-3.5 text-[#f8f6f0] flex items-center gap-3"
    >
      <div className="w-10 h-10 shrink-0 bg-[#f59e0b] border border-[#f8f6f0] flex items-center justify-center">
        <Trophy className="w-5 h-5 text-[#0e1016]" />
      </div>
      <div className="min-w-0">
        <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#facc15]">
          Achievement Unlocked · {achievement.tier} · +{achievement.points} PTS
        </div>
        <div className="font-display text-xl font-extrabold uppercase tracking-wide text-[#f8f6f0] truncate">
          {achievement.title}
        </div>
        <div className="text-xs text-[#cbd5e1] truncate">
          {achievement.description}
        </div>
      </div>
    </aside>
  );
}
