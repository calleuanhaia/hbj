import { StandId } from './types';

export type RaceLane = 0 | 1 | 2;

export interface CorpseFragmentEntity {
  id: string;
  name: string;
  partLabel: string;
  distance: number;
  lane: RaceLane;
  collected: boolean;
}

export interface RaceObstacleEntity {
  id: string;
  kind: 'rock' | 'hurdle' | 'crate';
  distance: number;
  lane: RaceLane;
  hit: boolean;
}

export interface RivalRider {
  id: string;
  name: string;
  color: string;
  lane: RaceLane;
  distance: number;
  baseSpeed: number;
}

export interface HorseRaceState {
  distance: number;
  finishDistance: number;
  lane: RaceLane;
  targetLane: RaceLane;
  laneVisualY: number;
  jumpHeight: number;
  jumpVelocity: number;
  speed: number;
  stamina: number;
  maxStamina: number;
  isSprinting: boolean;
  stumbleTimer: number;
  invulnTimer: number;
  elapsedSec: number;
  fragments: CorpseFragmentEntity[];
  obstacles: RaceObstacleEntity[];
  rivals: RivalRider[];
  finished: boolean;
}

export interface HorseRaceReward {
  collectedCount: number;
  totalFragments: number;
  collectedAll: boolean;
  placement: 1 | 2 | 3 | 4;
  rank: 'S' | 'A' | 'B';
  charmBonus: number;
  gutsBonus: number;
  knowledgeBonus: number;
  evolvedStandId: 'tusk_act_4' | 'd4c_love_train' | null;
  houseQuote: string;
}

export const RACE_FINISH_DISTANCE = 1800;
export const TOTAL_CORPSE_FRAGMENTS = 7;

export const CORPSE_FRAGMENT_SPECS: Array<{
  id: string;
  name: string;
  partLabel: string;
  distance: number;
  lane: RaceLane;
}> = [
  { id: 'corpse_left_arm', name: 'Left Arm', partLabel: 'Left Arm', distance: 190, lane: 1 },
  { id: 'corpse_spine', name: 'Spine', partLabel: 'Spine', distance: 430, lane: 0 },
  { id: 'corpse_ribcage', name: 'Ribcage', partLabel: 'Ribcage', distance: 670, lane: 2 },
  { id: 'corpse_right_eye', name: 'Right Eye', partLabel: 'Right Eye', distance: 920, lane: 1 },
  { id: 'corpse_left_eye', name: 'Left Eye', partLabel: 'Left Eye', distance: 1160, lane: 0 },
  { id: 'corpse_heart', name: 'Sacred Heart', partLabel: 'Heart', distance: 1410, lane: 2 },
  { id: 'corpse_skull', name: 'Skull & Ears', partLabel: 'Skull', distance: 1640, lane: 1 },
];

export const RACE_OBSTACLE_SPECS: Array<{
  id: string;
  kind: 'rock' | 'hurdle' | 'crate';
  distance: number;
  lane: RaceLane;
}> = [
  { id: 'obs_1', kind: 'hurdle', distance: 300, lane: 1 },
  { id: 'obs_2', kind: 'rock', distance: 330, lane: 2 },
  { id: 'obs_3', kind: 'crate', distance: 550, lane: 0 },
  { id: 'obs_4', kind: 'hurdle', distance: 790, lane: 2 },
  { id: 'obs_5', kind: 'rock', distance: 820, lane: 0 },
  { id: 'obs_6', kind: 'hurdle', distance: 1040, lane: 1 },
  { id: 'obs_7', kind: 'crate', distance: 1280, lane: 0 },
  { id: 'obs_8', kind: 'rock', distance: 1310, lane: 1 },
  { id: 'obs_9', kind: 'hurdle', distance: 1520, lane: 2 },
  { id: 'obs_10', kind: 'rock', distance: 1710, lane: 1 },
];

