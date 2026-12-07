export type BakeryPhase = 'intro' | 'mix' | 'bake' | 'frost' | 'slice' | 'summary';

export interface FrostingSpot {
  id: string;
  label: string;
  shortLabel: string;
  xPercent: number;
  yPercent: number;
  placed: boolean;
}

export interface BakeryState {
  phase: BakeryPhase;
  score: number;
  combo: number;
  mixProgress: number; // 0..100
  mixPerfectHits: number;
  ovenHeat: number; // 0..100 oscillating needle
  ovenDir: 1 | -1;
  bakeScore: number;
  bakeFeedback: string;
  frostingSpots: FrostingSpot[];
  sliceCursor: number; // 0..100 oscillating blade
  sliceDir: 1 | -1;
  sliceScore: number;
  sliceFeedback: string;
  mistakes: number;
  chefHouseLine: string;
}

export interface BakerySummary {
  grade: 'S' | 'A' | 'B';
  score: number;
  charmBonus: number;
  gutsBonus: number;
  title: string;
  chefQuote: string;
}

export const INITIAL_FROSTING_SPOTS: FrostingSpot[] = [
  {
    id: 'cream_ring',
    label: 'Strawberry Whip Swirl',
    shortLabel: 'Whip Cream',
    xPercent: 50,
    yPercent: 22,
    placed: false,
  },
  {
    id: 'candle_two',
    label: 'Golden Candle "2"',
    shortLabel: 'Candle 2',
    xPercent: 38,
    yPercent: 40,
    placed: false,
  },
  {
    id: 'candle_zero',
    label: 'Golden Candle "0"',
    shortLabel: 'Candle 0',
    xPercent: 62,
    yPercent: 40,
    placed: false,
  },
  {
    id: 'star_berry',
    label: 'Joestar Birthmark Glaze',
    shortLabel: 'Star Berry',
    xPercent: 27,
    yPercent: 60,
    placed: false,
  },
  {
    id: 'chocobo_mint',
    label: 'Fresh Chocobo Berry',
    shortLabel: 'Gold Berry',
    xPercent: 73,
    yPercent: 60,
    placed: false,
  },
];

export function createBakeryState(): BakeryState {
  return {
    phase: 'intro',
    score: 0,
    combo: 0,
    mixProgress: 0,
    mixPerfectHits: 0,
    ovenHeat: 24,
    ovenDir: 1,
    bakeScore: 0,
    bakeFeedback: '',
    frostingSpots: INITIAL_FROSTING_SPOTS.map((s) => ({ ...s })),
    sliceCursor: 15,
    sliceDir: 1,
    sliceScore: 0,
    sliceFeedback: '',
    mistakes: 0,
    chefHouseLine:
      'Cuddy forgot to reserve the bakery order—so grab an apron, Julia! Four stations to build your 20th Birthday Cake.',
  };
}

export function advanceMix(state: BakeryState, isSweetSpot: boolean): BakeryState {
  if (state.phase !== 'mix') return state;
  const gain = isSweetSpot ? 20 : 12;
  const nextProgress = Math.min(100, state.mixProgress + gain);
  const nextCombo = isSweetSpot ? state.combo + 1 : 0;
  const points = isSweetSpot ? 120 + nextCombo * 20 : 60;
  const finished = nextProgress >= 100;

  return {
    ...state,
    mixProgress: nextProgress,
    mixPerfectHits: state.mixPerfectHits + (isSweetSpot ? 1 : 0),
    combo: nextCombo,
    score: state.score + points,
    phase: finished ? 'bake' : 'mix',
    chefHouseLine: finished
      ? 'Batter’s velvet-smooth! Slide it into the oven and pull it out right inside the GOLDEN zone (58°–82°)!'
      : isSweetSpot
      ? 'Clean rhythm! Even Gordon Ramsay wouldn’t throw a stethoscope at that batter.'
      : 'Keep stirring—mix harder on the rhythm ring for extra Chef points!',
  };
}

export function stepBakeryGauge(state: BakeryState, dt: number): BakeryState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);

  if (state.phase === 'bake') {
    const speed = 78;
    let nextHeat = state.ovenHeat + state.ovenDir * speed * clampedDt;
    let nextDir = state.ovenDir;
    if (nextHeat >= 98) {
      nextHeat = 98;
      nextDir = -1;
    } else if (nextHeat <= 6) {
      nextHeat = 6;
      nextDir = 1;
    }
    return { ...state, ovenHeat: nextHeat, ovenDir: nextDir };
  }

  if (state.phase === 'slice') {
    const speed = 96;
    let nextCursor = state.sliceCursor + state.sliceDir * speed * clampedDt;
    let nextDir = state.sliceDir;
    if (nextCursor >= 96) {
      nextCursor = 96;
      nextDir = -1;
    } else if (nextCursor <= 4) {
      nextCursor = 4;
      nextDir = 1;
    }
    return { ...state, sliceCursor: nextCursor, sliceDir: nextDir };
  }

  return state;
}

