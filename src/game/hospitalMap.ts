import { ReItemId } from './inventory';
import { RetroCharacterId, RetroHardwareKind } from './retroCharacters';

export type TileKind =
  | 'wall'
  | 'floor'
  | 'hall_tile'
  | 'carpet'
  | 'desk'
  | 'bed'
  | 'plant'
  | 'mri'
  | 'locker'
  | 'exit';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface HospitalHotspot {
  id: string;
  title: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  kind: 'house' | 'pickup' | 'inspect' | 'exit' | 'spin_door' | 'locker';
  itemId?: ReItemId;
  cartridgeId?: RetroCharacterId;
  hardwareKind?: RetroHardwareKind;
  lockerId?: string;
  dialogText?: string;
}

// 20 cols x 13 rows top-down multi-room hospital layout
// Rooms:
//  - Top-Left (cols 1-4, rows 1-3): Pharmacy & Bio Lab
//  - Top-Center (cols 6-10, rows 1-3): Records & Locker Room (L = lockers)
//  - Top-Right (cols 12-18, rows 1-3): Exam Room 2 (House + Mountain Portal)
//  - Center (cols 1-18, rows 5-6): Main East-West Corridor
//  - Bottom-Left (cols 1-4, rows 8-11): Exam Room 1
//  - Bottom-Center (cols 6-13, rows 8-11): Waiting Lobby
//  - Bottom-Right (cols 15-18, rows 8-11): Radiology & Spin Research Wing
const RAW_MAP = [
  'WWWWWWWWWWWWWWWWWWWW',
  'WL.DLW.LL..W..B...EW',
  'W....W.....W.......W',
  'W.P..W.....W.......W',
  'WWW.WW.WW.WWW.WW.WWW',
  'W...HHHHHHHHHHHH...W',
  'W...HHHHHHHHHHHH...W',
  'WWW.WW.HHHHHH.WW.WWW',
  'W.B..W.CCHHCC.W..M.W',
  'W....W.CCHHCC.W....W',
  'W.D..W.CCHHCC.W.P..W',
  'WL..LW.......LW...LW',
  'WWWWWWWWWWWWWWWWWWWW',
];

export const MAP_COLS = RAW_MAP[0].length;
export const MAP_ROWS = RAW_MAP.length;
export const TILE_SIZE = 46;

export function parseTile(ch: string): TileKind {
  switch (ch) {
    case 'W':
      return 'wall';
    case 'H':
      return 'hall_tile';
    case 'C':
      return 'carpet';
    case 'D':
      return 'desk';
    case 'B':
      return 'bed';
    case 'P':
      return 'plant';
    case 'M':
      return 'mri';
    case 'L':
      return 'locker';
    case 'E':
      return 'exit';
    default:
      return 'floor';
  }
}

export const HOSPITAL_GRID: TileKind[][] = RAW_MAP.map((row) =>
  row.split('').map(parseTile)
);

export const SOLID_TILES = new Set<TileKind>([
  'wall',
  'desk',
  'bed',
  'plant',
  'mri',
  'locker',
]);

export function isTileWalkable(col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= MAP_COLS || row >= MAP_ROWS) {
    return false;
  }
  return !SOLID_TILES.has(HOSPITAL_GRID[row][col]);
}

export const HOUSE_TILE = { x: 15, y: 2 };
export const SPIN_DOOR_ROW = 7;
export const SPIN_DOOR_COLS = [16] as const;

export function canMoveRect(
  px: number,
  py: number,
  radius = 13,
  isSpinDoorUnlocked = false
): boolean {
  const houseCx = HOUSE_TILE.x * TILE_SIZE + TILE_SIZE / 2;
  const houseCy = HOUSE_TILE.y * TILE_SIZE + TILE_SIZE / 2;
  if (Math.abs(px - houseCx) < 25 && Math.abs(py - houseCy) < 25) {
    return false;
  }

  const corners = [
    [px - radius, py - radius],
    [px + radius, py - radius],
    [px - radius, py + radius],
    [px + radius, py + radius],
  ];
  return corners.every(([cx, cy]) => {
    const col = Math.floor(cx / TILE_SIZE);
    const row = Math.floor(cy / TILE_SIZE);
    if (
      !isSpinDoorUnlocked &&
      row === SPIN_DOOR_ROW &&
      (SPIN_DOOR_COLS as readonly number[]).includes(col)
    ) {
      return false;
    }
    return isTileWalkable(col, row);
  });
}

export function getHospitalRoomName(px: number, py: number): string {
  const col = Math.floor(px / TILE_SIZE);
  const row = Math.floor(py / TILE_SIZE);

  if (row <= 4) {
    if (col <= 5) return 'Pharmacy & Bio Lab';
    if (col <= 11) return 'Records & Locker Room';
    return 'Exam Room 2 (Dr. House)';
  }
  if (row <= 7) {
    return 'Main Hospital Corridor';
  }
  if (col <= 5) return 'Exam Room 1';
  if (col <= 14) return 'Waiting Lobby';
  return 'Radiology & Spin Wing';
}

