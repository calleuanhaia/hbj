import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildJaggedHolePolygon,
  computeTearGridRatio,
  computeUnwrapDisplayPercent,
  createTearGrid,
  GIFT_WRAP_STORAGE_KEY,
  INTRO_LETTER_STORAGE_KEY,
  loadGiftWrapUnwrapped,
  loadIntroLetterRead,
  markTearBlobOnGrid,
  markTearSegmentOnGrid,
  saveGiftWrapUnwrapped,
  saveIntroLetterRead,
  shouldResetGiftWrapFromSearch,
  shouldShowGiftWrap,
  shouldShowIntroLetter,
  StorageLike,
  TEAR_GRID_COLS,
  TEAR_GRID_ROWS,
} from './giftWrap';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key) {
      return map.get(key) ?? null;
    },
    setItem(key, value) {
      map.set(key, value);
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

test('first visit shows gift wrap and saving unwrapped hides it on subsequent opens', () => {
  const storage = createMemoryStorage();
  assert.equal(loadGiftWrapUnwrapped(storage), false);
  assert.equal(
    shouldShowGiftWrap({ search: '', shellState: 'title', storage }),
    true
  );

  saveGiftWrapUnwrapped(true, storage);
  assert.equal(storage.getItem(GIFT_WRAP_STORAGE_KEY), '1');
  assert.equal(loadGiftWrapUnwrapped(storage), true);
  assert.equal(
    shouldShowGiftWrap({ search: '', shellState: 'title', storage }),
    false
  );

  saveGiftWrapUnwrapped(false, storage);
  assert.equal(loadGiftWrapUnwrapped(storage), false);
  assert.equal(
    shouldShowGiftWrap({ search: '', shellState: 'title', storage }),
    true
  );
});

test('intro letter shows on first visit before gift wrap and persists after reading', () => {
  const storage = createMemoryStorage();
  assert.equal(loadIntroLetterRead(storage), false);
  assert.equal(
    shouldShowIntroLetter({ search: '', shellState: 'title', storage }),
    true
  );

  saveIntroLetterRead(true, storage);
  assert.equal(storage.getItem(INTRO_LETTER_STORAGE_KEY), '1');
  assert.equal(loadIntroLetterRead(storage), true);
  assert.equal(
    shouldShowIntroLetter({ search: '', shellState: 'title', storage }),
    false
  );

  // Explicit ?letter=1 allows re-opening even after read
  assert.equal(
    shouldShowIntroLetter({ search: '?letter=1', shellState: 'title', storage }),
    true
  );
  // Autostart deep-links skip letter on first visit
  assert.equal(
    shouldShowIntroLetter({
      search: '?autostart=1',
      shellState: 'playing',
      storage: createMemoryStorage(),
    }),
    false
  );
});

test('deep-links and autostart skip gift wrap while ?giftwrap=1 forces preview', () => {
  const freshStorage = createMemoryStorage();
  const unwrappedStorage = createMemoryStorage({
    [GIFT_WRAP_STORAGE_KEY]: '1',
  });

  assert.equal(
    shouldShowGiftWrap({
      search: '?autostart=1',
      shellState: 'playing',
      storage: freshStorage,
    }),
    false
  );
  assert.equal(
    shouldShowGiftWrap({
      search: '?kart=1',
      shellState: 'playing',
      storage: freshStorage,
    }),
    false
  );

  assert.equal(
    shouldShowGiftWrap({
      search: '?giftwrap=1',
      shellState: 'title',
      storage: unwrappedStorage,
    }),
    true
  );
  assert.equal(shouldResetGiftWrapFromSearch('?resetwrap=1'), true);
  assert.equal(shouldResetGiftWrapFromSearch('?giftwrap=1'), false);
});

test('tearing one side only marks cells on that side and leaves the opposite side intact', () => {
  const grid = createTearGrid();
  const newlyTorn = markTearBlobOnGrid(grid, 0.12, 0.25, 0.12);
  assert.ok(newlyTorn > 0);

  // Right side must remain completely untouched
  for (let row = 0; row < TEAR_GRID_ROWS; row++) {
    for (let col = Math.floor(TEAR_GRID_COLS / 2); col < TEAR_GRID_COLS; col++) {
      assert.equal(grid[row * TEAR_GRID_COLS + col], 0);
    }
  }

  // Re-tearing the exact same spot adds zero new progress
  const repeat = markTearBlobOnGrid(grid, 0.12, 0.25, 0.12);
  assert.equal(repeat, 0);
});

test('tearing multiple swipes across different regions reaches 100% unwrap threshold', () => {
  const grid = createTearGrid();
  markTearSegmentOnGrid(grid, 0.1, 0.2, 0.9, 0.2, 0.14);
  markTearSegmentOnGrid(grid, 0.1, 0.5, 0.9, 0.5, 0.14);
  markTearSegmentOnGrid(grid, 0.1, 0.8, 0.9, 0.8, 0.14);

  assert.ok(computeTearGridRatio(grid) >= 0.52);
  assert.equal(computeUnwrapDisplayPercent(grid), 100);
});

test('jagged hole polygon creates bounded points around the tear center', () => {
  const pts = buildJaggedHolePolygon(200, 150, 60, 45, 0.4, 7, 24);
  assert.equal(pts.length, 24);
  for (const p of pts) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
    assert.ok(Math.hypot(p.x - 200, p.y - 150) <= 110);
  }
});
