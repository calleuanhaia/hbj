import test from 'node:test';
import assert from 'node:assert/strict';
import { DANCE_SBR_DURATION_SEC } from './danceSteelBallRun';
import {
  ALL_RHYTHM_TRACK_IDS,
  buildIlVentoChart,
  buildTrackChart,
  getRhythmTrackMeta,
  IL_VENTO_DURATION_SEC,
} from './ilVentoDoro';
import { ITS_GOING_DOWN_DURATION_SEC } from './itsGoingDownNow';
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

test('Dance With Steel Ball Run chart is synced at 130 BPM and chronologically sorted', () => {
  const meta = getRhythmTrackMeta('dance_sbr');
  assert.equal(meta.bpm, 130);
  assert.equal(meta.title, 'Dance With Steel Ball Run');
  const chart = buildTrackChart('dance_sbr');
  assert.ok(chart.length >= 200, 'Dance SBR chart should span the full 90s mashup');
  for (let i = 1; i < chart.length; i += 1) {
    assert.ok(
      chart[i].timeSec > chart[i - 1].timeSec,
      'Dance SBR chart notes must strictly advance in time'
    );
    assert.ok(chart[i].lane >= 0 && chart[i].lane <= 3);
    assert.ok(chart[i].timeSec < DANCE_SBR_DURATION_SEC);
  }
});

test('Persona 3 Reload Its Going Down Now track is in Arcade catalog and strictly time-sorted', () => {
  assert.deepEqual([...ALL_RHYTHM_TRACK_IDS], [
    'il_vento',
    'dance_sbr',
    'its_going_down',
  ]);
  const meta = getRhythmTrackMeta('its_going_down');
  assert.equal(meta.bpm, 168);
  assert.equal(meta.title, "It's Going Down Now");
  const chart = buildTrackChart('its_going_down');
  assert.ok(chart.length >= 140, 'Its Going Down Now chart should span the full 68s track');
  for (let i = 1; i < chart.length; i += 1) {
    assert.ok(
      chart[i].timeSec > chart[i - 1].timeSec,
      'Its Going Down Now notes must strictly advance in time'
    );
    assert.ok(chart[i].lane >= 0 && chart[i].lane <= 3);
    assert.ok(chart[i].timeSec < ITS_GOING_DOWN_DURATION_SEC);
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

test('hitting 100% Overdrive Meter locks overdriveReached true even after later misses', () => {
  const chart = buildTrackChart('dance_sbr').slice(0, 20);
  const runtime = createRuntimeChart(chart);
  let score = createInitialScoreState(runtime.length);

  assert.equal(score.overdriveReached, false);

  for (let i = 0; i < 18; i += 1) {
    const res = judgeNoteHit(runtime, score, runtime[i].lane, runtime[i].timeSec);
    score = res.nextState;
  }

  assert.equal(score.overdriveCharge, 100);
  assert.equal(score.overdriveReached, true);

  const missedLater = pruneMissedNotes(runtime, score, runtime[19].timeSec + 0.5);
  assert.equal(missedLater.nextState.overdriveReached, true);

  const rewardYes = getRhythmStatReward(92, true);
  const rewardNo = getRhythmStatReward(75, false);
  assert.equal(rewardYes.overdriveReached, true);
  assert.equal(rewardNo.overdriveReached, false);
});
