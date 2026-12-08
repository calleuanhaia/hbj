import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  FastForward,
  Flame,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import { StandArtwork } from './StandArtwork';
import {
  finishStandCry,
  playAllOutAttack,
  playEnemyHit,
  playLevelUp,
  playSlash,
  playToBeContinuedChime,
  playUiTick,
  playWeaknessHit,
  preloadStandCries,
  startStandCryRush,
  stopStandCry,
  triggerStandCryHit,
} from '../game/audio';
import {
  createFighterState,
  FIGHT_ARENA_HEIGHT,
  FIGHT_ARENA_WIDTH,
  FIGHT_GROUND_Y,
  FighterActor,
  FighterInput,
  FighterRosterUnlockTier,
  FighterState,
  getFighterRosterSlots,
  isStandSelectUnlocked,
  stepFighterFrame,
} from '../game/fighterEngine';
import { SocialStats, StandId } from '../game/types';

interface ForemanFighterArenaProps {
  standId: StandId;
  hasSteelBall: boolean;
  isArcadeMode?: boolean;
  rosterTier?: FighterRosterUnlockTier;
  isBlocked?: boolean;
  onApplyReward: (reward?: Partial<SocialStats>) => void;
  onComplete: () => void;
}

const EMPTY_INPUT: FighterInput = {
  left: false,
  right: false,
  up: false,
  guard: false,
  light: false,
  special: false,
  steelBall: false,
  superMove: false,
};

function drawRoundBackdrop(
  ctx: CanvasRenderingContext2D,
  round: FighterState['round'],
  elapsedSec: number,
  superFlashTimer: number
) {
  const isKaiju = round === 'kaiju_house_vs_foreman';

  if (!isKaiju) {
    // Round 1: Sunset Hospital Helipad & Arcade Dojo
    const skyGrad = ctx.createLinearGradient(0, 0, 0, FIGHT_GROUND_Y);
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(0.55, '#9f1239');
    skyGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, FIGHT_ARENA_WIDTH, FIGHT_GROUND_Y);

    // Huge arcade sun
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.beginPath();
    ctx.arc(450, 210, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
    ctx.beginPath();
    ctx.arc(450, 210, 74, 0, Math.PI * 2);
    ctx.fill();

    // Distant hospital roof towers & AC units
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(55, 220, 110, 148);
    ctx.fillRect(735, 205, 115, 163);
    ctx.fillStyle = '#334155';
    ctx.fillRect(210, 278, 95, 90);
    ctx.fillRect(590, 272, 100, 96);

    // Rooftop helipad floor
    const floorGrad = ctx.createLinearGradient(
      0,
      FIGHT_GROUND_Y,
      0,
      FIGHT_ARENA_HEIGHT
    );
    floorGrad.addColorStop(0, '#1e293b');
    floorGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, FIGHT_GROUND_Y, FIGHT_ARENA_WIDTH, FIGHT_ARENA_HEIGHT - FIGHT_GROUND_Y);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, FIGHT_GROUND_Y);
    ctx.lineTo(FIGHT_ARENA_WIDTH, FIGHT_GROUND_Y);
    ctx.stroke();

    // Helipad perspective grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(450 + i * 75, FIGHT_GROUND_Y);
      ctx.lineTo(450 + i * 135, FIGHT_ARENA_HEIGHT);
      ctx.stroke();
    }
  } else {
    // Round 2: Super Sentai Kaiju Night City Skyline
    const nightGrad = ctx.createLinearGradient(0, 0, 0, FIGHT_GROUND_Y);
    nightGrad.addColorStop(0, '#09090f');
    nightGrad.addColorStop(0.5, '#1e1b4b');
    nightGrad.addColorStop(1, '#4c1d95');
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, FIGHT_ARENA_WIDTH, FIGHT_GROUND_Y);

    // Sweeping Sentai spotlights
    const beamOffset = Math.sin(elapsedSec * 1.9) * 90;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
    ctx.beginPath();
    ctx.moveTo(180, FIGHT_GROUND_Y);
    ctx.lineTo(90 + beamOffset, 0);
    ctx.lineTo(220 + beamOffset, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(225, 29, 72, 0.12)';
    ctx.beginPath();
    ctx.moveTo(720, FIGHT_GROUND_Y);
    ctx.lineTo(660 - beamOffset, 0);
    ctx.lineTo(790 - beamOffset, 0);
    ctx.closePath();
    ctx.fill();

    // Miniature skyscrapers & mini Princeton-Plainsboro hospital
    const towers = [
      { x: 25, w: 60, h: 135, c: '#111827' },
      { x: 95, w: 50, h: 170, c: '#1e293b' },
      { x: 160, w: 68, h: 115, c: '#0f172a' },
      { x: 245, w: 54, h: 145, c: '#1e293b' },
      { x: 325, w: 80, h: 95, c: '#1e293b', hospital: true },
      { x: 430, w: 58, h: 165, c: '#111827' },
      { x: 515, w: 64, h: 125, c: '#0f172a' },
      { x: 600, w: 55, h: 175, c: '#1e293b' },
      { x: 675, w: 66, h: 120, c: '#111827' },
      { x: 760, w: 58, h: 155, c: '#1e293b' },
      { x: 830, w: 55, h: 110, c: '#0f172a' },
    ];
    for (const t of towers) {
      const top = FIGHT_GROUND_Y - t.h;
      ctx.fillStyle = t.c;
      ctx.fillRect(t.x, top, t.w, t.h);
      ctx.fillStyle = '#fde047';
      for (let wy = top + 12; wy < FIGHT_GROUND_Y - 12; wy += 16) {
        for (let wx = t.x + 8; wx < t.x + t.w - 10; wx += 14) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }
      if (t.hospital) {
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(t.x + t.w / 2 - 3, top + 8, 6, 18);
        ctx.fillRect(t.x + t.w / 2 - 9, top + 14, 18, 6);
      }
    }

    // Kaiju city street floor
    const cityFloor = ctx.createLinearGradient(
      0,
      FIGHT_GROUND_Y,
      0,
      FIGHT_ARENA_HEIGHT
    );
    cityFloor.addColorStop(0, '#27272a');
    cityFloor.addColorStop(1, '#09090b');
    ctx.fillStyle = cityFloor;
    ctx.fillRect(0, FIGHT_GROUND_Y, FIGHT_ARENA_WIDTH, FIGHT_ARENA_HEIGHT - FIGHT_GROUND_Y);

    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, FIGHT_GROUND_Y);
    ctx.lineTo(FIGHT_ARENA_WIDTH, FIGHT_GROUND_Y);
    ctx.stroke();
  }

  // Super Attack cinematic dim + flash
  if (superFlashTimer > 0) {
    ctx.fillStyle = `rgba(250, 204, 21, ${Math.min(0.32, superFlashTimer * 0.5)})`;
    ctx.fillRect(0, 0, FIGHT_ARENA_WIDTH, FIGHT_ARENA_HEIGHT);
  }
}

