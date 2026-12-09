export type AchievementCategory = 'Story' | 'Combat' | 'Secrets' | 'Arcade';

export type AchievementTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export type AchievementId =
  | 'stand_awakened'
  | 'safe_cracker'
  | 'spin_melody'
  | 'court_objection'
  | 'corpse_collector'
  | 'requiem_awakening'
  | 'spin_evolution'
  | 'cj_secret_code'
  | 'retro_squad'
  | 'prescribed_victory'
  | 'kart_grand_prix'
  | 'kart_drift_king'
  | 'wario_survivor'
  | 'alchemist_time_stop'
  | 'unbroken_soul'
  | 'piano_virtuoso'
  | 'master_baker'
  | 'summit_victor'
  | 'secret_ending_hunter'
  | 'malpractice_bailout'
  | 'timeline_explorer'
  | 'ending_collector';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  points: number;
  secret?: boolean;
}

export interface UnlockedAchievementRecord {
  id: AchievementId;
  unlockedAt: number;
}

export type UnlockedAchievementMap = Partial<
  Record<AchievementId, UnlockedAchievementRecord>
>;

export const ACHIEVEMENT_EVENT_NAME = 'larpersona:achievement-unlocked';

const STORAGE_KEY = 'larpersona_achievements_v1';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'stand_awakened',
    title: 'Arrow of Fate',
    description: 'Awaken your first Stand inside Princeton-Plainsboro.',
    category: 'Story',
    tier: 'Bronze',
    points: 15,
  },
  {
    id: 'safe_cracker',
    title: 'Code Breaker',
    description: 'Crack the passcode on a locked hospital safe.',
    category: 'Secrets',
    tier: 'Silver',
    points: 25,
    secret: true,
  },
  {
    id: 'spin_melody',
    title: 'Golden Resonance',
    description: 'Play the hidden melody to open a sealed hospital wing.',
    category: 'Secrets',
    tier: 'Silver',
    points: 25,
    secret: true,
  },
  {
    id: 'court_objection',
    title: 'Sustained!',
    description: 'Win the hospital confrontation and break through the exit barrier.',
    category: 'Story',
    tier: 'Bronze',
    points: 15,
  },
  {
    id: 'corpse_collector',
    title: 'Cross-Country Legend',
    description: 'Gather every sacred relic during the horseback race.',
    category: 'Secrets',
    tier: 'Gold',
    points: 35,
    secret: true,
  },
  {
    id: 'requiem_awakening',
    title: 'Beyond the Arrow',
    description: 'Trigger the hidden Arrow evolution.',
    category: 'Secrets',
    tier: 'Gold',
    points: 40,
    secret: true,
  },
  {
    id: 'spin_evolution',
    title: 'Lesson 5',
    description: 'Reach the pinnacle of the Golden Spin during the race.',
    category: 'Secrets',
    tier: 'Gold',
    points: 40,
    secret: true,
  },
  {
    id: 'cj_secret_code',
    title: 'Grove Street Secret',
    description: 'Use the secret code with CJ.',
    category: 'Secrets',
    tier: 'Gold',
    points: 35,
    secret: true,
  },
  {
    id: 'retro_squad',
    title: 'Retro Crossover',
    description: 'Recruit every hidden guest icon inside the clinic annex.',
    category: 'Secrets',
    tier: 'Silver',
    points: 25,
    secret: true,
  },
  {
    id: 'prescribed_victory',
    title: 'Prescribed Victory',
    description: 'Clear every anomaly inside the falling capsule bottle.',
    category: 'Arcade',
    tier: 'Silver',
    points: 25,
  },
  {
    id: 'kart_grand_prix',
    title: 'Blue Shell Diagnosis',
    description: 'Win 1st place in the 3D ambulance highway chase.',
    category: 'Arcade',
    tier: 'Gold',
    points: 35,
  },
  {
    id: 'kart_drift_king',
    title: 'Apex Drifter',
    description: 'Trigger three drift mini-turbos in a single 3D race.',
    category: 'Arcade',
    tier: 'Silver',
    points: 25,
  },
  {
    id: 'wario_survivor',
    title: 'Five-Second Reflex',
    description: 'Clear the rapid-fire microgame medley.',
    category: 'Arcade',
    tier: 'Bronze',
    points: 15,
  },
  {
    id: 'alchemist_time_stop',
    title: 'Through Stopped Time',
    description: 'Defeat the mountain trail ambush and unleash your Stand finisher.',
    category: 'Combat',
    tier: 'Gold',
    points: 35,
  },
  {
    id: 'unbroken_soul',
    title: 'Unbroken Soul',
    description: 'Survive an entire bullet-hell wave without taking a single hit.',
    category: 'Combat',
    tier: 'Silver',
    points: 30,
  },
  {
    id: 'piano_virtuoso',
    title: '3:45 Virtuoso',
    description: 'Complete the mountain rhythm highway challenge.',
    category: 'Arcade',
    tier: 'Silver',
    points: 25,
  },
  {
    id: 'master_baker',
    title: 'Twentieth Patissier',
    description: 'Finish the birthday kitchen challenge.',
    category: 'Arcade',
    tier: 'Bronze',
    points: 20,
  },
  {
    id: 'summit_victor',
    title: 'Summit Diagnosis',
    description: 'Complete the adventure and reach the birthday celebration.',
    category: 'Story',
    tier: 'Gold',
    points: 35,
  },
  {
    id: 'secret_ending_hunter',
    title: 'Alternate Diagnosis',
    description: 'Unlock any secret or evolution ending.',
    category: 'Story',
    tier: 'Silver',
    points: 25,
    secret: true,
  },
  {
    id: 'malpractice_bailout',
    title: 'Early Discharge',
    description: 'Take the doctor’s emergency exit during a tough battle.',
    category: 'Secrets',
    tier: 'Bronze',
    points: 15,
    secret: true,
  },
  {
    id: 'timeline_explorer',
    title: 'Timeline Explorer',
    description: 'Discover at least five different endings.',
    category: 'Story',
    tier: 'Gold',
    points: 35,
  },
  {
    id: 'ending_collector',
    title: 'Every Diagnosis',
    description: 'Unlock all ten endings of the adventure.',
    category: 'Story',
    tier: 'Platinum',
    points: 50,
  },
];

