import { EndingId, StandId } from './types';

export type EndingCategory = 'evolution' | 'secret' | 'canon';

export interface EndingCategoryMeta {
  id: EndingCategory;
  label: string;
  description: string;
  accentColor: string;
}

export const ENDING_CATEGORIES: EndingCategoryMeta[] = [
  {
    id: 'evolution',
    label: 'Stand Evolutions',
    description: 'True pinnacle endings unlocked by evolving a legendary Stand.',
    accentColor: '#f59e0b',
  },
  {
    id: 'secret',
    label: 'Secret & Crossover',
    description: 'Hidden alliance, Steel Ball Run, and full-proof routes.',
    accentColor: '#38bdf8',
  },
  {
    id: 'canon',
    label: 'Story & Chaos',
    description: 'Main summit verdicts, speedrun grit, and medical twists.',
    accentColor: '#22c55e',
  },
];

export interface EndingDefinition {
  id: EndingId;
  roman: string;
  category: EndingCategory;
  title: string;
  subtitle: string;
  accentColor: string;
  epilogueLead: string;
  hint: string;
  isSecretOrSpecial: boolean;
}

export const ENDINGS: Record<EndingId, EndingDefinition> = {
  requiem_true: {
    id: 'requiem_true',
    roman: 'ENDING I',
    category: 'evolution',
    title: 'Golden Experience Requiem',
    subtitle: 'Stand Evolution I · Return to Zero',
    accentColor: '#f59e0b',
    epilogueLead:
      'By fusing the Stand Arrow with a Chocobo Feather and piercing Gold Experience, you awakened Return to Zero. Sephiroth’s meteor never even reached truth—House quietly slid a golden birthday envelope across the summit table.',
    hint: 'Draw Gold Experience, combine Stand Arrow + Chocobo Feather, evolve to Requiem, and win.',
    isSecretOrSpecial: true,
  },
  tusk_infinite_spin: {
    id: 'tusk_infinite_spin',
    roman: 'ENDING II',
    category: 'evolution',
    title: 'Lesson 5: Infinite Rotation',
    subtitle: 'Stand Evolution II · Tusk Act 4',
    accentColor: '#ec4899',
    epilogueLead:
      'Carrying the Steel Ball across the snowy ridge, you assembled all 7 Saint’s Corpse fragments in the Horse Race and unleashed Tusk Act 4! Chumimin’s infinite spin tore straight through Sephiroth’s wing and left Johnny-House grinning in awe.',
    hint: 'Grab the Steel Ball, draw Tusk, collect all 7 Saint’s Corpse parts in the Horse Race, and win.',
    isSecretOrSpecial: true,
  },
  love_train_valentine: {
    id: 'love_train_valentine',
    roman: 'ENDING III',
    category: 'evolution',
    title: 'D4C: Love Train',
    subtitle: 'Stand Evolution III · Golden Barrier of Fortune',
    accentColor: '#38bdf8',
    epilogueLead:
      'With all 7 Saint’s Corpse relics aligned behind D4C, every calamity on Mt. Differential slid away from Julia’s birthday! Golden dimensional light crowned the summit as House declared misfortune officially discharged.',
    hint: 'Grab the Steel Ball, draw D4C, collect all 7 Saint’s Corpse parts in the Horse Race, and win.',
    isSecretOrSpecial: true,
  },
  retro_crossover: {
    id: 'retro_crossover',
    roman: 'ENDING IV',
    category: 'secret',
    title: 'Multiverse Annex Party',
    subtitle: 'Secret Crossover Ending · All 5 Guest Icons',
    accentColor: '#14b8a6',
    epilogueLead:
      'Mario, Sonic, Yoshi, Makoto Yuki, and CJ rolled straight up Mt. Differential alongside you! Sephiroth stood zero chance against a full retro squad—and everyone crashed Julia’s birthday kitchen together.',
    hint: 'Recruit all 5 hidden guest icons inside the Clinic Annex and defeat Sephiroth.',
    isSecretOrSpecial: true,
  },
  steel_ball_cowboy: {
    id: 'steel_ball_cowboy',
    roman: 'ENDING V',
    category: 'secret',
    title: 'Steel Ball Run Partners',
    subtitle: 'Secret Timeline Ending · Johnny & Gyro’s Trail',
    accentColor: '#60a5fa',
    epilogueLead:
      'You discovered Gyro’s Steel Ball before House’s exam, shifting the entire expedition into the Steel Ball Run universe! Riding the mountain winds alongside Johnny-House, you conquered the summit by pure Golden Spin.',
    hint: 'Find the Steel Ball in the hospital before your exam and clear the adventure.',
    isSecretOrSpecial: true,
  },
  perfect_diagnosis: {
    id: 'perfect_diagnosis',
    roman: 'ENDING VI',
    category: 'secret',
    title: 'Full Board Clearance',
    subtitle: 'Secret Detective Ending · All 3 Medical Proofs',
    accentColor: '#a3e635',
    epilogueLead:
      'With the Tetanus Report, Stand Scan, and Never-Lupus Note all filed cleanly in your case, even Foreman had to sign off without a single objection. House framed your flawless chart right next to the birthday cake.',
    hint: 'Collect all 3 diagnostic proofs (Tetanus Report, Stand Scan, Never-Lupus Note) and win.',
    isSecretOrSpecial: true,
  },
  differential_cure: {
    id: 'differential_cure',
    roman: 'ENDING VII',
    category: 'canon',
    title: 'Chief Diagnostician of Mt. Differential',
    subtitle: 'Canon Prep Ending · Case Closed',
    accentColor: '#22c55e',
    epilogueLead:
      'Equipped with hospital supplies, ER charts, and your destined Stand, you solved every medical and metaphysical twist up the mountain. House pinned your chart at the summit with one word written in bold: "CURED (HAPPY BIRTHDAY)."',
    hint: 'Collect 2 or more hospital supplies and defeat One-Winged Sephiroth.',
    isSecretOrSpecial: false,
  },
  speedrun_chaos: {
    id: 'speedrun_chaos',
    roman: 'ENDING VIII',
    category: 'canon',
    title: 'Against All Medical Advice',
    subtitle: 'Chaotic Speedrun Ending · Pure Grit',
    accentColor: '#fb7185',
    epilogueLead:
      'You ignored almost every herb, mint, and medical chart in Princeton-Plainsboro, climbed an entire snowy mountain anyway, and defeated Sephiroth on pure stubbornness. House is furious—and deeply impressed.',
    hint: 'Win with 0 or 1 hospital pickups and no secret route active.',
    isSecretOrSpecial: false,
  },
  lupus_discharge: {
    id: 'lupus_discharge',
    roman: 'ENDING IX',
    category: 'canon',
    title: 'It Actually Was Lupus?!',
    subtitle: 'Secret Summit Verdict · Neon Chart Stamp',
    accentColor: '#a855f7',
    epilogueLead:
      'Against every law of House M.D. canon, the summit chart stamped LUPUS in neon ink when you guessed it to House’s face. He stared in disbelief, ripped off his stethoscope, and ordered emergency birthday cake.',
    hint: 'Defeat Sephiroth and choose "Was it actually Lupus?" on Dr. House’s final summit check.',
    isSecretOrSpecial: true,
  },
  emergency_discharge: {
    id: 'emergency_discharge',
    roman: 'ENDING X',
    category: 'canon',
    title: 'Emergency Discharge (AMA)',
    subtitle: 'Battle Bailout Ending · Signed Against Advice',
    accentColor: '#c084fc',
    epilogueLead:
      'After taking a brutal hit in battle, House refused to fill out paperwork, forged an Emergency Discharge straight to the birthday room, and handed you a cake slice instead of an IV drip.',
    hint: 'Get knocked out in a main battle and accept Dr. House’s Emergency Discharge.',
    isSecretOrSpecial: true,
  },
};

