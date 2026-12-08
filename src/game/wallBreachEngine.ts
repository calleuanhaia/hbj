import { STANDS } from './combatEngine';
import { StandDefinition, StandId } from './types';

export type WallMaterial = 'glass' | 'stone';

export type WallBreachMechanic =
  | 'click_rush'
  | 'magician_heat'
  | 'chariot_draw'
  | 'steel_ball'
  | 'trex_transform'
  | 'zipper_drag'
  | 'tusk_nails'
  | 'd4c_dimension';

export interface WallImpactStamp {
  id: number;
  xPct: number;
  yPct: number;
  label: string;
  rotationDeg: number;
  variant: 'punch' | 'crack' | 'flame' | 'slash' | 'spin' | 'chomp' | 'nail' | 'zip' | 'dimension';
}

export interface ChariotPoint {
  xPct: number;
  yPct: number;
}

export interface ChariotSlashStroke {
  id: number;
  points: ChariotPoint[];
}

export interface WallTargetNode {
  id: number;
  xPct: number;
  yPct: number;
  radiusPct: number;
}

export interface WallBreachState {
  material: WallMaterial;
  standId: StandId;
  stand: StandDefinition;
  mechanic: WallBreachMechanic;
  completed: boolean;

  // Shared wall durability (0 -> broken for punch/steel_ball/nails/trex)
  integrity: number;
  maxIntegrity: number;
  hitsCount: number;
  stamps: WallImpactStamp[];
  nextStampId: number;
  statusBanner: string;

  // Magician's Red: timing needle + heat meter
  heat: number; // 0..100
  cursorPos: number; // 0..100
  cursorDir: 1 | -1;
  cursorSpeed: number; // units per second
  greenZoneStart: number;
  greenZoneEnd: number;
  heatGainPerHit: number;
  heatLossPerMiss: number;

  // Silver Chariot: freehand drawing from start -> connect back to start
  chariotStrokes: ChariotSlashStroke[];
  chariotOrigin: ChariotPoint | null;
  chariotReadyToConnect: boolean;
  chariotConnectRadius: number;
  nextStrokeId: number;
  chariotStrokeLength: number;
  chariotRequiredLength: number;
  chariotVisitedSectors: number[]; // indices 0..totalSectors-1
  chariotTotalSectors: number;
  chariotRequiredSectors: number;

  // Ball Breaker / Mandom: Steel Ball spin throws
  steelBallThrows: number;
  steelBallSpinCharge: number; // 0..100
  steelBallTarget: WallTargetNode;

  // Scary Monsters: Dr. House -> T-Rex mutation + stomps
  trexMutationProgress: number; // 0..trexMutationMax
  trexMutationMax: number;
  trexStage: 0 | 1 | 2 | 3; // 0 Human House, 1 Claws, 2 Half-Dino, 3 Full T-Rex
  trexChompsNeeded: number;
  trexChompsDone: number;

  // Sticky Fingers: throw zipper, drag pull handle 0 -> 100
  zipperPlaced: boolean;
  zipperProgress: number; // 0..100
  zipperSnagCleared: boolean;

  // Tusk (Act 1-3): spinning nail ammo + weak spot targets
  nailsInClip: number;
  maxNailsInClip: number;
  nailTarget: WallTargetNode;

  // D4C / D4C Love Train: parallel universe traversal across wall
  d4cUniverse: 'original' | 'parallel';
  d4cPlayerX: number; // 0..100
  d4cWallStartX: number;
  d4cWallEndX: number;
  d4cGoalX: number;
  d4cDimensionTimer: number; // seconds left when in parallel universe (stone pressure)
  d4cDimensionMaxTimer: number;
}

export interface WallMechanicMeta {
  title: string;
  instruction: string;
  controlHint: string;
  victoryCry: string;
}

export function getWallBreachMechanic(standId: StandId): WallBreachMechanic {
  switch (standId) {
    case 'star_platinum':
    case 'tusk_act_4':
    case 'crazy_diamond':
    case 'gold_experience':
    case 'gold_experience_requiem':
    case 'the_world_sbr':
      return 'click_rush';
    case 'magicians_red':
      return 'magician_heat';
    case 'silver_chariot':
      return 'chariot_draw';
    case 'ball_breaker':
    case 'mandom':
      return 'steel_ball';
    case 'scary_monsters':
      return 'trex_transform';
    case 'sticky_fingers':
      return 'zipper_drag';
    case 'tusk':
      return 'tusk_nails';
    case 'd4c':
    case 'd4c_love_train':
      return 'd4c_dimension';
  }
}

