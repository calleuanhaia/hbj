import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceMix,
  BakeryState,
  calculateBakerySummary,
  completeFrostingSpot,
  createBakeryState,
  resolveBakePull,
  resolveCakeSlice,
  stepBakeryGauge,
} from './bakeryEngine';

test('Birthday Bakery progresses through all 4 Cooking Mama stations to summary', () => {
  let state = createBakeryState();
  assert.equal(state.phase, 'intro');

  state = { ...state, phase: 'mix' };
  for (let i = 0; i < 5; i++) {
    state = advanceMix(state, true);
  }
  assert.equal(state.phase, 'bake');
  assert.equal(state.mixProgress, 100);

  // Move needle into golden oven range (58..82)
  state = { ...state, ovenHeat: 70 };
  state = resolveBakePull(state);
  assert.equal(state.phase, 'frost');
  assert.equal(state.bakeScore, 350);

  const ids = state.frostingSpots.map((s) => s.id);
  for (const id of ids) {
    state = completeFrostingSpot(state, id);
  }
  assert.equal(state.phase, 'slice');

  // Center precision slice (40..60)
  state = { ...state, sliceCursor: 50 };
  state = resolveCakeSlice(state);
  assert.equal(state.phase, 'summary');
  assert.equal(state.sliceScore, 400);

  const summary = calculateBakerySummary(state);
  assert.equal(summary.grade, 'S');
  assert.equal(summary.charmBonus, 3);
});

test('Oven and slice gauges bounce safely between bounds', () => {
  let state: BakeryState = {
    ...createBakeryState(),
    phase: 'bake',
    ovenHeat: 97,
    ovenDir: 1,
  };
  state = stepBakeryGauge(state, 0.05);
  assert.ok(state.ovenHeat <= 98);
  assert.equal(state.ovenDir, -1);

  let sliceState: BakeryState = {
    ...createBakeryState(),
    phase: 'slice',
    sliceCursor: 5,
    sliceDir: -1,
  };
  sliceState = stepBakeryGauge(sliceState, 0.05);
  assert.ok(sliceState.sliceCursor >= 4);
  assert.equal(sliceState.sliceDir, 1);
});
