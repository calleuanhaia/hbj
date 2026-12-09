import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialKartRaceState,
  getKartStandings,
  KART_TOTAL_LAPS,
  normalizeAngle,
  placeKartAtSpline,
  sampleTrackAt,
  stepKartRace,
  TRACK_DATA,
} from './kartRaceEngine';

const IDLE_INPUT = {
  accelerate: false,
  brake: false,
  left: false,
  right: false,
  drift: false,
  useItem: false,
};

test('track spline samples smoothly wrap around the closed loop', () => {
  assert.ok(TRACK_DATA.samples.length >= 200);
  assert.ok(TRACK_DATA.trackLength > 500);
  const a = sampleTrackAt(0.0);
  const b = sampleTrackAt(1.0);
  assert.ok(Math.abs(a.x - b.x) < 0.001);
  assert.ok(Math.abs(a.z - b.z) < 0.001);
});

test('steering right genuinely rotates kart yaw and curves world trajectory rightward', () => {
  const state = createInitialKartRaceState(false, true);
  placeKartAtSpline(state.player, 0.01, 0);
  placeKartAtSpline(state.bowser, 0.5, 0);
  state.player.speed = 46;
  state.player.vx = Math.sin(state.player.yaw) * 46;
  state.player.vz = Math.cos(state.player.yaw) * 46;

  const initialYaw = state.player.yaw;
  const initialLat = state.player.lateral;

  for (let i = 0; i < 10; i++) {
    stepKartRace(
      state,
      { ...IDLE_INPUT, accelerate: true, right: true },
      0.04,
      false
    );
  }

  // Right turn decreases yaw in Y-up +Z-forward coordinates and carries the kart laterally right along its curved path
  const yawDelta = normalizeAngle(state.player.yaw - initialYaw);
  assert.ok(yawDelta < -0.25, `expected yawDelta < -0.25, got ${yawDelta}`);
  assert.ok(state.player.lateral > initialLat + 2.0);
});

test('drift charge builds across tiers with hop and unleashes mini-turbo on release', () => {
  const state = createInitialKartRaceState(false, true);
  placeKartAtSpline(state.player, 0.15, 0);
  state.player.speed = 46;
  state.player.vx = Math.sin(state.player.yaw) * 46;
  state.player.vz = Math.cos(state.player.yaw) * 46;

  // First tick triggers hop
  stepKartRace(
    state,
    { ...IDLE_INPUT, accelerate: true, right: true, drift: true },
    0.05,
    false
  );
  assert.ok(state.events.includes('hop'));
  assert.ok(state.player.hopY > 0);

  for (let i = 0; i < 24; i++) {
    stepKartRace(
      state,
      { ...IDLE_INPUT, accelerate: true, right: true, drift: true },
      0.05,
      false
    );
  }
  assert.equal(state.player.drifting, true);
  assert.ok(state.player.driftTier >= 2);

  // Release drift -> triggers mini-turbo boost
  stepKartRace(
    state,
    { ...IDLE_INPUT, accelerate: true, right: false, drift: false },
    0.05,
    false
  );
  assert.equal(state.player.drifting, false);
  assert.ok(state.player.boostTimer > 0.5);
  assert.equal(state.miniTurbosLanded, 1);
});

test('homing red capsule fired by player hits Dr. Bowser & Koopa Ambulance', () => {
  const state = createInitialKartRaceState(false, true);
  placeKartAtSpline(state.player, 0.2, 0);
  placeKartAtSpline(state.bowser, 0.23, 1.5);
  state.player.heldItem = 'red_capsule';

  stepKartRace(
    state,
    { ...IDLE_INPUT, accelerate: true, useItem: true },
    0.05,
    false
  );
  assert.equal(state.player.heldItem, null);
  assert.equal(state.projectiles.length, 1);

  for (let i = 0; i < 35; i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
    if (state.shellsHitRival > 0) break;
  }
  assert.ok(state.shellsHitRival >= 1);
  assert.ok(state.bowser.spinoutTimer > 0);
});