export function getStandDefinition(standId: StandId): StandDefinition {
  return STANDS.find((s) => s.id === standId) ?? STANDS[0];
}

export function getWallMechanicMeta(
  mechanic: WallBreachMechanic,
  material: WallMaterial,
  standId: StandId
): WallMechanicMeta {
  const stand = getStandDefinition(standId);
  const barrierLabel = material === 'glass' ? 'Glass Barrier' : 'Ancient Stone Wall';

  switch (mechanic) {
    case 'click_rush':
      return {
        title: `${stand.name} · Stand Rush!`,
        instruction:
          material === 'glass'
            ? 'Click directly on the tempered hospital glass to unleash a Stand punch barrage until it shatters!'
            : 'Pound the dense stone wall with relentless mouse clicks! Watch cracks spread with every Stand impact!',
        controlHint: 'Click / Tap Wall Rapidly (or press Space)',
        victoryCry: `${stand.battleCry} ${barrierLabel.toUpperCase()} SHATTERED!`,
      };
    case 'magician_heat':
      return {
        title: "Magician's Red · Thermal Meltdown",
        instruction:
          material === 'glass'
            ? 'Strike IGNITE whenever the gauge needle crosses the GREEN flame zone to superheat and melt the glass!'
            : 'Stone absorbs massive heat! Time your clicks tightly inside the GREEN zone to push the Heat Gauge to 100% and melt the rock!',
        controlHint: 'Click IGNITE / Press Space inside the GREEN Zone',
        victoryCry: `CROSSFIRE HURRICANE! ${barrierLabel.toUpperCase()} MELTED!`,
      };
    case 'chariot_draw':
      return {
        title: 'Silver Chariot · Connected Rapier Cut',
        instruction:
          material === 'glass'
            ? 'Hold and draw around the barrier in one continuous stroke, then connect the tip right back to the START dot to slice it open!'
            : 'Carve one wide continuous blade circuit around the stone wall and connect back to the glowing START dot to sever the slab!',
        controlHint: 'Draw Loop & Connect Back to START Dot',
        victoryCry: `HORA HORA HORA! ${barrierLabel.toUpperCase()} SLICED CLEAN!`,
      };
    case 'steel_ball':
      return {
        title: `${stand.name} · Golden Spin Steel Ball`,
        instruction:
          standId === 'mandom'
            ? 'No Stand rush needed — click the Steel Ball targets on the wall to hurl Gyro’s Steel Ball & rewind 6 seconds into a shattering strike!'
            : 'Without a close-range punch barrage, channel the Golden Rectangle through your Steel Ball and smash every glowing fracture!',
        controlHint: 'Click Glowing Targets (or Wall) to Throw Steel Ball',
        victoryCry:
          standId === 'mandom'
            ? 'WELCOME TO THE TRUE MAN’S WORLD! STEEL BALL BREAKTHROUGH!'
            : 'NYO-HO!! GOLDEN SPIN SHATTERED THE BARRIER!',
      };
    case 'trex_transform':
      return {
        title: 'Scary Monsters · House-Saurus Rampage',
        instruction:
          material === 'glass'
            ? 'Inject Scary Monsters evolution to transform Dr. House into a colossal T-Rex, then chomp straight through the glass!'
            : 'Build full Jurassic biomass to turn Dr. House into a gigantic T-Rex, then deliver colossal dino tail & jaw smashes to crush the stone!',
        controlHint: 'Click MUTATE to Transform -> Click Wall to T-REX SMASH!',
        victoryCry: 'USHAAAA!! T-REX HOUSE CRUSHED THE WAY OPEN!',
      };
    case 'zipper_drag':
      return {
        title: 'Sticky Fingers · Zipper Passage',
        instruction:
          material === 'glass'
            ? 'Throw a Stand zipper onto the glass and pull the handle down to unzip an open doorway!'
            : 'Slap Sticky Fingers’ Stand zipper onto the wall, then pull the handle all the way down to unzip the passage open!',
        controlHint: '1) Click Wall to Throw Zipper -> 2) Pull Handle to Open Passage',
        victoryCry: 'ARI ARI ARI! ARRIVEDERCI!!',
      };
    case 'tusk_nails':
      return {
        title: 'Tusk (Act 1–3) · Spinning Nail Volley',
        instruction:
          material === 'glass'
            ? 'Click on the glass (hit the pink Spin bullseyes for 2× damage!) to fire spinning finger-nail bullets until it shatters!'
            : 'Stone takes serious Spin firepower! Shoot spinning nails into the bullseyes and click REGROW NAILS whenever your clip runs empty!',
        controlHint: 'Click Wall / Bullseye to Fire Nails · [R] or Button to Regrow',
        victoryCry: 'CHUMIMIN!! SPINNING NAILS BROKE THROUGH!',
      };
    case 'd4c_dimension':
      return {
        title: `${stand.name} · Parallel Universe Shift`,
        instruction:
          material === 'glass'
            ? 'This wall has no door — flip into a Parallel Universe with the flag, walk straight through the ghosted glass, and return on the other side!'
            : 'Shift into a Parallel Universe before the stone anchors pull you back! Sprint across the ghosted wall and return to our universe on the far right!',
        controlHint: 'Shift Dimension -> Walk Right [D / ArrowRight / Hold Button] -> Return',
        victoryCry: 'DOJYAAN~!! RETURNED SAFELY ON THE OTHER SIDE!',
      };
  }
}