export const ACHIEVEMENT_MAP: Record<AchievementId, AchievementDefinition> =
  ACHIEVEMENTS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<AchievementId, AchievementDefinition>
  );

export const TOTAL_ACHIEVEMENT_POINTS = ACHIEVEMENTS.reduce(
  (sum, item) => sum + item.points,
  0
);

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function loadUnlockedAchievements(): UnlockedAchievementMap {
  const storage = getSafeStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const valid: UnlockedAchievementMap = {};
    for (const def of ACHIEVEMENTS) {
      const entry = (parsed as Record<string, unknown>)[def.id];
      if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as { unlockedAt?: unknown }).unlockedAt === 'number'
      ) {
        valid[def.id] = {
          id: def.id,
          unlockedAt: (entry as { unlockedAt: number }).unlockedAt,
        };
      }
    }
    return valid;
  } catch {
    return {};
  }
}

export function saveUnlockedAchievements(map: UnlockedAchievementMap): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota / private browsing errors
  }
}

export function unlockAchievement(
  id: AchievementId,
  nowMs: number = Date.now()
): {
  unlockedNow: boolean;
  allUnlocked: UnlockedAchievementMap;
  achievement: AchievementDefinition;
} {
  const current = loadUnlockedAchievements();
  const achievement = ACHIEVEMENT_MAP[id];
  if (current[id]) {
    return { unlockedNow: false, allUnlocked: current, achievement };
  }

  const next: UnlockedAchievementMap = {
    ...current,
    [id]: { id, unlockedAt: nowMs },
  };
  saveUnlockedAchievements(next);

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent<AchievementId>(ACHIEVEMENT_EVENT_NAME, { detail: id })
    );
  }

  return { unlockedNow: true, allUnlocked: next, achievement };
}

export function resetUnlockedAchievements(): UnlockedAchievementMap {
  const empty: UnlockedAchievementMap = {};
  saveUnlockedAchievements(empty);
  return empty;
}

export function getAchievementSummary(map: UnlockedAchievementMap): {
  unlockedCount: number;
  totalCount: number;
  earnedPoints: number;
  totalPoints: number;
  completionPct: number;
} {
  let unlockedCount = 0;
  let earnedPoints = 0;
  for (const def of ACHIEVEMENTS) {
    if (map[def.id]) {
      unlockedCount += 1;
      earnedPoints += def.points;
    }
  }
  const totalCount = ACHIEVEMENTS.length;
  return {
    unlockedCount,
    totalCount,
    earnedPoints,
    totalPoints: TOTAL_ACHIEVEMENT_POINTS,
    completionPct:
      totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0,
  };
}
