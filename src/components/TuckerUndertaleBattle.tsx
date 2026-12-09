import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Crosshair,
  Hammer,
  Heart,
  RefreshCw,
  Scissors,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  finishStandCry,
  playAllOutAttack,
  playBlasterChargeSfx,
  playBlasterFireSfx,
  playEnemyHit,
  playHeal,
  playKnifeThrowSfx,
  playLevelUp,
  playSlash,
  playStandNameCry,
  playTimeResumeSfx,
  playTimeStopSfx,
  playTuckerVoiceBlip,
  playUiTick,
  playWeaknessHit,
  playZipperRipSfx,
  preloadStandCries,
  stopStandCry,
  triggerStandCryHit,
} from '../game/audio';
import { unlockAchievement } from '../game/achievements';
import {
  applyTuckerAct,
  applyTuckerFightBarResult,
  applyTuckerItem,
  applyTuckerRushHit,
  completeTuckerBulletWave,
  createTuckerBattleState,
  openTuckerZipper,
  TUCKER_ARENA_H,
  TUCKER_ARENA_W,
  TUCKER_ATTACK_META,
  TuckerActId,
  TuckerAttackId,
  TuckerBattleState,
} from '../game/tuckerBattleEngine';
import { SocialStats, StandId } from '../game/types';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import { StandArtwork } from './StandArtwork';

interface TuckerUndertaleBattleProps {
  standId: StandId;
  isBlocked: boolean;
  isArcadeMode?: boolean;
  onApplyReward: (reward?: Partial<SocialStats>) => void;
  onComplete: () => void;
}

type GravityWall = 'down' | 'left' | 'right' | 'up';

interface KnifeBullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  frozen: boolean;
  fired: boolean;
  length: number;
}

interface PillarHazard {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  color: string;
}

interface BlasterBeam {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  chargeLeft: number;
  fireLeft: number;
  soundFired: boolean;
}

interface WallSpikeHazard {
  id: number;
  wall: GravityWall;
  chargeLeft: number;
  activeLeft: number;
  thickness: number;
}

interface OrbHazard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface SafeGapZone {
  x: number;
  y: number;
  r: number;
  label: string;
}

interface BulletSim {
  soulX: number;
  soulY: number;
  soulVx: number;
  soulVy: number;
  gravityWall: GravityWall;
  grounded: boolean;
  hp: number;
  invulnLeft: number;
  hitsTaken: number;
  elapsed: number;
  duration: number;
  timeStopped: boolean;
  timeStopRemaining: number;
  knives: KnifeBullet[];
  pillars: PillarHazard[];
  blasters: BlasterBeam[];
  wallSpikes: WallSpikeHazard[];
  orbs: OrbHazard[];
  safeGap: SafeGapZone | null;
  phaseMarker: number;
  nextId: number;
  speedScale: number;
  firstHitShield: boolean;
  iframeDuration: number;
  screenFlash: number;
}

const GER_DEATH_LOOP_SCENES = [
  {
    num: '0001',
    title: 'Hospital Gurney Drop',
    quote: '"W-Wait—why did the elevator cables just snap?!"',
    cause: 'Sent plunging down Princeton-Plainsboro shaft zero',
  },
  {
    num: '0002',
    title: 'Frozen Knife Rebound',
    quote: '"THE WORLD?! Why are MY knives pointing at ME?!"',
    cause: 'Time-Stop returned to zero mid-throw',
  },
  {
    num: '0003',
    title: 'Runaway Ambulance',
    quote: '"S-Stop! I have a State Alchemist license—WHA?!"',
    cause: 'Classic JoJo villain ambulance encounter',
  },
  {
    num: '0004',
    title: 'Chihuahua Ambush',
    quote: '"N-No! Not tiny angry dogs—STAY BACK!!"',
    cause: 'Karma chimera swarm in endless alley #4',
  },
  {
    num: '0005',
    title: 'Infinite Staircase Slip',
    quote: '"Wha—? Wha—? Wha—? Wha—?"',
    cause: 'You will never reach the truth.',
  },
];

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function createBulletSim(
  attackId: TuckerAttackId,
  hp: number,
  speedScale: number,
  extraIframes: boolean,
  firstHitShield: boolean
): BulletSim {
  const meta = TUCKER_ATTACK_META[attackId];
  return {
    soulX: TUCKER_ARENA_W / 2,
    soulY: meta.soulMode === 'blue' ? TUCKER_ARENA_H - 18 : TUCKER_ARENA_H / 2,
    soulVx: 0,
    soulVy: 0,
    gravityWall: 'down',
    grounded: meta.soulMode === 'blue',
    hp,
    invulnLeft: 0.45,
    hitsTaken: 0,
    elapsed: 0,
    duration: meta.durationSec,
    timeStopped: false,
    timeStopRemaining: 0,
    knives: [],
    pillars: [],
    blasters: [],
    wallSpikes: [],
    orbs: [],
    safeGap: null,
    phaseMarker: 0,
    nextId: 1,
    speedScale,
    firstHitShield,
    iframeDuration: extraIframes ? 1.2 : 0.85,
    screenFlash: 0,
  };
}

function spawnTimeStopKnifeVolley(
  sim: BulletSim,
  variant: 'top_lanes' | 'cross_corner' | 'left_right',
  gapIndex: number
): void {
  const speed = 380 * sim.speedScale;
  if (variant === 'top_lanes') {
    const laneCount = 7;
    const laneW = TUCKER_ARENA_W / laneCount;
    const safeLane = Math.max(1, Math.min(laneCount - 2, gapIndex));
    for (let i = 0; i < laneCount; i += 1) {
      if (i === safeLane) continue;
      const x = laneW * (i + 0.5);
      sim.knives.push({
        id: sim.nextId++,
        x,
        y: 16,
        vx: 0,
        vy: speed,
        angle: Math.PI / 2,
        frozen: true,
        fired: false,
        length: 22,
      });
    }
    sim.safeGap = {
      x: laneW * (safeLane + 0.5),
      y: TUCKER_ARENA_H * 0.65,
      r: 22,
      label: 'BRECHA!',
    };
  } else if (variant === 'cross_corner') {
    const safeX = gapIndex % 2 === 0 ? 58 : TUCKER_ARENA_W - 58;
    const safeY = gapIndex % 3 === 0 ? 56 : TUCKER_ARENA_H - 54;
    const points: Array<[number, number]> = [
      [18, 22],
      [100, 14],
      [180, 14],
      [260, 14],
      [342, 22],
      [18, 120],
      [342, 120],
      [22, 220],
      [120, 226],
      [240, 226],
      [340, 220],
    ];
    for (const [kx, ky] of points) {
      // Aim toward center-ish, intentionally leaving safeX,safeY clear
      const targetX = TUCKER_ARENA_W - safeX * 0.65;
      const targetY = TUCKER_ARENA_H - safeY * 0.65;
      const ang = Math.atan2(targetY - ky, targetX - kx);
      // Skip any knife whose trajectory passes near the safe gap
      const farX = kx + Math.cos(ang) * 420;
      const farY = ky + Math.sin(ang) * 420;
      if (pointToSegmentDist(safeX, safeY, kx, ky, farX, farY) < 28) {
        continue;
      }
      sim.knives.push({
        id: sim.nextId++,
        x: kx,
        y: ky,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        angle: ang,
        frozen: true,
        fired: false,
        length: 22,
      });
    }
    sim.safeGap = {
      x: safeX,
      y: safeY,
      r: 23,
      label: 'SAFE GAP',
    };
  } else {
    // Horizontal & vertical grid with safe pocket
    const rowCount = 5;
    const rowH = TUCKER_ARENA_H / rowCount;
    const safeRow = Math.max(1, Math.min(rowCount - 2, gapIndex));
    for (let r = 0; r < rowCount; r += 1) {
      if (r === safeRow) continue;
      const y = rowH * (r + 0.5);
      const fromLeft = r % 2 === 0;
      sim.knives.push({
        id: sim.nextId++,
        x: fromLeft ? 16 : TUCKER_ARENA_W - 16,
        y,
        vx: (fromLeft ? 1 : -1) * speed,
        vy: 0,
        angle: fromLeft ? 0 : Math.PI,
        frozen: true,
        fired: false,
        length: 22,
      });
    }
    sim.safeGap = {
      x: TUCKER_ARENA_W / 2,
      y: rowH * (safeRow + 0.5),
      r: 22,
      label: 'BRECHA!',
    };
  }
}