export function createTargetNode(
  id: number,
  material: WallMaterial,
  rng: () => number = Math.random
): WallTargetNode {
  const xPct = 22 + Math.round(rng() * 56); // 22..78
  const yPct = 24 + Math.round(rng() * 52); // 24..76
  return {
    id,
    xPct,
    yPct,
    radiusPct: material === 'glass' ? 14 : 11,
  };
}

export function createWallBreachState(
  material: WallMaterial,
  standId: StandId
): WallBreachState {
  const mechanic = getWallBreachMechanic(standId);
  const stand = getStandDefinition(standId);
  const isGlass = material === 'glass';

  const maxIntegrity =
    mechanic === 'click_rush'
      ? isGlass
        ? 10000
        : 50000
      : mechanic === 'steel_ball'
        ? isGlass
          ? 3000
          : 9000
        : mechanic === 'tusk_nails'
          ? isGlass
            ? 2400
            : 8400
          : mechanic === 'trex_transform'
            ? isGlass
              ? 5000
              : 15000
            : 0;

  return {
    material,
    standId,
    stand,
    mechanic,
    completed: false,

    integrity: maxIntegrity,
    maxIntegrity,
    hitsCount: 0,
    stamps: [],
    nextStampId: 1,
    statusBanner: isGlass
      ? 'A solid pane of tempered hospital glass blocks the exit!'
      : 'An impenetrable slab of ancient stone seals the corridor!',

    heat: 0,
    cursorPos: 15,
    cursorDir: 1,
    cursorSpeed: isGlass ? 72 : 108,
    greenZoneStart: isGlass ? 33 : 41,
    greenZoneEnd: isGlass ? 67 : 59,
    heatGainPerHit: isGlass ? 34 : 19,
    heatLossPerMiss: isGlass ? 6 : 11,

    chariotStrokes: [],
    chariotOrigin: null,
    chariotReadyToConnect: false,
    chariotConnectRadius: isGlass ? 13 : 10,
    nextStrokeId: 1,
    chariotStrokeLength: 0,
    chariotRequiredLength: isGlass ? 95 : 155,
    chariotVisitedSectors: [],
    chariotTotalSectors: isGlass ? 8 : 12,
    chariotRequiredSectors: isGlass ? 5 : 8,

    steelBallThrows: 0,
    steelBallSpinCharge: 0,
    steelBallTarget: { id: 1, xPct: 50, yPct: 48, radiusPct: isGlass ? 15 : 12 },

    trexMutationProgress: 0,
    trexMutationMax: isGlass ? 3 : 5,
    trexStage: 0,
    trexChompsNeeded: isGlass ? 1 : 3,
    trexChompsDone: 0,

    zipperPlaced: false,
    zipperProgress: 0,
    zipperSnagCleared: isGlass,

    nailsInClip: 10,
    maxNailsInClip: 10,
    nailTarget: { id: 1, xPct: 54, yPct: 46, radiusPct: isGlass ? 14 : 11 },

    d4cUniverse: 'original',
    d4cPlayerX: 14,
    d4cWallStartX: isGlass ? 44 : 40,
    d4cWallEndX: isGlass ? 56 : 60,
    d4cGoalX: 80,
    d4cDimensionTimer: isGlass ? 12 : 6.5,
    d4cDimensionMaxTimer: isGlass ? 12 : 6.5,
  };
}

function appendStamp(
  state: WallBreachState,
  xPct: number,
  yPct: number,
  label: string,
  variant: WallImpactStamp['variant']
): Pick<WallBreachState, 'stamps' | 'nextStampId'> {
  const rotationDeg = ((state.nextStampId * 37) % 26) - 13;
  const stamp: WallImpactStamp = {
    id: state.nextStampId,
    xPct: Math.max(8, Math.min(92, xPct)),
    yPct: Math.max(10, Math.min(90, yPct)),
    label,
    rotationDeg,
    variant,
  };
  return {
    stamps: [...state.stamps.slice(-17), stamp],
    nextStampId: state.nextStampId + 1,
  };
}

