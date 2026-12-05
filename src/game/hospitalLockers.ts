import {
  RE_ITEM_CATALOG,
  ReInventoryItem,
  ReItemId,
} from './inventory';

export type LockerLockKind = 'open' | 'jammed' | 'key' | 'pin';

export interface HospitalLockerSpec {
  id: string;
  title: string;
  roomLabel: string;
  tileX: number;
  tileY: number;
  initialLockKind: LockerLockKind;
  requiredKeyId?: ReItemId;
  requiredPin?: string;
  lockedHint: string;
  jammedMessage?: string;
  initialItems: Array<ReItemId | null>;
}

export interface LockerRuntimeState {
  id: string;
  unlocked: boolean;
  jammed: boolean;
  slots: Array<ReInventoryItem | null>; // 4 compartment slots per locker
}

export const HOSPITAL_LOCKERS: HospitalLockerSpec[] = [
  {
    id: 'locker_pharmacy',
    title: 'Pharmacy Supply Locker',
    roomLabel: 'Pharmacy & Bio Lab',
    tileX: 4,
    tileY: 1,
    initialLockKind: 'open',
    lockedHint: 'Unlocked staff medicine locker.',
    initialItems: ['brass_key', 'vicodin_mints', null, null],
  },
  {
    id: 'locker_bio_safe',
    title: 'Bio-Lab Cryo Safe',
    roomLabel: 'Pharmacy & Bio Lab',
    tileX: 1,
    tileY: 1,
    initialLockKind: 'pin',
    requiredPin: '0421',
    lockedHint:
      'Protected by a 4-digit staff PIN. Check the Waiting Lobby staff cabinet for the security memo!',
    initialItems: ['tetanus_report', 'silver_key', null, null],
  },
  {
    id: 'locker_records_7',
    title: 'Records Locker #7',
    roomLabel: 'Records & Locker Room',
    tileX: 7,
    tileY: 1,
    initialLockKind: 'key',
    requiredKeyId: 'brass_key',
    lockedHint:
      'Locked with a heavy brass padlock ("RECORDS #7"). Check the unlocked Pharmacy Supply Locker!',
    initialItems: ['ocarina', 'never_lupus_note', null, null],
  },
  {
    id: 'locker_records_8',
    title: 'Records Locker #8',
    roomLabel: 'Records & Locker Room',
    tileX: 8,
    tileY: 1,
    initialLockKind: 'jammed',
    lockedHint: 'Rusted shut.',
    jammedMessage:
      'Jammed solid! Somebody welded Locker #8 shut in 2007 after leaving an expired tuna melt and fake horse-racing passes inside. It will never open.',
    initialItems: [null, null, null, null],
  },
  {
    id: 'locker_exam1_supply',
    title: 'Exam Room 1 Cabinet',
    roomLabel: 'Exam Room 1',
    tileX: 1,
    tileY: 11,
    initialLockKind: 'open',
    lockedHint: 'Unlocked exam drawer.',
    initialItems: ['chocobo_feather', 'er_chart', null, null],
  },
  {
    id: 'locker_exam1_jammed',
    title: 'Biohazard Closet #4',
    roomLabel: 'Exam Room 1',
    tileX: 4,
    tileY: 11,
    initialLockKind: 'jammed',
    lockedHint: 'Mechanically jammed.',
    jammedMessage:
      'The latch is completely fused shut with dried hospital epoxy! No key or PIN can force this cabinet open.',
    initialItems: [null, null, null, null],
  },
  {
    id: 'locker_lobby',
    title: 'Lobby Staff Cabinet',
    roomLabel: 'Waiting Lobby',
    tileX: 13,
    tileY: 11,
    initialLockKind: 'open',
    lockedHint: 'Unlocked lobby supply locker.',
    initialItems: ['red_herb', 'pin_note_0421', null, null],
  },
  {
    id: 'locker_spin_safe',
    title: 'Spin Wing Vault Locker',
    roomLabel: 'Radiology & Spin Wing',
    tileX: 18,
    tileY: 11,
    initialLockKind: 'key',
    requiredKeyId: 'silver_key',
    lockedHint:
      'Sealed with a surgical steel lock ("RADIOLOGY SAFE"). Needs the Silver Spin Key hidden inside the Bio-Lab Cryo Safe (PIN 0421)!',
    initialItems: ['stand_scan', 'steel_ball', null, null],
  },
];

