export type RetroCharacterId =
  | 'mario_nes'
  | 'yoshi_snes'
  | 'sonic_md'
  | 'makoto_ps2'
  | 'cj_ps2';

export type RetroHardwareKind =
  | 'cartridge_nes'
  | 'cartridge_snes'
  | 'cartridge_md'
  | 'dvd_ps2';

export type PokemonMoveType =
  | 'FIRE'
  | 'FIGHT'
  | 'SPEED'
  | 'ALMIGHTY'
  | 'HEAL'
  | 'CHAOS';

export interface PokemonMove {
  id: string;
  name: string;
  type: PokemonMoveType;
  power: number;
  accuracy: number;
  healAmount?: number;
  guardThisTurn?: boolean;
  bypassDefense?: boolean;
  description: string;
}

export function getShortConsoleLabel(id: RetroCharacterId): string {
  switch (id) {
    case 'mario_nes':
      return 'NES';
    case 'yoshi_snes':
      return 'SNES';
    case 'sonic_md':
      return 'MEGA DRIVE';
    case 'makoto_ps2':
    case 'cj_ps2':
      return 'PS2';
  }
}

export interface RetroCharacterDef {
  id: RetroCharacterId;
  name: string;
  gameTitle: string;
  consoleName: string;
  hardwareKind: RetroHardwareKind;
  rarityLabel: string;
  isUltraRare: boolean;
  accentColor: string;
  caseColor: string;
  maxHp: number;
  attackStat: number;
  speedStat: number;
  spriteKey:
    | 'retroMario'
    | 'retroYoshi'
    | 'retroSonic'
    | 'retroMakoto'
    | 'retroCj';
  summonLine: string;
  moves: [PokemonMove, PokemonMove, PokemonMove, PokemonMove];
}

export const CJ_KURWA_MOVES: [PokemonMove, PokemonMove, PokemonMove, PokemonMove] = [
  {
    id: 'kurwa_baguvix',
    name: 'BAGUVIX GOD SLAP',
    type: 'CHAOS',
    power: 120,
    accuracy: 100,
    bypassDefense: true,
    description: 'God-mode cheat strike! Bypasses guard & slams with 120 PWR.',
  },
  {
    id: 'kurwa_hesoyam',
    name: 'HESOYAM ARMOR DROP',
    type: 'HEAL',
    power: 85,
    accuracy: 100,
    healAmount: 65,
    description: 'Calls down $250,000, heals +65 HP & blasts enemy for 85 PWR.',
  },
  {
    id: 'kurwa_aezakmi',
    name: 'AEZAKMI ZERO WANTED',
    type: 'CHAOS',
    power: 108,
    accuracy: 100,
    bypassDefense: true,
    description: 'Erases enemy defense stars and delivers a 108 PWR Grove combo.',
  },
  {
    id: 'kurwa_train',
    name: 'ALL YOU HAD TO DO',
    type: 'ALMIGHTY',
    power: 145,
    accuracy: 100,
    bypassDefense: true,
    description: 'CJ & a runaway freight train obliterate the target (145 PWR).',
  },
];

