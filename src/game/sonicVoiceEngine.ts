export type SonicVoiceSpeaker = 'sonic' | 'tails';

export type SonicVoiceCategory =
  | 'crash_scream'
  | 'bump'
  | 'power_ring'
  | 'action'
  | 'win'
  | 'banter';

export interface SonicVoiceClipSpec {
  id: string;
  speaker: SonicVoiceSpeaker;
  assetPath: string;
  startSec: number;
  durationSec: number;
  category: SonicVoiceCategory;
  baseGain: number;
  lineText: string;
}

export const SONIC_VOICE_ASSET_PATH =
  'assets/aistudio/1O22OTqUiVM-6fd9369f99773ab97111d101521b9f04548_2e4f2a09.mp3';

export const TAILS_VOICE_ASSET_PATH =
  'assets/aistudio/grsbuMBLYx4-3990873307a5be55891ce6ba04939446585_cca2fe5e.mp3';

export const SONIC_VOICE_PROXIMITY_FULL_DIST = 6.0;
export const SONIC_VOICE_PROXIMITY_MAX_DIST = 44.0;

export const SONIC_VOICE_CLIPS: readonly SonicVoiceClipSpec[] = [
  // Crash / Koopa Shell / Spinout reactions
  {
    id: 'sonic_crash_ah_no',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 555.88,
    durationSec: 1.42,
    category: 'crash_scream',
    baseGain: 0.96,
    lineText: 'Ah! No! No!',
  },
  {
    id: 'sonic_crash_whoa_whoa',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 561.62,
    durationSec: 1.72,
    category: 'crash_scream',
    baseGain: 0.96,
    lineText: 'Whoa! Whoa!',
  },
  {
    id: 'sonic_crash_let_go',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 555.02,
    durationSec: 0.86,
    category: 'crash_scream',
    baseGain: 0.94,
    lineText: 'Hey, let go!',
  },

  // Wall & Kart Collisions
  {
    id: 'sonic_bump_hey_let_go',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 555.02,
    durationSec: 0.86,
    category: 'bump',
    baseGain: 0.9,
    lineText: 'Hey, let go!',
  },
  {
    id: 'sonic_bump_whoa',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 561.62,
    durationSec: 0.88,
    category: 'bump',
    baseGain: 0.9,
    lineText: 'Whoa!',
  },
  {
    id: 'sonic_bump_not_bad',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 553.9,
    durationSec: 1.08,
    category: 'bump',
    baseGain: 0.88,
    lineText: 'Yeah, not bad!',
  },

  // Chaos Emerald / Ramp Jump / Drift Mini-Turbo / Race Start
  {
    id: 'sonic_action_supersonic_speed',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 68.9,
    durationSec: 2.12,
    category: 'action',
    baseGain: 0.95,
    lineText: 'Time for some Supersonic speed!',
  },
  {
    id: 'sonic_action_here_we_go',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 558.02,
    durationSec: 1.04,
    category: 'action',
    baseGain: 0.94,
    lineText: 'Here we go!',
  },
  {
    id: 'sonic_action_yes_woohoo',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 547.15,
    durationSec: 1.58,
    category: 'action',
    baseGain: 0.92,
    lineText: 'Yes! Woohoo!',
  },
  {
    id: 'sonic_action_pump_it_up',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 549.3,
    durationSec: 1.08,
    category: 'action',
    baseGain: 0.9,
    lineText: 'Hey, pump it up!',
  },
  {
    id: 'sonic_action_sweet',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 550.5,
    durationSec: 1.16,
    category: 'action',
    baseGain: 0.9,
    lineText: 'Sweet!',
  },

  // Tails Power Ring throw & hit reactions
  {
    id: 'tails_power_here_i_come',
    speaker: 'tails',
    assetPath: TAILS_VOICE_ASSET_PATH,
    startSec: 472.14,
    durationSec: 1.88,
    category: 'power_ring',
    baseGain: 0.88,
    lineText: 'Here I come, Sonic! Woo!',
  },
  {
    id: 'tails_power_all_right',
    speaker: 'tails',
    assetPath: TAILS_VOICE_ASSET_PATH,
    startSec: 474.02,
    durationSec: 2.16,
    category: 'power_ring',
    baseGain: 0.88,
    lineText: 'All right! Yeah!',
  },
  {
    id: 'sonic_power_okie_dokie',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 545.65,
    durationSec: 1.38,
    category: 'power_ring',
    baseGain: 0.9,
    lineText: "Okie-dokie! Let's get 'em!",
  },

  // Victory finish line
  {
    id: 'sonic_win_i_win',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 541.15,
    durationSec: 1.05,
    category: 'win',
    baseGain: 0.98,
    lineText: 'I win!',
  },

  // Cruising / overtaking banter
  {
    id: 'sonic_banter_cars_slow',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 72.48,
    durationSec: 2.98,
    category: 'banter',
    baseGain: 0.88,
    lineText: "The cars are so slow, they look like they're not moving!",
  },
  {
    id: 'sonic_banter_no_match',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 119.65,
    durationSec: 1.52,
    category: 'banter',
    baseGain: 0.88,
    lineText: "You're no match for me!",
  },
  {
    id: 'sonic_banter_not_bad',
    speaker: 'sonic',
    assetPath: SONIC_VOICE_ASSET_PATH,
    startSec: 553.9,
    durationSec: 1.08,
    category: 'banter',
    baseGain: 0.86,
    lineText: 'Yeah, not bad!',
  },
  {
    id: 'tails_banter_did_it',
    speaker: 'tails',
    assetPath: TAILS_VOICE_ASSET_PATH,
    startSec: 476.95,
    durationSec: 1.45,
    category: 'banter',
    baseGain: 0.84,
    lineText: 'I did it, Sonic!',
  },
];

