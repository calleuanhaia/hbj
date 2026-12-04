export type RhythmLane = 0 | 1 | 2 | 3;

export type HitJudgment = 'PERFECT' | 'GOOD' | 'MISS';

export type RhythmGrade = 'S' | 'A' | 'B' | 'C';

export interface ChartNote {
  id: number;
  lane: RhythmLane;
  timeSec: number;
  durationSec: number;
  midi: number;
  isClimax?: boolean;
}

export interface RuntimeChartNote extends ChartNote {
  judged: boolean;
  judgment: HitJudgment | null;
}

export interface RhythmScoreState {
  score: number;
  combo: number;
  maxCombo: number;
  perfectCount: number;
  goodCount: number;
  missCount: number;
  totalNotes: number;
  overdriveCharge: number; // 0..100
  overdriveReached: boolean;
}

export interface HitAttemptResult {
  hit: boolean;
  judgment: HitJudgment | null;
  noteId: number | null;
  midi: number | null;
  deltaSec: number | null;
  scoreAdded: number;
  nextState: RhythmScoreState;
}

export interface RhythmStatReward {
  grade: RhythmGrade;
  charmBonus: number;
  knowledgeBonus: number;
  gutsBonus: number;
  overdriveUnlocked: boolean;
  overdriveReached: boolean;
  houseQuote: string;
}

export const PERFECT_WINDOW_SEC = 0.075;
export const GOOD_WINDOW_SEC = 0.145;
export const MISS_AFTER_SEC = 0.16;

export const LANE_LABELS = ['D', 'F', 'J', 'K'] as const;
export const LANE_ARROW_NAMES = ['←', '↓', '↑', '→'] as const;
export const LANE_COLORS = ['#f59e0b', '#e11d48', '#38bdf8', '#22c55e'] as const;

export function createInitialScoreState(totalNotes: number): RhythmScoreState {
  return {
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfectCount: 0,
    goodCount: 0,
    missCount: 0,
    totalNotes,
    overdriveCharge: 0,
    overdriveReached: false,
  };
}

export function createRuntimeChart(notes: ChartNote[]): RuntimeChartNote[] {
  return notes.map((n) => ({
    ...n,
    judged: false,
    judgment: null,
  }));
}

export function classifyTimingDelta(absDeltaSec: number): HitJudgment | null {
  if (absDeltaSec <= PERFECT_WINDOW_SEC) return 'PERFECT';
  if (absDeltaSec <= GOOD_WINDOW_SEC) return 'GOOD';
  return null;
}

export function judgeNoteHit(
  notes: RuntimeChartNote[],
  scoreState: RhythmScoreState,
  lane: RhythmLane,
  songTimeSec: number
): HitAttemptResult {
  let bestIdx = -1;
  let bestAbsDelta = Infinity;
  let signedDelta = 0;

  for (let i = 0; i < notes.length; i += 1) {
    const note = notes[i];
    if (note.judged || note.lane !== lane) continue;
    const delta = songTimeSec - note.timeSec;
    const absDelta = Math.abs(delta);
    if (absDelta <= GOOD_WINDOW_SEC && absDelta < bestAbsDelta) {
      bestAbsDelta = absDelta;
      signedDelta = delta;
      bestIdx = i;
    }
    if (note.timeSec - songTimeSec > GOOD_WINDOW_SEC) {
      break;
    }
  }

  if (bestIdx === -1) {
    // Pressing an empty lane slightly breaks combo only if notes have already started
    const firstNoteTime = notes[0]?.timeSec ?? 999;
    const shouldPenalize = songTimeSec >= firstNoteTime - 0.1;
    if (!shouldPenalize) {
      return {
        hit: false,
        judgment: null,
        noteId: null,
        midi: null,
        deltaSec: null,
        scoreAdded: 0,
        nextState: scoreState,
      };
    }

    const nextState: RhythmScoreState = {
      ...scoreState,
      combo: 0,
      missCount: scoreState.missCount + 1,
      overdriveCharge: Math.max(0, scoreState.overdriveCharge - 4),
    };
    return {
      hit: false,
      judgment: 'MISS',
      noteId: null,
      midi: null,
      deltaSec: null,
      scoreAdded: 0,
      nextState,
    };
  }

  const targetNote = notes[bestIdx];
  const judgment = classifyTimingDelta(bestAbsDelta) ?? 'GOOD';
  targetNote.judged = true;
  targetNote.judgment = judgment;

  const nextCombo = scoreState.combo + 1;
  const comboMultiplier = 1 + Math.min(3, Math.floor(nextCombo / 10) * 0.5);
  const basePoints = judgment === 'PERFECT' ? 300 : 150;
  const climaxBonus = targetNote.isClimax ? 1.25 : 1;
  const scoreAdded = Math.round(basePoints * comboMultiplier * climaxBonus);
  const chargeGain = judgment === 'PERFECT' ? 6 : 3;

  const nextOverdriveCharge = Math.min(100, scoreState.overdriveCharge + chargeGain);
  const nextOverdriveReached =
    scoreState.overdriveReached || nextOverdriveCharge >= 100;

  const nextState: RhythmScoreState = {
    ...scoreState,
    score: scoreState.score + scoreAdded,
    combo: nextCombo,
    maxCombo: Math.max(scoreState.maxCombo, nextCombo),
    perfectCount:
      scoreState.perfectCount + (judgment === 'PERFECT' ? 1 : 0),
    goodCount: scoreState.goodCount + (judgment === 'GOOD' ? 1 : 0),
    overdriveCharge: nextOverdriveCharge,
    overdriveReached: nextOverdriveReached,
  };

  return {
    hit: true,
    judgment,
    noteId: targetNote.id,
    midi: targetNote.midi,
    deltaSec: signedDelta,
    scoreAdded,
    nextState,
  };
}

