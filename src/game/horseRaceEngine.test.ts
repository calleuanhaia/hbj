import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattleState, createInitialStats } from './combatEngine';
import { resolveVictoryEnding } from './endings';
import {
  createInitialHorseRaceState,
  getHorseRaceReward,
  getPostHospitalCutsceneStage,
  resolveHorseRaceStandEvolution,
  setHorseLane,
  stepHorseRace,
  TOTAL_CORPSE_FRAGMENTS,
  triggerHorseJump,
} from './horseRaceEngine';

test('Horse Race spawns 7 Saint’s Corpse fragments and collects them across lanes', () => {
  let state = createInitialHorseRaceState(true);
  assert.equal(state.fragments.length, TOTAL_CORPSE_FRAGMENTS);

  const firstFrag = state.fragments[0];
  state = setHorseLane(state, firstFrag.lane);
  state = { ...state, distance: firstFrag.distance - 5 };

  const step = stepHorseRace(state, 0.05, false);
  assert.equal(step.collectedFragments.length, 1);
  assert.equal(step.collectedFragments[0].id, firstFrag.id);
  assert.equal(
    step.nextState.fragments.filter((f) => f.collected).length,
    1
  );
});

test('Jumping clears horse race obstacles without stumbling while ground collision stumbles', () => {
  const initial = createInitialHorseRaceState(false);
  const obs = initial.obstacles[0];

  // Ground collision in same lane causes stumble
  let groundState = setHorseLane(initial, obs.lane);
  groundState = { ...groundState, distance: obs.distance - 2 };
  const groundHit = stepHorseRace(groundState, 0.05, false);
  assert.equal(groundHit.hitObstacle, true);
  assert.ok(groundHit.nextState.stumbleTimer > 0);

  // Jumping clears the exact same obstacle cleanly
  let airState = setHorseLane(initial, obs.lane);
  airState = { ...airState, distance: obs.distance - 2 };
  airState = triggerHorseJump(airState).nextState;
  airState = stepHorseRace(airState, 0.05, false).nextState; // rise above threshold
  const airClear = stepHorseRace(airState, 0.05, false);
  assert.equal(airClear.hitObstacle, false);
});

test('Collecting all 7 Saint’s Corpse fragments evolves Tusk to Act 4 and D4C to Love Train', () => {
  assert.equal(resolveHorseRaceStandEvolution('tusk', true), 'tusk_act_4');
  assert.equal(resolveHorseRaceStandEvolution('d4c', true), 'd4c_love_train');
  assert.equal(resolveHorseRaceStandEvolution('tusk', false), null);
  assert.equal(resolveHorseRaceStandEvolution('d4c', false), null);
  assert.equal(resolveHorseRaceStandEvolution('ball_breaker', true), null);

  const rewardD4C = getHorseRaceReward('d4c', 7, 1);
  assert.equal(rewardD4C.rank, 'S');
  assert.equal(rewardD4C.evolvedStandId, 'd4c_love_train');

  const rewardPartialTusk = getHorseRaceReward('tusk', 6, 1);
  assert.equal(rewardPartialTusk.rank, 'A');
  assert.equal(rewardPartialTusk.evolvedStandId, null);

  const stats = createInitialStats();
  const loveTrainBattle = createBattleState('sephiroth', stats, 'd4c_love_train', true, true);
  assert.equal(loveTrainBattle.player.activeStandId, 'd4c_love_train');
  assert.equal(loveTrainBattle.player.requiemOverdrive, true);
  assert.ok(loveTrainBattle.skills.some((s) => s.id === 'd4c_lt_ticket'));

  assert.equal(
    resolveVictoryEnding({
      standId: 'd4c_love_train',
      collectedCount: 2,
      pickedLupusFinale: false,
    }),
    'love_train_valentine'
  );
});

test('Horse Race stage only triggers after hospital exit cutscene when Steel Ball is held', () => {
  assert.equal(getPostHospitalCutsceneStage(false), 'BATTLE_INTRO');
  assert.equal(getPostHospitalCutsceneStage(true), 'HORSE_RACE');
});