export const RETRO_CHARACTERS: Record<RetroCharacterId, RetroCharacterDef> = {
  mario_nes: {
    id: 'mario_nes',
    name: 'Mario',
    gameTitle: 'Super Mario Bros.',
    consoleName: 'NES (8-Bit Cartridge)',
    hardwareKind: 'cartridge_nes',
    rarityLabel: 'STARTER CARTRIDGE',
    isUltraRare: false,
    accentColor: '#ef4444',
    caseColor: '#64748b',
    maxHp: 118,
    attackStat: 30,
    speedStat: 24,
    spriteKey: 'retroMario',
    summonLine: 'Mario leaps out of the 8-bit NES Cartridge! "It’s-a me!"',
    moves: [
      {
        id: 'mario_stomp',
        name: '8-Bit Stomp',
        type: 'FIGHT',
        power: 34,
        accuracy: 100,
        description: 'Classic jump stomp straight onto the sentinel head.',
      },
      {
        id: 'mario_fireball',
        name: 'Fire Flower Toss',
        type: 'FIRE',
        power: 46,
        accuracy: 95,
        description: 'Bouncing 8-bit fireballs with crisp burn impact.',
      },
      {
        id: 'mario_mushroom',
        name: 'Super Mushroom',
        type: 'HEAL',
        power: 0,
        accuracy: 100,
        healAmount: 45,
        description: 'Powers up and restores 45 HP immediately.',
      },
      {
        id: 'mario_starman',
        name: 'Starman Guard',
        type: 'SPEED',
        power: 24,
        accuracy: 100,
        guardThisTurn: true,
        description: 'Strikes lightly and halves incoming damage this turn.',
      },
    ],
  },
  yoshi_snes: {
    id: 'yoshi_snes',
    name: 'Yoshi',
    gameTitle: 'Super Mario World',
    consoleName: 'SNES (16-Bit Cartridge)',
    hardwareKind: 'cartridge_snes',
    rarityLabel: '16-BIT CARTRIDGE',
    isUltraRare: false,
    accentColor: '#22c55e',
    caseColor: '#a855f7',
    maxHp: 126,
    attackStat: 31,
    speedStat: 28,
    spriteKey: 'retroYoshi',
    summonLine: 'Yoshi hatches from the Super Mario World SNES Cartridge!',
    moves: [
      {
        id: 'yoshi_tongue',
        name: 'Tongue Snatch',
        type: 'FIGHT',
        power: 36,
        accuracy: 100,
        description: 'Snaps at the enemy chassis and steals rhythm.',
      },
      {
        id: 'yoshi_egg',
        name: 'Spotted Egg Toss',
        type: 'SPEED',
        power: 48,
        accuracy: 95,
        description: 'Arcs a high-velocity SNES egg right at the target.',
      },
      {
        id: 'yoshi_melon',
        name: 'Yoshi’s Island Fruit',
        type: 'HEAL',
        power: 0,
        accuracy: 100,
        healAmount: 48,
        description: 'Snacks on pixel berries to restore 48 HP.',
      },
      {
        id: 'yoshi_flutter',
        name: 'Flutter Kick',
        type: 'FIGHT',
        power: 38,
        accuracy: 100,
        guardThisTurn: true,
        description: 'Air-kicks and dodges mid-air to halve incoming damage.',
      },
    ],
  },
  sonic_md: {
    id: 'sonic_md',
    name: 'Sonic',
    gameTitle: 'Sonic the Hedgehog 1',
    consoleName: 'Mega Drive (16-Bit Cartridge)',
    hardwareKind: 'cartridge_md',
    rarityLabel: 'SEGA CARTRIDGE',
    isUltraRare: false,
    accentColor: '#3b82f6',
    caseColor: '#1e293b',
    maxHp: 112,
    attackStat: 34,
    speedStat: 40,
    spriteKey: 'retroSonic',
    summonLine: 'Sonic blasts out of the Mega Drive cartridge at Mach 1!',
    moves: [
      {
        id: 'sonic_spindash',
        name: 'Blast Spin Dash',
        type: 'SPEED',
        power: 48,
        accuracy: 95,
        description: 'Revved-up Genesis spin dash tearing into armor.',
      },
      {
        id: 'sonic_homing',
        name: 'Green Hill Homing',
        type: 'FIGHT',
        power: 38,
        accuracy: 100,
        description: 'Never misses — bounces straight off the enemy visor.',
      },
      {
        id: 'sonic_ring',
        name: 'Golden Ring Shield',
        type: 'HEAL',
        power: 0,
        accuracy: 100,
        healAmount: 40,
        guardThisTurn: true,
        description: 'Restores 40 HP and puts up Ring Protection for 1 turn.',
      },
      {
        id: 'sonic_chaos',
        name: 'Supersonic Loop',
        type: 'SPEED',
        power: 58,
        accuracy: 90,
        description: 'Loop-de-loop blitz with massive critical potential.',
      },
    ],
  },
  makoto_ps2: {
    id: 'makoto_ps2',
    name: 'Makoto Yuki',
    gameTitle: 'Persona 3 FES',
    consoleName: 'PlayStation 2 (DVD)',
    hardwareKind: 'dvd_ps2',
    rarityLabel: 'PS2 DVD CLASSIC',
    isUltraRare: false,
    accentColor: '#06b6d4',
    caseColor: '#1d4ed8',
    maxHp: 130,
    attackStat: 36,
    speedStat: 32,
    spriteKey: 'retroMakoto',
    summonLine: 'Makoto Yuki steps out of the PS2 Persona 3 disc! "Burn My Dread!"',
    moves: [
      {
        id: 'makoto_cadenza',
        name: 'Orpheus Agilao',
        type: 'FIRE',
        power: 48,
        accuracy: 95,
        description: 'Summons Orpheus to engulf the enemy in Tartarus flames.',
      },
      {
        id: 'makoto_slash',
        name: 'SEES Blade Arc',
        type: 'FIGHT',
        power: 40,
        accuracy: 100,
        description: 'Calm one-handed sword combo while adjusting headphones.',
      },
      {
        id: 'makoto_diarama',
        name: 'Velvet Diarama',
        type: 'HEAL',
        power: 0,
        accuracy: 100,
        healAmount: 55,
        description: 'Cyan Velvet Room light restores 55 HP.',
      },
      {
        id: 'makoto_armageddon',
        name: 'Thanatos Sever',
        type: 'ALMIGHTY',
        power: 62,
        accuracy: 95,
        bypassDefense: true,
        description: 'Unleashes Almighty coffin energy bypassing defenses.',
      },
    ],
  },
  cj_ps2: {
    id: 'cj_ps2',
    name: 'Carl "CJ" Johnson',
    gameTitle: 'GTA: San Andreas',
    consoleName: 'PlayStation 2 (Ultra Rare DVD)',
    hardwareKind: 'dvd_ps2',
    rarityLabel: 'ULTRA RARE PS2 DVD',
    isUltraRare: true,
    accentColor: '#10b981',
    caseColor: '#065f46',
    maxHp: 165,
    attackStat: 45,
    speedStat: 36,
    spriteKey: 'retroCj',
    summonLine:
      'ULTRA RARE PS2 DISC! CJ walks out: "Ah shit, here we go again."',
    moves: [
      {
        id: 'cj_bat',
        name: 'Grove Street Bat',
        type: 'FIGHT',
        power: 56,
        accuracy: 100,
        description: 'Heavy Los Santos slugger swing that cracks CRT glass.',
      },
      {
        id: 'cj_hydraulics',
        name: 'Lowrider Hydraulics',
        type: 'SPEED',
        power: 64,
        accuracy: 95,
        description: 'Launches an airborne Seville Boulevard bumper slam.',
      },
      {
        id: 'cj_cluckin',
        name: 'Number 9 Large Combo',
        type: 'HEAL',
        power: 0,
        accuracy: 100,
        healAmount: 65,
        description: 'Two number 9s & extra dip restore +65 HP.',
      },
      {
        id: 'cj_jetpack',
        name: 'Area 69 Jetpack',
        type: 'ALMIGHTY',
        power: 76,
        accuracy: 95,
        bypassDefense: true,
        description: 'Stolen Black Project dual-SMG strafe from above!',
      },
    ],
  },
};

