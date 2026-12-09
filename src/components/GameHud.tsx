import { Volume2, VolumeX, Pause, RotateCcw, Briefcase } from 'lucide-react';
import { ChapterStage, SocialStats } from '../game/types';

interface GameHudProps {
  stage: ChapterStage;
  stats: SocialStats;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenInventory: () => void;
  onPause: () => void;
  onRestart: () => void;
}

const STAGE_TITLES: Record<ChapterStage, string> = {
  PROLOGUE: 'Chapter 1 · Hospital Check-In',
  HOSPITAL_EXPLORE: 'Chapter 1 · Princeton-Plainsboro',
  HOUSE_EXAM: 'Chapter 1 · Dr. House Exam',
  ARROW_CUTSCENE: 'Cutscene · Stand Arrow Strike',
  STAND_LOTTERY: 'Chapter 1 · Stand Arrow Draw',
  FOREMAN_TRIAL: 'Chapter 1.5 · Foreman’s Objection!',
  FOREMAN_FIGHT: 'Chapter 1.6 · Super Sentai Dojo & Kaiju Battle!',
  GLASS_BREACH: 'Chapter 1.7 · Hospital Glass Barrier',
  HOSPITAL_EXIT_CUTSCENE: 'Cutscene · JoJo Manga Chapter',
  HORSE_RACE: 'Chapter 2 · Steel Ball Run Race',
  BATTLE_INTRO: 'Chapter 2 · Mt. Differential',
  BATTLE_1: 'Chapter 2 · Ridge Differential',
  CLINIC_ANNEX: 'Chapter 2.5 · ??????’s Hospital',
  DR_BOWSER_PUZZLE: 'Chapter 2.6 · Dr. Bowser’s Pill Clash!',
  BOWSER_KART_CHASE: 'Chapter 2.62 · 3D Ambulance Kart Chase!',
  STONE_BREACH: 'Chapter 2.65 · Ancient Stone Wall',
  WARIOWARE_MEDLEY: 'Chapter 2.7 · Wario-House Chaos Medley!',
  TUCKER_INTRO: 'Chapter 2.8 · The Alchemist Ambush',
  TUCKER_BATTLE: 'Chapter 2.9 · Shou Tucker & THE WORLD',
  INTERMISSION: 'Chapter 3 · Basecamp Confidant',
  PIANO_RHYTHM: 'Chapter 3 · Il Vento d’Oro Drop',
  BOSS_INTRO: 'Chapter 4 · Summit Arrival',
  BATTLE_2: 'Chapter 4 · Summit Boss',
  BIRTHDAY_BAKERY: 'Chapter 4.5 · Julia’s 20th Bakery',
  FINALE: 'Chapter 5 · Final Diagnosis',
};

export function GameHud({
  stage,
  stats,
  isMuted,
  onToggleMute,
  onOpenInventory,
  onPause,
  onRestart,
}: GameHudProps) {
  return (
    <div className="pointer-events-none fixed top-0 inset-x-0 z-30 px-3 sm:px-6 pt-3">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Left World-Matched Perimeter Cluster */}
        <div className="pointer-events-auto min-w-0 bg-[#141720]/95 border border-[#334155] px-3 sm:px-4 py-2 flex items-center gap-x-3 shadow-[3px_3px_0px_#e11d48]">
          <span className="font-display text-sm sm:text-lg font-bold tracking-wider uppercase text-[#f8f6f0] truncate">
            {STAGE_TITLES[stage]}
          </span>
          <span className="hidden md:inline text-[#475569]" aria-hidden="true">
            |
          </span>
          <div className="hidden md:flex items-center gap-2 text-xs font-mono tabular-nums text-[#cbd5e1] shrink-0">
            <span>Charm {stats.charm}</span>
            <span aria-hidden="true">·</span>
            <span>Guts {stats.guts}</span>
            <span aria-hidden="true">·</span>
            <span>Knowledge {stats.knowledge}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#f59e0b] font-bold">
              Rank {stats.confidantRank === 10 ? 'MAX' : stats.confidantRank}
            </span>
          </div>
        </div>

        {/* Right Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          {stage !== 'FINALE' && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Inventory (I)"
              title="Resident Evil Inventory [I]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenInventory();
              }}
              className="h-9 sm:h-10 px-2.5 sm:px-3 flex items-center gap-1.5 bg-[#0c1412] hover:bg-[#142923] border border-[#4d7c6f] text-[#4ade80] font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <Briefcase className="w-4 h-4" />
              <span className="hidden sm:inline">[I] Case</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label={isMuted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            title={isMuted ? 'Unmute [M]' : 'Mute [M]'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-[#141720]/95 hover:bg-[#1e2433] border border-[#334155] text-[#f8f6f0] transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart game (R)"
            title="Restart [R]"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-[#141720]/95 hover:bg-[#1e2433] border border-[#334155] text-[#f8f6f0] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game (Escape)"
            title="Pause [Esc]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-[#e11d48] hover:bg-[#be123c] border border-[#f8f6f0] text-[#f8f6f0] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