// 1. Click Rush (Star Platinum, Tusk Act 4, Crazy Diamond, GE, GER, THE WORLD High Voltage)
export function applyClickRushHit(
  state: WallBreachState,
  xPct = 50,
  yPct = 50
): WallBreachState {
  if (state.completed || state.mechanic !== 'click_rush') return state;

  const isTopBrawler =
    state.standId === 'gold_experience_requiem' ||
    state.standId === 'tusk_act_4' ||
    state.standId === 'star_platinum' ||
    state.standId === 'the_world_sbr';

  const centerDist = Math.hypot(xPct - 50, yPct - 50);
  const sweetSpot = centerDist <= 22;

  const baseDamage =
    state.material === 'glass'
      ? isTopBrawler
        ? 520
        : 460
      : isTopBrawler
        ? 960
        : 860;

  const rushMomentum =
    state.material === 'stone' && state.hitsCount >= 25
      ? 160
      : state.material === 'stone' && state.hitsCount >= 12
        ? 80
        : 0;

  const sweetBonus = sweetSpot ? (state.material === 'glass' ? 60 : 210) : 0;
  const damage = baseDamage + sweetBonus + rushMomentum;
  const nextIntegrity = Math.max(0, state.integrity - damage);
  const broken = nextIntegrity === 0;

  const cryToken =
    state.standId === 'star_platinum' || state.standId === 'tusk_act_4'
      ? 'ORA!!'
      : state.standId === 'crazy_diamond'
        ? 'DORA!'
        : state.standId === 'the_world_sbr'
          ? 'WRYYY!'
          : state.standId === 'gold_experience_requiem'
            ? 'ZERO!'
            : 'MUDA!';

  const dmgFormatted = damage.toLocaleString('en-US');
  const stampInfo = appendStamp(
    state,
    xPct,
    yPct,
    sweetSpot && state.material === 'stone'
      ? `${cryToken} -${dmgFormatted}`
      : `${cryToken} -${dmgFormatted}`,
    'punch'
  );

  const nextHits = state.hitsCount + 1;
  return {
    ...state,
    ...stampInfo,
    integrity: nextIntegrity,
    hitsCount: nextHits,
    completed: broken,
    statusBanner: broken
      ? getWallMechanicMeta('click_rush', state.material, state.standId).victoryCry
      : `${nextHits}-HIT RUSH! ${cryToken} (${nextIntegrity.toLocaleString('en-US')} / ${state.maxIntegrity.toLocaleString('en-US')} left)`,
  };
}

// 2. Magician's Red: Heat gauge & timing bar
export function stepMagicianHeatTick(
  state: WallBreachState,
  dtSec: number
): WallBreachState {
  if (state.completed || state.mechanic !== 'magician_heat') return state;
  const safeDt = Math.max(0, Math.min(0.1, dtSec));
  let pos = state.cursorPos + state.cursorDir * state.cursorSpeed * safeDt;
  let dir = state.cursorDir;

  if (pos >= 100) {
    pos = 100 - (pos - 100);
    dir = -1;
  } else if (pos <= 0) {
    pos = -pos;
    dir = 1;
  }

  return {
    ...state,
    cursorPos: Math.max(0, Math.min(100, pos)),
    cursorDir: dir,
  };
}

export function triggerMagicianPulse(state: WallBreachState): WallBreachState {
  if (state.completed || state.mechanic !== 'magician_heat') return state;
  const inGreen =
    state.cursorPos >= state.greenZoneStart &&
    state.cursorPos <= state.greenZoneEnd;

  const nextHeat = inGreen
    ? Math.min(100, state.heat + state.heatGainPerHit)
    : Math.max(0, state.heat - state.heatLossPerMiss);
  const melted = nextHeat >= 100;

  const stampInfo = appendStamp(
    state,
    30 + ((state.nextStampId * 19) % 42),
    28 + ((state.nextStampId * 23) % 44),
    inGreen ? 'CROSSFIRE!' : 'COOLING...',
    'flame'
  );

  return {
    ...state,
    ...stampInfo,
    heat: nextHeat,
    integrity: Math.max(0, Math.round(state.maxIntegrity * (1 - nextHeat / 100))),
    hitsCount: state.hitsCount + 1,
    completed: melted,
    statusBanner: melted
      ? getWallMechanicMeta('magician_heat', state.material, state.standId).victoryCry
      : inGreen
        ? `Direct Green Zone Flame! Heat rose to ${nextHeat}%!`
        : `Missed the green zone! Barrier cooled to ${nextHeat}%.`,
  };
}

