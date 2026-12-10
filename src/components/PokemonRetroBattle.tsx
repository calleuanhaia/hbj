import { useEffect, useRef, useState } from 'react';
import { Disc, Repeat, ShieldAlert, Sparkles, Swords } from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import { unlockAchievement } from '../game/achievements';
import {
  playCheatActivatedSfx,
  playEnemyHit,
  playGtaVoiceClipById,
  playHeal,
  playLevelUp,
  playSonicVoiceClipById,
  playUiTick,
  playWeaknessHit,
  preloadCheatActivatedAudio,
  preloadGtaKartVoices,
  preloadSonicKartVoices,
  stopGtaKartVoices,
  stopSonicKartVoices,
} from '../game/audio';
import {
  activateCjKurwaCheat,
  advancePokemonIntro,
  createPokemonBattleState,
  executePokemonEnemyTurn,
  executePokemonMove,
  PokemonBattleState,
  switchPokemonFighter,
} from '../game/pokemonBattleEngine';
import {
  getShortConsoleLabel,
  PokemonMoveType,
  RETRO_CHARACTERS,
  RetroCharacterId,
} from '../game/retroCharacters';

interface PokemonRetroBattleProps {
  unlockedCharacterIds: RetroCharacterId[];
  enemyIdx?: number;
  triggerLabel?: string;
  isBlocked?: boolean;
  onVictory: (winnerId: RetroCharacterId) => void;
  onDefeat: () => void;
  onEscape?: () => void;
}

const MOVE_TYPE_STYLES: Record<PokemonMoveType, string> = {
  FIRE: 'bg-[#7c2d12] text-[#fed7aa] border-[#ea580c]',
  FIGHT: 'bg-[#7f1d1d] text-[#fecaca] border-[#ef4444]',
  SPEED: 'bg-[#1e3a8a] text-[#bfdbfe] border-[#3b82f6]',
  ALMIGHTY: 'bg-[#3b0764] text-[#e9d5ff] border-[#a855f7]',
  HEAL: 'bg-[#14532d] text-[#bbf7d0] border-[#22c55e]',
  CHAOS: 'bg-[#422006] text-[#fef08a] border-[#facc15]',
};

function hpBarColor(ratio: number): string {
  if (ratio > 0.5) return 'bg-[#22c55e]';
  if (ratio > 0.22) return 'bg-[#f59e0b]';
  return 'bg-[#ef4444]';
}

