import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Flame, Heart, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import {
  playAllOutAttack,
  playCorpseCollect,
  playEnemyHit,
  playHeal,
  playLevelUp,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';
import {
  advanceAfterMicrogameResult,
  calculateMedleySummary,
  createWarioMedleyState,
  MicrogameId,
  resolveMicrogameOutcome,
  startMedleyRound,
  WarioMedleyState,
  WarioMedleySummary,
} from '../game/wariowareEngine';

interface WarioWareMedleyProps {
  isBlocked?: boolean;
  isArcadeReplay?: boolean;
  onComplete: (summary: WarioMedleySummary) => void;
}

export function WarioWareMedley({
  isBlocked = false,
  isArcadeReplay = false,
  onComplete,
}: WarioWareMedleyProps) {
  const [medley, setMedley] = useState<WarioMedleyState>(() =>
    createWarioMedleyState()
  );
  const [timeLeft, setTimeLeft] = useState(4.5);

  // Per-microgame transient state
  const [playerLane, setPlayerLane] = useState<0 | 1 | 2>(1);
  const [hazardLanes, setHazardLanes] = useState<number[]>([]);
  const [hazardWarning, setHazardWarning] = useState(true);

  const [petCount, setPetCount] = useState(0);
  const [stampCursor, setStampCursor] = useState(20);
  const stampDirRef = useRef<1 | -1>(1);
  const stampCursorRef = useRef(20);

  const [caughtBalls, setCaughtBalls] = useState<number[]>([]);
  const [poseSeq] = useState<Array<'left' | 'up' | 'right'>>(['left', 'up', 'right']);
  const [poseStep, setPoseStep] = useState(0);
  const [candleBlows, setCandleBlows] = useState(0);

  const currentSpec = medley.queue[medley.currentIndex] ?? null;

  const resetMicrogameBoard = useCallback((id: MicrogameId, durationSec: number) => {
    setTimeLeft(durationSec);
    setPlayerLane(1);
    setHazardWarning(true);
    setHazardLanes(id === 'dodge_needle' ? [0, 2] : []);
    setPetCount(0);
    setStampCursor(20);
    stampCursorRef.current = 20;
    stampDirRef.current = 1;
    setCaughtBalls([]);
    setPoseStep(0);
    setCandleBlows(0);
  }, []);

  const finishRound = useCallback((won: boolean, comment?: string) => {
    if (won) {
      playLevelUp();
    } else {
      playEnemyHit();
    }
    setMedley((prev) => resolveMicrogameOutcome(prev, won, comment));
  }, []);

  // Banner beat -> playing
  useEffect(() => {
    if (isBlocked || medley.phase !== 'banner' || !currentSpec) return;
    const t = window.setTimeout(() => {
      resetMicrogameBoard(
        currentSpec.id,
        Number((currentSpec.durationSec / medley.speedMultiplier).toFixed(2))
      );
      setMedley((prev) => ({ ...prev, phase: 'playing' }));
    }, 1050);
    return () => window.clearTimeout(t);
  }, [
    isBlocked,
    medley.phase,
    medley.speedMultiplier,
    currentSpec,
    resetMicrogameBoard,
  ]);

  // Round result beat -> next banner or summary
  useEffect(() => {
    if (isBlocked || medley.phase !== 'round_result') return;
    const t = window.setTimeout(() => {
      setMedley((prev) => advanceAfterMicrogameResult(prev));
    }, 950);
    return () => window.clearTimeout(t);
  }, [isBlocked, medley.phase]);

  // Fuse timer & microgame tick loop
  useEffect(() => {
    if (isBlocked || medley.phase !== 'playing' || !currentSpec) return;

    let rafId = 0;
    let last = performance.now();
    let dodgeElapsed = 0;
    let struckWave1 = false;
    let struckWave2 = false;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      dodgeElapsed += dt;

      if (currentSpec.id === 'sign_discharge') {
        let next = stampCursorRef.current + stampDirRef.current * 108 * medley.speedMultiplier * dt;
        if (next >= 94) {
          next = 94;
          stampDirRef.current = -1;
        } else if (next <= 6) {
          next = 6;
          stampDirRef.current = 1;
        }
        stampCursorRef.current = next;
        setStampCursor(next);
      }

      if (currentSpec.id === 'dodge_needle') {
        if (dodgeElapsed > 1.25 && !struckWave1) {
          struckWave1 = true;
          setHazardWarning(false);
        }
        if (dodgeElapsed > 2.1 && !struckWave2) {
          struckWave2 = true;
          setHazardWarning(true);
          setHazardLanes([1, 2]);
        }
        if (dodgeElapsed > 3.25) {
          setHazardWarning(false);
        }
      }

      setTimeLeft((prev) => {
        const next = Math.max(0, prev - dt);
        if (next <= 0) {
          if (currentSpec.winCondition === 'survive') {
            finishRound(true, 'Dodged every needle! Reflexes on max!');
          } else {
            finishRound(false, 'Fuse ran out! Too slow for Wario-House!');
          }
          return 0;
        }
        return next;
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isBlocked, medley.phase, medley.speedMultiplier, currentSpec, finishRound]);

  // Dodge needle active collision check
  useEffect(() => {
    if (
      medley.phase !== 'playing' ||
      currentSpec?.id !== 'dodge_needle' ||
      hazardWarning
    ) {
      return;
    }
    if (hazardLanes.includes(playerLane)) {
      finishRound(false, 'Foreman’s lumbar needle got you!');
    }
  }, [medley.phase, currentSpec?.id, hazardWarning, hazardLanes, playerLane, finishRound]);

  const handlePetAction = useCallback(() => {
    playCorpseCollect();
    setPetCount((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        finishRound(true, 'Kweh!! Chocobo is purring happily!');
      }
      return next;
    });
  }, [finishRound]);

  const handleStampAction = useCallback(() => {
    const pos = stampCursorRef.current;
    if (pos >= 38 && pos <= 66) {
      finishRound(true, 'DISCHARGE APPROVED! Smooth legal forgery!');
    } else {
      finishRound(false, 'Stamped outside the box—Cuddy saw you!');
    }
  }, [finishRound]);

  const handleCatchBall = useCallback(
    (ballId: number) => {
      playWeaknessHit();
      setCaughtBalls((prev) => {
        if (prev.includes(ballId)) return prev;
        const next = [...prev, ballId];
        if (next.length >= 3) {
          finishRound(true, 'Lesson 2! Snagged all 3 spinning Steel Balls!');
        }
        return next;
      });
    },
    [finishRound]
  );

  const handlePoseInput = useCallback(
    (dir: 'left' | 'up' | 'right') => {
      const expected = poseSeq[poseStep];
      if (dir === expected) {
        playHeal();
        const nextStep = poseStep + 1;
        setPoseStep(nextStep);
        if (nextStep >= poseSeq.length) {
          finishRound(true, 'MENACING ゴゴゴ! Flawless JoJo pose!');
        }
      } else {
        finishRound(false, 'Wrong pose! House pulled a hamstring watching.');
      }
    },
    [poseSeq, poseStep, finishRound]
  );

  const handleBlowAction = useCallback(() => {
    playUiTick();
    setCandleBlows((prev) => {
      const next = prev + 1;
      if (next >= 8) {
        playAllOutAttack();
        finishRound(true, 'All 20 candles blown out in one breath!');
      }
      return next;
    });
  }, [finishRound]);

  // Unified Keyboard Handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) return;
      const lower = e.key.toLowerCase();

      if (medley.phase === 'intro' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playUiTick();
        setMedley((prev) => startMedleyRound(prev));
        return;
      }

      if (medley.phase === 'summary' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playUiTick();
        onComplete(calculateMedleySummary(medley));
        return;
      }

      if (medley.phase !== 'playing' || !currentSpec) return;

      if (currentSpec.id === 'dodge_needle') {
        if (lower === 'a' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setPlayerLane((p) => (p === 0 ? 0 : ((p - 1) as 0 | 1 | 2)));
        } else if (lower === 'd' || e.key === 'ArrowRight') {
          e.preventDefault();
          setPlayerLane((p) => (p === 2 ? 2 : ((p + 1) as 0 | 1 | 2)));
        }
      } else if (currentSpec.id === 'pet_chocobo' && e.key === ' ') {
        e.preventDefault();
        handlePetAction();
      } else if (currentSpec.id === 'sign_discharge' && e.key === ' ') {
        e.preventDefault();
        handleStampAction();
      } else if (currentSpec.id === 'catch_steel_ball' && e.key === ' ') {
        e.preventDefault();
        const nextBall = [0, 1, 2].find((b) => !caughtBalls.includes(b));
        if (nextBall !== undefined) handleCatchBall(nextBall);
      } else if (currentSpec.id === 'pose_jojo') {
        if (lower === 'a' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePoseInput('left');
        } else if (lower === 'w' || e.key === 'ArrowUp') {
          e.preventDefault();
          handlePoseInput('up');
        } else if (lower === 'd' || e.key === 'ArrowRight') {
          e.preventDefault();
          handlePoseInput('right');
        }
      } else if (currentSpec.id === 'blow_candles' && e.key === ' ') {
        e.preventDefault();
        handleBlowAction();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isBlocked,
    medley,
    currentSpec,
    caughtBalls,
    handlePetAction,
    handleStampAction,
    handleCatchBall,
    handlePoseInput,
    handleBlowAction,
    onComplete,
  ]);

  const summary = medley.phase === 'summary' ? calculateMedleySummary(medley) : null;
  const fusePct = currentSpec
    ? Math.max(0, Math.min(100, (timeLeft / (currentSpec.durationSec / medley.speedMultiplier)) * 100))
    : 100;

  return (
    <main
      data-testid="warioware-medley-arena"
      className="min-h-screen w-full bg-[#0e1016] text-[#f8f6f0] pt-16 pb-8 px-4 flex flex-col items-center justify-center"
    >
      <div className="w-full max-w-4xl bg-[#151823] border-2 border-[#f8f6f0] shadow-[10px_10px_0px_#f59e0b] overflow-hidden">
        {/* Top Arcade Status Bar */}
        <div className="px-5 py-3 bg-[#1e1b2e] border-b-2 border-[#334155] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Zap className="w-5 h-5 text-[#fde047]" />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
              Wario-House Chaos Medley!
            </h1>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="flex items-center gap-1 text-[#fb7185] font-bold">
              {Array.from({ length: medley.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < medley.lives
                      ? 'fill-[#e11d48] text-[#e11d48]'
                      : 'text-[#334155]'
                  }`}
                />
              ))}
            </span>
            <span className="text-[#4ade80] font-bold">
              CLEAR: {medley.wins} / {medley.queue.length}
            </span>
            <span className="text-[#fde047] font-bold">
              {medley.speedMultiplier.toFixed(2)}x SPD
            </span>
          </div>
        </div>

        {/* Intro Screen */}
        {medley.phase === 'intro' && (
          <div className="p-7 sm:p-10 text-center space-y-6">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#fde047]">
              6 Rapid-Fire 5-Second Microgames
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-[#f8f6f0]">
              Survive Doctor’s Chaotic Rounds!
            </h2>
            <p className="text-sm sm:text-base text-[#cbd5e1] max-w-xl mx-auto leading-relaxed">
              Every round speeds up and gives you 5 seconds to obey the giant
              command word: dodge Foreman’s needle, pet Chocobos, stamp Cuddy’s
              clipboard, catch Steel Balls, strike JoJo poses, and blow out 20
              candles!
            </p>
            <button
              type="button"
              data-testid="warioware-start-btn"
              onClick={() => {
                playUiTick();
                setMedley((prev) => startMedleyRound(prev));
              }}
              className="inline-flex items-center gap-2 px-8 py-4 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[5px_5px_0px_#fde047] cursor-pointer"
            >
              <Zap className="w-6 h-6" />
              <span>Start 5-Second Chaos!</span>
            </button>
          </div>
        )}

        {/* Between-Round Command Splash */}
        {medley.phase === 'banner' && currentSpec && (
          <div className="p-10 sm:p-14 text-center space-y-3 bg-[#10131d]">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">
              Microgame {medley.currentIndex + 1} of {medley.queue.length} · Speed{' '}
              {medley.speedMultiplier.toFixed(2)}x
            </p>
            <p
              className="font-display text-5xl sm:text-7xl font-black uppercase italic tracking-wider"
              style={{ color: currentSpec.accentColor }}
            >
              {currentSpec.command}
            </p>
            <p className="text-sm text-[#e2e8f0]">{currentSpec.subtitle}</p>
          </div>
        )}

        {/* Active 5-Second Microgame Stage */}
        {medley.phase === 'playing' && currentSpec && (
          <div className="p-5 sm:p-7 space-y-5">
            {/* Command Banner + Fuse Timer */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span
                  className="font-display text-3xl sm:text-4xl font-black uppercase italic tracking-wide"
                  style={{ color: currentSpec.accentColor }}
                >
                  {currentSpec.command}
                </span>
                <p className="text-xs font-mono text-[#cbd5e1]">
                  {currentSpec.subtitle}
                </p>
              </div>
              <span className="font-mono text-2xl font-extrabold text-[#fde047] tabular-nums">
                {timeLeft.toFixed(1)}s
              </span>
            </div>

            {/* Bomb Fuse Progress Bar */}
            <div className="h-3.5 bg-[#090b10] border border-[#475569] overflow-hidden">
              <div
                className="h-full transition-none"
                style={{
                  width: `${fusePct}%`,
                  backgroundColor: fusePct < 30 ? '#e11d48' : '#fde047',
                }}
              />
            </div>

            {/* Individual Microgame Interactive Playfields */}
            {currentSpec.id === 'dodge_needle' && (
              <div className="grid grid-cols-3 gap-3 pt-2">
                {([0, 1, 2] as const).map((lane) => {
                  const hasHazard = hazardLanes.includes(lane);
                  const isHere = playerLane === lane;
                  return (
                    <button
                      key={lane}
                      type="button"
                      onClick={() => setPlayerLane(lane)}
                      className={`h-40 border-2 p-3 flex flex-col items-center justify-between cursor-pointer transition-colors ${
                        !hazardWarning && hasHazard
                          ? 'bg-[#7f1d1d] border-[#ef4444]'
                          : hazardWarning && hasHazard
                          ? 'bg-[#422006] border-[#f59e0b]'
                          : 'bg-[#0e1016] border-[#334155] hover:border-[#f8f6f0]'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold uppercase text-[#fca5a5]">
                        {hasHazard
                          ? hazardWarning
                            ? '⚠ NEEDLE AIMING!'
                            : '💉 STAB!!'
                          : 'SAFE LANE'}
                      </span>
                      <span className="font-display text-2xl font-extrabold uppercase text-[#f8f6f0]">
                        {isHere ? 'JULIA' : `Lane ${lane + 1}`}
                      </span>
                      <span className="font-mono text-[11px] text-[#94a3b8]">
                        {isHere ? 'YOU ARE HERE' : 'Click / Move Here'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentSpec.id === 'pet_chocobo' && (
              <div className="p-6 bg-[#0e1016] border border-[#334155] text-center space-y-4">
                <p className="font-mono text-lg font-bold text-[#fde047] tabular-nums">
                  PETS GIVEN: {petCount} / 5
                </p>
                <button
                  type="button"
                  data-testid="pet-chocobo-btn"
                  onClick={handlePetAction}
                  className="mx-auto px-8 py-6 bg-[#f59e0b] hover:bg-[#fbbf24] active:scale-95 text-[#0e1016] font-display text-3xl font-black uppercase border-2 border-[#f8f6f0] shadow-[5px_5px_0px_#e11d48] cursor-pointer transition-transform"
                >
                  KWEH! PET ME! [Click / Space]
                </button>
              </div>
            )}

            {currentSpec.id === 'sign_discharge' && (
              <div className="p-6 bg-[#0e1016] border border-[#334155] space-y-4">
                <div className="relative h-12 bg-[#141720] border-2 border-[#475569]">
                  <div
                    className="absolute inset-y-0 bg-[#22c55e]/35 border-x-2 border-[#4ade80]"
                    style={{ left: '38%', width: '28%' }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-3 bg-[#f8f6f0]"
                    style={{ left: `calc(${stampCursor}% - 6px)` }}
                  />
                </div>
                <button
                  type="button"
                  data-testid="stamp-discharge-btn"
                  onClick={handleStampAction}
                  className="w-full py-4 bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] font-display text-3xl font-extrabold uppercase border-2 border-[#f8f6f0] cursor-pointer"
                >
                  STAMP DISCHARGE! [Space]
                </button>
              </div>
            )}

            {currentSpec.id === 'catch_steel_ball' && (
              <div className="grid grid-cols-3 gap-4 p-4 bg-[#0e1016] border border-[#334155]">
                {[0, 1, 2].map((ballId) => {
                  const caught = caughtBalls.includes(ballId);
                  return (
                    <button
                      key={ballId}
                      type="button"
                      disabled={caught}
                      data-testid={`catch-ball-${ballId}`}
                      onClick={() => handleCatchBall(ballId)}
                      className={`h-32 border-2 flex flex-col items-center justify-center gap-2 font-display text-xl font-bold uppercase cursor-pointer transition-all ${
                        caught
                          ? 'bg-[#14532d]/60 border-[#22c55e] text-[#bbf7d0] cursor-default'
                          : 'bg-[#083344] hover:bg-[#0e7490] border-[#22d3ee] text-[#cffafe] animate-persona-float'
                      }`}
                    >
                      <span className="w-10 h-10 rounded-full bg-[#22c55e] border-2 border-[#fde047] flex items-center justify-center text-[#052e16] font-mono text-sm">
                        {caught ? '✓' : '★'}
                      </span>
                      <span>{caught ? 'CAUGHT!' : `Catch Ball #${ballId + 1}`}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentSpec.id === 'pose_jojo' && (
              <div className="p-5 bg-[#0e1016] border border-[#334155] space-y-4 text-center">
                <div className="flex items-center justify-center gap-3">
                  {poseSeq.map((dir, i) => {
                    const done = i < poseStep;
                    const current = i === poseStep;
                    const arrow = dir === 'left' ? '← A' : dir === 'up' ? '↑ W' : '→ D';
                    return (
                      <div
                        key={dir}
                        className={`px-4 py-2 border-2 font-mono text-sm font-bold ${
                          done
                            ? 'bg-[#14532d] border-[#22c55e] text-[#bbf7d0]'
                            : current
                            ? 'bg-[#581c87] border-[#fde047] text-[#fde047]'
                            : 'bg-[#1e293b] border-[#475569] text-[#94a3b8]'
                        }`}
                      >
                        {arrow}
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                  {(['left', 'up', 'right'] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => handlePoseInput(dir)}
                      className="py-3 bg-[#7e22ce] hover:bg-[#9333ea] text-[#f8f6f0] font-display text-xl font-bold uppercase border-2 border-[#f8f6f0] cursor-pointer"
                    >
                      {dir === 'left' ? '← WRYYY' : dir === 'up' ? '↑ ゴゴゴ' : '→ POSE!'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentSpec.id === 'blow_candles' && (
              <div className="p-6 bg-[#0e1016] border border-[#334155] text-center space-y-4">
                <div className="flex items-center justify-center gap-3">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Flame
                      key={i}
                      className={`w-7 h-7 transition-opacity ${
                        i < candleBlows
                          ? 'text-[#334155] opacity-25'
                          : 'text-[#fde047] fill-[#f59e0b]'
                      }`}
                    />
                  ))}
                </div>
                <p className="font-mono text-sm text-[#fde047] tabular-nums">
                  BREATHS: {candleBlows} / 8
                </p>
                <button
                  type="button"
                  data-testid="blow-candles-btn"
                  onClick={handleBlowAction}
                  className="px-8 py-4 bg-[#e11d48] hover:bg-[#be123c] active:scale-95 text-[#f8f6f0] font-display text-3xl font-black uppercase border-2 border-[#f8f6f0] cursor-pointer"
                >
                  BLOW OUT! [Space]
                </button>
              </div>
            )}
          </div>
        )}

        {/* Between-Round Outcome Flash */}
        {medley.phase === 'round_result' && (
          <div
            className={`p-10 sm:p-14 text-center space-y-3 ${
              medley.lastOutcome === 'won' ? 'bg-[#052e16]' : 'bg-[#450a0a]'
            }`}
          >
            <p className="font-display text-5xl sm:text-6xl font-black uppercase tracking-wider text-[#f8f6f0]">
              {medley.lastOutcome === 'won' ? 'MICROGAME CLEAR!' : 'OUCH! -1 LIFE'}
            </p>
            <p className="font-mono text-sm text-[#e2e8f0]">
              {medley.lastComment}
            </p>
          </div>
        )}

        {/* Final Summary Screen */}
        {medley.phase === 'summary' && summary && (
          <div className="p-7 sm:p-10 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1 border border-[#f59e0b] text-[#fde047] font-mono text-xs font-bold uppercase">
              {summary.wins >= 4 ? (
                <Award className="w-4 h-4" />
              ) : (
                <ShieldAlert className="w-4 h-4" />
              )}
              <span>Rank {summary.rank} · Chaos Medley Finished</span>
            </div>

            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-[#f8f6f0]">
              {summary.wins} / {summary.totalRounds} Microgames Cleared!
            </h2>
            <p className="text-sm sm:text-base text-[#cbd5e1] max-w-lg mx-auto">
              {summary.verdict}
            </p>

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto font-mono tabular-nums">
              <div className="p-3 bg-[#0e1016] border border-[#334155]">
                <div className="text-xs text-[#94a3b8]">Best Streak</div>
                <div className="text-xl font-bold text-[#fde047]">
                  {summary.bestStreak}
                </div>
              </div>
              <div className="p-3 bg-[#0e1016] border border-[#334155]">
                <div className="text-xs text-[#94a3b8]">Lives Left</div>
                <div className="text-xl font-bold text-[#fb7185]">
                  {medley.lives}
                </div>
              </div>
              <div className="p-3 bg-[#0e1016] border border-[#334155]">
                <div className="text-xs text-[#94a3b8]">Stat Gains</div>
                <div className="text-sm font-bold text-[#4ade80]">
                  +{summary.gutsBonus}G +{summary.charmBonus}C
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="warioware-finish-btn"
              onClick={() => {
                playUiTick();
                onComplete(summary);
              }}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#0e1016] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>
                {isArcadeReplay
                  ? 'Return to Title Screen'
                  : 'Continue Up Mt. Differential'}
              </span>
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
