import assert from 'node:assert/strict';
import test from 'node:test';
import { STANDS } from './combatEngine';
import {
  applyTuckerAct,
  applyTuckerFightBarResult,
  applyTuckerItem,
  applyTuckerRushHit,
  completeTuckerBulletWave,
  createTuckerBattleState,
  getTuckerStandFate,
  openTuckerZipper,
} from './tuckerBattleEngine';

test('every Stand has a tailored Shou Tucker fate', () => {
  for (const stand of STANDS) {
    const fate = getTuckerStandFate(stand.id);
    assert.equal(fate.standId, stand.id);
    assert.equal(fate.beatdownMode, 'punches');
    assert.ok(fate.headline.length > 0);
    assert.ok(fate.epilogue.length > 0);
  }
  assert.equal(getTuckerStandFate('sticky_fingers').fateKind, 'sticky_zippers');
  assert.equal(
    getTuckerStandFate('gold_experience_requiem').fateKind,
    'ger_infinite_death'
  );
  assert.equal(
    getTuckerStandFate('tusk_act_4').fateKind,
    'tusk_infinite_rotation'
  );
});

test('sticky_fingers beats Tucker down with punches first, then requires opening 4 zippers', () => {
  let state = createTuckerBattleState('sticky_fingers');
  state = { ...state, phase: 'FINAL_RUSH' };

  let safety = 0;
  while (state.phase === 'FINAL_RUSH' && safety < 120) {
    state = applyTuckerRushHit(state, 50, 50);
    safety += 1;
  }

  assert.ok(safety >= 40, `Expected long beatdown (>= 40 hits), got ${safety}`);
  assert.equal(state.phase, 'ZIPPER_FINISH');
  assert.equal(state.rushHp, 0);

  state = openTuckerZipper(state);
  state = openTuckerZipper(state);
  state = openTuckerZipper(state);
  assert.equal(state.phase, 'ZIPPER_FINISH');
  state = openTuckerZipper(state);
  assert.equal(state.phase, 'STAND_FATE');
  assert.equal(state.zippersOpened, 4);
});

test('GER and Tusk Act 4 transition from long punch rush straight to their custom fates', () => {
  for (const standId of ['gold_experience_requiem', 'tusk_act_4'] as const) {
    let state = createTuckerBattleState(standId);
    state = { ...state, phase: 'FINAL_RUSH' };
    let safety = 0;
    while (state.phase === 'FINAL_RUSH' && safety < 120) {
      state = applyTuckerRushHit(state, 48, 46);
      safety += 1;
    }
    assert.ok(safety >= 38);
    assert.equal(state.phase, 'STAND_FATE');
  }
});

test('Undertale turn loop: FIGHT, ACT, ITEM, and wave defeat behave properly', () => {
  let state = createTuckerBattleState('star_platinum');
  assert.equal(state.phase, 'ENEMY_DIALOGUE');

  state = completeTuckerBulletWave(state, 70, 2);
  assert.equal(state.phase, 'PLAYER_MENU');
  assert.equal(state.guard, 94);

  state = applyTuckerItem(state, 'vicodin_mint');
  assert.equal(state.hp, 92);
  assert.equal(state.phase, 'ENEMY_DIALOGUE');

  state = completeTuckerBulletWave(state, 60, 1);
  state = applyTuckerAct(state, 'expose');
  assert.equal(state.speedScaleNextWave, 0.84);
  assert.equal(state.phase, 'ENEMY_DIALOGUE');

  state = { ...state, phase: 'FIGHT_BAR', guard: 18 };
  state = applyTuckerFightBarResult(state, 50);
  assert.equal(state.guard, 0);
  assert.equal(state.phase, 'FINAL_RUSH');

  const defeated = completeTuckerBulletWave(
    createTuckerBattleState('star_platinum'),
    0,
    5
  );
  assert.equal(defeated.phase, 'DEFEAT');
});
