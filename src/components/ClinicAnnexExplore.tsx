import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Flame,
  Hand,
  Lock,
  Swords,
} from 'lucide-react';
import { playLevelUp, playUiTick, playWeaknessHit } from '../game/audio';
import {
  ANNEX_COLS,
  ANNEX_EXIT_TILE,
  ANNEX_GRID,
  ANNEX_GUARD_SPECS,
  ANNEX_PLAYER_START,
  ANNEX_ROWS,
  ANNEX_TILE_SIZE,
  AnnexGuardRuntime,
  AnnexPickupHotspot,
  canMoveAnnexRect,
  createAnnexPickups,
  createInitialGuards,
  findNearbyAnnexPickup,
  getAnnexRoomName,
  isNearAnnexExit,
  isNearVaultDoor,
  isPlayerInGuardVision,
  pickRandomCjSpawn,
  stepGuards,
  VAULT_DOOR_TILE,
} from '../game/clinicAnnexMap';
import { Direction } from '../game/hospitalMap';
import {
  drawAnnexGuardSprite,
  drawCardboardBoxJulia,
  drawDetailedHospitalTile,
  drawDrBowserPixelSprite,
  drawJuliaPixelSprite,
  drawRetroHardwarePickup,
} from '../game/pixelSprites';
import {
  DR_BOWSER_ENEMY_IDX,
  getShortConsoleLabel,
  RETRO_CHARACTERS,
  RetroCharacterId,
} from '../game/retroCharacters';
import { DrBowserCutscene } from './DrBowserCutscene';
import { PokemonRetroBattle } from './PokemonRetroBattle';

interface ClinicAnnexExploreProps {
  unlockedRetroChars: RetroCharacterId[];
  collectedIds: string[];
  hasSteelBall?: boolean;
  isPaused: boolean;
  isInventoryOpen: boolean;
  initialBattleOpen?: boolean;
  initialBowserCutscene?: boolean;
  onUnlockRetroCharacter: (spotId: string, charId: RetroCharacterId) => void;
  onComplete: () => void;
}