export function TuckerUndertaleBattle({
  standId,
  isBlocked,
  isArcadeMode = false,
  onApplyReward,
  onComplete,
}: TuckerUndertaleBattleProps) {
  const [state, setState] = useState<TuckerBattleState>(() =>
    createTuckerBattleState(standId)
  );
  const [subMenu, setSubMenu] = useState<'none' | 'act' | 'item' | 'mercy'>('none');
  const [mercyQuote, setMercyQuote] = useState<string | null>(null);
  const [fightCursor, setFightCursor] = useState(12);
  const [fightDir, setFightDir] = useState<1 | -1>(1);
  const [shakeTick, setShakeTick] = useState(0);
  const [gerLoopIdx, setGerLoopIdx] = useState(0);
  const [gerTotalDeaths, setGerTotalDeaths] = useState(1);

  // Live HUD mirrors for the canvas bullet-hell loop
  const [bulletHud, setBulletHud] = useState({
    hp: state.hp,
    timeLeft: 0,
    timeStopped: false,
    timeStopRemaining: 0,
    soulMode: 'red' as 'red' | 'blue',
  });

  const stateRef = useRef(state);
  stateRef.current = state;
  const prevPhaseRef = useRef(state.phase);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<BulletSim | null>(null);
  const keysRef = useRef<{
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    jump: boolean;
  }>({
    up: false,
    down: false,
    left: false,
    right: false,
    jump: false,
  });

  useEffect(() => {
    setState(createTuckerBattleState(standId));
    setSubMenu('none');
    setMercyQuote(null);
    preloadStandCries(standId);
    return () => {
      stopStandCry();
    };
  }, [standId]);

  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = state.phase;
    if (prevPhase === 'FINAL_RUSH' && state.phase === 'ZIPPER_FINISH') {
      playStandNameCry(state.standId);
      playWeaknessHit();
    } else if (
      (prevPhase === 'FINAL_RUSH' || prevPhase === 'ZIPPER_FINISH') &&
      state.phase === 'STAND_FATE'
    ) {
      unlockAchievement('alchemist_time_stop');
      finishStandCry(state.standId, true);
      playAllOutAttack();
      playLevelUp();
    }
  }, [state.phase, state.standId]);

  useEffect(() => {
    if (isBlocked) {
      stopStandCry();
    }
  }, [isBlocked]);

  const triggerShake = useCallback(() => {
    setShakeTick((prev) => prev + 1);
  }, []);

  // GER Diavolo Infinite Death Loop ticker
  useEffect(() => {
    if (state.phase !== 'STAND_FATE' || state.fate.fateKind !== 'ger_infinite_death') {
      return;
    }
    const timer = window.setInterval(() => {
      setGerLoopIdx((prev) => (prev + 1) % GER_DEATH_LOOP_SCENES.length);
      setGerTotalDeaths((prev) => prev + 1);
    }, 1750);
    return () => window.clearInterval(timer);
  }, [state.phase, state.fate.fateKind]);

  // Undertale FIGHT Bar oscillation
  useEffect(() => {
    if (isBlocked || state.phase !== 'FIGHT_BAR') return;
    let raf = 0;
    let last = performance.now();
    let cur = fightCursor;
    let dir: 1 | -1 = fightDir;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      cur += dir * 135 * dt;
      if (cur >= 100) {
        cur = 100 - (cur - 100);
        dir = -1;
      } else if (cur <= 0) {
        cur = -cur;
        dir = 1;
      }
      setFightCursor(cur);
      setFightDir(dir);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBlocked, state.phase]);

  const handleConfirmFightBar = useCallback(() => {
    if (state.phase !== 'FIGHT_BAR') return;
    const dist = Math.abs(50 - fightCursor);
    if (dist <= 8) {
      playWeaknessHit();
    } else {
      playSlash();
    }
    triggerShake();
    setState((prev) => applyTuckerFightBarResult(prev, fightCursor));
  }, [state.phase, fightCursor, triggerShake]);

  // Enemy dialogue auto-prompt or manual advance into Bullet Hell
  const handleStartBulletWave = useCallback(() => {
    if (state.phase !== 'ENEMY_DIALOGUE') return;
    playTuckerVoiceBlip();
    const sim = createBulletSim(
      state.currentAttack,
      state.hp,
      state.speedScaleNextWave,
      state.extraIframeNextWave,
      state.firstHitShieldNextWave
    );
    simRef.current = sim;
    setBulletHud({
      hp: sim.hp,
      timeLeft: sim.duration,
      timeStopped: false,
      timeStopRemaining: 0,
      soulMode: TUCKER_ATTACK_META[state.currentAttack].soulMode,
    });
    setState((prev) => ({
      ...prev,
      phase: 'BULLET_HELL',
      statusLine: TUCKER_ATTACK_META[prev.currentAttack].hint,
    }));
  }, [state]);

  // Bullet-Hell 60FPS Simulation & Canvas Renderer
  useEffect(() => {
    if (isBlocked || state.phase !== 'BULLET_HELL') return;

    const attackId = state.currentAttack;
    if (!simRef.current) {
      simRef.current = createBulletSim(
        attackId,
        state.hp,
        state.speedScaleNextWave,
        state.extraIframeNextWave,
        state.firstHitShieldNextWave
      );
    }

    let raf = 0;
    let last = performance.now();
    let hudSyncAccum = 0;

    const damageSoul = (sim: BulletSim, rawDmg: number) => {
      if (sim.invulnLeft > 0 || sim.hp <= 0) return;
      const actualDmg =
        sim.firstHitShield && sim.hitsTaken === 0
          ? Math.max(4, Math.round(rawDmg * 0.5))
          : rawDmg;
      sim.hp = Math.max(0, sim.hp - actualDmg);
      sim.hitsTaken += 1;
      sim.invulnLeft = sim.iframeDuration;
      sim.screenFlash = 0.25;
      playEnemyHit();
      triggerShake();
    };

    const tickAttackScript = (sim: BulletSim, prevElapsed: number, elapsed: number) => {
      const s = sim.speedScale;

      if (attackId === 'timestop_knives') {
        // Cycle 1: 0.45s throw+freeze (2.15s freeze) -> 2.60s resume
        if (prevElapsed < 0.45 && elapsed >= 0.45) {
          spawnTimeStopKnifeVolley(sim, 'top_lanes', 2);
          sim.timeStopped = true;
          sim.timeStopRemaining = 2.15;
          playTimeStopSfx();
        }
        if (prevElapsed < 2.6 && elapsed >= 2.6) {
          sim.timeStopped = false;
          sim.timeStopRemaining = 0;
          sim.safeGap = null;
          for (const k of sim.knives) {
            if (k.frozen) {
              k.frozen = false;
              k.fired = true;
            }
          }
          playTimeResumeSfx();
          playKnifeThrowSfx();
        }

        // Cycle 2: 4.1s throw+freeze (2.05s freeze) -> 6.15s resume
        if (prevElapsed < 4.1 && elapsed >= 4.1) {
          sim.knives = [];
          spawnTimeStopKnifeVolley(sim, 'left_right', 3);
          sim.timeStopped = true;
          sim.timeStopRemaining = 2.05;
          playTimeStopSfx();
        }
        if (prevElapsed < 6.15 && elapsed >= 6.15) {
          sim.timeStopped = false;
          sim.timeStopRemaining = 0;
          sim.safeGap = null;
          for (const k of sim.knives) {
            if (k.frozen) {
              k.frozen = false;
              k.fired = true;
            }
          }
          playTimeResumeSfx();
          playKnifeThrowSfx();
        }
      } else if (attackId === 'blue_soul_scalpels') {
        const interval = 0.92 / s;
        const stepIdx = Math.floor(elapsed / interval);
        if (stepIdx > sim.phaseMarker && elapsed < sim.duration - 1.1) {
          sim.phaseMarker = stepIdx;
          const fromLeft = stepIdx % 2 === 0;
          const isLow = stepIdx % 3 !== 2;
          const pSpeed = (fromLeft ? 1 : -1) * (175 * s);
          const h = isLow ? 34 : 74;
          const y = isLow ? TUCKER_ARENA_H - h : TUCKER_ARENA_H - 122;
          sim.pillars.push({
            id: sim.nextId++,
            x: fromLeft ? -26 : TUCKER_ARENA_W + 4,
            y,
            w: 20,
            h,
            vx: pSpeed,
            vy: 0,
            color: isLow ? '#f8fafc' : '#38bdf8',
          });
          playKnifeThrowSfx();
        }
      } else if (attackId === 'alchemy_blasters') {
        const interval = 1.15 / s;
        const stepIdx = Math.floor(elapsed / interval);
        if (stepIdx > sim.phaseMarker && elapsed < sim.duration - 1.1) {
          sim.phaseMarker = stepIdx;
          const horizontal = stepIdx % 2 === 0;
          if (horizontal) {
            const y = 36 + ((stepIdx * 53) % (TUCKER_ARENA_H - 72));
            sim.blasters.push({
              id: sim.nextId++,
              x1: 0,
              y1: y,
              x2: TUCKER_ARENA_W,
              y2: y,
              width: 22,
              chargeLeft: 0.85,
              fireLeft: 0.42,
              soundFired: false,
            });
          } else {
            const x = 44 + ((stepIdx * 79) % (TUCKER_ARENA_W - 88));
            sim.blasters.push({
              id: sim.nextId++,
              x1: x,
              y1: 0,
              x2: x,
              y2: TUCKER_ARENA_H,
              width: 24,
              chargeLeft: 0.85,
              fireLeft: 0.42,
              soundFired: false,
            });
          }
          playBlasterChargeSfx();

          // Companion slow aimed knife
          const kx = stepIdx % 2 === 0 ? 18 : TUCKER_ARENA_W - 18;
          const ky = 22;
          const ang = Math.atan2(sim.soulY - ky, sim.soulX - kx);
          sim.knives.push({
            id: sim.nextId++,
            x: kx,
            y: ky,
            vx: Math.cos(ang) * 185 * s,
            vy: Math.sin(ang) * 185 * s,
            angle: ang,
            frozen: false,
            fired: true,
            length: 18,
          });
        }
      } else if (attackId === 'wall_slam_timestop') {
        // Slam left at 0.3s, slam right at 2.3s, slam down + TimeStop cross at 4.7s
        if (prevElapsed < 0.3 && elapsed >= 0.3) {
          sim.gravityWall = 'left';
          sim.grounded = false;
          sim.wallSpikes.push({
            id: sim.nextId++,
            wall: 'left',
            chargeLeft: 0.72,
            activeLeft: 0.7,
            thickness: 26,
          });
          playSlash();
        }
        if (prevElapsed < 2.2 && elapsed >= 2.2) {
          sim.gravityWall = 'right';
          sim.grounded = false;
          sim.wallSpikes.push({
            id: sim.nextId++,
            wall: 'right',
            chargeLeft: 0.72,
            activeLeft: 0.7,
            thickness: 26,
          });
          playSlash();
        }
        if (prevElapsed < 4.1 && elapsed >= 4.1) {
          sim.gravityWall = 'down';
          sim.grounded = false;
          sim.wallSpikes.push({
            id: sim.nextId++,
            wall: 'down',
            chargeLeft: 0.72,
            activeLeft: 0.65,
            thickness: 26,
          });
          playSlash();
        }
        if (prevElapsed < 5.6 && elapsed >= 5.6) {
          spawnTimeStopKnifeVolley(sim, 'cross_corner', 1);
          sim.timeStopped = true;
          sim.timeStopRemaining = 1.9;
          playTimeStopSfx();
        }
        if (prevElapsed < 7.5 && elapsed >= 7.5) {
          sim.timeStopped = false;
          sim.timeStopRemaining = 0;
          sim.safeGap = null;
          for (const k of sim.knives) {
            if (k.frozen) {
              k.frozen = false;
              k.fired = true;
            }
          }
          playTimeResumeSfx();
          playKnifeThrowSfx();
        }
      } else if (attackId === 'chimera_ring') {
        // Spawn 2 contracting knife rings + 2 bouncing alchemy orbs
        if (prevElapsed < 0.25 && elapsed >= 0.25) {
          sim.orbs.push(
            {
              id: sim.nextId++,
              x: 42,
              y: 42,
              vx: 115 * s,
              vy: 95 * s,
              r: 9,
            },
            {
              id: sim.nextId++,
              x: TUCKER_ARENA_W - 42,
              y: TUCKER_ARENA_H - 42,
              vx: -105 * s,
              vy: -110 * s,
              r: 9,
            }
          );
        }
        const cycle = Math.floor(elapsed / 2.2);
        if (cycle > sim.phaseMarker && elapsed < sim.duration - 1.2) {
          sim.phaseMarker = cycle;
          const count = 11;
          const gapSlot = (cycle * 3 + 2) % count;
          const cx = sim.soulX;
          const cy = sim.soulY;
          for (let i = 0; i < count; i += 1) {
            if (i === gapSlot || i === (gapSlot + 1) % count) continue;
            const ang = (i / count) * Math.PI * 2;
            const radius = 128;
            const kx = Math.max(12, Math.min(TUCKER_ARENA_W - 12, cx + Math.cos(ang) * radius));
            const ky = Math.max(12, Math.min(TUCKER_ARENA_H - 12, cy + Math.sin(ang) * radius));
            const inwardAng = Math.atan2(cy - ky, cx - kx);
            sim.knives.push({
              id: sim.nextId++,
              x: kx,
              y: ky,
              vx: Math.cos(inwardAng) * 145 * s,
              vy: Math.sin(inwardAng) * 145 * s,
              angle: inwardAng,
              frozen: false,
              fired: true,
              length: 18,
            });
          }
          playKnifeThrowSfx();
        }
      } else if (attackId === 'final_gauntlet') {
        // 0..3s: rapid blasters, 3.2..5.2s: knife fans, 5.6..7.5s: TimeStop finale!
        if (
          (prevElapsed < 0.4 && elapsed >= 0.4) ||
          (prevElapsed < 1.8 && elapsed >= 1.8)
        ) {
          const isFirst = elapsed < 1.2;
          sim.blasters.push({
            id: sim.nextId++,
            x1: isFirst ? 0 : TUCKER_ARENA_W,
            y1: 20,
            x2: isFirst ? TUCKER_ARENA_W : 0,
            y2: TUCKER_ARENA_H - 20,
            width: 24,
            chargeLeft: 0.8,
            fireLeft: 0.45,
            soundFired: false,
          });
          sim.blasters.push({
            id: sim.nextId++,
            x1: TUCKER_ARENA_W / 2,
            y1: 0,
            x2: TUCKER_ARENA_W / 2,
            y2: TUCKER_ARENA_H,
            width: 22,
            chargeLeft: 0.9,
            fireLeft: 0.45,
            soundFired: false,
          });
          playBlasterChargeSfx();
        }

        if (prevElapsed < 3.4 && elapsed >= 3.4) {
          for (let i = 0; i < 6; i += 1) {
            const x = 35 + i * 58;
            sim.knives.push({
              id: sim.nextId++,
              x,
              y: 12,
              vx: 0,
              vy: 190 * s,
              angle: Math.PI / 2,
              frozen: false,
              fired: true,
              length: 18,
            });
          }
          playKnifeThrowSfx();
        }

        if (prevElapsed < 5.6 && elapsed >= 5.6) {
          sim.knives = [];
          spawnTimeStopKnifeVolley(sim, 'cross_corner', 2);
          sim.timeStopped = true;
          sim.timeStopRemaining = 2.0;
          playTimeStopSfx();
        }

        if (prevElapsed < 7.6 && elapsed >= 7.6) {
          sim.timeStopped = false;
          sim.timeStopRemaining = 0;
          sim.safeGap = null;
          for (const k of sim.knives) {
            if (k.frozen) {
              k.frozen = false;
              k.fired = true;
            }
          }
          playTimeResumeSfx();
          playKnifeThrowSfx();
        }
      }
    };

    const drawFrame = (ctx: CanvasRenderingContext2D, sim: BulletSim) => {
      // Background
      ctx.fillStyle = sim.timeStopped ? '#0f102b' : '#05060a';
      ctx.fillRect(0, 0, TUCKER_ARENA_W, TUCKER_ARENA_H);

      // Subtle alchemical grid when time stopped
      if (sim.timeStopped) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.16)';
        ctx.lineWidth = 1;
        for (let x = 24; x < TUCKER_ARENA_W; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, TUCKER_ARENA_H);
          ctx.stroke();
        }
        for (let y = 24; y < TUCKER_ARENA_H; y += 36) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(TUCKER_ARENA_W, y);
          ctx.stroke();
        }
      }

      // Safe Gap ("BRECHA") highlight during Time Stop
      if (sim.safeGap) {
        const pulse = 0.55 + Math.sin(sim.elapsed * 10) * 0.25;
        ctx.save();
        ctx.fillStyle = `rgba(34, 197, 94, ${0.18 * pulse})`;
        ctx.strokeStyle = `rgba(74, 222, 128, ${0.9 * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(sim.safeGap.x, sim.safeGap.y, sim.safeGap.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sim.safeGap.label, sim.safeGap.x, sim.safeGap.y - sim.safeGap.r - 5);
        ctx.restore();
      }

      // Wall Spikes
      for (const sp of sim.wallSpikes) {
        const isCharging = sp.chargeLeft > 0;
        ctx.save();
        ctx.fillStyle = isCharging ? 'rgba(245, 158, 11, 0.28)' : '#e11d48';
        ctx.strokeStyle = isCharging ? '#fbbf24' : '#fecdd3';
        ctx.lineWidth = 1.5;
        if (sp.wall === 'left') {
          ctx.fillRect(0, 0, sp.thickness, TUCKER_ARENA_H);
          ctx.strokeRect(0, 0, sp.thickness, TUCKER_ARENA_H);
        } else if (sp.wall === 'right') {
          ctx.fillRect(TUCKER_ARENA_W - sp.thickness, 0, sp.thickness, TUCKER_ARENA_H);
          ctx.strokeRect(TUCKER_ARENA_W - sp.thickness, 0, sp.thickness, TUCKER_ARENA_H);
        } else if (sp.wall === 'down') {
          ctx.fillRect(0, TUCKER_ARENA_H - sp.thickness, TUCKER_ARENA_W, sp.thickness);
          ctx.strokeRect(0, TUCKER_ARENA_H - sp.thickness, TUCKER_ARENA_W, sp.thickness);
        } else {
          ctx.fillRect(0, 0, TUCKER_ARENA_W, sp.thickness);
          ctx.strokeRect(0, 0, TUCKER_ARENA_W, sp.thickness);
        }
        ctx.restore();
      }

      // Alchemy Blasters (charge line -> wide beam)
      for (const b of sim.blasters) {
        ctx.save();
        if (b.chargeLeft > 0) {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = b.width;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();

          ctx.strokeStyle = '#e11d48';
          ctx.lineWidth = b.width * 0.55;
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Pillars (Blue Soul floor/ceiling scalpels)
      for (const p of sim.pillars) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#0e1016';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }

      // Bouncing Orbs
      for (const o of sim.orbs) {
        ctx.save();
        ctx.fillStyle = '#a855f7';
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Knives (+ Trajectory Preview Lasers while Frozen!)
      for (const k of sim.knives) {
        if (k.frozen) {
          ctx.save();
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(k.x, k.y);
          ctx.lineTo(k.x + Math.cos(k.angle) * 420, k.y + Math.sin(k.angle) * 420);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(k.x, k.y);
        ctx.rotate(k.angle);
        ctx.fillStyle = k.frozen ? '#fde047' : '#e2e8f0';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(k.length * 0.6, 0);
        ctx.lineTo(-k.length * 0.4, -4.5);
        ctx.lineTo(-k.length * 0.4, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Player Soul Heart
      const blinkOff = sim.invulnLeft > 0 && Math.floor(sim.invulnLeft * 18) % 2 === 0;
      if (!blinkOff) {
        const isBlue =
          TUCKER_ATTACK_META[attackId].soulMode === 'blue' &&
          !(attackId === 'wall_slam_timestop' && sim.elapsed >= 5.5);
        const sx = sim.soulX;
        const sy = sim.soulY;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = isBlue ? '#38bdf8' : '#ef4444';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.bezierCurveTo(-9, 1, -9, -7, -4, -7);
        ctx.bezierCurveTo(-1, -7, 0, -4, 0, -3);
        ctx.bezierCurveTo(0, -4, 1, -7, 4, -7);
        ctx.bezierCurveTo(9, -7, 9, 1, 0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Hit Red Flash
      if (sim.screenFlash > 0) {
        ctx.fillStyle = `rgba(225, 29, 72, ${sim.screenFlash})`;
        ctx.fillRect(0, 0, TUCKER_ARENA_W, TUCKER_ARENA_H);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      const sim = simRef.current;
      if (!sim) return;

      const prevElapsed = sim.elapsed;
      sim.elapsed += dt;
      if (sim.invulnLeft > 0) sim.invulnLeft = Math.max(0, sim.invulnLeft - dt);
      if (sim.screenFlash > 0) sim.screenFlash = Math.max(0, sim.screenFlash - dt * 1.4);
      if (sim.timeStopped) {
        sim.timeStopRemaining = Math.max(0, sim.timeStopRemaining - dt);
      }

      // Run wave attack choreography
      tickAttackScript(sim, prevElapsed, sim.elapsed);

      // Player Soul Movement
      const isBluePhase =
        TUCKER_ATTACK_META[attackId].soulMode === 'blue' &&
        !(attackId === 'wall_slam_timestop' && sim.elapsed >= 5.5);
      const keys = keysRef.current;
      const moveSpeed = 178;

      if (!isBluePhase) {
        let dx = 0;
        let dy = 0;
        if (keys.left) dx -= 1;
        if (keys.right) dx += 1;
        if (keys.up) dy -= 1;
        if (keys.down) dy += 1;
        if (dx !== 0 && dy !== 0) {
          dx *= 0.7071;
          dy *= 0.7071;
        }
        sim.soulX += dx * moveSpeed * dt;
        sim.soulY += dy * moveSpeed * dt;
      } else {
        // Blue Soul Gravity Mode (Down, Left, Right, or Up wall)
        const grav = 680;
        const jumpPower = 290;
        const gWall = sim.gravityWall;

        if (gWall === 'down') {
          if (keys.left) sim.soulVx = -moveSpeed;
          else if (keys.right) sim.soulVx = moveSpeed;
          else sim.soulVx = 0;

          if ((keys.up || keys.jump) && sim.grounded) {
            sim.soulVy = -jumpPower;
            sim.grounded = false;
          }
          sim.soulVy += grav * dt;
          sim.soulX += sim.soulVx * dt;
          sim.soulY += sim.soulVy * dt;
          if (sim.soulY >= TUCKER_ARENA_H - 12) {
            sim.soulY = TUCKER_ARENA_H - 12;
            sim.soulVy = 0;
            sim.grounded = true;
          }
        } else if (gWall === 'left') {
          if (keys.up) sim.soulVy = -moveSpeed;
          else if (keys.down) sim.soulVy = moveSpeed;
          else sim.soulVy = 0;

          if ((keys.right || keys.jump) && sim.grounded) {
            sim.soulVx = jumpPower;
            sim.grounded = false;
          }
          sim.soulVx -= grav * dt;
          sim.soulX += sim.soulVx * dt;
          sim.soulY += sim.soulVy * dt;
          if (sim.soulX <= 12) {
            sim.soulX = 12;
            sim.soulVx = 0;
            sim.grounded = true;
          }
        } else if (gWall === 'right') {
          if (keys.up) sim.soulVy = -moveSpeed;
          else if (keys.down) sim.soulVy = moveSpeed;
          else sim.soulVy = 0;

          if ((keys.left || keys.jump) && sim.grounded) {
            sim.soulVx = -jumpPower;
            sim.grounded = false;
          }
          sim.soulVx += grav * dt;
          sim.soulX += sim.soulVx * dt;
          sim.soulY += sim.soulVy * dt;
          if (sim.soulX >= TUCKER_ARENA_W - 12) {
            sim.soulX = TUCKER_ARENA_W - 12;
            sim.soulVx = 0;
            sim.grounded = true;
          }
        }
      }

      sim.soulX = Math.max(11, Math.min(TUCKER_ARENA_W - 11, sim.soulX));
      sim.soulY = Math.max(11, Math.min(TUCKER_ARENA_H - 11, sim.soulY));

      // Update hazards & check collisions
      // 1) Knives
      const activeKnives: KnifeBullet[] = [];
      for (const k of sim.knives) {
        if (!k.frozen && k.fired) {
          k.x += k.vx * dt;
          k.y += k.vy * dt;
          if (
            k.x < -40 ||
            k.x > TUCKER_ARENA_W + 40 ||
            k.y < -40 ||
            k.y > TUCKER_ARENA_H + 40
          ) {
            continue;
          }
          if (Math.hypot(sim.soulX - k.x, sim.soulY - k.y) < 11) {
            damageSoul(sim, 11);
          }
        }
        activeKnives.push(k);
      }
      sim.knives = activeKnives;

      // 2) Pillars
      const activePillars: PillarHazard[] = [];
      for (const p of sim.pillars) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x + p.w < -40 || p.x > TUCKER_ARENA_W + 40) continue;
        if (
          sim.soulX + 6 > p.x &&
          sim.soulX - 6 < p.x + p.w &&
          sim.soulY + 6 > p.y &&
          sim.soulY - 6 < p.y + p.h
        ) {
          damageSoul(sim, 10);
        }
        activePillars.push(p);
      }
      sim.pillars = activePillars;

      // 3) Blasters
      const activeBlasters: BlasterBeam[] = [];
      for (const b of sim.blasters) {
        if (b.chargeLeft > 0) {
          b.chargeLeft -= dt;
        } else {
          if (!b.soundFired) {
            b.soundFired = true;
            playBlasterFireSfx();
          }
          b.fireLeft -= dt;
          const dist = pointToSegmentDist(sim.soulX, sim.soulY, b.x1, b.y1, b.x2, b.y2);
          if (dist < b.width * 0.45 + 5) {
            damageSoul(sim, 12);
          }
        }
        if (b.fireLeft > 0) {
          activeBlasters.push(b);
        }
      }
      sim.blasters = activeBlasters;

      // 4) Wall spikes
      const activeSpikes: WallSpikeHazard[] = [];
      for (const sp of sim.wallSpikes) {
        if (sp.chargeLeft > 0) {
          sp.chargeLeft -= dt;
        } else {
          sp.activeLeft -= dt;
          const hit =
            (sp.wall === 'left' && sim.soulX - 6 < sp.thickness) ||
            (sp.wall === 'right' && sim.soulX + 6 > TUCKER_ARENA_W - sp.thickness) ||
            (sp.wall === 'down' && sim.soulY + 6 > TUCKER_ARENA_H - sp.thickness) ||
            (sp.wall === 'up' && sim.soulY - 6 < sp.thickness);
          if (hit) {
            damageSoul(sim, 11);
          }
        }
        if (sp.activeLeft > 0) {
          activeSpikes.push(sp);
        }
      }
      sim.wallSpikes = activeSpikes;

      // 5) Bouncing Orbs
      for (const o of sim.orbs) {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (o.x <= o.r || o.x >= TUCKER_ARENA_W - o.r) o.vx *= -1;
        if (o.y <= o.r || o.y >= TUCKER_ARENA_H - o.r) o.vy *= -1;
        if (Math.hypot(sim.soulX - o.x, sim.soulY - o.y) < o.r + 6) {
          damageSoul(sim, 10);
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        drawFrame(ctx, sim);
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.08 || sim.hp <= 0 || sim.elapsed >= sim.duration) {
        hudSyncAccum = 0;
        setBulletHud({
          hp: sim.hp,
          timeLeft: Math.max(0, sim.duration - sim.elapsed),
          timeStopped: sim.timeStopped,
          timeStopRemaining: sim.timeStopRemaining,
          soulMode: isBluePhase ? 'blue' : 'red',
        });
      }

      if (sim.hp <= 0 || sim.elapsed >= sim.duration) {
        const finalHp = sim.hp;
        const finalHits = sim.hitsTaken;
        simRef.current = null;
        if (finalHp > 0 && finalHits === 0) {
          unlockAchievement('unbroken_soul');
        }
        setState((prev) => completeTuckerBulletWave(prev, finalHp, finalHits));
        return;
      }

      raf = window.requestAnimationFrame(frame);
    };

    raf = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(raf);
  }, [
    isBlocked,
    state.phase,
    state.currentAttack,
    state.hp,
    state.speedScaleNextWave,
    state.extraIframeNextWave,
    state.firstHitShieldNextWave,
    triggerShake,
  ]);

  // Final Rush Punch Beatdown handler (click OR Spacebar)
  const triggerRushPunch = useCallback(
    (xPct?: number, yPct?: number) => {
      const prev = stateRef.current;
      if (prev.phase !== 'FINAL_RUSH') return;
      const px = xPct ?? 24 + ((prev.nextStampId * 29) % 52);
      const py = yPct ?? 22 + ((prev.nextStampId * 37) % 56);
      const next = applyTuckerRushHit(prev, px, py);
      stateRef.current = next;
      setState(next);
      triggerShake();

      if (next.phase === 'FINAL_RUSH') {
        const hasCry = triggerStandCryHit(prev.standId);
        if (!hasCry) {
          playSlash();
        }
      }
    },
    [triggerShake]
  );

  const handleOpenNextZipper = useCallback(() => {
    const prev = stateRef.current;
    if (prev.phase !== 'ZIPPER_FINISH') return;
    const next = openTuckerZipper(prev);
    stateRef.current = next;
    setState(next);
    playZipperRipSfx();
    triggerShake();
  }, [triggerShake]);

  // Global keyboard controls across phases
  useEffect(() => {
    if (isBlocked) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        keysRef.current.up = true;
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        keysRef.current.down = true;
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        keysRef.current.right = true;
      } else if (e.key === ' ') {
        keysRef.current.jump = true;
      }

      if (state.phase === 'BULLET_HELL') {
        if (
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === ' '
        ) {
          e.preventDefault();
        }
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (e.repeat) return;
        e.preventDefault();
        if (state.phase === 'ENEMY_DIALOGUE') {
          handleStartBulletWave();
        } else if (state.phase === 'FIGHT_BAR') {
          handleConfirmFightBar();
        } else if (state.phase === 'FINAL_RUSH') {
          triggerRushPunch();
        } else if (state.phase === 'ZIPPER_FINISH') {
          handleOpenNextZipper();
        } else if (state.phase === 'STAND_FATE') {
          playUiTick();
          if (!isArcadeMode) {
            onApplyReward({ guts: 2, charm: 1 });
          }
          onComplete();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        keysRef.current.up = false;
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        keysRef.current.down = false;
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        keysRef.current.right = false;
      } else if (e.key === ' ') {
        keysRef.current.jump = false;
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
    isArcadeMode,
    state.phase,
    handleStartBulletWave,
    handleConfirmFightBar,
    triggerRushPunch,
    handleOpenNextZipper,
    onApplyReward,
    onComplete,
  ]);

  const displayedHp = state.phase === 'BULLET_HELL' ? bulletHud.hp : state.hp;
  const hpPct = Math.max(0, Math.round((displayedHp / state.maxHp) * 100));
  const guardPct = Math.max(0, Math.round((state.guard / state.maxGuard) * 100));
  const rushPct = Math.max(
    0,
    Math.round((state.rushHp / state.rushMaxHp) * 100)
  );
  const currentGerScene = GER_DEATH_LOOP_SCENES[gerLoopIdx];

  const handleTouchPad = (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
    keysRef.current[dir] = active;
  };

  return (
    <div
      data-testid="tucker-undertale-battle"
      data-tucker-phase={state.phase}
      data-stand-id={state.standId}
      className={`min-h-screen pt-20 pb-8 px-3 sm:px-6 flex flex-col items-center justify-center transition-colors duration-200 ${
        bulletHud.timeStopped && state.phase === 'BULLET_HELL'
          ? 'bg-[#09081d]'
          : 'bg-[#08090e]'
      }`}
    >
      <div
        className={`w-full max-w-4xl border-2 p-4 sm:p-6 transition-colors duration-200 ${
          bulletHud.timeStopped && state.phase === 'BULLET_HELL'
            ? 'bg-[#0f102b] border-[#facc15] shadow-[10px_10px_0px_#4f46e5]'
            : 'bg-[#10121b] border-[#f8f6f0] shadow-[10px_10px_0px_#e11d48]'
        }`}
        style={{
          transform:
            shakeTick > 0
              ? `translate(${((shakeTick % 3) - 1) * 3}px, ${((shakeTick % 2) * 2 - 1) * 2}px)`
              : undefined,
        }}
      >
        {/* Top Enemy + Stand Encounter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-3 mb-4">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
              <span className="text-[#facc15] font-bold">
                SHOU TUCKER · THE WORLD
              </span>
              <span className="text-[#475569]">·</span>
              <span style={{ color: state.stand.accentColor }} className="font-bold">
                {state.stand.name}
              </span>
              {bulletHud.timeStopped && state.phase === 'BULLET_HELL' && (
                <>
                  <span className="text-[#475569]">·</span>
                  <span className="text-[#fde047] font-bold animate-pulse">
                    TOKI WO TOMARE! ({bulletHud.timeStopRemaining.toFixed(1)}s)
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
              {state.phase === 'FINAL_RUSH'
                ? `${state.stand.name} · Stand Beatdown Rush!`
                : state.phase === 'ZIPPER_FINISH'
                  ? 'Sticky Fingers · Unzip Him Into Pieces!'
                  : state.phase === 'STAND_FATE'
                    ? state.fate.headline
                    : 'Undertale Stand Showdown · Mt. Differential'}
            </h2>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">
                THE WORLD Guard
              </div>
              <div className="text-base font-extrabold text-[#facc15]">
                {guardPct}%
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">
                Julia Soul HP
              </div>
              <div
                className={`text-base font-extrabold ${
                  displayedHp <= 25 ? 'text-[#fb7185]' : 'text-[#4ade80]'
                }`}
              >
                {displayedHp} / {state.maxHp}
              </div>
            </div>
          </div>
        </div>

        {/* Shou Tucker & THE WORLD Stage Row (Visible in Battle Turns) */}
        {state.phase !== 'FINAL_RUSH' &&
          state.phase !== 'ZIPPER_FINISH' &&
          state.phase !== 'STAND_FATE' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4 mb-4">
              {/* Julia's Active Stand */}
              <div className="hidden md:flex items-center gap-3 p-3 bg-[#0a0c12] border border-[#334155]">
                <StandArtwork
                  standId={state.standId}
                  size="sm"
                  className="w-16 h-16 shrink-0"
                />
                <div className="min-w-0">
                  <div
                    className="font-display text-lg font-bold uppercase truncate"
                    style={{ color: state.stand.accentColor }}
                  >
                    {state.stand.name}
                  </div>
                  <div className="text-[11px] font-mono text-[#94a3b8]">
                    Turn {state.turnNumber} · {state.stand.arcana}
                  </div>
                </div>
              </div>

              {/* Center Boss Portrait + THE WORLD Stand */}
              <div className="flex items-center justify-center gap-3">
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 border-2 border-[#f8f6f0] bg-[#141720] overflow-hidden shadow-[5px_5px_0px_#facc15]">
                  <AssetImage
                    src={GAME_ASSETS.shouTucker}
                    alt="Shou Tucker"
                    className="w-full h-full object-cover object-top"
                  />
                  {bulletHud.timeStopped && state.phase === 'BULLET_HELL' && (
                    <div className="absolute inset-0 bg-[#4f46e5]/35 mix-blend-screen pointer-events-none" />
                  )}
                </div>
                <div className="w-24 h-24 sm:w-28 sm:h-28 border border-[#facc15]/60 bg-[#0d1018] p-1">
                  <StandArtwork
                    standId="the_world_sbr"
                    size="sm"
                    overdrive={bulletHud.timeStopped}
                    className="w-full h-full"
                  />
                </div>
              </div>

              {/* Boss Speech Bubble */}
              <div className="p-3 bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[4px_4px_0px_#facc15]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#b91c1c] mb-1">
                  Shou Tucker · THE WORLD
                </div>
                <p className="text-xs sm:text-sm font-medium leading-snug">
                  “{state.enemyTaunt}”
                </p>
              </div>
            </div>
          )}

        {/* Guard & HP Meters */}
        {state.phase !== 'FINAL_RUSH' &&
          state.phase !== 'ZIPPER_FINISH' &&
          state.phase !== 'STAND_FATE' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#cbd5e1]">
                  <span>JULIA SOUL HP</span>
                  <span className="tabular-nums font-bold">
                    {displayedHp}/{state.maxHp} ({hpPct}%)
                  </span>
                </div>
                <div className="h-3 bg-[#05060a] border border-[#334155] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      displayedHp <= 25 ? 'bg-[#e11d48]' : 'bg-[#facc15]'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#cbd5e1]">
                  <span>TUCKER TIME-STOP GUARD</span>
                  <span className="tabular-nums font-bold text-[#facc15]">
                    {guardPct}%
                  </span>
                </div>
                <div className="h-3 bg-[#05060a] border border-[#334155] overflow-hidden">
                  <div
                    className="h-full bg-[#38bdf8] transition-all duration-150"
                    style={{ width: `${guardPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}

        {/* ================= MAIN INTERACTIVE ARENA BOX ================= */}
        {state.phase === 'BULLET_HELL' && (
          <div className="flex flex-col items-center gap-3">
            {/* Time Stop Alert Strip */}
            <div className="w-full max-w-[440px] flex items-center justify-between px-3 py-1.5 bg-[#05060a] border border-[#334155] font-mono text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-bold ${
                  bulletHud.timeStopped
                    ? 'text-[#fde047]'
                    : bulletHud.soulMode === 'blue'
                      ? 'text-[#38bdf8]'
                      : 'text-[#fb7185]'
                }`}
              >
                {bulletHud.timeStopped ? (
                  <>
                    <Clock className="w-3.5 h-3.5 animate-spin" />
                    <span>TIME STOPPED! MOVE TO THE GREEN GAP!</span>
                  </>
                ) : bulletHud.soulMode === 'blue' ? (
                  <>
                    <Heart className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>BLUE SOUL · JUMP [W / ↑ / SPACE]</span>
                  </>
                ) : (
                  <>
                    <Heart className="w-3.5 h-3.5 text-[#ef4444]" />
                    <span>RED SOUL · DODGE [WASD / ARROWS]</span>
                  </>
                )}
              </span>
              <span className="tabular-nums text-[#e2e8f0] font-bold">
                {bulletHud.timeLeft.toFixed(1)}s
              </span>
            </div>

            <div
              className={`relative border-4 transition-colors duration-150 ${
                bulletHud.timeStopped
                  ? 'border-[#facc15] shadow-[0_0_24px_rgba(250,204,21,0.45)]'
                  : 'border-[#f8f6f0]'
              }`}
            >
              <canvas
                ref={canvasRef}
                data-testid="tucker-bullet-canvas"
                width={TUCKER_ARENA_W}
                height={TUCKER_ARENA_H}
                className="block w-[320px] h-[213px] sm:w-[440px] sm:h-[293px] bg-[#05060a]"
              />
            </div>

            {/* Mobile / Pointer Touch D-Pad */}
            <div className="flex sm:hidden items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onPointerDown={() => handleTouchPad('left', true)}
                onPointerUp={() => handleTouchPad('left', false)}
                onPointerLeave={() => handleTouchPad('left', false)}
                aria-label="Move Left"
                className="w-12 h-12 bg-[#141720] border border-[#475569] flex items-center justify-center text-[#f8f6f0] active:bg-[#e11d48]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => handleTouchPad('up', true)}
                  onPointerUp={() => handleTouchPad('up', false)}
                  onPointerLeave={() => handleTouchPad('up', false)}
                  aria-label="Move Up or Jump"
                  className="w-12 h-11 bg-[#141720] border border-[#475569] flex items-center justify-center text-[#f8f6f0] active:bg-[#e11d48]"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => handleTouchPad('down', true)}
                  onPointerUp={() => handleTouchPad('down', false)}
                  onPointerLeave={() => handleTouchPad('down', false)}
                  aria-label="Move Down"
                  className="w-12 h-11 bg-[#141720] border border-[#475569] flex items-center justify-center text-[#f8f6f0] active:bg-[#e11d48]"
                >
                  <ArrowDown className="w-5 h-5" />
                </button>
              </div>
              <button
                type="button"
                onPointerDown={() => handleTouchPad('right', true)}
                onPointerUp={() => handleTouchPad('right', false)}
                onPointerLeave={() => handleTouchPad('right', false)}
                aria-label="Move Right"
                className="w-12 h-12 bg-[#141720] border border-[#475569] flex items-center justify-center text-[#f8f6f0] active:bg-[#e11d48]"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {state.phase === 'ENEMY_DIALOGUE' && (
          <div className="border-4 border-[#f8f6f0] bg-[#05060a] p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase text-[#facc15]">
              <span>
                INCOMING WAVE · {TUCKER_ATTACK_META[state.currentAttack].title}
              </span>
              <span>
                Soul Mode: {TUCKER_ATTACK_META[state.currentAttack].soulMode.toUpperCase()}
              </span>
            </div>
            <p className="text-sm sm:text-base text-[#e2e8f0] leading-relaxed">
              * {state.statusLine}
            </p>
            <p className="font-mono text-xs text-[#38bdf8]">
              TIP: {TUCKER_ATTACK_META[state.currentAttack].hint}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="tucker-start-wave-btn"
                onClick={handleStartBulletWave}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
              >
                <span>Brace Soul & Dodge!</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {state.phase === 'FIGHT_BAR' && (
          <div className="border-4 border-[#f8f6f0] bg-[#05060a] p-5 sm:p-7 space-y-5">
            <div className="text-center space-y-1">
              <div className="font-mono text-xs uppercase tracking-widest text-[#facc15]">
                UNDERTALE STRIKE TIMING
              </div>
              <p className="text-sm text-[#e2e8f0]">
                Hit inside the center green zone to break Shou Tucker’s THE WORLD stamina faster!
              </p>
            </div>

            <div className="relative h-14 bg-[#11131a] border-2 border-[#475569] overflow-hidden">
              {/* Outer graze zones */}
              <div
                className="absolute inset-y-0 bg-[#1e293b]"
                style={{ left: '25%', width: '50%' }}
              />
              {/* Sweet center */}
              <div
                className="absolute inset-y-0 bg-[#22c55e]/45 border-x-2 border-[#4ade80]"
                style={{ left: '42%', width: '16%' }}
              />
              <div
                className="absolute inset-y-0 w-0.5 bg-[#f8fafc]/60"
                style={{ left: '50%' }}
              />
              {/* Moving Cursor */}
              <div
                className="absolute inset-y-0 w-2.5 bg-[#facc15] border border-[#0e1016] shadow-[0_0_12px_#facc15]"
                style={{
                  left: `${fightCursor}%`,
                  transform: 'translateX(-50%)',
                }}
              />
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                data-testid="tucker-fight-strike-btn"
                onClick={handleConfirmFightBar}
                className="inline-flex items-center gap-2 px-8 py-3 bg-[#f59e0b] hover:bg-[#d97706] border-2 border-[#f8f6f0] text-[#0e1016] font-display text-2xl font-extrabold uppercase tracking-wider cursor-pointer"
              >
                <Crosshair className="w-5 h-5" />
                <span>STRIKE! [Space]</span>
              </button>
            </div>
          </div>
        )}

        {state.phase === 'PLAYER_MENU' && (
          <div className="space-y-4">
            <div className="border-4 border-[#f8f6f0] bg-[#05060a] p-4 sm:p-5 min-h-[120px] flex flex-col justify-between gap-3">
              {subMenu === 'none' && (
                <div className="space-y-2">
                  <p className="text-sm sm:text-base text-[#f8f6f0] font-medium">
                    * {state.statusLine}
                  </p>
                  {mercyQuote && (
                    <p className="font-mono text-xs text-[#fb7185]">
                      * {mercyQuote}
                    </p>
                  )}
                </div>
              )}

              {subMenu === 'act' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'check' as TuckerActId,
                        title: 'Check',
                        desc: 'Inspect ATK/DEF & slow wave 10%',
                      },
                      {
                        id: 'expose' as TuckerActId,
                        title: 'Expose Chimera',
                        desc: 'House roasts him · -10% Guard & -16% speed',
                      },
                      {
                        id: 'guard_breather' as TuckerActId,
                        title: 'Stand Guard',
                        desc: '+14 HP & halve first hit next wave',
                      },
                    ] as const
                  ).map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      data-testid={`tucker-act-${act.id}`}
                      onClick={() => {
                        playUiTick();
                        setSubMenu('none');
                        setMercyQuote(null);
                        setState((prev) => applyTuckerAct(prev, act.id));
                      }}
                      className="p-3 text-left bg-[#141720] hover:bg-[#1e293b] border border-[#facc15]/70 cursor-pointer"
                    >
                      <div className="font-display text-lg font-bold uppercase text-[#facc15]">
                        * {act.title}
                      </div>
                      <div className="text-xs text-[#cbd5e1]">{act.desc}</div>
                    </button>
                  ))}
                </div>
              )}

              {subMenu === 'item' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {state.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.count <= 0}
                      data-testid={`tucker-item-${item.id}`}
                      onClick={() => {
                        playHeal();
                        setSubMenu('none');
                        setMercyQuote(null);
                        setState((prev) => applyTuckerItem(prev, item.id));
                      }}
                      className={`p-3 text-left border ${
                        item.count > 0
                          ? 'bg-[#141720] hover:bg-[#142923] border-[#4ade80] cursor-pointer'
                          : 'bg-[#0b0d14] border-[#334155] opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between font-display text-lg font-bold uppercase text-[#4ade80]">
                        <span>* {item.name}</span>
                        <span className="font-mono text-xs">x{item.count}</span>
                      </div>
                      <div className="text-xs text-[#cbd5e1]">{item.description}</div>
                    </button>
                  ))}
                </div>
              )}

              {subMenu !== 'none' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      playUiTick();
                      setSubMenu('none');
                    }}
                    className="px-3 py-1 bg-[#1e2433] border border-[#475569] font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              )}
            </div>

            {/* Classic 4 Undertale Command Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                data-testid="tucker-cmd-fight"
                onClick={() => {
                  playUiTick();
                  setSubMenu('none');
                  setMercyQuote(null);
                  setState((prev) => ({ ...prev, phase: 'FIGHT_BAR' }));
                }}
                className="py-3 px-4 bg-[#141720] hover:bg-[#f97316] hover:text-[#0e1016] border-2 border-[#f97316] text-[#f97316] font-display text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Swords className="w-5 h-5" />
                <span>FIGHT</span>
              </button>

              <button
                type="button"
                data-testid="tucker-cmd-act"
                onClick={() => {
                  playUiTick();
                  setMercyQuote(null);
                  setSubMenu((prev) => (prev === 'act' ? 'none' : 'act'));
                }}
                className="py-3 px-4 bg-[#141720] hover:bg-[#facc15] hover:text-[#0e1016] border-2 border-[#facc15] text-[#facc15] font-display text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>ACT</span>
              </button>

              <button
                type="button"
                data-testid="tucker-cmd-item"
                onClick={() => {
                  playUiTick();
                  setMercyQuote(null);
                  setSubMenu((prev) => (prev === 'item' ? 'none' : 'item'));
                }}
                className="py-3 px-4 bg-[#141720] hover:bg-[#4ade80] hover:text-[#0e1016] border-2 border-[#4ade80] text-[#4ade80] font-display text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Shield className="w-5 h-5" />
                <span>ITEM</span>
              </button>

              <button
                type="button"
                data-testid="tucker-cmd-mercy"
                onClick={() => {
                  playTuckerVoiceBlip();
                  setSubMenu('none');
                  setMercyQuote(
                    'Shou Tucker smirks: "Spare me? We’re going to make a wonderful chimera together!"'
                  );
                }}
                className="py-3 px-4 bg-[#141720] hover:bg-[#38bdf8] hover:text-[#0e1016] border-2 border-[#38bdf8] text-[#38bdf8] font-display text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Heart className="w-5 h-5" />
                <span>MERCY</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= FINAL STAND RUSH BEATDOWN (LONG MASH: CLICK OR SPACEBAR) ================= */}
        {state.phase === 'FINAL_RUSH' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-[#fde047] font-bold uppercase">
                  STAND RUSH FINISHER · CLICK TARGET OR MASH SPACEBAR!
                </span>
                <span className="tabular-nums font-bold text-[#f8f6f0]">
                  {state.rushHp.toLocaleString('en-US')} /{' '}
                  {state.rushMaxHp.toLocaleString('en-US')} HP · {state.rushHits} HITS
                </span>
              </div>
              <div className="h-4 bg-[#05060a] border border-[#334155] overflow-hidden">
                <div
                  className="h-full bg-[#e11d48] transition-all duration-75"
                  style={{ width: `${rushPct}%` }}
                />
              </div>
            </div>

            <div
              data-testid="tucker-rush-target"
              role="button"
              tabIndex={0}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const xPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
                const yPct = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
                triggerRushPunch(xPct, yPct);
              }}
              className="relative h-[330px] sm:h-[380px] border-4 border-[#facc15] bg-gradient-to-br from-[#160b14] via-[#121520] to-[#1f0c14] overflow-hidden select-none cursor-pointer flex items-center justify-center"
            >
              {/* Active Stand flanking left */}
              <div className="hidden sm:block w-36 h-36 opacity-90 pointer-events-none mr-6">
                <StandArtwork
                  standId={state.standId}
                  overdrive
                  size="lg"
                  className="w-full h-full"
                />
              </div>

              {/* Shou Tucker Portrait Being Pummeled */}
              <div className="relative w-48 h-56 sm:w-56 sm:h-64 border-4 border-[#f8f6f0] bg-[#141720] overflow-hidden shadow-[8px_8px_0px_#e11d48] pointer-events-none">
                <AssetImage
                  src={GAME_ASSETS.shouTucker}
                  alt="Shou Tucker taking Stand Rush punches"
                  className="w-full h-full object-cover object-top"
                />
                {/* Bruise / crack overlay growing with hits */}
                <div
                  className="absolute inset-0 bg-[#e11d48]"
                  style={{ opacity: Math.min(0.45, (1 - rushPct / 100) * 0.5) }}
                />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  {rushPct < 75 && (
                    <path
                      d="M50 48 L24 24 M50 48 L78 28 M50 48 L30 78"
                      stroke="#fde047"
                      strokeWidth="2.5"
                      fill="none"
                    />
                  )}
                  {rushPct < 40 && (
                    <path
                      d="M15 55 L50 48 L88 60 M52 12 L50 48 L48 92"
                      stroke="#f8fafc"
                      strokeWidth="3"
                      fill="none"
                    />
                  )}
                </svg>
              </div>

              {/* Flying Stand Punch Stamps */}
              {state.rushStamps.map((st) => (
                <div
                  key={st.id}
                  style={{
                    left: `${st.xPct}%`,
                    top: `${st.yPct}%`,
                    transform: `translate(-50%, -50%) rotate(${st.rotationDeg}deg)`,
                  }}
                  className="absolute pointer-events-none px-2 py-0.5 bg-[#0e1016]/90 border-2 border-[#facc15] font-display text-base sm:text-lg font-extrabold uppercase text-[#fde047] shadow-[3px_3px_0px_#e11d48] whitespace-nowrap"
                >
                  {st.label}
                </div>
              ))}

              <div className="absolute bottom-3 inset-x-3 text-center pointer-events-none">
                <span className="inline-block px-4 py-1.5 bg-[#0e1016]/90 border border-[#facc15] font-mono text-xs uppercase text-[#fde047]">
                  {state.standId === 'sticky_fingers'
                    ? 'PUNCH BARRAGE (ARI ARI ARI!) — ZIPPERS COME NEXT! · Click or Mash [Space]'
                    : `UNLEASH ${state.stand.battleCry} · Click Rapidly or Mash [Space]`}
                </span>
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                data-testid="tucker-rush-mash-btn"
                onClick={() => triggerRushPunch()}
                className="inline-flex items-center gap-2 px-8 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0] cursor-pointer shadow-[4px_4px_0px_#facc15]"
              >
                <Hammer className="w-6 h-6" />
                <span>PUNCH! ({state.fate.rushToken}) [Click / Space]</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= STICKY FINGERS INTERACTIVE ZIPPER SPLIT ================= */}
        {state.phase === 'ZIPPER_FINISH' && (
          <div className="space-y-4">
            <p className="font-mono text-xs sm:text-sm text-[#60a5fa] text-center">
              * {state.statusLine} ({state.zippersOpened} / {state.zippersTotal} ZIPPERS OPENED)
            </p>

            <div
              data-testid="tucker-zipper-stage"
              className="relative h-[340px] sm:h-[380px] border-4 border-[#60a5fa] bg-[#070b14] flex flex-col items-center justify-center p-4 overflow-hidden"
            >
              {/* Tucker Portrait Split Into Pieces as Zippers Open */}
              <div className="relative w-52 h-60 sm:w-60 sm:h-64">
                {[0, 1, 2, 3].map((sliceIdx) => {
                  const topPct = sliceIdx * 25;
                  const isSeparated = sliceIdx < state.zippersOpened;
                  const offsetX = isSeparated
                    ? sliceIdx % 2 === 0
                      ? -26
                      : 28
                    : 0;
                  const rot = isSeparated ? (sliceIdx % 2 === 0 ? -7 : 8) : 0;
                  return (
                    <div
                      key={sliceIdx}
                      className="absolute inset-x-0 overflow-hidden border-x-2 border-[#f8f6f0] transition-transform duration-300"
                      style={{
                        top: `${topPct}%`,
                        height: '25%',
                        transform: `translateX(${offsetX}px) rotate(${rot}deg)`,
                      }}
                    >
                      <img
                        src={GAME_ASSETS.shouTucker}
                        alt="Shou Tucker unzipped slice"
                        referrerPolicy="no-referrer"
                        className="w-full h-[400%] object-cover object-top"
                        style={{
                          transform: `translateY(-${sliceIdx * 25}%)`,
                        }}
                      />
                    </div>
                  );
                })}

                {/* Glowing Zipper Seams */}
                {[0, 1, 2, 3].map((zipIdx) => {
                  const opened = zipIdx < state.zippersOpened;
                  return (
                    <button
                      key={zipIdx}
                      type="button"
                      disabled={opened}
                      data-testid={`tucker-zipper-${zipIdx}`}
                      onClick={handleOpenNextZipper}
                      style={{ top: `${12 + zipIdx * 23}%` }}
                      className={`absolute inset-x-[-18px] h-7 flex items-center justify-between px-3 border-2 transition-all cursor-pointer ${
                        opened
                          ? 'opacity-30 border-dashed border-[#38bdf8] bg-[#0c4a6e]/40 cursor-default'
                          : 'border-[#fde047] bg-[#1e3a8a]/90 hover:bg-[#2563eb] shadow-[0_0_14px_rgba(96,165,250,0.75)]'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-[#fde047]">
                        {opened ? 'UNZIPPED' : `ZIPPER #${zipIdx + 1}`}
                      </span>
                      <Scissors className="w-4 h-4 text-[#fde047]" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                data-testid="tucker-open-zipper-btn"
                onClick={handleOpenNextZipper}
                className="inline-flex items-center gap-2 px-7 py-3 bg-[#2563eb] hover:bg-[#1d4ed8] border-2 border-[#fde047] font-display text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
              >
                <Scissors className="w-5 h-5 text-[#fde047]" />
                <span>
                  OPEN ZIPPER ({state.zippersOpened}/{state.zippersTotal}) [Click / Space]
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ================= STAND-SPECIFIC FATE FINALE ================= */}
        {state.phase === 'STAND_FATE' && (
          <div
            data-testid="tucker-stand-fate"
            data-fate-kind={state.fate.fateKind}
            className="space-y-5"
          >
            <div
              className="border-2 p-5 sm:p-6 bg-[#07090f] grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 items-center"
              style={{ borderColor: state.fate.accentColor }}
            >
              {/* Custom Fate Visual Panel */}
              <div className="relative h-60 border-2 border-[#f8f6f0] bg-[#10131e] overflow-hidden flex items-center justify-center">
                {state.fate.fateKind === 'sticky_zippers' && (
                  <div className="relative w-44 h-52">
                    {[0, 1, 2, 3].map((sliceIdx) => (
                      <div
                        key={sliceIdx}
                        className="absolute inset-x-0 overflow-hidden border border-[#60a5fa]"
                        style={{
                          top: `${sliceIdx * 25}%`,
                          height: '23%',
                          transform: `translateX(${sliceIdx % 2 === 0 ? -24 : 26}px) rotate(${sliceIdx % 2 === 0 ? -9 : 9}deg)`,
                        }}
                      >
                        <img
                          src={GAME_ASSETS.shouTucker}
                          alt="Shou Tucker split into pieces"
                          referrerPolicy="no-referrer"
                          className="w-full h-[400%] object-cover object-top"
                          style={{
                            transform: `translateY(-${sliceIdx * 25}%)`,
                          }}
                        />
                      </div>
                    ))}
                    <div className="absolute bottom-1 inset-x-0 text-center font-display text-lg font-extrabold text-[#60a5fa] bg-[#07090f]/85">
                      ARRIVEDERCI!!
                    </div>
                  </div>
                )}

                {state.fate.fateKind === 'ger_infinite_death' && (
                  <div className="w-full h-full p-3 flex flex-col justify-between bg-gradient-to-br from-[#2e1065] via-[#090b12] to-[#451a03]">
                    <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[#fbbf24]">
                      <span>DEATH #{currentGerScene.num}</span>
                      <span>LOOP #{gerTotalDeaths} → ∞</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-16 h-20 border border-[#fbbf24] overflow-hidden shrink-0 animate-hit-shake">
                        <AssetImage
                          src={GAME_ASSETS.shouTucker}
                          alt="Shou Tucker Diavolo death loop"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="text-left space-y-1">
                        <div className="font-display text-base font-extrabold uppercase text-[#fde047]">
                          {currentGerScene.title}
                        </div>
                        <p className="text-[11px] text-[#f8f6f0] italic leading-tight">
                          {currentGerScene.quote}
                        </p>
                      </div>
                    </div>
                    <div className="font-mono text-[10px] text-[#cbd5e1] border-t border-[#fbbf24]/30 pt-1.5">
                      {currentGerScene.cause}
                    </div>
                  </div>
                )}

                {state.fate.fateKind === 'tusk_infinite_rotation' && (
                  <div className="relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#3b0764] via-[#120b18] to-[#831843]">
                    {/* Golden Ratio Spinning Vortex */}
                    <div
                      className="w-40 h-40 rounded-full border-4 border-dashed border-[#facc15] flex items-center justify-center animate-spin"
                      style={{ animationDuration: '2.2s' }}
                    >
                      <div className="w-24 h-24 rounded-full border-2 border-[#ec4899] overflow-hidden">
                        <AssetImage
                          src={GAME_ASSETS.shouTucker}
                          alt="Shou Tucker trapped in Tusk Act 4 Infinite Spin"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    </div>
                    <div className="absolute bottom-1.5 inset-x-2 text-center bg-[#07090f]/90 border border-[#ec4899] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f9a8d4]">
                      SPINNING IN PLACE FOREVER (FUNNY VALENTINE FATE)
                    </div>
                  </div>
                )}

                {state.fate.fateKind !== 'sticky_zippers' &&
                  state.fate.fateKind !== 'ger_infinite_death' &&
                  state.fate.fateKind !== 'tusk_infinite_rotation' && (
                    <div className="relative w-full h-full flex flex-col items-center justify-center">
                      <AssetImage
                        src={GAME_ASSETS.shouTucker}
                        alt="Defeated Shou Tucker"
                        className={`w-full h-full object-cover object-top ${
                          state.fate.fateKind === 'crazy_diamond_angelo'
                            ? 'grayscale contrast-150'
                            : state.fate.fateKind === 'magicians_red_ash'
                              ? 'brightness-50 sepia'
                              : state.fate.fateKind === 'scary_monsters_amber'
                                ? 'sepia saturate-200'
                                : state.fate.fateKind === 'ball_breaker_age'
                                  ? 'grayscale sepia'
                                  : ''
                        }`}
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: `linear-gradient(to top, rgba(7,9,15,0.92), transparent 55%)`,
                        }}
                      />
                      <div
                        className="absolute bottom-2 inset-x-2 text-center font-display text-lg font-extrabold uppercase tracking-wider"
                        style={{ color: state.fate.accentColor }}
                      >
                        {state.fate.rushToken} DEFEATED!
                      </div>
                    </div>
                  )}
              </div>

              {/* Fate Narrative + Dr. House Quip */}
              <div className="space-y-3">
                <div
                  className="font-mono text-xs font-bold uppercase tracking-widest"
                  style={{ color: state.fate.accentColor }}
                >
                  {state.fate.battleCry}
                </div>
                <p className="text-sm sm:text-base text-[#f8f6f0] leading-relaxed">
                  {state.fate.epilogue}
                </p>
                <div className="p-3 bg-[#141720] border border-[#334155] text-xs sm:text-sm text-[#fde047]">
                  {state.fate.houseQuip}
                </div>
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    data-testid="tucker-fate-continue"
                    onClick={() => {
                      playUiTick();
                      if (!isArcadeMode) {
                        onApplyReward({ guts: 2, charm: 1 });
                      }
                      onComplete();
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                  >
                    <span>
                      {isArcadeMode ? 'Return to Title' : 'Proceed to Summit Basecamp'}
                    </span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= DEFEAT / INSTANT RETRY ================= */}
        {state.phase === 'DEFEAT' && (
          <div
            data-testid="tucker-defeat-panel"
            className="border-4 border-[#e11d48] bg-[#07090f] p-6 text-center space-y-4"
          >
            <div className="font-mono text-xs uppercase tracking-widest text-[#fb7185]">
              DETERMINATION SHATTERED · THE WORLD
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#f8f6f0]">
              “Stay determined, Julia!”
            </h3>
            <p className="text-sm text-[#cbd5e1] max-w-lg mx-auto">
              Shou Tucker caught you inside stopped time—but Dr. House grabs the defibrillator. Hop right back in and watch for the glowing green GAP when time freezes!
            </p>
            <button
              type="button"
              data-testid="tucker-retry-btn"
              onClick={() => {
                playUiTick();
                simRef.current = null;
                setState(createTuckerBattleState(standId));
                setSubMenu('none');
                setMercyQuote(null);
              }}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
            >
              <RefreshCw className="w-5 h-5" />
              <span>Retry Shou Tucker Battle</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