// 3. Silver Chariot: Freehand sword slash drawing from start -> connect back to start (NO wall HP)
export function startChariotStroke(
  state: WallBreachState,
  point: ChariotPoint
): WallBreachState {
  if (state.completed || state.mechanic !== 'chariot_draw') return state;
  const clamped = {
    xPct: Math.max(2, Math.min(98, point.xPct)),
    yPct: Math.max(2, Math.min(98, point.yPct)),
  };
  const newStroke: ChariotSlashStroke = {
    id: state.nextStrokeId,
    points: [clamped],
  };
  return {
    ...state,
    chariotStrokes: [newStroke],
    chariotOrigin: clamped,
    chariotReadyToConnect: false,
    chariotStrokeLength: 0,
    chariotVisitedSectors: [],
    nextStrokeId: state.nextStrokeId + 1,
    statusBanner:
      'Keep holding! Draw your sword path around the wall and connect back to the START dot!',
  };
}

export function extendChariotStroke(
  state: WallBreachState,
  point: ChariotPoint
): WallBreachState {
  if (
    state.completed ||
    state.mechanic !== 'chariot_draw' ||
    state.chariotStrokes.length === 0 ||
    !state.chariotOrigin
  ) {
    return state;
  }

  const clamped = {
    xPct: Math.max(2, Math.min(98, point.xPct)),
    yPct: Math.max(2, Math.min(98, point.yPct)),
  };
  const lastStroke = state.chariotStrokes[state.chariotStrokes.length - 1];
  const prevPt = lastStroke.points[lastStroke.points.length - 1];
  const segLen = Math.hypot(clamped.xPct - prevPt.xPct, clamped.yPct - prevPt.yPct);

  if (segLen < 1.2) return state;

  // Determine angular sector around wall center (50, 50)
  const dx = clamped.xPct - 50;
  const dy = clamped.yPct - 50;
  const distFromCenter = Math.hypot(dx, dy);
  let nextSectors = state.chariotVisitedSectors;
  if (distFromCenter >= 10) {
    const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
    const sectorIdx =
      Math.floor((angle / (Math.PI * 2)) * state.chariotTotalSectors) %
      state.chariotTotalSectors;
    if (!nextSectors.includes(sectorIdx)) {
      nextSectors = [...nextSectors, sectorIdx];
    }
  }

  const nextLength = state.chariotStrokeLength + segLen;
  const readyToConnect =
    nextLength >= state.chariotRequiredLength &&
    nextSectors.length >= state.chariotRequiredSectors;

  const distToOrigin = Math.hypot(
    clamped.xPct - state.chariotOrigin.xPct,
    clamped.yPct - state.chariotOrigin.yPct
  );
  const connected = readyToConnect && distToOrigin <= state.chariotConnectRadius;

  const finalPoint = connected ? state.chariotOrigin : clamped;
  const updatedStroke: ChariotSlashStroke = {
    ...lastStroke,
    points: [...lastStroke.points, finalPoint],
  };

  const shouldStamp = lastStroke.points.length % 7 === 0 || connected;
  const stampInfo = shouldStamp
    ? appendStamp(
        state,
        finalPoint.xPct,
        finalPoint.yPct,
        connected ? 'SLICE!' : 'HORA!',
        'slash'
      )
    : { stamps: state.stamps, nextStampId: state.nextStampId };

  return {
    ...state,
    ...stampInfo,
    chariotStrokes: [updatedStroke],
    chariotStrokeLength: nextLength,
    chariotVisitedSectors: nextSectors,
    chariotReadyToConnect: readyToConnect,
    hitsCount: state.hitsCount + 1,
    completed: connected,
    statusBanner: connected
      ? getWallMechanicMeta('chariot_draw', state.material, state.standId).victoryCry
      : readyToConnect
        ? 'Loop carved! Now bring the blade back to touch the emerald START dot!'
        : `Carving perimeter (${nextSectors.length}/${state.chariotRequiredSectors} zones)... Keep circling to connect back!`,
  };
}

export function finishChariotStroke(state: WallBreachState): WallBreachState {
  if (state.completed || state.mechanic !== 'chariot_draw') return state;
  return {
    ...state,
    statusBanner: state.chariotReadyToConnect
      ? 'Almost! Draw from START all the way back to the START dot without letting go!'
      : 'Cut wasn’t connected! Hold & draw a loop around the center and touch the START dot!',
  };
}

