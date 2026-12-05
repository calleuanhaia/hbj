import { StandId } from './types';

export type ReItemId =
  | 'stand_arrow'
  | 'requiem_arrow'
  | 'green_herb'
  | 'red_herb'
  | 'mixed_herb'
  | 'vicodin_mints'
  | 'first_aid_spray'
  | 'chocobo_feather'
  | 'er_chart'
  | 'steel_ball'
  | 'never_lupus_note'
  | 'tetanus_report'
  | 'stand_scan'
  | 'ocarina'
  | 'brass_key'
  | 'silver_key'
  | 'pin_note_0421';

export type ReIconType =
  | 'arrow'
  | 'requiem_arrow'
  | 'herb_green'
  | 'herb_red'
  | 'herb_mixed'
  | 'mints'
  | 'spray'
  | 'feather'
  | 'chart'
  | 'steel_ball'
  | 'note'
  | 'bio_report'
  | 'stand_scan'
  | 'ocarina'
  | 'key_brass'
  | 'key_silver'
  | 'pin_note';

export interface ReInventoryItem {
  id: ReItemId;
  name: string;
  shortLabel: string;
  category: 'Key Item' | 'Recovery' | 'Special' | 'Proof';
  icon: ReIconType;
  examineText: string;
  combinableWith?: ReItemId[];
  usableOutsideBattle: boolean;
  consumable: boolean;
}

export interface InventoryActionResult {
  items: Array<ReInventoryItem | null>;
  message: string;
  hpRestore?: number;
  spRestore?: number;
  fullHp?: boolean;
  steelBallDamage?: number;
  evolveToRequiem?: boolean;
  houseRejectionQuote?: string;
  consumedTurn?: boolean;
}

export function getHouseRequiemRejection(standId: StandId | null): string {
  switch (standId) {
    case 'star_platinum':
      return 'Really, Julia? You glued a Chocobo feather onto an ancient arrow and expected Star Platinum to turn golden? What’s next—prescribing cough syrup for a fracture? A Requiem Arrow ONLY evolves Gold Experience. Everybody lies, including your crafting instincts.';
    case 'magicians_red':
      return 'Cute craft project, MacGyver. Magician’s Red is already on fire—adding a Chocobo feather just makes roast poultry, not Requiem. Only Gold Experience resonates with the Requiem Arrow. Put it away before you set the curtains on fire.';
    case 'crazy_diamond':
      return 'Crazy Diamond fixes broken bones, not gacha RNG. You can’t force a Requiem evolution onto Josuke’s Stand just because you’re feeling fancy. Only Gold Experience resonates with the Requiem Arrow. Stop wasting clinic supplies.';
    case 'sticky_fingers':
      return 'Zipping a Chocobo feather onto a Stand Arrow doesn’t magically summon Giorno’s Requiem, Bruno Jr. Only Gold Experience responds to this arrow—the rest of us actually have to work for a living.';
    case 'silver_chariot':
      return 'Polnareff literally crawled across Rome holding that thing and Silver Chariot STILL couldn’t control Requiem. Only Gold Experience evolves with the Requiem Arrow. Nice try though—solid effort, zero medical merit.';
    case 'tusk':
      return 'Tusk runs on the Golden Spin, not a Part 5 Requiem Arrow with a Chocobo feather glued to it! Want Tusk Act 4? Collect all 7 Saint’s Corpse fragments in the Steel Ball Run Horse Race!';
    case 'ball_breaker':
      return 'Gyro’s Ball Breaker breaks dimensions with pure cavalry rotation, not poultry feathers. Only Gold Experience responds to the Requiem Arrow.';
    case 'd4c':
      return 'Funny Valentine searched infinite parallel universes, and in NONE of them does D4C react to a Requiem Arrow. Collect all 7 Saint’s Corpse fragments in the Horse Race for Love Train!';
    case 'scary_monsters':
      return 'Giving a velociraptor a Requiem Arrow is how you get Jurassic Park: Malpractice Edition. Only Gold Experience reacts to this arrow.';
    case 'mandom':
      return 'You can rewind six seconds all day, Ringo, and the Requiem Arrow still won’t evolve Mandom. Only Gold Experience works.';
    case 'the_world_sbr':
      return 'Alternate Diego’s High Voltage World is nasty enough with knives and gasoline. Leave the Requiem Arrow to Gold Experience.';
    default:
      return 'Whoa there—you haven’t even spun the Stand Arrow Lottery in Exam Room 2 yet! Come talk to me before poking yourself with random hospital artifacts.';
  }
}

