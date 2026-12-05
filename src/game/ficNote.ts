import { EndingId, SocialStats } from './types';

export interface FicNoteRule {
  number: number;
  text: string;
}

export interface FicNoteEntry {
  id: string;
  wish: string;
  canonTitle: string;
  fanficText: string;
  realityEffect: string;
  crossoverTag: string;
  statBoost: Partial<Pick<SocialStats, 'charm' | 'guts' | 'knowledge'>>;
  createdAt: string;
}

export const FIC_NOTE_RULES: FicNoteRule[] = [
  {
    number: 1,
    text: 'Write anything you wish inside this notebook, and it becomes official extra fanfic canon.',
  },
  {
    number: 2,
    text: 'Have fun.',
  },
  {
    number: 3,
    text: 'Happy Birthday, Julia.',
  },
];

export const FIC_NOTE_SAMPLE_PROMPTS: string[] = [
  'Make the fanfic where Kakyoin laid an egg 100% canon',
  'Dr. House and Wilson open a bakery on top of Mt. Differential',
  'Gyro Zeppeli joins the Phantom Thieves and teaches Sephiroth how to spin',
];

const STORAGE_KEY = 'larpersona_fic_note_entries_v1';

export function isFicNoteUnlocked(unlockedEndings: EndingId[]): boolean {
  return unlockedEndings.length > 0;
}

