import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beginExplicitStandRush,
  createStandCryTracker,
  finishStandCryRush,
  getStandCryAssets,
  registerStandCryHit,
  resolveStandCryBankKey,
  RUSH_CONTINUATION_WINDOW_MS,
  RUSH_IDLE_FINISHER_DELAY_MS,
} from './standCryEngine';

test('maps all 6 classic non-SBR stands and excludes SBR stands', () => {
  assert.equal(resolveStandCryBankKey('star_platinum'), 'star_platinum');
  assert.equal(resolveStandCryBankKey('magicians_red'), 'magicians_red');
  assert.equal(resolveStandCryBankKey('crazy_diamond'), 'crazy_diamond');
  assert.equal(resolveStandCryBankKey('gold_experience'), 'gold_experience');
  assert.equal(
    resolveStandCryBankKey('gold_experience_requiem'),
    'gold_experience'
  );
  assert.equal(resolveStandCryBankKey('sticky_fingers'), 'sticky_fingers');
  assert.equal(resolveStandCryBankKey('silver_chariot'), 'silver_chariot');

  assert.equal(resolveStandCryBankKey('tusk'), null);
  assert.equal(resolveStandCryBankKey('tusk_act_4'), null);
  assert.equal(resolveStandCryBankKey('ball_breaker'), null);
  assert.equal(resolveStandCryBankKey('d4c'), null);
  assert.equal(resolveStandCryBankKey('d4c_love_train'), null);
  assert.equal(resolveStandCryBankKey('scary_monsters'), null);
  assert.equal(resolveStandCryBankKey('mandom'), null);
  assert.equal(resolveStandCryBankKey('the_world_sbr'), null);
});

test('single punch plays single cry and does not schedule rush finisher', () => {
  const t0 = createStandCryTracker();
  const res = registerStandCryHit(t0, 'star_platinum', 1000);
  assert.equal(res.action, 'play_single');
  assert.equal(res.tracker.phase, 'single');
  assert.equal(res.scheduleFinisherAfterMs, null);

  // Slow second punch after rush window stays single again
  const slowNext = registerStandCryHit(
    res.tracker,
    'star_platinum',
    1000 + RUSH_CONTINUATION_WINDOW_MS + 100
  );
  assert.equal(slowNext.action, 'play_single');
  assert.equal(slowNext.tracker.phase, 'single');
});

test('rapid punches transition single -> rush -> finisher when barrage ends', () => {
  let state = createStandCryTracker();

  const hit1 = registerStandCryHit(state, 'star_platinum', 1000);
  assert.equal(hit1.action, 'play_single');
  state = hit1.tracker;

  const hit2 = registerStandCryHit(state, 'star_platinum', 1180);
  assert.equal(hit2.action, 'start_rush');
  assert.equal(hit2.tracker.phase, 'rush');
  assert.equal(hit2.scheduleFinisherAfterMs, RUSH_IDLE_FINISHER_DELAY_MS);
  state = hit2.tracker;

  const hit3 = registerStandCryHit(state, 'star_platinum', 1320);
  assert.equal(hit3.action, 'continue_rush');
  assert.equal(hit3.tracker.hitsInBurst, 3);
  state = hit3.tracker;

  const finish = finishStandCryRush(state, 'star_platinum');
  assert.equal(finish.action, 'play_finisher');
  assert.equal(finish.tracker.phase, 'idle');
});

test('explicit rush starts rush immediately, stays idempotent while active, and plays finisher on stop', () => {
  const started = beginExplicitStandRush('sticky_fingers', 5000);
  assert.equal(started.action, 'start_rush');
  assert.equal(started.tracker.phase, 'rush');

  const sustained = beginExplicitStandRush(
    'sticky_fingers',
    5200,
    started.tracker
  );
  assert.equal(sustained.action, 'continue_rush');
  assert.equal(sustained.tracker.hitsInBurst, 2);

  const ended = finishStandCryRush(sustained.tracker, 'sticky_fingers');
  assert.equal(ended.action, 'play_finisher');
  assert.equal(ended.tracker.phase, 'idle');
});

test('stand cry asset table points to extracted audio clips or synth fire', () => {
  const sp = getStandCryAssets('star_platinum');
  assert.equal(sp.type, 'audio_files');
  assert.equal(sp.single, 'assets/stand_cries/star_platinum_single.mp3');
  assert.equal(sp.rush, 'assets/stand_cries/star_platinum_rush.mp3');
  assert.equal(sp.finisher, 'assets/stand_cries/star_platinum_finisher.mp3');
  assert.equal(sp.name, undefined);

  const sf = getStandCryAssets('sticky_fingers');
  assert.equal(sf.type, 'audio_files');
  assert.equal(sf.name, 'assets/stand_cries/sticky_fingers_name.mp3');

  const mr = getStandCryAssets('magicians_red');
  assert.equal(mr.type, 'synth_fire');
});
