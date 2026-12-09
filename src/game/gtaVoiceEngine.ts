export type GtaVoiceSpeaker = 'cj' | 'big_smoke';

export type GtaVoiceCategory =
  | 'crash_scream'
  | 'bump'
  | 'action'
  | 'banter';

export interface GtaVoiceClipSpec {
  id: string;
  speaker: GtaVoiceSpeaker;
  assetPath: string;
  startSec: number;
  durationSec: number;
  category: GtaVoiceCategory;
  baseGain: number;
}

export const CJ_VOICE_ASSET_PATH =
  'assets/aistudio/KEyxJ090Jiw-5038db2ef0be54d52f6ff61ebaf03648154_07aa844d.mp3';

export const BIG_SMOKE_VOICE_ASSET_PATH =
  'assets/aistudio/PqKxRuJerLk-868a64dd08ac16d09fcef47c5fcfc489554_6c01aafc.mp3';

export const GTA_VOICE_PROXIMITY_FULL_DIST = 6.0;
export const GTA_VOICE_PROXIMITY_MAX_DIST = 44.0;

export const GTA_VOICE_CLIPS: readonly GtaVoiceClipSpec[] = [
  // Crash / Shell / Spinout screams ("quando o carro bate no casco e vira, berram igual no jogo")
  {
    id: 'cj_scream_fall',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 41.0,
    durationSec: 1.35,
    category: 'crash_scream',
    baseGain: 0.98,
  },
  {
    id: 'cj_scream_help',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 42.94,
    durationSec: 1.8,
    category: 'crash_scream',
    baseGain: 0.98,
  },
  {
    id: 'cj_scream_oh_no',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 39.53,
    durationSec: 1.35,
    category: 'crash_scream',
    baseGain: 0.95,
  },
  {
    id: 'smoke_scream_cj_lookout',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 41.31,
    durationSec: 1.91,
    category: 'crash_scream',
    baseGain: 0.96,
  },
  {
    id: 'smoke_scream_mom_sorry',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 43.33,
    durationSec: 1.99,
    category: 'crash_scream',
    baseGain: 0.95,
  },
  {
    id: 'smoke_scream_nooo',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 45.42,
    durationSec: 1.84,
    category: 'crash_scream',
    baseGain: 0.96,
  },
  {
    id: 'smoke_scream_lawyer',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 47.73,
    durationSec: 2.67,
    category: 'crash_scream',
    baseGain: 0.94,
  },
  {
    id: 'smoke_scream_on_heads',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 31.96,
    durationSec: 1.16,
    category: 'crash_scream',
    baseGain: 0.92,
  },
  {
    id: 'smoke_scream_under_attack',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 80.14,
    durationSec: 2.77,
    category: 'crash_scream',
    baseGain: 0.95,
  },

  // Wall & kart collisions ("ou qualquer batida")
  {
    id: 'cj_bump_shit_damn',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 26.2,
    durationSec: 1.26,
    category: 'bump',
    baseGain: 0.92,
  },
  {
    id: 'cj_bump_wtf_bs',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 27.79,
    durationSec: 1.23,
    category: 'bump',
    baseGain: 0.92,
  },
  {
    id: 'cj_bump_dont_need',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 29.09,
    durationSec: 1.02,
    category: 'bump',
    baseGain: 0.9,
  },
  {
    id: 'cj_bump_oh_no_shit',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 38.61,
    durationSec: 0.85,
    category: 'bump',
    baseGain: 0.92,
  },
  {
    id: 'smoke_bump_not_see_me',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 72.45,
    durationSec: 1.46,
    category: 'bump',
    baseGain: 0.9,
  },
  {
    id: 'smoke_bump_hit_my_shit',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 78.22,
    durationSec: 1.84,
    category: 'bump',
    baseGain: 0.92,
  },
  {
    id: 'smoke_bump_kill_me',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 83.01,
    durationSec: 1.71,
    category: 'bump',
    baseGain: 0.92,
  },
  {
    id: 'smoke_bump_idiot_hit',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 85.05,
    durationSec: 0.9,
    category: 'bump',
    baseGain: 0.9,
  },

  // Action / Ramp jump / AK-47 Hit / High-Speed Boost
  {
    id: 'cj_action_gravity',
    speaker: 'cj',
    assetPath: CJ_VOICE_ASSET_PATH,
    startSec: 32.21,
    durationSec: 1.44,
    category: 'action',
    baseGain: 0.9,
  },
  {
    id: 'smoke_action_defying_gravity',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 29.45,
    durationSec: 1.88,
    category: 'action',
    baseGain: 0.9,
  },
  {
    id: 'smoke_action_hit_fool',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 33.21,
    durationSec: 1.49,
    category: 'action',
    baseGain: 0.92,
  },
  {
    id: 'smoke_action_slow_down',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 17.05,
    durationSec: 1.32,
    category: 'action',
    baseGain: 0.88,
  },
  {
    id: 'smoke_action_slow_tf_down',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 19.64,
    durationSec: 0.82,
    category: 'action',
    baseGain: 0.88,
  },

  // Sparse cruising / passing banter (heavy cooldowns so they never spam)
  {
    id: 'smoke_banter_get_out_way',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 7.48,
    durationSec: 1.63,
    category: 'banter',
    baseGain: 0.82,
  },
  {
    id: 'smoke_banter_homie_move',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 9.29,
    durationSec: 1.31,
    category: 'banter',
    baseGain: 0.82,
  },
  {
    id: 'smoke_banter_pedal_right',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 54.44,
    durationSec: 1.68,
    category: 'banter',
    baseGain: 0.82,
  },
  {
    id: 'smoke_banter_asleep',
    speaker: 'big_smoke',
    assetPath: BIG_SMOKE_VOICE_ASSET_PATH,
    startSec: 51.85,
    durationSec: 1.88,
    category: 'banter',
    baseGain: 0.82,
  },
];