export const RE_ITEM_CATALOG: Record<ReItemId, ReInventoryItem> = {
  stand_arrow: {
    id: 'stand_arrow',
    name: 'Magic Stand Arrow',
    shortLabel: 'Stand Arrow',
    category: 'Key Item',
    icon: 'arrow',
    examineText:
      'Found by Dr. House in the ER supply closet. "One prick, one Stand decided by fate." Combine with a Chocobo Feather to craft the Requiem Arrow—only Gold Experience can awaken it!',
    combinableWith: ['chocobo_feather'],
    usableOutsideBattle: true,
    consumable: false,
  },
  requiem_arrow: {
    id: 'requiem_arrow',
    name: 'Requiem Arrow',
    shortLabel: 'Requiem Arrow',
    category: 'Special',
    icon: 'requiem_arrow',
    examineText:
      'The Stand Arrow fused with a golden Chocobo Feather! Radiates Part 5 Requiem power—ONLY responds to Gold Experience.',
    usableOutsideBattle: true,
    consumable: false,
  },
  green_herb: {
    id: 'green_herb',
    name: 'Green Herb',
    shortLabel: 'Green Herb',
    category: 'Recovery',
    icon: 'herb_green',
    examineText:
      'A classic Raccoon City medicinal herb. Restores +50 HP, or Combine with a Red Herb for maximum healing.',
    combinableWith: ['red_herb'],
    usableOutsideBattle: true,
    consumable: true,
  },
  red_herb: {
    id: 'red_herb',
    name: 'Red Herb',
    shortLabel: 'Red Herb',
    category: 'Recovery',
    icon: 'herb_red',
    examineText:
      'Potent crimson herb. Has no effect on its own—Combine with a Green Herb to brew Mixed Herb (G+R).',
    combinableWith: ['green_herb'],
    usableOutsideBattle: false,
    consumable: true,
  },
  mixed_herb: {
    id: 'mixed_herb',
    name: 'Mixed Herb (G+R)',
    shortLabel: 'Herb (G+R)',
    category: 'Recovery',
    icon: 'herb_mixed',
    examineText:
      'Classic Resident Evil blend! Restores Full HP and +25 SP when used.',
    usableOutsideBattle: true,
    consumable: true,
  },
  vicodin_mints: {
    id: 'vicodin_mints',
    name: 'House’s Tic-Tac Mints',
    shortLabel: 'Vicodin Mints',
    category: 'Recovery',
    icon: 'mints',
    examineText:
      'Dr. House’s suspicious orange bottle labeled "Totally Just Mints." Restores +35 SP for Stand skills.',
    usableOutsideBattle: true,
    consumable: true,
  },
  first_aid_spray: {
    id: 'first_aid_spray',
    name: 'First Aid Spray',
    shortLabel: 'F.Aid Spray',
    category: 'Recovery',
    icon: 'spray',
    examineText:
      'Standard Umbrella-issue emergency aerosol. Restores Full HP immediately.',
    usableOutsideBattle: true,
    consumable: true,
  },
  chocobo_feather: {
    id: 'chocobo_feather',
    name: 'Chocobo Feather',
    shortLabel: 'Chocobo Plume',
    category: 'Special',
    icon: 'feather',
    examineText:
      'A shimmering FF7 feather House "borrowed" from Gold Saucer. Use for +20 SP, or Combine with the Magic Stand Arrow to forge a Requiem Arrow!',
    combinableWith: ['stand_arrow'],
    usableOutsideBattle: true,
    consumable: true,
  },
  er_chart: {
    id: 'er_chart',
    name: 'ER Chart #404',
    shortLabel: 'ER Chart',
    category: 'Key Item',
    icon: 'chart',
    examineText:
      'Patient: Julia. Notes: "Shadow It’s-Never-Lupus hates Elec. One-Winged Sephiroth hates Fire & Elec. Rumor: only Gold Experience reacts to a Requiem Arrow."',
    usableOutsideBattle: true,
    consumable: false,
  },
  steel_ball: {
    id: 'steel_ball',
    name: 'Gyro’s Steel Ball',
    shortLabel: 'Steel Ball',
    category: 'Special',
    icon: 'steel_ball',
    examineText:
      'An emerald-grooved Steel Ball humming with Golden Spin! Equips Dr. House with his Johnny Joestar outfit across every scene AND lets Julia hurl Golden Spin strikes in battle (never consumed!).',
    usableOutsideBattle: true,
    consumable: false,
  },
  never_lupus_note: {
    id: 'never_lupus_note',
    name: 'Locker Note: "It’s Never Lupus"',
    shortLabel: 'Never Lupus',
    category: 'Proof',
    icon: 'note',
    examineText:
      'A folded paper hidden inside Hospital Locker #7 with "IT’S NEVER LUPUS" scrawled in bold crimson ink and signed by House. Courtroom proof to crush Foreman’s Lupus claim!',
    usableOutsideBattle: true,
    consumable: false,
  },
  tetanus_report: {
    id: 'tetanus_report',
    name: 'Zero-Tetanus Bio-Assay',
    shortLabel: 'Tetanus Lab',
    category: 'Proof',
    icon: 'bio_report',
    examineText:
      'Sterile toxicology report proving 0% Clostridium tetani spores on the Stand Arrow and zero lockjaw toxins in Julia’s blood. Courtroom proof against Foreman!',
    usableOutsideBattle: true,
    consumable: false,
  },
  stand_scan: {
    id: 'stand_scan',
    name: 'Spectral Aura EEG Scan',
    shortLabel: 'Stand Scan',
    category: 'Proof',
    icon: 'stand_scan',
    examineText:
      'High-contrast MRI & EEG printout revealing a luminous humanoid Stand beside Julia—invisible to non-Stand normies like Foreman. Proves she awakened a special power!',
    usableOutsideBattle: true,
    consumable: false,
  },
  ocarina: {
    id: 'ocarina',
    name: 'Ocarina of Spin',
    shortLabel: 'Ocarina',
    category: 'Key Item',
    icon: 'ocarina',
    examineText:
      'A cobalt 12-hole Ocarina humming with Golden Rotation energy. Play Kroi’s "SPIN" ("Spinning, Spinning, itsumo to kawari nai my brain") to unlock the Spin Research Wing door!',
    usableOutsideBattle: true,
    consumable: false,
  },
  brass_key: {
    id: 'brass_key',
    name: 'Brass Locker Key',
    shortLabel: 'Brass Key',
    category: 'Key Item',
    icon: 'key_brass',
    examineText:
      'A heavy brass hospital key stamped "RECORDS #7". Unlocks Locker #7 in the Records & Locker Room!',
    usableOutsideBattle: true,
    consumable: false,
  },
  silver_key: {
    id: 'silver_key',
    name: 'Silver Spin Key',
    shortLabel: 'Silver Key',
    category: 'Key Item',
    icon: 'key_silver',
    examineText:
      'A cold surgical-steel key tagged "RADIOLOGY SAFE". Unlocks the armored locker inside the Spin Research Wing!',
    usableOutsideBattle: true,
    consumable: false,
  },
  pin_note_0421: {
    id: 'pin_note_0421',
    name: 'Security Memo (PIN: 0421)',
    shortLabel: 'PIN: 0421',
    category: 'Key Item',
    icon: 'pin_note',
    examineText:
      'A crumpled yellow sticky note from the nurse station: "Cryo Lab Safe Code changed to 0421 — DO NOT tell House."',
    usableOutsideBattle: true,
    consumable: false,
  },
};

