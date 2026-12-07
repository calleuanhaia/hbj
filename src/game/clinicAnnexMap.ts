import { Direction } from './hospitalMap';
import { RetroCharacterId, RetroHardwareKind } from './retroCharacters';

export type AnnexTileKind =
  | 'wall'
  | 'floor'
  | 'hall_tile'
  | 'carpet'
  | 'desk'
  | 'locker'
  | 'mri'
  | 'exit';

export interface AnnexPickupHotspot {
  id: string;
  title: string;
  x: number;
  y: number;
  charId: RetroCharacterId;
  hardwareKind: RetroHardwareKind;
  isUltraRare: boolean;
  dialogText: string;
}

export interface GuardWaypoint {
  x: number; // pixel x
  y: number; // pixel y
}

export interface AnnexGuardSpec {
  id: string;
  name: string;
  enemyIdx: number;
  waypoints: GuardWaypoint[];
  speed: number;
  visionRangePx: number;
  visionHalfAngleRad: number;
}

export interface AnnexGuardRuntime {
  id: string;
  name: string;
  enemyIdx: number;
  x: number;
  y: number;
  angleRad: number;
  facingRight: boolean;
  waypointIndex: number;
  alerted: boolean;
  cooldownUntil: number;
  visionRangePx: number;
  visionHalfAngleRad: number;
}

// 20 cols x 13 rows Old Clinic Annex & Arcade Wing
// W = wall, H = patrol hallway, C = stealth carpet, D = arcade/CRT desk, L = archive shelf/locker, M = server/CRT tower, E = Annex Exit Portal
const ANNEX_RAW_MAP = [
  'WWWWWWWWWWWWWWWWWWWW',
  'W..D.W.L..L..W.D..EW',
  'W....W.......W.....W',
  'W.M..W..D.D..W....LW',
  'WWW.WW.WW.WW.WWW.WWW',
  'W...HHHHHHHHHHHH...W',
  'W...HHHHHHHHHHHH...W',
  'WWW.WW.HHHHHH.WW.WWW',
  'W.L..W.CCCCCC.W..M.W',
  'W....W.CCDDCC.W....W',
  'W.D..W.CCCCCC.W..D.W',
  'W....W........W....W',
  'WWWWWWWWWWWWWWWWWWWW',
];

export const VAULT_DOOR_TILE = { col: 16, row: 4 };

export const ANNEX_COLS = ANNEX_RAW_MAP[0].length;
export const ANNEX_ROWS = ANNEX_RAW_MAP.length;
export const ANNEX_TILE_SIZE = 46;

export function parseAnnexTile(ch: string): AnnexTileKind {
  switch (ch) {
    case 'W':
      return 'wall';
    case 'H':
      return 'hall_tile';
    case 'C':
      return 'carpet';
    case 'D':
      return 'desk';
    case 'L':
      return 'locker';
    case 'M':
      return 'mri';
    case 'E':
      return 'exit';
    default:
      return 'floor';
  }
}

export const ANNEX_GRID: AnnexTileKind[][] = ANNEX_RAW_MAP.map((row) =>
  row.split('').map(parseAnnexTile)
);

const ANNEX_SOLID_TILES = new Set<AnnexTileKind>([
  'wall',
  'desk',
  'locker',
  'mri',
]);

export function isAnnexTileWalkable(col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= ANNEX_COLS || row >= ANNEX_ROWS) {
    return false;
  }
  return !ANNEX_SOLID_TILES.has(ANNEX_GRID[row][col]);
}

export function canMoveAnnexRect(
  px: number,
  py: number,
  radius = 13,
  isVaultUnlocked = true
): boolean {
  const corners = [
    [px - radius, py - radius],
    [px + radius, py - radius],
    [px - radius, py + radius],
    [px + radius, py + radius],
  ];
  return corners.every(([cx, cy]) => {
    const col = Math.floor(cx / ANNEX_TILE_SIZE);
    const row = Math.floor(cy / ANNEX_TILE_SIZE);
    if (
      !isVaultUnlocked &&
      col === VAULT_DOOR_TILE.col &&
      row === VAULT_DOOR_TILE.row
    ) {
      return false;
    }
    return isAnnexTileWalkable(col, row);
  });
}

export function getAnnexRoomName(px: number, py: number): string {
  const col = Math.floor(px / ANNEX_TILE_SIZE);
  const row = Math.floor(py / ANNEX_TILE_SIZE);
  if (row <= 4) {
    if (col <= 5) return 'Retro Breakroom (SNES)';
    if (col <= 13) return 'Cartridge Archive';
    return 'PS2 Vault & Annex Exit';
  }
  if (row <= 7) return 'Patrolled Stealth Corridor';
  if (col <= 5) return 'Mega Drive Storage';
  if (col <= 14) return 'Cardboard Box Entry Bay';
  return 'CRT Server Wing';
}