export interface SonicProximityAudioResult {
  distance: number;
  volume: number; // [0, 1]
  pan: number; // [-0.85, 0.85]
  audible: boolean;
}

export function computeSonicVoiceProximity(
  listenerX: number,
  listenerZ: number,
  listenerYaw: number,
  sourceX: number,
  sourceZ: number,
  isSelfPlayer: boolean
): SonicProximityAudioResult {
  if (isSelfPlayer) {
    return { distance: 0, volume: 1, pan: 0, audible: true };
  }

  const dx = sourceX - listenerX;
  const dz = sourceZ - listenerZ;
  const distance = Math.hypot(dx, dz);

  if (distance >= SONIC_VOICE_PROXIMITY_MAX_DIST) {
    return { distance, volume: 0, pan: 0, audible: false };
  }

  // Track/world right vector matching Three.js +Z-forward handedness
  const rightX = -Math.cos(listenerYaw);
  const rightZ = Math.sin(listenerYaw);
  const lateralOffset = dx * rightX + dz * rightZ;
  const pan = Math.max(-0.85, Math.min(0.85, lateralOffset / 24));

  if (distance <= SONIC_VOICE_PROXIMITY_FULL_DIST) {
    return { distance, volume: 1, pan, audible: true };
  }

  const normalized =
    1 -
    (distance - SONIC_VOICE_PROXIMITY_FULL_DIST) /
      (SONIC_VOICE_PROXIMITY_MAX_DIST - SONIC_VOICE_PROXIMITY_FULL_DIST);
  const volume = Math.max(0, Math.min(1, normalized * normalized));

  return {
    distance,
    volume,
    pan,
    audible: volume > 0.015,
  };
}

export interface SonicVoiceDirectorState {
  activeCategory: SonicVoiceCategory | null;
  activeUntilSec: number;
  lastPlayedSecByCategory: Record<SonicVoiceCategory, number>;
  nextAmbientBanterSec: number;
  cursorByCategory: Record<SonicVoiceCategory, number>;
  lastClipId: string | null;
}

export function createSonicVoiceDirectorState(
  initialNowSec = 0
): SonicVoiceDirectorState {
  return {
    activeCategory: null,
    activeUntilSec: 0,
    lastPlayedSecByCategory: {
      crash_scream: -100,
      bump: -100,
      power_ring: -100,
      action: -100,
      win: -100,
      banter: -100,
    },
    nextAmbientBanterSec: initialNowSec + 4.8,
    cursorByCategory: {
      crash_scream: 0,
      bump: 0,
      power_ring: 0,
      action: 0,
      win: 0,
      banter: 0,
    },
    lastClipId: null,
  };
}

const SONIC_CATEGORY_PRIORITY: Record<SonicVoiceCategory, number> = {
  win: 5,
  crash_scream: 4,
  bump: 3,
  power_ring: 2,
  action: 1,
  banter: 0,
};