export interface ProximityAudioResult {
  distance: number;
  volume: number; // [0, 1]
  pan: number; // [-0.85, 0.85]
  audible: boolean;
}

/**
 * Computes distance-attenuated volume and stereo pan from a sound source kart
 * to the player's kart/camera listener. Returns volume=0 beyond GTA_VOICE_PROXIMITY_MAX_DIST
 * so remote NPC CJ & Big Smoke chatter stays silent until you approach them.
 */
export function computeGtaVoiceProximity(
  listenerX: number,
  listenerZ: number,
  listenerYaw: number,
  sourceX: number,
  sourceZ: number,
  isSelfPlayer: boolean
): ProximityAudioResult {
  if (isSelfPlayer) {
    return { distance: 0, volume: 1, pan: 0, audible: true };
  }

  const dx = sourceX - listenerX;
  const dz = sourceZ - listenerZ;
  const distance = Math.hypot(dx, dz);

  if (distance >= GTA_VOICE_PROXIMITY_MAX_DIST) {
    return { distance, volume: 0, pan: 0, audible: false };
  }

  // Track/world right vector matching Three.js +Z-forward handedness
  const rightX = -Math.cos(listenerYaw);
  const rightZ = Math.sin(listenerYaw);
  const lateralOffset = dx * rightX + dz * rightZ;
  const pan = Math.max(-0.85, Math.min(0.85, lateralOffset / 24));

  if (distance <= GTA_VOICE_PROXIMITY_FULL_DIST) {
    return { distance, volume: 1, pan, audible: true };
  }

  const normalized =
    1 -
    (distance - GTA_VOICE_PROXIMITY_FULL_DIST) /
      (GTA_VOICE_PROXIMITY_MAX_DIST - GTA_VOICE_PROXIMITY_FULL_DIST);
  const volume = Math.max(0, Math.min(1, normalized * normalized));

  return {
    distance,
    volume,
    pan,
    audible: volume > 0.015,
  };
}

export interface GtaVoiceDirectorState {
  activeCategory: GtaVoiceCategory | null;
  activeUntilSec: number;
  lastPlayedSecByCategory: Record<GtaVoiceCategory, number>;
  nextAmbientBanterSec: number;
  cursorByCategory: Record<GtaVoiceCategory, number>;
  lastClipId: string | null;
}

