import { useEffect, useState } from 'react';
import {
  Shield,
  Search,
  Zap,
  Flame,
  Sparkles,
  Heart,
  Swords,
  Briefcase,
} from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import {
  executeAllOutAttack,
  executeAnalyze,
  executeEnemyTurn,
  executeGuard,
  executePlayerSkill,
  getStandDefinition,
} from '../game/combatEngine';
import { BattleState, ElementType, SocialStats } from '../game/types';
import {
  playAllOutAttack,
  playEnemyHit,
  playHeal,
  playLevelUp,
  playSlash,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';

interface BattleArenaProps {
  battle: BattleState;
  stats: SocialStats;
  isPaused: boolean;
  isInventoryOpen: boolean;
  onOpenInventory: () => void;
  onUpdateBattle: (next: BattleState) => void;
  onVictoryProceed: (summary: { allOutCount: number; damageDealt: number }) => void;
  onRetryBattle: () => void;
  onRestartGame: () => void;
  onLupusDischargeEnding?: () => void;
}

function getElementIcon(element: ElementType) {
  switch (element) {
    case 'elec':
      return <Zap className="w-4 h-4 text-[#f59e0b]" />;
    case 'fire':
      return <Flame className="w-4 h-4 text-[#fb7185]" />;
    case 'heal':
      return <Heart className="w-4 h-4 text-[#34d399]" />;
    case 'almighty':
      return <Sparkles className="w-4 h-4 text-[#f59e0b]" />;
    default:
      return <Swords className="w-4 h-4 text-[#cbd5e1]" />;
  }
}

export function BattleArena({
  battle,
  stats,
  isPaused,
  isInventoryOpen,
  onOpenInventory,
  onUpdateBattle,
  onVictoryProceed,
  onRetryBattle,
  onRestartGame,
  onLupusDischargeEnding,
}: BattleArenaProps) {
  const [enemyShake, setEnemyShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);

  const isPlayerTurn =
    battle.outcome === 'ongoing' && battle.actorTurn === 'player';

  const activeStand = getStandDefinition(battle.player.activeStandId);

  // Automatic enemy turn after 650ms delay
  useEffect(() => {
    if (
      isPaused ||
      isInventoryOpen ||
      battle.outcome !== 'ongoing' ||
      battle.actorTurn !== 'enemy'
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const next = executeEnemyTurn(battle);
      playEnemyHit();
      setPlayerShake(true);
      window.setTimeout(() => setPlayerShake(false), 320);
      onUpdateBattle(next);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [battle, isPaused, isInventoryOpen, onUpdateBattle]);

  useEffect(() => {
    if (battle.outcome === 'victory') {
      playLevelUp();
    }
  }, [battle.outcome]);

  const triggerEnemyHitShake = () => {
    setEnemyShake(true);
    window.setTimeout(() => setEnemyShake(false), 320);
  };

  const handleUseSkill = (skillId: string) => {
    if (!isPlayerTurn || isInventoryOpen) return;
    const skill = battle.skills.find((s) => s.id === skillId);
    if (!skill || battle.player.sp < skill.spCost) return;

    const next = executePlayerSkill(battle, skillId, stats);
    if (skill.element === 'heal') {
      playHeal();
    } else if (next.oneMore) {
      playWeaknessHit();
      triggerEnemyHitShake();
    } else {
      playSlash();
      triggerEnemyHitShake();
    }
    onUpdateBattle(next);
  };

  const handleAnalyze = () => {
    if (!isPlayerTurn || isInventoryOpen) return;
    playUiTick();
    onUpdateBattle(executeAnalyze(battle));
  };

  const handleGuard = () => {
    if (!isPlayerTurn || isInventoryOpen) return;
    playUiTick();
    onUpdateBattle(executeGuard(battle));
  };

  const handleAllOutAttack = () => {
    if (!isPlayerTurn || isInventoryOpen || !battle.enemy.isDown) return;
    playAllOutAttack();
    triggerEnemyHitShake();
    onUpdateBattle(executeAllOutAttack(battle, stats));
  };

  // Keyboard shortcuts during player turn
  useEffect(() => {
    if (isPaused || isInventoryOpen || !isPlayerTurn) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '3') {
        const idx = Number(e.key) - 1;
        const skill = battle.skills[idx];
        if (skill) {
          e.preventDefault();
          handleUseSkill(skill.id);
        }
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleAnalyze();
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        handleGuard();
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        onOpenInventory();
      } else if (e.key.toLowerCase() === 'f' && battle.enemy.isDown) {
        e.preventDefault();
        handleAllOutAttack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const enemyHpPercent = Math.max(
    0,
    Math.round((battle.enemy.hp / battle.enemy.maxHp) * 100)
  );
  const playerHpPercent = Math.max(
    0,
    Math.round((battle.player.hp / battle.player.maxHp) * 100)
  );
  const playerSpPercent = Math.max(
    0,
    Math.round((battle.player.sp / battle.player.maxSp) * 100)
  );

  const enemyImage =
    battle.battleId === 'lupus' ? GAME_ASSETS.lupus : GAME_ASSETS.sephiroth;

  return (
    <main className="relative min-h-screen w-full bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-4 sm:px-8 flex flex-col justify-between overflow-hidden">
      {/* Geometric Velvet Combat Backdrop */}
      <svg
        viewBox="0 0 1200 700"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points="0,0 520,0 320,700 0,700" fill="#181d2b" />
        <polygon points="780,0 1200,0 1200,700 940,700" fill="#2a121d" />
      </svg>

      <div className="relative z-10 max-w-6xl w-full mx-auto flex-1 flex flex-col justify-between gap-4">
        {/* Top Row: Enemy Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pt-2">
          {/* Left: Enemy Card & Telegraph */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b]">
                  {battle.enemy.arcana} · Turn {battle.turnNumber} · Phase{' '}
                  {battle.enemy.phase}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide text-[#f8f6f0]">
                  {battle.enemy.name}
                </h1>
              </div>

              {battle.enemy.isDown && (
                <div className="bg-[#f59e0b] text-[#0e1016] font-display text-2xl font-extrabold uppercase tracking-wider px-4 py-1 border-2 border-[#f8f6f0] shadow-[3px_3px_0px_#e11d48]">
                  DOWN! · 1 MORE
                </div>
              )}
            </div>

            {/* Enemy HP Bar */}
            <div className="bg-[#141720] border border-[#334155] p-3">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                <span className="text-[#cbd5e1]">{battle.enemy.subtitle}</span>
                <span className="text-[#f8f6f0] font-bold">
                  HP {battle.enemy.hp} / {battle.enemy.maxHp}
                </span>
              </div>
              <div className="relative h-4 bg-[#0e1016] border border-[#334155] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[#f59e0b]/45 transition-all duration-500"
                  style={{ width: `${enemyHpPercent}%` }}
                />
                <div
                  className="relative h-full bg-[#e11d48] transition-all duration-200"
                  style={{ width: `${enemyHpPercent}%` }}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div>
                  <span className="text-[#94a3b8]">Weaknesses: </span>
                  {battle.enemy.revealedWeaknesses ? (
                    <span className="text-[#f59e0b] font-bold uppercase">
                      {battle.enemy.weaknesses.join(' · ')}
                    </span>
                  ) : (
                    <span className="text-[#cbd5e1]">
                      Unknown (Press Analyze)
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-[#94a3b8]">Resists: </span>
                  <span className="text-[#cbd5e1] uppercase">
                    {battle.enemy.revealedWeaknesses
                      ? battle.enemy.resistances.join(' · ')
                      : '???'}
                  </span>
                </div>
              </div>
            </div>

            {/* Enemy Next Move Telegraph */}
            <div
              className={`p-3.5 border ${
                battle.enemy.nextMove.isHeavy
                  ? 'bg-[#2a121b] border-[#e11d48]'
                  : 'bg-[#141720] border-[#334155]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono uppercase tracking-wider mb-1">
                <span
                  className={
                    battle.enemy.nextMove.isHeavy
                      ? 'text-[#fb7185] font-bold'
                      : 'text-[#94a3b8]'
                  }
                >
                  {battle.enemy.nextMove.isHeavy
                    ? 'Heavy Attack Telegraphed — Guard Recommended'
                    : 'Enemy Intent'}
                </span>
                <span className="text-[#f8f6f0] tabular-nums">
                  {battle.enemy.nextMove.moveName} (~
                  {battle.enemy.nextMove.baseDamage +
                    (battle.enemy.phase === 2 ? 6 : 0)}{' '}
                  DMG)
                </span>
              </div>
              <p className="text-sm text-[#e2e8f0] italic">
                {battle.enemy.nextMove.quote}
              </p>
            </div>
          </div>

          {/* Right: Enemy Artwork + Cut-in Banner */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
            <div
              className={`w-56 h-56 sm:w-68 sm:h-68 border-2 border-[#f8f6f0] bg-[#141720] shadow-[8px_8px_0px_#e11d48] overflow-hidden ${
                enemyShake ? 'animate-hit-shake' : 'animate-persona-float'
              }`}
            >
              <AssetImage
                src={enemyImage}
                alt={battle.enemy.name}
                className="w-full h-full object-cover"
                fallbackLabel={battle.enemy.name}
              />
            </div>

            {battle.lastBanner && (
              <div
                aria-live="polite"
                className="mt-3 bg-[#e11d48] text-[#f8f6f0] border-2 border-[#f8f6f0] px-5 py-1.5 font-display text-2xl font-bold uppercase tracking-wider shadow-[4px_4px_0px_#f59e0b]"
              >
                {battle.lastBanner}
              </div>
            )}
          </div>
        </div>

        {/* Bottom HUD Tray: Player Status + Multi-Stand Deck + Battle Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Player Card */}
          <section
            className={`lg:col-span-3 bg-[#141720] border border-[#334155] p-4 flex items-center gap-3.5 ${
              playerShake ? 'animate-hit-shake' : ''
            }`}
          >
            <div className="w-16 h-20 shrink-0 border border-[#f8f6f0] overflow-hidden bg-[#0e1016]">
              <AssetImage
                src={GAME_ASSETS.julia}
                alt="Julia portrait"
                className="w-full h-full object-cover object-top"
                fallbackLabel="Julia"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#f8f6f0] truncate">
                  {battle.player.name}
                </h2>
              </div>
              <p
                className="text-xs font-mono font-bold truncate"
                style={{ color: activeStand.accentColor }}
              >
                {activeStand.name}
              </p>

              {/* HP */}
              <div className="mt-2">
                <div className="flex justify-between text-xs font-mono tabular-nums mb-1">
                  <span className="text-[#94a3b8]">HP</span>
                  <span className="text-[#f8f6f0] font-bold">
                    {battle.player.hp} / {battle.player.maxHp}
                  </span>
                </div>
                <div className="h-2.5 bg-[#0e1016] border border-[#334155]">
                  <div
                    className="h-full bg-[#10b981] transition-all duration-200"
                    style={{ width: `${playerHpPercent}%` }}
                  />
                </div>
              </div>

              {/* SP */}
              <div className="mt-2">
                <div className="flex justify-between text-xs font-mono tabular-nums mb-1">
                  <span className="text-[#94a3b8]">SP</span>
                  <span className="text-[#f8f6f0] font-bold">
                    {battle.player.sp} / {battle.player.maxSp}
                  </span>
                </div>
                <div className="h-2.5 bg-[#0e1016] border border-[#334155]">
                  <div
                    className="h-full bg-[#38bdf8] transition-all duration-200"
                    style={{ width: `${playerSpPercent}%` }}
                  />
                </div>
              </div>

              <p className="mt-2 text-xs font-mono text-[#cbd5e1]">
                {battle.player.isGuarding
                  ? 'Status: Guarding (-55% DMG)'
                  : isPlayerTurn
                  ? 'Turn: Julia Ready'
                  : 'Turn: Enemy Acting...'}
              </p>
            </div>
          </section>

          {/* Single Destined Stand + Action Deck */}
          <section className="lg:col-span-6 bg-[#141720] border border-[#334155] p-4 flex flex-col gap-3">
            {/* Destined Stand Banner */}
            <div
              className="bg-[#0e1016] border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2"
              style={{ borderColor: activeStand.accentColor }}
            >
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#94a3b8]">
                  Stand Arrow Destiny · {activeStand.arcana}
                </div>
                <div
                  className="font-display text-xl font-bold uppercase tracking-wide"
                  style={{ color: activeStand.accentColor }}
                >
                  {activeStand.name}
                </div>
              </div>
              <div className="text-right font-mono text-[11px]">
                <div className="text-[#cbd5e1]">{activeStand.specialty}</div>
                {battle.player.requiemOverdrive && (
                  <span className="inline-block mt-0.5 px-2 py-0.5 bg-[#f59e0b] text-[#0e1016] font-bold uppercase">
                    Overdrive Active
                  </span>
                )}
              </div>
            </div>

            {battle.enemy.isDown && isPlayerTurn && (
              <button
                type="button"
                onClick={handleAllOutAttack}
                className="w-full py-2.5 px-4 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] cursor-pointer transition-transform active:translate-y-0.5"
              >
                [F] All-Out Attack! (Massive Burst)
              </button>
            )}

            {/* Active Stand Skills */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {battle.skills.map((skill, idx) => {
                const canAfford = battle.player.sp >= skill.spCost;
                const isWeakHint =
                  battle.enemy.revealedWeaknesses &&
                  battle.enemy.weaknesses.includes(skill.element);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    disabled={!isPlayerTurn || !canAfford}
                    onClick={() => handleUseSkill(skill.id)}
                    className={`text-left px-3 py-2.5 border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      isWeakHint
                        ? 'bg-[#2a1911] hover:bg-[#3b2114] border-[#f59e0b]'
                        : 'bg-[#1d2230] hover:bg-[#283044] border-[#475569]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-xs sm:text-sm text-[#f8f6f0]">
                        {getElementIcon(skill.element)}
                        <span>
                          [{idx + 1}] {skill.name}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-[#38bdf8] shrink-0">
                        {skill.spCost > 0 ? `${skill.spCost} SP` : '0 SP'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#cbd5e1] mt-0.5">
                      {isWeakHint ? 'WEAK! · ' : ''}
                      {skill.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Utility Actions: Analyze, Guard, RE Inventory Bag */}
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <button
                type="button"
                disabled={!isPlayerTurn}
                onClick={handleAnalyze}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#0e1016] hover:bg-[#1e2433] border border-[#475569] text-xs font-semibold text-[#f8f6f0] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Search className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>[A] Analyze</span>
              </button>
              <button
                type="button"
                disabled={!isPlayerTurn}
                onClick={handleGuard}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#0e1016] hover:bg-[#1e2433] border border-[#475569] text-xs font-semibold text-[#f8f6f0] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Shield className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span>[G] Guard</span>
              </button>
              <button
                type="button"
                disabled={!isPlayerTurn}
                onClick={onOpenInventory}
                className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#0c1412] hover:bg-[#142923] border border-[#4d7c6f] text-xs font-semibold text-[#4ade80] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>[B] RE Bag</span>
              </button>
            </div>
          </section>

          {/* Compact Battle Log */}
          <section className="lg:col-span-3 bg-[#141720] border border-[#334155] p-4 flex flex-col">
            <h3 className="font-display text-lg font-bold uppercase tracking-wider text-[#f59e0b] mb-2">
              Battle Feed
            </h3>
            <ul className="space-y-1.5 text-xs leading-snug font-mono overflow-y-auto max-h-44">
              {battle.logs.map((entry) => (
                <li
                  key={entry.id}
                  className={
                    entry.tone === 'weak'
                      ? 'text-[#f59e0b] font-bold'
                      : entry.tone === 'crit'
                      ? 'text-[#fb7185] font-bold'
                      : entry.tone === 'heal'
                      ? 'text-[#34d399]'
                      : entry.tone === 'enemy'
                      ? 'text-[#fda4af]'
                      : 'text-[#cbd5e1]'
                  }
                >
                  {entry.text}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Victory / Defeat Overlay Modal */}
      {battle.outcome !== 'ongoing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="battle-outcome-title"
          className="fixed inset-0 z-40 bg-[#0e1016]/85 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#141720] border-2 border-[#f8f6f0] shadow-[6px_6px_0px_#e11d48] p-6 sm:p-8 text-[#f8f6f0]">
            <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b] mb-1">
              {battle.outcome === 'victory'
                ? 'Phantom Battle Cleared'
                : 'Differential Collapse'}
            </p>
            <h2
              id="battle-outcome-title"
              className="font-display text-4xl font-bold uppercase tracking-wide mb-4"
            >
              {battle.outcome === 'victory' ? 'Victory!' : 'Knocked Out'}
            </h2>

            <div className="grid grid-cols-3 gap-3 mb-6 p-3 bg-[#0e1016] border border-[#334155] text-center font-mono tabular-nums">
              <div>
                <div className="text-xs text-[#94a3b8]">Turns</div>
                <div className="text-xl font-bold">{battle.turnNumber}</div>
              </div>
              <div>
                <div className="text-xs text-[#94a3b8]">All-Outs</div>
                <div className="text-xl font-bold text-[#f59e0b]">
                  {battle.allOutCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#94a3b8]">Damage</div>
                <div className="text-xl font-bold">{battle.damageDealtTotal}</div>
              </div>
            </div>

            {battle.outcome === 'victory' ? (
              <button
                type="button"
                onClick={() => {
                  playUiTick();
                  onVictoryProceed({
                    allOutCount: battle.allOutCount,
                    damageDealt: battle.damageDealtTotal,
                  });
                }}
                className="w-full py-3.5 px-5 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] cursor-pointer"
              >
                Continue Story
              </button>
            ) : (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => {
                    playUiTick();
                    onRetryBattle();
                  }}
                  className="w-full py-3 px-4 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer"
                >
                  Try Again
                </button>
                {onLupusDischargeEnding && (
                  <button
                    type="button"
                    onClick={() => {
                      playUiTick();
                      onLupusDischargeEnding();
                    }}
                    className="w-full py-2.5 px-4 bg-[#2e1065] hover:bg-[#4c1d95] text-[#f8f6f0] font-mono text-xs sm:text-sm font-bold uppercase tracking-wider border border-[#a855f7] cursor-pointer"
                  >
                    Accept House’s Emergency Lupus Discharge (Ending IV)
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestartGame}
                  className="w-full py-2.5 px-4 bg-[#1d2230] hover:bg-[#283044] text-[#cbd5e1] font-display text-lg uppercase tracking-wider border border-[#475569] cursor-pointer"
                >
                  Restart Adventure
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