// 4. Ball Breaker / Mandom: Throw Steel Ball
export function throwSteelBallAtWall(
  state: WallBreachState,
  xPct = 50,
  yPct = 50,
  rng: () => number = Math.random
): WallBreachState {
  if (state.completed || state.mechanic !== 'steel_ball') return state;

  const dist = Math.hypot(
    xPct - state.steelBallTarget.xPct,
    yPct - state.steelBallTarget.yPct
  );
  const bullseye = dist <= state.steelBallTarget.radiusPct;
  const baseDmg = state.material === 'glass' ? 950 : 1200;
  const bonus = bullseye ? (state.material === 'glass' ? 550 : 750) : 0;
  const dmg = baseDmg + bonus;

  const nextIntegrity = Math.max(0, state.integrity - dmg);
  const broken = nextIntegrity === 0;
  const dmgFormatted = dmg.toLocaleString('en-US');
  const label =
    state.standId === 'mandom'
      ? bullseye
        ? `0:06 CRIT -${dmgFormatted}`
        : `STEEL BALL -${dmgFormatted}`
      : bullseye
        ? `GOLDEN SPIN -${dmgFormatted}`
        : `NYO-HO -${dmgFormatted}`;

  const stampInfo = appendStamp(state, xPct, yPct, label, 'spin');

  return {
    ...state,
    ...stampInfo,
    steelBallThrows: state.steelBallThrows + 1,
    steelBallSpinCharge: bullseye
      ? Math.min(100, state.steelBallSpinCharge + 40)
      : Math.min(100, state.steelBallSpinCharge + 20),
    steelBallTarget: createTargetNode(
      state.steelBallTarget.id + 1,
      state.material,
      rng
    ),
    integrity: nextIntegrity,
    hitsCount: state.hitsCount + 1,
    completed: broken,
    statusBanner: broken
      ? getWallMechanicMeta('steel_ball', state.material, state.standId).victoryCry
      : bullseye
        ? `Golden Ratio Bullseye! Steel Ball dealt ${dmgFormatted} DMG! (${nextIntegrity.toLocaleString('en-US')} left)`
        : `Steel Ball ricochets for ${dmgFormatted} DMG! Aim for the glowing ring for extra Spin!`,
  };
}

// 5. Scary Monsters: Mutate Dr. House into Giant T-Rex -> Chomp/Smash Wall
export function advanceTrexMutation(state: WallBreachState): WallBreachState {
  if (state.completed || state.mechanic !== 'trex_transform') return state;
  if (state.trexStage >= 3) return state;

  const nextProg = Math.min(state.trexMutationMax, state.trexMutationProgress + 1);
  const ratio = nextProg / state.trexMutationMax;
  const nextStage: 0 | 1 | 2 | 3 =
    ratio >= 1 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.25 ? 1 : 0;

  const stageLabel =
    nextStage === 3
      ? 'COLOSSAL HOUSE-SAURUS READY!! Click the wall to CHOMP!'
      : nextStage === 2
        ? 'Dr. House sprouts razor T-Rex jaws & scales! Keep mutating!'
        : 'Scary Monsters virus surging through House’s cane!';

  const stampInfo = appendStamp(
    state,
    24,
    58,
    nextStage === 3 ? 'ROOOAAAR!!' : 'MUTATING!',
    'chomp'
  );

  return {
    ...state,
    ...stampInfo,
    trexMutationProgress: nextProg,
    trexStage: nextStage,
    hitsCount: state.hitsCount + 1,
    statusBanner: stageLabel,
  };
}

export function stompWallAsTrex(
  state: WallBreachState,
  xPct = 62,
  yPct = 48
): WallBreachState {
  if (state.completed || state.mechanic !== 'trex_transform') return state;
  if (state.trexStage < 3) {
    return advanceTrexMutation(state);
  }

  const chompDamage = Math.round(state.maxIntegrity / state.trexChompsNeeded);
  const doneCount = Math.min(state.trexChompsNeeded, state.trexChompsDone + 1);
  const broken = doneCount >= state.trexChompsNeeded;
  const nextIntegrity = broken
    ? 0
    : Math.max(1, state.integrity - chompDamage);

  const stampInfo = appendStamp(
    state,
    xPct,
    yPct,
    `T-REX -${chompDamage.toLocaleString('en-US')}!`,
    'chomp'
  );

  return {
    ...state,
    ...stampInfo,
    trexChompsDone: doneCount,
    integrity: nextIntegrity,
    hitsCount: state.hitsCount + 1,
    completed: broken,
    statusBanner: broken
      ? getWallMechanicMeta('trex_transform', state.material, state.standId).victoryCry
      : `Colossal T-Rex House smashes for ${chompDamage.toLocaleString('en-US')} DMG! (${doneCount}/${state.trexChompsNeeded} smashes)`,
  };
}