export function createInitialHorseRaceState(hasSteelBall = false): HorseRaceState {
  return {
    distance: 0,
    finishDistance: RACE_FINISH_DISTANCE,
    lane: 1,
    targetLane: 1,
    laneVisualY: 1,
    jumpHeight: 0,
    jumpVelocity: 0,
    speed: 78,
    stamina: 100,
    maxStamina: 100,
    isSprinting: false,
    stumbleTimer: 0,
    invulnTimer: 0,
    elapsedSec: 0,
    fragments: CORPSE_FRAGMENT_SPECS.map((spec) => ({ ...spec, collected: false })),
    obstacles: RACE_OBSTACLE_SPECS.map((spec) => ({ ...spec, hit: false })),
    rivals: [
      {
        id: 'gyro',
        name: 'Gyro (Valkyrie)',
        color: '#22c55e',
        lane: 0,
        distance: 45,
        baseSpeed: 74,
      },
      {
        id: 'diego',
        name: 'Diego (Silver Bullet)',
        color: '#facc15',
        lane: 2,
        distance: 65,
        baseSpeed: 77,
      },
      {
        id: 'house',
        name: hasSteelBall ? 'Johnny House' : 'Dr. House (Cane-Steed)',
        color: '#38bdf8',
        lane: 0,
        distance: 25,
        baseSpeed: 71,
      },
    ],
    finished: false,
  };
}

export function triggerHorseJump(state: HorseRaceState): {
  nextState: HorseRaceState;
  jumped: boolean;
} {
  if (state.finished || state.jumpHeight > 0.02) {
    return { nextState: state, jumped: false };
  }
  return {
    jumped: true,
    nextState: {
      ...state,
      jumpVelocity: 4.3,
    },
  };
}

export function setHorseLane(
  state: HorseRaceState,
  lane: RaceLane
): HorseRaceState {
  if (state.finished) return state;
  return {
    ...state,
    lane,
    targetLane: lane,
  };
}

export function shiftHorseLane(
  state: HorseRaceState,
  delta: -1 | 1
): HorseRaceState {
  const nextLane = Math.min(2, Math.max(0, state.lane + delta)) as RaceLane;
  return setHorseLane(state, nextLane);
}

export function stepHorseRace(
  state: HorseRaceState,
  dt: number,
  sprinting: boolean
): {
  nextState: HorseRaceState;
  collectedFragments: CorpseFragmentEntity[];
  hitObstacle: boolean;
  justFinished: boolean;
} {
  if (state.finished) {
    return {
      nextState: state,
      collectedFragments: [],
      hitObstacle: false,
      justFinished: false,
    };
  }

  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  let stumbleTimer = Math.max(0, state.stumbleTimer - clampedDt);
  let invulnTimer = Math.max(0, state.invulnTimer - clampedDt);

  const canSprint = sprinting && state.stamina > 2 && stumbleTimer <= 0;
  let stamina = canSprint
    ? Math.max(0, state.stamina - 32 * clampedDt)
    : Math.min(state.maxStamina, state.stamina + 16 * clampedDt);

  const targetSpeed =
    stumbleTimer > 0 ? 44 : canSprint ? 108 : 80;
  const speed = state.speed + (targetSpeed - state.speed) * Math.min(1, clampedDt * 8);

  const prevDistance = state.distance;
  const nextDistance = Math.min(
    state.finishDistance,
    prevDistance + speed * clampedDt
  );

  // Smooth lane visual interpolation
  const laneDiff = state.targetLane - state.laneVisualY;
  const laneVisualY =
    Math.abs(laneDiff) < 0.01
      ? state.targetLane
      : state.laneVisualY + laneDiff * Math.min(1, clampedDt * 14);

  // Vertical jump arc
  let jumpHeight = state.jumpHeight;
  let jumpVelocity = state.jumpVelocity;
  if (jumpHeight > 0 || jumpVelocity > 0) {
    jumpHeight += jumpVelocity * clampedDt;
    jumpVelocity -= 13.5 * clampedDt;
    if (jumpHeight <= 0) {
      jumpHeight = 0;
      jumpVelocity = 0;
    }
  }

  // Advance rival riders smoothly
  const rivals = state.rivals.map((rival, idx) => {
    const wave = Math.sin(state.elapsedSec * 1.4 + idx * 1.7) * 4.5;
    const rivalNextDist = Math.min(
      state.finishDistance + 25,
      rival.distance + (rival.baseSpeed + wave) * clampedDt
    );
    return { ...rival, distance: rivalNextDist };
  });

  // Check Saint's Corpse pickups (generous corridor window)
  const collectedFragments: CorpseFragmentEntity[] = [];
  const fragments = state.fragments.map((frag) => {
    if (frag.collected) return frag;
    const inDistanceWindow =
      frag.distance >= prevDistance - 20 && frag.distance <= nextDistance + 22;
    const sameLane = Math.abs(laneVisualY - frag.lane) <= 0.45;
    if (inDistanceWindow && sameLane) {
      const updated = { ...frag, collected: true };
      collectedFragments.push(updated);
      stamina = Math.min(state.maxStamina, stamina + 28);
      return updated;
    }
    return frag;
  });

  // Check obstacles (can be jumped over when jumpHeight >= 0.32!)
  let hitObstacle = false;
  const obstacles = state.obstacles.map((obs) => {
    if (obs.hit) return obs;
    const inWindow =
      obs.distance >= prevDistance - 12 && obs.distance <= nextDistance + 14;
    const sameLane = Math.abs(laneVisualY - obs.lane) <= 0.36;
    const clearedByJump = jumpHeight >= 0.32;
    if (inWindow && sameLane && !clearedByJump && invulnTimer <= 0) {
      hitObstacle = true;
      stumbleTimer = 0.7;
      invulnTimer = 1.05;
      return { ...obs, hit: true };
    }
    return obs;
  });

  const finished = nextDistance >= state.finishDistance;

  return {
    collectedFragments,
    hitObstacle,
    justFinished: finished && !state.finished,
    nextState: {
      ...state,
      distance: nextDistance,
      laneVisualY,
      jumpHeight,
      jumpVelocity,
      speed,
      stamina,
      isSprinting: canSprint,
      stumbleTimer,
      invulnTimer,
      elapsedSec: state.elapsedSec + clampedDt,
      fragments,
      obstacles,
      rivals,
      finished,
    },
  };
}