export function createInitialInventory(): Array<ReInventoryItem | null> {
  return [
    RE_ITEM_CATALOG.green_herb,
    RE_ITEM_CATALOG.first_aid_spray,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
}

export function addInventoryItem(
  items: Array<ReInventoryItem | null>,
  itemId: ReItemId
): { items: Array<ReInventoryItem | null>; added: boolean } {
  if (items.some((it) => it?.id === itemId)) {
    return { items, added: false };
  }
  const emptyIdx = items.findIndex((it) => it === null);
  if (emptyIdx === -1) {
    return { items, added: false };
  }
  const next = [...items];
  next[emptyIdx] = RE_ITEM_CATALOG[itemId];
  return { items: next, added: true };
}

export function moveInventorySlot(
  items: Array<ReInventoryItem | null>,
  fromIdx: number,
  toIdx: number
): InventoryActionResult {
  if (
    fromIdx === toIdx ||
    fromIdx < 0 ||
    toIdx < 0 ||
    fromIdx >= items.length ||
    toIdx >= items.length ||
    !items[fromIdx]
  ) {
    return { items, message: 'Select a valid destination slot.' };
  }
  const next = [...items];
  const temp = next[toIdx];
  next[toIdx] = next[fromIdx];
  next[fromIdx] = temp;
  return {
    items: next,
    message: temp
      ? `Swapped ${next[toIdx]?.name} with ${temp.name}.`
      : `Moved ${next[toIdx]?.name} to slot ${toIdx + 1}.`,
  };
}

export function canCombineItems(
  a: ReInventoryItem | null,
  b: ReInventoryItem | null
): boolean {
  if (!a || !b || a.id === b.id) return false;
  return Boolean(a.combinableWith?.includes(b.id));
}

export function combineInventorySlots(
  items: Array<ReInventoryItem | null>,
  sourceIdx: number,
  targetIdx: number
): InventoryActionResult {
  const source = items[sourceIdx];
  const target = items[targetIdx];

  if (!canCombineItems(source, target) || !source || !target) {
    return {
      items,
      message: 'These items cannot be combined.',
    };
  }

  const pair = new Set([source.id, target.id]);
  const nextItems = [...items];

  if (pair.has('green_herb') && pair.has('red_herb')) {
    nextItems[sourceIdx] = RE_ITEM_CATALOG.mixed_herb;
    nextItems[targetIdx] = null;
    return {
      items: nextItems,
      message:
        'Combined Green Herb + Red Herb into Mixed Herb (G+R)! Restores Full HP & +25 SP.',
    };
  }

  if (pair.has('stand_arrow') && pair.has('chocobo_feather')) {
    nextItems[sourceIdx] = RE_ITEM_CATALOG.requiem_arrow;
    nextItems[targetIdx] = null;
    return {
      items: nextItems,
      message:
        'Crafted the REQUIEM ARROW! Select it and press USE to test it on your Stand.',
    };
  }

  return {
    items,
    message: 'Nothing happened.',
  };
}

export function useInventorySlot(
  items: Array<ReInventoryItem | null>,
  slotIdx: number,
  inBattle: boolean,
  activeStandId: StandId | null = 'star_platinum'
): InventoryActionResult {
  const item = items[slotIdx];
  if (!item) {
    return { items, message: 'Empty slot.' };
  }

  if (item.id === 'red_herb') {
    return {
      items,
      message:
        'Red Herb has no effect alone. Choose COMBINE and pair it with a Green Herb!',
    };
  }

  if (
    item.id === 'er_chart' ||
    item.id === 'never_lupus_note' ||
    item.id === 'tetanus_report' ||
    item.id === 'stand_scan' ||
    item.id === 'brass_key' ||
    item.id === 'silver_key' ||
    item.id === 'pin_note_0421'
  ) {
    return {
      items,
      message: item.examineText,
    };
  }

  if (item.id === 'steel_ball') {
    if (inBattle) {
      return {
        items,
        steelBallDamage: 62,
        spRestore: 8,
        consumedTurn: true,
        message:
          'NYO-HO! Julia hurled Gyro’s Steel Ball using Golden Spin for 62 DMG and +8 SP!',
      };
    }
    return {
      items,
      message:
        'Julia spins the emerald Steel Ball! Dr. House is rocking his Johnny Joestar skin—and you can hurl it in battle for Golden Spin damage!',
    };
  }

  if (item.id === 'ocarina') {
    return {
      items,
      message:
        'Julia lifts the Ocarina of Spin! Use it in the Hospital to play Kroi’s "SPIN" and unlock the Spin Research Wing door.',
    };
  }

  if (item.id === 'stand_arrow') {
    return {
      items,
      message:
        'Julia inspects the Magic Stand Arrow. (Tip: COMBINE with Chocobo Feather to craft the Requiem Arrow!)',
    };
  }

  if (item.id === 'requiem_arrow') {
    if (activeStandId === 'gold_experience') {
      return {
        items,
        evolveToRequiem: true,
        message:
          'KORE GA... REQUIEM DA! Gold Experience absorbed the Requiem Arrow and evolved into GOLD EXPERIENCE REQUIEM!',
      };
    }
    if (activeStandId === 'gold_experience_requiem') {
      return {
        items,
        message:
          'Gold Experience Requiem is already awakened at maximum power!',
      };
    }
    if (activeStandId === 'tusk_act_4') {
      return {
        items,
        message:
          'Tusk Act 4 is already spinning at Infinite Rotation—even a Requiem Arrow cannot out-spin Lesson 5!',
      };
    }
    if (activeStandId === 'd4c_love_train') {
      return {
        items,
        message:
          'D4C: Love Train is already guarded by the Saint’s Corpse light gap—misfortune bounces right off!',
      };
    }
    return {
      items,
      houseRejectionQuote: getHouseRequiemRejection(activeStandId),
      message:
        'Nothing happened! Dr. House popped up to tell you the Requiem Arrow only works on Gold Experience.',
    };
  }

  const nextItems = [...items];
  if (item.consumable) {
    nextItems[slotIdx] = null;
  }

  switch (item.id) {
    case 'green_herb':
      return {
        items: nextItems,
        hpRestore: 50,
        consumedTurn: inBattle,
        message: 'Used Green Herb! Restored +50 HP.',
      };
    case 'mixed_herb':
      return {
        items: nextItems,
        fullHp: true,
        spRestore: 25,
        consumedTurn: inBattle,
        message: 'Used Mixed Herb (G+R)! Restored Full HP and +25 SP!',
      };
    case 'first_aid_spray':
      return {
        items: nextItems,
        fullHp: true,
        consumedTurn: inBattle,
        message: 'Used First Aid Spray! Restored Full HP!',
      };
    case 'vicodin_mints':
      return {
        items: nextItems,
        spRestore: 35,
        consumedTurn: inBattle,
        message: 'Popped House’s Tic-Tac Mints! Restored +35 SP.',
      };
    case 'chocobo_feather':
      return {
        items: nextItems,
        spRestore: 20,
        consumedTurn: inBattle,
        message: 'Used Chocobo Feather! Restored +20 SP.',
      };
    default:
      return { items, message: 'Cannot use that right now.' };
  }
}

export function getEcgCondition(
  hp: number,
  maxHp: number
): { label: 'FINE' | 'CAUTION' | 'DANGER'; color: string } {
  const ratio = maxHp > 0 ? hp / maxHp : 1;
  if (ratio > 0.6) {
    return { label: 'FINE', color: '#22c55e' };
  }
  if (ratio > 0.25) {
    return { label: 'CAUTION', color: '#f59e0b' };
  }
  return { label: 'DANGER', color: '#ef4444' };
}
