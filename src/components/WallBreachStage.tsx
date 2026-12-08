import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Crosshair,
  Flame,
  Flag,
  Hammer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  finishStandCry,
  playAllOutAttack,
  playEnemyHit,
  playHeal,
  playLevelUp,
  playSlash,
  playStandNameCry,
  playUiTick,
  playWeaknessHit,
  preloadStandCries,
  startStandCryRush,
  stopStandCry,
  triggerStandCryHit,
} from '../game/audio';
import { StandId } from '../game/types';
import {
  advanceTrexMutation,
  applyClickRushHit,
  createWallBreachState,
  extendChariotStroke,
  finishChariotStroke,
  fireTuskNail,
  getWallMechanicMeta,
  placeStickyZipper,
  regrowTuskNails,
  startChariotStroke,
  stepD4cMovement,
  stepMagicianHeatTick,
  stompWallAsTrex,
  throwSteelBallAtWall,
  toggleD4cUniverse,
  triggerMagicianPulse,
  updateZipperDrag,
  WallBreachState,
  WallMaterial,
} from '../game/wallBreachEngine';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';

interface WallBreachStageProps {
  material: WallMaterial;
  standId: StandId;
  hasSteelBall: boolean;
  isBlocked: boolean;
  onComplete: () => void;
}

interface ProjectileFlash {
  id: number;
  toX: number;
  toY: number;
  kind: 'steel_ball' | 'nail';
}

