export type PillColor = 'red' | 'blue' | 'yellow';

export type DrCell =
  | { kind: 'empty' }
  | { kind: 'virus'; color: PillColor }
  | {
      kind: 'pill';
      color: PillColor;
      link: 'left' | 'right' | 'up' | 'down' | 'single';
    };

export interface ActiveCapsule {
  row: number;
  col: number;
  orientation: 0 | 1 | 2 | 3;
  colorA: PillColor;
  colorB: PillColor;
}

export interface DrBowserState {
  grid: DrCell[][];
  active: ActiveCapsule;
  nextColors: [PillColor, PillColor];
  virusesRemaining: number;
  initialViruses: number;
  bowserHp: number;
  bowserMaxHp: number;
  score: number;
  lastChain: number;
  status: 'playing' | 'victory' | 'lost';
  banner: string;
}

export const DR_COLS = 8;
export const DR_ROWS = 14;

const COLORS: PillColor[] = ['red', 'blue', 'yellow'];

export function pickRandomColor(rng: () => number = Math.random): PillColor {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * COLORS.length);
  return COLORS[idx];
}

export function createEmptyDrGrid(): DrCell[][] {
  return Array.from({ length: DR_ROWS }, () =>
    Array.from({ length: DR_COLS }, () => ({ kind: 'empty' }))
  );
}

export function createDrBowserState(
  rng: () => number = Math.random
): DrBowserState {
  const grid = createEmptyDrGrid();

  // 6 cleanly spaced Koopa Viruses (2 Red Fever, 2 Blue Chill, 2 Yellow Spin)
  const virusPlacements: Array<{ r: number; c: number; color: PillColor }> = [
    { r: 9, c: 1, color: 'red' },
    { r: 9, c: 6, color: 'blue' },
    { r: 10, c: 3, color: 'yellow' },
    { r: 11, c: 2, color: 'blue' },
    { r: 11, c: 5, color: 'red' },
    { r: 12, c: 4, color: 'yellow' },
  ];

  for (const v of virusPlacements) {
    grid[v.r][v.c] = { kind: 'virus', color: v.color };
  }

  return {
    grid,
    active: {
      row: 1,
      col: 3,
      orientation: 0,
      colorA: pickRandomColor(rng),
      colorB: pickRandomColor(rng),
    },
    nextColors: [pickRandomColor(rng), pickRandomColor(rng)],
    virusesRemaining: virusPlacements.length,
    initialViruses: virusPlacements.length,
    bowserHp: 180,
    bowserMaxHp: 180,
    score: 0,
    lastChain: 0,
    status: 'playing',
    banner: 'Match 4 of the same color to wipe out Dr. Bowser’s Koopa Viruses!',
  };
}

export interface CapsuleSegment {
  row: number;
  col: number;
  color: PillColor;
  link: 'left' | 'right' | 'up' | 'down';
}

export function getCapsuleSegments(cap: ActiveCapsule): [CapsuleSegment, CapsuleSegment] {
  const { row, col, orientation, colorA, colorB } = cap;
  if (orientation === 0) {
    return [
      { row, col, color: colorA, link: 'right' },
      { row, col: col + 1, color: colorB, link: 'left' },
    ];
  }
  if (orientation === 1) {
    return [
      { row: row - 1, col, color: colorA, link: 'down' },
      { row, col, color: colorB, link: 'up' },
    ];
  }
  if (orientation === 2) {
    return [
      { row, col, color: colorB, link: 'right' },
      { row, col: col + 1, color: colorA, link: 'left' },
    ];
  }
  return [
    { row: row - 1, col, color: colorB, link: 'down' },
    { row, col, color: colorA, link: 'up' },
  ];
}

export function canPlaceCapsule(grid: DrCell[][], cap: ActiveCapsule): boolean {
  const segs = getCapsuleSegments(cap);
  return segs.every(
    (s) =>
      s.row >= 0 &&
      s.row < DR_ROWS &&
      s.col >= 0 &&
      s.col < DR_COLS &&
      grid[s.row][s.col].kind === 'empty'
  );
}

export function moveCapsule(
  state: DrBowserState,
  dCol: number,
  dRow: number
): { state: DrBowserState; moved: boolean } {
  if (state.status !== 'playing') return { state, moved: false };
  const candidate: ActiveCapsule = {
    ...state.active,
    row: state.active.row + dRow,
    col: state.active.col + dCol,
  };
  if (canPlaceCapsule(state.grid, candidate)) {
    return {
      moved: true,
      state: { ...state, active: candidate },
    };
  }
  return { state, moved: false };
}

