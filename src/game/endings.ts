import { EndingId, StandId } from './types';

export interface EndingDefinition {
  id: EndingId;
  roman: string;
  title: string;
  subtitle: string;
  accentColor: string;
  epilogueLead: string;
  hint: string;
}

export const ENDINGS: Record<EndingId, EndingDefinition> = {
  requiem_true: {
    id: 'requiem_true',
    roman: 'ENDING I',
    title: 'Golden Requiem & Infinite Spin',
    subtitle: 'Secret True Evolution Ending · Return to Zero / Saint’s Corpse',
    accentColor: '#f59e0b',
    epilogueLead:
      'By awakening your Stand’s ultimate secret evolution—fusing the Requiem Arrow with Gold Experience or assembling all 7 Saint’s Corpse fragments in the Steel Ball Run Horse Race for Tusk Act 4 or D4C: Love Train—you shattered Sephiroth’s meteor in timeless style. Even Dr. House stood speechless, then quietly slid a golden birthday envelope across the table.',
    hint: 'Evolve Gold Experience to Requiem, OR grab the Steel Ball early, draw Tusk or D4C, collect all 7 Saint’s Corpse parts in the Horse Race, and win.',
  },
  differential_cure: {
    id: 'differential_cure',
    roman: 'ENDING II',
    title: 'Chief Diagnostician of Mt. Differential',
    subtitle: 'Canon Prep Ending · Case Closed',
    accentColor: '#22c55e',
    epilogueLead:
      'Equipped with hospital supplies, ER charts, and your destined Stand, you solved every medical and metaphysical twist up the mountain. House pinned your chart at the summit with one word written in bold: "CURED (HAPPY BIRTHDAY)."',
    hint: 'Collect 2 or more hospital supplies and defeat One-Winged Sephiroth.',
  },
  speedrun_chaos: {
    id: 'speedrun_chaos',
    roman: 'ENDING III',
    title: 'Against All Medical Advice',
    subtitle: 'Chaotic Speedrun Ending · Pure Vibes',
    accentColor: '#fb7185',
    epilogueLead:
      'You ignored almost every herb, mint, and medical chart in Princeton-Plainsboro, climbed an entire snowy mountain anyway, and defeated Sephiroth on pure stubbornness. House is furious—and deeply impressed.',
    hint: 'Win with 0 or 1 hospital pickups and no secret Stand evolution.',
  },
  lupus_discharge: {
    id: 'lupus_discharge',
    roman: 'ENDING IV',
    title: 'It Actually Was Lupus?!',
    subtitle: 'Secret Meme Ending · Emergency Discharge',
    accentColor: '#a855f7',
    epilogueLead:
      'Against every law of House M.D. canon, the summit chart stamped LUPUS in neon ink. House immediately canceled the boss fight, wrote a prescription for birthday cake, and escorted you straight to the party.',
    hint: 'Guess "Lupus" on the summit chart or accept House’s Emergency Discharge after a KO.',
  },
};

export const ALL_ENDING_IDS: EndingId[] = [
  'requiem_true',
  'differential_cure',
  'speedrun_chaos',
  'lupus_discharge',
];

export function resolveVictoryEnding(params: {
  standId: StandId;
  collectedCount: number;
  pickedLupusFinale?: boolean;
}): EndingId {
  if (params.pickedLupusFinale) {
    return 'lupus_discharge';
  }
  if (
    params.standId === 'gold_experience_requiem' ||
    params.standId === 'tusk_act_4' ||
    params.standId === 'd4c_love_train'
  ) {
    return 'requiem_true';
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
