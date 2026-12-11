import { EndingId } from './types';

export type KartItemId =
  | 'vicodin_turbo'
  | 'red_capsule'
  | 'lupus_banana'
  | 'steel_ball_aura'
  | 'big_smoke_ak47'
  | 'big_smoke_molotov'
  | 'sonic_chaos_boost'
  | 'tails_power_volley'
  | 'gyro_steel_ball'
  | 'johnny_tusk_nails';

export type KartCharacterGenre =
  | 'house_md'
  | 'mario_kart'
  | 'gta_sa'
  | 'sonic_sega'
  | 'sbr_johnny';

export const JOHNNY_KART_UNLOCK_STORAGE_KEY = 'hbj_johnny_kart_unlock_v1';

export const STEEL_BALL_UNLOCK_ENDINGS: readonly EndingId[] = [
  'steel_ball_cowboy',
  'tusk_infinite_spin',
  'love_train_valentine',
];

export function loadJohnnyKartUnlock(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    return window.localStorage.getItem(JOHNNY_KART_UNLOCK_STORAGE_KEY) === 'unlocked';
  } catch {
    return false;
  }
}

export function saveJohnnyKartUnlock(clearedWithSteelBall: boolean): boolean {
  const current = loadJohnnyKartUnlock();
  if (!clearedWithSteelBall) {
    return current;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(JOHNNY_KART_UNLOCK_STORAGE_KEY, 'unlocked');
    } catch {
      // Ignore storage quota / privacy mode errors cleanly
    }
  }
  return true;
}

export function isJohnnyKartUnlockedState(
  unlockedEndings: readonly EndingId[],
  savedUnlock = loadJohnnyKartUnlock()
): boolean {
  if (savedUnlock) return true;
  return unlockedEndings.some((endingId) =>
    STEEL_BALL_UNLOCK_ENDINGS.includes(endingId)
  );
}

export const HOUSE_MD_KART_ITEMS: readonly KartItemId[] = [
  'vicodin_turbo',
  'red_capsule',
  'lupus_banana',
  'steel_ball_aura',
];

export const GTA_SA_KART_ITEMS: readonly KartItemId[] = [
  'big_smoke_ak47',
  'big_smoke_molotov',
];

export const SONIC_SEGA_KART_ITEMS: readonly KartItemId[] = [
  'tails_power_volley',
  'sonic_chaos_boost',
];

export const SBR_JOHNNY_KART_ITEMS: readonly KartItemId[] = [
  'gyro_steel_ball',
  'johnny_tusk_nails',
];

export interface KartTrackPoint {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  ry: number;
  rz: number;
  ux: number;
  uy: number;
  uz: number;
  s: number; // normalized [0, 1)
  isLoop?: boolean;
}

export interface KartItemBoxState {
  id: string;
  s: number;
  lateral: number;
  respawnTimer: number;
}

export interface KartBoostPadState {
  id: string;
  s: number;
  lateral: number;
  isRamp?: boolean;
}

export type KartDriverId =
  | 'julia_house'
  | 'cj_ps2'
  | 'sonic_md'
  | 'johnny_sbr'
  | 'bowser_koopa';

export type KartTrackId = 'mt_differential' | 'green_hill_zone';

export interface KartRacersConfig {
  playerDriver?: KartDriverId;
  extraRivalDrivers?: KartDriverId[];
  trackId?: KartTrackId;
}

export interface KartProjectileState {
  id: number;
  kind:
    | 'koopa_green_shell'
    | 'red_capsule'
    | 'lupus_banana'
    | 'ak47_bullet'
    | 'molotov_bottle'
    | 'molotov_fire_blast'
    | 'tails_energy_orb'
    | 'gyro_steel_ball'
    | 'tusk_nail';
  owner: string;
  targetId?: string;
  s: number;
  lateral: number;
  speedS: number;
  lateralVel: number;
  ttl: number;
}

export interface KartRacerState {
  id: string;
  driverId: KartDriverId;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number; // world-space heading (rad), forward = (sin(yaw), cos(yaw))
  hopY: number; // vertical hop/jump offset above track
  hopVel: number;
  s: number; // continuous distance in laps + normalized progress, e.g. 1.35 = lap 2 at 35%
  lateral: number; // signed offset from centerline [-TRACK_HALF_WIDTH, +TRACK_HALF_WIDTH]
  loopRelYaw: number; // surface-relative yaw while traversing vertical 360° loops
  speed: number; // forward speed (world units / sec)
  steerAngle: number; // visual wheel steer [-1..+1], +1 = right
  drifting: boolean;
  driftDir: -1 | 0 | 1; // -1 = left drift, +1 = right drift
  driftCharge: number; // seconds held while drifting
  driftTier: 0 | 1 | 2 | 3;
  boostTimer: number;
  starAuraTimer: number;
  spinoutTimer: number;
  wallBumpCooldown: number;
  heldItem: KartItemId | null;
  akBurstShotsRemaining: number;
  akBurstCooldown: number;
  smokeDrawTimer: number;
  smokeFireTimer: number;
  smokeMolotovThrowTimer: number;
  tailsBurstShotsRemaining: number;
  tailsBurstCooldown: number;
  tailsCastTimer: number;
  gyroThrowTimer: number;
  johnnyNailShotsRemaining: number;
  johnnyNailCooldown: number;
  johnnyNailTimer: number;
}

export interface KartInputState {
  accelerate: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  useItem: boolean;
}

export type KartRaceEvent =
  | 'countdown_tick'
  | 'race_go'
  | 'item_pickup'
  | 'boost'
  | 'hop'
  | 'drift_tier_1'
  | 'drift_tier_2'
  | 'drift_tier_3'
  | 'drift_turbo'
  | 'wall_bump'
  | 'ramp_jump'
  | 'item_throw'
  | 'ak47_fire'
  | 'molotov_throw'
  | 'molotov_explode'
  | 'tails_power_throw'
  | 'gyro_throw'
  | 'tusk_nail_fire'
  | 'koopa_throw'
  | 'hit_player'
  | 'hit_bowser'
  | 'lap_complete'
  | 'gta_crash_scream'
  | 'gta_bump'
  | 'gta_action'
  | 'sonic_crash_scream'
  | 'sonic_bump'
  | 'sonic_action'
  | 'sonic_emerald_boost'
  | 'sonic_power_hit'
  | 'sonic_win'
  | 'finish_win'
  | 'finish_lose';

export interface KartRaceState {
  phase: 'countdown' | 'racing' | 'finished';
  countdownTimer: number;
  elapsedTime: number;
  totalLaps: number;
  trackId: KartTrackId;
  trackLength: number;
  playerDriver: KartDriverId;
  player: KartRacerState;
  bowser: KartRacerState;
  rivals: KartRacerState[];
  itemBoxes: KartItemBoxState[];
  boostPads: KartBoostPadState[];
  projectiles: KartProjectileState[];
  nextProjectileId: number;
  bowserShellCooldown: number;
  miniTurbosLanded: number;
  shellsHitRival: number;
  winner: 'player' | 'bowser' | null;
  winnerDriverId: KartDriverId | null;
  bannerText: string | null;
  bannerTimer: number;
  events: KartRaceEvent[];
}

export const TRACK_HALF_WIDTH = 11.2;
export const KART_TOTAL_LAPS = 2;

// Dramatic Mt. Differential GP Circuit:
// Start Straight -> Sunset Sweeper -> Mountain Hairpin -> S-Chicane -> Sky-Bridge Crest Jump -> Neon Speed Tunnel
const RAW_WAYPOINTS: Array<[number, number, number]> = [
  [0, 1.0, 0],
  [0, 1.0, -78],
  [34, 4.5, -142],
  [104, 11.5, -166],
  [178, 17.5, -142],
  [210, 21.0, -78],
  [162, 18.0, -28],
  [106, 13.5, -18],
  [96, 11.0, 34],
  [158, 12.5, 76],
  [190, 19.5, 130],
  [144, 14.0, 182],
  [66, 9.5, 194],
  [-10, 6.0, 166],
  [-54, 3.5, 112],
  [-44, 1.5, 48],
  [-12, 1.0, 22],
];

// Green Hill Zone GP Circuit (Arcade Exclusive — Long Coastal Circuit + 2 Functional 360° Loops):
const GREEN_HILL_LOOP1 = {
  entry: [0, 1.5, -108] as const,
  fwd: [0, 0, -1] as const,
  right0: [1, 0, 0] as const,
  radius: 23,
  advance: 26,
  helixShift: 34,
};

const GREEN_HILL_LOOP2 = {
  entry: [88, 2.5, 250] as const,
  fwd: [1, 0, 0] as const,
  right0: [0, 0, 1] as const,
  radius: 26,
  advance: 28,
  helixShift: -34,
};

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

interface RawCurvePt {
  x: number;
  y: number;
  z: number;
  isLoop: boolean;
  loopRight0?: readonly [number, number, number];
}

function sampleOpenCatmullChain(
  pts: ReadonlyArray<readonly [number, number, number]>,
  samplesPerSegment: number,
  out: RawCurvePt[]
): void {
  // pts has sentinel phantom points at index 0 and pts.length - 1 for exact C1 endpoint tangents
  for (let seg = 1; seg <= pts.length - 3; seg++) {
    const p0 = pts[seg - 1];
    const p1 = pts[seg];
    const p2 = pts[seg + 1];
    const p3 = pts[seg + 2];
    for (let k = 0; k < samplesPerSegment; k++) {
      const t = k / samplesPerSegment;
      out.push({
        x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
        z: catmullRom(p0[2], p1[2], p2[2], p3[2], t),
        isLoop: false,
      });
    }
  }
}

function sampleVerticalLoopSection(
  cfg: {
    entry: readonly [number, number, number];
    fwd: readonly [number, number, number];
    right0: readonly [number, number, number];
    radius: number;
    advance: number;
    helixShift: number;
  },
  steps: number,
  out: RawCurvePt[]
): void {
  const [ex, ey, ez] = cfg.entry;
  const [fx, fy, fz] = cfg.fwd;
  const [rx, ry, rz] = cfg.right0;
  for (let k = 0; k < steps; k++) {
    const t = k / steps;
    const theta = Math.PI * 2 * t;
    const fwdDist = cfg.radius * Math.sin(theta) + cfg.advance * t;
    const upDist = cfg.radius * (1 - Math.cos(theta));
    const t3 = t * t * t;
    const quintic = t3 * (10 + t * (-15 + 6 * t));
    const latDist = cfg.helixShift * quintic;
    out.push({
      x: ex + fx * fwdDist + rx * latDist,
      y: ey + fy * fwdDist + ry * latDist + upDist,
      z: ez + fz * fwdDist + rz * latDist,
      isLoop: true,
      loopRight0: cfg.right0,
    });
  }
}

