import type { GameShellState } from './types';

export const GIFT_WRAP_STORAGE_KEY = 'larpersona_gift_unwrapped_v1';
export const INTRO_LETTER_STORAGE_KEY = 'larpersona_intro_letter_read_v1';

export const TEAR_GRID_COLS = 20;
export const TEAR_GRID_ROWS = 12;
export const UNWRAP_COVERAGE_THRESHOLD = 0.52;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface Point2D {
  x: number;
  y: number;
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadGiftWrapUnwrapped(storage?: StorageLike | null): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    return target.getItem(GIFT_WRAP_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveGiftWrapUnwrapped(
  unwrapped: boolean,
  storage?: StorageLike | null
): boolean {
  const target = resolveStorage(storage);
  if (!target) return unwrapped;
  try {
    if (unwrapped) {
      target.setItem(GIFT_WRAP_STORAGE_KEY, '1');
    } else {
      target.removeItem(GIFT_WRAP_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota or privacy-mode errors safely
  }
  return unwrapped;
}

export function loadIntroLetterRead(storage?: StorageLike | null): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    return target.getItem(INTRO_LETTER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveIntroLetterRead(
  read: boolean,
  storage?: StorageLike | null
): boolean {
  const target = resolveStorage(storage);
  if (!target) return read;
  try {
    if (read) {
      target.setItem(INTRO_LETTER_STORAGE_KEY, '1');
    } else {
      target.removeItem(INTRO_LETTER_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota or privacy-mode errors safely
  }
  return read;
}

export function shouldResetGiftWrapFromSearch(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.get('resetwrap') === '1';
}

export function shouldShowIntroLetter({
  search,
  shellState,
  storage,
}: {
  search: string;
  shellState: GameShellState;
  storage?: StorageLike | null;
}): boolean {
  const params = new URLSearchParams(search);
  if (params.get('letter') === '1' || params.get('resetwrap') === '1') {
    return true;
  }
  if (params.get('giftwrap') === '1' && !params.has('letter')) {
    return false;
  }
  if (shellState !== 'title') {
    return false;
  }
  return !loadIntroLetterRead(storage);
}

export function shouldShowGiftWrap({
  search,
  shellState,
  storage,
}: {
  search: string;
  shellState: GameShellState;
  storage?: StorageLike | null;
}): boolean {
  const params = new URLSearchParams(search);
  if (params.get('giftwrap') === '1' || params.get('resetwrap') === '1') {
    return true;
  }
  if (shellState !== 'title') {
    return false;
  }
  return !loadGiftWrapUnwrapped(storage);
}

export function clampTearProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function createTearGrid(): Uint8Array {
  return new Uint8Array(TEAR_GRID_COLS * TEAR_GRID_ROWS);
}

export function markTearBlobOnGrid(
  grid: Uint8Array,
  xNorm: number,
  yNorm: number,
  radiusNorm: number
): number {
  const safeR = Math.max(0.01, Math.min(0.45, radiusNorm));
  const rSq = safeR * safeR;
  let newlyTorn = 0;

  for (let row = 0; row < TEAR_GRID_ROWS; row++) {
    const cy = (row + 0.5) / TEAR_GRID_ROWS;
    const dy = cy - yNorm;
    for (let col = 0; col < TEAR_GRID_COLS; col++) {
      const idx = row * TEAR_GRID_COLS + col;
      if (grid[idx] === 1) continue;
      const cx = (col + 0.5) / TEAR_GRID_COLS;
      const dx = cx - xNorm;
      if (dx * dx + dy * dy <= rSq) {
        grid[idx] = 1;
        newlyTorn++;
      }
    }
  }

  return newlyTorn;
}

export function markTearSegmentOnGrid(
  grid: Uint8Array,
  x0Norm: number,
  y0Norm: number,
  x1Norm: number,
  y1Norm: number,
  radiusNorm: number
): number {
  const dist = Math.hypot(x1Norm - x0Norm, y1Norm - y0Norm);
  const stepSize = Math.max(0.015, radiusNorm * 0.45);
  const steps = Math.max(1, Math.ceil(dist / stepSize));
  let totalAdded = 0;

  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const x = x0Norm + (x1Norm - x0Norm) * t;
    const y = y0Norm + (y1Norm - y0Norm) * t;
    totalAdded += markTearBlobOnGrid(grid, x, y, radiusNorm);
  }

  return totalAdded;
}

export function computeTearGridRatio(grid: Uint8Array): number {
  if (grid.length === 0) return 0;
  let count = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === 1) count++;
  }
  return count / grid.length;
}

export function computeUnwrapDisplayPercent(grid: Uint8Array): number {
  const ratio = computeTearGridRatio(grid);
  return clampTearProgress((ratio / UNWRAP_COVERAGE_THRESHOLD) * 100);
}

/**
 * Deterministic pseudo-random in [0, 1) for jagged paper edges.
 */
function seededFraction(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Builds a closed jagged paper-rip polygon around (cx, cy) by sweeping angles
 * monotonically in [0, 2*PI) so edges never self-intersect.
 */
export function buildJaggedHolePolygon(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleRad: number,
  seed: number,
  pointCount = 24
): Point2D[] {
  const count = Math.max(10, pointCount);
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const pts: Point2D[] = [];

  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const wave =
      Math.sin(theta * 3 + seed * 0.7) * 0.14 +
      Math.cos(theta * 7 - seed * 1.3) * 0.11;
    const tooth = (seededFraction(seed * 31 + i * 17) - 0.5) * 0.34;
    const radialScale = Math.max(0.58, Math.min(1.38, 1 + wave + tooth));

    const lx = Math.cos(theta) * rx * radialScale;
    const ly = Math.sin(theta) * ry * radialScale;

    pts.push({
      x: cx + lx * cosA - ly * sinA,
      y: cy + lx * sinA + ly * cosA,
    });
  }

  return pts;
}
