import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIlVentoChart,
  IL_VENTO_DURATION_SEC,
} from './ilVentoDoro';
import {
  calculateAccuracyPercent,
  calculateRhythmGrade,
  createInitialScoreState,
  createRuntimeChart,
  getRhythmStatReward,
  judgeNoteHit,
  mapKeyToRhythmLane,
  pruneMissedNotes,
} from './rhythmEngine';

test('Il Vento dOro chart is chronologically sorted and within track duration', () => {
  const chart = buildIlVentoChart();
  assert.ok(chart.length >= 50, 'Chart should have a full 3:45 piano riff sequence');
  for (let i = 1; i < chart.length; i += 1) {
    assert.ok(
      chart[i].timeSec > chart[i - 1].timeSec,
      'Chart notes must strictly advance in time'
    );
    assert.ok(chart[i].lane >= 0 && chart[i].lane <= 3);
    assert.ok(chart[i].timeSec < IL_VENTO_DURATION_SEC);
  }
});

test('judgeNoteHit awards PERFECT and GOOD within timing windows and increments combo', () => {
  const chart = buildIlVentoChart();
  const runtime = createRuntimeChart(chart.slice(0, 3));
  let score = createInitialScoreState(runtime.length);

  // Hit note 0 within PERFECT window
  const res1 = judgeNoteHit(runtime, score, runtime[0].lane, runtime[0].timeSec + 0.02);
  assert.equal(res1.hit, true);
  assert.equal(res1.judgment, 'PERFECT');
  assert.equal(res1.nextState.combo, 1);
  assert.equal(res1.nextState.perfectCount, 1);
  assert.ok(res1.scoreAdded >= 300);

  score = res1.nextState;

  // Hit note 1 within GOOD window
  const res2 = judgeNoteHit(runtime, score, runtime[1].lane, runtime[1].timeSec + 0.11);
  assert.equal(res2.hit, true);
  assert.equal(res2.judgment, 'GOOD');
  assert.equal(res2.nextState.combo, 2);
  assert.equal(res2.nextState.goodCount, 1);
});

test('pruneMissedNotes marks passed unhit notes as MISS and resets combo', () => {
  const chart = buildIlVentoChart();
  const runtime = createRuntimeChart(chart.slice(0, 2));
  let score = createInitialScoreState(runtime.length);

  const hitFirst = judgeNoteHit(runtime, score, runtime[0].lane, runtime[0].timeSec);
  score = hitFirst.nextState;
  assert.equal(score.combo, 1);

  const pruned = pruneMissedNotes(runtime, score, runtime[1].timeSec + 0.3);
  assert.equal(pruned.newlyMissed.length, 1);
  assert.equal(pruned.nextState.combo, 0);
  assert.equal(pruned.nextState.missCount, 1);
});

test('accuracy and grade scale cleanly from S down to C with Overdrive reward', () => {
  assert.equal(calculateRhythmGrade(94), 'S');
  assert.equal(calculateRhythmGrade(80), 'A');
  assert.equal(calculateRhythmGrade(60), 'B');
  assert.equal(calculateRhythmGrade(40), 'C');

  const sReward = getRhythmStatReward(95);
  assert.equal(sReward.grade, 'S');
  assert.equal(sReward.overdriveUnlocked, true);
  assert.equal(sReward.charmBonus, 3);

  const score = createInitialScoreState(4);
  score.perfectCount = 3;
  score.goodCount = 1;
  assert.equal(calculateAccuracyPercent(score), 91);
});

test('mapKeyToRhythmLane supports both DFJK and Arrow keys', () => {
  assert.equal(mapKeyToRhythmLane('d'), 0);
  assert.equal(mapKeyToRhythmLane('ArrowLeft'), 0);
  assert.equal(mapKeyToRhythmLane('F'), 1);
  assert.equal(mapKeyToRhythmLane('ArrowDown'), 1);
  assert.equal(mapKeyToRhythmLane('j'), 2);
  assert.equal(mapKeyToRhythmLane('ArrowUp'), 2);
  assert.equal(mapKeyToRhythmLane('K'), 3);
  assert.equal(mapKeyToRhythmLane('ArrowRight'), 3);
  assert.equal(mapKeyToRhythmLane('x'), null);
});
