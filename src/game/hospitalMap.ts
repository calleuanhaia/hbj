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
  kind: 'house' | 'pickup' | 'inspect' | 'exit';
  itemId?: ReItemId;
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
  'W.D..W.LL..W..B...EW',
  'W....W.....W.......W',
  'W.P..W.....W.......W',
  'WWW.WW.WW.WWW.WW.WWW',
  'W...HHHHHHHHHHHH...W',
  'W...HHHHHHHHHHHH...W',
  'WWW.WW.HHHHHH.WW.WWW',
  'W.B..W.CCHHCC.W..M.W',
  'W....W.CCHHCC.W....W',
  'W.DD.W.CCHHCC.W.P..W',
  'W.P..W........W....W',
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

export function canMoveRect(
  px: number,
  py: number,
  radius = 13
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
    id: 'pickup_red_herb',
    title: 'Red Herb',
    x: 6,
    y: 11,
    kind: 'pickup',
    itemId: 'red_herb',
    dialogText:
      'Found a RED HERB tucked in the Waiting Lobby! Combine it with your Green Herb in the RE Case.',
  },
  {
    id: 'pickup_feather',
    title: 'Chocobo Feather',
    x: 1,
    y: 9,
    kind: 'pickup',
    itemId: 'chocobo_feather',
    dialogText:
      'Found a gleaming CHOCOBO FEATHER in Exam Room 1! House insists it came from Gold Saucer.',
  },
  {
    id: 'pickup_chart',
    title: 'ER Chart #404',
    x: 3,
    y: 9,
    kind: 'pickup',
    itemId: 'er_chart',
    dialogText:
      'Picked up ER CHART #404! "Notes: Lupus crossed out 47 times. Ridge Shadow weak to Elec; Summit Boss weak to Fire & Elec."',
  },
  {
    id: 'pickup_mints',
    title: 'House’s Tic-Tac Mints',
    x: 3,
    y: 1,
    kind: 'pickup',
    itemId: 'vicodin_mints',
    dialogText:
      'Found HOUSE’S TIC-TAC MINTS in the Pharmacy! Restores +35 SP in battle.',
  },
  {
    id: 'pickup_tetanus_report',
    title: 'Zero-Tetanus Bio-Assay',
    x: 1,
    y: 2,
    kind: 'pickup',
    itemId: 'tetanus_report',
    dialogText:
      'Found ZERO-TETANUS BIO-ASSAY in the Bio Lab! Toxicology proves 0% Clostridium tetani spores and zero lockjaw toxin. Crucial courtroom proof!',
  },
  {
    id: 'pickup_never_lupus_note',
    title: 'Locker #7 ("It’s Never Lupus")',
    x: 7,
    y: 1,
    kind: 'pickup',
    itemId: 'never_lupus_note',
    dialogText:
      'Opened Locker #7 and found a folded paper inside! Written in bold crimson ink: "IT’S NEVER LUPUS — Dr. House." Added to your Case as courtroom proof!',
  },
  {
    id: 'inspect_locker_8',
    title: 'Locker #8',
    x: 8,
    y: 1,
    kind: 'inspect',
    dialogText:
      'Locker #8 is stuffed with decoy Tic-Tac bottles and a counterfeit horse-racing pass signed "Johnny H."',
  },
  {
    id: 'pickup_stand_scan',
    title: 'Spectral Aura EEG Scan',
    x: 16,
    y: 9,
    kind: 'pickup',
    itemId: 'stand_scan',
    dialogText:
      'Collected SPECTRAL AURA EEG SCAN! Imaging captures a towering Stand silhouette beside Julia—invisible to non-Stand normies. Proves you awakened a special power!',
  },
  {
    id: 'pickup_steel_ball',
    title: 'Gyro’s Steel Ball',
    x: 18,
    y: 11,
    kind: 'pickup',
    itemId: 'steel_ball',
    dialogText:
      'FOUND GYRO’S STEEL BALL!! Golden Spin surges through the clinic—Dr. House unlocked his JOHNNY JOESTAR SKIN, Dance With Steel Ball Run is armed, and if you haven’t spun House’s Stand Arrow yet, the Steel Ball Run Stands await!',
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

    if (effectiveDist <= 58 && effectiveDist < bestDist) {
      bestDist = effectiveDist;
      best = spot;
    }
  }

  return best;
}
