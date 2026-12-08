import { useCallback, useEffect, useRef, useState } from 'react';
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
import { StandArtwork, getStandRushWord } from './StandArtwork';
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
  finishStandCry,
  playAllOutAttack,
  playEnemyHit,
  playHeal,
  playLevelUp,
  playSlash,
  playUiTick,
  playWeaknessHit,
  preloadStandCries,
  startStandCryRush,
  stopStandCry,
  triggerStandCryHit,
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

interface RushStamp {
  id: number;
  x: number;
  y: number;
  rot: number;
  label: string;
}

interface StandRushState {
  active: boolean;
  phase: 'mashing' | 'finisher';
  hits: number;
  timeLeftMs: number;
  stamps: RushStamp[];
}

const INITIAL_RUSH_STATE: StandRushState = {
  active: false,
  phase: 'mashing',
  hits: 0,
  timeLeftMs: 2500,
  stamps: [],
};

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
  const [isActionResolving, setIsActionResolving] = useState(false);
  const [rushState, setRushState] = useState<StandRushState>(INITIAL_RUSH_STATE);
  const rushHitsRef = useRef(0);
  const stampSeqRef = useRef(1);
  const actionTimerRef = useRef<number | null>(null);

  const isPlayerTurn =
    battle.outcome === 'ongoing' &&
    battle.actorTurn === 'player' &&
    !isActionResolving;

  const activeStand = getStandDefinition(battle.player.activeStandId);
  const rushWord = getStandRushWord(activeStand.id);

  useEffect(() => {
    preloadStandCries(activeStand.id);
    return () => {
      stopStandCry();
    };
  }, [activeStand.id]);

  useEffect(() => {
    if (isPaused || isInventoryOpen) {
      stopStandCry();
    }
  }, [isPaused, isInventoryOpen]);

  useEffect(() => {
    return () => {
      if (actionTimerRef.current !== null) {
        window.clearTimeout(actionTimerRef.current);
      }
    };
  }, []);

  // Automatic enemy turn after a crisp 800ms telegraph & counter beat
  useEffect(() => {
    if (
      isPaused ||
      isInventoryOpen ||
      rushState.active ||
      isActionResolving ||
      battle.outcome !== 'ongoing' ||
      battle.actorTurn !== 'enemy'
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const next = executeEnemyTurn(battle);
      playEnemyHit();
      setPlayerShake(true);
      setIsActionResolving(true);
      window.setTimeout(() => setPlayerShake(false), 300);
      window.setTimeout(() => setIsActionResolving(false), 320);
      onUpdateBattle(next);
    }, 800);

    return () => window.clearTimeout(timer);
  }, [
    battle,
    isPaused,
    isInventoryOpen,
    rushState.active,
    isActionResolving,
    onUpdateBattle,
  ]);

  useEffect(() => {
    if (battle.outcome !== 'ongoing') {
      setIsActionResolving(false);
    }
    if (battle.outcome === 'victory') {
      playLevelUp();
    }
  }, [battle.outcome]);

  const triggerEnemyHitShake = useCallback(() => {
    setEnemyShake(true);
    window.setTimeout(() => setEnemyShake(false), 320);
  }, []);

  const commitAllOutAttack = useCallback(
    (finalHits: number) => {
      setRushState(INITIAL_RUSH_STATE);
      triggerEnemyHitShake();
      onUpdateBattle(executeAllOutAttack(battle, stats, finalHits, rushWord));
    },
    [battle, stats, rushWord, triggerEnemyHitShake, onUpdateBattle]
  );

  // Countdown tick during Stand Rush mashing
  useEffect(() => {
    if (!rushState.active || rushState.phase !== 'mashing' || isPaused || isInventoryOpen) {
      return;
    }

    const interval = window.setInterval(() => {
      setRushState((prev) => {
        if (!prev.active || prev.phase !== 'mashing') return prev;
        const nextTime = prev.timeLeftMs - 50;
        if (nextTime <= 0) {
          finishStandCry(activeStand.id, true);
          playAllOutAttack();
          return { ...prev, timeLeftMs: 0, phase: 'finisher' };
        }
        return { ...prev, timeLeftMs: nextTime };
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [rushState.active, rushState.phase, isPaused, isInventoryOpen, activeStand.id]);

  // Brief finisher beat ("SHOW'S OVER!!") before applying burst damage
  useEffect(() => {
    if (!rushState.active || rushState.phase !== 'finisher' || isPaused || isInventoryOpen) {
      return;
    }

    const finisherTimer = window.setTimeout(() => {
      commitAllOutAttack(rushHitsRef.current);
    }, 520);

    return () => window.clearTimeout(finisherTimer);
  }, [rushState.active, rushState.phase, isPaused, isInventoryOpen, commitAllOutAttack]);

  const handleUseSkill = (skillId: string) => {
    if (!isPlayerTurn || isInventoryOpen || rushState.active) return;
    const skill = battle.skills.find((s) => s.id === skillId);
    if (!skill || battle.player.sp < skill.spCost) return;

    setIsActionResolving(true);
    const next = executePlayerSkill(battle, skillId, stats);
    if (skill.element === 'heal') {
      playHeal();
    } else {
      triggerStandCryHit(activeStand.id);
      if (next.oneMore) {
        playWeaknessHit();
        triggerEnemyHitShake();
      } else {
        playSlash();
        triggerEnemyHitShake();
      }
    }
    onUpdateBattle(next);
    if (next.outcome !== 'ongoing') {
      setIsActionResolving(false);
      return;
    }
    actionTimerRef.current = window.setTimeout(() => {
      actionTimerRef.current = null;
      setIsActionResolving(false);
    }, 450);
  };

  const handleAnalyze = () => {
    if (!isPlayerTurn || isInventoryOpen || rushState.active) return;
    playUiTick();
    onUpdateBattle(executeAnalyze(battle));
  };

  const handleGuard = () => {
    if (!isPlayerTurn || isInventoryOpen || rushState.active) return;
    setIsActionResolving(true);
    playUiTick();
    onUpdateBattle(executeGuard(battle));
    actionTimerRef.current = window.setTimeout(() => {
      actionTimerRef.current = null;
      setIsActionResolving(false);
    }, 400);
  };

  const handleRegisterRushHit = useCallback(() => {
    if (!rushState.active || rushState.phase !== 'mashing' || isPaused || isInventoryOpen) {
      return;
    }
    const nextHits = rushHitsRef.current + 1;
    rushHitsRef.current = nextHits;
    if (nextHits % 3 === 0) {
      playWeaknessHit();
    } else {
      playSlash();
    }
    triggerEnemyHitShake();

    const stampId = stampSeqRef.current++;
    const x = 14 + ((stampId * 29) % 72);
    const y = 16 + ((stampId * 23) % 64);
    const rot = ((stampId * 19) % 32) - 16;

    setRushState((prev) => ({
      ...prev,
      hits: nextHits,
      stamps: [...prev.stamps.slice(-7), { id: stampId, x, y, rot, label: rushWord }],
    }));
  }, [rushState.active, rushState.phase, isPaused, isInventoryOpen, rushWord, triggerEnemyHitShake]);

  const handleAllOutAttack = () => {
    if (!isPlayerTurn || isInventoryOpen || !battle.enemy.isDown || rushState.active) return;
    playUiTick();
    startStandCryRush(activeStand.id);
    rushHitsRef.current = 1;
    const initialStampId = stampSeqRef.current++;
    setRushState({
      active: true,
      phase: 'mashing',
      hits: 1,
      timeLeftMs: 2500,
      stamps: [{ id: initialStampId, x: 50, y: 42, rot: -8, label: rushWord }],
    });
  };

  // Keyboard shortcuts during player turn & Stand Rush mashing
  useEffect(() => {
    if (isPaused || isInventoryOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (rushState.active) {
        if (
          rushState.phase === 'mashing' &&
          (e.key === ' ' ||
            e.key === 'Enter' ||
            e.key.toLowerCase() === 'e' ||
            e.key.toLowerCase() === 'f')
        ) {
          e.preventDefault();
          handleRegisterRushHit();
        }
        return;
      }

      if (!isPlayerTurn) return;

      if (e.key >= '1' && e.key <= '4') {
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

          {/* Right: Summoned Stand + Enemy VS Duel Showcase */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
            <div className="flex items-end justify-center gap-3 sm:gap-4 w-full">
              {/* Summoned Stand Portrait */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-36 h-44 sm:w-44 sm:h-52 border-2 bg-[#141720] overflow-hidden flex flex-col items-center justify-between p-2 ${
                    playerShake ? 'animate-hit-shake' : ''
                  }`}
                  style={{
                    borderColor: activeStand.accentColor,
                    boxShadow: `6px 6px 0px ${activeStand.accentColor}`,
                  }}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#cbd5e1]">
                    <span className="truncate font-bold" style={{ color: activeStand.accentColor }}>
                      {activeStand.name}
                    </span>
                    <span className="text-[#f59e0b] shrink-0">STAND</span>
                  </div>
                  <StandArtwork
                    standId={activeStand.id}
                    overdrive={battle.player.requiemOverdrive}
                    size="md"
                    className="w-full h-32 sm:h-36"
                  />
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#f8f6f0] truncate max-w-full">
                    "{activeStand.battleCry}"
                  </div>
                </div>
              </div>

              {/* Enemy Portrait */}
              <div
                className={`w-44 h-48 sm:w-56 sm:h-60 border-2 border-[#f8f6f0] bg-[#141720] shadow-[8px_8px_0px_#e11d48] overflow-hidden ${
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
                  : isActionResolving
                    ? 'Resolving Stand Turn...'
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
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 shrink-0 bg-[#141720] border border-[#334155]">
                  <StandArtwork
                    standId={activeStand.id}
                    overdrive={battle.player.requiemOverdrive}
                    size="sm"
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#94a3b8] truncate">
                    Stand Arrow Destiny · {activeStand.arcana}
                  </div>
                  <div
                    className="font-display text-xl font-bold uppercase tracking-wide truncate"
                    style={{ color: activeStand.accentColor }}
                  >
                    {activeStand.name}
                  </div>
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
            <div
              className={`grid grid-cols-1 gap-2 ${
                battle.skills.length > 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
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

      {/* Interactive 2.5s ORA / MUDA / CHUMIMIN Stand Rush Mash Mini-Game */}
      {rushState.active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Stand Rush All-Out Attack"
          className="fixed inset-0 z-40 bg-[#0e1016]/90 flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-2xl bg-[#141720] border-4 border-[#f8f6f0] shadow-[10px_10px_0px_#e11d48] p-5 sm:p-7 overflow-hidden">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b]">
                  All-Out Attack · Stand Rush Combo
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                  {rushState.phase === 'finisher'
                    ? "SHOW'S OVER!!"
                    : `MASH! ${rushWord}`}
                </h2>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs text-[#94a3b8] uppercase">Timer</div>
                <div className="text-2xl font-extrabold text-[#fb7185] tabular-nums">
                  {(rushState.timeLeftMs / 1000).toFixed(1)}s
                </div>
              </div>
            </div>

            {/* Interactive Rush Stage */}
            <button
              type="button"
              onClick={handleRegisterRushHit}
              disabled={rushState.phase !== 'mashing'}
              className="relative w-full h-56 sm:h-64 bg-[#0e1016] border-2 border-[#f59e0b] overflow-hidden cursor-pointer flex items-center justify-between px-4 sm:px-8 select-none active:scale-[0.99] transition-transform"
            >
              {/* Stand on Left */}
              <div className="w-32 h-32 sm:w-40 sm:h-40 shrink-0 z-10">
                <StandArtwork
                  standId={activeStand.id}
                  overdrive
                  size="md"
                  className="w-full h-full"
                />
              </div>

              {/* Center Counter */}
              <div className="z-20 text-center">
                <div className="font-display text-5xl sm:text-6xl font-extrabold text-[#facc15] drop-shadow-[3px_3px_0px_#e11d48] tabular-nums">
                  {rushState.hits} HITS
                </div>
                <div className="mt-1 inline-block px-3 py-0.5 bg-[#e11d48] text-[#f8f6f0] font-mono text-xs font-bold uppercase tracking-wider border border-[#f8f6f0]">
                  {(1 + Math.min(1.0, rushState.hits * 0.045)).toFixed(2)}x BURST DMG
                </div>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-[#cbd5e1]">
                  {rushState.phase === 'finisher'
                    ? 'FINISHING BLOW LANDED!'
                    : 'TAP / CLICK OR MASH [SPACE / E / F]!'}
                </p>
              </div>

              {/* Shaking Enemy on Right */}
              <div
                className={`w-28 h-32 sm:w-36 sm:h-40 shrink-0 border-2 border-[#e11d48] overflow-hidden z-10 ${
                  enemyShake ? 'animate-hit-shake' : ''
                }`}
              >
                <AssetImage
                  src={enemyImage}
                  alt={battle.enemy.name}
                  className="w-full h-full object-cover"
                  fallbackLabel={battle.enemy.name}
                />
              </div>

              {/* Comic Battle-Cry Stamps */}
              {rushState.stamps.map((stamp) => (
                <span
                  key={stamp.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-30 font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#facc15] drop-shadow-[2px_2px_0px_#e11d48]"
                  style={{
                    left: `${stamp.x}%`,
                    top: `${stamp.y}%`,
                    transform: `translate(-50%, -50%) rotate(${stamp.rot}deg)`,
                  }}
                >
                  {stamp.label}
                </span>
              ))}
            </button>

            {/* Rush Power Bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-[#cbd5e1]">
                  {rushState.hits >= 18
                    ? 'Dr. House: "Differential confirmed: blunt-force Stand trauma!"'
                    : rushState.hits >= 8
                      ? `Julia: "${rushWord} Keep hammering!"`
                      : 'Build up the Stand Rush gauge up to 2.00x!'}
                </span>
                <span className="text-[#f59e0b] font-bold tabular-nums">
                  {Math.min(100, Math.round((rushState.hits / 22) * 100))}%
                </span>
              </div>
              <div className="h-3 bg-[#0e1016] border border-[#334155]">
                <div
                  className="h-full bg-gradient-to-r from-[#f59e0b] to-[#e11d48] transition-all duration-75"
                  style={{ width: `${Math.min(100, (rushState.hits / 22) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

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
