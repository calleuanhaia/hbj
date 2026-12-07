import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Flame,
  Pill,
  RotateCw,
  Skull,
  Sparkles,
} from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import {
  playAllOutAttack,
  playEnemyHit,
  playHeal,
  playLevelUp,
  playUiTick,
} from '../game/audio';
import {
  createDrBowserState,
  DR_COLS,
  DR_ROWS,
  DrBowserState,
  getCapsuleSegments,
  hardDropCapsule,
  moveCapsule,
  PillColor,
  rotateCapsule,
  stepDrBowserTick,
} from '../game/drBowserEngine';

interface DrBowserPuzzleProps {
  isBlocked?: boolean;
  onVictory: () => void;
}

const COLOR_STYLES: Record<
  PillColor,
  { bg: string; border: string; shine: string }
> = {
  red: {
    bg: 'bg-[#ef4444]',
    border: 'border-[#fca5a5]',
    shine: 'bg-[#fee2e2]',
  },
  blue: {
    bg: 'bg-[#3b82f6]',
    border: 'border-[#93c5fd]',
    shine: 'bg-[#dbeafe]',
  },
  yellow: {
    bg: 'bg-[#eab308]',
    border: 'border-[#fef08a]',
    shine: 'bg-[#fef9c3]',
  },
};