export function buildGreenHillTrackSamples(sampleCount = 820): {
  samples: KartTrackPoint[];
  trackLength: number;
} {
  const raw: RawCurvePt[] = [];

  // Highway 1: Start Straight heading North (-Z) straight into Loop 1
  sampleOpenCatmullChain(
    [
      [0, 1.5, 55], // sentinel behind start
      [0, 1.5, 0],
      [0, 1.5, -54],
      [0, 1.5, -108],
      [0, 1.5, -162], // collinear sentinel for exact (0,0,-1) entry
    ],
    22,
    raw
  );

  // Functional Loop #1 ("Emerald Coast Loop"): 360° vertical climb + right helix shift (+34)
  sampleVerticalLoopSection(GREEN_HILL_LOOP1, 96, raw);

  // Highway 2: Long Western Coastal Peninsula -> Waterfall Canyon -> Spring Ridge -> Loop 2 Straight (+X)
  sampleOpenCatmullChain(
    [
      [34, 1.5, -84], // collinear sentinel behind Loop 1 exit
      [34, 1.5, -134],
      [34, 2.0, -210],
      [10, 4.5, -278],
      [-72, 9.5, -318],
      [-174, 14.0, -296],
      [-262, 11.5, -220],
      [-292, 7.5, -120],
      [-252, 4.5, -14],
      [-228, 6.5, 86],
      [-274, 11.5, 178],
      [-236, 9.0, 266],
      [-140, 5.5, 306],
      [-42, 3.2, 276],
      [28, 2.5, 250],
      [88, 2.5, 250],
      [148, 2.5, 250], // collinear sentinel for exact (+1,0,0) entry into Loop 2
    ],
    24,
    raw
  );

  // Functional Loop #2 ("Twin-Cliff Mega Loop"): 360° vertical climb + North helix shift (-34)
  sampleVerticalLoopSection(GREEN_HILL_LOOP2, 108, raw);

  // Highway 3: Eastern Coastal Highlands & Sweeper back into Start Straight
  sampleOpenCatmullChain(
    [
      [56, 2.5, 216], // collinear sentinel behind Loop 2 exit
      [116, 2.5, 216],
      [198, 2.5, 216],
      [272, 6.5, 182],
      [298, 10.5, 96],
      [260, 7.5, 12],
      [176, 4.5, -26],
      [96, 3.0, 18],
      [36, 2.2, 68],
      [0, 1.5, 55],
      [0, 1.5, 0],
      [0, 1.5, -54], // collinear sentinel into start straight
    ],
    24,
    raw
  );

  // Uniform arc-length resampling across the entire closed circuit
  const m = raw.length;
  const cumLen = new Float64Array(m + 1);
  for (let i = 0; i < m; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % m];
    cumLen[i + 1] = cumLen[i] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  const totalLen = cumLen[m];

  const evenPts: RawCurvePt[] = [];
  let cursor = 0;
  for (let i = 0; i < sampleCount; i++) {
    const targetDist = (i / sampleCount) * totalLen;
    while (cursor < m - 1 && cumLen[cursor + 1] < targetDist) {
      cursor++;
    }
    const segLen = cumLen[cursor + 1] - cumLen[cursor] || 1;
    const alpha = (targetDist - cumLen[cursor]) / segLen;
    const a = raw[cursor];
    const b = raw[(cursor + 1) % m];
    evenPts.push({
      x: a.x + (b.x - a.x) * alpha,
      y: a.y + (b.y - a.y) * alpha,
      z: a.z + (b.z - a.z) * alpha,
      isLoop: a.isLoop || b.isLoop,
      loopRight0: a.loopRight0 ?? b.loopRight0,
    });
  }

  const samples: KartTrackPoint[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const prev = evenPts[(i - 1 + sampleCount) % sampleCount];
    const curr = evenPts[i];
    const next = evenPts[(i + 1) % sampleCount];

    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    let tz = next.z - prev.z;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    let rx: number;
    let ry: number;
    let rz: number;
    if (curr.isLoop && curr.loopRight0) {
      // Gram-Schmidt orthogonalize horizontal loopRight0 against 3D tangent T (zero gimbal flip across 360°!)
      const [r0x, r0y, r0z] = curr.loopRight0;
      const dotRT = r0x * tx + r0y * ty + r0z * tz;
      rx = r0x - tx * dotRT;
      ry = r0y - ty * dotRT;
      rz = r0z - tz * dotRT;
      const rLen = Math.hypot(rx, ry, rz) || 1;
      rx /= rLen;
      ry /= rLen;
      rz /= rLen;
    } else {
      rx = -tz;
      ry = 0;
      rz = tx;
      const rLen = Math.hypot(rx, rz) || 1;
      rx /= rLen;
      rz /= rLen;
    }

    // Surface normal U = normalize(R x T)
    let ux = ry * tz - rz * ty;
    let uy = rz * tx - rx * tz;
    let uz = rx * ty - ry * tx;
    const uLen = Math.hypot(ux, uy, uz) || 1;
    ux /= uLen;
    uy /= uLen;
    uz /= uLen;

    samples.push({
      x: curr.x,
      y: curr.y,
      z: curr.z,
      tx,
      ty,
      tz,
      rx,
      ry,
      rz,
      ux,
      uy,
      uz,
      s: i / sampleCount,
      isLoop: curr.isLoop,
    });
  }

  return { samples, trackLength: totalLen };
}

export function buildKartTrackSamples(
  sampleCount = 440,
  waypoints: ReadonlyArray<readonly [number, number, number]> = RAW_WAYPOINTS
): {
  samples: KartTrackPoint[];
  trackLength: number;
} {
  const n = waypoints.length;
  const rawPts: Array<{ x: number; y: number; z: number }> = [];

  for (let i = 0; i < sampleCount; i++) {
    const u = (i / sampleCount) * n;
    const seg = Math.floor(u) % n;
    const t = u - Math.floor(u);
    const p0 = waypoints[(seg - 1 + n) % n];
    const p1 = waypoints[seg];
    const p2 = waypoints[(seg + 1) % n];
    const p3 = waypoints[(seg + 2) % n];
    rawPts.push({
      x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
      y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      z: catmullRom(p0[2], p1[2], p2[2], p3[2], t),
    });
  }

  let totalLen = 0;
  for (let i = 0; i < sampleCount; i++) {
    const a = rawPts[i];
    const b = rawPts[(i + 1) % sampleCount];
    totalLen += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }

  const samples: KartTrackPoint[] = [];
  for (let i = 0; i < sampleCount; i++) {
    const prev = rawPts[(i - 1 + sampleCount) % sampleCount];
    const curr = rawPts[i];
    const next = rawPts[(i + 1) % sampleCount];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    let tz = next.z - prev.z;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    // Right vector in X-Z plane = (-tz, 0, tx) normalized
    let rx = -tz;
    const ry = 0;
    let rz = tx;
    const rLen = Math.hypot(rx, rz) || 1;
    rx /= rLen;
    rz /= rLen;

    samples.push({
      x: curr.x,
      y: curr.y,
      z: curr.z,
      tx,
      ty,
      tz,
      rx,
      ry,
      rz,
      ux: 0,
      uy: 1,
      uz: 0,
      s: i / sampleCount,
      isLoop: false,
    });
  }

  return { samples, trackLength: totalLen };
}

export const TRACK_DATA = buildKartTrackSamples(440, RAW_WAYPOINTS);
export const GREEN_HILL_TRACK_DATA = buildGreenHillTrackSamples(820);

export interface KartTrackDefinition {
  id: KartTrackId;
  name: string;
  shortName: string;
  subtitle: string;
  samples: KartTrackPoint[];
  trackLength: number;
  boxClusters: number[];
  boostPads: KartBoostPadState[];
}

export const KART_TRACK_DEFINITIONS: Record<KartTrackId, KartTrackDefinition> = {
  mt_differential: {
    id: 'mt_differential',
    name: 'Mt. Differential GP',
    shortName: 'Mt. Differential',
    subtitle: 'Snowy Alpine Highway · Cyber Speed Tunnel & Sky-Bridge',
    samples: TRACK_DATA.samples,
    trackLength: TRACK_DATA.trackLength,
    boxClusters: [0.13, 0.36, 0.61, 0.85],
    boostPads: [
      { id: 'pad_1', s: 0.08, lateral: -3.5 },
      { id: 'pad_2', s: 0.28, lateral: 4.0 },
      { id: 'pad_ramp', s: 0.56, lateral: 0, isRamp: true },
      { id: 'pad_4', s: 0.78, lateral: -3.0 },
      { id: 'pad_tunnel', s: 0.91, lateral: 2.8 },
    ],
  },
  green_hill_zone: {
    id: 'green_hill_zone',
    name: 'Green Hill Zone GP',
    shortName: 'Green Hill Zone',
    subtitle: 'Extended Emerald Coast · Dual 360° Loops & Spring Jumps',
    samples: GREEN_HILL_TRACK_DATA.samples,
    trackLength: GREEN_HILL_TRACK_DATA.trackLength,
    boxClusters: [0.15, 0.33, 0.55, 0.76, 0.9],
    boostPads: [
      { id: 'gh_pad_loop1_entry', s: 0.036, lateral: 0 },
      { id: 'gh_pad_2', s: 0.26, lateral: -3.2 },
      { id: 'gh_pad_ramp', s: 0.49, lateral: 0, isRamp: true },
      { id: 'gh_pad_loop2_entry', s: 0.634, lateral: 0 },
      { id: 'gh_pad_5', s: 0.84, lateral: 2.8 },
    ],
  },
};

export function getKartTrackDefinition(
  trackId: KartTrackId = 'mt_differential'
): KartTrackDefinition {
  return KART_TRACK_DEFINITIONS[trackId] ?? KART_TRACK_DEFINITIONS.mt_differential;
}

export function getKartTrackSamples(trackId: KartTrackId = 'mt_differential'): {
  samples: KartTrackPoint[];
  trackLength: number;
} {
  const def = getKartTrackDefinition(trackId);
  return { samples: def.samples, trackLength: def.trackLength };
}