export const ALL_ENDING_IDS: EndingId[] = [
  'requiem_true',
  'tusk_infinite_spin',
  'love_train_valentine',
  'retro_crossover',
  'steel_ball_cowboy',
  'perfect_diagnosis',
  'differential_cure',
  'speedrun_chaos',
  'lupus_discharge',
  'emergency_discharge',
];

export function getEndingsByCategory(category: EndingCategory): EndingDefinition[] {
  return ALL_ENDING_IDS.map((id) => ENDINGS[id]).filter(
    (item) => item.category === category
  );
}

export function resolveVictoryEnding(params: {
  standId: StandId;
  collectedCount: number;
  pickedLupusFinale?: boolean;
  emergencyDischarge?: boolean;
  retroSquadComplete?: boolean;
  hasSteelBall?: boolean;
  allMedicalProofs?: boolean;
}): EndingId {
  if (params.emergencyDischarge) {
    return 'emergency_discharge';
  }
  if (params.pickedLupusFinale) {
    return 'lupus_discharge';
  }
  if (params.standId === 'gold_experience_requiem') {
    return 'requiem_true';
  }
  if (params.standId === 'tusk_act_4') {
    return 'tusk_infinite_spin';
  }
  if (params.standId === 'd4c_love_train') {
    return 'love_train_valentine';
  }
  if (params.retroSquadComplete) {
    return 'retro_crossover';
  }
  if (params.hasSteelBall) {
    return 'steel_ball_cowboy';
  }
  if (params.allMedicalProofs) {
    return 'perfect_diagnosis';
  }
  if (params.collectedCount >= 2) {
    return 'differential_cure';
  }
  return 'speedrun_chaos';
}

const STORAGE_KEY = 'larpersona_unlocked_endings_v1';

export function loadUnlockedEndings(): EndingId[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is EndingId =>
      ALL_ENDING_IDS.includes(id as EndingId)
    );
  } catch {
    return [];
  }
}

export function saveUnlockedEnding(endingId: EndingId): EndingId[] {
  const existing = loadUnlockedEndings();
  if (existing.includes(endingId)) return existing;
  const next = [...existing, endingId];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode failures
  }
  return next;
}