function hashText(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createFicNoteEntry(rawWish: string): FicNoteEntry {
  const wish = rawWish.trim().slice(0, 320);
  const lower = wish.toLowerCase();
  const seed = hashText(lower);

  const hasKakyoinEgg =
    /kakyoin|egg|ovo|jouta|charmy\s*green|jotaro/.test(lower);
  const hasSbr =
    /gyro|johnny|steel\s*ball|sbr|diego|valentine|horse|spin/.test(lower);
  const hasHouse =
    /house|wilson|foreman|cuddy|lupus|vicodin|hospital|doctor/.test(lower);
  const hasFf7 =
    /sephiroth|cloud|tifa|aerith|ff7|chocobo|meteor|masamune/.test(lower);
  const hasPersona =
    /persona|joker|morgana|ryuji|akechi|phantom|velvet|calling\s*card/.test(
      lower
    );
  const hasZelda =
    /zelda|link|ocarina|ganon|hyrule|triforce/.test(lower);
  const hasBirthday =
    /birthday|anivers|cake|bolo|party|festa|julia/.test(lower);

  let canonTitle = 'Canon Amendment: Extra Fanfic Sealed';
  let crossoverTag = 'Omniverse Bonus Archive';
  let fanficText = '';
  let realityEffect = 'Purely extra fanfic lore · zero gameplay changes.';
  let statBoost: FicNoteEntry['statBoost'] = {};

  if (hasKakyoinEgg) {
    canonTitle = 'Canon Decree: The Hierophant Egg Prophecy';
    crossoverTag = 'JoJo × CLAMP Extra Lore';
    fanficText =
      `Page written in golden ink: "${wish}." The very next morning in Room 2 of Princeton-Plainsboro, Noriaki Kakyoin adjusts his sunglasses beside a glowing emerald polka-dot egg sitting in a hospital incubator. Jotaro tips his cap and mutters, "Yare yare daze... guess it really is canon now." Dr. House taps the incubator glass with his cane and announces to the bewildered staff: "Differential diagnosis complete—it's not Lupus, it's Charmy Green, and it belongs at Julia's birthday party."`;
    realityEffect =
      'Charmy Green Archive · Saved in your extra Fic Note chronicles.';
  } else if (hasSbr) {
    canonTitle = 'Canon Decree: Golden Ratio Timeline';
    crossoverTag = 'Steel Ball Run Extra Lore';
    fanficText =
      `Ink spins across the lined sheet: "${wish}." Across the snowy ridge of Mt. Differential, Gyro Zeppeli flashes a golden-grilled grin—"Nyo-ho! The Golden Rectangle never lies!"—while Johnny Joestar raises a glowing teacup beside Julia. Even the Steel Ball pauses mid-orbit just to stamp this fanfic into the bonus scrapbook.`;
    realityEffect =
      'Infinite Spin Scrapbook · Saved in your extra Fic Note chronicles.';
  } else if (hasFf7) {
    canonTitle = 'Canon Decree: Summit Subplot Rewritten';
    crossoverTag = 'Final Fantasy VII Extra Lore';
    fanficText =
      `Silver feathers scatter across the margins: "${wish}." High above the clouds, One-Winged Sephiroth lowers the Masamune mid-monologue, stares at the fanfic page floating in midair, and sighs dramatically: "Wait... this wasn't in the Reunion." Meanwhile, a celebratory Chocobo trots past holding a banner stamped CANON.`;
    realityEffect =
      'One-Winged Bonus Page · Saved in your extra Fic Note chronicles.';
  } else if (hasHouse) {
    canonTitle = 'Canon Decree: Princeton-Plainsboro Redline';
    crossoverTag = 'House M.D. Extra Cut';
    fanficText =
      `A sharp red marker slashes across the hospital whiteboard: "${wish}." Dr. Gregory House spins his cane once, pops a celebratory Vicodin mint, and points straight at Julia: "Congratulations, you wrote a whole alternate episode. Wilson's already crying happy tears—don't make me bill your insurance for this masterpiece."`;
    realityEffect =
      'Chief Diagnostician Bonus Page · Saved in your extra Fic Note chronicles.';
  } else if (hasPersona) {
    canonTitle = 'Canon Decree: Velvet Room Calling Card';
    crossoverTag = 'Persona 5 Extra Lore';
    fanficText =
      `A crimson Calling Card flutters out from between the notebook pages: "${wish}." Deep inside the Velvet Room, bells chime as the Phantom Thieves celebrate Julia's newest fanfic. Morgana insists he is definitely not a cat—just an enthusiastic reader.`;
    realityEffect =
      'Phantom Thief Scrapbook · Saved in your extra Fic Note chronicles.';
  } else if (hasZelda) {
    canonTitle = 'Canon Decree: Ocarina Timeline Split';
    crossoverTag = 'Hyrule × SBR Extra Lore';
    fanficText =
      `As the final note rings out, a golden Triforce crest stamps the page: "${wish}." A sparkling alternate timeline opens inside the notebook where Julia spins a cozy side-story from Hyrule to Princeton-Plainsboro.`;
    realityEffect =
      'Hero of Fanfic Archive · Saved in your extra Fic Note chronicles.';
  } else if (hasBirthday) {
    canonTitle = 'Canon Decree: Eternal Birthday Miracle';
    crossoverTag = 'Julia’s Birthday Extra';
    fanficText =
      `Candlelight washes over the margins as the Fic Note records: "${wish}." Every hero, rival, Stand user, and reluctant doctor puts down their weapons for one unforgettable moment to cheer for Julia inside this bonus notebook.`;
    realityEffect =
      'Birthday Miracle Page · Saved in your extra Fic Note chronicles.';
  } else {
    const openings = [
      `Golden ink settles into the black-bound parchment around Julia's fanfic: "${wish}."`,
      `A resonant chime echoes softly from Princeton-Plainsboro to the summit as the notebook records: "${wish}."`,
      `Every page shimmers with crimson Stardust as the Fic Note preserves Julia's newest story: "${wish}."`,
    ];
    const twists = [
      `Dr. House squinted at the sudden plot twist, tapped his cane twice, and muttered, "Well, nobody can prove it's Lupus—great fanfic though."`,
      `Beside the campfire, Julia's Stand struck a dramatic JoJo pose as confetti rained down inside the margins of the book.`,
      `Even Sephiroth paused mid-glare to whisper, "Impressive... this bonus chapter belongs in the archive."`,
    ];
    const tags = [
      'Multiverse Fanfic Archive',
      'Stardust Bonus Story',
      'Phantom Extra Chapter',
    ];

    canonTitle = `Canon Decree #${(seed % 99) + 1}: Bonus Story Sealed`;
    crossoverTag = tags[seed % tags.length];
    fanficText = `${openings[seed % openings.length]} ${twists[(seed >> 3) % twists.length]}`;
    realityEffect =
      'Bonus Fanfic Entry · Purely extra lore with no gameplay impact.';
  }

  return {
    id: `fic_${Date.now()}_${seed.toString(36)}`,
    wish,
    canonTitle,
    fanficText,
    realityEffect,
    crossoverTag,
    statBoost,
    createdAt: new Date().toISOString(),
  };
}

export function loadFicNoteEntries(): FicNoteEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is FicNoteEntry =>
        Boolean(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.wish === 'string' &&
        typeof entry.fanficText === 'string'
    );
  } catch {
    return [];
  }
}

export function saveFicNoteEntries(entries: FicNoteEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function appendFicNoteEntry(
  entries: FicNoteEntry[],
  wishText: string
): { entries: FicNoteEntry[]; created: FicNoteEntry | null } {
  const trimmed = wishText.trim();
  if (!trimmed) {
    return { entries, created: null };
  }
  const created = createFicNoteEntry(trimmed);
  const next = [created, ...entries].slice(0, 30);
  saveFicNoteEntries(next);
  return { entries: next, created };
}

export function removeFicNoteEntry(
  entries: FicNoteEntry[],
  id: string
): FicNoteEntry[] {
  const next = entries.filter((item) => item.id !== id);
  saveFicNoteEntries(next);
  return next;
}

export function applyFicNoteBonusesToStats(
  baseStats: SocialStats,
  _entries: FicNoteEntry[]
): SocialStats {
  // Fic Note is purely an extra post-game creative feature and never alters gameplay stats.
  return baseStats;
}
