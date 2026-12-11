import {
  ElectronicsTycoonState,
  grantTycoonChips,
  spendTycoonCash,
} from './electronicsTycoonEngine';
import { RhythmTrackId } from './ilVentoDoro';

export const TYCOON_SHOP_STORAGE_KEY = 'hbj_julia_tycoon_shop_v1';

export type TycoonShopItemId =
  | 'track_its_going_down'
  | 'kart_retro_vip'
  | 'kart_johnny_pass'
  | 'tycoon_chip_pack';

export interface TycoonShopItemDef {
  id: TycoonShopItemId;
  name: string;
  categoryLabel: string;
  description: string;
  cost: number;
  repeatable: boolean;
  featured?: boolean;
  accentColor: string;
}

export interface TycoonShopState {
  purchasedItemIds: TycoonShopItemId[];
  chipPacksBought: number;
}

export const ITS_GOING_DOWN_PRICE = 2_500;
export const TYCOON_CHIP_PACK_AMOUNT = 15;

export const TYCOON_SHOP_CATALOG: readonly TycoonShopItemDef[] = [
  {
    id: 'track_its_going_down',
    name: "It's Going Down Now (Persona 3 Reload)",
    categoryLabel: 'Rhythm Vault · Bonus Music Track',
    description:
      'Unlocks the Persona 3 Reload battle anthem in Arcade Rhythm Vault so you can play it any time.',
    cost: ITS_GOING_DOWN_PRICE,
    repeatable: false,
    featured: true,
    accentColor: '#e11d48',
  },
  {
    id: 'kart_retro_vip',
    name: 'Retro Drivers VIP Pass (CJ & Sonic)',
    categoryLabel: 'Mt. Differential 3D Kart · Racers',
    description:
      'Unlocks CJ & Big Smoke (Grove Lowrider) plus Sonic & Tails (Speed Star) right away in 3D Kart.',
    cost: 7_500,
    repeatable: false,
    accentColor: '#38bdf8',
  },
  {
    id: 'kart_johnny_pass',
    name: 'Steel Ball Kart VIP (Johnny & Gyro)',
    categoryLabel: 'Mt. Differential 3D Kart · Racer',
    description:
      'Unlocks Johnny Joestar & Gyro Zeppeli with the Wheelchair kart and Steel Ball in 3D Kart.',
    cost: 15_000,
    repeatable: false,
    accentColor: '#f59e0b',
  },
  {
    id: 'tycoon_chip_pack',
    name: `Robotics Lab Chip Crate (+${TYCOON_CHIP_PACK_AMOUNT} Chips)`,
    categoryLabel: 'Electronics Tycoon · Lab Supply',
    description:
      'Exchanges Tycoon money for +15 Robotics Chips used to craft and upgrade Robot Mods in your Tycoon Lab.',
    cost: 5_000,
    repeatable: true,
    accentColor: '#4ade80',
  },
];

const VALID_SHOP_ITEM_IDS = new Set<TycoonShopItemId>(
  TYCOON_SHOP_CATALOG.map((item) => item.id)
);

export function createInitialTycoonShopState(): TycoonShopState {
  return {
    purchasedItemIds: [],
    chipPacksBought: 0,
  };
}

export function getTycoonShopItemDef(
  itemId: TycoonShopItemId
): TycoonShopItemDef | undefined {
  return TYCOON_SHOP_CATALOG.find((item) => item.id === itemId);
}

export function isShopItemPurchased(
  shopState: TycoonShopState,
  itemId: TycoonShopItemId
): boolean {
  return shopState.purchasedItemIds.includes(itemId);
}

export function isRhythmTrackUnlocked(
  trackId: RhythmTrackId,
  shopState: TycoonShopState
): boolean {
  if (trackId === 'its_going_down') {
    return isShopItemPurchased(shopState, 'track_its_going_down');
  }
  return true;
}

export type PurchaseTycoonShopFailureReason =
  | 'invalid_item'
  | 'already_owned'
  | 'insufficient_funds';

export interface PurchaseTycoonShopOutcome {
  ok: boolean;
  reason?: PurchaseTycoonShopFailureReason;
  tycoonState: ElectronicsTycoonState;
  shopState: TycoonShopState;
  item?: TycoonShopItemDef;
}

export function purchaseTycoonShopItem(
  tycoonState: ElectronicsTycoonState,
  shopState: TycoonShopState,
  itemId: TycoonShopItemId
): PurchaseTycoonShopOutcome {
  const item = getTycoonShopItemDef(itemId);
  if (!item) {
    return {
      ok: false,
      reason: 'invalid_item',
      tycoonState,
      shopState,
    };
  }

  if (!item.repeatable && isShopItemPurchased(shopState, itemId)) {
    return {
      ok: false,
      reason: 'already_owned',
      tycoonState,
      shopState,
      item,
    };
  }

  const spendResult = spendTycoonCash(tycoonState, item.cost);
  if (!spendResult.spent) {
    return {
      ok: false,
      reason: 'insufficient_funds',
      tycoonState,
      shopState,
      item,
    };
  }

  let nextTycoonState = spendResult.state;
  let nextShopState = shopState;

  if (itemId === 'tycoon_chip_pack') {
    nextTycoonState = grantTycoonChips(nextTycoonState, TYCOON_CHIP_PACK_AMOUNT);
    nextShopState = {
      ...shopState,
      chipPacksBought: shopState.chipPacksBought + 1,
    };
  } else {
    nextShopState = {
      ...shopState,
      purchasedItemIds: shopState.purchasedItemIds.includes(itemId)
        ? shopState.purchasedItemIds
        : [...shopState.purchasedItemIds, itemId],
    };
  }

  return {
    ok: true,
    tycoonState: nextTycoonState,
    shopState: nextShopState,
    item,
  };
}

export function loadTycoonShopState(): TycoonShopState {
  const fallback = createInitialTycoonShopState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(TYCOON_SHOP_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<TycoonShopState>;
    const purchasedItemIds = Array.isArray(parsed.purchasedItemIds)
      ? Array.from(
          new Set(
            parsed.purchasedItemIds.filter(
              (id): id is TycoonShopItemId =>
                typeof id === 'string' &&
                VALID_SHOP_ITEM_IDS.has(id as TycoonShopItemId) &&
                id !== 'tycoon_chip_pack'
            )
          )
        )
      : [];
    const chipPacksBought =
      typeof parsed.chipPacksBought === 'number' &&
      Number.isFinite(parsed.chipPacksBought)
        ? Math.max(0, Math.floor(parsed.chipPacksBought))
        : 0;
    return {
      purchasedItemIds,
      chipPacksBought,
    };
  } catch {
    return fallback;
  }
}

export function saveTycoonShopState(state: TycoonShopState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      TYCOON_SHOP_STORAGE_KEY,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}