const SONIC_CATEGORY_COOLDOWN_SEC: Record<SonicVoiceCategory, number> = {
  win: 1.5,
  crash_scream: 1.5,
  bump: 2.6,
  power_ring: 1.4,
  action: 3.6,
  banter: 11.0,
};

export interface SonicVoiceCueDecision {
  clip: SonicVoiceClipSpec | null;
  director: SonicVoiceDirectorState;
}

function cloneDirector(s: SonicVoiceDirectorState): SonicVoiceDirectorState {
  return {
    activeCategory: s.activeCategory,
    activeUntilSec: s.activeUntilSec,
    lastPlayedSecByCategory: { ...s.lastPlayedSecByCategory },
    nextAmbientBanterSec: s.nextAmbientBanterSec,
    cursorByCategory: { ...s.cursorByCategory },
    lastClipId: s.lastClipId,
  };
}

export function requestSonicVoiceCue(
  state: SonicVoiceDirectorState,
  category: SonicVoiceCategory,
  nowSec: number,
  audible: boolean,
  options?: {
    preferredSpeaker?: SonicVoiceSpeaker;
    preferredClipId?: string;
    bypassActionCooldown?: boolean;
  }
): SonicVoiceCueDecision {
  const next = cloneDirector(state);

  if (next.activeUntilSec <= nowSec) {
    next.activeCategory = null;
  }

  if (!audible) {
    return { clip: null, director: next };
  }

  const lastCatAt = next.lastPlayedSecByCategory[category];
  if (
    !options?.bypassActionCooldown &&
    nowSec - lastCatAt < SONIC_CATEGORY_COOLDOWN_SEC[category]
  ) {
    return { clip: null, director: next };
  }

  if (next.activeCategory !== null && next.activeUntilSec > nowSec) {
    const incomingPrio = SONIC_CATEGORY_PRIORITY[category];
    const activePrio = SONIC_CATEGORY_PRIORITY[next.activeCategory];
    const isUrgentInterrupt =
      category === 'crash_scream' ||
      category === 'bump' ||
      category === 'win' ||
      options?.bypassActionCooldown === true;
    if (!isUrgentInterrupt || incomingPrio < activePrio) {
      return { clip: null, director: next };
    }
    if (
      !options?.bypassActionCooldown &&
      incomingPrio === activePrio
    ) {
      return { clip: null, director: next };
    }
  }

  const preferredSpeaker = options?.preferredSpeaker;
  const preferredClipId = options?.preferredClipId;

  const pool = SONIC_VOICE_CLIPS.filter(
    (c) =>
      c.category === category &&
      (!preferredSpeaker || c.speaker === preferredSpeaker)
  );
  const candidates =
    pool.length > 0
      ? pool
      : SONIC_VOICE_CLIPS.filter((c) => c.category === category);
  if (candidates.length === 0) {
    return { clip: null, director: next };
  }

  let picked: SonicVoiceClipSpec | undefined;
  let nextCursor = next.cursorByCategory[category];

  if (preferredClipId) {
    const exact = candidates.find(
      (c) => c.id === preferredClipId && (candidates.length === 1 || c.id !== next.lastClipId)
    );
    if (exact) {
      picked = exact;
    }
  }

  if (!picked) {
    let idx = nextCursor % candidates.length;
    picked = candidates[idx];
    if (candidates.length > 1 && picked.id === next.lastClipId) {
      idx = (idx + 1) % candidates.length;
      picked = candidates[idx];
    }
    nextCursor = idx + 1;
  }

  next.cursorByCategory[category] = nextCursor;
  next.lastClipId = picked.id;
  next.activeCategory = category;
  next.activeUntilSec = nowSec + picked.durationSec + 0.3;
  next.lastPlayedSecByCategory[category] = nowSec;
  if (category === 'banter' || category === 'action' || category === 'power_ring') {
    next.nextAmbientBanterSec = Math.max(
      next.nextAmbientBanterSec,
      nowSec + SONIC_CATEGORY_COOLDOWN_SEC.banter
    );
  } else {
    next.nextAmbientBanterSec = Math.max(next.nextAmbientBanterSec, nowSec + 7.2);
  }

  return { clip: picked, director: next };
}