// 6. Sticky Fingers: Place zipper -> pull open passage (NO wall HP)
export function placeStickyZipper(
  state: WallBreachState,
  xPct = 50,
  yPct = 20
): WallBreachState {
  if (state.completed || state.mechanic !== 'zipper_drag') return state;
  if (state.zipperPlaced) return state;

  const stampInfo = appendStamp(state, xPct, yPct, 'ZIPPER SET!', 'zip');
  return {
    ...state,
    ...stampInfo,
    zipperPlaced: true,
    hitsCount: state.hitsCount + 1,
    statusBanner:
      'Stand Zipper attached! Pull the gold handle down to unzip the passage open!',
  };
}

export function updateZipperDrag(
  state: WallBreachState,
  targetProgressPct: number
): WallBreachState {
  if (
    state.completed ||
    state.mechanic !== 'zipper_drag' ||
    !state.zipperPlaced
  ) {
    return state;
  }

  const clamped = Math.max(state.zipperProgress, Math.min(100, Math.round(targetProgressPct)));
  const done = clamped >= 97;
  const finalProgress = done ? 100 : clamped;

  const stampInfo =
    done
      ? appendStamp(state, 50, 82, 'ARRIVEDERCI!', 'zip')
      : { stamps: state.stamps, nextStampId: state.nextStampId };

  return {
    ...state,
    ...stampInfo,
    zipperProgress: finalProgress,
    zipperSnagCleared: state.zipperSnagCleared || finalProgress >= 55,
    completed: done,
    statusBanner: done
      ? getWallMechanicMeta('zipper_drag', state.material, state.standId).victoryCry
      : `Unzipping passage open... ${finalProgress}%`,
  };
}

// 7. Tusk (Act 1-3): Fire spinning nail bullets + regrow nails
export function fireTuskNail(
  state: WallBreachState,
  xPct = 50,
  yPct = 50,
  rng: () => number = Math.random
): WallBreachState {
  if (state.completed || state.mechanic !== 'tusk_nails') return state;
  if (state.nailsInClip <= 0) {
    return {
      ...state,
      statusBanner:
        'Out of spinning nails! Click REGROW NAILS (or press R) to spin up 10 fresh shots!',
    };
  }

  const dist = Math.hypot(
    xPct - state.nailTarget.xPct,
    yPct - state.nailTarget.yPct
  );
  const bullseye = dist <= state.nailTarget.radiusPct;
  const dmg = bullseye
    ? state.material === 'glass'
      ? 640
      : 950
    : state.material === 'glass'
      ? 320
      : 420;
  const nextIntegrity = Math.max(0, state.integrity - dmg);
  const broken = nextIntegrity === 0;
  const remainingNails = state.nailsInClip - 1;
  const dmgFormatted = dmg.toLocaleString('en-US');

  const stampInfo = appendStamp(
    state,
    xPct,
    yPct,
    bullseye ? `SPIN CRIT -${dmgFormatted}` : `NAIL -${dmgFormatted}`,
    'nail'
  );

  return {
    ...state,
    ...stampInfo,
    nailsInClip: remainingNails,
    nailTarget: bullseye
      ? createTargetNode(state.nailTarget.id + 1, state.material, rng)
      : state.nailTarget,
    integrity: nextIntegrity,
    hitsCount: state.hitsCount + 1,
    completed: broken,
    statusBanner: broken
      ? getWallMechanicMeta('tusk_nails', state.material, state.standId).victoryCry
      : remainingNails === 0
        ? `Hit for ${dmgFormatted} DMG! Clip empty — REGROW NAILS! (${nextIntegrity.toLocaleString('en-US')} left)`
        : bullseye
          ? `Bullseye Nail Spiral for ${dmgFormatted} DMG! (${remainingNails} nails left)`
          : `Nail bullet pierced for ${dmgFormatted} DMG! Hit pink Spin rings for massive crit!`,
  };
}

export function regrowTuskNails(state: WallBreachState): WallBreachState {
  if (state.completed || state.mechanic !== 'tusk_nails') return state;
  if (state.nailsInClip === state.maxNailsInClip) return state;

  const stampInfo = appendStamp(state, 18, 72, 'NAILS REGROWN!', 'spin');
  return {
    ...state,
    ...stampInfo,
    nailsInClip: state.maxNailsInClip,
    statusBanner: 'Herb tea & Golden Spin regrew all 10 fingernail bullets! Fire away!',
  };
}