export function sampleTrackAt(
  sContinuous: number,
  samplesOrTrack: KartTrackPoint[] | KartTrackId = TRACK_DATA.samples
): KartTrackPoint {
  const samples = Array.isArray(samplesOrTrack)
    ? samplesOrTrack
    : getKartTrackDefinition(samplesOrTrack).samples;
  const count = samples.length;
  const wrapped = ((sContinuous % 1) + 1) % 1;
  const exact = wrapped * count;
  const i0 = Math.floor(exact) % count;
  const i1 = (i0 + 1) % count;
  const frac = exact - Math.floor(exact);
  const a = samples[i0];
  const b = samples[i1];

  const tx = a.tx + (b.tx - a.tx) * frac;
  const ty = a.ty + (b.ty - a.ty) * frac;
  const tz = a.tz + (b.tz - a.tz) * frac;
  const tLen = Math.hypot(tx, ty, tz) || 1;
  const ntx = tx / tLen;
  const nty = ty / tLen;
  const ntz = tz / tLen;

  let rx = a.rx + (b.rx - a.rx) * frac;
  let ry = a.ry + (b.ry - a.ry) * frac;
  let rz = a.rz + (b.rz - a.rz) * frac;
  // Gram-Schmidt orthogonalize R against T
  const rDotT = rx * ntx + ry * nty + rz * ntz;
  rx -= ntx * rDotT;
  ry -= nty * rDotT;
  rz -= ntz * rDotT;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen;
  ry /= rLen;
  rz /= rLen;

  const isLoop = Boolean(a.isLoop || b.isLoop);
  let ux = a.ux + (b.ux - a.ux) * frac;
  let uy = a.uy + (b.uy - a.uy) * frac;
  let uz = a.uz + (b.uz - a.uz) * frac;
  if (isLoop) {
    ux = ry * ntz - rz * nty;
    uy = rz * ntx - rx * ntz;
    uz = rx * nty - ry * ntx;
  }
  const uLen = Math.hypot(ux, uy, uz) || 1;

  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    z: a.z + (b.z - a.z) * frac,
    tx: ntx,
    ty: nty,
    tz: ntz,
    rx,
    ry,
    rz,
    ux: ux / uLen,
    uy: uy / uLen,
    uz: uz / uLen,
    s: wrapped,
    isLoop,
  };
}

export function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function signedWrappedDeltaS(currS: number, targetS: number): number {
  let d = (((currS - targetS) % 1) + 1) % 1;
  if (d > 0.5) d -= 1;
  return d;
}

/**
 * Places a kart directly onto a track coordinate (s, lateral) and aligns heading with track tangent.
 * Useful both at race start and in deterministic tests.
 */
export function placeKartAtSpline(
  racer: KartRacerState,
  sContinuous: number,
  lateral: number,
  trackId: KartTrackId = 'mt_differential'
): void {
  const pt = sampleTrackAt(sContinuous, trackId);
  racer.s = sContinuous;
  racer.lateral = lateral;
  racer.x = pt.x + pt.rx * lateral;
  racer.z = pt.z + pt.rz * lateral;
  racer.yaw = Math.atan2(pt.tx, pt.tz);
  racer.vx = Math.sin(racer.yaw) * racer.speed;
  racer.vz = Math.cos(racer.yaw) * racer.speed;
}

function projectWorldToTrack(
  x: number,
  z: number,
  hintS: number,
  trackId: KartTrackId = 'mt_differential'
): { wrappedS: number; lateral: number; pt: KartTrackPoint } {
  const trackData = getKartTrackDefinition(trackId);
  const samples = trackData.samples;
  const count = samples.length;
  const hintWrapped = ((hintS % 1) + 1) % 1;
  const hintIdx = Math.floor(hintWrapped * count) % count;

  let bestIdx = hintIdx;
  let bestDistSq = Infinity;

  // Fast local window search around previous s (exclude steep/overhead loop walls during XZ projection)
  const radius = 36;
  for (let offset = -radius; offset <= radius; offset++) {
    const idx = (hintIdx + offset + count) % count;
    const p = samples[idx];
    if (p.uy < 0.55 || (p.isLoop && p.uy < 0.86)) continue;
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = idx;
    }
  }

  // Fallback global search if unexpectedly far from hint
  if (bestDistSq > 45 * 45) {
    for (let idx = 0; idx < count; idx++) {
      const p = samples[idx];
      if (p.uy < 0.55 || (p.isLoop && p.uy < 0.86)) continue;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
  }

  const base = samples[bestIdx];
  const dx = x - base.x;
  const dz = z - base.z;
  const segLen = trackData.trackLength / count;
  const along = dx * base.tx + dz * base.tz;
  const subS = (bestIdx / count + along / trackData.trackLength + 1) % 1;
  const pt = sampleTrackAt(subS, samples);
  const lateral = (x - pt.x) * pt.rx + (z - pt.z) * pt.rz;
  // Clamp wild tangents cleanly if along exceeded 1 segment
  void segLen;
  return { wrappedS: subS, lateral, pt };
}

export function getKartDriverGenre(driverId: KartDriverId): KartCharacterGenre {
  switch (driverId) {
    case 'cj_ps2':
      return 'gta_sa';
    case 'sonic_md':
      return 'sonic_sega';
    case 'johnny_sbr':
      return 'sbr_johnny';
    case 'bowser_koopa':
      return 'mario_kart';
    case 'julia_house':
    default:
      return 'house_md';
  }
}

export function isKartItemAllowedForDriver(
  driverId: KartDriverId,
  item: KartItemId
): boolean {
  const genre = getKartDriverGenre(driverId);
  if (genre === 'gta_sa') {
    return item === 'big_smoke_ak47' || item === 'big_smoke_molotov';
  }
  if (genre === 'sonic_sega') {
    return item === 'sonic_chaos_boost' || item === 'tails_power_volley';
  }
  if (genre === 'sbr_johnny') {
    return item === 'gyro_steel_ball' || item === 'johnny_tusk_nails';
  }
  if (genre === 'house_md') {
    return (
      item === 'vicodin_turbo' ||
      item === 'red_capsule' ||
      item === 'lupus_banana' ||
      item === 'steel_ball_aura'
    );
  }
  return false;
}

export function getKartDriverDisplayName(
  driverId: KartDriverId,
  hasSteelBall = false
): string {
  switch (driverId) {
    case 'cj_ps2':
      return 'CJ & Big Smoke';
    case 'sonic_md':
      return 'Sonic & Tails';
    case 'johnny_sbr':
      return 'Johnny & Gyro';
    case 'bowser_koopa':
      return 'Dr. Bowser & Koopa';
    case 'julia_house':
    default:
      return hasSteelBall ? 'Julia & Johnny-House' : 'Julia & House';
  }
}

export function pickGyroSteelBallTarget(
  caster: Pick<KartRacerState, 's'>,
  rivals: readonly KartRacerState[]
): { target: KartRacerState | null; direction: 1 | -1 } {
  if (rivals.length === 0) {
    return { target: null, direction: 1 };
  }
  const ahead = rivals
    .filter((r) => r.s > caster.s)
    .sort((a, b) => a.s - b.s);
  if (ahead.length > 0) {
    return { target: ahead[0], direction: 1 };
  }
  const behind = [...rivals].sort((a, b) => b.s - a.s);
  return { target: behind[0], direction: -1 };
}

export function formatKartOrdinal(rank: number): string {
  if (rank === 1) return '1ST';
  if (rank === 2) return '2ND';
  if (rank === 3) return '3RD';
  return `${rank}TH`;
}

export function getKartStandings(state: KartRaceState): KartRacerState[] {
  return [state.player, ...state.rivals].sort((a, b) => b.s - a.s);
}

function createRacerSlot(
  id: string,
  driverId: KartDriverId,
  s: number,
  lateral: number,
  heldItem: KartItemId | null = null,
  trackId: KartTrackId = 'mt_differential'
): KartRacerState {
  const racer: KartRacerState = {
    id,
    driverId,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: Math.PI,
    hopY: 0,
    hopVel: 0,
    s,
    lateral,
    loopRelYaw: 0,
    speed: 0,
    steerAngle: 0,
    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    driftTier: 0,
    boostTimer: 0,
    starAuraTimer: 0,
    spinoutTimer: 0,
    wallBumpCooldown: 0,
    heldItem,
    akBurstShotsRemaining: 0,
    akBurstCooldown: 0,
    smokeDrawTimer: 0,
    smokeFireTimer: 0,
    smokeMolotovThrowTimer: 0,
    tailsBurstShotsRemaining: 0,
    tailsBurstCooldown: 0,
    tailsCastTimer: 0,
    gyroThrowTimer: 0,
    johnnyNailShotsRemaining: 0,
    johnnyNailCooldown: 0,
    johnnyNailTimer: 0,
  };
  placeKartAtSpline(racer, s, lateral, trackId);
  return racer;
}

export function createInitialKartRaceState(
  hasSteelBall: boolean,
  skipCountdown = false,
  config?: KartRacersConfig
): KartRaceState {
  const trackId: KartTrackId = config?.trackId ?? 'mt_differential';
  const trackDef = getKartTrackDefinition(trackId);
  const playerDriver: KartDriverId = config?.playerDriver ?? 'julia_house';
  const extraRivals = (config?.extraRivalDrivers ?? []).filter(
    (d) => d !== playerDriver && d !== 'bowser_koopa'
  );

  const itemBoxes: KartItemBoxState[] = [];
  const lanes = [-5.8, 0, 5.8];
  trackDef.boxClusters.forEach((s, ci) => {
    lanes.forEach((lat, li) => {
      itemBoxes.push({
        id: `box_${ci}_${li}`,
        s,
        lateral: lat,
        respawnTimer: 0,
      });
    });
  });

  const boostPads: KartBoostPadState[] = trackDef.boostPads.map((pad) => ({
    ...pad,
  }));

  const isMultiGrid = extraRivals.length > 0;
  const startingItem: KartItemId | null =
    playerDriver === 'julia_house' && hasSteelBall ? 'steel_ball_aura' : null;
  const player = createRacerSlot(
    'player',
    playerDriver,
    0.0,
    isMultiGrid ? -4.4 : -3.2,
    startingItem,
    trackId
  );

  const bowser = createRacerSlot(
    'bowser',
    'bowser_koopa',
    isMultiGrid ? 0.026 : 0.022,
    isMultiGrid ? 4.4 : 3.2,
    null,
    trackId
  );

  const rivals: KartRacerState[] = [bowser];
  extraRivals.forEach((driverId, idx) => {
    const startS = 0.011 + idx * 0.008;
    const startLat = idx % 2 === 0 ? 1.4 : -2.2;
    rivals.push(
      createRacerSlot(`npc_${driverId}`, driverId, startS, startLat, null, trackId)
    );
  });

  const isGreenHill = trackId === 'green_hill_zone';
  return {
    phase: skipCountdown ? 'racing' : 'countdown',
    countdownTimer: skipCountdown ? 0 : 3.2,
    elapsedTime: 0,
    totalLaps: KART_TOTAL_LAPS,
    trackId,
    trackLength: trackDef.trackLength,
    playerDriver,
    player,
    bowser,
    rivals,
    itemBoxes,
    boostPads,
    projectiles: [],
    nextProjectileId: 1,
    bowserShellCooldown: 3.2,
    miniTurbosLanded: 0,
    shellsHitRival: 0,
    winner: null,
    winnerDriverId: null,
    bannerText: skipCountdown
      ? isGreenHill
        ? 'GO! GREEN HILL ZONE GP!'
        : isMultiGrid
        ? 'GO! ARCADE GRAND PRIX!'
        : 'GO! CATCH THE AMBULANCE!'
      : isGreenHill
      ? 'GREEN HILL ZONE GRAND PRIX!'
      : isMultiGrid
      ? 'MT. DIFFERENTIAL ARCADE GRAND PRIX!'
      : 'DR. BOWSER & KOOPA ARE ESCAPING!',
    bannerTimer: 2.2,
    events: [],
  };
}

