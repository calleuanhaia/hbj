import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Flag,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import {
  getAudioMuted,
  playAllOutAttack,
  playCorpseCollect,
  playHorseJump,
  playLevelUp,
  playObstacleCrash,
  playSprintBoost,
  playUiTick,
} from '../game/audio';
import { getStandDefinition } from '../game/combatEngine';
import {
  CORPSE_FRAGMENT_SPECS,
  createInitialHorseRaceState,
  getHorseRaceReward,
  HorseRaceReward,
  HorseRaceState,
  RaceLane,
  resolveHorseRacePlacement,
  setHorseLane,
  shiftHorseLane,
  stepHorseRace,
  TOTAL_CORPSE_FRAGMENTS,
  triggerHorseJump,
} from '../game/horseRaceEngine';
import {
  createTrackSynth,
  IlVentoSynthController,
  preloadTrackAudio,
} from '../game/ilVentoDoro';
import { StandId } from '../game/types';

interface HorseRaceMinigameProps {
  standId: StandId;
  hasSteelBall?: boolean;
  isBlocked: boolean;
  onComplete: (reward: HorseRaceReward) => void;
}

type RacePhase = 'ready' | 'playing' | 'summary';

const CANVAS_W = 760;
const CANVAS_H = 380;
const TRACK_TOP = 112;
const LANE_H = 78;
const PLAYER_SCREEN_X = 165;
const PX_PER_UNIT = 4.4;

function getLaneCenterY(laneVal: number): number {
  return TRACK_TOP + laneVal * LANE_H + LANE_H / 2;
}

function drawHorseSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  jumpPx: number,
  gallopPhase: number,
  coatColor: string,
  saddleColor: string,
  riderColor: string,
  isSprinting: boolean,
  blinkHide: boolean
) {
  // Ground shadow
  const shadowScale = Math.max(0.45, 1 - jumpPx / 120);
  ctx.save();
  ctx.fillStyle = 'rgba(11, 13, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, baseY + 18, 28 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (blinkHide) return;

  const y = baseY - jumpPx;
  ctx.save();
  ctx.translate(x, y);

  // Sprint Golden Spin wind streaks behind horse
  if (isSprinting) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const ly = -14 + i * 11;
      const offset = ((gallopPhase * 12 + i * 9) % 24);
      ctx.beginPath();
      ctx.moveTo(-36 - offset, ly);
      ctx.lineTo(-56 - offset, ly);
      ctx.stroke();
    }
  }

  // Animated galloping legs
  const legSwing = Math.sin(gallopPhase) * 9;
  ctx.strokeStyle = coatColor;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  // Back legs
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-18 - legSwing, 20);
  ctx.moveTo(-8, 4);
  ctx.lineTo(-8 + legSwing * 0.7, 20);
  // Front legs
  ctx.moveTo(14, 4);
  ctx.lineTo(18 + legSwing, 20);
  ctx.moveTo(10, 4);
  ctx.lineTo(10 - legSwing * 0.7, 20);
  ctx.stroke();

  // Flowing tail
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.quadraticCurveTo(-36, -6 + Math.sin(gallopPhase * 1.4) * 5, -38, 4);
  ctx.stroke();

  // Horse body
  ctx.fillStyle = coatColor;
  ctx.strokeStyle = '#0e1016';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-24, -12, 46, 20, 9);
  ctx.fill();
  ctx.stroke();

  // Neck & Head
  ctx.beginPath();
  ctx.moveTo(12, -10);
  ctx.lineTo(24, -24);
  ctx.lineTo(36, -18);
  ctx.lineTo(32, -9);
  ctx.lineTo(20, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Saddle blanket
  ctx.fillStyle = saddleColor;
  ctx.fillRect(-10, -13, 18, 12);

  // Rider torso & cap
  ctx.fillStyle = riderColor;
  ctx.beginPath();
  ctx.roundRect(-7, -28, 13, 17, 4);
  ctx.fill();
  ctx.stroke();

  // Rider head
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(1, -33, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flowing scarf
  ctx.strokeStyle = saddleColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(-18, -28 + Math.sin(gallopPhase) * 3);
  ctx.stroke();

  ctx.restore();
}

export function HorseRaceMinigame({
  standId,
  hasSteelBall = false,
  isBlocked,
  onComplete,
}: HorseRaceMinigameProps) {
  const stand = getStandDefinition(standId);
  const canEvolveCorpse = standId === 'tusk' || standId === 'd4c';

  const [phase, setPhase] = useState<RacePhase>('ready');
  const [hudCollectedIds, setHudCollectedIds] = useState<string[]>([]);
  const [hudProgress, setHudProgress] = useState(0);
  const [hudStamina, setHudStamina] = useState(100);
  const [hudPlacement, setHudPlacement] = useState<1 | 2 | 3 | 4>(1);
  const [hudLane, setHudLane] = useState<RaceLane>(1);
  const [isSprintActive, setIsSprintActive] = useState(false);
  const [finalReward, setFinalReward] = useState<HorseRaceReward | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<RacePhase>('ready');
  const isBlockedRef = useRef(isBlocked);
  const raceRef = useRef<HorseRaceState>(createInitialHorseRaceState(hasSteelBall));
  const sprintHeldRef = useRef(false);
  const synthRef = useRef<IlVentoSynthController | null>(null);
  const bannerRef = useRef<{ text: string; color: string; timer: number }>({
    text: '',
    color: '#facc15',
    timer: 0,
  });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    isBlockedRef.current = isBlocked;
    if (phaseRef.current === 'playing') {
      if (isBlocked) {
        synthRef.current?.pause();
      } else {
        synthRef.current?.resume();
      }
    }
  }, [isBlocked]);

  useEffect(() => {
    if (hasSteelBall) {
      void preloadTrackAudio('dance_sbr');
    }
    return () => {
      synthRef.current?.dispose();
      synthRef.current = null;
    };
  }, [hasSteelBall]);

  const finishRace = useCallback(
    (skipped = false) => {
      synthRef.current?.dispose();
      synthRef.current = null;
      sprintHeldRef.current = false;
      setIsSprintActive(false);

      const snapshot = raceRef.current;
      const collectedCount = skipped
        ? 0
        : snapshot.fragments.filter((f) => f.collected).length;
      const placement = skipped ? 4 : resolveHorseRacePlacement(snapshot);
      const reward = getHorseRaceReward(standId, collectedCount, placement);

      if (reward.evolvedStandId) {
        playAllOutAttack();
        playLevelUp();
      } else {
        playLevelUp();
      }
      setFinalReward(reward);
      setPhase('summary');
    },
    [standId]
  );

  const startRace = useCallback(async () => {
    synthRef.current?.dispose();
    const fresh = createInitialHorseRaceState(hasSteelBall);
    raceRef.current = fresh;
    sprintHeldRef.current = false;
    bannerRef.current = {
      text: 'STEEL BALL RUN · START!!',
      color: '#facc15',
      timer: 1.4,
    };

    setHudCollectedIds([]);
    setHudProgress(0);
    setHudStamina(100);
    setHudPlacement(1);
    setHudLane(1);
    setIsSprintActive(false);
    setFinalReward(null);
    setPhase('playing');
    playUiTick();

    if (hasSteelBall) {
      const synth = createTrackSynth('dance_sbr');
      synthRef.current = synth;
      await synth.start();
    }
  }, [hasSteelBall]);

  const handleMoveLane = useCallback((delta: -1 | 1) => {
    if (phaseRef.current !== 'playing' || isBlockedRef.current) return;
    const updated = shiftHorseLane(raceRef.current, delta);
    if (updated.lane !== raceRef.current.lane) {
      playUiTick();
    }
    raceRef.current = updated;
    setHudLane(updated.lane);
  }, []);

  const handleSelectLane = useCallback((lane: RaceLane) => {
    if (phaseRef.current !== 'playing' || isBlockedRef.current) return;
    const updated = setHorseLane(raceRef.current, lane);
    if (updated.lane !== raceRef.current.lane) {
      playUiTick();
    }
    raceRef.current = updated;
    setHudLane(updated.lane);
  }, []);

  const handleJump = useCallback(() => {
    if (phaseRef.current !== 'playing' || isBlockedRef.current) return;
    const { nextState, jumped } = triggerHorseJump(raceRef.current);
    raceRef.current = nextState;
    if (jumped) {
      playHorseJump();
    }
  }, []);

  const setSprint = useCallback((active: boolean) => {
    if (active && !sprintHeldRef.current && phaseRef.current === 'playing') {
      playSprintBoost();
    }
    sprintHeldRef.current = active;
    setIsSprintActive(active);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedRef.current) return;

      if (phaseRef.current === 'ready') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          void startRace();
        }
        return;
      }

      if (phaseRef.current !== 'playing') return;

      const lower = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || lower === 'w') {
        e.preventDefault();
        handleMoveLane(-1);
      } else if (e.key === 'ArrowDown' || lower === 's') {
        e.preventDefault();
        handleMoveLane(1);
      } else if (e.key === ' ') {
        e.preventDefault();
        handleJump();
      } else if (e.key === 'ArrowRight' || lower === 'd') {
        e.preventDefault();
        setSprint(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const lower = e.key.toLowerCase();
      if (e.key === 'ArrowRight' || lower === 'd') {
        setSprint(false);
      }
    };

    const onBlur = () => {
      setSprint(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleJump, handleMoveLane, setSprint, startRace]);

  // 60Hz Canvas simulation & rendering loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      synthRef.current?.syncMute(getAudioMuted());

      if (phaseRef.current === 'playing' && !isBlockedRef.current) {
        const result = stepHorseRace(raceRef.current, dt, sprintHeldRef.current);
        raceRef.current = result.nextState;

        if (result.collectedFragments.length > 0) {
          playCorpseCollect();
          const latest = result.collectedFragments[result.collectedFragments.length - 1];
          const totalNow = result.nextState.fragments.filter((f) => f.collected).length;
          bannerRef.current = {
            text:
              totalNow === TOTAL_CORPSE_FRAGMENTS
                ? 'ALL 7 SAINT’S CORPSE PARTS!!'
                : `+CORPSE PART (${totalNow}/7): ${latest.name.toUpperCase()}!`,
            color: totalNow === TOTAL_CORPSE_FRAGMENTS ? '#ec4899' : '#facc15',
            timer: 1.35,
          };
          setHudCollectedIds(
            result.nextState.fragments.filter((f) => f.collected).map((f) => f.id)
          );
        } else if (result.hitObstacle) {
          playObstacleCrash();
          bannerRef.current = {
            text: 'HOOF STUMBLE! JUMP WITH [SPACE]!',
            color: '#fb7185',
            timer: 0.9,
          };
        }

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08 || result.justFinished) {
          hudSyncAccum = 0;
          setHudProgress(
            Math.round((result.nextState.distance / result.nextState.finishDistance) * 100)
          );
          setHudStamina(Math.round(result.nextState.stamina));
          setHudPlacement(resolveHorseRacePlacement(result.nextState));
        }

        if (result.justFinished) {
          finishRace(false);
        }
      }

      if (bannerRef.current.timer > 0) {
        bannerRef.current.timer = Math.max(0, bannerRef.current.timer - dt);
      }

      // Render Track Canvas
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const state = raceRef.current;
        const d = state.distance;

        // Sky & Snowy/Alpine Steel Ball Run Sunset Gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, TRACK_TOP);
        skyGrad.addColorStop(0, '#0f172a');
        skyGrad.addColorStop(0.65, '#31102f');
        skyGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, CANVAS_W, TRACK_TOP);

        // Distant Mt. Differential silhouettes
        ctx.fillStyle = '#1e1b2e';
        for (let i = -1; i < 6; i += 1) {
          const mx = ((i * 190 - d * 0.45) % (190 * 6)) - 60;
          ctx.beginPath();
          ctx.moveTo(mx, TRACK_TOP);
          ctx.lineTo(mx + 95, 22);
          ctx.lineTo(mx + 190, TRACK_TOP);
          ctx.closePath();
          ctx.fill();
          // Snow caps
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(mx + 68, 48);
          ctx.lineTo(mx + 95, 22);
          ctx.lineTo(mx + 122, 48);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1e1b2e';
        }

        // Dirt & Snow Track Floor
        ctx.fillStyle = '#291d16';
        ctx.fillRect(0, TRACK_TOP, CANVAS_W, CANVAS_H - TRACK_TOP);

        // 3 Equestrian Lanes
        for (let lane = 0; lane < 3; lane += 1) {
          const ly = TRACK_TOP + lane * LANE_H;
          ctx.fillStyle = lane % 2 === 0 ? '#36261d' : '#2e2018';
          ctx.fillRect(0, ly, CANVAS_W, LANE_H);

          // Lane divider dashes
          if (lane > 0) {
            ctx.strokeStyle = 'rgba(248, 246, 240, 0.25)';
            ctx.lineWidth = 2;
            ctx.setLineDash([18, 16]);
            ctx.lineDashOffset = (d * PX_PER_UNIT) % 34;
            ctx.beginPath();
            ctx.moveTo(0, ly);
            ctx.lineTo(CANVAS_W, ly);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        // Top wooden fence scrolling posts
        ctx.fillStyle = '#92400e';
        ctx.fillRect(0, TRACK_TOP - 8, CANVAS_W, 5);
        for (let i = 0; i < 12; i += 1) {
          const postX = ((i * 80 - (d * PX_PER_UNIT) % 80) + CANVAS_W) % (80 * 12) - 40;
          ctx.fillStyle = '#78350f';
          ctx.fillRect(postX, TRACK_TOP - 14, 6, 16);
        }

        // Finish Line Checkered Gate
        const finishScreenX =
          PLAYER_SCREEN_X + (state.finishDistance - d) * PX_PER_UNIT;
        if (finishScreenX > -40 && finishScreenX < CANVAS_W + 60) {
          for (let row = 0; row < 14; row += 1) {
            ctx.fillStyle = row % 2 === 0 ? '#f8f6f0' : '#0e1016';
            ctx.fillRect(finishScreenX, TRACK_TOP + row * 18, 12, 18);
            ctx.fillStyle = row % 2 === 1 ? '#f8f6f0' : '#0e1016';
            ctx.fillRect(finishScreenX + 12, TRACK_TOP + row * 18, 12, 18);
          }
          ctx.fillStyle = '#e11d48';
          ctx.fillRect(finishScreenX - 18, TRACK_TOP - 32, 60, 24);
          ctx.fillStyle = '#f8f6f0';
          ctx.font = 'bold 13px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('GOAL!', finishScreenX + 12, TRACK_TOP - 15);
        }

        // Draw Obstacles
        for (const obs of state.obstacles) {
          const ox = PLAYER_SCREEN_X + (obs.distance - d) * PX_PER_UNIT;
          if (ox < -50 || ox > CANVAS_W + 50) continue;
          const oy = getLaneCenterY(obs.lane);

          ctx.save();
          ctx.translate(ox, oy);
          if (obs.hit) ctx.globalAlpha = 0.35;

          if (obs.kind === 'hurdle') {
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 3;
            ctx.fillRect(-10, -18, 20, 32);
            ctx.strokeRect(-10, -18, 20, 32);
            ctx.fillStyle = '#e11d48';
            ctx.fillRect(-10, -4, 20, 8);
          } else if (obs.kind === 'rock') {
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-18, 14);
            ctx.lineTo(-12, -12);
            ctx.lineTo(8, -16);
            ctx.lineTo(20, 14);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#0e1016';
            ctx.lineWidth = 2;
            ctx.fillRect(-14, -12, 28, 24);
            ctx.strokeRect(-14, -12, 28, 24);
            ctx.strokeStyle = '#f59e0b';
            ctx.beginPath();
            ctx.moveTo(-14, -12);
            ctx.lineTo(14, 12);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Draw Rival Riders
        for (const rival of state.rivals) {
          const rx = PLAYER_SCREEN_X + (rival.distance - d) * PX_PER_UNIT;
          if (rx < -70 || rx > CANVAS_W + 70) continue;
          const ry = getLaneCenterY(rival.lane);
          drawHorseSprite(
            ctx,
            rx,
            ry,
            0,
            rival.distance * 0.28,
            '#78716c',
            rival.color,
            rival.color,
            false,
            false
          );
          ctx.fillStyle = '#f8f6f0';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(rival.name.split(' ')[0], rx, ry - 44);
        }

        // Draw Golden Saint's Corpse Fragments
        for (const frag of state.fragments) {
          if (frag.collected) continue;
          const fx = PLAYER_SCREEN_X + (frag.distance - d) * PX_PER_UNIT;
          if (fx < -50 || fx > CANVAS_W + 50) continue;
          const fy = getLaneCenterY(frag.lane) + Math.sin(now * 0.007 + frag.distance) * 5;

          ctx.save();
          ctx.translate(fx, fy);

          // Radiant aura
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
          glow.addColorStop(0, 'rgba(250, 204, 21, 0.95)');
          glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.35)');
          glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();

          // Sacred Star/Cross Relic
          ctx.rotate(now * 0.0025);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let p = 0; p < 8; p += 1) {
            const r = p % 2 === 0 ? 14 : 6;
            const a = (p * Math.PI) / 4;
            if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.rotate(-now * 0.0025);
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(frag.partLabel, 0, -20);
          ctx.restore();
        }

        // Draw Julia's Horse (Slow Dancer)
        const playerY = getLaneCenterY(state.laneVisualY);
        const jumpPx = state.jumpHeight * 75;
        const blinkHide =
          state.invulnTimer > 0 && Math.floor(state.invulnTimer * 16) % 2 === 0;
        drawHorseSprite(
          ctx,
          PLAYER_SCREEN_X,
          playerY,
          jumpPx,
          d * 0.3,
          '#e2e8f0',
          '#38bdf8',
          '#e11d48',
          state.isSprinting,
          blinkHide
        );

        // Live In-Canvas Banner Callout
        if (bannerRef.current.timer > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, bannerRef.current.timer * 2.2);
          ctx.fillStyle = 'rgba(14, 16, 22, 0.85)';
          ctx.fillRect(CANVAS_W / 2 - 210, 18, 420, 36);
          ctx.strokeStyle = bannerRef.current.color;
          ctx.lineWidth = 2;
          ctx.strokeRect(CANVAS_W / 2 - 210, 18, 420, 36);
          ctx.fillStyle = bannerRef.current.color;
          ctx.font = 'bold 20px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bannerRef.current.text, CANVAS_W / 2, 36);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [finishRace]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || isBlocked) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickY = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    if (clickY >= TRACK_TOP) {
      const clickedLane = Math.min(
        2,
        Math.max(0, Math.floor((clickY - TRACK_TOP) / LANE_H))
      ) as RaceLane;
      if (clickedLane === hudLane) {
        handleJump();
      } else {
        handleSelectLane(clickedLane);
      }
    } else {
      handleJump();
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-3 sm:px-6 flex flex-col justify-center">
      <div className="relative z-10 max-w-5xl w-full mx-auto flex flex-col gap-3">
        {/* Top Race Telemetry Strip */}
        <div className="bg-[#141720] border-2 border-[#f59e0b] px-4 py-2.5 shadow-[4px_4px_0px_#e11d48] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-[#e11d48] border border-[#f8f6f0] flex items-center justify-center shrink-0">
              <Flag className="w-5 h-5 text-[#f8f6f0]" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-[#f8f6f0] truncate">
                Steel Ball Run · Saint’s Corpse Horse Race
              </h1>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#facc15]">
                Stand: {stand.name} ·{' '}
                {canEvolveCorpse
                  ? 'Collect all 7 Corpse parts for Secret Evolution!'
                  : 'Collect all 7 Corpse parts for S-Rank Bonus!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 font-mono tabular-nums text-sm">
            <div>
              <span className="text-[10px] uppercase text-[#94a3b8] block">Corpse Parts</span>
              <span
                data-testid="race-corpse-count"
                className="font-display text-xl font-bold text-[#facc15]"
              >
                {hudCollectedIds.length} / {TOTAL_CORPSE_FRAGMENTS}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[#94a3b8] block">Place</span>
              <span className="font-display text-xl font-bold text-[#38bdf8]">
                {hudPlacement}
                {hudPlacement === 1
                  ? 'st'
                  : hudPlacement === 2
                    ? 'nd'
                    : hudPlacement === 3
                      ? 'rd'
                      : 'th'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[#94a3b8] block">Progress</span>
              <span className="font-display text-xl font-bold text-[#f8f6f0]">
                {hudProgress}%
              </span>
            </div>
            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => finishRace(true)}
                className="px-2.5 py-1 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] text-xs font-mono uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
              >
                Skip
              </button>
            )}
          </div>
        </div>

        {/* Distance & Stamina Progress Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="bg-[#141720] border border-[#334155] px-3 py-1.5 flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase text-[#94a3b8] shrink-0">
              Goal
            </span>
            <div className="flex-1 h-2 bg-[#0e1016] border border-[#334155]">
              <div
                className="h-full bg-[#facc15] transition-all duration-100"
                style={{ width: `${hudProgress}%` }}
              />
            </div>
          </div>
          <div className="bg-[#141720] border border-[#334155] px-3 py-1.5 flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase text-[#94a3b8] shrink-0">
              Gallop Stamina
            </span>
            <div className="flex-1 h-2 bg-[#0e1016] border border-[#334155]">
              <div
                className="h-full bg-[#38bdf8] transition-all duration-100"
                style={{ width: `${hudStamina}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Horse Race Canvas */}
        <div className="relative w-full border-2 border-[#f59e0b] bg-[#0b0d14] shadow-[8px_8px_0px_#e11d48] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onClick={handleCanvasClick}
            data-testid="horse-race-canvas"
            className="block w-full h-auto max-h-[54vh] object-contain cursor-pointer"
          />

          {/* Ready Pre-Start Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 z-20 bg-[#0b0d14]/88 flex items-center justify-center p-4">
              <div className="max-w-xl w-full bg-[#141720] border-2 border-[#f8f6f0] shadow-[6px_6px_0px_#f59e0b] p-5 sm:p-6 text-center">
                <p className="font-mono text-xs uppercase tracking-widest text-[#facc15]">
                  Mt. Differential Stage · Part 7 Horse Race
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wider text-[#f8f6f0] mt-1">
                  Hunt the 7 Saint’s Corpse Parts!
                </h2>
                <p className="mt-2 text-sm text-[#cbd5e1] leading-relaxed">
                  Gallop Slow Dancer across three snowy ridge lanes! Switch lanes with{' '}
                  <strong>W / S</strong> or <strong>Up / Down</strong>, leap obstacles with{' '}
                  <strong>Space</strong>, and sprint with <strong>D / Right Arrow</strong>.
                </p>

                {canEvolveCorpse && (
                  <div className="mt-3 px-3.5 py-2 bg-[#2e1065]/75 border border-[#ec4899] text-xs font-mono text-[#fbcfe8]">
                    SECRET EVOLUTION ACTIVE:{' '}
                    {standId === 'tusk' ? (
                      <>
                        Collect all <strong>7/7 Saint’s Corpse fragments</strong> to evolve{' '}
                        <strong>Tusk</strong> into <strong>Tusk Act 4</strong>!
                      </>
                    ) : (
                      <>
                        Collect all <strong>7/7 Saint’s Corpse fragments</strong> to evolve{' '}
                        <strong>D4C</strong> into <strong>D4C: Love Train</strong>!
                      </>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    data-race-start="true"
                    onClick={() => void startRace()}
                    className="px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] font-display text-2xl font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                  >
                    Start Horse Race! [Space]
                  </button>
                  <button
                    type="button"
                    onClick={() => finishRace(true)}
                    className="px-4 py-3 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] font-mono text-xs uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
                  >
                    Skip to Ridge
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* End-of-Race Summary Overlay */}
          {phase === 'summary' && finalReward && (
            <div className="absolute inset-0 z-20 bg-[#0b0d14]/90 flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-[#141720] border-2 border-[#f59e0b] shadow-[6px_6px_0px_#e11d48] p-5 text-left">
                <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-widest text-[#facc15]">
                      {finalReward.evolvedStandId
                        ? 'Saint’s Corpse Resonance Complete!'
                        : 'Steel Ball Run Stage Cleared'}
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#f8f6f0]">
                      {finalReward.evolvedStandId === 'tusk_act_4'
                        ? 'Tusk Act 4 Awakened!!'
                        : finalReward.evolvedStandId === 'd4c_love_train'
                          ? 'D4C: Love Train Awakened!!'
                          : `Finished #${finalReward.placement} · ${finalReward.collectedCount}/7 Corpse Parts`}
                    </h2>
                  </div>
                  <div className="w-14 h-14 bg-[#e11d48] border-2 border-[#f8f6f0] shadow-[3px_3px_0px_#f59e0b] flex flex-col items-center justify-center shrink-0">
                    <span className="text-[9px] font-mono uppercase text-[#fde68a]">Rank</span>
                    <span className="font-display text-3xl font-bold leading-none text-[#f8f6f0]">
                      {finalReward.rank}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3 bg-[#f8f6f0] text-[#11131a] border border-[#11131a] p-3">
                  <div className="w-12 h-14 shrink-0 border border-[#11131a] overflow-hidden bg-[#141720]">
                    <AssetImage
                      src={getHouseAsset('house', hasSteelBall)}
                      alt="Dr. House race verdict"
                      className="w-full h-full object-cover object-top"
                      fallbackLabel="House"
                    />
                  </div>
                  <div className="text-xs sm:text-sm leading-snug">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e11d48]">
                      Dr. House’s Race Verdict
                    </div>
                    <p>“{finalReward.houseQuote}”</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs font-mono text-[#4ade80]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    +{finalReward.charmBonus} Charm · +{finalReward.gutsBonus} Guts · +
                    {finalReward.knowledgeBonus} Knowledge
                    {finalReward.evolvedStandId ? ' · Secret Stand Evolution Ready!' : ''}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => void startRace()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e2433] hover:bg-[#334155] border border-[#475569] font-mono text-xs uppercase font-bold text-[#f8f6f0] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry Race
                  </button>
                  <button
                    type="button"
                    data-race-continue="true"
                    onClick={() => {
                      playUiTick();
                      onComplete(finalReward);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    {finalReward.evolvedStandId ? 'Awaken Evolved Stand!' : 'Ride to Ridge'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Controls + 7 Saint's Corpse Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Interactive Controls (Touch & Mouse friendly alongside Keyboard) */}
          <div className="lg:col-span-5 grid grid-cols-4 gap-2">
            <button
              type="button"
              disabled={phase !== 'playing'}
              onClick={() => handleMoveLane(-1)}
              className="py-2.5 px-2 bg-[#141720] hover:bg-[#1e2433] border border-[#475569] text-xs font-mono font-bold text-[#f8f6f0] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
            >
              <ArrowUp className="w-4 h-4 text-[#38bdf8]" />
              <span>[W]</span>
            </button>
            <button
              type="button"
              disabled={phase !== 'playing'}
              onClick={() => handleMoveLane(1)}
              className="py-2.5 px-2 bg-[#141720] hover:bg-[#1e2433] border border-[#475569] text-xs font-mono font-bold text-[#f8f6f0] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
            >
              <ArrowDown className="w-4 h-4 text-[#38bdf8]" />
              <span>[S]</span>
            </button>
            <button
              type="button"
              disabled={phase !== 'playing'}
              onClick={handleJump}
              className="py-2.5 px-2 bg-[#e11d48] hover:bg-[#be123c] border border-[#f8f6f0] text-xs font-mono font-bold text-[#f8f6f0] cursor-pointer disabled:opacity-45"
            >
              Jump [Space]
            </button>
            <button
              type="button"
              disabled={phase !== 'playing'}
              onPointerDown={() => setSprint(true)}
              onPointerUp={() => setSprint(false)}
              onPointerLeave={() => setSprint(false)}
              className={`py-2.5 px-2 border text-xs font-mono font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 ${
                isSprintActive
                  ? 'bg-[#f59e0b] text-[#0e1016] border-[#f8f6f0]'
                  : 'bg-[#141720] hover:bg-[#1e2433] text-[#facc15] border-[#f59e0b]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>[D]</span>
            </button>
          </div>

          {/* 7 Saint's Corpse Fragment Checklist */}
          <div className="lg:col-span-7 bg-[#141720] border border-[#334155] px-3 py-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#94a3b8] mr-1">
              Saint’s Corpse:
            </span>
            {CORPSE_FRAGMENT_SPECS.map((frag) => {
              const got = hudCollectedIds.includes(frag.id);
              return (
                <span
                  key={frag.id}
                  className={`px-2 py-0.5 text-[11px] font-mono border ${
                    got
                      ? 'bg-[#451a03] border-[#facc15] text-[#facc15] font-bold'
                      : 'bg-[#0e1016] border-[#334155] text-[#64748b]'
                  }`}
                >
                  {got ? '★ ' : ''}
                  {frag.partLabel}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