export const ANNEX_PLAYER_START = {
  x: 9 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2,
  y: 11 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2,
  dir: 'up' as Direction,
};

export const ANNEX_EXIT_TILE = { x: 18, y: 1 };

export const CJ_SPAWN_CANDIDATES: ReadonlyArray<{ x: number; y: number; roomHint: string }> = [
  { x: 1, y: 1, roomHint: 'Retro Breakroom NW corner' },
  { x: 12, y: 1, roomHint: 'Cartridge Archive NE shelf' },
  { x: 1, y: 11, roomHint: 'Mega Drive Storage SW alcove' },
  { x: 18, y: 11, roomHint: 'CRT Server Wing SE corner' },
  { x: 15, y: 9, roomHint: 'CRT Server Wing alley' },
];

export function pickRandomCjSpawn(rng: () => number = Math.random): {
  x: number;
  y: number;
  roomHint: string;
} {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * CJ_SPAWN_CANDIDATES.length);
  return CJ_SPAWN_CANDIDATES[idx];
}

export function createAnnexPickups(cjTile: { x: number; y: number }): AnnexPickupHotspot[] {
  return [
    {
      id: 'annex_yoshi_snes',
      title: 'SNES Cartridge: Super Mario World',
      x: 2,
      y: 2,
      charId: 'yoshi_snes',
      hardwareKind: 'cartridge_snes',
      isUltraRare: false,
      dialogText:
        'Picked up SUPER MARIO WORLD (SNES)! Yoshi is now ready to hatch into any Pokémon-style battle!',
    },
    {
      id: 'annex_sonic_md',
      title: 'Mega Drive Cartridge: Sonic the Hedgehog 1',
      x: 3,
      y: 9,
      charId: 'sonic_md',
      hardwareKind: 'cartridge_md',
      isUltraRare: false,
      dialogText:
        'Picked up SONIC THE HEDGEHOG 1 (Mega Drive)! Sonic joined your squad with Supersonic Spin Dash!',
    },
    {
      id: 'annex_makoto_ps2',
      title: 'PS2 DVD Case: Persona 3 FES',
      x: 16,
      y: 2,
      charId: 'makoto_ps2',
      hardwareKind: 'dvd_ps2',
      isUltraRare: false,
      dialogText:
        'Picked up PERSONA 3 FES (PS2 DVD)! Makoto Yuki joined your squad — Velvet Diarama & Thanatos await!',
    },
    {
      id: 'annex_cj_ps2',
      title: 'ULTRA RARE PS2 DVD: GTA San Andreas',
      x: cjTile.x,
      y: cjTile.y,
      charId: 'cj_ps2',
      hardwareKind: 'dvd_ps2',
      isUltraRare: true,
      dialogText:
        'ULTRA RARE FIND! GTA: SAN ANDREAS (PS2 DVD)! CJ unlocked! Secret tip: in battle as CJ, type "kurwa" once per fight for a 1-Round Immortal God-Mode moveset!',
    },
  ];
}

const tc = (col: number) => col * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
const tr = (row: number) => row * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;

export const ANNEX_GUARD_SPECS: AnnexGuardSpec[] = [
  {
    id: 'guard_hall_west',
    name: 'Corridor Patrol West',
    enemyIdx: 0,
    waypoints: [
      { x: tc(3), y: tr(5) },
      { x: tc(11), y: tr(5) },
      { x: tc(11), y: tr(6) },
      { x: tc(3), y: tr(6) },
    ],
    speed: 78,
    visionRangePx: 142,
    visionHalfAngleRad: Math.PI / 5.5,
  },
  {
    id: 'guard_archive',
    name: 'Archive Sentinel',
    enemyIdx: 1,
    waypoints: [
      { x: tc(7), y: tr(2) },
      { x: tc(11), y: tr(2) },
    ],
    speed: 68,
    visionRangePx: 130,
    visionHalfAngleRad: Math.PI / 5,
  },
  {
    id: 'guard_east',
    name: 'CRT Wing Watcher',
    enemyIdx: 0,
    waypoints: [
      { x: tc(16), y: tr(5) },
      { x: tc(16), y: tr(10) },
    ],
    speed: 74,
    visionRangePx: 135,
    visionHalfAngleRad: Math.PI / 5.2,
  },
];