export function resolveHorseRacePlacement(state: HorseRaceState): 1 | 2 | 3 | 4 {
  const aheadCount = state.rivals.filter(
    (rival) => rival.distance > state.distance
  ).length;
  return Math.min(4, aheadCount + 1) as 1 | 2 | 3 | 4;
}

export function resolveHorseRaceStandEvolution(
  standId: StandId,
  collectedAllCorpseParts: boolean
): 'tusk_act_4' | 'd4c_love_train' | null {
  if (!collectedAllCorpseParts) return null;
  if (standId === 'tusk') return 'tusk_act_4';
  if (standId === 'd4c') return 'd4c_love_train';
  return null;
}

export function getHorseRaceReward(
  standId: StandId,
  collectedCount: number,
  placement: 1 | 2 | 3 | 4
): HorseRaceReward {
  const collectedAll = collectedCount >= TOTAL_CORPSE_FRAGMENTS;
  const evolvedStandId = resolveHorseRaceStandEvolution(standId, collectedAll);

  if (collectedAll) {
    return {
      collectedCount,
      totalFragments: TOTAL_CORPSE_FRAGMENTS,
      collectedAll: true,
      placement,
      rank: 'S',
      charmBonus: 2,
      gutsBonus: 2,
      knowledgeBonus: 2,
      evolvedStandId,
      houseQuote:
        evolvedStandId === 'tusk_act_4'
          ? 'All 7 Saint’s Corpse fragments AND Tusk?! Lesson 5 just cracked the mountain wide open—welcome to Tusk Act 4!'
          : evolvedStandId === 'd4c_love_train'
            ? 'Every single Saint’s Corpse part inside D4C?! Funny Valentine himself couldn’t redirect that—Love Train is online!'
            : '7 out of 7 Saint’s Corpse fragments on horseback! Even Gyro is tipping his hat right now.',
    };
  }

  if (collectedCount >= 4) {
    return {
      collectedCount,
      totalFragments: TOTAL_CORPSE_FRAGMENTS,
      collectedAll: false,
      placement,
      rank: 'A',
      charmBonus: 1,
      gutsBonus: 2,
      knowledgeBonus: 1,
      evolvedStandId: null,
      houseQuote:
        standId === 'tusk' || standId === 'd4c'
          ? 'Solid gallop, but you missed a few Saint’s Corpse parts! Collect all 7 if you want your secret evolution.'
          : 'Clean equestrian sprint—those Corpse relics boosted your whole party for the mountain climb.',
    };
  }

  return {
    collectedCount,
    totalFragments: TOTAL_CORPSE_FRAGMENTS,
    collectedAll: false,
    placement,
    rank: 'B',
    charmBonus: 0,
    gutsBonus: 1,
    knowledgeBonus: 1,
    evolvedStandId: null,
    houseQuote:
      standId === 'tusk' || standId === 'd4c'
        ? 'You left half the Saint’s Corpse in the snow! Hit Retry Race to grab all 7 fragments and evolve your Stand!'
        : 'You made it to the trailhead in one piece. Let’s go diagnose whatever Shadow is waiting ahead.',
  };
}

export function getPostHospitalCutsceneStage(
  hasSteelBall: boolean
): 'HORSE_RACE' | 'BATTLE_INTRO' {
  return hasSteelBall ? 'HORSE_RACE' : 'BATTLE_INTRO';
}