export function pruneMissedNotes(
  notes: RuntimeChartNote[],
  scoreState: RhythmScoreState,
  songTimeSec: number
): { newlyMissed: RuntimeChartNote[]; nextState: RhythmScoreState } {
  const newlyMissed: RuntimeChartNote[] = [];

  for (let i = 0; i < notes.length; i += 1) {
    const note = notes[i];
    if (note.judged) continue;
    if (songTimeSec - note.timeSec > MISS_AFTER_SEC) {
      note.judged = true;
      note.judgment = 'MISS';
      newlyMissed.push(note);
    } else if (note.timeSec > songTimeSec) {
      break;
    }
  }

  if (newlyMissed.length === 0) {
    return { newlyMissed, nextState: scoreState };
  }

  const nextState: RhythmScoreState = {
    ...scoreState,
    combo: 0,
    missCount: scoreState.missCount + newlyMissed.length,
    overdriveCharge: Math.max(
      0,
      scoreState.overdriveCharge - newlyMissed.length * 5
    ),
  };

  return { newlyMissed, nextState };
}

export function calculateAccuracyPercent(state: RhythmScoreState): number {
  const judgedTotal =
    state.perfectCount + state.goodCount + state.missCount;
  if (judgedTotal === 0) return 100;
  const weighted = state.perfectCount * 1 + state.goodCount * 0.65;
  return Math.max(0, Math.min(100, Math.round((weighted / judgedTotal) * 100)));
}

export function calculateRhythmGrade(accuracyPercent: number): RhythmGrade {
  if (accuracyPercent >= 90) return 'S';
  if (accuracyPercent >= 75) return 'A';
  if (accuracyPercent >= 55) return 'B';
  return 'C';
}

export function getRhythmStatReward(
  accuracyPercent: number,
  overdriveReached = true
): RhythmStatReward {
  const grade = calculateRhythmGrade(accuracyPercent);
  switch (grade) {
    case 'S':
      return {
        grade,
        charmBonus: 3,
        knowledgeBonus: 2,
        gutsBonus: 2,
        overdriveUnlocked: true,
        overdriveReached,
        houseQuote:
          'Okay, Mozart—did you swallow a Stand disc? That solo practically summoned an ambulance from orbit. Full Overdrive plus max morale!',
      };
    case 'A':
      return {
        grade,
        charmBonus: 2,
        knowledgeBonus: 2,
        gutsBonus: 1,
        overdriveUnlocked: true,
        overdriveReached,
        houseQuote:
          'Clean fingers, killer tempo. Even Johnny & Giorno would nod at that solo. Your Stand is buzzing in full Overdrive.',
      };
    case 'B':
      return {
        grade,
        charmBonus: 2,
        knowledgeBonus: 1,
        gutsBonus: 1,
        overdriveUnlocked: true,
        overdriveReached,
        houseQuote:
          'Slightly chaotic on the left hand, yet somehow contagious—just like half my clinic cases. Overdrive is live!',
      };
    case 'C':
      return {
        grade,
        charmBonus: 1,
        knowledgeBonus: 1,
        gutsBonus: 1,
        overdriveUnlocked: true,
        overdriveReached,
        houseQuote:
          'You treated that grand piano like a defibrillator, and weirdly enough, it worked. Your Stand woke up anyway!',
      };
  }
}

export function mapKeyToRhythmLane(key: string): RhythmLane | null {
  switch (key.toLowerCase()) {
    case 'd':
    case 'arrowleft':
      return 0;
    case 'f':
    case 'arrowdown':
      return 1;
    case 'j':
    case 'arrowup':
      return 2;
    case 'k':
    case 'arrowright':
      return 3;
    default:
      return null;
  }
}