export function DrBowserPuzzle({
  isBlocked = false,
  onVictory,
}: DrBowserPuzzleProps) {
  const [game, setGame] = useState<DrBowserState>(() => createDrBowserState());

  // Gravity drop loop
  useEffect(() => {
    if (isBlocked || game.status !== 'playing') return;
    const timer = window.setInterval(() => {
      setGame((prev) => {
        const next = stepDrBowserTick(prev);
        if (next.virusesRemaining < prev.virusesRemaining) {
          playHeal();
        }
        if (next.status === 'victory' && prev.status === 'playing') {
          playAllOutAttack();
          playLevelUp();
        } else if (next.status === 'lost' && prev.status === 'playing') {
          playEnemyHit();
        }
        return next;
      });
    }, 560);
    return () => window.clearInterval(timer);
  }, [isBlocked, game.status]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked || game.status !== 'playing') return;
      const lower = e.key.toLowerCase();
      if (lower === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setGame((prev) => moveCapsule(prev, -1, 0).state);
      } else if (lower === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        setGame((prev) => moveCapsule(prev, 1, 0).state);
      } else if (lower === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        setGame((prev) => stepDrBowserTick(prev));
      } else if (lower === 'w' || e.key === 'ArrowUp' || lower === 'z') {
        e.preventDefault();
        playUiTick();
        setGame((prev) => rotateCapsule(prev));
      } else if (e.key === ' ') {
        e.preventDefault();
        setGame((prev) => {
          const next = hardDropCapsule(prev);
          if (next.virusesRemaining < prev.virusesRemaining) {
            playHeal();
          } else {
            playUiTick();
          }
          if (next.status === 'victory') {
            playAllOutAttack();
            playLevelUp();
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBlocked, game.status]);

  const activeSegs = getCapsuleSegments(game.active);

  return (
    <main className="min-h-screen w-full bg-[#090d16] text-[#f8f6f0] pt-16 pb-6 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-5xl bg-[#111624] border-2 border-[#f8f6f0] shadow-[10px_10px_0px_#e11d48] overflow-hidden">
        {/* Classic Dr. Bowser Arcade Title Bar */}
        <div className="px-4 py-3 bg-[#171d2f] border-b-2 border-[#334155] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Pill className="w-5 h-5 text-[#facc15]" />
            <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wider text-[#f8f6f0]">
              DR. BOWSER
            </h1>
            <span className="font-mono text-xs px-2 py-0.5 bg-[#7f1d1d] border border-[#ef4444] text-[#fecaca] uppercase">
              Malpractice Pill Showdown
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-[#facc15] font-bold">
              VIRUSES LEFT: {game.virusesRemaining} / {game.initialViruses}
            </span>
            <span className="text-[#38bdf8] font-bold">SCORE: {game.score}</span>
          </div>
        </div>

        {/* Main Split Layout: Medical Bottle (Left) + Dr. Bowser Boss Pod (Right) */}
        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Dr. Mario Bottle Stage */}
          <div className="lg:col-span-7 flex flex-col items-center">
            {/* Bottle Neck Lip */}
            <div className="w-24 h-4 bg-[#475569] border-x-2 border-t-2 border-[#cbd5e1]" />
            <div
              data-testid="dr-bowser-bottle"
              className="bg-[#05070c] border-4 border-[#94a3b8] p-1.5 shadow-[0_0_24px_rgba(56,189,248,0.2)]"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${DR_COLS}, minmax(0, 1fr))`,
                gap: '2px',
              }}
            >
              {game.grid.map((row, rIdx) =>
                row.map((cell, cIdx) => {
                  const activeHit =
                    game.status === 'playing'
                      ? activeSegs.find((s) => s.row === rIdx && s.col === cIdx)
                      : undefined;

                  const effectiveColor = activeHit
                    ? activeHit.color
                    : cell.kind !== 'empty'
                      ? cell.color
                      : null;

                  const isVirus = !activeHit && cell.kind === 'virus';
                  const style = effectiveColor ? COLOR_STYLES[effectiveColor] : null;

                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      className={`w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center relative border ${
                        style
                          ? `${style.bg} ${style.border}`
                          : 'bg-[#0b101d] border-[#1e293b]/50'
                      } ${isVirus ? 'rounded-full' : activeHit || cell.kind === 'pill' ? 'rounded-sm' : ''}`}
                    >
                      {isVirus && (
                        <>
                          <Skull className="w-4 h-4 text-[#0b0e14]" />
                          <span className="sr-only">{effectiveColor} virus</span>
                        </>
                      )}
                      {(activeHit || cell.kind === 'pill') && style && (
                        <div
                          className={`w-2.5 h-1.5 ${style.shine} opacity-80 absolute top-1 left-1`}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Boss HUD + Next Capsule + Touch Controls */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Dr. Bowser Boss Card */}
            <div className="bg-[#141720] border-2 border-[#ef4444] p-3.5 shadow-[5px_5px_0px_#e11d48]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-20 h-20 border-2 border-[#facc15] bg-[#0b0e14] shrink-0 overflow-hidden">
                  <AssetImage
                    src={GAME_ASSETS.drBowserDoc}
                    alt="Dr. Bowser M.D."
                    fallbackLabel="Dr. Bowser"
                    className={`w-full h-full object-cover ${
                      game.status === 'victory' ? 'grayscale opacity-50' : ''
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-xl font-black uppercase text-[#fca5a5]">
                    Dr. Bowser, M.D.
                  </p>
                  <p className="font-mono text-xs text-[#94a3b8] mb-1.5">
                    Chief of ??????’s Hospital
                  </p>
                  <div className="w-full h-3 bg-[#0b0e14] border border-[#475569]">
                    <div
                      className="h-full bg-[#ef4444] transition-all duration-300"
                      style={{
                        width: `${Math.round((game.bowserHp / game.bowserMaxHp) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#cbd5e1] tabular-nums">
                    HP {game.bowserHp} / {game.bowserMaxHp}
                  </p>
                </div>
              </div>

              <div className="px-3 py-2 bg-[#0b0e14] border border-[#334155] font-mono text-xs text-[#fde047]">
                ▸ {game.banner}
              </div>
            </div>

            {/* Next Pill Preview */}
            <div className="bg-[#141720] border border-[#334155] p-3 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase text-[#94a3b8] font-bold">
                  Next Prescription Pill
                </p>
                <p className="font-mono text-[11px] text-[#64748b]">
                  Align 4 matching colors!
                </p>
              </div>
              <div className="flex items-center gap-0.5 bg-[#0b0e14] border border-[#475569] p-1.5">
                <div
                  className={`w-6 h-6 border ${COLOR_STYLES[game.nextColors[0]].bg} ${COLOR_STYLES[game.nextColors[0]].border}`}
                />
                <div
                  className={`w-6 h-6 border ${COLOR_STYLES[game.nextColors[1]].bg} ${COLOR_STYLES[game.nextColors[1]].border}`}
                />
              </div>
            </div>

            {/* Controls Pad or End State */}
            {game.status === 'victory' ? (
              <div className="bg-[#052e16] border-2 border-[#22c55e] p-4 space-y-3">
                <div className="flex items-center gap-2 text-[#4ade80]">
                  <Sparkles className="w-5 h-5" />
                  <h2 className="font-display text-2xl font-black uppercase">
                    Dr. Bowser Defeated!
                  </h2>
                </div>
                <p className="font-mono text-xs text-[#dcfce7]">
                  Bowser’s fake hospital is cleared! The portal out of ??????’s Hospital is unlocked!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playLevelUp();
                    onVictory();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] font-display text-xl font-black uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
                >
                  <span>Exit to Basecamp</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            ) : game.status === 'lost' ? (
              <div className="bg-[#450a0a] border-2 border-[#ef4444] p-4 space-y-3">
                <p className="font-display text-xl font-black uppercase text-[#fca5a5]">
                  Bottle Overflowed!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setGame(createDrBowserState());
                  }}
                  className="w-full px-5 py-2.5 bg-[#ef4444] hover:bg-[#dc2626] text-[#f8f6f0] font-display text-lg font-bold uppercase border-2 border-[#f8f6f0] cursor-pointer"
                >
                  Retry Dr. Bowser
                </button>
              </div>
            ) : (
              <div className="bg-[#141720] border border-[#334155] p-3 space-y-2.5">
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    aria-label="Pill Left"
                    onClick={() => setGame((prev) => moveCapsule(prev, -1, 0).state)}
                    className="py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Pill Rotate"
                    onClick={() => {
                      playUiTick();
                      setGame((prev) => rotateCapsule(prev));
                    }}
                    className="py-2 bg-[#1d4ed8] hover:bg-[#1e40af] border border-[#93c5fd] flex items-center justify-center cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Pill Down"
                    onClick={() => setGame((prev) => stepDrBowserTick(prev))}
                    className="py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Pill Right"
                    onClick={() => setGame((prev) => moveCapsule(prev, 1, 0).state)}
                    className="py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setGame((prev) => {
                      const next = hardDropCapsule(prev);
                      if (next.virusesRemaining < prev.virusesRemaining) {
                        playHeal();
                      } else {
                        playUiTick();
                      }
                      if (next.status === 'victory') {
                        playAllOutAttack();
                        playLevelUp();
                      }
                      return next;
                    });
                  }}
                  className="w-full py-2 bg-[#f59e0b] hover:bg-[#d97706] text-[#0e1016] font-display text-base font-black uppercase tracking-wider border border-[#f8f6f0] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-4 h-4" />
                  <span>Hard Drop [Space]</span>
                </button>

                <p className="font-mono text-[11px] text-[#94a3b8] text-center">
                  A/D Move · W/Up Rotate · S Drop · Space Hard Drop
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
