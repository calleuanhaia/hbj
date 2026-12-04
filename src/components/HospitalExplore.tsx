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
  HOSPITAL_GRID,
  HOSPITAL_HOTSPOTS,
  HospitalHotspot,
  HOUSE_RETURN_POS,
  INITIAL_PLAYER_POS,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
} from '../game/hospitalMap';
import { ReItemId } from '../game/inventory';
import { playLevelUp, playUiTick } from '../game/audio';

import {
  drawDetailedHospitalTile,
  drawHousePixelSprite,
  drawJuliaPixelSprite,
} from '../game/pixelSprites';

interface HospitalExploreProps {
  hasSeenHouse: boolean;
  hasShownChapterBanner: boolean;
  collectedIds: string[];
  isPaused: boolean;
  isInventoryOpen: boolean;
  onChapterBannerShown: () => void;
  onMeetHouse: () => void;
  onPickupItem: (spotId: string, itemId: ReItemId) => void;
  onStartAdventure: () => void;
}

export function HospitalExplore({
  hasSeenHouse,
  hasShownChapterBanner,
  collectedIds,
  isPaused,
  isInventoryOpen,
  onChapterBannerShown,
  onMeetHouse,
  onPickupItem,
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
    collectedIds,
    isPaused,
    isInventoryOpen,
    onChapterBannerShown,
    onMeetHouse,
    onPickupItem,
    onStartAdventure,
  });

  useEffect(() => {
    propsRef.current = {
      hasSeenHouse,
      collectedIds,
      isPaused,
      isInventoryOpen,
      onChapterBannerShown,
      onMeetHouse,
      onPickupItem,
      onStartAdventure,
    };
  }, [
    hasSeenHouse,
    collectedIds,
    isPaused,
    isInventoryOpen,
    onChapterBannerShown,
    onMeetHouse,
    onPickupItem,
    onStartAdventure,
  ]);

  const [nearbySpot, setNearbySpot] = useState<HospitalHotspot | null>(null);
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
    if (propsRef.current.isPaused || propsRef.current.isInventoryOpen) return;

    if (fieldDialog) {
      playUiTick();
      setFieldDialog(null);
      return;
    }

    const spot = findNearbyHotspot(
      simRef.current.x,
      simRef.current.y,
      simRef.current.dir,
      propsRef.current.collectedIds
    );
    if (!spot) return;

    if (spot.kind === 'house') {
      playUiTick();
      propsRef.current.onMeetHouse();
    } else if (spot.kind === 'pickup' && spot.itemId) {
      playLevelUp();
      propsRef.current.onPickupItem(spot.id, spot.itemId);
      setFieldDialog(spot.dialogText ?? `Obtained ${spot.title}!`);
    } else if (spot.kind === 'inspect') {
      playUiTick();
      setFieldDialog(spot.dialogText ?? spot.title);
    } else if (spot.kind === 'exit') {
      if (!propsRef.current.hasSeenHouse) {
        playUiTick();
        setFieldDialog(
          'Portal locked! Go north to Exam Room 2 and get checked out by Dr. Gregory House first.'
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
      if (propsRef.current.isPaused || propsRef.current.isInventoryOpen) return;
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

    // Pre-bake static 16-bit hospital tiles onto an offscreen buffer for instant 60fps blitting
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
        collectedIds: picked,
        hasSeenHouse: metHouse,
      } = propsRef.current;

      sim.isMoving = false;
      if (!paused && !invOpen && !fieldDialog) {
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
          const speed = 170;
          const stepX = (dx / len) * speed * dt;
          const stepY = (dy / len) * speed * dt;

          if (canMoveRect(sim.x + stepX, sim.y)) {
            sim.x += stepX;
            sim.walkDist += Math.abs(stepX);
          }
          if (canMoveRect(sim.x, sim.y + stepY)) {
            sim.y += stepY;
            sim.walkDist += Math.abs(stepY);
          }
        }
      }

      const foundSpot = findNearbyHotspot(sim.x, sim.y, sim.dir, picked);
      const foundId = foundSpot?.id ?? null;
      if (foundId !== lastNearbyId) {
        lastNearbyId = foundId;
        setNearbySpot(foundSpot);
      }

      // Render 16-bit Pixel-Art Hospital
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticBg, 0, 0);
      drawDetailedHospitalTile(ctx, 'exit', 14, 1, TILE_SIZE, now, metHouse);

      // Render Sparkle Collectibles (4-point 16-bit star glint)
      const blink = Math.floor(now * 0.006) % 2 === 0;
      for (const spot of HOSPITAL_HOTSPOTS) {
        if (spot.kind !== 'pickup' || picked.includes(spot.id)) continue;
        const sx = Math.round(spot.x * TILE_SIZE + TILE_SIZE / 2);
        const sy = Math.round(spot.y * TILE_SIZE + TILE_SIZE / 2 + Math.sin(now * 0.005 + spot.x) * 2);
        ctx.fillStyle = '#0b0e14';
        ctx.fillRect(sx - 4, sy - 9, 8, 18);
        ctx.fillRect(sx - 9, sy - 4, 18, 8);
        ctx.fillStyle = blink ? '#f59e0b' : '#fde047';
        ctx.fillRect(sx - 2, sy - 7, 4, 14);
        ctx.fillRect(sx - 7, sy - 2, 14, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      }

      // Y-sorted 16-bit Characters (Dr. House & Julia)
      const hx = 11 * TILE_SIZE + TILE_SIZE / 2;
      const hy = 2 * TILE_SIZE + TILE_SIZE / 2;

      if (sim.y < hy) {
        drawJuliaPixelSprite(ctx, sim.x, sim.y, sim.dir, sim.walkDist, sim.isMoving);
        drawHousePixelSprite(ctx, hx, hy, now, !metHouse);
      } else {
        drawHousePixelSprite(ctx, hx, hy, now, !metHouse);
        drawJuliaPixelSprite(ctx, sim.x, sim.y, sim.dir, sim.walkDist, sim.isMoving);
      }

      // Nearby Hotspot Prompt Ring & Pixel Tag
      if (foundSpot) {
        const fx = foundSpot.x * TILE_SIZE;
        const fy = foundSpot.y * TILE_SIZE;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.strokeRect(fx + 2, fy + 2, TILE_SIZE - 4, TILE_SIZE - 4);

        const tag =
          foundSpot.kind === 'house'
            ? '[E] TALK'
            : foundSpot.kind === 'pickup'
            ? '[E] LOOT'
            : foundSpot.kind === 'exit'
            ? '[E] PORTAL'
            : '[E] CHECK';
        const tagY =
          foundSpot.kind === 'house'
            ? Math.max(14, fy - 30)
            : Math.max(16, fy - 14);
        const tagX = Math.min(Math.max(fx + TILE_SIZE / 2, 42), canvas.width - 42);
        ctx.fillStyle = '#0e1016';
        ctx.fillRect(tagX - 34, tagY - 11, 68, 16);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tagX - 34, tagY - 11, 68, 16);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(tag, tagX, tagY);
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

  return (
    <main className="relative min-h-screen w-full bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-4 flex flex-col items-center justify-center overflow-hidden">
      {/* Pixel-Art Hospital Canvas Stage */}
      <div className="relative w-full max-w-4xl flex flex-col items-center gap-3">
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#cbd5e1] px-1">
          <span>
            {hasSeenHouse
              ? 'Objective: Explore for Herbs/Feathers or enter the Mountain Portal!'
              : 'Objective: Walk north to Exam Room 2 and talk to Dr. House (!)'}
          </span>
          <span className="text-[#f59e0b]">
            Pickups: {collectedIds.length} / 4
          </span>
        </div>

        <div className="relative w-full border-2 border-[#f8f6f0] shadow-[8px_8px_0px_#e11d48] bg-[#0f172a] overflow-hidden">
          {/* Chapter 1 Title Overlay when player enters / begins moving */}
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

          {/* Pokémon-Style Field Dialogue Box */}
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

        {/* Bottom Controls Bar: D-Pad + Interact + Start Adventure Shortcut */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Compact Touch/Mouse D-Pad + Keyboard Hint */}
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

          {/* Context Action Buttons */}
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
