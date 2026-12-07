import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Hand,
} from 'lucide-react';
import {
  canMoveRect,
  Direction,
  findNearbyHotspot,
  getHospitalRoomName,
  HOSPITAL_GRID,
  HOSPITAL_HOTSPOTS,
  HospitalHotspot,
  HOUSE_RETURN_POS,
  HOUSE_TILE,
  INITIAL_PLAYER_POS,
  MAP_COLS,
  MAP_ROWS,
  SPIN_DOOR_COLS,
  SPIN_DOOR_ROW,
  TILE_SIZE,
} from '../game/hospitalMap';
import { ReItemId } from '../game/inventory';
import { RetroCharacterId } from '../game/retroCharacters';
import {
  countRemainingHospitalLoot,
  getTotalHospitalLootCount,
  HOSPITAL_LOCKERS,
  LockerRuntimeState,
} from '../game/hospitalLockers';
import { playLevelUp, playUiTick } from '../game/audio';
import { preloadSpinClip } from '../game/ocarinaSpin';

import {
  drawDetailedHospitalTile,
  drawHousePixelSprite,
  drawJuliaPixelSprite,
  drawRetroHardwarePickup,
} from '../game/pixelSprites';

interface HospitalExploreProps {
  hasSeenHouse: boolean;
  hasShownChapterBanner: boolean;
  hasSteelBall: boolean;
  hasOcarina: boolean;
  hasNeverLupusNote: boolean;
  hasTetanusReport: boolean;
  hasStandScan: boolean;
  isSpinDoorUnlocked: boolean;
  isOcarinaOpen: boolean;
  isLockerOpen: boolean;
  lockersState: Record<string, LockerRuntimeState>;
  collectedIds: string[];
  isPaused: boolean;
  isInventoryOpen: boolean;
  onChapterBannerShown: () => void;
  onMeetHouse: () => void;
  onPickupItem: (spotId: string, itemId: ReItemId) => void;
  onUnlockRetroCharacter: (spotId: string, charId: RetroCharacterId) => void;
  onOpenLocker: (lockerId: string) => void;
  onOpenOcarina: () => void;
  onStartAdventure: () => void;
}

const TOTAL_LOCKER_LOOT = getTotalHospitalLootCount();