// 8. D4C & D4C Love Train: Parallel Universe crossing
export function toggleD4cUniverse(state: WallBreachState): WallBreachState {
  if (state.completed || state.mechanic !== 'd4c_dimension') return state;

  if (state.d4cUniverse === 'original') {
    const stampInfo = appendStamp(
      state,
      state.d4cPlayerX,
      54,
      'DOJYAAN~!!',
      'dimension'
    );
    return {
      ...state,
      ...stampInfo,
      d4cUniverse: 'parallel',
      d4cDimensionTimer: state.d4cDimensionMaxTimer,
      hitsCount: state.hitsCount + 1,
      statusBanner:
        'Parallel Universe entered! The barrier is ghosted — move RIGHT past the wall!',
    };
  }

  // Attempting to return to Original Universe
  const pastWall = state.d4cPlayerX >= state.d4cGoalX - 6;
  const insideWall =
    state.d4cPlayerX >= state.d4cWallStartX - 3 &&
    state.d4cPlayerX <= state.d4cWallEndX + 3;

  if (pastWall) {
    const stampInfo = appendStamp(
      state,
      state.d4cPlayerX,
      50,
      'RETURNED!!',
      'dimension'
    );
    return {
      ...state,
      ...stampInfo,
      d4cUniverse: 'original',
      integrity: 0,
      completed: true,
      statusBanner: getWallMechanicMeta(
        'd4c_dimension',
        state.material,
        state.standId
      ).victoryCry,
    };
  }

  if (insideWall) {
    return {
      ...state,
      d4cUniverse: 'original',
      d4cPlayerX: 16,
      statusBanner:
        'Shifted back inside the solid wall! Dimension bounced you safely to the start — try crossing all the way to the EXIT flag!',
    };
  }

  return {
    ...state,
    d4cUniverse: 'original',
    statusBanner:
      'Returned before crossing! Drop the U.S. Flag and walk all the way across to the EXIT zone first.',
  };
}

export function stepD4cMovement(
  state: WallBreachState,
  moveDir: -1 | 0 | 1,
  dtSec: number
): WallBreachState {
  if (state.completed || state.mechanic !== 'd4c_dimension') return state;
  const safeDt = Math.max(0, Math.min(0.1, dtSec));
  const speed = state.material === 'glass' ? 38 : 34;

  let nextX = state.d4cPlayerX + moveDir * speed * safeDt;
  let nextBanner = state.statusBanner;

  if (state.d4cUniverse === 'original') {
    const maxBeforeWall = state.d4cWallStartX - 4;
    if (nextX > maxBeforeWall && state.d4cPlayerX <= state.d4cWallStartX) {
      nextX = maxBeforeWall;
      if (moveDir > 0) {
        nextBanner =
          'Blocked by solid barrier! Press SHIFT UNIVERSE (U.S. Flag) to phase through!';
      }
    }
    nextX = Math.max(8, Math.min(92, nextX));
    return {
      ...state,
      d4cPlayerX: nextX,
      statusBanner: nextBanner,
    };
  }

  // Parallel universe active
  nextX = Math.max(8, Math.min(90, nextX));
  const timerDrain = state.material === 'glass' ? 0.55 : 1.0;
  const nextTimer = Math.max(0, state.d4cDimensionTimer - safeDt * timerDrain);

  if (nextTimer <= 0) {
    const safeSideX =
      nextX >= state.d4cGoalX - 6 ? nextX : 16;
    const escaped = safeSideX >= state.d4cGoalX - 6;
    return {
      ...state,
      d4cUniverse: 'original',
      d4cPlayerX: safeSideX,
      d4cDimensionTimer: state.d4cDimensionMaxTimer,
      integrity: escaped ? 0 : state.integrity,
      completed: escaped,
      statusBanner: escaped
        ? getWallMechanicMeta('d4c_dimension', state.material, state.standId).victoryCry
        : 'Dimensional tether snapped back! Drop the flag and sprint cleanly across the wall!',
    };
  }

  const reachedGoal = nextX >= state.d4cGoalX - 4;
  return {
    ...state,
    d4cPlayerX: nextX,
    d4cDimensionTimer: nextTimer,
    integrity: Math.max(
      1,
      Math.round(state.maxIntegrity * (1 - Math.min(0.95, nextX / state.d4cGoalX)))
    ),
    statusBanner: reachedGoal
      ? 'Past the barrier! Click RETURN TO UNIVERSE (or press Space) to materialize!'
      : state.statusBanner,
  };
}