export function createInitialGuards(): AnnexGuardRuntime[] {
  return ANNEX_GUARD_SPECS.map((spec) => {
    const start = spec.waypoints[0];
    const next = spec.waypoints[1] ?? start;
    const angleRad = Math.atan2(next.y - start.y, next.x - start.x);
    return {
      id: spec.id,
      name: spec.name,
      enemyIdx: spec.enemyIdx,
      x: start.x,
      y: start.y,
      angleRad,
      facingRight: Math.cos(angleRad) >= 0,
      waypointIndex: 1 % spec.waypoints.length,
      alerted: false,
      cooldownUntil: 0,
      visionRangePx: spec.visionRangePx,
      visionHalfAngleRad: spec.visionHalfAngleRad,
    };
  });
}

export function stepGuards(
  guards: AnnexGuardRuntime[],
  dt: number
): AnnexGuardRuntime[] {
  return guards.map((guard, idx) => {
    const spec = ANNEX_GUARD_SPECS[idx];
    const target = spec.waypoints[guard.waypointIndex];
    const dx = target.x - guard.x;
    const dy = target.y - guard.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 4) {
      const nextIdx = (guard.waypointIndex + 1) % spec.waypoints.length;
      const nextTarget = spec.waypoints[nextIdx];
      const nextAngle = Math.atan2(nextTarget.y - target.y, nextTarget.x - target.x);
      return {
        ...guard,
        x: target.x,
        y: target.y,
        waypointIndex: nextIdx,
        angleRad: nextAngle,
        facingRight: Math.cos(nextAngle) >= 0,
      };
    }

    const step = Math.min(dist, spec.speed * dt);
    const angleRad = Math.atan2(dy, dx);
    return {
      ...guard,
      x: guard.x + (dx / dist) * step,
      y: guard.y + (dy / dist) * step,
      angleRad,
      facingRight: Math.cos(angleRad) >= 0,
    };
  });
}

function hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(dist / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x1 + (x2 - x1) * t;
    const sy = y1 + (y2 - y1) * t;
    const col = Math.floor(sx / ANNEX_TILE_SIZE);
    const row = Math.floor(sy / ANNEX_TILE_SIZE);
    if (col < 0 || row < 0 || col >= ANNEX_COLS || row >= ANNEX_ROWS) {
      return false;
    }
    if (ANNEX_GRID[row][col] === 'wall') {
      return false;
    }
  }
  return true;
}

export function normalizeAngleDiff(a: number, b: number): number {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function isPlayerInGuardVision(
  guard: Pick<
    AnnexGuardRuntime,
    'x' | 'y' | 'angleRad' | 'visionRangePx' | 'visionHalfAngleRad'
  >,
  px: number,
  py: number,
  isBoxHidden: boolean
): boolean {
  // Cardboard box stealth blocks guard detection inside vision cones!
  if (isBoxHidden) {
    return false;
  }
  const dx = px - guard.x;
  const dy = py - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist > guard.visionRangePx) {
    return false;
  }
  if (dist < 20) {
    return true;
  }
  const angleToPlayer = Math.atan2(dy, dx);
  if (normalizeAngleDiff(angleToPlayer, guard.angleRad) > guard.visionHalfAngleRad) {
    return false;
  }
  return hasLineOfSight(guard.x, guard.y, px, py);
}

export function findNearbyAnnexPickup(
  px: number,
  py: number,
  pickups: AnnexPickupHotspot[],
  collectedIds: string[]
): AnnexPickupHotspot | null {
  let best: AnnexPickupHotspot | null = null;
  let bestDist = Infinity;
  for (const spot of pickups) {
    if (collectedIds.includes(spot.id)) continue;
    const cx = spot.x * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
    const cy = spot.y * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
    const dist = Math.hypot(cx - px, cy - py);
    if (dist <= 54 && dist < bestDist) {
      bestDist = dist;
      best = spot;
    }
  }
  return best;
}

export function isNearVaultDoor(px: number, py: number): boolean {
  const vx = VAULT_DOOR_TILE.col * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  const vy = VAULT_DOOR_TILE.row * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  return Math.hypot(vx - px, vy - py) <= 62;
}

export function isNearAnnexExit(px: number, py: number): boolean {
  const ex = ANNEX_EXIT_TILE.x * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  const ey = ANNEX_EXIT_TILE.y * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  const bx = 17 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  const by = 1 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  return Math.min(Math.hypot(ex - px, ey - py), Math.hypot(bx - px, by - py)) <= 64;
}