export const ALL_RETRO_CHARACTER_IDS: RetroCharacterId[] = [
  'mario_nes',
  'yoshi_snes',
  'sonic_md',
  'makoto_ps2',
  'cj_ps2',
];

export interface RetroEnemyDef {
  id: string;
  name: string;
  level: number;
  title: string;
  maxHp: number;
  defenseFactor: number;
  spriteKey: 'retroAnnexEnemy' | 'drBowserDoc';
  moves: Array<{ name: string; power: number; quote: string }>;
}

export const DR_BOWSER_ENEMY_IDX = 2;

export const ANNEX_ENEMIES: RetroEnemyDef[] = [
  {
    id: 'crt_sentinel',
    name: 'CRT Patrol Sentinel',
    level: 24,
    title: '??????’s Hospital Security',
    maxHp: 195,
    defenseFactor: 0.72,
    spriteKey: 'retroAnnexEnemy',
    moves: [
      {
        name: 'Scanline Laser',
        power: 28,
        quote: 'Sentinel sweeps the aisle with a 60Hz beam!',
      },
      {
        name: 'Static Shock',
        power: 36,
        quote: 'CRT tube discharges raw arcade voltage!',
      },
    ],
  },
  {
    id: 'pager_mech',
    name: 'Hallway Alert Mech',
    level: 26,
    title: 'Stealth Wing Guard',
    maxHp: 225,
    defenseFactor: 0.68,
    spriteKey: 'retroAnnexEnemy',
    moves: [
      {
        name: 'Flashlight Baton',
        power: 31,
        quote: 'Guard spots movement and swings a stun baton!',
      },
      {
        name: 'Backup Siren',
        power: 40,
        quote: 'Red alarm siren rattles the cartridge shelves!',
      },
    ],
  },
  {
    id: 'dr_bowser',
    name: 'Dr. Bowser, M.D. (Fake)',
    level: 30,
    title: 'Chief of ??????’s Hospital',
    maxHp: 340,
    defenseFactor: 0.58,
    spriteKey: 'drBowserDoc',
    moves: [
      {
        name: 'Malpractice Fire Breath',
        power: 36,
        quote: 'Dr. Bowser breathes fiery crayon smoke across the ward!',
      },
      {
        name: 'Spiked Stethoscope Slam',
        power: 46,
        quote: 'Dr. Bowser swings a spiked Koopa shell & stethoscope!',
      },
      {
        name: 'Illegible Prescription',
        power: 32,
        quote: 'Dr. Bowser throws a clipboard full of angry doodles!',
      },
    ],
  },
];

export function getRetroCharacterDef(id: RetroCharacterId): RetroCharacterDef {
  return RETRO_CHARACTERS[id];
}

export const ARCADE_RETRO_UNLOCKS_KEY = 'hbj_arcade_retro_unlocks_v1';

export function loadPersistentArcadeRetroUnlocks(): RetroCharacterId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ARCADE_RETRO_UNLOCKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is RetroCharacterId =>
      ALL_RETRO_CHARACTER_IDS.includes(id as RetroCharacterId)
    );
  } catch {
    return [];
  }
}

export function savePersistentArcadeRetroUnlock(
  charId: RetroCharacterId
): RetroCharacterId[] {
  const current = loadPersistentArcadeRetroUnlocks();
  if (current.includes(charId)) return current;
  const next = [...current, charId];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        ARCADE_RETRO_UNLOCKS_KEY,
        JSON.stringify(next)
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