export function PokemonRetroBattle({
  unlockedCharacterIds,
  enemyIdx = 0,
  triggerLabel = 'ALERT! Annex Guard challenged Julia!',
  isBlocked = false,
  onVictory,
  onDefeat,
  onEscape,
}: PokemonRetroBattleProps) {
  const [battle, setBattle] = useState<PokemonBattleState>(() =>
    createPokemonBattleState(unlockedCharacterIds, enemyIdx, triggerLabel)
  );
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);
  const [cheatInput, setCheatInput] = useState('');
  const [cheatFlash, setCheatFlash] = useState(false);
  const [showCheatBanner, setShowCheatBanner] = useState(false);
  const [bowserCheatTaunt, setBowserCheatTaunt] = useState<string | null>(null);
  const [turnAnimPhase, setTurnAnimPhase] = useState<
    'idle' | 'player_acting' | 'enemy_acting'
  >('idle');
  const keyBufferRef = useRef('');
  const pendingMoveTimerRef = useRef<number | null>(null);
  const bowserTauntTimerRef = useRef<number | null>(null);
  const cheatBannerTimerRef = useRef<number | null>(null);
  const cheatFlashTimerRef = useRef<number | null>(null);
  const battleRef = useRef<PokemonBattleState>(battle);
  battleRef.current = battle;

  const activeDef = RETRO_CHARACTERS[battle.activeCharacterId];
  const activeFighter = battle.party[battle.activeCharacterId];
  const enemyHpRatio = Math.max(0, battle.enemyHp / battle.enemyMaxHp);
  const playerHpRatio = Math.max(0, activeFighter.hp / activeFighter.maxHp);
  const commandsReady = battle.phase === 'command' && turnAnimPhase === 'idle';

  // Sync newly unlocked characters if any
  useEffect(() => {
    setBattle((prev) => {
      const merged = Array.from(
        new Set([...prev.unlockedIds, ...unlockedCharacterIds])
      ) as RetroCharacterId[];
      return { ...prev, unlockedIds: merged };
    });
  }, [unlockedCharacterIds]);

  useEffect(() => {
    preloadCheatActivatedAudio();
    if (unlockedCharacterIds.includes('cj_ps2')) {
      preloadGtaKartVoices();
    }
    if (unlockedCharacterIds.includes('sonic_md')) {
      preloadSonicKartVoices();
    }
    return () => {
      stopGtaKartVoices();
      stopSonicKartVoices();
      if (pendingMoveTimerRef.current !== null) {
        window.clearTimeout(pendingMoveTimerRef.current);
      }
      if (bowserTauntTimerRef.current !== null) {
        window.clearTimeout(bowserTauntTimerRef.current);
      }
      if (cheatBannerTimerRef.current !== null) {
        window.clearTimeout(cheatBannerTimerRef.current);
      }
      if (cheatFlashTimerRef.current !== null) {
        window.clearTimeout(cheatFlashTimerRef.current);
      }
    };
  }, [unlockedCharacterIds]);

  // Classic Pokémon intro flash -> Capsule/Disc throw -> Enemy Turn choreography
  useEffect(() => {
    if (isBlocked) return;
    if (battle.phase === 'intro_flash') {
      playWeaknessHit();
      const timer = window.setTimeout(() => {
        playUiTick();
        setBattle((prev) => advancePokemonIntro(prev));
      }, 700);
      return () => window.clearTimeout(timer);
    }
    if (battle.phase === 'capsule_throw') {
      const timer = window.setTimeout(() => {
        playLevelUp();
        if (battleRef.current.activeCharacterId === 'sonic_md') {
          playSonicVoiceClipById('sonic_action_here_we_go');
        } else if (battleRef.current.activeCharacterId === 'cj_ps2') {
          playGtaVoiceClipById('cj_action_gravity');
        }
        setTurnAnimPhase('idle');
        setBattle((prev) => advancePokemonIntro(prev));
      }, 850);
      return () => window.clearTimeout(timer);
    }
    if (battle.phase === 'enemy_turn') {
      setTurnAnimPhase('enemy_acting');
      const strikeTimer = window.setTimeout(() => {
        setBattle((prev) => {
          const next = executePokemonEnemyTurn(prev);
          if (prev.playerImmortalThisRound) {
            playHeal();
          } else {
            playEnemyHit();
          }
          return next;
        });
      }, 680);
      return () => {
        window.clearTimeout(strikeTimer);
      };
    }
  }, [battle.phase, isBlocked]);

  // Recover command readiness cleanly after enemy turn transitions back to command/capsule/outcome
  useEffect(() => {
    if (
      battle.phase === 'victory' ||
      battle.phase === 'defeat' ||
      battle.phase === 'capsule_throw' ||
      battle.phase === 'intro_flash'
    ) {
      setTurnAnimPhase('idle');
      return;
    }
    if (battle.phase === 'command' && turnAnimPhase === 'enemy_acting') {
      const recoverTimer = window.setTimeout(() => {
        setTurnAnimPhase('idle');
      }, 220);
      return () => window.clearTimeout(recoverTimer);
    }
  }, [battle.phase, turnAnimPhase]);

  const tryTriggerKurwa = (raw: string) => {
    if (!raw.toLowerCase().includes('kurwa')) return false;
    const res = activateCjKurwaCheat(battleRef.current);

    if (res.blockedByBowser) {
      setBattle(res.state);
      playEnemyHit();
      setCheatInput('');
      keyBufferRef.current = '';
      setBowserCheatTaunt(
        res.bowserQuote ??
          'GWAHAHA!! Cheat codes do NOT work against Dr. Bowser — fight fair!'
      );
      if (bowserTauntTimerRef.current !== null) {
        window.clearTimeout(bowserTauntTimerRef.current);
      }
      bowserTauntTimerRef.current = window.setTimeout(() => {
        setBowserCheatTaunt(null);
      }, 6500);
      return false;
    }

    if (res.activated) {
      unlockAchievement('cj_secret_code');
      setBattle(res.state);
      setBowserCheatTaunt(null);
      setCheatInput('');
      keyBufferRef.current = '';
      playCheatActivatedSfx(() => {
        setShowCheatBanner(true);
        setCheatFlash(true);
        if (cheatBannerTimerRef.current !== null) {
          window.clearTimeout(cheatBannerTimerRef.current);
        }
        if (cheatFlashTimerRef.current !== null) {
          window.clearTimeout(cheatFlashTimerRef.current);
        }
        cheatBannerTimerRef.current = window.setTimeout(() => {
          setShowCheatBanner(false);
        }, 3200);
        cheatFlashTimerRef.current = window.setTimeout(() => {
          setCheatFlash(false);
        }, 700);
      });
      return true;
    }

    return false;
  };

  // Global keyboard support: 1-4 moves + passive "kurwa" typed anywhere while CJ is active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) return;
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (!isInputFocused && /^[a-zA-Z]$/.test(e.key)) {
        keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-12);
        if (keyBufferRef.current.endsWith('kurwa')) {
          tryTriggerKurwa(keyBufferRef.current);
          return;
        }
      }

      if (isInputFocused || !commandsReady) return;

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        triggerPlayerMove(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const triggerPlayerMove = (idx: number) => {
    if (!commandsReady || isBlocked) return;
    const move = battle.activeMoves[idx];
    if (!move) return;

    setShowSwitchMenu(false);
    setTurnAnimPhase('player_acting');
    playUiTick();

    setBattle((prev) => ({
      ...prev,
      lastBanner: `${activeDef.name} winds up ${move.name}...`,
    }));

    pendingMoveTimerRef.current = window.setTimeout(() => {
      pendingMoveTimerRef.current = null;
      if (move.healAmount) {
        playHeal();
      } else {
        playWeaknessHit();
      }
      setBattle((prev) => {
        const next = executePokemonMove(prev, idx);
        if (next.activeCharacterId === 'sonic_md') {
          if (next.phase === 'victory') {
            playSonicVoiceClipById('sonic_win_i_win');
          } else if (move.id === 'sonic_chaos') {
            playSonicVoiceClipById('sonic_action_supersonic_speed');
          } else if (move.id === 'sonic_spindash') {
            playSonicVoiceClipById('sonic_action_yes_woohoo');
          } else if (move.id === 'sonic_ring') {
            playSonicVoiceClipById('sonic_power_okie_dokie');
          } else if (move.id === 'sonic_chili') {
            playSonicVoiceClipById('sonic_action_sweet');
          }
        }
        if (next.phase === 'victory' || next.phase === 'command') {
          setTurnAnimPhase('idle');
        }
        return next;
      });
    }, 520);
  };

  const handleMoveClick = (idx: number) => {
    triggerPlayerMove(idx);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pokémon Retro Console Battle"
      className="fixed inset-0 z-50 bg-[#05070c]/95 overflow-y-auto p-3 sm:p-5 flex justify-center"
    >
      <style>{`
        @keyframes pkmn-flash {
          0%, 100% { opacity: 0; }
          20%, 60% { opacity: 0.92; }
          40%, 80% { opacity: 0.1; }
        }
        @keyframes pkmn-enemy-enter {
          0% { transform: translateX(-140px) scale(0.8); opacity: 0; }
          100% { transform: translateX(0) scale(1); opacity: 1; }
        }
        @keyframes pkmn-capsule-arc {
          0% { transform: translate(-180px, 70px) rotate(0deg) scale(0.8); opacity: 0.95; }
          55% { transform: translate(-45px, -48px) rotate(360deg) scale(1.15); opacity: 1; }
          88% { transform: translate(0px, 6px) rotate(680deg) scale(1.25); opacity: 1; }
          100% { transform: translate(0px, 0px) rotate(720deg) scale(1.8); opacity: 0; }
        }
        @keyframes pkmn-fighter-pop {
          0% { transform: scale(0.2); filter: brightness(2.8); opacity: 0; }
          65% { transform: scale(1.08); filter: brightness(1.4); opacity: 1; }
          100% { transform: scale(1); filter: brightness(1); opacity: 1; }
        }
      `}</style>

      <div className="my-auto w-full max-w-4xl bg-[#0e131f] border-2 border-[#f8f6f0] shadow-[10px_10px_0px_#e11d48] overflow-hidden relative">
        {/* GTA San Andreas "Cheat activated" HUD Banner (top-left, synced with single chime) */}
        {showCheatBanner && (
          <div
            role="status"
            aria-live="polite"
            data-testid="cj-cheat-activated-banner"
            className="pointer-events-none fixed top-14 left-3 sm:top-16 sm:left-6 z-[60]"
          >
            <img
              src={GAME_ASSETS.cheatActivatedBanner}
              alt="Cheat activated"
              className="w-[260px] sm:w-[360px] h-auto select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
            />
          </div>
        )}
        {/* Encounter Flash Overlay */}
        {battle.phase === 'intro_flash' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-[#f8fafc]"
            style={{ animation: 'pkmn-flash 0.8s steps(4) forwards' }}
          />
        )}

        {/* Kurwa Immortal Flash */}
        {cheatFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-[#facc15]/45 border-4 border-[#facc15]"
          />
        )}

        {/* Top Battle Header Strip */}
        <div className="px-4 py-2.5 bg-[#141b2d] border-b border-[#334155] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Disc className="w-4 h-4 text-[#facc15] animate-spin" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#facc15] font-bold">
              Retro Console Encounter · Turn {battle.turnCount}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#94a3b8]">
            <span>Squad Unlocked: {battle.unlockedIds.length} / 5</span>
            {battle.playerImmortalThisRound && (
              <span className="px-2 py-0.5 bg-[#422006] border border-[#facc15] text-[#fde047] font-bold uppercase">
                KURWA · ENTIRE BATTLE
              </span>
            )}
          </div>
        </div>

        {/* Classic Pokémon GBA / DS Split Battle Field */}
        <div className="relative bg-gradient-to-b from-[#172036] via-[#121826] to-[#0b101b] p-4 sm:p-6 border-b-2 border-[#334155] overflow-hidden">
          {/* Subtle scanline grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, transparent, transparent 3px, #38bdf8 3px, #38bdf8 4px)',
            }}
          />

          {/* Top Row: Enemy Nameplate (Left) + Enemy Sprite (Right) */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center mb-6">
            {/* Enemy Pokemon-style Status Box */}
            <div className="bg-[#f8f6f0] text-[#0e1016] border-2 border-[#0e1016] shadow-[5px_5px_0px_#334155] p-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide">
                  {battle.enemyName}
                </span>
                <span className="font-mono text-xs font-bold px-1.5 py-0.5 bg-[#0e1016] text-[#facc15]">
                  Lv.{battle.enemyLevel}
                </span>
              </div>
              <div className="w-full h-3.5 bg-[#1e293b] border border-[#0e1016] p-0.5">
                <div
                  className={`h-full transition-all duration-300 ${hpBarColor(enemyHpRatio)}`}
                  style={{ width: `${Math.round(enemyHpRatio * 100)}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] font-mono font-bold tabular-nums text-[#334155]">
                <span>{battle.enemyTitle}</span>
                <span>
                  HP {battle.enemyHp} / {battle.enemyMaxHp}
                </span>
              </div>
              {bowserCheatTaunt && battle.enemyId === 'dr_bowser' && (
                <div
                  role="status"
                  className="mt-2.5 bg-[#450a0a] border-2 border-[#ef4444] text-[#fef2f2] p-2.5 shadow-[4px_4px_0px_#0e1016]"
                >
                  <p className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#fca5a5] mb-0.5">
                    Dr. Bowser, M.D. · Anti-Cheat Decree
                  </p>
                  <p className="font-mono text-xs font-bold leading-snug">
                    “{bowserCheatTaunt}”
                  </p>
                </div>
              )}
            </div>

            {/* Enemy Pad & Sprite */}
            <div className="flex flex-col items-center justify-center relative">
              <div
                style={
                  battle.phase === 'intro_flash'
                    ? { animation: 'pkmn-enemy-enter 0.7s ease-out forwards' }
                    : undefined
                }
                className={`relative w-36 h-36 sm:w-44 sm:h-44 border-2 border-[#ef4444] bg-[#0b0e14] shadow-[0_0_24px_rgba(239,68,68,0.28)] overflow-hidden transition-transform duration-200 ${
                  turnAnimPhase === 'enemy_acting'
                    ? '-translate-x-5 translate-y-2 scale-105'
                    : turnAnimPhase === 'player_acting'
                      ? 'animate-hit-shake'
                      : ''
                }`}
              >
                <AssetImage
                  src={GAME_ASSETS[battle.enemySpriteKey]}
                  alt={battle.enemyName}
                  fallbackLabel={battle.enemyName}
                  className={`w-full h-full object-cover ${
                    battle.enemyHp <= 0 ? 'opacity-25 grayscale translate-y-4 transition-all duration-500' : ''
                  }`}
                />
              </div>
              <div className="w-44 h-4 -mt-2 bg-[#334155]/70 border border-[#64748b] rounded-[100%]" />
            </div>
          </div>

          {/* Bottom Row: Summoned Retro Character (Left) + Player Status Box (Right) */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            {/* Julia Trainer Corner + Disc Throw + Active Retro Fighter */}
            <div className="flex items-end justify-center gap-3 relative min-h-[175px]">
              {/* Mini Julia Trainer */}
              <div className="hidden sm:flex flex-col items-center shrink-0">
                <div className="w-16 h-16 border-2 border-[#f8f6f0] bg-[#141720] overflow-hidden shadow-[3px_3px_0px_#e11d48]">
                  <AssetImage
                    src={GAME_ASSETS.julia}
                    alt="Trainer Julia"
                    fallbackLabel="Julia"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#cbd5e1]">
                  Julia
                </span>
              </div>

              {/* Capsule / Disc Throw & Summoned Fighter */}
              <div className="flex flex-col items-center relative">
                {battle.phase === 'capsule_throw' && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
                  >
                    <div
                      style={{
                        animation: 'pkmn-capsule-arc 0.88s cubic-bezier(0.25,0.8,0.4,1) forwards',
                        borderColor: activeDef.accentColor,
                      }}
                      className="w-12 h-12 border-4 bg-[#0f172a] flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.8)]"
                    >
                      <Disc className="w-7 h-7 text-[#facc15]" />
                    </div>
                  </div>
                )}

                <div
                  key={`${battle.activeCharacterId}-${battle.phase === 'capsule_throw' ? 'throw' : 'ready'}`}
                  style={{
                    borderColor: battle.playerImmortalThisRound
                      ? '#facc15'
                      : activeDef.accentColor,
                    animation:
                      battle.phase === 'command'
                        ? 'pkmn-fighter-pop 0.35s ease-out'
                        : undefined,
                  }}
                  className={`relative w-36 h-36 sm:w-44 sm:h-44 border-2 bg-[#0b0e14] overflow-hidden transition-all duration-200 ${
                    battle.phase === 'intro_flash' || battle.phase === 'capsule_throw'
                      ? 'opacity-20'
                      : 'opacity-100'
                  } ${
                    turnAnimPhase === 'player_acting'
                      ? 'translate-x-5 -translate-y-2 scale-105'
                      : turnAnimPhase === 'enemy_acting'
                        ? 'animate-hit-shake'
                        : ''
                  } ${
                    battle.playerImmortalThisRound
                      ? 'shadow-[0_0_28px_rgba(250,204,21,0.75)]'
                      : 'shadow-[0_0_20px_rgba(56,189,248,0.22)]'
                  }`}
                >
                  <AssetImage
                    src={GAME_ASSETS[activeDef.spriteKey]}
                    alt={activeDef.name}
                    fallbackLabel={activeDef.name}
                    className="w-full h-full object-cover"
                  />
                  {battle.playerImmortalThisRound && (
                    <div className="absolute inset-x-0 bottom-0 bg-[#422006]/90 border-t border-[#facc15] py-0.5 text-center font-mono text-[10px] font-bold text-[#fef08a] uppercase">
                      IMMORTAL GOD-MODE!
                    </div>
                  )}
                </div>
                <div className="w-44 h-4 -mt-2 bg-[#1e3a8a]/65 border border-[#38bdf8] rounded-[100%]" />
              </div>
            </div>

            {/* Player Fighter Pokemon-style Status Box */}
            <div className="bg-[#f8f6f0] text-[#0e1016] border-2 border-[#0e1016] shadow-[5px_5px_0px_#e11d48] p-3">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide">
                  {activeDef.name}
                </span>
                <span
                  style={{ backgroundColor: activeDef.accentColor }}
                  className="font-mono text-[11px] font-bold px-2 py-0.5 text-[#f8fafc] uppercase"
                >
                  {getShortConsoleLabel(battle.activeCharacterId)}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[#475569] mb-1.5">
                {activeDef.gameTitle} · {activeDef.rarityLabel}
              </p>
              <div className="w-full h-3.5 bg-[#1e293b] border border-[#0e1016] p-0.5">
                <div
                  className={`h-full transition-all duration-300 ${
                    battle.playerImmortalThisRound
                      ? 'bg-[#facc15]'
                      : hpBarColor(playerHpRatio)
                  }`}
                  style={{ width: `${Math.round(playerHpRatio * 100)}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] font-mono font-bold tabular-nums text-[#334155]">
                <span>
                  {battle.playerImmortalThisRound
                    ? 'STATUS: IMMORTAL'
                    : activeFighter.guardThisTurn
                      ? 'STATUS: GUARDING'
                      : 'READY'}
                </span>
                <span>
                  HP {activeFighter.hp} / {activeFighter.maxHp}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Classic Dialogue / Combat Log Box */}
        <div className="px-4 py-3 bg-[#111827] border-b border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="font-mono text-sm text-[#f8f6f0] font-bold">
            ▸ {battle.lastBanner}
          </p>
          {battle.logs[1] && (
            <span className="font-mono text-xs text-[#94a3b8] truncate">
              {battle.logs[1]}
            </span>
          )}
        </div>

        {/* Command Deck / Switch Menu / Outcome Controls */}
        <div className="p-4 bg-[#0b0f19]">
          {battle.phase === 'victory' ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#052e16] border border-[#22c55e] p-4">
              <div>
                <p className="font-display text-2xl font-extrabold uppercase text-[#4ade80]">
                  Battle Won!
                </p>
                <p className="font-mono text-xs text-[#dcfce7]">
                  {battle.enemyId === 'dr_bowser'
                    ? `${activeDef.name} broke Dr. Bowser’s Pokémon squad! Brace for Phase 2: DR. BOWSER Pill Clash!`
                    : battle.kurwaUsedThisBattle
                      ? `${activeDef.name} knocked out ${battle.enemyName}. KURWA cheat ended — CJ returned to his normal moves!`
                      : `${activeDef.name} knocked out ${battle.enemyName}. Continue exploring ??????’s Hospital!`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playLevelUp();
                  onVictory(battle.activeCharacterId);
                }}
                className="px-6 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
              >
                {battle.enemyId === 'dr_bowser'
                  ? 'Start DR. BOWSER Clash!'
                  : 'Continue Exploring'}
              </button>
            </div>
          ) : battle.phase === 'defeat' ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#450a0a] border border-[#ef4444] p-4">
              <div>
                <p className="font-display text-2xl font-extrabold uppercase text-[#fca5a5]">
                  Squad Faint!
                </p>
                <p className="font-mono text-xs text-[#fee2e2]">
                  All retro characters fainted. Rematch with full HP!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playUiTick();
                  onDefeat();
                }}
                className="px-6 py-2.5 bg-[#ef4444] hover:bg-[#dc2626] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
              >
                Retry Battle
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* CJ Secret "kurwa" Cheat Console (appears ONLY when CJ is on the field!) */}
              {battle.activeCharacterId === 'cj_ps2' && (
                <div
                  className={`p-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    battle.enemyId === 'dr_bowser'
                      ? 'bg-[#450a0a]/60 border-[#ef4444] text-[#fecaca]'
                      : battle.kurwaUsedThisBattle
                        ? 'bg-[#422006]/80 border-[#facc15] text-[#fef08a]'
                        : 'bg-[#064e3b]/60 border-[#10b981] text-[#a7f3d0]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <Sparkles className="w-4 h-4 text-[#facc15] shrink-0" />
                    <span>
                      {battle.enemyId === 'dr_bowser'
                        ? 'CJ PS2 Secret Code: Type "kurwa" — warning: Dr. Bowser bans cheat codes in his boss fight!'
                        : battle.kurwaUsedThisBattle
                          ? 'KURWA CHEAT ACTIVE FOR ENTIRE BATTLE! CJ is Immortal with God-Mode Moves (returns to normal moves when fight ends).'
                          : 'CJ PS2 Secret Code: Type "kurwa" (keyboard or box) for God-Mode Moves + Immortality for the ENTIRE battle!'}
                    </span>
                  </div>
                  {!battle.kurwaUsedThisBattle && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        tryTriggerKurwa(cheatInput);
                      }}
                      className="flex items-center gap-1.5 shrink-0"
                    >
                      <input
                        type="text"
                        aria-label="CJ Secret Cheat Code"
                        value={cheatInput}
                        onChange={(e) => {
                          const v = e.target.value;
                          setCheatInput(v);
                          if (v.toLowerCase().includes('kurwa')) {
                            tryTriggerKurwa(v);
                          }
                        }}
                        placeholder="Type cheat..."
                        className="w-28 px-2 py-1 bg-[#0b0e14] border border-[#34d399] text-[#f8f6f0] font-mono text-xs focus:outline-none focus:border-[#facc15]"
                      />
                    </form>
                  )}
                </div>
              )}

              {showSwitchMenu ? (
                <div className="bg-[#141720] border border-[#38bdf8] p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold uppercase text-[#38bdf8]">
                      Choose Retro Game Cartridge / PS2 Disc to Throw
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSwitchMenu(false)}
                      className="font-mono text-xs text-[#cbd5e1] hover:text-white cursor-pointer"
                    >
                      [Back]
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {battle.unlockedIds.map((charId) => {
                      const def = RETRO_CHARACTERS[charId];
                      const fighter = battle.party[charId];
                      const isCurrent = charId === battle.activeCharacterId;
                      return (
                        <button
                          key={charId}
                          type="button"
                          disabled={isCurrent || fighter.hp <= 0 || !commandsReady}
                          onClick={() => {
                            playUiTick();
                            if (charId === 'sonic_md') preloadSonicKartVoices(true);
                            else if (charId === 'cj_ps2') preloadGtaKartVoices(true);
                            setShowSwitchMenu(false);
                            setBattle((prev) => switchPokemonFighter(prev, charId));
                          }}
                          className="p-2.5 bg-[#0e1016] hover:bg-[#1e293b] disabled:opacity-45 border border-[#475569] text-left cursor-pointer disabled:cursor-not-allowed"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-display text-base font-bold text-[#f8f6f0]">
                              {def.name}
                            </span>
                            <span className="font-mono text-[10px] text-[#facc15]">
                              {fighter.hp}/{fighter.maxHp}
                            </span>
                          </div>
                          <p className="font-mono text-[10px] text-[#94a3b8]">
                            {def.gameTitle} ({getShortConsoleLabel(charId)})
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* 4 Moves */}
                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {battle.activeMoves.map((move, idx) => (
                      <button
                        key={move.id}
                        type="button"
                        disabled={!commandsReady}
                        onClick={() => handleMoveClick(idx)}
                        className={`p-2.5 text-left border transition-colors cursor-pointer disabled:opacity-50 ${
                          battle.playerImmortalThisRound
                            ? 'bg-[#2e1e08] hover:bg-[#422006] border-[#facc15]'
                            : 'bg-[#141720] hover:bg-[#1e2433] border-[#334155]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-display text-base font-bold text-[#f8f6f0]">
                            [{idx + 1}] {move.name}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border ${
                              MOVE_TYPE_STYLES[move.type]
                            }`}
                          >
                            {move.type}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-[#cbd5e1] leading-snug">
                          {move.description}
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Tactical Right Column: Switch Fighter & Escape */}
                  <div className="flex flex-col justify-between gap-2">
                    <button
                      type="button"
                      disabled={!commandsReady}
                      onClick={() => {
                        playUiTick();
                        setShowSwitchMenu(true);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-50 border border-[#93c5fd] text-[#f8fafc] font-display text-lg font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <Repeat className="w-4 h-4" />
                      <span>Switch Disc / Cart ({battle.unlockedIds.length})</span>
                    </button>

                    {onEscape && battle.enemyId !== 'dr_bowser' && (
                      <button
                        type="button"
                        disabled={!commandsReady}
                        onClick={() => {
                          playUiTick();
                          onEscape();
                        }}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] disabled:opacity-50 border border-[#475569] text-[#cbd5e1] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-[#f59e0b]" />
                        <span>Smoke Escape (Back to Stealth)</span>
                      </button>
                    )}

                    <div className="px-2.5 py-1.5 bg-[#141720] border border-[#334155] font-mono text-[10px] text-[#94a3b8] flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 text-[#e11d48] shrink-0" />
                      <span>Keys 1–4 attack · Unlock more cartridges in the Annex!</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