export function ClinicAnnexExplore({
  unlockedRetroChars,
  collectedIds,
  hasSteelBall = false,
  isPaused,
  isInventoryOpen,
  initialBattleOpen = false,
  initialBowserCutscene = false,
  onUnlockRetroCharacter,
  onComplete,
}: ClinicAnnexExploreProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Pick one hidden coordinate per run for the ultra-rare PS2 GTA: San Andreas (CJ) DVD
  const cjSpawn = useMemo(() => pickRandomCjSpawn(), []);
  const pickups = useMemo(() => createAnnexPickups(cjSpawn), [cjSpawn]);

  const [isBoxHidden, setIsBoxHidden] = useState(false);
  const [currentRoom, setCurrentRoom] = useState(() =>
    getAnnexRoomName(ANNEX_PLAYER_START.x, ANNEX_PLAYER_START.y)
  );
  const [nearbyPickup, setNearbyPickup] = useState<AnnexPickupHotspot | null>(null);
  const [nearExit, setNearExit] = useState(false);
  const [nearVaultDoor, setNearVaultDoor] = useState(false);
  const [showBowserCutscene, setShowBowserCutscene] = useState(initialBowserCutscene);
  const [bannerState, setBannerState] = useState<'showing' | 'fading' | 'hidden'>(
    initialBattleOpen || initialBowserCutscene ? 'hidden' : 'showing'
  );
  const [fieldDialog, setFieldDialog] = useState<string | null>(
    'Use [C] Cardboard Box to sneak around and grab Retro Cartridges & PS2 DVDs first — then DEFEAT ALL 3 GUARDS to unlock the Boss Vault Door at the NE corner!'
  );
  const [activeBattle, setActiveBattle] = useState<{
    nonce: number;
    enemyIdx: number;
    guardId: string | null;
    triggerLabel: string;
  } | null>(() =>
    initialBattleOpen
      ? {
          nonce: 1,
          enemyIdx: 0,
          guardId: null,
          triggerLabel: 'RETRO ARENA TEST! Throw your Cartridge / PS2 Disc!',
        }
      : null
  );
  const [defeatedGuardIds, setDefeatedGuardIds] = useState<string[]>([]);

  useEffect(() => {
    if (bannerState !== 'showing') return;
    const t1 = window.setTimeout(() => setBannerState('fading'), 2400);
    const t2 = window.setTimeout(() => setBannerState('hidden'), 2900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [bannerState]);

  const simRef = useRef({
    x: ANNEX_PLAYER_START.x,
    y: ANNEX_PLAYER_START.y,
    dir: ANNEX_PLAYER_START.dir as Direction,
    walkDist: 0,
    keys: new Set<string>(),
    isMoving: false,
    guards: createInitialGuards() as AnnexGuardRuntime[],
  });

  const propsRef = useRef({
    isBoxHidden,
    collectedIds,
    isPaused,
    isInventoryOpen,
    activeBattle,
    showBowserCutscene,
    fieldDialog,
    defeatedGuardIds,
    pickups,
    onUnlockRetroCharacter,
    onComplete,
  });

  useEffect(() => {
    propsRef.current = {
      isBoxHidden,
      collectedIds,
      isPaused,
      isInventoryOpen,
      activeBattle,
      showBowserCutscene,
      fieldDialog,
      defeatedGuardIds,
      pickups,
      onUnlockRetroCharacter,
      onComplete,
    };
  }, [
    isBoxHidden,
    collectedIds,
    isPaused,
    isInventoryOpen,
    activeBattle,
    showBowserCutscene,
    fieldDialog,
    defeatedGuardIds,
    pickups,
    onUnlockRetroCharacter,
    onComplete,
  ]);

  const toggleBox = () => {
    if (
      propsRef.current.isPaused ||
      propsRef.current.isInventoryOpen ||
      propsRef.current.activeBattle ||
      propsRef.current.showBowserCutscene
    ) {
      return;
    }
    playUiTick();
    setIsBoxHidden((prev) => !prev);
  };

  const handleInteract = () => {
    if (
      propsRef.current.isPaused ||
      propsRef.current.isInventoryOpen ||
      propsRef.current.activeBattle ||
      propsRef.current.showBowserCutscene
    ) {
      return;
    }
    if (fieldDialog) {
      playUiTick();
      setFieldDialog(null);
      return;
    }
    const spot = findNearbyAnnexPickup(
      simRef.current.x,
      simRef.current.y,
      propsRef.current.pickups,
      propsRef.current.collectedIds
    );
    if (spot) {
      playLevelUp();
      propsRef.current.onUnlockRetroCharacter(spot.id, spot.charId);
      setFieldDialog(spot.dialogText);
      return;
    }
    const isVaultUnlocked =
      propsRef.current.defeatedGuardIds.length >= ANNEX_GUARD_SPECS.length;
    if (!isVaultUnlocked && isNearVaultDoor(simRef.current.x, simRef.current.y)) {
      const remaining =
        ANNEX_GUARD_SPECS.length - propsRef.current.defeatedGuardIds.length;
      playUiTick();
      setFieldDialog(
        `Boss Vault Door is SEALED! Defeat all 3 patrolling guards (${remaining} remaining) to open the door!`
      );
      return;
    }
    if (isNearAnnexExit(simRef.current.x, simRef.current.y)) {
      playUiTick();
      setShowBowserCutscene(true);
    }
  };

  const interactRef = useRef(handleInteract);
  interactRef.current = handleInteract;
  const toggleBoxRef = useRef(toggleBox);
  toggleBoxRef.current = toggleBox;

  useEffect(() => {
    const clearKeys = () => simRef.current.keys.clear();

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        propsRef.current.isPaused ||
        propsRef.current.isInventoryOpen ||
        propsRef.current.activeBattle ||
        propsRef.current.showBowserCutscene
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
      } else if (lower === 'c' || e.key === 'Shift') {
        e.preventDefault();
        toggleBoxRef.current();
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
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, []);

  // Main 60Hz Stealth Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastPickupId: string | null = null;
    let lastNearExit = false;
    let lastNearVault = false;
    let lastRoom = '';

    const staticBg = document.createElement('canvas');
    staticBg.width = canvas.width;
    staticBg.height = canvas.height;
    const bgCtx = staticBg.getContext('2d');
    if (bgCtx) {
      bgCtx.imageSmoothingEnabled = false;
      for (let r = 0; r < ANNEX_ROWS; r++) {
        for (let c = 0; c < ANNEX_COLS; c++) {
          const tile = ANNEX_GRID[r][c];
          if (tile !== 'exit') {
            drawDetailedHospitalTile(bgCtx, tile, c, r, ANNEX_TILE_SIZE, 0, false);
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
        activeBattle: battleOpen,
        showBowserCutscene: cutsceneOpen,
        fieldDialog: dialogOpen,
        isBoxHidden: boxed,
        collectedIds: picked,
        defeatedGuardIds: downedGuards,
        pickups: currentPickups,
      } = propsRef.current;

      sim.isMoving = false;
      const canSimulate = !paused && !invOpen && !battleOpen && !cutsceneOpen && !dialogOpen;

      if (canSimulate) {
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
          // Slightly slower sneaky shuffle when inside Cardboard Box
          const speed = boxed ? 115 : 178;
          const stepX = (dx / len) * speed * dt;
          const stepY = (dy / len) * speed * dt;
          const vaultUnlocked = downedGuards.length >= ANNEX_GUARD_SPECS.length;
          if (canMoveAnnexRect(sim.x + stepX, sim.y, 13, vaultUnlocked)) {
            sim.x += stepX;
            sim.walkDist += Math.abs(stepX);
          }
          if (canMoveAnnexRect(sim.x, sim.y + stepY, 13, vaultUnlocked)) {
            sim.y += stepY;
            sim.walkDist += Math.abs(stepY);
          }
        }

        // Advance patrolling guards & check vision cones
        sim.guards = stepGuards(sim.guards, dt);
        for (const guard of sim.guards) {
          if (downedGuards.includes(guard.id)) continue;
          if (now < guard.cooldownUntil) continue;
          const spotted = isPlayerInGuardVision(guard, sim.x, sim.y, boxed);
          guard.alerted = spotted;
          if (spotted) {
            playWeaknessHit();
            setActiveBattle({
              nonce: Math.round(now) + 1,
              enemyIdx: guard.enemyIdx,
              guardId: guard.id,
              triggerLabel: `! ${guard.name} spotted Julia! Throw a Retro Fighter!`,
            });
            break;
          }
        }
      }

      const roomLabel = getAnnexRoomName(sim.x, sim.y);
      if (roomLabel !== lastRoom) {
        lastRoom = roomLabel;
        setCurrentRoom(roomLabel);
      }

      const foundSpot = findNearbyAnnexPickup(sim.x, sim.y, currentPickups, picked);
      const foundId = foundSpot?.id ?? null;
      if (foundId !== lastPickupId) {
        lastPickupId = foundId;
        setNearbyPickup(foundSpot);
      }

      const exitCheck = isNearAnnexExit(sim.x, sim.y);
      if (exitCheck !== lastNearExit) {
        lastNearExit = exitCheck;
        setNearExit(exitCheck);
      }

      const vaultCheck = isNearVaultDoor(sim.x, sim.y);
      if (vaultCheck !== lastNearVault) {
        lastNearVault = vaultCheck;
        setNearVaultDoor(vaultCheck);
      }

      // Render Annex Canvas
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticBg, 0, 0);

      const vaultUnlocked = downedGuards.length >= ANNEX_GUARD_SPECS.length;
      const guardsLeft = ANNEX_GUARD_SPECS.length - downedGuards.length;
      const blinkDoor = Math.floor(now * 0.006) % 2 === 0;

      // Render Sealed Vault Laser Door at (16, 4) until all 3 sentinels are defeated
      if (!vaultUnlocked) {
        const vx = VAULT_DOOR_TILE.col * ANNEX_TILE_SIZE;
        const vy = VAULT_DOOR_TILE.row * ANNEX_TILE_SIZE;
        ctx.fillStyle = '#2a0912';
        ctx.fillRect(vx + 2, vy + 4, ANNEX_TILE_SIZE - 4, ANNEX_TILE_SIZE - 8);
        ctx.strokeStyle = blinkDoor ? '#ef4444' : '#facc15';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(vx + 3, vy + 5, ANNEX_TILE_SIZE - 6, ANNEX_TILE_SIZE - 10);
        ctx.fillStyle = blinkDoor ? 'rgba(239, 68, 68, 0.5)' : 'rgba(245, 158, 11, 0.35)';
        ctx.fillRect(vx + 5, vy + 12, ANNEX_TILE_SIZE - 10, 5);
        ctx.fillRect(vx + 5, vy + 29, ANNEX_TILE_SIZE - 10, 5);
        ctx.fillStyle = '#0b0e14';
        ctx.fillRect(vx + 4, vy + 15, ANNEX_TILE_SIZE - 8, 16);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${guardsLeft} FOE`, vx + ANNEX_TILE_SIZE / 2, vy + 26);
      }

      drawDetailedHospitalTile(
        ctx,
        'exit',
        ANNEX_EXIT_TILE.x,
        ANNEX_EXIT_TILE.y,
        ANNEX_TILE_SIZE,
        now,
        vaultUnlocked
      );

      // Dr. Bowser guarding the Exit Portal!
      drawDrBowserPixelSprite(
        ctx,
        17 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2,
        1 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2,
        now
      );

      // Guard vision cones (drawn beneath characters)
      for (const guard of sim.guards) {
        if (downedGuards.includes(guard.id)) continue;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(guard.x, guard.y);
        ctx.arc(
          guard.x,
          guard.y,
          guard.visionRangePx,
          guard.angleRad - guard.visionHalfAngleRad,
          guard.angleRad + guard.visionHalfAngleRad
        );
        ctx.closePath();
        ctx.fillStyle = guard.alerted
          ? 'rgba(239, 68, 68, 0.36)'
          : boxed
            ? 'rgba(148, 163, 184, 0.16)'
            : 'rgba(250, 204, 21, 0.24)';
        ctx.fill();
        ctx.strokeStyle = guard.alerted
          ? '#ef4444'
          : boxed
            ? '#64748b'
            : '#facc15';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Retro Cartridge & PS2 DVD Collectibles on floor
      const blink = Math.floor(now * 0.006) % 2 === 0;
      for (const spot of currentPickups) {
        if (picked.includes(spot.id)) continue;
        const sx = Math.round(spot.x * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2);
        const sy = Math.round(
          spot.y * ANNEX_TILE_SIZE +
            ANNEX_TILE_SIZE / 2 +
            Math.sin(now * 0.005 + spot.x) * 2
        );
        drawRetroHardwarePickup(
          ctx,
          sx,
          sy,
          spot.hardwareKind,
          blink,
          spot.isUltraRare
        );
      }

      // Draw Patrolling Guards + Julia (or Cardboard Box!)
      const activeGuards = sim.guards.filter((g) => !downedGuards.includes(g.id));
      for (const guard of activeGuards) {
        if (guard.y < sim.y) {
          drawAnnexGuardSprite(
            ctx,
            guard.x,
            guard.y,
            guard.facingRight,
            guard.alerted,
            boxed
          );
        }
      }

      if (boxed) {
        drawCardboardBoxJulia(ctx, sim.x, sim.y, sim.walkDist, sim.isMoving);
      } else {
        drawJuliaPixelSprite(ctx, sim.x, sim.y, sim.dir, sim.walkDist, sim.isMoving);
      }

      for (const guard of activeGuards) {
        if (guard.y >= sim.y) {
          drawAnnexGuardSprite(
            ctx,
            guard.x,
            guard.y,
            guard.facingRight,
            guard.alerted,
            boxed
          );
        }
      }

      // Highlight prompt
      if (foundSpot) {
        const fx = foundSpot.x * ANNEX_TILE_SIZE;
        const fy = foundSpot.y * ANNEX_TILE_SIZE;
        ctx.strokeStyle = foundSpot.isUltraRare ? '#10b981' : '#facc15';
        ctx.lineWidth = 3;
        ctx.strokeRect(fx + 2, fy + 2, ANNEX_TILE_SIZE - 4, ANNEX_TILE_SIZE - 4);
      } else if (exitCheck) {
        const fx = ANNEX_EXIT_TILE.x * ANNEX_TILE_SIZE;
        const fy = ANNEX_EXIT_TILE.y * ANNEX_TILE_SIZE;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(fx + 2, fy + 2, ANNEX_TILE_SIZE - 4, ANNEX_TILE_SIZE - 4);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const holdKey = (key: string, down: boolean) => {
    if (down) simRef.current.keys.add(key);
    else simRef.current.keys.delete(key);
  };

  const collectedRetroCount = unlockedRetroChars.length;
  const guardsDefeatedCount = defeatedGuardIds.length;
  const totalGuardsCount = ANNEX_GUARD_SPECS.length;
  const isVaultUnlocked = guardsDefeatedCount >= totalGuardsCount;
  const nextRemainingGuard = ANNEX_GUARD_SPECS.find(
    (g) => !defeatedGuardIds.includes(g.id)
  );

  return (
    <main className="relative min-h-screen w-full bg-[#0e1016] text-[#f8f6f0] pt-16 pb-6 px-4 flex flex-col items-center justify-center overflow-hidden">
      <div className="relative w-full max-w-5xl flex flex-col items-center gap-2.5">
        {/* Room & Stealth Status Strip */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#cbd5e1] px-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 bg-[#141720] border border-[#38bdf8] text-[#38bdf8] font-bold uppercase">
              {currentRoom}
            </span>
            <span
              className={`px-2 py-0.5 border font-bold uppercase ${
                isBoxHidden
                  ? 'bg-[#422006] border-[#facc15] text-[#fde047]'
                  : 'bg-[#141720] border-[#475569] text-[#cbd5e1]'
              }`}
            >
              {isBoxHidden ? 'CARDBOARD BOX: STEALTH ON' : 'EXPOSED · [C] BOX STEALTH'}
            </span>
            <span
              className={`px-2 py-0.5 border font-bold uppercase ${
                isVaultUnlocked
                  ? 'bg-[#052e16] border-[#22c55e] text-[#4ade80]'
                  : 'bg-[#450a0a] border-[#ef4444] text-[#fca5a5]'
              }`}
            >
              {isVaultUnlocked
                ? 'VAULT DOOR OPEN (3/3 FOES)'
                : `FOES CLEARED: ${guardsDefeatedCount} / ${totalGuardsCount}`}
            </span>
          </div>
          <span className="text-[#facc15] font-bold">
            Retro Squad: {collectedRetroCount} / 5 Unlocked
          </span>
        </div>

        {/* Collected Console Strip */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono">
          {(Object.keys(RETRO_CHARACTERS) as RetroCharacterId[]).map((charId) => {
            const def = RETRO_CHARACTERS[charId];
            const unlocked = unlockedRetroChars.includes(charId);
            return (
              <div
                key={charId}
                className={`px-2.5 py-1 border ${
                  unlocked
                    ? def.isUltraRare
                      ? 'bg-[#052e16] border-[#10b981] text-[#6ee7b7]'
                      : 'bg-[#172554] border-[#38bdf8] text-[#bae6fd]'
                    : 'bg-[#141720] border-[#334155] text-[#64748b]'
                }`}
              >
                {unlocked
                  ? `✓ ${def.name} (${getShortConsoleLabel(charId)})`
                  : def.isUltraRare
                    ? '★ ??? · Ultra Rare PS2'
                    : `○ ${def.gameTitle.slice(0, 14)} · ${getShortConsoleLabel(charId)}`}
              </div>
            );
          })}
        </div>

        {/* Canvas Container */}
        <div className="relative w-full border-2 border-[#f8f6f0] shadow-[8px_8px_0px_#e11d48] bg-[#0f172a] overflow-hidden">
          {(bannerState === 'showing' || bannerState === 'fading') && (
            <div
              aria-live="polite"
              className={`pointer-events-none absolute inset-x-0 top-5 z-30 flex justify-center px-4 transition-opacity duration-500 ${
                bannerState === 'fading' ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="bg-[#141720]/95 border-2 border-[#facc15] shadow-[6px_6px_0px_#e11d48] px-8 py-3.5 text-center">
                <p className="font-mono text-xs uppercase tracking-widest text-[#facc15]">
                  Chapter 2.5 · Stealth Wing
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                  ??????’s Hospital
                </h1>
              </div>
            </div>
          )}

          <canvas
            ref={canvasRef}
            data-testid="annex-canvas"
            width={ANNEX_COLS * ANNEX_TILE_SIZE}
            height={ANNEX_ROWS * ANNEX_TILE_SIZE}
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

        {/* Controls Bar */}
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

            <button
              type="button"
              onClick={toggleBox}
              className={`inline-flex items-center gap-2 px-3.5 py-2 border font-display text-base font-bold uppercase tracking-wider cursor-pointer ${
                isBoxHidden
                  ? 'bg-[#d97706] border-[#fef08a] text-[#0b0e14]'
                  : 'bg-[#141720] hover:bg-[#1e293b] border-[#b45309] text-[#fcd34d]'
              }`}
            >
              <Box className="w-4 h-4" />
              <span>{isBoxHidden ? '[C] Exit Box' : '[C] Cardboard Box'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!nearbyPickup && !nearExit && !(nearVaultDoor && !isVaultUnlocked)}
              onClick={handleInteract}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#f59e0b] hover:bg-[#d97706] disabled:opacity-40 disabled:cursor-not-allowed text-[#0e1016] font-display text-lg font-bold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              <span>
                {nearbyPickup
                  ? `Grab: ${nearbyPickup.title}`
                  : nearVaultDoor && !isVaultUnlocked
                    ? `Door Sealed (${totalGuardsCount - guardsDefeatedCount} Foes)`
                    : nearExit
                      ? 'Confront Owner [E]'
                      : 'Interact [E]'}
              </span>
            </button>

            <button
              type="button"
              disabled={!nextRemainingGuard}
              onClick={() => {
                if (!nextRemainingGuard) return;
                playWeaknessHit();
                setActiveBattle({
                  nonce: Date.now(),
                  enemyIdx: nextRemainingGuard.enemyIdx,
                  guardId: nextRemainingGuard.id,
                  triggerLabel: `! Julia ambushed ${nextRemainingGuard.name}!`,
                });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-45 disabled:cursor-not-allowed text-[#f8f6f0] font-display text-base font-bold uppercase tracking-wider border border-[#93c5fd] cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>
                {nextRemainingGuard
                  ? `Fight Sentinel (${totalGuardsCount - guardsDefeatedCount} left)`
                  : 'All Sentinels Cleared'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isVaultUnlocked) {
                  playUiTick();
                  setFieldDialog(
                    `Boss Vault Locked! Defeat all ${totalGuardsCount} patrolling guards first (${totalGuardsCount - guardsDefeatedCount} left) to open the door to ??????!`
                  );
                  return;
                }
                playUiTick();
                setShowBowserCutscene(true);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 font-display text-base font-bold uppercase tracking-wider border cursor-pointer ${
                isVaultUnlocked
                  ? 'bg-[#dc2626] hover:bg-[#b91c1c] text-[#f8f6f0] border-[#fef08a]'
                  : 'bg-[#291118] hover:bg-[#3f1620] text-[#fca5a5] border-[#ef4444]'
              }`}
            >
              {isVaultUnlocked ? (
                <Flame className="w-4 h-4 text-[#fef08a]" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#ef4444]" />
              )}
              <span>
                {isVaultUnlocked
                  ? 'Boss: ??????'
                  : `Vault Locked (${guardsDefeatedCount}/${totalGuardsCount})`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {showBowserCutscene && (
        <DrBowserCutscene
          hasSteelBall={hasSteelBall}
          isBlocked={isPaused || isInventoryOpen}
          onComplete={() => {
            setShowBowserCutscene(false);
            setActiveBattle({
              nonce: Date.now(),
              enemyIdx: DR_BOWSER_ENEMY_IDX,
              guardId: 'boss_dr_bowser',
              triggerLabel:
                'BOSS CHALLENGE! Dr. Bowser, M.D. of ??????’s Hospital steps up!',
            });
          }}
        />
      )}

      {activeBattle && (
        <PokemonRetroBattle
          key={activeBattle.nonce}
          unlockedCharacterIds={unlockedRetroChars}
          enemyIdx={activeBattle.enemyIdx}
          triggerLabel={activeBattle.triggerLabel}
          isBlocked={isPaused || isInventoryOpen}
          onVictory={() => {
            const defeatedId = activeBattle.guardId;
            setActiveBattle(null);
            if (defeatedId === 'boss_dr_bowser') {
              onComplete();
              return;
            }
            if (defeatedId) {
              setDefeatedGuardIds((prev) => {
                if (prev.includes(defeatedId)) return prev;
                const next = [...prev, defeatedId];
                if (
                  next.length >= ANNEX_GUARD_SPECS.length &&
                  prev.length < ANNEX_GUARD_SPECS.length
                ) {
                  playLevelUp();
                  setFieldDialog(
                    'ALL 3 SENTINELS DEFEATED! The NE Vault Laser Door is now UNLOCKED — go inside, grab Persona 3 FES (PS2), and confront the Boss!'
                  );
                }
                return next;
              });
            }
          }}
          onDefeat={() => {
            setActiveBattle((prev) =>
              prev
                ? {
                    ...prev,
                    nonce: prev.nonce + 1,
                    triggerLabel: 'Rematch! Throw your fighter!',
                  }
                : null
            );
          }}
          onEscape={() => {
            const escapedGuardId = activeBattle.guardId;
            if (escapedGuardId) {
              simRef.current.guards = simRef.current.guards.map((g) =>
                g.id === escapedGuardId
                  ? { ...g, alerted: false, cooldownUntil: performance.now() + 3500 }
                  : g
              );
            }
            setActiveBattle(null);
          }}
        />
      )}
    </main>
  );
}