test('Koopa Troopa throws green shells and race resolves 1st place cleanly on lap 2', () => {
  const state = createInitialKartRaceState(true, true);
  assert.equal(state.rivals.length, 1);
  assert.equal(state.playerDriver, 'julia_house');
  assert.equal(state.player.heldItem, 'steel_ball_aura');

  // Force Koopa throw trigger
  placeKartAtSpline(state.bowser, 0.4, 0);
  placeKartAtSpline(state.player, 0.34, 0);
  state.bowserShellCooldown = 0.01;
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.ok(state.events.includes('koopa_throw'));
  assert.ok(
    state.projectiles.some((p) => p.kind === 'koopa_green_shell' && p.owner === 'bowser')
  );

  // Cross finish line ahead of Bowser & Koopa
  placeKartAtSpline(state.player, KART_TOTAL_LAPS - 0.001, 0);
  state.player.speed = 62;
  state.player.vx = Math.sin(state.player.yaw) * 62;
  state.player.vz = Math.cos(state.player.yaw) * 62;
  placeKartAtSpline(state.bowser, KART_TOTAL_LAPS - 0.15, 0);
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 'player');
  assert.equal(state.winnerDriverId, 'julia_house');
});

test('Arcade 3-kart race with CJ spawns NPC Julia & House + Bowser and applies hydraulic hop', () => {
  const cjState = createInitialKartRaceState(false, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  const juliaState = createInitialKartRaceState(false, true);

  assert.equal(cjState.playerDriver, 'cj_ps2');
  assert.equal(cjState.rivals.length, 2);
  assert.equal(cjState.rivals[0].driverId, 'bowser_koopa');
  assert.equal(cjState.rivals[1].driverId, 'julia_house');

  // CJ hydraulic hop launches higher on drift start than standard kart
  placeKartAtSpline(cjState.player, 0.1, 0);
  cjState.player.speed = 46;
  placeKartAtSpline(juliaState.player, 0.1, 0);
  juliaState.player.speed = 46;

  stepKartRace(cjState, { ...IDLE_INPUT, accelerate: true, right: true, drift: true }, 0.05, false);
  stepKartRace(juliaState, { ...IDLE_INPUT, accelerate: true, right: true, drift: true }, 0.05, false);
  assert.ok(cjState.player.hopY > juliaState.player.hopY);
});

test('CJ homing capsule hits NPC Julia & House and 3-kart standings resolve cleanly', () => {
  const state = createInitialKartRaceState(false, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  const npcJulia = state.rivals[1];
  assert.equal(npcJulia.driverId, 'julia_house');

  // Place NPC Julia directly ahead of CJ while Bowser is far ahead
  placeKartAtSpline(state.player, 0.25, 0);
  placeKartAtSpline(npcJulia, 0.275, 0.5);
  placeKartAtSpline(state.bowser, 0.65, 0);
  state.player.heldItem = 'red_capsule';

  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, useItem: true }, 0.05, false);
  assert.equal(state.projectiles[0]?.targetId, npcJulia.id);

  for (let i = 0; i < 35; i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
    if (state.shellsHitRival > 0) break;
  }
  assert.ok(state.shellsHitRival >= 1);
  assert.ok(npcJulia.spinoutTimer > 0);

  // Check standings ordering & finish resolution when NPC Julia crosses line first
  placeKartAtSpline(npcJulia, KART_TOTAL_LAPS - 0.001, 0);
  npcJulia.speed = 60;
  placeKartAtSpline(state.bowser, KART_TOTAL_LAPS - 0.1, 0);
  placeKartAtSpline(state.player, KART_TOTAL_LAPS - 0.2, 0);

  const standings = getKartStandings(state);
  assert.deepEqual(
    standings.map((r) => r.driverId),
    ['julia_house', 'bowser_koopa', 'cj_ps2']
  );

  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 'bowser');
  assert.equal(state.winnerDriverId, 'julia_house');
});