export function rollKartItemForDriver(
  driverId: KartDriverId,
  behindRival: boolean,
  hasSteelBall: boolean,
  seed: number
): KartItemId | null {
  const genre = getKartDriverGenre(driverId);
  if (genre === 'gta_sa') {
    // GTA SA genre rolls Big Smoke's AK-47 (offensive) or Molotov (rear explosion)
    const pool: KartItemId[] = behindRival
      ? ['big_smoke_ak47', 'big_smoke_ak47', 'big_smoke_molotov']
      : ['big_smoke_molotov', 'big_smoke_molotov', 'big_smoke_ak47'];
    const idx = Math.abs(Math.floor(seed * 97)) % pool.length;
    return pool[idx];
  }
  if (genre === 'sonic_sega') {
    // Sonic & Tails pull Tails's Chaos Ring Volley or Sonic's Chaos Emerald Turbo
    const pool: KartItemId[] = behindRival
      ? ['tails_power_volley', 'tails_power_volley', 'sonic_chaos_boost']
      : ['tails_power_volley', 'sonic_chaos_boost'];
    const idx = Math.abs(Math.floor(seed * 97)) % pool.length;
    return pool[idx];
  }
  if (genre === 'sbr_johnny') {
    const pool: KartItemId[] = behindRival
      ? ['gyro_steel_ball', 'johnny_tusk_nails', 'johnny_tusk_nails']
      : ['gyro_steel_ball', 'johnny_tusk_nails'];
    const idx = Math.abs(Math.floor(seed * 97)) % pool.length;
    return pool[idx];
  }
  if (genre === 'mario_kart') {
    return null;
  }

  const pool: KartItemId[] = behindRival
    ? hasSteelBall
      ? ['red_capsule', 'vicodin_turbo', 'steel_ball_aura', 'red_capsule']
      : ['red_capsule', 'vicodin_turbo', 'red_capsule', 'steel_ball_aura']
    : ['vicodin_turbo', 'lupus_banana', 'red_capsule', 'steel_ball_aura'];
  const idx = Math.abs(Math.floor(seed * 97)) % pool.length;
  return pool[idx];
}

export function getKartItemLabel(item: KartItemId | null): string {
  switch (item) {
    case 'vicodin_turbo':
      return 'Vicodin Turbo';
    case 'red_capsule':
      return 'Homing Capsule';
    case 'lupus_banana':
      return 'Lupus Trap';
    case 'steel_ball_aura':
      return 'Golden Spin';
    case 'big_smoke_ak47':
      return 'Big Smoke AK-47';
    case 'big_smoke_molotov':
      return 'Molotov';
    case 'sonic_chaos_boost':
      return 'Chaos Emerald';
    case 'tails_power_volley':
      return 'Power Ring';
    case 'gyro_steel_ball':
      return 'Steel Ball';
    case 'johnny_tusk_nails':
      return 'Tusk Nails';
    default:
      return 'Empty';
  }
}

