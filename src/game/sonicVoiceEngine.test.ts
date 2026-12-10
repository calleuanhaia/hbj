import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSonicVoiceProximity,
  createSonicVoiceDirectorState,
  requestSonicVoiceCue,
  SONIC_VOICE_CLIPS,
  SONIC_VOICE_PROXIMITY_FULL_DIST,
  SONIC_VOICE_PROXIMITY_MAX_DIST,
} from './sonicVoiceEngine';

test('SONIC_VOICE_CLIPS contain valid Sonic & Tails segments across all voice categories', () => {
  const categories = new Set(SONIC_VOICE_CLIPS.map((c) => c.category));
  assert.ok(categories.has('crash_scream'));
  assert.ok(categories.has('bump'));
  assert.ok(categories.has('action'));
  assert.ok(categories.has('power_ring'));
  assert.ok(categories.has('win'));
  assert.ok(categories.has('banter'));

  for (const clip of SONIC_VOICE_CLIPS) {
    assert.ok(clip.startSec >= 0);
    assert.ok(clip.durationSec > 0.3 && clip.durationSec < 4.5);
    assert.ok(clip.lineText.trim().length > 0);
  }
});

test('computeSonicVoiceProximity grants full volume to self player and falls off smoothly to silence at max range', () => {
  const selfRes = computeSonicVoiceProximity(10, 20, Math.PI, 200, -100, true);
  assert.equal(selfRes.volume, 1);
  assert.equal(selfRes.pan, 0);
  assert.equal(selfRes.audible, true);

  const closeNpc = computeSonicVoiceProximity(
    0,
    0,
    Math.PI,
    0,
    -SONIC_VOICE_PROXIMITY_FULL_DIST * 0.5,
    false
  );
  assert.equal(closeNpc.volume, 1);
  assert.equal(closeNpc.audible, true);

  const midNpc = computeSonicVoiceProximity(0, 0, Math.PI, 8, -16, false);
  assert.ok(midNpc.volume > 0 && midNpc.volume < 1);
  assert.ok(midNpc.pan > 0);

  const farNpc = computeSonicVoiceProximity(
    0,
    0,
    Math.PI,
    0,
    -(SONIC_VOICE_PROXIMITY_MAX_DIST + 4),
    false
  );
  assert.equal(farNpc.volume, 0);
  assert.equal(farNpc.audible, false);
});

test('Sonic voice director prioritizes Chaos Emerald / win / crash lines and blocks spam', () => {
  let dir = createSonicVoiceDirectorState(0);

  // Chaos Emerald activation targets "Time for some Supersonic speed!"
  const emerald = requestSonicVoiceCue(dir, 'action', 2.0, true, {
    preferredClipId: 'sonic_action_supersonic_speed',
    bypassActionCooldown: true,
  });
  assert.equal(emerald.clip?.id, 'sonic_action_supersonic_speed');
  assert.equal(emerald.clip?.speaker, 'sonic');
  dir = emerald.director;

  // Immediate spam banter is suppressed while action voice is playing
  const blockedBanter = requestSonicVoiceCue(dir, 'banter', 2.5, true);
  assert.equal(blockedBanter.clip, null);

  // Shell hit / spinout overrides ongoing banter immediately
  const banterStart = requestSonicVoiceCue(dir, 'banter', 12.0, true);
  assert.ok(banterStart.clip !== null);
  const crashOverride = requestSonicVoiceCue(
    banterStart.director,
    'crash_scream',
    12.3,
    true
  );
  assert.ok(crashOverride.clip !== null);
  assert.equal(crashOverride.clip?.category, 'crash_scream');

  // Win line overrides active crash scream cleanly
  const winOverride = requestSonicVoiceCue(
    crashOverride.director,
    'win',
    12.7,
    true
  );
  assert.equal(winOverride.clip?.id, 'sonic_win_i_win');
});