export function WallBreachStage({
  material,
  standId,
  hasSteelBall,
  isBlocked,
  onComplete,
}: WallBreachStageProps) {
  const [state, setState] = useState<WallBreachState>(() =>
    createWallBreachState(material, standId)
  );
  const [shakeTick, setShakeTick] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDraggingZipper, setIsDraggingZipper] = useState(false);
  const [d4cMoveDir, setD4cMoveDir] = useState<-1 | 0 | 1>(0);
  const [projectileFlash, setProjectileFlash] = useState<ProjectileFlash | null>(null);

  const wallRef = useRef<HTMLDivElement | null>(null);
  const heldKeysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  // Reset if material or standId prop changes (e.g. URL param reload)
  useEffect(() => {
    setState(createWallBreachState(material, standId));
    setIsDrawing(false);
    setIsDraggingZipper(false);
    setD4cMoveDir(0);
    setProjectileFlash(null);
    preloadStandCries(standId);
    return () => {
      stopStandCry();
    };
  }, [material, standId]);

  useEffect(() => {
    if (isBlocked) {
      stopStandCry();
    }
  }, [isBlocked]);

  const meta = useMemo(
    () => getWallMechanicMeta(state.mechanic, state.material, state.standId),
    [state.mechanic, state.material, state.standId]
  );

  const triggerShake = useCallback(() => {
    setShakeTick((prev) => prev + 1);
  }, []);

  // Continuous animation loop for Magician's Red timing needle & D4C movement/timer
  useEffect(() => {
    if (isBlocked || state.completed) return;
    if (
      state.mechanic !== 'magician_heat' &&
      state.mechanic !== 'd4c_dimension'
    ) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      setState((prev) => {
        if (prev.completed) return prev;
        if (prev.mechanic === 'magician_heat') {
          return stepMagicianHeatTick(prev, dt);
        }
        if (prev.mechanic === 'd4c_dimension') {
          const keyDir: -1 | 0 | 1 =
            heldKeysRef.current.right && !heldKeysRef.current.left
              ? 1
              : heldKeysRef.current.left && !heldKeysRef.current.right
                ? -1
                : d4cMoveDir;
          if (keyDir !== 0 || prev.d4cUniverse === 'parallel') {
            return stepD4cMovement(prev, keyDir, dt);
          }
        }
        return prev;
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isBlocked, state.completed, state.mechanic, d4cMoveDir]);

  // Clear projectile flash quickly
  useEffect(() => {
    if (!projectileFlash) return;
    const t = window.setTimeout(() => setProjectileFlash(null), 260);
    return () => window.clearTimeout(t);
  }, [projectileFlash]);

  const getRelativePct = useCallback(
    (clientX: number, clientY: number): { xPct: number; yPct: number } => {
      const rect = wallRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) {
        return { xPct: 50, yPct: 50 };
      }
      const xPct = Math.max(
        2,
        Math.min(98, ((clientX - rect.left) / rect.width) * 100)
      );
      const yPct = Math.max(
        2,
        Math.min(98, ((clientY - rect.top) / rect.height) * 100)
      );
      return { xPct, yPct };
    },
    []
  );

  // Shared action triggers
  const handleTriggerMagician = useCallback(() => {
    setState((prev) => {
      const next = triggerMagicianPulse(prev);
      if (next.completed && !prev.completed) {
        finishStandCry(prev.standId, true);
        playAllOutAttack();
        playLevelUp();
      } else if (next.heat > prev.heat) {
        triggerStandCryHit(prev.standId);
        playWeaknessHit();
        triggerShake();
      } else if (next !== prev) {
        playEnemyHit();
      }
      return next;
    });
  }, [triggerShake]);

  const handleTrexAction = useCallback(
    (xPct = 62, yPct = 48) => {
      setState((prev) => {
        if (prev.trexStage < 3) {
          const next = advanceTrexMutation(prev);
          if (next.trexStage === 3) {
            playWeaknessHit();
          } else {
            playUiTick();
          }
          triggerShake();
          return next;
        }
        const next = stompWallAsTrex(prev, xPct, yPct);
        triggerShake();
        if (next.completed && !prev.completed) {
          playAllOutAttack();
          playLevelUp();
        } else {
          playWeaknessHit();
        }
        return next;
      });
    },
    [triggerShake]
  );

  const handleRegrowNails = useCallback(() => {
    setState((prev) => {
      const next = regrowTuskNails(prev);
      if (next !== prev) {
        playHeal();
      }
      return next;
    });
  }, []);

  const handleToggleD4c = useCallback(() => {
    setState((prev) => {
      const next = toggleD4cUniverse(prev);
      if (next.completed && !prev.completed) {
        playAllOutAttack();
        playLevelUp();
      } else if (next.d4cUniverse === 'parallel') {
        playWeaknessHit();
      } else {
        playEnemyHit();
      }
      return next;
    });
  }, []);

  // Keyboard shortcuts across mechanics
  useEffect(() => {
    if (isBlocked) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (state.completed) {
        if (e.key === 'Enter') {
          e.preventDefault();
          playUiTick();
          onComplete();
        }
        return;
      }

      if (state.mechanic === 'd4c_dimension') {
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
          e.preventDefault();
          heldKeysRef.current.right = true;
        } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
          e.preventDefault();
          heldKeysRef.current.left = true;
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          handleToggleD4c();
        }
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (e.repeat && state.mechanic === 'click_rush') return;
        if (e.repeat && state.mechanic === 'zipper_drag' && !state.zipperPlaced) return;
        e.preventDefault();
        if (state.mechanic === 'click_rush') {
          setState((prev) => {
            const scatterX = 28 + ((prev.nextStampId * 29) % 44);
            const scatterY = 26 + ((prev.nextStampId * 37) % 48);
            const next = applyClickRushHit(prev, scatterX, scatterY);
            triggerShake();
            if (next.completed && !prev.completed) {
              finishStandCry(prev.standId, true);
              playAllOutAttack();
              playLevelUp();
            } else {
              const hasCry = triggerStandCryHit(prev.standId);
              if (!hasCry) {
                playSlash();
              }
            }
            return next;
          });
        } else if (state.mechanic === 'magician_heat') {
          handleTriggerMagician();
        } else if (state.mechanic === 'steel_ball') {
          setState((prev) => {
            const next = throwSteelBallAtWall(
              prev,
              prev.steelBallTarget.xPct,
              prev.steelBallTarget.yPct
            );
            setProjectileFlash({
              id: next.nextStampId,
              toX: prev.steelBallTarget.xPct,
              toY: prev.steelBallTarget.yPct,
              kind: 'steel_ball',
            });
            triggerShake();
            if (next.completed && !prev.completed) {
              playAllOutAttack();
              playLevelUp();
            } else {
              playWeaknessHit();
            }
            return next;
          });
        } else if (state.mechanic === 'trex_transform') {
          handleTrexAction(60, 48);
        } else if (state.mechanic === 'zipper_drag') {
          if (!state.zipperPlaced) {
            playStandNameCry(state.standId);
            setState((prev) =>
              prev.zipperPlaced ? prev : placeStickyZipper(prev, 50, 20)
            );
            return;
          }
          setState((prev) => {
            const next = updateZipperDrag(prev, prev.zipperProgress + 20);
            if (next.completed && !prev.completed) {
              finishStandCry(prev.standId, true);
              playAllOutAttack();
              playLevelUp();
            } else {
              triggerStandCryHit(prev.standId);
              playSlash();
            }
            return next;
          });
        } else if (state.mechanic === 'tusk_nails') {
          setState((prev) => {
            const next = fireTuskNail(
              prev,
              prev.nailTarget.xPct,
              prev.nailTarget.yPct
            );
            if (next.hitsCount > prev.hitsCount) {
              setProjectileFlash({
                id: next.nextStampId,
                toX: prev.nailTarget.xPct,
                toY: prev.nailTarget.yPct,
                kind: 'nail',
              });
              triggerShake();
              if (next.completed && !prev.completed) {
                playAllOutAttack();
                playLevelUp();
              } else {
                playWeaknessHit();
              }
            } else {
              playEnemyHit();
            }
            return next;
          });
        }
      } else if (state.mechanic === 'tusk_nails' && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleRegrowNails();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        heldKeysRef.current.right = false;
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        heldKeysRef.current.left = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    isBlocked,
    state.completed,
    state.mechanic,
    state.standId,
    state.zipperPlaced,
    onComplete,
    triggerShake,
    handleTriggerMagician,
    handleTrexAction,
    handleRegrowNails,
    handleToggleD4c,
  ]);

  // Pointer handlers on the wall surface
  const handleWallPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isBlocked || state.completed) return;
    const { xPct, yPct } = getRelativePct(e.clientX, e.clientY);

    if (state.mechanic === 'click_rush') {
      setState((prev) => {
        const next = applyClickRushHit(prev, xPct, yPct);
        triggerShake();
        if (next.completed && !prev.completed) {
          finishStandCry(prev.standId, true);
          playAllOutAttack();
          playLevelUp();
        } else {
          const hasCry = triggerStandCryHit(prev.standId);
          if (!hasCry) {
            playSlash();
          }
        }
        return next;
      });
      return;
    }

    if (state.mechanic === 'magician_heat') {
      handleTriggerMagician();
      return;
    }

    if (state.mechanic === 'chariot_draw') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDrawing(true);
      triggerStandCryHit(state.standId);
      playSlash();
      setState((prev) => startChariotStroke(prev, { xPct, yPct }));
      return;
    }

    if (state.mechanic === 'steel_ball') {
      setState((prev) => {
        const next = throwSteelBallAtWall(prev, xPct, yPct);
        setProjectileFlash({
          id: next.nextStampId,
          toX: xPct,
          toY: yPct,
          kind: 'steel_ball',
        });
        triggerShake();
        if (next.completed && !prev.completed) {
          playAllOutAttack();
          playLevelUp();
        } else if (next.steelBallSpinCharge > prev.steelBallSpinCharge + 25) {
          playWeaknessHit();
        } else {
          playSlash();
        }
        return next;
      });
      return;
    }

    if (state.mechanic === 'trex_transform') {
      handleTrexAction(xPct, yPct);
      return;
    }

    if (state.mechanic === 'zipper_drag') {
      if (!state.zipperPlaced) {
        playStandNameCry(state.standId);
        setState((prev) => placeStickyZipper(prev, 50, 22));
      } else {
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDraggingZipper(true);
        startStandCryRush(state.standId);
        // Map yPct 16..86 -> progress 0..100
        const pct = Math.max(0, Math.min(100, ((yPct - 16) / 70) * 100));
        if (pct > state.zipperProgress) {
          setState((prev) => {
            const next = updateZipperDrag(prev, pct);
            if (next.completed && !prev.completed) {
              finishStandCry(prev.standId, true);
              playAllOutAttack();
              playLevelUp();
            }
            return next;
          });
        }
      }
      return;
    }

    if (state.mechanic === 'tusk_nails') {
      setState((prev) => {
        const next = fireTuskNail(prev, xPct, yPct);
        if (next.hitsCount > prev.hitsCount) {
          setProjectileFlash({
            id: next.nextStampId,
            toX: xPct,
            toY: yPct,
            kind: 'nail',
          });
          triggerShake();
          if (next.completed && !prev.completed) {
            playAllOutAttack();
            playLevelUp();
          } else if (prev.integrity - next.integrity >= 20) {
            playWeaknessHit();
          } else {
            playSlash();
          }
        } else {
          playEnemyHit();
        }
        return next;
      });
    }
  };

  const handleWallPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isBlocked || state.completed) return;
    const { xPct, yPct } = getRelativePct(e.clientX, e.clientY);

    if (state.mechanic === 'chariot_draw' && isDrawing) {
      setState((prev) => {
        const next = extendChariotStroke(prev, { xPct, yPct });
        if (next.completed && !prev.completed) {
          finishStandCry(prev.standId, true);
          playAllOutAttack();
          playLevelUp();
        } else if (
          next.chariotVisitedSectors.length > prev.chariotVisitedSectors.length
        ) {
          startStandCryRush(prev.standId);
          playWeaknessHit();
        }
        return next;
      });
      return;
    }

    if (state.mechanic === 'zipper_drag' && isDraggingZipper && state.zipperPlaced) {
      const pct = Math.max(0, Math.min(100, ((yPct - 16) / 70) * 100));
      setState((prev) => {
        if (pct <= prev.zipperProgress) return prev;
        const next = updateZipperDrag(prev, pct);
        if (next.completed && !prev.completed) {
          finishStandCry(prev.standId, true);
          playAllOutAttack();
          playLevelUp();
        } else if (
          Math.floor(next.zipperProgress / 20) >
          Math.floor(prev.zipperProgress / 20)
        ) {
          playSlash();
        }
        return next;
      });
    }
  };

  const handleWallPointerUp = () => {
    if (isDrawing && state.mechanic === 'chariot_draw' && !state.completed) {
      finishStandCry(state.standId, false);
      setState((prev) => finishChariotStroke(prev));
    }
    if (isDraggingZipper && state.mechanic === 'zipper_drag' && !state.completed) {
      finishStandCry(state.standId, false);
    }
    setIsDrawing(false);
    setIsDraggingZipper(false);
  };

  const isGlass = state.material === 'glass';
  const isParallel =
    state.mechanic === 'd4c_dimension' && state.d4cUniverse === 'parallel';
  const hasWallHp = state.maxIntegrity > 0;
  const damageRatio = hasWallHp
    ? Math.max(0, Math.min(1, 1 - state.integrity / state.maxIntegrity))
    : 0;
  const integrityPct = hasWallHp
    ? Math.round((state.integrity / state.maxIntegrity) * 100)
    : 0;
  const chariotPct = state.completed
    ? 100
    : Math.min(
        92,
        Math.round(
          (state.chariotVisitedSectors.length /
            Math.max(1, state.chariotRequiredSectors)) *
            92
        )
      );
  const d4cPct = state.completed
    ? 100
    : Math.min(100, Math.round((state.d4cPlayerX / state.d4cGoalX) * 100));
  const progressPct =
    state.mechanic === 'magician_heat'
      ? state.heat
      : state.mechanic === 'zipper_drag'
        ? state.zipperProgress
        : state.mechanic === 'chariot_draw'
          ? chariotPct
          : state.mechanic === 'd4c_dimension'
            ? d4cPct
            : Math.round(damageRatio * 100);

  const wallPalette = isGlass
    ? {
        frameBg: 'from-[#0b1824] via-[#102536] to-[#0b1824]',
        barrierBg:
          'bg-gradient-to-br from-[#67e8f9]/35 via-[#a5f3fc]/20 to-[#0e7490]/45',
        border: 'border-[#67e8f9]',
        crackStroke: '#e0f2fe',
        label: 'TEMPERED HOSPITAL GLASS',
      }
    : {
        frameBg: 'from-[#161318] via-[#221d21] to-[#121015]',
        barrierBg:
          'bg-gradient-to-b from-[#44403c] via-[#292524] to-[#1c1917]',
        border: 'border-[#a8a29e]',
        crackStroke: '#fbbf24',
        label: 'BOWSER ANCIENT STONE WALL',
      };

  const housePortrait = getHouseAsset('house', hasSteelBall);

  return (
    <div
      data-testid="wall-breach-stage"
      data-wall-material={state.material}
      data-wall-mechanic={state.mechanic}
      className="min-h-screen pt-20 pb-8 px-3 sm:px-6 flex flex-col items-center justify-center bg-[#0b0d14]"
    >
      <div
        className={`w-full max-w-5xl border-2 transition-colors duration-300 shadow-[10px_10px_0px_#e11d48] p-4 sm:p-6 ${
          isParallel
            ? 'bg-[#081f2c] border-[#22d3ee]'
            : 'bg-[#121520] border-[#f59e0b]'
        }`}
      >
        {/* Top Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-3 mb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
              <span
                className={
                  isGlass ? 'text-[#67e8f9] font-bold' : 'text-[#fbbf24] font-bold'
                }
              >
                {wallPalette.label}
              </span>
              <span className="text-[#475569]">·</span>
              <span
                className="font-bold"
                style={{ color: state.stand.accentColor }}
              >
                {state.stand.name}
              </span>
              {state.mechanic === 'd4c_dimension' && (
                <>
                  <span className="text-[#475569]">·</span>
                  <span
                    className={
                      isParallel
                        ? 'text-[#22d3ee] font-bold'
                        : 'text-[#fda4af] font-bold'
                    }
                  >
                    {isParallel ? 'PARALLEL UNIVERSE' : 'ORIGINAL UNIVERSE'}
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
              {meta.title}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right font-mono tabular-nums">
              <div className="text-[11px] uppercase tracking-wider text-[#94a3b8]">
                {state.mechanic === 'magician_heat'
                  ? 'Thermal Melt'
                  : state.mechanic === 'zipper_drag'
                    ? 'Passage Unzipped'
                    : state.mechanic === 'chariot_draw'
                      ? 'Cut Loop'
                      : state.mechanic === 'd4c_dimension'
                        ? 'Corridor Crossing'
                        : 'Barrier Integrity'}
              </div>
              <div className="text-xl font-extrabold text-[#f8f6f0]">
                {state.mechanic === 'chariot_draw'
                  ? state.completed
                    ? 'LOOP CLOSED!'
                    : state.chariotReadyToConnect
                      ? 'TOUCH START ●'
                      : `${state.chariotVisitedSectors.length} / ${state.chariotRequiredSectors} ARCS`
                  : state.mechanic === 'magician_heat' ||
                      state.mechanic === 'zipper_drag' ||
                      state.mechanic === 'd4c_dimension'
                    ? `${progressPct}%`
                    : `${state.integrity.toLocaleString('en-US')} / ${state.maxIntegrity.toLocaleString('en-US')}`}
              </div>
            </div>
          </div>
        </div>

        {/* Instruction Strip + Progress Bar */}
        <div className="mb-4 space-y-2">
          <p className="text-sm text-[#e2e8f0] leading-snug">
            {meta.instruction}
          </p>
          <div className="h-3.5 w-full bg-[#090b10] border border-[#334155] overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${hasWallHp ? integrityPct : progressPct}%`,
                backgroundColor:
                  state.mechanic === 'magician_heat'
                    ? '#f97316'
                    : state.mechanic === 'zipper_drag'
                      ? '#38bdf8'
                      : state.mechanic === 'chariot_draw'
                        ? state.chariotReadyToConnect || state.completed
                          ? '#22c55e'
                          : '#cbd5e1'
                        : state.mechanic === 'd4c_dimension'
                          ? '#22d3ee'
                          : isGlass
                            ? '#22d3ee'
                            : '#e11d48',
              }}
            />
          </div>
        </div>

        {/* INTERACTIVE 2D WALL ARENA */}
        {state.mechanic === 'd4c_dimension' ? (
          /* ================= D4C SIDE-VIEW CORRIDOR ================= */
          <div
            data-testid="d4c-corridor"
            className={`relative h-[330px] sm:h-[380px] border-2 overflow-hidden select-none transition-colors duration-300 ${
              isParallel
                ? 'bg-gradient-to-r from-[#082f49] via-[#3b0764] to-[#082f49] border-[#22d3ee]'
                : 'bg-gradient-to-r from-[#181b28] via-[#121520] to-[#1a2232] border-[#475569]'
            }`}
          >
            {/* Dimension watermark */}
            <div className="absolute inset-x-0 top-3 px-4 flex items-center justify-between font-mono text-xs uppercase tracking-widest pointer-events-none z-10">
              <span className="text-[#94a3b8]">START CORRIDOR</span>
              <span
                className={
                  isParallel
                    ? 'text-[#22d3ee] font-bold'
                    : 'text-[#fbbf24] font-bold'
                }
              >
                {isParallel
                  ? `PARALLEL SHIFT ACTIVE · ${state.d4cDimensionTimer.toFixed(1)}s`
                  : isGlass
                    ? 'SOLID GLASS WALL'
                    : 'SOLID STONE WALL'}
              </span>
              <span className="text-[#4ade80] font-bold">EXIT GOAL →</span>
            </div>

            {/* Parallel Universe Scanline/Grid Aura */}
            {isParallel && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-30"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(34,211,238,0.22) 0px, rgba(34,211,238,0.22) 2px, transparent 2px, transparent 28px)',
                }}
              />
            )}

            {/* Exit Door Portal on Far Right */}
            <div
              className="absolute bottom-14 top-14 right-3 w-16 sm:w-20 border-2 border-dashed border-[#4ade80] bg-[#052e16]/50 flex flex-col items-center justify-center text-center p-1"
              aria-hidden="true"
            >
              <Sparkles className="w-6 h-6 text-[#4ade80] mb-1" />
              <span className="font-display text-xs uppercase tracking-wider text-[#bbf7d0] leading-tight">
                Clear Exit
              </span>
            </div>

            {/* Blocking Glass/Stone Wall in Center */}
            <div
              style={{
                left: `${state.d4cWallStartX}%`,
                width: `${state.d4cWallEndX - state.d4cWallStartX}%`,
              }}
              className={`absolute top-10 bottom-14 border-2 transition-all duration-300 flex items-center justify-center ${
                isParallel
                  ? 'opacity-30 border-dashed border-[#22d3ee] bg-[#22d3ee]/15'
                  : isGlass
                    ? 'opacity-95 border-[#67e8f9] bg-gradient-to-b from-[#67e8f9]/45 to-[#0891b2]/55'
                    : 'opacity-100 border-[#a8a29e] bg-gradient-to-b from-[#57534e] via-[#292524] to-[#1c1917]'
              }`}
            >
              <span className="font-display text-sm sm:text-base font-bold uppercase tracking-widest -rotate-90 text-[#f8f6f0] whitespace-nowrap">
                {isParallel
                  ? 'GHOSTED'
                  : isGlass
                    ? 'NO EXIT GLASS'
                    : 'SOLID STONE'}
              </span>
            </div>

            {/* Floor Track */}
            <div className="absolute inset-x-0 bottom-0 h-14 bg-[#090b10] border-t-2 border-[#334155] flex items-center justify-between px-4 text-[11px] font-mono text-[#64748b]">
              <span>[A / ←] Left</span>
              <span>[SPACE] Drop Flag / Return Universe</span>
              <span>[D / →] Right</span>
            </div>

            {/* Julia + U.S. Flag Player Token */}
            <div
              style={{
                left: `${state.d4cPlayerX}%`,
                transform: 'translateX(-50%)',
              }}
              className="absolute bottom-14 z-20 flex flex-col items-center transition-[left] duration-75"
            >
              <div
                className={`mb-1 px-2 py-0.5 border text-[10px] font-mono font-bold uppercase flex items-center gap-1 ${
                  isParallel
                    ? 'bg-[#083344] border-[#22d3ee] text-[#67e8f9]'
                    : 'bg-[#1e1b4b] border-[#f43f5e] text-[#fda4af]'
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>{isParallel ? 'PHASED' : 'JULIA'}</span>
              </div>
              <div
                className={`w-14 h-16 sm:w-16 sm:h-20 border-2 overflow-hidden shadow-lg ${
                  isParallel
                    ? 'border-[#22d3ee] opacity-80 ring-2 ring-[#ec4899]'
                    : 'border-[#f8f6f0]'
                }`}
              >
                <AssetImage
                  src={GAME_ASSETS.julia}
                  alt="Julia with D4C"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Completed Banner Overlay */}
            {state.completed && (
              <div className="absolute inset-0 z-30 bg-[#07090f]/80 flex flex-col items-center justify-center p-4 text-center">
                <p className="font-mono text-xs uppercase tracking-widest text-[#22d3ee] mb-1">
                  DOJYAAN~!!
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#f8f6f0] mb-4">
                  Barrier Traversed Safely!
                </h3>
                <button
                  type="button"
                  data-testid="wall-breach-continue"
                  onClick={() => {
                    playUiTick();
                    onComplete();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Continue Adventure</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* ================= DIRECT INTERACTIVE WALL CANVAS ================= */
          <div
            ref={wallRef}
            data-testid="wall-interactive-surface"
            onPointerDown={handleWallPointerDown}
            onPointerMove={handleWallPointerMove}
            onPointerUp={handleWallPointerUp}
            onPointerCancel={handleWallPointerUp}
            key={`wall-frame-${Math.floor(shakeTick / 9999)}`}
            className={`relative h-[340px] sm:h-[400px] border-2 overflow-hidden select-none touch-none bg-gradient-to-br ${
              wallPalette.frameBg
            } ${wallPalette.border} ${
              state.mechanic === 'chariot_draw'
                ? 'cursor-crosshair'
                : state.mechanic === 'zipper_drag' && state.zipperPlaced
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-pointer'
            }`}
            style={{
              transform:
                shakeTick > 0
                  ? `translate(${((shakeTick % 3) - 1) * 3}px, ${((shakeTick % 2) * 2 - 1) * 2}px)`
                  : undefined,
            }}
          >
            {/* Background exit corridor revealed behind cracks or unzipped center */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#fef3c7]/15 via-[#f59e0b]/10 to-[#0f172a]"
            />

            {/* Main Barrier Surface */}
            {!state.completed && (
              <div
                className={`absolute inset-3 sm:inset-5 border-2 ${wallPalette.border} ${wallPalette.barrierBg} overflow-hidden`}
                style={
                  state.mechanic === 'magician_heat'
                    ? {
                        boxShadow: `inset 0 0 ${Math.round(state.heat * 0.9)}px rgba(249, 115, 22, ${0.2 + state.heat / 130})`,
                      }
                    : undefined
                }
              >
                {/* Glass glare or Stone brick pattern */}
                {isGlass ? (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none opacity-45"
                    style={{
                      backgroundImage:
                        'linear-gradient(125deg, transparent 22%, rgba(255,255,255,0.28) 28%, transparent 34%, transparent 62%, rgba(255,255,255,0.2) 66%, transparent 72%)',
                    }}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none opacity-35"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(0deg, transparent 0px, transparent 46px, #0c0a09 46px, #0c0a09 49px), repeating-linear-gradient(90deg, transparent 0px, transparent 84px, #0c0a09 84px, #0c0a09 87px)',
                    }}
                  />
                )}

                {/* Magician's Red Molten Heat Overlay */}
                {state.mechanic === 'magician_heat' && state.heat > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none transition-opacity duration-200"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(251,146,60,0.85), rgba(220,38,38,0.65) 55%, transparent 88%)',
                      opacity: Math.min(0.95, state.heat / 105),
                    }}
                  />
                )}

                {/* Progressive Crack Overlay SVG */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {damageRatio > 0.1 && (
                    <path
                      d="M50 48 L36 32 L26 24 M50 48 L66 36 L78 28 M50 48 L44 68 L35 84"
                      stroke={wallPalette.crackStroke}
                      strokeWidth="0.9"
                      fill="none"
                      strokeLinecap="round"
                    />
                  )}
                  {damageRatio > 0.38 && (
                    <path
                      d="M50 48 L64 64 L74 82 M36 32 L18 44 M66 36 L86 48 M44 68 L20 66"
                      stroke={wallPalette.crackStroke}
                      strokeWidth="1.2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  )}
                  {damageRatio > 0.68 && (
                    <path
                      d="M50 12 L50 48 L52 90 M14 52 L50 48 L88 54"
                      stroke={
                        isGlass ? '#ffffff' : '#f97316'
                      }
                      strokeWidth="1.5"
                      fill="none"
                      strokeLinecap="round"
                    />
                  )}
                </svg>

                {/* Mechanic-Specific Visual Layers Inside Wall */}
                {/* A) Silver Chariot Drawing Ring + Player Sword Slashes */}
                {state.mechanic === 'chariot_draw' && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    {/* Target Carving Ring */}
                    <circle
                      cx="50"
                      cy="50"
                      r="28"
                      fill="none"
                      stroke="rgba(226, 232, 240, 0.35)"
                      strokeWidth="1.4"
                      strokeDasharray="3 2"
                    />
                    {/* Sector Checkpoints around ring */}
                    {Array.from({ length: state.chariotTotalSectors }).map(
                      (_, idx) => {
                        const angle =
                          ((idx + 0.5) / state.chariotTotalSectors) *
                          Math.PI *
                          2;
                        const cx = 50 + Math.cos(angle) * 28;
                        const cy = 50 + Math.sin(angle) * 28;
                        const hit = state.chariotVisitedSectors.includes(idx);
                        return (
                          <circle
                            key={idx}
                            cx={cx}
                            cy={cy}
                            r={hit ? 2.4 : 2.1}
                            fill={hit ? '#38bdf8' : 'rgba(248, 250, 252, 0.25)'}
                            stroke={hit ? '#f8fafc' : '#94a3b8'}
                            strokeWidth="0.6"
                          />
                        );
                      }
                    )}

                    {/* Freehand Rapier Slash Arcs Drawn by Player */}
                    {state.chariotStrokes.map((stroke) => {
                      const d = stroke.points
                        .map(
                          (pt, i) =>
                            `${i === 0 ? 'M' : 'L'} ${pt.xPct.toFixed(1)} ${pt.yPct.toFixed(1)}`
                        )
                        .join(' ');
                      return (
                        <g key={stroke.id}>
                          <path
                            d={d}
                            fill="none"
                            stroke="#818cf8"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.55"
                          />
                          <path
                            d={d}
                            fill="none"
                            stroke="#f8fafc"
                            strokeWidth="1.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </g>
                      );
                    })}

                    {/* Start Anchor Point: Draw a full loop and connect back here! */}
                    {state.chariotOrigin && (
                      <g>
                        <circle
                          cx={state.chariotOrigin.xPct}
                          cy={state.chariotOrigin.yPct}
                          r={state.chariotReadyToConnect ? 6.2 : 4.2}
                          fill={
                            state.chariotReadyToConnect
                              ? 'rgba(34, 197, 94, 0.32)'
                              : 'rgba(250, 204, 21, 0.25)'
                          }
                          stroke={
                            state.chariotReadyToConnect ? '#4ade80' : '#fde047'
                          }
                          strokeWidth="1.1"
                        />
                        <circle
                          cx={state.chariotOrigin.xPct}
                          cy={state.chariotOrigin.yPct}
                          r="2.1"
                          fill={
                            state.chariotReadyToConnect ? '#22c55e' : '#fde047'
                          }
                        />
                        <text
                          x={state.chariotOrigin.xPct}
                          y={Math.max(8, state.chariotOrigin.yPct - 6)}
                          textAnchor="middle"
                          fontSize="3.4"
                          fontWeight="bold"
                          fill={
                            state.chariotReadyToConnect ? '#86efac' : '#fef08a'
                          }
                        >
                          {state.chariotReadyToConnect ? 'CONNECT!' : 'START'}
                        </text>
                      </g>
                    )}
                  </svg>
                )}

                {/* B) Steel Ball / Tusk Nail Bullseye Ring */}
                {(state.mechanic === 'steel_ball' ||
                  state.mechanic === 'tusk_nails') && (
                  <div
                    style={{
                      left: `${
                        state.mechanic === 'steel_ball'
                          ? state.steelBallTarget.xPct
                          : state.nailTarget.xPct
                      }%`,
                      top: `${
                        state.mechanic === 'steel_ball'
                          ? state.steelBallTarget.yPct
                          : state.nailTarget.yPct
                      }%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 pointer-events-none flex items-center justify-center animate-pulse ${
                      state.mechanic === 'steel_ball'
                        ? 'border-[#22c55e] bg-[#22c55e]/20 shadow-[0_0_18px_rgba(34,197,94,0.65)]'
                        : 'border-[#f472b6] bg-[#f472b6]/20 shadow-[0_0_18px_rgba(244,114,182,0.65)]'
                    }`}
                  >
                    <Crosshair
                      className={`w-7 h-7 ${
                        state.mechanic === 'steel_ball'
                          ? 'text-[#4ade80]'
                          : 'text-[#f9a8d4]'
                      }`}
                    />
                  </div>
                )}

                {/* C) Animated Projectile Impact Flash */}
                {projectileFlash && (
                  <div
                    style={{
                      left: `${projectileFlash.toX}%`,
                      top: `${projectileFlash.toY}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute pointer-events-none w-12 h-12 rounded-full border-4 animate-ping ${
                      projectileFlash.kind === 'steel_ball'
                        ? 'border-[#4ade80] bg-[#22c55e]/40'
                        : 'border-[#f472b6] bg-[#ec4899]/40'
                    }`}
                  />
                )}

                {/* D) Scary Monsters Dr. House -> T-Rex Display */}
                {state.mechanic === 'trex_transform' && (
                  <div className="absolute inset-0 pointer-events-none flex items-end justify-between px-4 sm:px-8 pb-3">
                    <div
                      className="flex flex-col items-center transition-transform duration-200 origin-bottom"
                      style={{
                        transform: `scale(${
                          state.trexStage === 0
                            ? 1
                            : state.trexStage === 1
                              ? 1.2
                              : state.trexStage === 2
                                ? 1.45
                                : 1.75
                        })`,
                      }}
                    >
                      {state.trexStage >= 2 && (
                        <div className="px-2 py-0.5 mb-1 bg-[#365314] border border-[#a3e635] font-display text-xs uppercase text-[#ecfccb]">
                          {state.trexStage === 3 ? 'T-REX HOUSE!!' : 'HALF-REX'}
                        </div>
                      )}
                      <div
                        className={`relative w-24 h-24 sm:w-28 sm:h-28 border-2 overflow-hidden ${
                          state.trexStage >= 3
                            ? 'border-[#a3e635] ring-4 ring-[#84cc16]/60'
                            : state.trexStage >= 1
                              ? 'border-[#84cc16]'
                              : 'border-[#f8f6f0]'
                        }`}
                      >
                        <AssetImage
                          src={housePortrait}
                          alt="Dr. House transforming into T-Rex"
                          className="w-full h-full object-cover"
                        />
                        {state.trexStage >= 1 && (
                          <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                state.trexStage === 3
                                  ? 'linear-gradient(135deg, rgba(132,204,22,0.45), rgba(21,128,61,0.55))'
                                  : 'linear-gradient(135deg, rgba(132,204,22,0.28), transparent)',
                            }}
                          />
                        )}
                        {/* Stylized T-Rex Jaw / Fang SVG Overlay when Stage >= 2 */}
                        {state.trexStage >= 2 && (
                          <svg
                            viewBox="0 0 100 100"
                            className="absolute inset-0 w-full h-full"
                            aria-hidden="true"
                          >
                            <polygon
                              points="10,0 24,18 38,0 52,18 66,0 80,18 92,0"
                              fill="#f8fafc"
                            />
                            {state.trexStage === 3 && (
                              <polygon
                                points="12,100 26,80 40,100 54,80 68,100 82,80 94,100"
                                fill="#f8fafc"
                              />
                            )}
                          </svg>
                        )}
                      </div>
                    </div>

                    <div className="mb-4 px-3 py-2 bg-[#090b10]/85 border border-[#84cc16] font-mono text-xs text-[#bef264] max-w-[230px] text-right">
                      {state.trexStage < 3
                        ? `Mutation: ${state.trexMutationProgress}/${state.trexMutationMax} — Click MUTATE!`
                        : `T-Rex Ready! Smash wall (${state.trexChompsDone}/${state.trexChompsNeeded})`}
                    </div>
                  </div>
                )}

                {/* E) Sticky Fingers Zipper Track & Draggable Pull Handle */}
                {state.mechanic === 'zipper_drag' && (
                  <div className="absolute inset-0 pointer-events-none flex justify-center">
                    {!state.zipperPlaced ? (
                      <div className="self-center px-4 py-2 bg-[#0b1322]/90 border-2 border-[#60a5fa] font-display text-xl uppercase tracking-wider text-[#bfdbfe]">
                        Click Barrier to Throw Zipper!
                      </div>
                    ) : (
                      <div className="relative w-32 h-full flex flex-col items-center">
                        {/* Parted Void Opening */}
                        <div
                          style={{
                            height: `${Math.max(8, state.zipperProgress * 0.76)}%`,
                            width: `${52 + state.zipperProgress * 1.15}px`,
                            top: '12%',
                          }}
                          className="absolute bg-[#04060b] border-x-4 border-dashed border-[#facc15] shadow-[inset_0_0_28px_rgba(56,189,248,0.5)] transition-all duration-75"
                        />
                        {/* Unopened Seam Line below pull */}
                        <div
                          style={{
                            top: `${12 + state.zipperProgress * 0.76}%`,
                            bottom: '12%',
                          }}
                          className="absolute w-2 bg-[#eab308]/75 border-x border-[#0f172a]"
                        />
                        {/* Giant Draggable Gold Pull Handle */}
                        <div
                          data-testid="zipper-pull-handle"
                          style={{
                            top: `${12 + state.zipperProgress * 0.72}%`,
                          }}
                          className="absolute z-20 -translate-y-1/2 w-14 h-16 bg-[#facc15] border-2 border-[#0f172a] shadow-[0_4px_12px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center"
                        >
                          <div className="w-6 h-2 bg-[#0f172a] mb-1" />
                          <span className="font-mono text-[10px] font-extrabold text-[#0f172a]">
                            DRAG ↓
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Center Prompt & Live Stand Rush Counter for Click Rush */}
                {state.mechanic === 'click_rush' && state.hitsCount === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="px-5 py-3 bg-[#090b10]/85 border-2 border-[#f59e0b] font-display text-2xl uppercase tracking-wider text-[#f8f6f0]">
                      Mash Click / Spacebar to Unleash Stand Rush!
                    </div>
                  </div>
                )}

                {state.mechanic === 'click_rush' && state.hitsCount > 0 && (
                  <div className="absolute top-3 right-3 z-10 pointer-events-none px-3 py-1.5 bg-[#090b10]/90 border-2 border-[#fde047] shadow-[4px_4px_0px_#e11d48]">
                    <div className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-[#fde047] tabular-nums">
                      {state.hitsCount}-HIT RUSH!
                    </div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#f8f6f0]">
                      {state.stand.battleCry}
                    </div>
                  </div>
                )}

                {/* Impact Stamps */}
                {state.stamps.map((stamp) => (
                  <div
                    key={stamp.id}
                    style={{
                      left: `${stamp.xPct}%`,
                      top: `${stamp.yPct}%`,
                      transform: `translate(-50%, -50%) rotate(${stamp.rotationDeg}deg)`,
                      color:
                        stamp.variant === 'flame'
                          ? '#fb923c'
                          : stamp.variant === 'spin'
                            ? '#4ade80'
                            : stamp.variant === 'nail'
                              ? '#f472b6'
                              : stamp.variant === 'chomp'
                                ? '#a3e635'
                                : stamp.variant === 'slash'
                                  ? '#e2e8f0'
                                  : '#fde047',
                    }}
                    className="absolute pointer-events-none font-display text-lg sm:text-2xl font-extrabold uppercase tracking-wider drop-shadow-[2px_2px_0px_#000]"
                  >
                    {stamp.label}
                  </div>
                ))}
              </div>
            )}

            {/* Broken / Shattered Victory State inside Wall Arena */}
            {state.completed && (
              <div className="absolute inset-0 z-30 bg-[#07090f]/82 flex flex-col items-center justify-center p-5 text-center">
                <p
                  className="font-mono text-xs uppercase tracking-widest mb-1 font-bold"
                  style={{ color: state.stand.accentColor }}
                >
                  {state.stand.battleCry}
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#f8f6f0] mb-2">
                  {isGlass ? 'Glass Barrier Cleared!' : 'Stone Wall Breached!'}
                </h3>
                <p className="text-sm text-[#cbd5e1] max-w-lg mb-5">
                  {state.statusBanner}
                </p>
                <button
                  type="button"
                  data-testid="wall-breach-continue"
                  onClick={(e) => {
                    e.stopPropagation();
                    playUiTick();
                    onComplete();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Continue Adventure</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* MECHANIC CONTROL CONSOLE BELOW THE WALL */}
        <div className="mt-4 pt-3 border-t border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Interactive Mechanic Controls or Status */}
          {state.mechanic === 'magician_heat' && !state.completed ? (
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
              {/* Timing Gauge with Green Zone */}
              <div className="flex-1 space-y-1">
                <div className="flex justify-between font-mono text-[11px] uppercase text-[#cbd5e1]">
                  <span>Timing Bar · Hit GREEN!</span>
                  <span className="text-[#fb923c] font-bold">
                    Heat: {state.heat}% / 100%
                  </span>
                </div>
                <div
                  data-testid="magician-timing-bar"
                  className="relative h-8 bg-[#090b10] border-2 border-[#475569] overflow-hidden"
                >
                  {/* Green Hotzone */}
                  <div
                    style={{
                      left: `${state.greenZoneStart}%`,
                      width: `${state.greenZoneEnd - state.greenZoneStart}%`,
                    }}
                    className="absolute inset-y-0 bg-[#16a34a]/75 border-x-2 border-[#86efac]"
                  />
                  {/* Moving Flame Needle */}
                  <div
                    style={{
                      left: `${state.cursorPos}%`,
                      transform: 'translateX(-50%)',
                    }}
                    className="absolute inset-y-0 w-2 bg-[#fde047] shadow-[0_0_10px_#fde047]"
                  />
                </div>
              </div>

              <button
                type="button"
                tabIndex={-1}
                data-testid="magician-ignite-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleTriggerMagician();
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#ea580c] hover:bg-[#c2410c] border-2 border-[#fde047] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider cursor-pointer shrink-0"
              >
                <Flame className="w-5 h-5" />
                <span>Ignite!</span>
              </button>
            </div>
          ) : state.mechanic === 'trex_transform' && !state.completed ? (
            <div className="flex-1 flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-xs text-[#bef264]">
                {state.statusBanner}
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="trex-action-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleTrexAction(60, 48);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4d7c0f] hover:bg-[#3f6212] border-2 border-[#d9f99d] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider cursor-pointer"
              >
                <ShieldAlert className="w-5 h-5" />
                <span>
                  {state.trexStage < 3 ? 'Mutate House!' : 'T-Rex Chomp Wall!'}
                </span>
              </button>
            </div>
          ) : state.mechanic === 'tusk_nails' && !state.completed ? (
            <div className="flex-1 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-mono text-xs text-[#f9a8d4]">
                <span>Spinning Nails:</span>
                <span className="text-base font-extrabold text-[#f8f6f0] tabular-nums">
                  {state.nailsInClip}/{state.maxNailsInClip}
                </span>
                <span className="text-[#94a3b8] hidden md:inline">
                  · {state.statusBanner}
                </span>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="tusk-regrow-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleRegrowNails();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#be185d] hover:bg-[#9d174d] border border-[#fbcfe8] text-[#f8f6f0] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Regrow Nails [R]</span>
              </button>
            </div>
          ) : state.mechanic === 'd4c_dimension' && !state.completed ? (
            <div className="flex-1 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={() => setD4cMoveDir(-1)}
                  onPointerUp={() => setD4cMoveDir(0)}
                  onPointerLeave={() => setD4cMoveDir(0)}
                  className="px-3.5 py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#64748b] font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
                >
                  ← Walk Left
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="d4c-walk-right-btn"
                  onPointerDown={() => setD4cMoveDir(1)}
                  onPointerUp={() => setD4cMoveDir(0)}
                  onPointerLeave={() => setD4cMoveDir(0)}
                  className="px-3.5 py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#64748b] font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
                >
                  Walk Right →
                </button>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="d4c-shift-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleD4c();
                }}
                className={`inline-flex items-center gap-2 px-5 py-2.5 border-2 font-display text-lg font-bold uppercase tracking-wider cursor-pointer ${
                  isParallel
                    ? 'bg-[#0891b2] hover:bg-[#0e7490] border-[#f8f6f0] text-[#f8f6f0]'
                    : 'bg-[#be123c] hover:bg-[#9f1239] border-[#f8f6f0] text-[#f8f6f0]'
                }`}
              >
                <Flag className="w-4 h-4" />
                <span>
                  {isParallel
                    ? 'Return to Universe'
                    : 'Drop Flag · Parallel Shift'}
                </span>
              </button>
            </div>
          ) : state.mechanic === 'zipper_drag' && !state.completed ? (
            <div className="flex-1 flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-xs text-[#bfdbfe]">
                {state.statusBanner}
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="zipper-step-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (!state.zipperPlaced) {
                    playStandNameCry(state.standId);
                    setState((prev) =>
                      prev.zipperPlaced ? prev : placeStickyZipper(prev, 50, 20)
                    );
                    return;
                  }
                  setState((prev) => {
                    const next = updateZipperDrag(prev, prev.zipperProgress + 25);
                    if (next.completed && !prev.completed) {
                      finishStandCry(prev.standId, true);
                      playAllOutAttack();
                      playLevelUp();
                    } else {
                      triggerStandCryHit(prev.standId);
                      playSlash();
                    }
                    return next;
                  });
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] border border-[#93c5fd] text-[#f8f6f0] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>
                  {state.zipperPlaced ? 'Pull Zipper Down' : 'Throw Zipper'}
                </span>
              </button>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-mono text-xs text-[#cbd5e1]">
                <Hammer className="w-4 h-4 text-[#f59e0b] shrink-0" />
                <span>{state.statusBanner}</span>
              </div>
              <span className="hidden md:inline font-mono text-[11px] uppercase tracking-wider text-[#94a3b8]">
                {meta.controlHint}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