export const HOSPITAL_LOCKER_MAP: Record<string, HospitalLockerSpec> =
  Object.fromEntries(HOSPITAL_LOCKERS.map((l) => [l.id, l]));

export function createInitialLockerStates(): Record<string, LockerRuntimeState> {
  const states: Record<string, LockerRuntimeState> = {};
  for (const spec of HOSPITAL_LOCKERS) {
    states[spec.id] = {
      id: spec.id,
      unlocked: spec.initialLockKind === 'open',
      jammed: spec.initialLockKind === 'jammed',
      slots: spec.initialItems.map((id) => (id ? RE_ITEM_CATALOG[id] : null)),
    };
  }
  return states;
}

export function getTotalHospitalLootCount(): number {
  return HOSPITAL_LOCKERS.reduce(
    (sum, spec) =>
      sum + spec.initialItems.filter((itemId) => itemId !== null).length,
    0
  );
}

export function countRemainingHospitalLoot(
  lockers: Record<string, LockerRuntimeState>
): number {
  let remaining = 0;
  for (const spec of HOSPITAL_LOCKERS) {
    const state = lockers[spec.id];
    if (!state) continue;
    for (const item of state.slots) {
      if (item && spec.initialItems.includes(item.id)) {
        remaining += 1;
      }
    }
  }
  return remaining;
}

export function unlockLockerWithKey(
  lockers: Record<string, LockerRuntimeState>,
  lockerId: string,
  inventory: Array<ReInventoryItem | null>
): { lockers: Record<string, LockerRuntimeState>; unlocked: boolean; message: string } {
  const spec = HOSPITAL_LOCKER_MAP[lockerId];
  const state = lockers[lockerId];
  if (!spec || !state) {
    return { lockers, unlocked: false, message: 'Unknown locker.' };
  }
  if (state.jammed) {
    return {
      lockers,
      unlocked: false,
      message: spec.jammedMessage ?? 'This locker is jammed shut and cannot open.',
    };
  }
  if (state.unlocked) {
    return { lockers, unlocked: true, message: `${spec.title} is already open.` };
  }
  if (spec.initialLockKind !== 'key' || !spec.requiredKeyId) {
    return { lockers, unlocked: false, message: 'Requires the PIN keypad.' };
  }
  const hasKey = inventory.some((it) => it?.id === spec.requiredKeyId);
  if (!hasKey) {
    const keyName = RE_ITEM_CATALOG[spec.requiredKeyId].name;
    return {
      lockers,
      unlocked: false,
      message: `Locked! You need ${keyName} in your Attache Case first.`,
    };
  }

  return {
    lockers: {
      ...lockers,
      [lockerId]: {
        ...state,
        unlocked: true,
      },
    },
    unlocked: true,
    message: `Unlocked ${spec.title} with ${RE_ITEM_CATALOG[spec.requiredKeyId].name}! Drag items into your Case.`,
  };
}

export function unlockLockerWithPin(
  lockers: Record<string, LockerRuntimeState>,
  lockerId: string,
  enteredPin: string
): { lockers: Record<string, LockerRuntimeState>; unlocked: boolean; message: string } {
  const spec = HOSPITAL_LOCKER_MAP[lockerId];
  const state = lockers[lockerId];
  if (!spec || !state) {
    return { lockers, unlocked: false, message: 'Unknown locker.' };
  }
  if (state.jammed) {
    return {
      lockers,
      unlocked: false,
      message: spec.jammedMessage ?? 'Jammed shut!',
    };
  }
  if (state.unlocked) {
    return { lockers, unlocked: true, message: `${spec.title} is already open.` };
  }
  if (spec.initialLockKind !== 'pin' || !spec.requiredPin) {
    return { lockers, unlocked: false, message: 'This locker requires a key.' };
  }
  if (enteredPin.trim() !== spec.requiredPin) {
    return {
      lockers,
      unlocked: false,
      message: 'ERROR: Wrong PIN code! Access denied.',
    };
  }

  return {
    lockers: {
      ...lockers,
      [lockerId]: {
        ...state,
        unlocked: true,
      },
    },
    unlocked: true,
    message: `PIN ${spec.requiredPin} accepted! ${spec.title} unlocked—drag items into your Case.`,
  };
}