export function createGtaVoiceDirectorState(initialNowSec = 0): GtaVoiceDirectorState {
  return {
    activeCategory: null,
    activeUntilSec: 0,
    lastPlayedSecByCategory: {
      crash_scream: -100,
      bump: -100,
      action: -100,
      banter: -100,
    },
    nextAmbientBanterSec: initialNowSec + 5.2,
    cursorByCategory: {
      crash_scream: 0,
      bump: 0,
      action: 0,
      banter: 0,
    },
    lastClipId: null,
  };
}

const CATEGORY_PRIORITY: Record<GtaVoiceCategory, number> = {
  crash_scream: 3,
  bump: 2,
  action: 1,
  banter: 0,
};

const CATEGORY_COOLDOWN_SEC: Record<GtaVoiceCategory, number> = {
  crash_scream: 1.5,
  bump: 2.8,
  action: 6.2,
  banter: 11.5,
};

export interface GtaVoiceCueDecision {
  clip: GtaVoiceClipSpec | null;
  director: GtaVoiceDirectorState;
}

function cloneDirector(s: GtaVoiceDirectorState): GtaVoiceDirectorState {
  return {
    activeCategory: s.activeCategory,
    activeUntilSec: s.activeUntilSec,
    lastPlayedSecByCategory: { ...s.lastPlayedSecByCategory },
    nextAmbientBanterSec: s.nextAmbientBanterSec,
    cursorByCategory: { ...s.cursorByCategory },
    lastClipId: s.lastClipId,
  };
}

/**
 * Decides whether a CJ / Big Smoke voice line should play right now given priority,
 * active clip status, anti-spam cooldowns, and whether the kart is within hearing range.
 */
export function requestGtaVoiceCue(
  state: GtaVoiceDirectorState,
  category: GtaVoiceCategory,
  nowSec: number,
  audible: boolean,
  preferredSpeaker?: GtaVoiceSpeaker
): GtaVoiceCueDecision {
  const next = cloneDirector(state);

  if (next.activeUntilSec <= nowSec) {
    next.activeCategory = null;
  }

  // Do not trigger non-crash cues when NPC CJ/Smoke is too far away, and don't consume crash cooldown if silent
  if (!audible) {
    return { clip: null, director: next };
  }

  const lastCatAt = next.lastPlayedSecByCategory[category];
  if (nowSec - lastCatAt < CATEGORY_COOLDOWN_SEC[category]) {
    return { clip: null, director: next };
  }

  // Respect active speech unless an urgent impact (crash_scream or bump) interrupts lower-priority chatter
  if (next.activeCategory !== null && next.activeUntilSec > nowSec) {
    const incomingPrio = CATEGORY_PRIORITY[category];
    const activePrio = CATEGORY_PRIORITY[next.activeCategory];
    const isUrgentInterrupt = category === 'crash_scream' || category === 'bump';
    if (!isUrgentInterrupt || incomingPrio <= activePrio) {
      return { clip: null, director: next };
    }
  }

  const pool = GTA_VOICE_CLIPS.filter(
    (c) =>
      c.category === category &&
      (!preferredSpeaker || c.speaker === preferredSpeaker)
  );
  const candidates =
    pool.length > 0
      ? pool
      : GTA_VOICE_CLIPS.filter((c) => c.category === category);
  if (candidates.length === 0) {
    return { clip: null, director: next };
  }

  let idx = next.cursorByCategory[category] % candidates.length;
  let picked = candidates[idx];
  if (candidates.length > 1 && picked.id === next.lastClipId) {
    idx = (idx + 1) % candidates.length;
    picked = candidates[idx];
  }

  next.cursorByCategory[category] = idx + 1;
  next.lastClipId = picked.id;
  next.activeCategory = category;
  next.activeUntilSec = nowSec + picked.durationSec + 0.35;
  next.lastPlayedSecByCategory[category] = nowSec;
  if (category === 'banter' || category === 'action') {
    next.nextAmbientBanterSec = Math.max(
      next.nextAmbientBanterSec,
      nowSec + CATEGORY_COOLDOWN_SEC.banter
    );
  } else {
    // Give breathing room after screaming or crashing before ambient banter can speak
    next.nextAmbientBanterSec = Math.max(next.nextAmbientBanterSec, nowSec + 7.5);
  }

  return { clip: picked, director: next };
}
