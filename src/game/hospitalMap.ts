import { ReItemId } from './inventory';

export type TileKind =
  | 'wall'
  | 'floor'
  | 'hall_tile'
  | 'carpet'
  | 'desk'
  | 'bed'
  | 'plant'
  | 'mri'
  | 'exit';

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface HospitalHotspot {
  id: string;
  title: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  kind: 'house' | 'pickup' | 'inspect' | 'exit';
  itemId?: ReItemId;
  dialogText?: string;
}

// 16 cols x 11 rows top-down hospital layout
// W = wall, . = clinical floor, H = hallway tile, C = carpet, D = desk, B = bed, P = plant, M = MRI, E = mountain exit
const RAW_MAP = [
  'WWWWWWWWWWWWWWWW',
  'W...D..W..B..MEW',
  'W......W.......W',
  'W.P....HHHHHH..W',
  'W...DD.HHHHHH..W',
  'WWW..W.HHHHHH..W',
  'W....HHHHHHHH..W',
  'W.B..HHHHHHHHP.W',
  'W....CCHHHHCC..W',
  'W.P..CCHHHHCC..W',
  'WWWWWWWWWWWWWWWW',
];

export const MAP_COLS = RAW_MAP[0].length;
export const MAP_ROWS = RAW_MAP.length;
export const TILE_SIZE = 48;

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
]);

export function isTileWalkable(col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= MAP_COLS || row >= MAP_ROWS) {
    return false;
  }
  return !SOLID_TILES.has(HOSPITAL_GRID[row][col]);
}

export const HOUSE_TILE = { x: 11, y: 2 };

export function canMoveRect(
  px: number,
  py: number,
  radius = 14
): boolean {
  const houseCx = HOUSE_TILE.x * TILE_SIZE + TILE_SIZE / 2;
  const houseCy = HOUSE_TILE.y * TILE_SIZE + TILE_SIZE / 2;
  if (Math.abs(px - houseCx) < 26 && Math.abs(py - houseCy) < 26) {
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
    return isTileWalkable(col, row);
  });
}

export const HOSPITAL_HOTSPOTS: HospitalHotspot[] = [
  {
    id: 'dr_house',
    title: 'Dr. Gregory House',
    x: 11,
    y: 2,
    kind: 'house',
  },
  {
    id: 'pickup_red_herb',
    title: 'Red Herb',
    x: 2,
    y: 9,
    kind: 'pickup',
    itemId: 'red_herb',
    dialogText:
      'Found a RED HERB tucked behind the waiting room fern! Try combining it with a Green Herb in your RE Case.',
  },
  {
    id: 'pickup_feather',
    title: 'Chocobo Feather',
    x: 1,
    y: 7,
    kind: 'pickup',
    itemId: 'chocobo_feather',
    dialogText:
      'Found a gleaming CHOCOBO FEATHER on the exam bed! House insists it came from Gold Saucer.',
  },
  {
    id: 'pickup_mints',
    title: 'House’s Tic-Tac Mints',
    x: 4,
    y: 1,
    kind: 'pickup',
    itemId: 'vicodin_mints',
    dialogText:
      'Found HOUSE’S TIC-TAC MINTS on the nurse’s station! Restores +35 SP in battle.',
  },
  {
    id: 'pickup_chart',
    title: 'ER Chart #404',
    x: 4,
    y: 4,
    kind: 'pickup',
    itemId: 'er_chart',
    dialogText:
      'Picked up ER CHART #404! "Notes: Lupus crossed out 47 times. Ridge Shadow weak to Elec; Summit Boss weak to Fire & Elec."',
  },
  {
    id: 'inspect_mri',
    title: 'MRI Machine',
    x: 13,
    y: 1,
    kind: 'inspect',
    dialogText:
      'The MRI machine is humming to One-Winged Angel. Somebody taped a sticky note: "NO METAL KATANAS NEAR MAGNETS."',
  },
  {
    id: 'inspect_plant',
    title: 'Suspicious Waiting Room Plant',
    x: 2,
    y: 3,
    kind: 'inspect',
    dialogText:
      'A plastic hospital fern. Still feels oddly nostalgic, like an old Raccoon City save room.',
  },
  {
    id: 'mountain_exit',
    title: 'Portal to Mt. Differential',
    x: 14,
    y: 1,
    kind: 'exit',
  },
];

export const INITIAL_PLAYER_POS = {
  x: 8 * TILE_SIZE + TILE_SIZE / 2,
  y: 8 * TILE_SIZE + TILE_SIZE / 2,
  dir: 'up' as Direction,
};

export const HOUSE_RETURN_POS = {
  x: 11 * TILE_SIZE + TILE_SIZE / 2,
  y: 3 * TILE_SIZE + TILE_SIZE / 2,
  dir: 'up' as Direction,
};

export function findNearbyHotspot(
  px: number,
  py: number,
  dir: Direction,
  collectedIds: string[]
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
    const cx = spot.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = spot.y * TILE_SIZE + TILE_SIZE / 2;

    const distToPlayer = Math.hypot(cx - px, cy - py);
    const distToFacing = Math.hypot(cx - targetX, cy - targetY);
    const effectiveDist = Math.min(distToPlayer, distToFacing);

    if (effectiveDist <= 60 && effectiveDist < bestDist) {
      bestDist = effectiveDist;
      best = spot;
    }
  }

  return best;
}
