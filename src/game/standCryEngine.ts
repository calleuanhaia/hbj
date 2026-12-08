import { StandId } from './types';

export type StandCryBankKey =
  | 'star_platinum'
  | 'magicians_red'
  | 'crazy_diamond'
  | 'gold_experience'
  | 'sticky_fingers'
  | 'silver_chariot';

export type StandCryClipKind = 'single' | 'rush' | 'finisher';

export interface StandCryClipFiles {
  type: 'audio_files' | 'synth_fire';
  single?: string;
  rush?: string;
  finisher?: string;
  name?: string;
}

export const RUSH_CONTINUATION_WINDOW_MS = 460;
export const RUSH_IDLE_FINISHER_DELAY_MS = 440;

export function resolveStandCryBankKey(
  standId: StandId
): StandCryBankKey | null {
  switch (standId) {
    case 'star_platinum':
      return 'star_platinum';
    case 'magicians_red':
      return 'magicians_red';
    case 'crazy_diamond':
      return 'crazy_diamond';
    case 'gold_experience':
    case 'gold_experience_requiem':
      return 'gold_experience';
    case 'sticky_fingers':
      return 'sticky_fingers';
    case 'silver_chariot':
      return 'silver_chariot';
    default:
      // SBR Stands are intentionally excluded here
      return null;
  }
}

export function getStandCryAssets(
  bankKey: StandCryBankKey
): StandCryClipFiles {
  if (bankKey === 'magicians_red') {
    return { type: 'synth_fire' };
  }
  return {
    type: 'audio_files',
    single: `assets/stand_cries/${bankKey}_single.mp3`,
    rush: `assets/stand_cries/${bankKey}_rush.mp3`,
    finisher: `assets/stand_cries/${bankKey}_finisher.mp3`,
    ...(bankKey === 'sticky_fingers'
      ? { name: 'assets/stand_cries/sticky_fingers_name.mp3' }
      : {}),
  };
}

export type StandCryPhase = 'idle' | 'single' | 'rush';

export interface StandCryTracker {
  standId: StandId | null;
  bankKey: StandCryBankKey | null;
  phase: StandCryPhase;
  hitsInBurst: number;
  lastHitMs: number;
}

export interface StandCryTransition {
  tracker: StandCryTracker;
  action:
    | 'none'
    | 'play_single'
    | 'start_rush'
    | 'continue_rush'
    | 'play_finisher';
  scheduleFinisherAfterMs: number | null;
}

export function createStandCryTracker(): StandCryTracker {
  return {
    standId: null,
    bankKey: null,
    phase: 'idle',
    hitsInBurst: 0,
    lastHitMs: 0,
  };
}

export function registerStandCryHit(
  prev: StandCryTracker,
  standId: StandId,
  nowMs: number
): StandCryTransition {
  const bankKey = resolveStandCryBankKey(standId);
  if (!bankKey) {
    return {
      tracker: createStandCryTracker(),
      action: 'none',
      scheduleFinisherAfterMs: null,
    };
  }

  const sameBank = prev.bankKey === bankKey;
  const elapsed = nowMs - prev.lastHitMs;
  const withinRushWindow = sameBank && elapsed >= 0 && elapsed <= RUSH_CONTINUATION_WINDOW_MS;

  if (!sameBank || prev.phase === 'idle' || !withinRushWindow) {
    return {
      tracker: {
        standId,
        bankKey,
        phase: 'single',
        hitsInBurst: 1,
        lastHitMs: nowMs,
      },
      action: 'play_single',
      scheduleFinisherAfterMs: null,
    };
  }

  if (prev.phase === 'single') {
    return {
      tracker: {
        standId,
        bankKey,
        phase: 'rush',
        hitsInBurst: prev.hitsInBurst + 1,
        lastHitMs: nowMs,
      },
      action: 'start_rush',
      scheduleFinisherAfterMs: RUSH_IDLE_FINISHER_DELAY_MS,
    };
  }

  // Already in rush: keep loop running & push idle finisher deadline forward
  return {
    tracker: {
      standId,
      bankKey,
      phase: 'rush',
      hitsInBurst: prev.hitsInBurst + 1,
      lastHitMs: nowMs,
    },
    action: 'continue_rush',
    scheduleFinisherAfterMs: RUSH_IDLE_FINISHER_DELAY_MS,
  };
}

export function beginExplicitStandRush(
  standId: StandId,
  nowMs: number,
  prev?: StandCryTracker
): StandCryTransition {
  const bankKey = resolveStandCryBankKey(standId);
  if (!bankKey) {
    return {
      tracker: createStandCryTracker(),
      action: 'none',
      scheduleFinisherAfterMs: null,
    };
  }

  if (prev && prev.phase === 'rush' && prev.bankKey === bankKey) {
    return {
      tracker: {
        standId,
        bankKey,
        phase: 'rush',
        hitsInBurst: prev.hitsInBurst + 1,
        lastHitMs: nowMs,
      },
      action: 'continue_rush',
      scheduleFinisherAfterMs: null,
    };
  }

  return {
    tracker: {
      standId,
      bankKey,
      phase: 'rush',
      hitsInBurst: 1,
      lastHitMs: nowMs,
    },
    action: 'start_rush',
    scheduleFinisherAfterMs: null,
  };
}

export function finishStandCryRush(
  prev: StandCryTracker,
  standId: StandId,
  forceFinisherIfIdle = false
): StandCryTransition {
  const bankKey = resolveStandCryBankKey(standId);
  if (!bankKey) {
    return {
      tracker: createStandCryTracker(),
      action: 'none',
      scheduleFinisherAfterMs: null,
    };
  }

  if (prev.phase === 'rush' || forceFinisherIfIdle) {
    return {
      tracker: createStandCryTracker(),
      action: 'play_finisher',
      scheduleFinisherAfterMs: null,
    };
  }

  return {
    tracker: createStandCryTracker(),
    action: 'none',
    scheduleFinisherAfterMs: null,
  };
}