function drawJuliaAndStand(
  ctx: CanvasRenderingContext2D,
  actor: FighterActor,
  standColor: string,
  hasSteelBall: boolean,
  elapsedSec: number
) {
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.scale(actor.facing, 1);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const punchOffset =
    actor.action === 'light'
      ? 24
      : actor.action === 'special' || actor.action === 'super'
        ? 34
        : 0;
  const flashHit = actor.action === 'hitstun';

  // Floating Stand Spirit Silhouette (intensifies on special/super)
  const standActive =
    actor.action === 'special' ||
    actor.action === 'super' ||
    actor.action === 'light';
  const standBob = Math.sin(elapsedSec * 5) * 5;
  ctx.save();
  ctx.translate(-22 + (standActive ? 36 : 0), -86 + standBob);
  ctx.globalAlpha = standActive ? 0.88 : 0.42;
  ctx.fillStyle = standColor;
  ctx.beginPath();
  ctx.arc(0, -14, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, 2, 26, 36);
  // Stand punch barrage fists when attacking
  if (standActive) {
    for (let i = 0; i < 3; i++) {
      const fx = 28 + ((elapsedSec * 260 + i * 19) % 34);
      const fy = -6 + (i - 1) * 14;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(fx, fy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Legs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-13, -34, 10, 34);
  ctx.fillRect(3, -34, 10, 34);

  // Crimson-gold Birthday Jacket torso
  ctx.fillStyle = flashHit ? '#ffffff' : '#e11d48';
  ctx.fillRect(-15, -72, 30, 40);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-4, -72, 8, 40);

  // Head + Hair + Birthday ribbon
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -86, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2416';
  ctx.beginPath();
  ctx.arc(-2, -90, 14, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-15, -90, 8, 18);

  // Guard Shield or Attack Fist
  if (actor.action === 'guard') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(16, -54, 24, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(8, -62, 18 + punchOffset, 10);
  }

  // Orbiting emerald Steel Ball badge when Julia unlocked it
  if (hasSteelBall) {
    const bx = Math.cos(elapsedSec * 4) * 16 - 18;
    const by = -45 + Math.sin(elapsedSec * 4) * 8;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawGiantHouse(
  ctx: CanvasRenderingContext2D,
  actor: FighterActor,
  hasSteelBall: boolean,
  elapsedSec: number
) {
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.scale(actor.facing, 1);

  // Massive kaiju shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 56, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  const flashHit = actor.action === 'hitstun';
  const swing =
    actor.action === 'light' || actor.action === 'special' || actor.action === 'super';

  // Giant Aura
  ctx.strokeStyle = hasSteelBall
    ? 'rgba(56, 189, 248, 0.45)'
    : 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -88, 72 + Math.sin(elapsedSec * 6) * 5, 0, Math.PI * 2);
  ctx.stroke();

  // Giant Legs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-26, -62, 20, 62);
  ctx.fillRect(6, -62, 20, 62);

  // Giant Blazer / Johnny House Blue Coat
  ctx.fillStyle = flashHit ? '#ffffff' : hasSteelBall ? '#1d4ed8' : '#334155';
  ctx.fillRect(-32, -134, 64, 76);

  // Shirt & tie / Johnny star motif
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-10, -134, 20, 42);
  if (hasSteelBall) {
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(0, -108, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head + Scowl + Glowing Sentai Eyes
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.arc(0, -156, 22, 0, Math.PI * 2);
  ctx.fill();

  // Stubble + hair / Johnny beanie
  if (hasSteelBall) {
    ctx.fillStyle = '#1e40af';
    ctx.beginPath();
    ctx.arc(0, -162, 24, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(-8, -182, 16, 6);
  } else {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(-2, -163, 22, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Glowing Amber Diagnostician Eyes
  ctx.fillStyle = '#facc15';
  ctx.fillRect(5, -162, 10, 5);

  // Guard shield or Colossal Flame Cane Strike
  if (actor.action === 'guard') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(28, -96, 44, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(22, -102);
    ctx.rotate(swing ? 0.35 : -0.35);
    // Cane shaft with Sentai flame tip
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, -6, 78, 11);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(56, -7, 26, 13);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(82, 0, swing ? 14 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawForemanActor(
  ctx: CanvasRenderingContext2D,
  actor: FighterActor,
  elapsedSec: number
) {
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.scale(actor.facing, 1);

  const scale = actor.isGiant ? 1.85 : 1;
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const flashHit = actor.action === 'hitstun';
  const attacking =
    actor.action === 'light' || actor.action === 'special' || actor.action === 'super';

  if (actor.isGiant) {
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -52, 46 + Math.sin(elapsedSec * 7) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Suit legs
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-13, -34, 10, 34);
  ctx.fillRect(3, -34, 10, 34);

  // Neurologist suit + purple villain tie
  ctx.fillStyle = flashHit ? '#ffffff' : actor.isGiant ? '#581c87' : '#334155';
  ctx.fillRect(-16, -72, 32, 40);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(-3, -72, 6, 26);

  // Head
  ctx.fillStyle = '#8d5524';
  ctx.beginPath();
  ctx.arc(0, -86, 13, 0, Math.PI * 2);
  ctx.fill();

  // Super Sentai villain visor when Giant, angry brow when human
  if (actor.isGiant) {
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(1, -90, 12, 5);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, -91, 9, 3);
  }

  if (actor.action === 'guard') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(12, -72, 10, 36);
  } else {
    ctx.fillStyle = actor.isGiant ? '#c084fc' : '#8d5524';
    ctx.fillRect(8, -62, attacking ? 34 : 18, 10);
  }

  ctx.restore();
}

export function ForemanFighterArena({
  standId,
  hasSteelBall,
  isArcadeMode = false,
  rosterTier = 'none',
  isBlocked = false,
  onApplyReward,
  onComplete,
}: ForemanFighterArenaProps) {
  const [selectedStandId, setSelectedStandId] = useState<StandId>(standId);
  const [isStandSelectOpen, setIsStandSelectOpen] = useState<boolean>(() =>
    isStandSelectUnlocked(rosterTier, isArcadeMode)
  );
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [fightState, setFightState] = useState<FighterState>(() =>
    createFighterState('julia_vs_foreman', standId, hasSteelBall)
  );
  const [growBeat, setGrowBeat] = useState<0 | 1 | 2>(0);
  const [growFlash, setGrowFlash] = useState<'purple' | 'gold' | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heldInputRef = useRef<FighterInput>({ ...EMPTY_INPUT });
  const queuedTapRef = useRef<Partial<FighterInput>>({});
  const stateRef = useRef<FighterState>(fightState);
  const blockedRef = useRef(isBlocked || isStandSelectOpen);
  const koTimestampRef = useRef<number>(0);
  const cryTimerRef = useRef<number | null>(null);

  stateRef.current = fightState;
  blockedRef.current = isBlocked || isStandSelectOpen;

  useEffect(() => {
    preloadStandCries(selectedStandId);
  }, [selectedStandId]);

  useEffect(() => {
    if (isBlocked || isStandSelectOpen) {
      if (cryTimerRef.current !== null) {
        window.clearTimeout(cryTimerRef.current);
        cryTimerRef.current = null;
      }
      stopStandCry();
    }
  }, [isBlocked, isStandSelectOpen]);

  useEffect(() => {
    return () => {
      if (cryTimerRef.current !== null) {
        window.clearTimeout(cryTimerRef.current);
        cryTimerRef.current = null;
      }
      stopStandCry();
    };
  }, []);

  const rosterSlots = useMemo(
    () => getFighterRosterSlots(rosterTier, standId),
    [rosterTier, standId]
  );
  const unlockedCount = useMemo(
    () => rosterSlots.filter((slot) => slot.unlocked).length,
    [rosterSlots]
  );
  const selectedSlot = useMemo(
    () =>
      rosterSlots.find((slot) => slot.stand.id === selectedStandId) ??
      rosterSlots[0],
    [rosterSlots, selectedStandId]
  );

  const triggerTap = useCallback(
    (field: 'up' | 'light' | 'special' | 'steelBall' | 'superMove') => {
      queuedTapRef.current[field] = true;
    },
    []
  );

  // Keyboard listeners
  useEffect(() => {
    const updateKey = (key: string, down: boolean): boolean => {
      const k = key.toLowerCase();
      if (k === 'a' || key === 'arrowleft') {
        heldInputRef.current.left = down;
        return true;
      }
      if (k === 'd' || key === 'arrowright') {
        heldInputRef.current.right = down;
        return true;
      }
      if (k === 'w' || key === 'arrowup') {
        heldInputRef.current.up = down;
        return true;
      }
      if (k === 's' || key === 'arrowdown') {
        heldInputRef.current.guard = down;
        return true;
      }
      if (down) {
        if (k === 'j') {
          queuedTapRef.current.light = true;
          return true;
        }
        if (k === 'k') {
          queuedTapRef.current.special = true;
          return true;
        }
        if (k === 'u' && hasSteelBall) {
          queuedTapRef.current.steelBall = true;
          return true;
        }
        if (k === 'l') {
          queuedTapRef.current.superMove = true;
          return true;
        }
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (blockedRef.current) return;
      if (updateKey(e.key, true)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      updateKey(e.key, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [hasSteelBall]);

  // Simulation + 60fps canvas loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let current = stateRef.current;

      if (!blockedRef.current && current.phase === 'fighting') {
        const mergedInput: FighterInput = {
          left: heldInputRef.current.left,
          right: heldInputRef.current.right,
          up: heldInputRef.current.up || Boolean(queuedTapRef.current.up),
          guard: heldInputRef.current.guard,
          light: Boolean(queuedTapRef.current.light),
          special: Boolean(queuedTapRef.current.special),
          steelBall: Boolean(queuedTapRef.current.steelBall),
          superMove: Boolean(queuedTapRef.current.superMove),
        };
        queuedTapRef.current = {};

        const { state: next, events } = stepFighterFrame(current, mergedInput, dt);
        const lightStarted =
          next.player.action === 'light' && current.player.action !== 'light';
        current = next;
        stateRef.current = next;
        setFightState(next);

        if (next.round === 'julia_vs_foreman') {
          if (events.superFired) {
            if (cryTimerRef.current !== null) {
              window.clearTimeout(cryTimerRef.current);
            }
            const activeStandForCry = next.standId;
            startStandCryRush(activeStandForCry);
            cryTimerRef.current = window.setTimeout(() => {
              cryTimerRef.current = null;
              finishStandCry(activeStandForCry, true);
            }, 540);
          } else if (events.specialFired) {
            if (next.moveProfile.specialMode === 'rush') {
              if (cryTimerRef.current !== null) {
                window.clearTimeout(cryTimerRef.current);
              }
              const activeStandForCry = next.standId;
              startStandCryRush(activeStandForCry);
              cryTimerRef.current = window.setTimeout(() => {
                cryTimerRef.current = null;
                finishStandCry(activeStandForCry, true);
              }, 390);
            } else {
              triggerStandCryHit(next.standId);
            }
          } else if (lightStarted) {
            triggerStandCryHit(next.standId);
          }
        }

        if (events.superFired) {
          playAllOutAttack();
        } else if (events.steelBallThrown || events.specialFired) {
          playWeaknessHit();
        } else if (events.enemyHit) {
          playSlash();
        } else if (events.playerHit) {
          playEnemyHit();
        }

        if (next.phase === 'round1_ko') {
          koTimestampRef.current = now;
          if (cryTimerRef.current !== null) {
            window.clearTimeout(cryTimerRef.current);
            cryTimerRef.current = null;
          }
          finishStandCry(next.standId, false);
          setGrowBeat(0);
          setGrowFlash('purple');
          window.setTimeout(() => setGrowFlash(null), 420);
          playToBeContinuedChime();
        } else if (next.phase === 'kaiju_victory') {
          playLevelUp();
          playAllOutAttack();
        }
      }

      // Draw canvas
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        if (current.shakeTimer > 0) {
          const sx = (Math.sin(now * 0.08) * 6) | 0;
          const sy = (Math.cos(now * 0.11) * 5) | 0;
          ctx.translate(sx, sy);
        }

        drawRoundBackdrop(
          ctx,
          current.round,
          current.elapsedSec,
          current.superFlashTimer
        );

        if (current.round === 'julia_vs_foreman') {
          drawJuliaAndStand(
            ctx,
            current.player,
            current.moveProfile.accentColor,
            current.hasSteelBall,
            current.elapsedSec
          );
        } else {
          drawGiantHouse(
            ctx,
            current.player,
            current.hasSteelBall,
            current.elapsedSec
          );
        }

        drawForemanActor(ctx, current.enemy, current.elapsedSec);

        // Projectiles
        for (const proj of current.projectiles) {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          if (proj.kind === 'steel_ball') {
            ctx.rotate(current.elapsedSec * 18);
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius * 0.65, 0, Math.PI * 1.5);
            ctx.stroke();
          } else {
            ctx.fillStyle = proj.color;
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, proj.radius * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Comic callouts
        for (const callout of current.callouts) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, callout.lifeSec * 1.6);
          ctx.font = 'bold 20px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#0a0a0d';
          ctx.strokeText(callout.text, callout.x, callout.y);
          ctx.fillStyle = callout.color;
          ctx.fillText(callout.text, callout.x, callout.y);
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleConfirmStandSelect = useCallback(() => {
    playAllOutAttack();
    heldInputRef.current = { ...EMPTY_INPUT };
    queuedTapRef.current = {};
    setLockNotice(null);
    setIsStandSelectOpen(false);
    if (selectedStandId !== fightState.standId || fightState.elapsedSec === 0) {
      const fresh = createFighterState(
        'julia_vs_foreman',
        selectedStandId,
        hasSteelBall
      );
      stateRef.current = fresh;
      setFightState(fresh);
    }
  }, [selectedStandId, fightState.standId, fightState.elapsedSec, hasSteelBall]);

  const handleStartGiantRound = useCallback(() => {
    playAllOutAttack();
    playWeaknessHit();
    heldInputRef.current = { ...EMPTY_INPUT };
    queuedTapRef.current = {};
    setGrowBeat(0);
    setGrowFlash(null);
    const round2 = createFighterState(
      'kaiju_house_vs_foreman',
      selectedStandId,
      hasSteelBall
    );
    stateRef.current = round2;
    setFightState(round2);
  }, [selectedStandId, hasSteelBall]);

  const handleAdvanceGrowCutscene = useCallback(() => {
    if (growBeat === 0) {
      playEnemyHit();
      playSlash();
      setGrowBeat(1);
      setGrowFlash('purple');
      window.setTimeout(() => setGrowFlash(null), 420);
    } else if (growBeat === 1) {
      playAllOutAttack();
      playLevelUp();
      setGrowBeat(2);
      setGrowFlash('gold');
      window.setTimeout(() => setGrowFlash(null), 450);
    } else {
      handleStartGiantRound();
    }
  }, [growBeat, handleStartGiantRound]);

  const handleRetryCurrentRound = useCallback(() => {
    playUiTick();
    heldInputRef.current = { ...EMPTY_INPUT };
    queuedTapRef.current = {};
    const fresh = createFighterState(
      fightState.round,
      selectedStandId,
      hasSteelBall
    );
    stateRef.current = fresh;
    setFightState(fresh);
  }, [fightState.round, selectedStandId, hasSteelBall]);

  const handleVictoryProceed = useCallback(() => {
    playLevelUp();
    onApplyReward({ guts: 2, charm: 2 });
    onComplete();
  }, [onApplyReward, onComplete]);

  const handleSkipFight = useCallback(() => {
    playUiTick();
    onApplyReward({ guts: 1 });
    onComplete();
  }, [onApplyReward, onComplete]);

  // Enter shortcut on Round 1 -> Round 2 transition (with 400ms safety guard) or Stand Select confirmation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) return;
      if (isStandSelectOpen) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleConfirmStandSelect();
        }
        return;
      }
      if (blockedRef.current) return;
      if (
        fightState.phase === 'round1_ko' &&
        (e.key === 'Enter' || e.key === ' ') &&
        performance.now() - koTimestampRef.current > 400
      ) {
        e.preventDefault();
        handleAdvanceGrowCutscene();
      } else if (
        fightState.phase === 'kaiju_victory' &&
        e.key === 'Enter'
      ) {
        e.preventDefault();
        handleVictoryProceed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isBlocked,
    isStandSelectOpen,
    fightState.phase,
    handleConfirmStandSelect,
    handleAdvanceGrowCutscene,
    handleVictoryProceed,
  ]);

  const isKaiju = fightState.round === 'kaiju_house_vs_foreman';
  const pHpPct = Math.round(
    (fightState.player.hp / fightState.player.maxHp) * 100
  );
  const eHpPct = Math.round(
    (fightState.enemy.hp / fightState.enemy.maxHp) * 100
  );
  const superReady = fightState.player.superMeter >= 100;

  return (
    <main className="min-h-screen w-full bg-[#090b12] text-[#f8f6f0] pt-16 pb-6 px-3 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-5xl bg-[#111521] border-2 border-[#f8f6f0] shadow-[8px_8px_0px_#e11d48] p-3 sm:p-5">
        {/* Top Arcade Health Bars */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#e11d48] text-[#ffffff] font-mono text-xs font-bold uppercase tracking-wider border border-[#f8f6f0]">
              {isKaiju ? 'ROUND 2 · KAIJU SENTAI CLIMAX' : 'ROUND 1 · STREET FIGHTER'}
            </span>
            <span className="text-xs font-mono text-[#fde047] uppercase tracking-wider">
              {fightState.lastBanner}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isArcadeMode && (
              <button
                type="button"
                data-testid="fighter-open-stand-select-btn"
                onClick={() => {
                  playUiTick();
                  setLockNotice(null);
                  setIsStandSelectOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#facc15] text-xs font-mono font-bold uppercase tracking-wider text-[#fde047] cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>
                  Stand Select ({unlockedCount}/12)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSkipFight}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#64748b] text-xs font-mono uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Skip Fight</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 mb-3 bg-[#090b12] border border-[#334155] p-3">
          {/* Player Bar */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wider text-[#fde047]">
                {fightState.player.name}
              </span>
              <span className="font-mono text-xs tabular-nums text-[#f8f6f0]">
                {fightState.player.hp}/{fightState.player.maxHp}
              </span>
            </div>
            <div className="h-4 w-full bg-[#1e293b] border border-[#f8f6f0] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#e11d48] to-[#facc15] transition-all duration-100"
                style={{ width: `${pHpPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="h-2 flex-1 bg-[#1e293b] border border-[#475569] overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    superReady ? 'bg-[#fde047]' : 'bg-[#38bdf8]'
                  }`}
                  style={{ width: `${fightState.player.superMeter}%` }}
                />
              </div>
              <span
                className={`font-mono text-[11px] font-bold uppercase tabular-nums ${
                  superReady ? 'text-[#fde047]' : 'text-[#38bdf8]'
                }`}
              >
                {superReady
                  ? 'SUPER READY! [L]'
                  : `SUPER ${Math.floor(fightState.player.superMeter)}%`}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center justify-center px-2">
            <span className="font-display text-3xl font-black text-[#e11d48] leading-none">
              VS
            </span>
          </div>

          {/* Enemy Bar */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-mono text-xs tabular-nums text-[#f8f6f0]">
                {fightState.enemy.hp}/{fightState.enemy.maxHp}
              </span>
              <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wider text-[#c084fc]">
                {fightState.enemy.name}
              </span>
            </div>
            <div className="h-4 w-full bg-[#1e293b] border border-[#f8f6f0] overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[#9333ea] to-[#fb7185] transition-all duration-100 ml-auto"
                style={{ width: `${eHpPct}%` }}
              />
            </div>
            <div className="mt-1 text-right font-mono text-[11px] uppercase tracking-wider text-[#94a3b8]">
              {isKaiju
                ? 'Sentai Boss · Giant Malpractice Form'
                : 'Neurologist Boss · Hospital Rooftop'}
            </div>
          </div>
        </div>

        {/* Fighting Canvas + Phase Overlays */}
        <div className="relative w-full border-2 border-[#f8f6f0] bg-[#05060a] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={FIGHT_ARENA_WIDTH}
            height={FIGHT_ARENA_HEIGHT}
            aria-label="Street Fighter and Giant Sentai Battle Arena"
            className="w-full h-auto block"
          />

          {/* Round 1 -> Round 2 Full 3-Beat Super Sentai Giant Transformation Cutscene */}
          {fightState.phase === 'round1_ko' && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Super Sentai Giant Growth Cutscene"
              className="fixed inset-0 z-40 bg-[#090b12]/95 backdrop-blur-sm p-3 sm:p-6 flex justify-center overflow-y-auto"
            >
              {growFlash && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none fixed inset-0 z-50 transition-opacity ${
                    growFlash === 'gold' ? 'bg-[#facc15]/60' : 'bg-[#9333ea]/55'
                  }`}
                />
              )}

              <section
                key={`sentai-grow-${growBeat}`}
                className="relative z-10 max-w-4xl w-full bg-[#f4efe6] text-[#0a0a0d] border-[4px] border-[#0a0a0d] shadow-[10px_10px_0px_#e11d48] p-4 sm:p-6 my-auto animate-hit-shake"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#0a0a0d] pb-3 mb-4">
                  <span className="px-3 py-0.5 bg-[#e11d48] text-[#ffffff] font-display text-xl sm:text-2xl font-black uppercase tracking-wider border-2 border-[#0a0a0d]">
                    {growBeat === 0
                      ? 'SENTAI CUTSCENE · MAKE MY FOREMAN GROW!!'
                      : growBeat === 1
                        ? 'KAIJU ALERT · 50-METER FOREMAN RISES!!'
                        : 'HERO COUNTER · GIANT HOUSE HENSHIN!!'}
                  </span>
                  <span className="font-mono text-xs font-bold uppercase text-[#334155]">
                    Cutscene Beat {growBeat + 1} / 3
                  </span>
                </div>

                {growBeat === 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mb-4">
                    <div className="md:col-span-5 relative h-60 sm:h-68 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden">
                      <AssetImage
                        src={GAME_ASSETS.foremanBreak}
                        alt="Foreman calling down Super Sentai enlargement beam"
                        className="w-full h-full object-cover object-center contrast-150"
                      />
                      <div className="pointer-events-none absolute top-3 right-3 bg-[#ffffff] border-2 border-[#0a0a0d] px-2.5 py-1 -rotate-6 shadow-[3px_3px_0px_#0a0a0d]">
                        <div className="font-display text-2xl font-black text-[#9333ea] leading-none">
                          ズズズン!!
                        </div>
                        <div className="font-mono text-[10px] font-bold uppercase text-[#0a0a0d] text-center">
                          GROW BEAM!!
                        </div>
                      </div>
                    </div>
                    <div className="md:col-span-7 bg-[#ffffff] border-[3px] border-[#0a0a0d] p-4 shadow-[5px_5px_0px_#9333ea]">
                      <p className="font-mono text-xs font-bold uppercase text-[#7e22ce] mb-1">
                        Dr. Eric Foreman (Defeated on the Helipad)
                      </p>
                      <h3 className="font-display text-3xl sm:text-4xl font-black uppercase leading-none mb-2 text-[#0a0a0d]">
                        “MAKE MY FOREMAN GROW!!”
                      </h3>
                      <p className="text-sm sm:text-base text-[#1e293b] leading-relaxed">
                        K.O.’d by Julia’s {fightState.moveProfile.standName}{' '}
                        {hasSteelBall ? 'and the Golden Spin Steel Ball' : ''}, Foreman slams an emergency MRI satellite wand into the helipad! A crackling purple tokusatsu lightning storm engulfs Princeton-Plainsboro!
                      </p>
                    </div>
                  </div>
                )}

                {growBeat === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mb-4">
                    <div className="md:col-span-6 relative h-64 sm:h-72 border-[4px] border-[#0a0a0d] bg-[#1e1b4b] overflow-hidden shadow-[6px_6px_0px_#9333ea]">
                      <AssetImage
                        src={GAME_ASSETS.foremanNani}
                        alt="Giant Foreman towering over the hospital skyline"
                        className="w-full h-full object-cover object-center scale-115 contrast-150 saturate-150"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#9333ea]/50 via-transparent to-[#e11d48]/35"
                      />
                      <div className="pointer-events-none absolute top-3 left-3 bg-[#facc15] border-2 border-[#0a0a0d] px-3 py-1 -rotate-3 shadow-[3px_3px_0px_#0a0a0d]">
                        <div className="font-display text-3xl font-black text-[#0a0a0d] leading-none">
                          ドゴォォン!!
                        </div>
                        <div className="font-mono text-[10px] font-bold uppercase text-[#0a0a0d] text-center">
                          50 METERS TALL!!
                        </div>
                      </div>
                    </div>
                    <div className="md:col-span-6 bg-[#ffffff] border-[3px] border-[#0a0a0d] p-4 shadow-[5px_5px_0px_#e11d48]">
                      <p className="font-mono text-xs font-bold uppercase text-[#e11d48] mb-1">
                        GIANT FOREMAN · KAIJU FORM
                      </p>
                      <h3 className="font-display text-3xl sm:text-4xl font-black uppercase leading-none mb-2 text-[#0a0a0d]">
                        “BEHOLD MY GIANT MALPRACTICE FORM!!”
                      </h3>
                      <p className="text-sm sm:text-base text-[#1e293b] leading-relaxed">
                        Hospital towers tremble as Giant Foreman eclipses the moon with a glowing villain visor! Tiny helicopters scatter across the sky—someone has to match him at Kaiju scale!
                      </p>
                    </div>
                  </div>
                )}

                {growBeat === 2 && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mb-4">
                    <div className="md:col-span-6 relative h-64 sm:h-72 border-[4px] border-[#0a0a0d] bg-[#0e1016] overflow-hidden shadow-[6px_6px_0px_#facc15]">
                      <AssetImage
                        src={getHouseAsset('houseSmugTwist', hasSteelBall)}
                        alt="Dr. House activating Giant Sentai Henshin form"
                        className="w-full h-full object-cover object-[50%_18%] scale-110 contrast-125"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#facc15]/35 via-transparent to-[#e11d48]/25"
                      />
                      <div className="pointer-events-none absolute top-3 right-3 bg-[#ffffff] border-2 border-[#0a0a0d] px-3 py-1 -rotate-6 shadow-[4px_4px_0px_#0a0a0d]">
                        <div className="font-display text-3xl font-black text-[#d97706] leading-none">
                          変身!!
                        </div>
                        <div className="font-mono text-[10px] font-bold uppercase text-[#0a0a0d] text-center">
                          GIANT HOUSE ZORD
                        </div>
                      </div>
                    </div>
                    <div className="md:col-span-6 bg-[#ffffff] border-[3px] border-[#0a0a0d] p-4 shadow-[5px_5px_0px_#facc15]">
                      <p className="font-mono text-xs font-bold uppercase text-[#b45309] mb-1">
                        {hasSteelBall
                          ? 'JOHNNY HOUSE · SENTAI KAIJU'
                          : 'DR. GREGORY HOUSE · SENTAI KAIJU'}
                      </p>
                      <h3 className="font-display text-3xl sm:text-4xl font-black uppercase leading-none mb-2 text-[#0a0a0d]">
                        “TWO CAN PLAY THAT GAME — GIANT HOUSE HENSHIN!!”
                      </h3>
                      <p className="text-sm sm:text-base text-[#1e293b] leading-relaxed">
                        {hasSteelBall
                          ? 'House spins the emerald Steel Ball at colossal size, growing 50 meters tall in Johnny Joestar’s coat with a skyscraper-sized Flame Cane!'
                          : 'House pops a colossal Vicodin Overdrive and grows 50 meters tall beside the hospital with a skyscraper-sized Flame Cane!'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-[3px] border-[#0a0a0d]">
                  <span className="font-mono text-xs font-bold text-[#334155]">
                    Press Enter / Space or click to continue
                  </span>
                  <button
                    type="button"
                    onClick={handleAdvanceGrowCutscene}
                    className="inline-flex items-center gap-2 px-7 py-3 bg-[#facc15] hover:bg-[#fde047] text-[#0a0a0d] font-display text-2xl sm:text-3xl font-black uppercase tracking-wider border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#e11d48] cursor-pointer"
                  >
                    <span>
                      {growBeat < 2
                        ? 'Next Transformation Beat'
                        : 'FIGHT AS GIANT HOUSE! (ROUND 2)'}
                    </span>
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* Round 2 Victory Overlay */}
          {fightState.phase === 'kaiju_victory' && (
            <div className="absolute inset-0 bg-[#090b12]/90 backdrop-blur-xs p-4 sm:p-6 flex flex-col justify-center items-center overflow-y-auto">
              <div className="max-w-xl w-full bg-[#141720] border-[3px] border-[#22c55e] shadow-[8px_8px_0px_#facc15] p-5 text-center my-auto">
                <span className="inline-block px-3 py-1 bg-[#22c55e] text-[#052e16] font-mono text-xs font-bold uppercase tracking-widest mb-2">
                  K.O.!! SUPER SENTAI VICTORY
                </span>
                <h2 className="font-display text-4xl sm:text-5xl font-black uppercase tracking-wider text-[#fde047]">
                  GIANT FOREMAN DEFEATED!
                </h2>
                <p className="text-sm sm:text-base text-[#cbd5e1] mt-2 mb-4">
                  Julia’s Stand combo and {hasSteelBall ? 'Giant Johnny House’s Spin Cane' : 'Giant House’s Mega Diagnosis Beam'} flattened Foreman’s Lupus Kaiju form cleanly across the skyline!
                </p>
                <div className="flex justify-center gap-3 mb-4 text-xs font-mono uppercase">
                  <span className="px-2.5 py-1 bg-[#1e293b] border border-[#f59e0b] text-[#fde047]">
                    +2 Guts
                  </span>
                  <span className="px-2.5 py-1 bg-[#1e293b] border border-[#ec4899] text-[#f9a8d4]">
                    +2 Charm
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleVictoryProceed}
                  className="w-full py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-2xl font-black uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
                >
                  Continue to Hospital Exit!
                </button>
              </div>
            </div>
          )}

          {/* Defeat Overlay */}
          {fightState.phase === 'defeat' && (
            <div className="absolute inset-0 bg-[#090b12]/90 p-5 flex flex-col justify-center items-center">
              <div className="max-w-md w-full bg-[#141720] border-2 border-[#e11d48] p-5 text-center shadow-[6px_6px_0px_#e11d48]">
                <h2 className="font-display text-4xl font-black uppercase text-[#fb7185] mb-2">
                  KNOCKED DOWN!
                </h2>
                <p className="text-sm text-[#cbd5e1] mb-4">
                  Foreman landed a lucky counter—get back in the ring!
                </p>
                <button
                  type="button"
                  onClick={handleRetryCurrentRound}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#facc15] hover:bg-[#fde047] text-[#0a0a0d] font-display text-xl font-black uppercase tracking-wider border-2 border-[#0a0a0d] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry Round</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Arcade Controls (Keyboard + Mouse/Touch) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-[#090b12] border border-[#334155] p-3">
          {/* Movement & Guard */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onMouseDown={() => (heldInputRef.current.left = true)}
              onMouseUp={() => (heldInputRef.current.left = false)}
              onMouseLeave={() => (heldInputRef.current.left = false)}
              onTouchStart={(e) => {
                e.preventDefault();
                heldInputRef.current.left = true;
              }}
              onTouchEnd={() => (heldInputRef.current.left = false)}
              className="px-3 py-2 bg-[#1e293b] active:bg-[#334155] border border-[#64748b] font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
            >
              [A] ◀ Left
            </button>
            <button
              type="button"
              onMouseDown={() => (heldInputRef.current.right = true)}
              onMouseUp={() => (heldInputRef.current.right = false)}
              onMouseLeave={() => (heldInputRef.current.right = false)}
              onTouchStart={(e) => {
                e.preventDefault();
                heldInputRef.current.right = true;
              }}
              onTouchEnd={() => (heldInputRef.current.right = false)}
              className="px-3 py-2 bg-[#1e293b] active:bg-[#334155] border border-[#64748b] font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
            >
              [D] ▶ Right
            </button>
            <button
              type="button"
              onClick={() => triggerTap('up')}
              className="px-3 py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#64748b] font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
            >
              [W] ▲ Jump
            </button>
            <button
              type="button"
              onMouseDown={() => (heldInputRef.current.guard = true)}
              onMouseUp={() => (heldInputRef.current.guard = false)}
              onMouseLeave={() => (heldInputRef.current.guard = false)}
              onTouchStart={(e) => {
                e.preventDefault();
                heldInputRef.current.guard = true;
              }}
              onTouchEnd={() => (heldInputRef.current.guard = false)}
              className="inline-flex items-center gap-1 px-3 py-2 bg-[#0f172a] active:bg-[#1e3a8a] border border-[#38bdf8] font-mono text-xs font-bold uppercase text-[#38bdf8] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>[S] Guard</span>
            </button>
          </div>

          {/* Attack & Special Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerTap('light')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e293b] hover:bg-[#334155] border-2 border-[#f8f6f0] font-display text-base font-extrabold uppercase tracking-wider text-[#f8f6f0] cursor-pointer"
            >
              <Swords className="w-4 h-4 text-[#facc15]" />
              <span>[J] {isKaiju ? 'Giant Cane' : fightState.moveProfile.lightName}</span>
            </button>

            <button
              type="button"
              onClick={() => triggerTap('special')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#f8f6f0] font-display text-base font-extrabold uppercase tracking-wider text-[#ffffff] cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>
                [K] {isKaiju ? 'Malpractice Laser' : fightState.moveProfile.specialName}
              </span>
            </button>

            {hasSteelBall && (
              <button
                type="button"
                onClick={() => triggerTap('steelBall')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#15803d] hover:bg-[#166534] border-2 border-[#86efac] font-display text-base font-extrabold uppercase tracking-wider text-[#ffffff] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#fde047]" />
                <span>[U] {isKaiju ? 'Giant Steel Ball' : 'Steel Ball'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={!superReady}
              onClick={() => triggerTap('superMove')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 border-2 font-display text-base font-extrabold uppercase tracking-wider ${
                superReady
                  ? 'bg-[#facc15] hover:bg-[#fde047] text-[#0a0a0d] border-[#ffffff] cursor-pointer shadow-[0_0_12px_rgba(250,204,21,0.75)]'
                  : 'bg-[#1e293b] text-[#64748b] border-[#334155] cursor-not-allowed'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>
                [L] {isKaiju ? 'MEGA CANE BEAM!' : 'STAND SUPER!'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 12-Stand Character Select Overlay (Arcade Mode Only) */}
      {isArcadeMode && isStandSelectOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fighter Stand Select Roster"
          data-testid="fighter-stand-select"
          className="fixed inset-0 z-40 bg-[#07080d]/95 backdrop-blur-sm p-3 sm:p-6 flex justify-center overflow-y-auto"
        >
          <div className="my-auto w-full max-w-5xl bg-[#111521] border-2 border-[#facc15] shadow-[10px_10px_0px_#e11d48] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-4 mb-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#facc15]">
                  {rosterTier === 'all_12'
                    ? 'Steel Ball Master · All 12 Stands Unlocked'
                    : rosterTier === 'classic_6'
                      ? 'Story Cleared · 6 Classic Stands Unlocked'
                      : 'Story Run Stand Only · Beat the Game to Unlock Stand Select'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-black uppercase tracking-wider text-[#f8f6f0]">
                  Choose Your Stand Fighter ({unlockedCount}/12)
                </h2>
              </div>

              <button
                type="button"
                data-testid="fighter-start-match-btn"
                onClick={handleConfirmStandSelect}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-2xl font-black uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#facc15] cursor-pointer"
              >
                <Swords className="w-5 h-5" />
                <span>READY · FIGHT!</span>
              </button>
            </div>

            {/* Active Fighter Preview */}
            <div className="mb-4 p-3.5 bg-[#090b12] border border-[#334155] flex flex-col sm:flex-row items-center gap-4">
              <div
                className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 border-2 bg-[#111521]"
                style={{ borderColor: selectedSlot.stand.accentColor }}
              >
                <StandArtwork standId={selectedSlot.stand.id} size="sm" />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                  <span
                    className="font-mono text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 border"
                    style={{
                      color: selectedSlot.stand.accentColor,
                      borderColor: selectedSlot.stand.accentColor,
                    }}
                  >
                    {selectedSlot.isSbr ? 'STEEL BALL RUN' : 'CLASSIC PART III-V'}
                  </span>
                  <span className="font-mono text-xs text-[#94a3b8]">
                    {selectedSlot.stand.arcana}
                  </span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wider text-[#fde047]">
                  {selectedSlot.stand.name}{' '}
                  <span className="text-sm font-mono text-[#cbd5e1] normal-case">
                    “{selectedSlot.moveProfile.battleCry}”
                  </span>
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 bg-[#1e293b] border border-[#475569] text-[#f8f6f0]">
                    [J] {selectedSlot.moveProfile.lightName}
                  </span>
                  <span className="px-2 py-0.5 bg-[#1e293b] border border-[#e11d48] text-[#fda4af]">
                    [K] {selectedSlot.moveProfile.specialName} (
                    {selectedSlot.moveProfile.specialMode === 'rush'
                      ? 'Rush'
                      : 'Beam'}
                    )
                  </span>
                  <span className="px-2 py-0.5 bg-[#1e293b] border border-[#facc15] text-[#fde047]">
                    [L] {selectedSlot.moveProfile.superName}
                  </span>
                </div>
              </div>
            </div>

            {lockNotice && (
              <div
                data-testid="fighter-lock-notice"
                className="mb-4 px-3.5 py-2 bg-[#450a0a] border border-[#fb7185] text-xs font-mono text-[#fecdd3] flex items-center gap-2"
              >
                <Lock className="w-4 h-4 shrink-0 text-[#fb7185]" />
                <span>{lockNotice}</span>
              </div>
            )}

            {/* Classic 6 Stands */}
            <div className="mb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="font-mono text-xs font-bold uppercase tracking-widest text-[#38bdf8]">
                  Classic Stands (1–6)
                </h4>
                <span className="font-mono text-[11px] text-[#94a3b8]">
                  {rosterTier === 'none'
                    ? 'Clear story once to unlock all 6'
                    : 'All 6 Classic Stands unlocked'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {rosterSlots
                  .filter((slot) => !slot.isSbr)
                  .map((slot) => {
                    const isSelected = slot.stand.id === selectedStandId;
                    return (
                      <button
                        key={slot.stand.id}
                        type="button"
                        data-testid={`fighter-stand-slot-${slot.stand.id}`}
                        data-locked={slot.unlocked ? 'false' : 'true'}
                        onClick={() => {
                          playUiTick();
                          if (!slot.unlocked) {
                            setLockNotice(slot.lockHint);
                            return;
                          }
                          setLockNotice(null);
                          setSelectedStandId(slot.stand.id);
                        }}
                        className={`relative p-2.5 border-2 text-left transition-colors cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[#1e293b] border-[#facc15] shadow-[4px_4px_0px_#e11d48]'
                            : slot.unlocked
                              ? 'bg-[#090b12] hover:bg-[#161c2c] border-[#334155]'
                              : 'bg-[#090b12] border-[#1e293b] opacity-65'
                        }`}
                      >
                        <div className="relative h-20 w-full bg-[#111521] border border-[#1e293b] mb-2 overflow-hidden">
                          <div
                            className={
                              slot.unlocked ? 'w-full h-full' : 'w-full h-full grayscale opacity-40'
                            }
                          >
                            <StandArtwork standId={slot.stand.id} size="sm" />
                          </div>
                          {!slot.unlocked && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#090b12]/55">
                              <Lock className="w-5 h-5 text-[#94a3b8]" />
                            </div>
                          )}
                          {slot.isCurrentRunStand && (
                            <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-[#e11d48] text-[#ffffff] font-mono text-[9px] font-bold uppercase">
                              RUN
                            </span>
                          )}
                        </div>
                        <div>
                          <div
                            className="font-display text-[15px] font-extrabold uppercase leading-tight"
                            style={{
                              color: slot.unlocked
                                ? slot.stand.accentColor
                                : '#64748b',
                            }}
                          >
                            {slot.stand.name}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[#94a3b8] truncate">
                            {slot.unlocked ? slot.moveProfile.specialName : 'LOCKED'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Steel Ball Run 6 Stands */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="font-mono text-xs font-bold uppercase tracking-widest text-[#22c55e]">
                  Steel Ball Run Stands (7–12)
                </h4>
                <span className="font-mono text-[11px] text-[#86efac]">
                  {rosterTier === 'all_12'
                    ? 'All 6 SBR Stands unlocked!'
                    : 'Clear story WITH Steel Ball to unlock'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {rosterSlots
                  .filter((slot) => slot.isSbr)
                  .map((slot) => {
                    const isSelected = slot.stand.id === selectedStandId;
                    return (
                      <button
                        key={slot.stand.id}
                        type="button"
                        data-testid={`fighter-stand-slot-${slot.stand.id}`}
                        data-locked={slot.unlocked ? 'false' : 'true'}
                        onClick={() => {
                          playUiTick();
                          if (!slot.unlocked) {
                            setLockNotice(slot.lockHint);
                            return;
                          }
                          setLockNotice(null);
                          setSelectedStandId(slot.stand.id);
                        }}
                        className={`relative p-2.5 border-2 text-left transition-colors cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[#1e293b] border-[#facc15] shadow-[4px_4px_0px_#22c55e]'
                            : slot.unlocked
                              ? 'bg-[#090b12] hover:bg-[#161c2c] border-[#334155]'
                              : 'bg-[#090b12] border-[#1e293b] opacity-65'
                        }`}
                      >
                        <div className="relative h-20 w-full bg-[#111521] border border-[#1e293b] mb-2 overflow-hidden">
                          <div
                            className={
                              slot.unlocked ? 'w-full h-full' : 'w-full h-full grayscale opacity-40'
                            }
                          >
                            <StandArtwork standId={slot.stand.id} size="sm" />
                          </div>
                          {!slot.unlocked && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#090b12]/55">
                              <Lock className="w-5 h-5 text-[#22c55e]" />
                            </div>
                          )}
                          {slot.isCurrentRunStand && (
                            <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-[#22c55e] text-[#052e16] font-mono text-[9px] font-bold uppercase">
                              RUN
                            </span>
                          )}
                        </div>
                        <div>
                          <div
                            className="font-display text-[15px] font-extrabold uppercase leading-tight"
                            style={{
                              color: slot.unlocked
                                ? slot.stand.accentColor
                                : '#64748b',
                            }}
                          >
                            {slot.stand.name}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[#94a3b8] truncate">
                            {slot.unlocked ? slot.moveProfile.specialName : 'SBR LOCKED'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
