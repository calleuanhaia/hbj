import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialTycoonState } from './electronicsTycoonEngine';
import {
  createInitialTycoonShopState,
  isRhythmTrackUnlocked,
  isShopItemPurchased,
  ITS_GOING_DOWN_PRICE,
  loadTycoonShopState,
  purchaseTycoonShopItem,
  saveTycoonShopState,
  TYCOON_CHIP_PACK_AMOUNT,
  TYCOON_SHOP_STORAGE_KEY,
} from './tycoonShopEngine';

test("It's Going Down Now starts locked by default while other tracks are unlocked", () => {
  const shop = createInitialTycoonShopState();
  assert.equal(isRhythmTrackUnlocked('il_vento', shop), true);
  assert.equal(isRhythmTrackUnlocked('dance_sbr', shop), true);
  assert.equal(isRhythmTrackUnlocked('its_going_down', shop), false);
});

test('cannot purchase with insufficient Tycoon cash and balance stays untouched', () => {
  const tycoon = {
    ...createInitialTycoonState(1000),
    cash: ITS_GOING_DOWN_PRICE - 1,
  };
  const shop = createInitialTycoonShopState();

  const res = purchaseTycoonShopItem(tycoon, shop, 'track_its_going_down');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'insufficient_funds');
  assert.equal(res.tycoonState.cash, ITS_GOING_DOWN_PRICE - 1);
  assert.equal(isRhythmTrackUnlocked('its_going_down', res.shopState), false);
});

test("buying It's Going Down Now deducts exact Tycoon cash and unlocks the track", () => {
  const tycoon = {
    ...createInitialTycoonState(1000),
    cash: 4_000,
  };
  const shop = createInitialTycoonShopState();

  const res = purchaseTycoonShopItem(tycoon, shop, 'track_its_going_down');
  assert.equal(res.ok, true);
  assert.equal(res.tycoonState.cash, 4_000 - ITS_GOING_DOWN_PRICE);
  assert.equal(isShopItemPurchased(res.shopState, 'track_its_going_down'), true);
  assert.equal(isRhythmTrackUnlocked('its_going_down', res.shopState), true);

  // Buying the same non-repeatable track again is rejected without extra charge
  const second = purchaseTycoonShopItem(
    res.tycoonState,
    res.shopState,
    'track_its_going_down'
  );
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'already_owned');
  assert.equal(second.tycoonState.cash, 4_000 - ITS_GOING_DOWN_PRICE);
});

test('repeatable Robotics Chip Crate converts Tycoon cash into Robotics Chips', () => {
  const tycoon = {
    ...createInitialTycoonState(1000),
    cash: 11_000,
    chips: 5,
  };
  const shop = createInitialTycoonShopState();

  const first = purchaseTycoonShopItem(tycoon, shop, 'tycoon_chip_pack');
  assert.equal(first.ok, true);
  assert.equal(first.tycoonState.cash, 6_000);
  assert.equal(first.tycoonState.chips, 5 + TYCOON_CHIP_PACK_AMOUNT);
  assert.equal(first.shopState.chipPacksBought, 1);

  const second = purchaseTycoonShopItem(
    first.tycoonState,
    first.shopState,
    'tycoon_chip_pack'
  );
  assert.equal(second.ok, true);
  assert.equal(second.tycoonState.cash, 1_000);
  assert.equal(second.tycoonState.chips, 5 + TYCOON_CHIP_PACK_AMOUNT * 2);
  assert.equal(second.shopState.chipPacksBought, 2);
});

test('saveTycoonShopState and loadTycoonShopState round-trip safely through localStorage', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
    },
  };

  try {
    const saved = {
      purchasedItemIds: ['track_its_going_down', 'kart_retro_vip'] as const,
      chipPacksBought: 3,
    };
    saveTycoonShopState({
      purchasedItemIds: [...saved.purchasedItemIds],
      chipPacksBought: saved.chipPacksBought,
    });
    assert.ok(store.has(TYCOON_SHOP_STORAGE_KEY));

    const loaded = loadTycoonShopState();
    assert.deepEqual(loaded.purchasedItemIds, [
      'track_its_going_down',
      'kart_retro_vip',
    ]);
    assert.equal(loaded.chipPacksBought, 3);
    assert.equal(isRhythmTrackUnlocked('its_going_down', loaded), true);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