export function HospitalExplore({
  hasSeenHouse,
  hasShownChapterBanner,
  hasSteelBall,
  hasOcarina,
  hasNeverLupusNote,
  hasTetanusReport,
  hasStandScan,
  isSpinDoorUnlocked,
  isOcarinaOpen,
  isLockerOpen,
  lockersState,
  collectedIds,
  isPaused,
  isInventoryOpen,
  onChapterBannerShown,
  onMeetHouse,
  onPickupItem,
  onUnlockRetroCharacter,
  onOpenLocker,
  onOpenOcarina,
  onStartAdventure,
}: HospitalExploreProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startPos = hasSeenHouse ? HOUSE_RETURN_POS : INITIAL_PLAYER_POS;

  // Mutable simulation state decoupled from 60Hz React renders
  const simRef = useRef({
    x: startPos.x,
    y: startPos.y,
    dir: startPos.dir as Direction,
    walkDist: 0,
    keys: new Set<string>(),
    isMoving: false,
  });

  const propsRef = useRef({
    hasSeenHouse,
    hasSteelBall,
    hasOcarina,
    isSpinDoorUnlocked,
    isOcarinaOpen,
    isLockerOpen,
    lockersState,
    collectedIds,
    isPaused,
    isInventoryOpen,
    onChapterBannerShown,
    onMeetHouse,
    onPickupItem,
    onUnlockRetroCharacter,
    onOpenLocker,
    onOpenOcarina,
    onStartAdventure,
  });

  useEffect(() => {
    propsRef.current = {
      hasSeenHouse,
      hasSteelBall,
      hasOcarina,
      isSpinDoorUnlocked,
      isOcarinaOpen,
      isLockerOpen,
      lockersState,
      collectedIds,
      isPaused,
      isInventoryOpen,
      onChapterBannerShown,
      onMeetHouse,
      onPickupItem,
      onUnlockRetroCharacter,
      onOpenLocker,
      onOpenOcarina,
      onStartAdventure,
    };
  }, [
    hasSeenHouse,
    hasSteelBall,
    hasOcarina,
    isSpinDoorUnlocked,
    isOcarinaOpen,
    isLockerOpen,
    lockersState,
    collectedIds,
    isPaused,
    isInventoryOpen,
    onChapterBannerShown,
    onMeetHouse,
    onPickupItem,
    onUnlockRetroCharacter,
    onOpenLocker,
    onOpenOcarina,
    onStartAdventure,
  ]);

  useEffect(() => {
    if (hasOcarina) {
      void preloadSpinClip();
    }
  }, [hasOcarina]);

  const [nearbySpot, setNearbySpot] = useState<HospitalHotspot | null>(null);
  const [currentRoom, setCurrentRoom] = useState<string>(() =>
    getHospitalRoomName(startPos.x, startPos.y)
  );
  const [fieldDialog, setFieldDialog] = useState<string | null>(null);
  const [chapterBannerState, setChapterBannerState] = useState<
    'waiting' | 'showing' | 'fading' | 'hidden'
  >(() => (hasShownChapterBanner ? 'hidden' : 'waiting'));

  const fadeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const triggerChapterBannerOnce = () => {
    setChapterBannerState((prev) => {
      if (prev !== 'waiting') return prev;
      propsRef.current.onChapterBannerShown();
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      fadeTimerRef.current = window.setTimeout(() => {
        setChapterBannerState('fading');
      }, 2500);
      hideTimerRef.current = window.setTimeout(() => {
        setChapterBannerState('hidden');
      }, 3000);
      return 'showing';
    });
  };

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleInteract = () => {
    if (
      propsRef.current.isPaused ||
      propsRef.current.isInventoryOpen ||
      propsRef.current.isOcarinaOpen ||
      propsRef.current.isLockerOpen
    ) {
      return;
    }

    if (fieldDialog) {
      playUiTick();
      setFieldDialog(null);
      return;
    }

    const spot = findNearbyHotspot(
      simRef.current.x,
      simRef.current.y,
      simRef.current.dir,
      propsRef.current.collectedIds,
      propsRef.current.isSpinDoorUnlocked
    );
    if (!spot) return;

    if (spot.kind === 'house') {
      playUiTick();
      propsRef.current.onMeetHouse();
    } else if (spot.kind === 'locker' && spot.lockerId) {
      playUiTick();
      propsRef.current.onOpenLocker(spot.lockerId);
    } else if (spot.kind === 'pickup' && spot.cartridgeId) {
      playLevelUp();
      propsRef.current.onUnlockRetroCharacter(spot.id, spot.cartridgeId);
      setFieldDialog(spot.dialogText ?? `Unlocked ${spot.title}!`);
    } else if (spot.kind === 'pickup' && spot.itemId) {
      playLevelUp();
      propsRef.current.onPickupItem(spot.id, spot.itemId);
      setFieldDialog(spot.dialogText ?? `Obtained ${spot.title}!`);
    } else if (spot.kind === 'inspect') {
      playUiTick();
      setFieldDialog(spot.dialogText ?? spot.title);
    } else if (spot.kind === 'spin_door') {
      if (!propsRef.current.hasOcarina) {
        playUiTick();
        setFieldDialog(
          'The Radiology & Spin Wing is sealed by a Golden Spin Musical Lock! Find the Brass Key in Pharmacy, unlock Locker #7 for the OCARINA OF SPIN, and play Kroi’s "SPIN"!'
        );
      } else {
        playUiTick();
        propsRef.current.onOpenOcarina();
      }
    } else if (spot.kind === 'exit') {
      if (!propsRef.current.hasSeenHouse) {
        playUiTick();
        setFieldDialog(
          'Portal locked! Go north-east to Exam Room 2 and get checked out by Dr. Gregory House first.'
        );
      } else {
        playUiTick();
        propsRef.current.onStartAdventure();
      }
    }
  };

  const interactRef = useRef(handleInteract);
  interactRef.current = handleInteract;

  // Input listeners
  useEffect(() => {
    const clearKeys = () => simRef.current.keys.clear();

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        propsRef.current.isPaused ||
        propsRef.current.isInventoryOpen ||
        propsRef.current.isOcarinaOpen ||
        propsRef.current.isLockerOpen
      ) {
        return;
      }
      const lower = e.key.toLowerCase();
      if (
        lower === 'w' ||
        lower === 'a' ||
        lower === 's' ||
        lower === 'd' ||
        e.key.startsWith('Arrow')
      ) {
        e.preventDefault();
        simRef.current.keys.add(lower);
        triggerChapterBannerOnce();
      } else if (lower === 'e' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        interactRef.current();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, []);

  // Main 60Hz 16-bit Pixel-Art Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastNearbyId: string | null = null;
    let lastRoom = '';

    const staticBg = document.createElement('canvas');
    staticBg.width = canvas.width;
    staticBg.height = canvas.height;
    const bgCtx = staticBg.getContext('2d');
    if (bgCtx) {
      bgCtx.imageSmoothingEnabled = false;
      for (let r = 0; r < MAP_ROWS; r++) {
        for (let c = 0; c < MAP_COLS; c++) {
          const tile = HOSPITAL_GRID[r][c];
          if (tile !== 'exit') {
            drawDetailedHospitalTile(bgCtx, tile, c, r, TILE_SIZE, 0, false);
          }
        }
      }
    }

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const {
        isPaused: paused,
        isInventoryOpen: invOpen,
        isOcarinaOpen: ocarinaOpen,
        isLockerOpen: lockerOpen,
        lockersState: lockers,
        hasOcarina: ownsOcarina,
        isSpinDoorUnlocked: spinUnlocked,
        collectedIds: picked,
        hasSeenHouse: metHouse,
        hasSteelBall: steelBallFound,
      } = propsRef.current;

      sim.isMoving = false;
      if (!paused && !invOpen && !ocarinaOpen && !lockerOpen && !fieldDialog) {
        let dx = 0;
        let dy = 0;
        if (sim.keys.has('w') || sim.keys.has('arrowup')) dy -= 1;
        if (sim.keys.has('s') || sim.keys.has('arrowdown')) dy += 1;
        if (sim.keys.has('a') || sim.keys.has('arrowleft')) dx -= 1;
        if (sim.keys.has('d') || sim.keys.has('arrowright')) dx += 1;

        if (dx !== 0 || dy !== 0) {
          sim.isMoving = true;
          if (Math.abs(dx) >= Math.abs(dy)) {
            sim.dir = dx < 0 ? 'left' : 'right';
          } else {
            sim.dir = dy < 0 ? 'up' : 'down';
          }
          const len = Math.hypot(dx, dy);
          const speed = 175;
          const stepX = (dx / len) * speed * dt;
          const stepY = (dy / len) * speed * dt;

          if (canMoveRect(sim.x + stepX, sim.y, 13, spinUnlocked)) {
            sim.x += stepX;
            sim.walkDist += Math.abs(stepX);
          }
          if (canMoveRect(sim.x, sim.y + stepY, 13, spinUnlocked)) {
            sim.y += stepY;
            sim.walkDist += Math.abs(stepY);
          }
        }
      }

      const roomLabel = getHospitalRoomName(sim.x, sim.y);
      if (roomLabel !== lastRoom) {
        lastRoom = roomLabel;
        setCurrentRoom(roomLabel);
      }

      const foundSpot = findNearbyHotspot(
        sim.x,
        sim.y,
        sim.dir,
        picked,
        spinUnlocked
      );
      const foundId = foundSpot?.id ?? null;
      if (foundId !== lastNearbyId) {
        lastNearbyId = foundId;
        setNearbySpot(foundSpot);
      }

      // Render 16-bit Pixel-Art Hospital
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticBg, 0, 0);
      drawDetailedHospitalTile(ctx, 'exit', 18, 1, TILE_SIZE, now, metHouse);

      // Render Sealed Spin Wing Musical Gate (blocks Steel Ball room until Kroi's SPIN is played)
      const blink = Math.floor(now * 0.006) % 2 === 0;
      if (!spinUnlocked) {
        const doorX = SPIN_DOOR_COLS[0] * TILE_SIZE;
        const doorY = SPIN_DOOR_ROW * TILE_SIZE;
        const doorW = TILE_SIZE;
        ctx.fillStyle = '#071426';
        ctx.fillRect(doorX + 2, doorY + 4, doorW - 4, TILE_SIZE - 8);
        ctx.strokeStyle = blink ? '#facc15' : '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(doorX + 3, doorY + 5, doorW - 6, TILE_SIZE - 10);

        // Energy barrier bars
        ctx.fillStyle = blink ? 'rgba(34, 197, 94, 0.45)' : 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(doorX + 5, doorY + 12, doorW - 10, 6);
        ctx.fillRect(doorX + 5, doorY + 28, doorW - 10, 6);

        // Zelda Ocarina Triforce / Spin Note badge centered on gate
        ctx.fillStyle = '#0e1016';
        ctx.fillRect(doorX + doorW / 2 - 19, doorY + 11, 38, 24);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(doorX + doorW / 2 - 19, doorY + 11, 38, 24);
        ctx.fillStyle = blink ? '#facc15' : '#4ade80';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('♪ SPIN', doorX + doorW / 2, doorY + 27);
      }

      // Render Sparkle Collectibles (distinct emerald Steel Ball & cobalt Zelda Ocarina!)
      for (const spot of HOSPITAL_HOTSPOTS) {
        if (spot.kind !== 'pickup' || picked.includes(spot.id)) continue;
        const sx = Math.round(spot.x * TILE_SIZE + TILE_SIZE / 2);
        const sy = Math.round(
          spot.y * TILE_SIZE + TILE_SIZE / 2 + Math.sin(now * 0.005 + spot.x) * 2
        );

        if (spot.hardwareKind) {
          drawRetroHardwarePickup(ctx, sx, sy, spot.hardwareKind, blink, false);
        } else if (spot.itemId === 'steel_ball') {
          ctx.fillStyle = '#052e16';
          ctx.beginPath();
          ctx.arc(sx, sy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = blink ? '#22c55e' : '#4ade80';
          ctx.beginPath();
          ctx.arc(sx, sy, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.fillRect(sx - 5, sy - 1, 10, 2);
          ctx.fillRect(sx - 1, sy - 5, 2, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 4, sy - 4, 3, 3);
        } else if (spot.itemId === 'ocarina') {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx - 10, sy - 7, 20, 14);
          ctx.fillStyle = blink ? '#3b82f6' : '#2563eb';
          ctx.fillRect(sx - 8, sy - 5, 16, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(sx - 11, sy + 1, 5, 4);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(sx - 3, sy - 3, 2, 2);
          ctx.fillRect(sx + 1, sy - 3, 2, 2);
          ctx.fillRect(sx + 4, sy - 1, 2, 2);
        } else {
          ctx.fillStyle = '#0b0e14';
          ctx.fillRect(sx - 4, sy - 9, 8, 18);
          ctx.fillRect(sx - 9, sy - 4, 18, 8);
          ctx.fillStyle =
            spot.itemId === 'never_lupus_note' ||
            spot.itemId === 'tetanus_report' ||
            spot.itemId === 'stand_scan'
              ? blink
                ? '#38bdf8'
                : '#f8fafc'
              : blink
                ? '#f59e0b'
                : '#fde047';
          ctx.fillRect(sx - 2, sy - 7, 4, 14);
          ctx.fillRect(sx - 7, sy - 2, 14, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 2, sy - 2, 4, 4);
        }
      }

      // Render Status Badges on Interactive Lockers (Jammed / Locked / Lootable / Empty)
      for (const spec of HOSPITAL_LOCKERS) {
        const st = lockers[spec.id];
        if (!st) continue;
        const lx = spec.tileX * TILE_SIZE;
        const ly = spec.tileY * TILE_SIZE;
        const hasItems = st.slots.some(Boolean);

        if (st.jammed) {
          ctx.fillStyle = '#450a0a';
          ctx.fillRect(lx + 15, ly + 15, 16, 16);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx + 15, ly + 15, 16, 16);
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('✕', lx + 23, ly + 27);
        } else if (!st.unlocked) {
          ctx.fillStyle = '#1c1917';
          ctx.fillRect(lx + 14, ly + 14, 18, 18);
          ctx.strokeStyle = spec.initialLockKind === 'pin' ? '#38bdf8' : '#f59e0b';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(lx + 14, ly + 14, 18, 18);
          ctx.fillStyle = spec.initialLockKind === 'pin' ? '#38bdf8' : '#facc15';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(spec.initialLockKind === 'pin' ? '#' : '⚿', lx + 23, ly + 27);
        } else if (hasItems) {
          ctx.fillStyle = blink ? '#22c55e' : '#facc15';
          ctx.beginPath();
          ctx.arc(lx + 34, ly + 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Y-sorted 16-bit Characters (Dr. House & Julia)
      const hx = HOUSE_TILE.x * TILE_SIZE + TILE_SIZE / 2;
      const hy = HOUSE_TILE.y * TILE_SIZE + TILE_SIZE / 2;

      if (sim.y < hy) {
        drawJuliaPixelSprite(ctx, sim.x, sim.y, sim.dir, sim.walkDist, sim.isMoving);
        drawHousePixelSprite(ctx, hx, hy, now, !metHouse, steelBallFound);
      } else {
        drawHousePixelSprite(ctx, hx, hy, now, !metHouse, steelBallFound);
        drawJuliaPixelSprite(ctx, sim.x, sim.y, sim.dir, sim.walkDist, sim.isMoving);
      }

      // Nearby Hotspot Prompt Ring & Pixel Tag
      if (foundSpot) {
        if (foundSpot.kind === 'spin_door') {
          const doorX = SPIN_DOOR_COLS[0] * TILE_SIZE;
          const doorY = SPIN_DOOR_ROW * TILE_SIZE;
          ctx.strokeStyle = ownsOcarina ? '#4ade80' : '#facc15';
          ctx.lineWidth = 3;
          ctx.strokeRect(doorX + 2, doorY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          const tag = ownsOcarina ? '[E] PLAY SPIN' : '[E] SEALED';
          const tagX = doorX + TILE_SIZE / 2;
          const tagY = doorY - 12;
          ctx.fillStyle = '#0e1016';
          ctx.fillRect(tagX - 44, tagY - 11, 88, 16);
          ctx.strokeStyle = ownsOcarina ? '#4ade80' : '#facc15';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(tagX - 44, tagY - 11, 88, 16);
          ctx.fillStyle = ownsOcarina ? '#4ade80' : '#fde047';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(tag, tagX, tagY);
        } else {
          const fx = foundSpot.x * TILE_SIZE;
          const fy = foundSpot.y * TILE_SIZE;
          const lockerSt = foundSpot.lockerId ? lockers[foundSpot.lockerId] : null;
          ctx.strokeStyle =
            lockerSt?.jammed
              ? '#ef4444'
              : lockerSt && !lockerSt.unlocked
                ? '#f59e0b'
                : foundSpot.kind === 'locker'
                  ? '#4ade80'
                  : '#f59e0b';
          ctx.lineWidth = 3;
          ctx.strokeRect(fx + 2, fy + 2, TILE_SIZE - 4, TILE_SIZE - 4);

          const tag =
            foundSpot.kind === 'house'
              ? '[E] TALK'
              : foundSpot.kind === 'locker'
                ? lockerSt?.jammed
                  ? '[E] JAMMED'
                  : lockerSt && !lockerSt.unlocked
                    ? '[E] UNLOCK'
                    : '[E] LOCKER'
                : foundSpot.kind === 'pickup'
                  ? '[E] LOOT'
                  : foundSpot.kind === 'exit'
                    ? '[E] PORTAL'
                    : '[E] CHECK';
          const tagY =
            foundSpot.kind === 'house'
              ? Math.max(14, fy - 30)
              : foundSpot.y <= 1
                ? fy + TILE_SIZE + 18
                : Math.max(16, fy - 14);
          const tagX = Math.min(Math.max(fx + TILE_SIZE / 2, 42), canvas.width - 42);
          ctx.fillStyle = '#0e1016';
          ctx.fillRect(tagX - 38, tagY - 11, 76, 16);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(tagX - 38, tagY - 11, 76, 16);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(tag, tagX, tagY);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [fieldDialog]);

  const holdKey = (key: string, down: boolean) => {
    if (down) {
      triggerChapterBannerOnce();
      simRef.current.keys.add(key);
    } else {
      simRef.current.keys.delete(key);
    }
  };

  const hasNote = hasNeverLupusNote;
  const hasTetanus = hasTetanusReport;
  const hasScan = hasStandScan;
  const lootedCount =
    TOTAL_LOCKER_LOOT - countRemainingHospitalLoot(lockersState);

  return (
    <main className="relative min-h-screen w-full bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-4 flex flex-col items-center justify-center overflow-hidden">
      {/* Pixel-Art Hospital Canvas Stage */}
      <div className="relative w-full max-w-5xl flex flex-col items-center gap-2.5">
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#cbd5e1] px-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 bg-[#141720] border border-[#334155] text-[#38bdf8] font-bold uppercase">
              {currentRoom}
            </span>
            <span>
              {hasSeenHouse
                ? 'Open lockers, find keys & PINs, drag loot into your Case, then take the Mountain Portal!'
                : 'Walk north-east to Exam Room 2 and talk to Dr. House (!)'}
            </span>
          </div>
          <span className="text-[#f59e0b] font-bold">
            Locker Loot: {lootedCount} / {TOTAL_LOCKER_LOOT}
          </span>
        </div>

        {/* Discovery Checklist Strip */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono">
          <div
            className={`px-2.5 py-1 border ${
              isSpinDoorUnlocked
                ? 'bg-[#0c1428] border-[#facc15] text-[#facc15]'
                : hasOcarina
                  ? 'bg-[#172554] border-[#3b82f6] text-[#93c5fd]'
                  : 'bg-[#141720] border-[#334155] text-[#94a3b8]'
            }`}
          >
            {isSpinDoorUnlocked
              ? '✓ SPIN Played · Open'
              : hasOcarina
                ? '♪ Ocarina · Play Door'
                : '○ Ocarina · Lockers'}
          </div>
          <div
            className={`px-2.5 py-1 border ${
              hasSteelBall
                ? 'bg-[#052e16] border-[#22c55e] text-[#4ade80]'
                : 'bg-[#141720] border-[#334155] text-[#94a3b8]'
            }`}
          >
            {hasSteelBall ? '✓ Steel Ball (SBR Race)' : '○ Steel Ball · Spin Wing'}
          </div>
          <div
            className={`px-2.5 py-1 border ${
              hasNote
                ? 'bg-[#172554] border-[#38bdf8] text-[#7dd3fc]'
                : 'bg-[#141720] border-[#334155] text-[#94a3b8]'
            }`}
          >
            {hasNote ? '✓ Paper: "It’s Never Lupus"' : '○ Locker Note · Lockers'}
          </div>
          <div
            className={`px-2.5 py-1 border ${
              hasTetanus
                ? 'bg-[#172554] border-[#38bdf8] text-[#7dd3fc]'
                : 'bg-[#141720] border-[#334155] text-[#94a3b8]'
            }`}
          >
            {hasTetanus ? '✓ Zero-Tetanus Bio-Assay' : '○ Bio-Assay · Bio Lab'}
          </div>
          <div
            className={`px-2.5 py-1 border ${
              hasScan
                ? 'bg-[#172554] border-[#38bdf8] text-[#7dd3fc]'
                : 'bg-[#141720] border-[#334155] text-[#94a3b8]'
            }`}
          >
            {hasScan ? '✓ Spectral Stand Scan' : '○ Stand Scan · Spin Wing'}
          </div>
        </div>

        <div className="relative w-full border-2 border-[#f8f6f0] shadow-[8px_8px_0px_#e11d48] bg-[#0f172a] overflow-hidden">
          {(chapterBannerState === 'showing' || chapterBannerState === 'fading') && (
            <div
              aria-live="polite"
              className={`pointer-events-none absolute inset-x-0 top-5 z-30 flex justify-center px-4 transition-opacity duration-500 ${
                chapterBannerState === 'fading' ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="bg-[#141720]/95 border-2 border-[#f59e0b] shadow-[6px_6px_0px_#e11d48] px-8 py-3.5 text-center">
                <p className="font-mono text-xs uppercase tracking-widest text-[#f59e0b]">
                  Chapter 1
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                  Checkup at Princeton-Plainsboro
                </h1>
              </div>
            </div>
          )}

          <canvas
            ref={canvasRef}
            data-testid="hospital-canvas"
            width={MAP_COLS * TILE_SIZE}
            height={MAP_ROWS * TILE_SIZE}
            className="w-full h-auto block [image-rendering:pixelated]"
          />

          {fieldDialog && (
            <div
              role="status"
              className="absolute inset-x-3 bottom-3 bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[4px_4px_0px_#e11d48] p-4 flex items-center justify-between gap-4"
            >
              <p className="text-sm sm:text-base font-medium leading-snug">
                {fieldDialog}
              </p>
              <button
                type="button"
                onClick={() => {
                  playUiTick();
                  setFieldDialog(null);
                }}
                className="shrink-0 px-4 py-2 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-display text-base font-bold uppercase tracking-wider cursor-pointer"
              >
                OK
              </button>
            </div>
          )}
        </div>

        {/* Bottom Controls Bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={() => holdKey('a', true)}
                onPointerUp={() => holdKey('a', false)}
                onPointerLeave={() => holdKey('a', false)}
                className="w-9 h-9 bg-[#141720] hover:bg-[#1e2433] border border-[#334155] flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Up"
                onPointerDown={() => holdKey('w', true)}
                onPointerUp={() => holdKey('w', false)}
                onPointerLeave={() => holdKey('w', false)}
                className="w-9 h-9 bg-[#141720] hover:bg-[#1e2433] border border-[#334155] flex items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Down"
                onPointerDown={() => holdKey('s', true)}
                onPointerUp={() => holdKey('s', false)}
                onPointerLeave={() => holdKey('s', false)}
                className="w-9 h-9 bg-[#141720] hover:bg-[#1e2433] border border-[#334155] flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={() => holdKey('d', true)}
                onPointerUp={() => holdKey('d', false)}
                onPointerLeave={() => holdKey('d', false)}
                className="w-9 h-9 bg-[#141720] hover:bg-[#1e2433] border border-[#334155] flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <span className="text-xs font-mono text-[#94a3b8] hidden sm:inline">
              WASD / Arrows Move · E / Space Interact · I Case
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!nearbySpot}
              onClick={handleInteract}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#f59e0b] hover:bg-[#d97706] disabled:opacity-40 disabled:cursor-not-allowed text-[#0e1016] font-display text-lg font-bold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              <span>
                {nearbySpot ? `Interact: ${nearbySpot.title}` : 'Interact [E]'}
              </span>
            </button>

            {hasSeenHouse && (
              <button
                type="button"
                onClick={() => {
                  playUiTick();
                  onStartAdventure();
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider border border-[#f8f6f0] shadow-[3px_3px_0px_#f59e0b] cursor-pointer"
              >
                <span>Start Adventure</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