export const HOSPITAL_HOTSPOTS: HospitalHotspot[] = [
  {
    id: 'dr_house',
    title: 'Dr. Gregory House',
    x: 15,
    y: 2,
    kind: 'house',
  },
  {
    id: 'locker_pharmacy',
    title: 'Pharmacy Supply Locker',
    x: 4,
    y: 1,
    kind: 'locker',
    lockerId: 'locker_pharmacy',
  },
  {
    id: 'locker_bio_safe',
    title: 'Bio-Lab Cryo Safe (PIN)',
    x: 1,
    y: 1,
    kind: 'locker',
    lockerId: 'locker_bio_safe',
  },
  {
    id: 'locker_records_7',
    title: 'Records Locker #7 (Brass Key)',
    x: 7,
    y: 1,
    kind: 'locker',
    lockerId: 'locker_records_7',
  },
  {
    id: 'locker_records_8',
    title: 'Records Locker #8 (Jammed)',
    x: 8,
    y: 1,
    kind: 'locker',
    lockerId: 'locker_records_8',
  },
  {
    id: 'locker_exam1_supply',
    title: 'Exam Room 1 Cabinet',
    x: 1,
    y: 11,
    kind: 'locker',
    lockerId: 'locker_exam1_supply',
  },
  {
    id: 'locker_exam1_jammed',
    title: 'Biohazard Closet #4 (Jammed)',
    x: 4,
    y: 11,
    kind: 'locker',
    lockerId: 'locker_exam1_jammed',
  },
  {
    id: 'locker_lobby',
    title: 'Lobby Staff Cabinet',
    x: 13,
    y: 11,
    kind: 'locker',
    lockerId: 'locker_lobby',
  },
  {
    id: 'locker_spin_safe',
    title: 'Spin Wing Vault Locker (Silver Key)',
    x: 18,
    y: 11,
    kind: 'locker',
    lockerId: 'locker_spin_safe',
  },
  {
    id: 'inspect_mri',
    title: 'MRI Machine',
    x: 17,
    y: 8,
    kind: 'inspect',
    dialogText:
      'The MRI machine is humming to One-Winged Angel. Somebody taped a sticky note: "NO METAL KATANAS NEAR MAGNETS."',
  },
  {
    id: 'inspect_plant_pharmacy',
    title: 'Pharmacy Fern',
    x: 2,
    y: 3,
    kind: 'inspect',
    dialogText:
      'A plastic hospital fern. Still feels oddly nostalgic, like an old Raccoon City save room.',
  },
  {
    id: 'spin_wing_door',
    title: 'Sealed Spin Wing Door',
    x: 16,
    y: 7,
    kind: 'spin_door',
  },
  {
    id: 'pickup_retro_mario',
    title: 'NES Cartridge: Super Mario Bros.',
    x: 6,
    y: 9,
    kind: 'pickup',
    cartridgeId: 'mario_nes',
    hardwareKind: 'cartridge_nes',
    dialogText:
      'Picked up an 8-bit NES Cartridge: SUPER MARIO BROS.! Mario joined your Retro Squad! Keep an eye out for more SNES, Mega Drive & PS2 discs later in the Clinic Annex.',
  },
  {
    id: 'mountain_exit',
    title: 'Portal to Mt. Differential',
    x: 18,
    y: 1,
    kind: 'exit',
  },
];

export const INITIAL_PLAYER_POS = {
  x: 10 * TILE_SIZE + TILE_SIZE / 2,
  y: 10 * TILE_SIZE + TILE_SIZE / 2,
  dir: 'up' as Direction,
};

export const HOUSE_RETURN_POS = {
  x: 15 * TILE_SIZE + TILE_SIZE / 2,
  y: 3 * TILE_SIZE + TILE_SIZE / 2,
  dir: 'up' as Direction,
};

export function findNearbyHotspot(
  px: number,
  py: number,
  dir: Direction,
  collectedIds: string[],
  isSpinDoorUnlocked = false
): HospitalHotspot | null {
  const reachOffset = 34;
  const targetX =
    px + (dir === 'left' ? -reachOffset : dir === 'right' ? reachOffset : 0);
  const targetY =
    py + (dir === 'up' ? -reachOffset : dir === 'down' ? reachOffset : 0);

  let best: HospitalHotspot | null = null;
  let bestDist = Infinity;

  for (const spot of HOSPITAL_HOTSPOTS) {
    if (spot.kind === 'pickup' && collectedIds.includes(spot.id)) continue;
    if (spot.kind === 'spin_door' && isSpinDoorUnlocked) continue;
    const cx = spot.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = spot.y * TILE_SIZE + TILE_SIZE / 2;

    const distToPlayer = Math.hypot(cx - px, cy - py);
    const distToFacing = Math.hypot(cx - targetX, cy - targetY);
    const effectiveDist = Math.min(distToPlayer, distToFacing);
    const maxReach = spot.kind === 'spin_door' ? 66 : 58;

    if (effectiveDist <= maxReach && effectiveDist < bestDist) {
      bestDist = effectiveDist;
      best = spot;
    }
  }

  return best;
}
