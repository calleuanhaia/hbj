import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceAfterMicrogameResult,
  calculateMedleySummary,
  createWarioMedleyState,
  resolveMicrogameOutcome,
  startMedleyRound,
} from './wariowareEngine';

test('WarioWare Medley clears all 6 microgames for S-rank summary', () => {
  let state = createWarioMedleyState();
  assert.equal(state.queue.length, 6);
  assert.equal(state.lives, 4);

  for (let i = 0; i < 6; i++) {
    state = startMedleyRound(state);
    assert.equal(state.phase, 'banner');
    state = { ...state, phase: 'playing' };
    state = resolveMicrogameOutcome(state, true);
    assert.equal(state.phase, 'round_result');
    assert.equal(state.wins, i + 1);
    state = advanceAfterMicrogameResult(state);
  }

  assert.equal(state.phase, 'summary');
  const summary = calculateMedleySummary(state);
  assert.equal(summary.rank, 'S');
  assert.equal(summary.wins, 6);
  assert.equal(summary.gutsBonus, 3);
});

test('Losing all 4 lives terminates medley safely into summary', () => {
  let state = createWarioMedleyState();
  for (let i = 0; i < 4; i++) {
    state = startMedleyRound(state);
    state = { ...state, phase: 'playing' };
    state = resolveMicrogameOutcome(state, false);
    state = advanceAfterMicrogameResult(state);
  }
  assert.equal(state.lives, 0);
  assert.equal(state.phase, 'summary');
  const summary = calculateMedleySummary(state);
  assert.equal(summary.rank, 'B');
});