export function resolveBakePull(state: BakeryState): BakeryState {
  if (state.phase !== 'bake') return state;
  const heat = Math.round(state.ovenHeat);
  let bakeScore = 120;
  let bakeFeedback = 'Slightly Toasty — Good Enough for Hospital Staff';
  let combo = 0;
  let mistakes = state.mistakes;

  if (heat >= 58 && heat <= 82) {
    bakeScore = 350;
    bakeFeedback = 'GOLDEN SPONGE PERFECTION!';
    combo = state.combo + 1;
  } else if (heat >= 42 && heat <= 90) {
    bakeScore = 220;
    bakeFeedback = 'NICE WARM BAKE!';
    combo = state.combo + 1;
  } else {
    mistakes += 1;
  }

  return {
    ...state,
    phase: 'frost',
    bakeScore,
    bakeFeedback,
    combo,
    mistakes,
    score: state.score + bakeScore,
    chefHouseLine:
      bakeScore >= 350
        ? 'Golden sponge! Now tap all 5 Frosting & "20" Candle stations before the icing melts!'
        : 'A little smoky around the edges, but frosting fixes everything—just like malpractice insurance!',
  };
}

export function completeFrostingSpot(
  state: BakeryState,
  spotId: string
): BakeryState {
  if (state.phase !== 'frost') return state;
  const target = state.frostingSpots.find((s) => s.id === spotId);
  if (!target || target.placed) return state;

  const updated = state.frostingSpots.map((s) =>
    s.id === spotId ? { ...s, placed: true } : s
  );
  const allPlaced = updated.every((s) => s.placed);
  const nextCombo = state.combo + 1;

  return {
    ...state,
    frostingSpots: updated,
    combo: nextCombo,
    score: state.score + 100 + nextCombo * 15,
    phase: allPlaced ? 'slice' : 'frost',
    chefHouseLine: allPlaced
      ? 'Candles "20" are lit! Final Cooking Mama test—land the knife right in the CENTER bullseye to cut Julia’s first slice!'
      : `Placed ${target.label}! Keep decorating!`,
  };
}

export function resolveCakeSlice(state: BakeryState): BakeryState {
  if (state.phase !== 'slice') return state;
  const pos = Math.round(state.sliceCursor);
  let sliceScore = 140;
  let sliceFeedback = 'Chaotic Chunk Cut — Still Delicious!';
  let mistakes = state.mistakes;

  if (pos >= 40 && pos <= 60) {
    sliceScore = 400;
    sliceFeedback = 'LASER-PRECISE GOLDEN RATIO SLICE!';
  } else if (pos >= 26 && pos <= 74) {
    sliceScore = 250;
    sliceFeedback = 'CLEAN PARTY SLICE!';
  } else {
    mistakes += 1;
  }

  return {
    ...state,
    phase: 'summary',
    sliceScore,
    sliceFeedback,
    mistakes,
    score: state.score + sliceScore,
    chefHouseLine:
      sliceScore >= 400
        ? 'Twenty candles glowing, spotless slice, zero Lupus traces. Happy 20th, Julia!'
        : 'A messy slice with maximum love. Let’s take this cake straight to the Birthday Table!',
  };
}

export function calculateBakerySummary(state: BakeryState): BakerySummary {
  if (state.score >= 1500 && state.mistakes === 0) {
    return {
      grade: 'S',
      score: state.score,
      charmBonus: 3,
      gutsBonus: 2,
      title: 'Michelin Star Diagnostician Cake',
      chefQuote:
        'Unbelievable. That 20th Birthday Cake belongs in a museum—and directly on Julia’s plate.',
    };
  }
  if (state.score >= 1050) {
    return {
      grade: 'A',
      score: state.score,
      charmBonus: 2,
      gutsBonus: 1,
      title: 'Sweet Victory Confection',
      chefQuote:
        'Crispy golden edges, glowing "20" candles, and zero fire extinguishers harmed!',
    };
  }
  return {
    grade: 'B',
    score: state.score,
    charmBonus: 1,
    gutsBonus: 1,
    title: 'Chaotic Love-Baked Cake',
    chefQuote:
      'Looks slightly asymmetrical—just like a hospital bill—but tastes 100% celebratory!',
  };
}
