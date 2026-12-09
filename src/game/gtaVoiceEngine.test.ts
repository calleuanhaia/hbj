import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGtaVoiceProximity,
  createGtaVoiceDirectorState,
  GTA_VOICE_PROXIMITY_FULL_DIST,
  GTA_VOICE_PROXIMITY_MAX_DIST,
  requestGtaVoiceCue,
} from './gtaVoiceEngine';

test('computeGtaVoiceProximity returns full volume for self player and smooth distance rolloff to zero beyond max range', () => {
  const selfRes = computeGtaVoiceProximity(10, 20, Math.PI, 150, -90, true);
  assert.equal(selfRes.volume, 1);
  assert.equal(selfRes.pan, 0);
  assert.equal(selfRes.audible, true);

  const veryClose = computeGtaVoiceProximity(
    0,
    0,
    Math.PI,
    0,
    -GTA_VOICE_PROXIMITY_FULL_DIST * 0.5,
    false
  );
  assert.equal(veryClose.volume, 1);
  assert.equal(veryClose.audible, true);

  const midRange = computeGtaVoiceProximity(0, 0, Math.PI, 8, -16, false);
  const closerRange = computeGtaVoiceProximity(0, 0, Math.PI, 4, -8, false);
  assert.ok(closerRange.volume > midRange.volume);
  assert.ok(midRange.volume > 0 && midRange.volume < 1);
  assert.ok(midRange.pan > 0, 'source to the right of heading PI pans right (+)');

  const tooFar = computeGtaVoiceProximity(
    0,
    0,
    Math.PI,
    0,
    -(GTA_VOICE_PROXIMITY_MAX_DIST + 5),
    false
  );
  assert.equal(tooFar.volume, 0);
  assert.equal(tooFar.audible, false);
});

test('GTA voice director enforces anti-spam cooldowns so CJ and Big Smoke do not speak constantly', () => {
  let dir = createGtaVoiceDirectorState(0);

  const first = requestGtaVoiceCue(dir, 'banter', 5.5, true);
  assert.ok(first.clip !== null);
  assert.equal(first.clip?.category, 'banter');
  dir = first.director;

  // Immediate follow-up banter is blocked by cooldown and active speech
  const second = requestGtaVoiceCue(dir, 'banter', 8.0, true);
  assert.equal(second.clip, null);
  dir = second.director;

  // Still inside 11.5s banter cooldown
  const third = requestGtaVoiceCue(dir, 'banter', 12.0, true);
  assert.equal(third.clip, null);

  // Allowed once cooldown elapses
  const fourth = requestGtaVoiceCue(third.director, 'banter', 18.0, true);
  assert.ok(fourth.clip !== null);
  assert.notEqual(fourth.clip?.id, first.clip?.id);
});

test('crash_scream immediately overrides lower-priority banter when shell hits or kart flips, and stays silent when far away', () => {
  let dir = createGtaVoiceDirectorState(0);

  // Far away NPC does not emit audible clip
  const silentCrash = requestGtaVoiceCue(dir, 'crash_scream', 2.0, false);
  assert.equal(silentCrash.clip, null);

  // Start ambient banter
  const banter = requestGtaVoiceCue(silentCrash.director, 'banter', 6.0, true);
  assert.ok(banter.clip !== null);
  dir = banter.director;

  // Minor action cannot interrupt ongoing banter
  const actionBlocked = requestGtaVoiceCue(dir, 'action', 6.3, true);
  assert.equal(actionBlocked.clip, null);

  // Shell hit / spinout crash_scream overrides active banter immediately
  const crash = requestGtaVoiceCue(actionBlocked.director, 'crash_scream', 6.4, true);
  assert.ok(crash.clip !== null);
  assert.equal(crash.clip?.category, 'crash_scream');

  // Same-priority crash scream respects anti-clipping cooldown right after
  const immediateRepeat = requestGtaVoiceCue(crash.director, 'crash_scream', 6.9, true);
  assert.equal(immediateRepeat.clip, null);
});