export function rotateCapsule(state: DrBowserState): DrBowserState {
  if (state.status !== 'playing') return state;
  const nextOri = ((state.active.orientation + 1) % 4) as 0 | 1 | 2 | 3;

  // Try straight rotation, then 1-column left wall-kick if horizontal against right edge
  const kicks = [0, -1];
  for (const offsetCol of kicks) {
    const candidate: ActiveCapsule = {
      ...state.active,
      orientation: nextOri,
      col: state.active.col + offsetCol,
    };
    if (canPlaceCapsule(state.grid, candidate)) {
      return { ...state, active: candidate };
    }
  }
  return state;
}

function cloneGrid(grid: DrCell[][]): DrCell[][] {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

function countViruses(grid: DrCell[][]): number {
  let count = 0;
  for (let r = 0; r < DR_ROWS; r++) {
    for (let c = 0; c < DR_COLS; c++) {
      if (grid[r][c].kind === 'virus') count += 1;
    }
  }
  return count;
}

function clearMatchSet(grid: DrCell[][], toClear: Set<string>): {
  virusesCleared: number;
  pillsCleared: number;
} {
  let virusesCleared = 0;
  let pillsCleared = 0;

  for (const key of toClear) {
    const [rs, cs] = key.split(',');
    const r = Number(rs);
    const c = Number(cs);
    const cell = grid[r]?.[c];
    if (!cell || cell.kind === 'empty') continue;

    if (cell.kind === 'virus') {
      virusesCleared += 1;
    } else if (cell.kind === 'pill') {
      pillsCleared += 1;
      // Unlink partner pill half if it survives!
      const partnerOffsets: Record<string, [number, number]> = {
        left: [0, -1],
        right: [0, 1],
        up: [-1, 0],
        down: [1, 0],
      };
      const offset = partnerOffsets[cell.link];
      if (offset) {
        const pr = r + offset[0];
        const pc = c + offset[1];
        const partner = grid[pr]?.[pc];
        if (partner && partner.kind === 'pill' && !toClear.has(`${pr},${pc}`)) {
          grid[pr][pc] = { ...partner, link: 'single' };
        }
      }
    }

    grid[r][c] = { kind: 'empty' };
  }

  return { virusesCleared, pillsCleared };
}

function applyDrGravity(grid: DrCell[][]): boolean {
  let movedAny = false;
  // Sweep bottom-up
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = DR_ROWS - 2; r >= 0; r--) {
      for (let c = 0; c < DR_COLS; c++) {
        const cell = grid[r][c];
        if (cell.kind !== 'pill') continue;

        if (cell.link === 'single' || cell.link === 'up') {
          if (grid[r + 1][c].kind === 'empty') {
            if (cell.link === 'up' && r - 1 >= 0 && grid[r - 1][c].kind === 'pill') {
              // Vertical pair drops together
              grid[r + 1][c] = cell;
              grid[r][c] = grid[r - 1][c];
              grid[r - 1][c] = { kind: 'empty' };
            } else {
              grid[r + 1][c] = cell;
              grid[r][c] = { kind: 'empty' };
            }
            changed = true;
            movedAny = true;
          }
        } else if (cell.link === 'right' && c + 1 < DR_COLS) {
          const right = grid[r][c + 1];
          if (
            right.kind === 'pill' &&
            grid[r + 1][c].kind === 'empty' &&
            grid[r + 1][c + 1].kind === 'empty'
          ) {
            grid[r + 1][c] = cell;
            grid[r + 1][c + 1] = right;
            grid[r][c] = { kind: 'empty' };
            grid[r][c + 1] = { kind: 'empty' };
            changed = true;
            movedAny = true;
          }
        }
      }
    }
  }
  return movedAny;
}