export function stepKartRace(
  state: KartRaceState,
  input: KartInputState,
  dtRaw: number,
  hasSteelBall = false
): KartRaceState {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  state.events = [];

  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.bannerTimer === 0) {
      state.bannerText = null;
    }
  }

  if (state.phase === 'countdown') {
    const prevInt = Math.ceil(state.countdownTimer);
    state.countdownTimer = Math.max(0, state.countdownTimer - dt);
    const nextInt = Math.ceil(state.countdownTimer);
    if (nextInt < prevInt && nextInt >= 1) {
      state.events.push('countdown_tick');
    }
    if (state.countdownTimer === 0) {
      state.phase = 'racing';
      state.bannerText =
        state.rivals.length > 1
          ? 'GO! RACE TO 1ST PLACE!'
          : 'GO! CATCH DR. BOWSER & KOOPA!';
      state.bannerTimer = 1.6;
      state.events.push('race_go');
      if (state.player.driverId === 'sonic_md') {
        state.events.push('sonic_action');
      } else if (state.player.driverId === 'cj_ps2') {
        state.events.push('gta_action');
      }
    }
    return state;
  }

  if (state.phase === 'finished') {
    return state;
  }

  state.elapsedTime += dt;
  const p = state.player;
  const b = state.bowser;
  const trackLen = state.trackLength;
  const isCjPlayer = p.driverId === 'cj_ps2';
  const isSonicPlayer = p.driverId === 'sonic_md';
  const isJohnnyPlayer = p.driverId === 'johnny_sbr';

  // Tick status timers for player and all rivals
  p.boostTimer = Math.max(0, p.boostTimer - dt);
  p.starAuraTimer = Math.max(0, p.starAuraTimer - dt);
  p.spinoutTimer = Math.max(0, p.spinoutTimer - dt);
  p.wallBumpCooldown = Math.max(0, p.wallBumpCooldown - dt);
  p.smokeDrawTimer = Math.max(0, p.smokeDrawTimer - dt);
  p.smokeFireTimer = Math.max(0, p.smokeFireTimer - dt);
  p.smokeMolotovThrowTimer = Math.max(0, p.smokeMolotovThrowTimer - dt);
  p.akBurstCooldown = Math.max(0, p.akBurstCooldown - dt);
  p.tailsCastTimer = Math.max(0, p.tailsCastTimer - dt);
  p.tailsBurstCooldown = Math.max(0, p.tailsBurstCooldown - dt);
  p.gyroThrowTimer = Math.max(0, p.gyroThrowTimer - dt);
  p.johnnyNailCooldown = Math.max(0, p.johnnyNailCooldown - dt);
  p.johnnyNailTimer = Math.max(0, p.johnnyNailTimer - dt);
  for (const r of state.rivals) {
    r.boostTimer = Math.max(0, r.boostTimer - dt);
    r.spinoutTimer = Math.max(0, r.spinoutTimer - dt);
    r.wallBumpCooldown = Math.max(0, r.wallBumpCooldown - dt);
    r.smokeDrawTimer = Math.max(0, r.smokeDrawTimer - dt);
    r.smokeFireTimer = Math.max(0, r.smokeFireTimer - dt);
    r.smokeMolotovThrowTimer = Math.max(0, r.smokeMolotovThrowTimer - dt);
    r.akBurstCooldown = Math.max(0, r.akBurstCooldown - dt);
    r.tailsCastTimer = Math.max(0, r.tailsCastTimer - dt);
    r.tailsBurstCooldown = Math.max(0, r.tailsBurstCooldown - dt);
    r.gyroThrowTimer = Math.max(0, r.gyroThrowTimer - dt);
    r.johnnyNailCooldown = Math.max(0, r.johnnyNailCooldown - dt);
    r.johnnyNailTimer = Math.max(0, r.johnnyNailTimer - dt);
  }

  // ---------- TRUE WORLD-SPACE KART STEERING, DRIFT & 3D LOOP PHYSICS ----------
  const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const preStepPt = sampleTrackAt(p.s, state.trackId);
  const inVerticalLoop = Boolean(preStepPt.isLoop);

  if (inVerticalLoop && p.drifting) {
    if (p.driftTier > 0) {
      const boostDur = p.driftTier === 3 ? 1.65 : p.driftTier === 2 ? 1.15 : 0.72;
      p.boostTimer = Math.max(p.boostTimer, boostDur);
      state.miniTurbosLanded += 1;
      state.events.push('drift_turbo');
    }
    p.drifting = false;
    p.driftDir = 0;
    p.driftCharge = 0;
    p.driftTier = 0;
  }

  if (!inVerticalLoop && input.drift && p.speed > 20 && p.spinoutTimer <= 0) {
    if (!p.drifting) {
      // Initial Drift Hop! (CJ Lowrider jumps slightly higher on hydraulics)
      if (p.hopY === 0) {
        p.hopVel = isCjPlayer ? 6.6 : 5.4;
        state.events.push('hop');
      }
      if (steerInput !== 0) {
        p.drifting = true;
        p.driftDir = steerInput > 0 ? 1 : -1;
        p.driftCharge = 0;
        p.driftTier = 0;
      }
    } else {
      const prevTier = p.driftTier;
      // Tighter inside steering charges mini-turbo faster!
      const chargeRate = steerInput === p.driftDir ? 1.32 : 0.85;
      p.driftCharge += dt * chargeRate;
      if (p.driftCharge >= 1.55) p.driftTier = 3;
      else if (p.driftCharge >= 0.88) p.driftTier = 2;
      else if (p.driftCharge >= 0.38) p.driftTier = 1;

      if (p.driftTier > prevTier) {
        if (p.driftTier === 1) state.events.push('drift_tier_1');
        else if (p.driftTier === 2) state.events.push('drift_tier_2');
        else if (p.driftTier === 3) state.events.push('drift_tier_3');
      }
    }
  } else if (p.drifting) {
    if (p.driftTier > 0) {
      const boostDur = p.driftTier === 3 ? 1.65 : p.driftTier === 2 ? 1.15 : 0.72;
      p.boostTimer = Math.max(p.boostTimer, boostDur);
      state.miniTurbosLanded += 1;
      state.events.push('drift_turbo');
      if (isSonicPlayer && p.driftTier >= 2) {
        state.events.push('sonic_action');
      }
      state.bannerText =
        p.driftTier === 3
          ? 'ULTRA MINI-TURBO!'
          : p.driftTier === 2
          ? 'SUPER MINI-TURBO!'
          : 'MINI-TURBO!';
      state.bannerTimer = 0.95;
    }
    p.drifting = false;
    p.driftDir = 0;
    p.driftCharge = 0;
    p.driftTier = 0;
  }

  // Smooth steering visual wheel angle
  const targetSteer = p.drifting
    ? p.driftDir * 0.78 + steerInput * 0.32
    : steerInput;
  p.steerAngle += (targetSteer - p.steerAngle) * Math.min(1, dt * 14);

  // Forward Acceleration / Braking / Turbo
  const baseTop = isSonicPlayer
    ? 58.2
    : isCjPlayer
    ? 57.2
    : isJohnnyPlayer
    ? 56.6
    : 56;
  const boostTop = isSonicPlayer
    ? 74
    : isCjPlayer
    ? 72
    : isJohnnyPlayer
    ? 71.5
    : 71;
  const topSpeed =
    p.starAuraTimer > 0
      ? isSonicPlayer
        ? 78
        : 76
      : p.boostTimer > 0
      ? boostTop
      : baseTop;

  if (inVerticalLoop) {
    // Smoothly settle any lingering airborne hop onto the loop's magnetic track surface
    if (p.hopY > 0) {
      p.hopY = Math.max(0, p.hopY - (14 + Math.max(0, preStepPt.ty) * 16) * dt);
      p.hopVel = Math.min(p.hopVel, -4);
    }

    // Anti-gravity magnetic loop boost keeps karts racing smoothly up and upside-down
    p.speed = Math.max(48, Math.min(topSpeed, p.speed + (input.accelerate || p.boostTimer > 0 ? 52 : 28) * dt));
    if (p.spinoutTimer > 0) {
      p.speed = Math.max(44, p.speed - 12 * dt);
    }
    // Surface-local lane steering inside 360° vertical loop
    if (steerInput !== 0) {
      p.loopRelYaw = Math.max(-0.5, Math.min(0.5, p.loopRelYaw - steerInput * 1.45 * dt));
    } else {
      p.loopRelYaw *= Math.exp(-3.6 * dt);
    }

    const prevWrappedS = ((p.s % 1) + 1) % 1;
    const prevLap = Math.floor(p.s);
    const nextRawS = p.s + (p.speed * Math.cos(p.loopRelYaw) * dt) / trackLen;
    const nextWrappedS = ((nextRawS % 1) + 1) % 1;
    const lapDelta = nextWrappedS - prevWrappedS < -0.5 ? 1 : 0;
    const newLap = prevLap + lapDelta;
    p.s = newLap + nextWrappedS;

    // -R * sin(loopRelYaw) + T * cos(loopRelYaw) -> positive right movement when loopRelYaw < 0
    p.lateral -= p.speed * Math.sin(p.loopRelYaw) * dt;
    if (Math.abs(p.lateral) > TRACK_HALF_WIDTH) {
      const sign = Math.sign(p.lateral);
      p.lateral = sign * TRACK_HALF_WIDTH;
      // Reflect heading cleanly inward off the loop guardrail
      if (p.loopRelYaw * sign < 0) {
        p.loopRelYaw = -p.loopRelYaw * 0.45;
      } else {
        p.loopRelYaw *= 0.25;
      }
      p.speed = Math.max(48, p.speed * 0.94);
      if (p.wallBumpCooldown <= 0) {
        p.wallBumpCooldown = 0.35;
        state.events.push('wall_bump');
        if (isCjPlayer) {
          state.events.push('gta_bump');
        } else if (isSonicPlayer) {
          state.events.push('sonic_bump');
        }
      }
    }

    const afterPt = sampleTrackAt(p.s, state.trackId);
    p.x = afterPt.x + afterPt.rx * p.lateral;
    p.z = afterPt.z + afterPt.rz * p.lateral;
    const flatYaw = Math.atan2(afterPt.tx, afterPt.tz);
    p.yaw = normalizeAngle(flatYaw + p.loopRelYaw);
    p.vx = Math.sin(p.yaw) * p.speed;
    p.vz = Math.cos(p.yaw) * p.speed;

    if (newLap > prevLap && newLap < state.totalLaps && lapDelta > 0) {
      state.events.push('lap_complete');
      state.bannerText =
        state.rivals.length > 1
          ? 'FINAL LAP! PUSH TO THE FINISH!'
          : 'FINAL LAP! CATCH THAT AMBULANCE!';
      state.bannerTimer = 1.8;
    }
  } else {
    // Turning angular velocity (Note: in +Z forward, Y-up coordinates, right turn = decreasing yaw)
    const turnSpeedFactor = Math.min(1, Math.abs(p.speed) / 14);
    if (p.spinoutTimer > 0) {
      p.speed = Math.max(12, p.speed - 45 * dt);
    } else if (p.drifting) {
      // Mario Kart Drift Carve: locked base curve + modulate tight/wide with A/D!
      const driftTurnRate = p.driftDir * 1.15 + steerInput * 0.58;
      p.yaw = normalizeAngle(p.yaw - driftTurnRate * turnSpeedFactor * dt);
    } else if (steerInput !== 0) {
      const reverseSign = p.speed < -1 ? -1 : 1;
      const baseTurnRate = 1.65;
      p.yaw = normalizeAngle(
        p.yaw - steerInput * baseTurnRate * turnSpeedFactor * reverseSign * dt
      );
    }

    if (p.spinoutTimer <= 0) {
      if (p.boostTimer > 0 || p.starAuraTimer > 0) {
        p.speed += (topSpeed - p.speed) * Math.min(1, dt * 7);
      } else if (input.accelerate) {
        p.speed = Math.min(
          topSpeed,
          p.speed +
            (isSonicPlayer ? 47 : isCjPlayer ? 44 : isJohnnyPlayer ? 43 : 42) * dt
        );
      } else if (input.brake) {
        p.speed = Math.max(-18, p.speed - 52 * dt);
      } else {
        p.speed = Math.max(0, p.speed - 20 * dt);
      }
    }

    // Velocity Vector Integration with Grip vs Drift Slide!
    const desiredVx = Math.sin(p.yaw) * p.speed;
    const desiredVz = Math.cos(p.yaw) * p.speed;
    const grip = p.drifting ? 4.4 : 11.5;
    const gripBlend = Math.min(1, dt * grip);
    p.vx += (desiredVx - p.vx) * gripBlend;
    p.vz += (desiredVz - p.vz) * gripBlend;

    p.x += p.vx * dt;
    p.z += p.vz * dt;

    // Project player's new world (x, z) back onto track centerline (s, lateral)
    const prevWrappedS = ((p.s % 1) + 1) % 1;
    const prevLap = Math.floor(p.s);
    const proj = projectWorldToTrack(p.x, p.z, p.s, state.trackId);

    let lapDelta = 0;
    if (proj.wrappedS - prevWrappedS < -0.5) lapDelta = 1;
    else if (proj.wrappedS - prevWrappedS > 0.5) lapDelta = -1;

    const newLap = prevLap + lapDelta;
    p.s = newLap + proj.wrappedS;
    p.lateral = proj.lateral;
    p.loopRelYaw = Math.max(
      -0.5,
      Math.min(0.5, normalizeAngle(p.yaw - Math.atan2(proj.pt.tx, proj.pt.tz)))
    );

    if (newLap > prevLap && newLap < state.totalLaps && lapDelta > 0) {
      state.events.push('lap_complete');
      state.bannerText =
        state.rivals.length > 1
          ? 'FINAL LAP! PUSH TO THE FINISH!'
          : 'FINAL LAP! CATCH THAT AMBULANCE!';
      state.bannerTimer = 1.8;
    }

    // Guardrail Wall Collision & Smooth Deflection
    if (Math.abs(p.lateral) > TRACK_HALF_WIDTH) {
      const sign = p.lateral > 0 ? 1 : -1;
      p.lateral = sign * TRACK_HALF_WIDTH;
      p.x = proj.pt.x + proj.pt.rx * p.lateral;
      p.z = proj.pt.z + proj.pt.rz * p.lateral;

      // Reflect outward radial velocity cleanly along the guardrail + keep momentum
      const radialVel = p.vx * proj.pt.rx + p.vz * proj.pt.rz;
      if (radialVel * sign > 0) {
        p.vx -= proj.pt.rx * radialVel * 1.28;
        p.vz -= proj.pt.rz * radialVel * 1.28;
        p.speed *= 0.9;
      }

      // Gentle auto-align toward track tangent if nose hits wall steeply
      const roadYaw = Math.atan2(proj.pt.tx, proj.pt.tz);
      const diff = normalizeAngle(roadYaw - p.yaw);
      if (Math.abs(diff) > 0.35) {
        p.yaw = normalizeAngle(p.yaw + diff * Math.min(1, dt * 8));
      }

      if (p.wallBumpCooldown <= 0 && p.speed > 18) {
        p.wallBumpCooldown = 0.35;
        state.events.push('wall_bump');
        if (isCjPlayer) {
          state.events.push('gta_bump');
        } else if (isSonicPlayer) {
          state.events.push('sonic_bump');
        }
      }
    } else {
      // Prevent driving backwards completely into nowhere: gentle cap if >125deg wrong-way
      const roadYaw = Math.atan2(proj.pt.tx, proj.pt.tz);
      const angleOff = normalizeAngle(roadYaw - p.yaw);
      if (Math.abs(angleOff) > 2.15) {
        p.yaw = normalizeAngle(p.yaw + angleOff * Math.min(1, dt * 3.5));
      }
    }
  }

  // Helper to pick best rival target ahead (or closest overall)
  const pickTargetRival = (): KartRacerState => {
    const ahead = state.rivals
      .filter((r) => r.s >= p.s)
      .sort((a, c) => a.s - c.s);
    if (ahead.length > 0) return ahead[0];
    return [...state.rivals].sort(
      (a, c) => Math.abs(a.s - p.s) - Math.abs(c.s - p.s)
    )[0];
  };

  const spawnBigSmokeAkBullet = (shotOffsetIdx: number) => {
    const target = pickTargetRival();
    const muzzleLateral = Math.max(
      -TRACK_HALF_WIDTH,
      Math.min(TRACK_HALF_WIDTH, p.lateral + 0.48)
    );
    const forwardGap = Math.max(0.015, Math.abs(target.s - p.s));
    const travelSec = Math.max(0.18, (forwardGap * trackLen) / 145);
    const spreadJitter = ((shotOffsetIdx % 3) - 1) * 0.45;
    const rawLatVel =
      target.s > p.s && target.s - p.s < 0.22
        ? (target.lateral - muzzleLateral) / travelSec + spreadJitter
        : spreadJitter;
    const clampedLatVel = Math.max(-14, Math.min(14, rawLatVel));

    state.projectiles.push({
      id: state.nextProjectileId++,
      kind: 'ak47_bullet',
      owner: 'player',
      targetId: target.id,
      s: p.s + 0.009,
      lateral: muzzleLateral,
      speedS: 148 / trackLen,
      lateralVel: clampedLatVel,
      ttl: 1.55,
    });
    state.events.push('ak47_fire');
  };

  const spawnTailsPowerOrb = () => {
    if (state.rivals.length === 0) return;
    // Target the strictly nearest enemy by world-space distance (whether ahead, beside, or behind)
    let target = state.rivals[0];
    let bestDistSq = Infinity;
    for (const r of state.rivals) {
      const dx = r.x - p.x;
      const dz = r.z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        target = r;
      }
    }
    const wingLateral = Math.max(
      -TRACK_HALF_WIDTH,
      Math.min(TRACK_HALF_WIDTH, p.lateral + 1.85)
    );
    const dirSign = target.s >= p.s ? 1 : -1;
    state.projectiles.push({
      id: state.nextProjectileId++,
      kind: 'tails_energy_orb',
      owner: 'player',
      targetId: target.id,
      s: p.s + dirSign * 0.008,
      lateral: wingLateral,
      speedS: (dirSign * 132) / trackLen,
      lateralVel: 0,
      ttl: 4.0,
    });
    state.events.push('tails_power_throw');
  };

  const spawnJohnnyTuskNail = (spreadIdx: number) => {
    const { target, direction } = pickGyroSteelBallTarget(p, state.rivals);
    const spreadLat = ((spreadIdx % 3) - 1) * 0.42;
    const muzzleLateral = Math.max(
      -TRACK_HALF_WIDTH,
      Math.min(TRACK_HALF_WIDTH, p.lateral + spreadLat * 0.55)
    );
    state.projectiles.push({
      id: state.nextProjectileId++,
      kind: 'tusk_nail',
      owner: 'player',
      targetId: target?.id,
      s: p.s + direction * 0.009,
      lateral: muzzleLateral,
      speedS: (direction * 144) / trackLen,
      lateralVel: spreadLat * 2.2,
      ttl: 2.8,
    });
    state.events.push('tusk_nail_fire');
  };

  // ---------- PLAYER USE ITEM ----------
  if (input.useItem && p.heldItem) {
    const item = p.heldItem;
    p.heldItem = null;
    if (!isKartItemAllowedForDriver(p.driverId, item)) {
      // Strict genre isolation: drivers cannot activate items from other universes
    } else if (item === 'big_smoke_ak47') {
      // If pressed manually during draw, fire immediately while CJ keeps driving!
      p.smokeDrawTimer = 0;
      spawnBigSmokeAkBullet(0);
      p.akBurstShotsRemaining = Math.max(p.akBurstShotsRemaining - 1, 4);
      p.akBurstCooldown = 0.11;
      p.smokeFireTimer = 0.65;
      state.bannerText = 'BIG SMOKE: GROVE STREET AK-47!';
      state.bannerTimer = 1.25;
    } else if (item === 'big_smoke_molotov') {
      // Big Smoke tosses the lit Molotov backward behind the green lowrider!
      const behindRivals = state.rivals
        .filter((r) => r.s <= p.s)
        .sort((a, c) => c.s - a.s);
      const rearTarget = behindRivals[0];
      const throwLat = Math.max(
        -TRACK_HALF_WIDTH,
        Math.min(TRACK_HALF_WIDTH, p.lateral + 0.35)
      );
      const flightSec = 0.46;
      const rearGap = rearTarget ? p.s - rearTarget.s : 1;
      const aimLatVel =
        rearTarget && rearGap < 0.22
          ? Math.max(-10, Math.min(10, (rearTarget.lateral - throwLat) / flightSec))
          : 0;
      state.projectiles.push({
        id: state.nextProjectileId++,
        kind: 'molotov_bottle',
        owner: 'player',
        s: p.s - 0.009,
        lateral: throwLat,
        speedS: -54 / trackLen,
        lateralVel: aimLatVel,
        ttl: flightSec,
      });
      p.smokeMolotovThrowTimer = 0.72;
      state.events.push('molotov_throw');
      state.events.push('gta_action');
      state.bannerText = 'BIG SMOKE THREW A MOLOTOV!';
      state.bannerTimer = 1.25;
    } else if (item === 'tails_power_volley') {
      spawnTailsPowerOrb();
      p.tailsBurstShotsRemaining = 0;
      p.tailsCastTimer = 0.72;
      state.bannerText = 'TAILS THROWS POWER RING!';
      state.bannerTimer = 1.3;
    } else if (item === 'gyro_steel_ball') {
      const { target, direction } = pickGyroSteelBallTarget(p, state.rivals);
      if (target) {
        state.projectiles.push({
          id: state.nextProjectileId++,
          kind: 'gyro_steel_ball',
          owner: 'player',
          targetId: target.id,
          s: p.s + direction * 0.01,
          lateral: Math.max(
            -TRACK_HALF_WIDTH,
            Math.min(TRACK_HALF_WIDTH, p.lateral - 0.36)
          ),
          speedS: (direction * 124) / trackLen,
          lateralVel: 0,
          ttl: 4.5,
        });
      }
      p.gyroThrowTimer = 0.85;
      state.events.push('gyro_throw');
      state.bannerText =
        direction > 0
          ? 'GYRO: STEEL BALL THROW!'
          : 'GYRO: BACK-SPIN STEEL BALL!';
      state.bannerTimer = 1.3;
    } else if (item === 'johnny_tusk_nails') {
      // Johnny fires a 3-shot homing Tusk Nail barrage + brief Golden Spin surge!
      spawnJohnnyTuskNail(0);
      p.johnnyNailShotsRemaining = 2;
      p.johnnyNailCooldown = 0.13;
      p.johnnyNailTimer = 0.75;
      p.boostTimer = Math.max(p.boostTimer, 0.85);
      state.bannerText = 'JOHNNY: TUSK NAIL BARRAGE!';
      state.bannerTimer = 1.3;
    } else if (item === 'sonic_chaos_boost') {
      p.boostTimer = Math.max(p.boostTimer, 2.6);
      p.starAuraTimer = Math.max(p.starAuraTimer, 2.6);
      state.events.push('boost');
      state.events.push('sonic_emerald_boost');
      state.bannerText = 'SONIC: CHAOS EMERALD TURBO!';
      state.bannerTimer = 1.3;
    } else if (item === 'vicodin_turbo') {
      p.boostTimer = Math.max(p.boostTimer, 2.2);
      state.events.push('boost');
      state.bannerText = 'HOUSE: VICODIN OVERDRIVE!';
      state.bannerTimer = 1.2;
    } else if (item === 'steel_ball_aura') {
      p.starAuraTimer = Math.max(p.starAuraTimer, 4.2);
      p.boostTimer = Math.max(p.boostTimer, 1.5);
      state.events.push('boost');
      state.bannerText = 'GOLDEN SPIN SHIELD ACTIVE!';
      state.bannerTimer = 1.3;
    } else if (item === 'red_capsule') {
      const target = pickTargetRival();
      state.projectiles.push({
        id: state.nextProjectileId++,
        kind: 'red_capsule',
        owner: 'player',
        targetId: target.id,
        s: p.s + 0.008,
        lateral: p.lateral,
        speedS: 108 / trackLen,
        lateralVel: 0,
        ttl: 4.5,
      });
      state.events.push('item_throw');
      state.bannerText = 'HOMING CAPSULE FIRED!';
      state.bannerTimer = 1.0;
    } else if (item === 'lupus_banana') {
      const target = pickTargetRival();
      state.projectiles.push({
        id: state.nextProjectileId++,
        kind: 'lupus_banana',
        owner: 'player',
        targetId: target.id,
        s: p.s + (p.s < target.s ? 0.015 : -0.014),
        lateral: target.s > p.s ? target.lateral : p.lateral,
        speedS: p.s < target.s ? 82 / trackLen : 0,
        lateralVel: 0,
        ttl: 6.5,
      });
      state.events.push('item_throw');
      state.bannerText = 'LUPUS CHART TOSSED!';
      state.bannerTimer = 1.0;
    }
  }

  // Continue Big Smoke's automatic AK-47 draw-and-fire burst while CJ keeps steering
  if (p.akBurstShotsRemaining > 0 && p.akBurstCooldown <= 0 && p.smokeDrawTimer <= 0) {
    if (p.heldItem === 'big_smoke_ak47') {
      p.heldItem = null;
      state.bannerText = 'BIG SMOKE: GROVE STREET AK-47!';
      state.bannerTimer = 1.25;
    }
    const shotIdx = 5 - p.akBurstShotsRemaining;
    p.akBurstShotsRemaining -= 1;
    p.akBurstCooldown = 0.11;
    p.smokeFireTimer = Math.max(p.smokeFireTimer, 0.34);
    spawnBigSmokeAkBullet(shotIdx);
  }

  // Continue Johnny's 3-shot Tusk Nail Spin barrage
  if (p.johnnyNailShotsRemaining > 0 && p.johnnyNailCooldown <= 0) {
    const shotIdx = 3 - p.johnnyNailShotsRemaining;
    p.johnnyNailShotsRemaining -= 1;
    p.johnnyNailCooldown = 0.13;
    p.johnnyNailTimer = Math.max(p.johnnyNailTimer, 0.42);
    spawnJohnnyTuskNail(shotIdx);
  }

  // Continue Tails's wingman Power Ring follow-through if queued
  if (p.tailsBurstShotsRemaining > 0 && p.tailsBurstCooldown <= 0) {
    p.tailsBurstShotsRemaining -= 1;
    p.tailsBurstCooldown = 0.16;
    p.tailsCastTimer = Math.max(p.tailsCastTimer, 0.45);
    spawnTailsPowerOrb();
  }

  // ---------- RIVAL KART AI (BOWSER AMBULANCE + ANY ARCADE NPCs) ----------
  for (let ri = 0; ri < state.rivals.length; ri++) {
    const r = state.rivals[ri];
    const isBowser = r.driverId === 'bowser_koopa';
    const gap = p.s - r.s;
    let targetSpeed = isBowser ? 52.5 : 53.2 + Math.sin(state.elapsedTime * 0.55 + ri * 1.9) * 1.4;
    if (gap > 0.05) targetSpeed = isBowser ? 59.5 : 60.2;
    else if (gap < -0.09) targetSpeed = isBowser ? 46.5 : 47.4;

    if (r.spinoutTimer > 0) {
      r.speed = Math.max(12, r.speed - 44 * dt);
    } else {
      r.speed += (targetSpeed - r.speed) * Math.min(1, dt * 4);
    }

    const baseLane = isBowser
      ? Math.sin(state.elapsedTime * 0.92) * 6.2
      : Math.sin(state.elapsedTime * 0.78 + 2.2 + ri) * 5.8 - 1.5;
    const clampedLane = Math.max(
      -TRACK_HALF_WIDTH + 1.2,
      Math.min(TRACK_HALF_WIDTH - 1.2, baseLane)
    );
    r.lateral += (clampedLane - r.lateral) * Math.min(1, dt * 1.9);
    r.steerAngle = Math.max(-1, Math.min(1, (clampedLane - r.lateral) * 0.25));
    r.s += (r.speed * dt) / trackLen;
    placeKartAtSpline(r, r.s, r.lateral, state.trackId);
  }

  // Gentle rival-to-rival separation in world meters so NPCs don't stack directly on top of each other
  for (let i = 0; i < state.rivals.length; i++) {
    for (let j = i + 1; j < state.rivals.length; j++) {
      const rA = state.rivals[i];
      const rB = state.rivals[j];
      const rMeters = Math.abs(signedWrappedDeltaS(rA.s, rB.s)) * trackLen;
      if (rMeters < 4.2 && Math.abs(rA.lateral - rB.lateral) < 2.75) {
        const push = rA.lateral <= rB.lateral ? -1 : 1;
        rA.lateral = Math.max(-TRACK_HALF_WIDTH, Math.min(TRACK_HALF_WIDTH, rA.lateral + push * 0.6));
        rB.lateral = Math.max(-TRACK_HALF_WIDTH, Math.min(TRACK_HALF_WIDTH, rB.lateral - push * 0.6));
        placeKartAtSpline(rA, rA.s, rA.lateral, state.trackId);
        placeKartAtSpline(rB, rB.s, rB.lateral, state.trackId);
        if (
          (rA.driverId === 'cj_ps2' || rB.driverId === 'cj_ps2') &&
          rA.wallBumpCooldown <= 0 &&
          rB.wallBumpCooldown <= 0
        ) {
          rA.wallBumpCooldown = 0.5;
          rB.wallBumpCooldown = 0.5;
          state.events.push('gta_bump');
        }
        if (
          (rA.driverId === 'sonic_md' || rB.driverId === 'sonic_md') &&
          rA.wallBumpCooldown <= 0 &&
          rB.wallBumpCooldown <= 0
        ) {
          rA.wallBumpCooldown = 0.5;
          rB.wallBumpCooldown = 0.5;
          state.events.push('sonic_bump');
        }
      }
    }
  }

  // Koopa Troopa throws Green Shells backward from Dr. Bowser's Ambulance!
  state.bowserShellCooldown -= dt;
  if (state.bowserShellCooldown <= 0 && b.spinoutTimer <= 0) {
    state.bowserShellCooldown =
      3.1 + ((Math.floor(state.elapsedTime * 10) % 3) * 0.55);
    const playerBehind = b.s > p.s && b.s - p.s < 0.24;
    if (playerBehind) {
      const targetLat = p.lateral * 0.72 + b.lateral * 0.28;
      state.projectiles.push({
        id: state.nextProjectileId++,
        kind: 'koopa_green_shell',
        owner: 'bowser',
        s: b.s - 0.012,
        lateral: b.lateral,
        speedS: -36 / trackLen,
        lateralVel: (targetLat - b.lateral) * 0.78,
        ttl: 3.6,
      });
      state.events.push('koopa_throw');
      if (!state.bannerText) {
        state.bannerText = 'KOOPA TROOPA TOSSED A GREEN SHELL!';
        state.bannerTimer = 1.1;
      }
    }
  }

  // ---------- ITEM BOXES & BOOST PADS / RAMP DECK COLLISION (WORLD-METER ACCURATE) ----------
  const leadRivalS = state.rivals.reduce((maxS, r) => Math.max(maxS, r.s), b.s);
  for (const box of state.itemBoxes) {
    if (box.respawnTimer > 0) {
      box.respawnTimer = Math.max(0, box.respawnTimer - dt);
      continue;
    }
    const distMeters = Math.abs(signedWrappedDeltaS(p.s, box.s)) * trackLen;
    if (distMeters < 2.25 && Math.abs(p.lateral - box.lateral) < 1.95 && p.hopY < 2.3) {
      box.respawnTimer = 4.2;
      if (!p.heldItem) {
        const rolled = rollKartItemForDriver(
          p.driverId,
          p.s < leadRivalS,
          hasSteelBall,
          state.elapsedTime + box.s
        );
        if (rolled && isKartItemAllowedForDriver(p.driverId, rolled)) {
          p.heldItem = rolled;
          state.events.push('item_pickup');
          if (rolled === 'big_smoke_ak47') {
            // Big Smoke grabs the AK-47 from the ? block and automatically opens fire!
            p.smokeDrawTimer = 0.18;
            p.akBurstShotsRemaining = 5;
            p.akBurstCooldown = 0.18;
            state.bannerText = 'BIG SMOKE GRABBED THE AK-47!';
            state.bannerTimer = 1.25;
          }
        }
      }
    }
  }

  for (const pad of state.boostPads) {
    const signedMeters = signedWrappedDeltaS(p.s, pad.s) * trackLen;
    const latDiff = Math.abs(p.lateral - pad.lateral);
    if (pad.isRamp) {
      // Physical 7.2m jump ramp: climb the angled deck first, then launch off the crest!
      if (signedMeters >= -3.6 && signedMeters <= 3.8 && latDiff < 2.95) {
        if (p.boostTimer < 0.9) {
          p.boostTimer = 1.25;
          state.events.push('boost');
        }
        if (signedMeters < -0.35) {
          const rampProgress = Math.max(0, Math.min(1, (signedMeters + 3.6) / 3.25));
          const deckHeight = rampProgress * 1.02;
          if (p.hopY < deckHeight && p.hopVel <= 2.5) {
            p.hopY = deckHeight;
            p.hopVel = Math.max(p.hopVel, 0);
          }
        } else if (p.hopY <= 1.35 && p.hopVel <= 2.0) {
          p.hopY = Math.max(p.hopY, 1.05);
          p.hopVel = 12.8;
          state.events.push('ramp_jump');
          if (isCjPlayer) {
            state.events.push('gta_action');
          } else if (isSonicPlayer) {
            state.events.push('sonic_action');
          }
          state.bannerText =
            state.trackId === 'green_hill_zone'
              ? 'GREEN HILL SPRING JUMP!'
              : 'SKY-BRIDGE TURBO JUMP!';
          state.bannerTimer = 1.1;
        }
      }
    } else if (Math.abs(signedMeters) < 3.4 && latDiff < 2.3 && p.hopY < 1.2) {
      if (p.boostTimer < 0.9) {
        p.boostTimer = 1.25;
        state.events.push('boost');
        if (isCjPlayer) {
          state.events.push('gta_action');
        }
      }
    }
  }

  // Vertical Hop / Jump Gravity Simulation (runs after hop/ramp impulses for immediate lift)
  if (p.hopY > 0 || p.hopVel !== 0) {
    p.hopY += p.hopVel * dt;
    p.hopVel -= 32 * dt;
    if (p.hopY <= 0) {
      p.hopY = 0;
      p.hopVel = 0;
    }
  }

  // ---------- PROJECTILES & COLLISIONS ----------
  const detonateMolotovAt = (blastS: number, blastLat: number) => {
    state.projectiles.push({
      id: state.nextProjectileId++,
      kind: 'molotov_fire_blast',
      owner: 'player',
      s: blastS,
      lateral: blastLat,
      speedS: 0,
      lateralVel: 0,
      ttl: 0.95,
    });
    state.events.push('molotov_explode');
    let blastedAny = false;
    for (const r of state.rivals) {
      const blastMeters = Math.abs(signedWrappedDeltaS(r.s, blastS)) * trackLen;
      if (blastMeters < 22 && Math.abs(r.lateral - blastLat) < 6.8) {
        r.spinoutTimer = Math.max(r.spinoutTimer, 1.95);
        state.shellsHitRival += 1;
        state.events.push('hit_bowser');
        if (r.driverId === 'cj_ps2') {
          state.events.push('gta_crash_scream');
        } else if (r.driverId === 'sonic_md') {
          state.events.push('sonic_crash_scream');
        }
        blastedAny = true;
      }
    }
    if (blastedAny) {
      state.bannerText = 'MOLOTOV EXPLOSION! RIVALS SPUN OUT!';
      state.bannerTimer = 1.35;
    }
  };

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const item = state.projectiles[i];
    item.ttl -= dt;

    if (item.kind === 'molotov_fire_blast') {
      if (item.ttl <= 0) {
        state.projectiles.splice(i, 1);
        continue;
      }
      for (const r of state.rivals) {
        const fireMeters = Math.abs(signedWrappedDeltaS(r.s, item.s)) * trackLen;
        if (
          r.spinoutTimer <= 0.2 &&
          fireMeters < 15 &&
          Math.abs(r.lateral - item.lateral) < 5.0
        ) {
          r.spinoutTimer = 1.65;
          state.shellsHitRival += 1;
          state.events.push('hit_bowser');
          if (r.driverId === 'cj_ps2') {
            state.events.push('gta_crash_scream');
          } else if (r.driverId === 'sonic_md') {
            state.events.push('sonic_crash_scream');
          }
          const label = getKartDriverDisplayName(r.driverId, hasSteelBall).toUpperCase();
          state.bannerText = `${label} HIT THE MOLOTOV FIRE!`;
          state.bannerTimer = 1.2;
        }
      }
      continue;
    }

    if (
      (item.kind === 'red_capsule' ||
        item.kind === 'tails_energy_orb' ||
        item.kind === 'gyro_steel_ball' ||
        item.kind === 'tusk_nail') &&
      item.owner === 'player'
    ) {
      const targetRival =
        state.rivals.find((r) => r.id === item.targetId) ?? b;
      if (
        item.kind === 'tails_energy_orb' ||
        item.kind === 'gyro_steel_ball' ||
        item.kind === 'tusk_nail'
      ) {
        const dsToTarget = targetRival.s - item.s;
        const speedMag =
          item.kind === 'tusk_nail'
            ? 144
            : item.kind === 'tails_energy_orb'
            ? 132
            : 124;
        const maxStepS = (speedMag / trackLen) * dt;
        item.s +=
          Math.abs(dsToTarget) <= maxStepS
            ? dsToTarget
            : Math.sign(dsToTarget || Math.sign(item.speedS) || 1) * maxStepS;
      } else {
        item.s += item.speedS * dt;
      }
      const trackRate =
        item.kind === 'tusk_nail'
          ? 7.8
          : item.kind === 'tails_energy_orb'
          ? 8.2
          : item.kind === 'gyro_steel_ball'
          ? 7.5
          : 5.0;
      item.lateral +=
        (targetRival.lateral - item.lateral) * Math.min(1, dt * trackRate);
    } else {
      item.s += item.speedS * dt;
      item.lateral += item.lateralVel * dt;
      if (item.lateral < -TRACK_HALF_WIDTH || item.lateral > TRACK_HALF_WIDTH) {
        item.lateral = Math.max(
          -TRACK_HALF_WIDTH,
          Math.min(TRACK_HALF_WIDTH, item.lateral)
        );
        item.lateralVel *= -0.9;
      }
    }

    if (item.ttl <= 0) {
      if (item.kind === 'molotov_bottle') {
        const blastS = item.s;
        const blastLat = item.lateral;
        state.projectiles.splice(i, 1);
        detonateMolotovAt(blastS, blastLat);
        continue;
      }
      state.projectiles.splice(i, 1);
      continue;
    }

    if (item.owner === 'player') {
      let hitRival: KartRacerState | null = null;
      for (const r of state.rivals) {
        const projMeters = Math.abs(signedWrappedDeltaS(item.s, r.s)) * trackLen;
        if (projMeters < 7.5 && Math.abs(item.lateral - r.lateral) < 2.65) {
          hitRival = r;
          break;
        }
      }
      if (hitRival) {
        if (item.kind === 'molotov_bottle') {
          const blastS = item.s;
          const blastLat = item.lateral;
          state.projectiles.splice(i, 1);
          detonateMolotovAt(blastS, blastLat);
          continue;
        }
        hitRival.spinoutTimer =
          item.kind === 'gyro_steel_ball'
            ? 1.85
            : item.kind === 'tusk_nail'
            ? 1.45
            : 1.8;
        state.shellsHitRival += 1;
        state.events.push('hit_bowser');
        if (hitRival.driverId === 'cj_ps2') {
          state.events.push('gta_crash_scream');
        } else if (hitRival.driverId === 'sonic_md') {
          state.events.push('sonic_crash_scream');
        } else if (isCjPlayer && item.kind === 'ak47_bullet') {
          state.events.push('gta_action');
        } else if (item.kind === 'tails_energy_orb') {
          state.events.push('sonic_power_hit');
        }
        const label = getKartDriverDisplayName(hitRival.driverId, hasSteelBall).toUpperCase();
        state.bannerText =
          item.kind === 'ak47_bullet'
            ? `BIG SMOKE BLASTED ${label}!`
            : item.kind === 'tails_energy_orb'
            ? `TAILS POWER RING HIT ${label}!`
            : item.kind === 'gyro_steel_ball'
            ? `GYRO STEEL BALL NAILED ${label}!`
            : item.kind === 'tusk_nail'
            ? `TUSK ACT NAILED ${label}!`
            : `DIRECT HIT ON ${label}!`;
        state.bannerTimer = 1.3;
        state.projectiles.splice(i, 1);
        continue;
      }
    } else {
      const shellPlayerMeters = Math.abs(signedWrappedDeltaS(item.s, p.s)) * trackLen;
      if (shellPlayerMeters < 4.5 && Math.abs(item.lateral - p.lateral) < 2.05 && p.hopY < 1.3) {
        if (p.starAuraTimer > 0) {
          state.projectiles.splice(i, 1);
          continue;
        }
        p.spinoutTimer = 1.05;
        state.events.push('hit_player');
        if (isCjPlayer) {
          state.events.push('gta_crash_scream');
        } else if (isSonicPlayer) {
          state.events.push('sonic_crash_scream');
        }
        state.bannerText = 'HIT BY KOOPA’S GREEN SHELL!';
        state.bannerTimer = 1.1;
        state.projectiles.splice(i, 1);
        continue;
      }

      // Koopa's green shells can also nail non-Bowser NPC rivals (like NPC CJ & Big Smoke!)
      let hitNonBowserRival: KartRacerState | null = null;
      for (const r of state.rivals) {
        if (r.driverId === 'bowser_koopa' || r.spinoutTimer > 0) continue;
        const shellRivalMeters = Math.abs(signedWrappedDeltaS(item.s, r.s)) * trackLen;
        if (shellRivalMeters < 4.5 && Math.abs(item.lateral - r.lateral) < 2.15) {
          hitNonBowserRival = r;
          break;
        }
      }
      if (hitNonBowserRival) {
        hitNonBowserRival.spinoutTimer = 1.25;
        if (hitNonBowserRival.driverId === 'cj_ps2') {
          state.events.push('gta_crash_scream');
        } else if (hitNonBowserRival.driverId === 'sonic_md') {
          state.events.push('sonic_crash_scream');
        }
        state.projectiles.splice(i, 1);
        continue;
      }
    }
  }

  // Kart-to-Kart Bump (3D world distance + meter hitbox + vertical jump clearance)
  const playerPosPt = sampleTrackAt(p.s, state.trackId);
  const p3x = playerPosPt.x + playerPosPt.rx * p.lateral + playerPosPt.ux * p.hopY;
  const p3y = playerPosPt.y + playerPosPt.ry * p.lateral + playerPosPt.uy * p.hopY;
  const p3z = playerPosPt.z + playerPosPt.rz * p.lateral + playerPosPt.uz * p.hopY;
  for (const r of state.rivals) {
    const kartMeters = Math.abs(signedWrappedDeltaS(p.s, r.s)) * trackLen;
    if (kartMeters >= 3.8 || Math.abs(p.lateral - r.lateral) >= 2.45 || p.hopY >= 1.85) {
      continue;
    }
    const rPosPt = sampleTrackAt(r.s, state.trackId);
    const r3x = rPosPt.x + rPosPt.rx * r.lateral + rPosPt.ux * r.hopY;
    const r3y = rPosPt.y + rPosPt.ry * r.lateral + rPosPt.uy * r.hopY;
    const r3z = rPosPt.z + rPosPt.rz * r.lateral + rPosPt.uz * r.hopY;
    if (Math.hypot(p3x - r3x, p3y - r3y, p3z - r3z) >= 4.2) {
      continue;
    }

    if (p.starAuraTimer > 0 && r.spinoutTimer <= 0) {
      r.spinoutTimer = 1.6;
      state.shellsHitRival += 1;
      state.events.push('hit_bowser');
      if (r.driverId === 'cj_ps2') {
        state.events.push('gta_crash_scream');
      } else if (r.driverId === 'sonic_md') {
        state.events.push('sonic_crash_scream');
      } else if (isSonicPlayer) {
        state.events.push('sonic_action');
      }
      const label = getKartDriverDisplayName(r.driverId, hasSteelBall).toUpperCase();
      state.bannerText = `${
        isSonicPlayer
          ? 'SPEED STAR'
          : isCjPlayer
          ? 'LOWRIDER'
          : isJohnnyPlayer
          ? 'WHEELCHAIR'
          : 'GOLDEN SPIN'
      } RAMMED ${label}!`;
      state.bannerTimer = 1.2;
    } else {
      const push = p.lateral < r.lateral ? -1 : 1;
      const newLat = Math.max(
        -TRACK_HALF_WIDTH,
        Math.min(TRACK_HALF_WIDTH, p.lateral + push * 0.95)
      );
      p.lateral = newLat;
      p.x = playerPosPt.x + playerPosPt.rx * newLat;
      p.z = playerPosPt.z + playerPosPt.rz * newLat;
      if (playerPosPt.isLoop) {
        p.loopRelYaw = Math.max(-0.45, Math.min(0.45, p.loopRelYaw - push * 0.14));
      } else {
        p.vx += playerPosPt.rx * push * 8.5;
        p.vz += playerPosPt.rz * push * 8.5;
      }
      r.lateral = Math.max(
        -TRACK_HALF_WIDTH,
        Math.min(TRACK_HALF_WIDTH, r.lateral - push * 0.85)
      );
      placeKartAtSpline(r, r.s, r.lateral, state.trackId);
      if (p.wallBumpCooldown <= 0) {
        p.wallBumpCooldown = 0.35;
        state.events.push('wall_bump');
        if (isCjPlayer || r.driverId === 'cj_ps2') {
          state.events.push('gta_bump');
        }
        if (isSonicPlayer || r.driverId === 'sonic_md') {
          state.events.push('sonic_bump');
        }
      }
    }
  }

  // ---------- CHECK FINISH LINE ----------
  const standings = getKartStandings(state);
  if (standings[0].s >= state.totalLaps) {
    state.phase = 'finished';
    const top = standings[0];
    state.winnerDriverId = top.driverId;
    if (top.id === 'player') {
      state.winner = 'player';
      state.events.push('finish_win');
      if (isSonicPlayer) {
        state.events.push('sonic_win');
      }
      state.bannerText = isSonicPlayer
        ? '1ST PLACE! SONIC & TAILS RULE THE TRACK!'
        : isCjPlayer
        ? '1ST PLACE! GROVE STREET TAKES THE CROWN!'
        : isJohnnyPlayer
        ? '1ST PLACE! JOHNNY & GYRO WON THE RUN!'
        : '1ST PLACE! JULIA & HOUSE CAUGHT BOWSER!';
    } else {
      state.winner = 'bowser';
      state.events.push('finish_lose');
      const rank = standings.findIndex((r) => r.id === 'player') + 1;
      const ord = formatKartOrdinal(rank);
      const winName = getKartDriverDisplayName(top.driverId, hasSteelBall).toUpperCase();
      state.bannerText = `${ord} PLACE! ${winName} CROSSED FIRST!`;
    }
    state.bannerTimer = 4.0;
  }

  return state;
}
