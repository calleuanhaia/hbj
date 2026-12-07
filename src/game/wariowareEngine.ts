export type MicrogameId =
  | 'dodge_needle'
  | 'pet_chocobo'
  | 'sign_discharge'
  | 'catch_steel_ball'
  | 'pose_jojo'
  | 'blow_candles';

export interface MicrogameSpec {
  id: MicrogameId;
  command: string;
  subtitle: string;
  accentColor: string;
  durationSec: number;
  winCondition: 'survive' | 'action';
}

export interface WarioMedleyState {
  phase: 'intro' | 'banner' | 'playing' | 'round_result' | 'summary';
  queue: MicrogameSpec[];
  currentIndex: number;
  lives: number;
  maxLives: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  speedMultiplier: number;
  lastOutcome: 'won' | 'lost' | null;
  lastComment: string;
}

export interface WarioMedleySummary {
  rank: 'S' | 'A' | 'B';
  wins: number;
  totalRounds: number;
  bestStreak: number;
  gutsBonus: number;
  charmBonus: number;
  knowledgeBonus: number;
  verdict: string;
}

export const MICROGAME_CATALOG: Record<MicrogameId, MicrogameSpec> = {
  dodge_needle: {
    id: 'dodge_needle',
    command: 'DODGE!',
    subtitle: 'Escape Foreman’s giant lumbar puncture needle!',
    accentColor: '#e11d48',
    durationSec: 4.5,
    winCondition: 'survive',
  },
  pet_chocobo: {
    id: 'pet_chocobo',
    command: 'PET CHOCOBO!',
    subtitle: 'Click or press Space 5 times before time runs out!',
    accentColor: '#f59e0b',
    durationSec: 4.8,
    winCondition: 'action',
  },
  sign_discharge: {
    id: 'sign_discharge',
    command: 'STAMP GREEN!',
    subtitle: 'Hit SPACE or Stamp when the needle enters the green seal!',
    accentColor: '#22c55e',
    durationSec: 4.8,
    winCondition: 'action',
  },
  catch_steel_ball: {
    id: 'catch_steel_ball',
    command: 'CATCH 3 BALLS!',
    subtitle: 'Click or tap the 3 spinning Steel Balls before they drop!',
    accentColor: '#06b6d4',
    durationSec: 5.0,
    winCondition: 'action',
  },
  pose_jojo: {
    id: 'pose_jojo',
    command: 'STRIKE POSE!',
    subtitle: 'Tap the 3 glowing Stand poses in order (← ↑ → or Click)!',
    accentColor: '#a855f7',
    durationSec: 5.0,
    winCondition: 'action',
  },
  blow_candles: {
    id: 'blow_candles',
    command: 'BLOW 20 CANDLES!',
    subtitle: 'Mash SPACE or click BLOW! 8 times before Sephiroth interrupts!',
    accentColor: '#fb7185',
    durationSec: 4.8,
    winCondition: 'action',
  },
};

export const DEFAULT_MEDLEY_ORDER: MicrogameId[] = [
  'dodge_needle',
  'pet_chocobo',
  'sign_discharge',
  'catch_steel_ball',
  'pose_jojo',
  'blow_candles',
];

export function createWarioMedleyState(
  order: MicrogameId[] = DEFAULT_MEDLEY_ORDER
): WarioMedleyState {
  return {
    phase: 'intro',
    queue: order.map((id) => MICROGAME_CATALOG[id]),
    currentIndex: 0,
    lives: 4,
    maxLives: 4,
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    speedMultiplier: 1,
    lastOutcome: null,
    lastComment: '',
  };
}

export function startMedleyRound(state: WarioMedleyState): WarioMedleyState {
  if (state.currentIndex >= state.queue.length || state.lives <= 0) {
    return { ...state, phase: 'summary' };
  }
  const nextSpeed = Number((1 + state.currentIndex * 0.06).toFixed(2));
  return {
    ...state,
    phase: 'banner',
    speedMultiplier: nextSpeed,
    lastOutcome: null,
  };
}

export function resolveMicrogameOutcome(
  state: WarioMedleyState,
  won: boolean,
  comment?: string
): WarioMedleyState {
  if (state.phase !== 'playing') return state;

  const nextWins = state.wins + (won ? 1 : 0);
  const nextLosses = state.losses + (won ? 0 : 1);
  const nextLives = won ? state.lives : Math.max(0, state.lives - 1);
  const nextStreak = won ? state.streak + 1 : 0;
  const nextBestStreak = Math.max(state.bestStreak, nextStreak);

  return {
    ...state,
    phase: 'round_result',
    wins: nextWins,
    losses: nextLosses,
    lives: nextLives,
    streak: nextStreak,
    bestStreak: nextBestStreak,
    lastOutcome: won ? 'won' : 'lost',
    lastComment:
      comment ??
      (won
        ? 'CLUTCH REFLEXES! Wario-House approves!'
        : 'Ouch—Foreman bills you one emergency life!'),
  };
}

export function advanceAfterMicrogameResult(
  state: WarioMedleyState
): WarioMedleyState {
  const nextIndex = state.currentIndex + 1;
  if (state.lives <= 0 || nextIndex >= state.queue.length) {
    return {
      ...state,
      currentIndex: nextIndex,
      phase: 'summary',
    };
  }
  return startMedleyRound({
    ...state,
    currentIndex: nextIndex,
  });
}

export function calculateMedleySummary(
  state: WarioMedleyState
): WarioMedleySummary {
  const totalRounds = state.queue.length;
  if (state.wins === totalRounds && state.lives === state.maxLives) {
    return {
      rank: 'S',
      wins: state.wins,
      totalRounds,
      bestStreak: state.bestStreak,
      gutsBonus: 3,
      charmBonus: 2,
      knowledgeBonus: 2,
      verdict: 'HYPER REFLEX CHAMPION! Even Star Platinum blinked.',
    };
  }
  if (state.wins >= 4) {
    return {
      rank: 'A',
      wins: state.wins,
      totalRounds,
      bestStreak: state.bestStreak,
      gutsBonus: 2,
      charmBonus: 1,
      knowledgeBonus: 1,
      verdict: 'Speed-Demon Diagnostician! Passed the chaotic rounds with flair.',
    };
  }
  return {
    rank: 'B',
    wins: state.wins,
    totalRounds,
    bestStreak: state.bestStreak,
    gutsBonus: 1,
    charmBonus: 1,
    knowledgeBonus: 0,
    verdict: 'Survived the fever-dream scramble—House reluctantly lets you pass!',
  };
}