export function resolveMatchesAndCascade(inputGrid: DrCell[][]): {
  grid: DrCell[][];
  virusesCleared: number;
  pillsCleared: number;
  chains: number;
} {
  const grid = cloneGrid(inputGrid);
  let totalViruses = 0;
  let totalPills = 0;
  let chains = 0;

  while (true) {
    const toClear = new Set<string>();

    // Horizontal 4+ matches
    for (let r = 0; r < DR_ROWS; r++) {
      let c = 0;
      while (c < DR_COLS) {
        const startCell = grid[r][c];
        if (startCell.kind === 'empty') {
          c++;
          continue;
        }
        let end = c + 1;
        while (end < DR_COLS) {
          const next = grid[r][end];
          if (next.kind !== 'empty' && next.color === startCell.color) {
            end++;
          } else {
            break;
          }
        }
        if (end - c >= 4) {
          for (let k = c; k < end; k++) toClear.add(`${r},${k}`);
        }
        c = end;
      }
    }

    // Vertical 4+ matches
    for (let c = 0; c < DR_COLS; c++) {
      let r = 0;
      while (r < DR_ROWS) {
        const startCell = grid[r][c];
        if (startCell.kind === 'empty') {
          r++;
          continue;
        }
        let end = r + 1;
        while (end < DR_ROWS) {
          const next = grid[end][c];
          if (next.kind !== 'empty' && next.color === startCell.color) {
            end++;
          } else {
            break;
          }
        }
        if (end - r >= 4) {
          for (let k = r; k < end; k++) toClear.add(`${k},${c}`);
        }
        r = end;
      }
    }

    if (toClear.size === 0) break;

    chains += 1;
    const cleared = clearMatchSet(grid, toClear);
    totalViruses += cleared.virusesCleared;
    totalPills += cleared.pillsCleared;
    applyDrGravity(grid);
  }

  return {
    grid,
    virusesCleared: totalViruses,
    pillsCleared: totalPills,
    chains,
  };
}

export function lockAndAdvanceCapsule(
  state: DrBowserState,
  rng: () => number = Math.random
): DrBowserState {
  if (state.status !== 'playing') return state;

  const grid = cloneGrid(state.grid);
  const segs = getCapsuleSegments(state.active);
  for (const s of segs) {
    grid[s.row][s.col] = {
      kind: 'pill',
      color: s.color,
      link: s.link,
    };
  }

  const resolved = resolveMatchesAndCascade(grid);
  const virusesRemaining = countViruses(resolved.grid);
  const dmg =
    resolved.virusesCleared * 30 +
    resolved.chains * 15 +
    Math.floor(resolved.pillsCleared * 3);
  const nextBowserHp =
    virusesRemaining === 0 ? 0 : Math.max(0, state.bowserHp - dmg);
  const addedScore =
    resolved.virusesCleared * 200 * Math.max(1, resolved.chains) +
    resolved.pillsCleared * 40;

  if (virusesRemaining === 0 || nextBowserHp <= 0) {
    return {
      ...state,
      grid: resolved.grid,
      virusesRemaining: 0,
      bowserHp: 0,
      score: state.score + addedScore,
      lastChain: resolved.chains,
      status: 'victory',
      banner: 'KOOPA PRESCRIPTION CLEARED! Dr. Bowser has been cured!',
    };
  }

  const nextActive: ActiveCapsule = {
    row: 1,
    col: 3,
    orientation: 0,
    colorA: state.nextColors[0],
    colorB: state.nextColors[1],
  };

  if (!canPlaceCapsule(resolved.grid, nextActive)) {
    return {
      ...state,
      grid: resolved.grid,
      virusesRemaining,
      bowserHp: nextBowserHp,
      score: state.score + addedScore,
      lastChain: resolved.chains,
      status: 'lost',
      banner: 'Bottle overflow! Dr. Bowser laughs — try again!',
    };
  }

  let banner = state.banner;
  if (resolved.chains >= 2) {
    banner = `${resolved.chains}x CHAIN COMBO! -${dmg} HP to Dr. Bowser!`;
  } else if (resolved.virusesCleared > 0) {
    banner = `Eliminated ${resolved.virusesCleared} Virus! ${virusesRemaining} left!`;
  }

  return {
    ...state,
    grid: resolved.grid,
    active: nextActive,
    nextColors: [pickRandomColor(rng), pickRandomColor(rng)],
    virusesRemaining,
    bowserHp: nextBowserHp,
    score: state.score + addedScore,
    lastChain: resolved.chains,
    banner,
  };
}

export function stepDrBowserTick(
  state: DrBowserState,
  rng: () => number = Math.random
): DrBowserState {
  if (state.status !== 'playing') return state;
  const down = moveCapsule(state, 0, 1);
  if (down.moved) {
    return down.state;
  }
  return lockAndAdvanceCapsule(state, rng);
}

export function hardDropCapsule(
  state: DrBowserState,
  rng: () => number = Math.random
): DrBowserState {
  if (state.status !== 'playing') return state;
  let current = state;
  while (true) {
    const res = moveCapsule(current, 0, 1);
    if (!res.moved) break;
    current = res.state;
  }
  return lockAndAdvanceCapsule(current, rng);
}