export function transferLockerItemToInventory(
  lockers: Record<string, LockerRuntimeState>,
  lockerId: string,
  lockerSlotIdx: number,
  inventory: Array<ReInventoryItem | null>,
  targetInventoryIdx?: number
): {
  lockers: Record<string, LockerRuntimeState>;
  inventory: Array<ReInventoryItem | null>;
  transferredItem: ReInventoryItem | null;
  message: string;
} {
  const state = lockers[lockerId];
  const spec = HOSPITAL_LOCKER_MAP[lockerId];
  if (!state || !spec || !state.unlocked || state.jammed) {
    return {
      lockers,
      inventory,
      transferredItem: null,
      message: 'Unlock the locker first.',
    };
  }

  const item = state.slots[lockerSlotIdx];
  if (!item) {
    return {
      lockers,
      inventory,
      transferredItem: null,
      message: 'That locker compartment is empty.',
    };
  }

  let destIdx =
    typeof targetInventoryIdx === 'number' &&
    targetInventoryIdx >= 0 &&
    targetInventoryIdx < inventory.length
      ? targetInventoryIdx
      : inventory.findIndex((slot) => slot === null);

  if (destIdx === -1) {
    return {
      lockers,
      inventory,
      transferredItem: null,
      message: 'Your Attache Case is full! Make room first.',
    };
  }

  const nextInventory = [...inventory];
  const nextSlots = [...state.slots];

  // If dropped directly onto an occupied inventory slot, swap cleanly with locker compartment!
  const displaced = nextInventory[destIdx];
  nextInventory[destIdx] = item;
  nextSlots[lockerSlotIdx] = displaced ?? null;

  return {
    lockers: {
      ...lockers,
      [lockerId]: {
        ...state,
        slots: nextSlots,
      },
    },
    inventory: nextInventory,
    transferredItem: item,
    message: displaced
      ? `Placed ${item.name} in slot ${destIdx + 1} and stored ${displaced.name} in locker.`
      : `Transferred ${item.name} into Attache Case slot ${destIdx + 1}!`,
  };
}

export function storeInventoryItemInLocker(
  lockers: Record<string, LockerRuntimeState>,
  lockerId: string,
  inventory: Array<ReInventoryItem | null>,
  inventorySlotIdx: number,
  lockerSlotIdx?: number
): {
  lockers: Record<string, LockerRuntimeState>;
  inventory: Array<ReInventoryItem | null>;
  message: string;
} {
  const state = lockers[lockerId];
  if (!state || !state.unlocked || state.jammed) {
    return {
      lockers,
      inventory,
      message: 'Unlock the locker before storing items.',
    };
  }
  const invItem = inventory[inventorySlotIdx];
  if (!invItem) {
    return { lockers, inventory, message: 'No item in that inventory slot.' };
  }

  const destSlot =
    typeof lockerSlotIdx === 'number' &&
    lockerSlotIdx >= 0 &&
    lockerSlotIdx < state.slots.length
      ? lockerSlotIdx
      : state.slots.findIndex((s) => s === null);

  if (destSlot === -1) {
    return { lockers, inventory, message: 'This locker is full.' };
  }

  const nextSlots = [...state.slots];
  const nextInventory = [...inventory];
  const existingInLocker = nextSlots[destSlot];

  nextSlots[destSlot] = invItem;
  nextInventory[inventorySlotIdx] = existingInLocker ?? null;

  return {
    lockers: {
      ...lockers,
      [lockerId]: {
        ...state,
        slots: nextSlots,
      },
    },
    inventory: nextInventory,
    message: `Stored ${invItem.name} inside the locker.`,
  };
}
