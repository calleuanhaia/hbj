import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialKartRaceState,
  formatKartOrdinal,
  getKartDriverDisplayName,
  getKartDriverGenre,
  getKartItemLabel,
  getKartStandings,
  HOUSE_MD_KART_ITEMS,
  isKartItemAllowedForDriver,
  KART_TOTAL_LAPS,
  normalizeAngle,
  placeKartAtSpline,
  rollKartItemForDriver,
  sampleTrackAt,
  SONIC_SEGA_KART_ITEMS,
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

test('CJ & Big Smoke exclusively use Big Smoke AK-47 from ? boxes and never House/Mario items', () => {
  assert.equal(getKartDriverGenre('julia_house'), 'house_md');
  assert.equal(getKartDriverGenre('bowser_koopa'), 'mario_kart');
  assert.equal(getKartDriverGenre('cj_ps2'), 'gta_sa');

  // CJ never starts with steel_ball_aura even when hasSteelBall is true
  const cjWithSteelBall = createInitialKartRaceState(true, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  assert.equal(cjWithSteelBall.player.heldItem, null);

  // Rolling ? blocks across seeds only gives big_smoke_ak47 to CJ and only House M.D. items to Julia
  for (let i = 0; i < 30; i++) {
    const cjItem = rollKartItemForDriver('cj_ps2', i % 2 === 0, true, i * 0.17);
    assert.equal(cjItem, 'big_smoke_ak47');

    const juliaItem = rollKartItemForDriver('julia_house', i % 2 === 0, true, i * 0.17);
    assert.ok(juliaItem && HOUSE_MD_KART_ITEMS.includes(juliaItem));
    assert.notEqual(juliaItem, 'big_smoke_ak47');
  }

  // Genre guard blocks House/Mario items if ever present on CJ
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'vicodin_turbo'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'red_capsule'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'lupus_banana'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'steel_ball_aura'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'big_smoke_ak47'), true);

  // Driving through a ? box cluster as CJ grants big_smoke_ak47 AND triggers automatic draw + fire!
  const box = cjWithSteelBall.itemBoxes[0];
  placeKartAtSpline(cjWithSteelBall.player, box.s, box.lateral);
  stepKartRace(cjWithSteelBall, { ...IDLE_INPUT, accelerate: true }, 0.04, true);
  assert.equal(cjWithSteelBall.player.heldItem, 'big_smoke_ak47');
  assert.ok(cjWithSteelBall.player.smokeDrawTimer > 0);
  assert.ok(cjWithSteelBall.events.includes('item_pickup'));

  // Without pressing useItem, Big Smoke completes his quick draw and opens fire automatically!
  let autoFireCount = 0;
  for (let t = 0; t < 24; t++) {
    stepKartRace(cjWithSteelBall, { ...IDLE_INPUT, accelerate: true }, 0.04, true);
    if (cjWithSteelBall.events.includes('ak47_fire')) autoFireCount += 1;
  }
  assert.equal(autoFireCount, 5);
  assert.equal(cjWithSteelBall.player.heldItem, null);
  assert.ok(cjWithSteelBall.player.smokeFireTimer > 0);
});

test('Big Smoke fires AK-47 burst while CJ keeps steering and hits NPC Julia & House', () => {
  const state = createInitialKartRaceState(false, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  const npcJulia = state.rivals[1];
  assert.equal(npcJulia.driverId, 'julia_house');

  // Place NPC Julia directly ahead of CJ while Bowser is far ahead
  placeKartAtSpline(state.player, 0.25, 0);
  state.player.speed = 48;
  state.player.vx = Math.sin(state.player.yaw) * 48;
  state.player.vz = Math.cos(state.player.yaw) * 48;
  const startYaw = state.player.yaw;

  placeKartAtSpline(npcJulia, 0.295, 0.5);
  placeKartAtSpline(state.bowser, 0.65, 0);
  state.player.heldItem = 'big_smoke_ak47';

  // Fire AK-47 while steering right: CJ keeps steering AND Big Smoke shoots!
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, right: true, useItem: true }, 0.05, false);
  assert.equal(state.player.heldItem, null);
  assert.ok(state.events.includes('ak47_fire'));
  assert.equal(state.projectiles[0]?.kind, 'ak47_bullet');
  assert.equal(state.projectiles[0]?.targetId, npcJulia.id);
  assert.ok(state.player.smokeFireTimer > 0.3);
  assert.ok(state.player.akBurstShotsRemaining >= 1);
  assert.ok(normalizeAngle(state.player.yaw - startYaw) < -0.02);

  // Step through burst & bullet travel until AK-47 burst impacts rival
  let akEvents = 1;
  for (let i = 0; i < 35; i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true, right: true }, 0.05, false);
    if (state.events.includes('ak47_fire')) akEvents += 1;
    if (state.shellsHitRival > 0 && akEvents >= 5) break;
  }
  assert.equal(akEvents, 5);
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

test('CJ and Big Smoke emit gta_crash_scream on shell spinouts and gta_bump on collisions for both player and NPC', () => {
  // Case 1: Player is Julia & House, CJ & Big Smoke are NPCs
  const asJulia = createInitialKartRaceState(false, true, {
    playerDriver: 'julia_house',
    extraRivalDrivers: ['cj_ps2'],
  });
  const npcCj = asJulia.rivals.find((r) => r.driverId === 'cj_ps2')!;
  assert.ok(npcCj);

  // Side-by-side kart bump between player and NPC CJ triggers gta_bump
  placeKartAtSpline(asJulia.player, 0.2, 0);
  placeKartAtSpline(npcCj, 0.201, 0.6);
  stepKartRace(asJulia, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.ok(asJulia.events.includes('gta_bump'));

  // Projectile hitting NPC CJ triggers spinout + gta_crash_scream
  asJulia.projectiles.push({
    id: 777,
    kind: 'red_capsule',
    owner: 'player',
    targetId: npcCj.id,
    s: npcCj.s,
    lateral: npcCj.lateral,
    speedS: 0,
    lateralVel: 0,
    ttl: 2,
  });
  stepKartRace(asJulia, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.ok(asJulia.events.includes('gta_crash_scream'));
  assert.ok(npcCj.spinoutTimer > 0);

  // Case 2: Player IS CJ & Big Smoke and gets hit by Koopa green shell
  const asCj = createInitialKartRaceState(false, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  placeKartAtSpline(asCj.player, 0.3, 0);
  asCj.projectiles.push({
    id: 888,
    kind: 'koopa_green_shell',
    owner: 'bowser',
    s: asCj.player.s,
    lateral: asCj.player.lateral,
    speedS: 0,
    lateralVel: 0,
    ttl: 2,
  });
  stepKartRace(asCj, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.ok(asCj.events.includes('gta_crash_scream'));
  assert.ok(asCj.player.spinoutTimer > 0);
});

test('Sonic & Tails Speed Star: Chaos Emerald only boosts car, Power Ring waits for click and hits nearest enemy', () => {
  assert.equal(formatKartOrdinal(1), '1ST');
  assert.equal(formatKartOrdinal(2), '2ND');
  assert.equal(formatKartOrdinal(3), '3RD');
  assert.equal(formatKartOrdinal(4), '4TH');
  assert.equal(getKartDriverGenre('sonic_md'), 'sonic_sega');
  assert.equal(getKartDriverDisplayName('sonic_md', true), 'Sonic & Tails');
  assert.equal(getKartItemLabel('sonic_chaos_boost'), 'Chaos Emerald');
  assert.equal(getKartItemLabel('tails_power_volley'), 'Power Ring');
  assert.deepEqual([...SONIC_SEGA_KART_ITEMS], [
    'tails_power_volley',
    'sonic_chaos_boost',
  ]);

  const state = createInitialKartRaceState(true, true, {
    playerDriver: 'sonic_md',
    extraRivalDrivers: ['julia_house', 'cj_ps2'],
  });
  assert.equal(state.playerDriver, 'sonic_md');
  assert.equal(state.rivals.length, 3);
  assert.deepEqual(
    [state.player.driverId, ...state.rivals.map((r) => r.driverId)],
    ['sonic_md', 'bowser_koopa', 'julia_house', 'cj_ps2']
  );
  // Sonic & Tails do not start with House's Steel Ball Aura
  assert.equal(state.player.heldItem, null);

  // ? Boxes only roll Sonic/Tails SEGA items and genre guard rejects other universes
  const rolledSet = new Set<string>();
  for (let i = 0; i < 24; i++) {
    const rolled = rollKartItemForDriver('sonic_md', i % 2 === 0, true, i * 0.23);
    assert.ok(rolled !== null);
    assert.ok(SONIC_SEGA_KART_ITEMS.includes(rolled));
    rolledSet.add(rolled);
  }
  assert.ok(rolledSet.has('tails_power_volley'));
  assert.ok(rolledSet.has('sonic_chaos_boost'));
  assert.equal(isKartItemAllowedForDriver('sonic_md', 'tails_power_volley'), true);
  assert.equal(isKartItemAllowedForDriver('sonic_md', 'sonic_chaos_boost'), true);
  assert.equal(isKartItemAllowedForDriver('sonic_md', 'big_smoke_ak47'), false);
  assert.equal(isKartItemAllowedForDriver('sonic_md', 'vicodin_turbo'), false);
  assert.equal(isKartItemAllowedForDriver('julia_house', 'tails_power_volley'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'sonic_chaos_boost'), false);

  // Picking up Power Ring on a ? Box stores it without auto-firing
  placeKartAtSpline(state.player, 0.2, 0);
  const box = state.itemBoxes[0];
  box.respawnTimer = 0;
  box.s = state.player.s;
  box.lateral = state.player.lateral;
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.ok(
    state.player.heldItem === 'tails_power_volley' ||
      state.player.heldItem === 'sonic_chaos_boost'
  );
  assert.equal(
    state.projectiles.some((proj) => proj.kind === 'tails_energy_orb'),
    false
  );

  // Activating sonic_chaos_boost ONLY accelerates the car (no Power Ring thrown)
  state.projectiles = [];
  state.player.heldItem = 'sonic_chaos_boost';
  stepKartRace(
    state,
    { ...IDLE_INPUT, accelerate: true, useItem: true },
    0.05,
    true
  );
  assert.equal(state.player.heldItem, null);
  assert.ok(state.events.includes('boost'));
  assert.equal(state.events.includes('tails_power_throw'), false);
  assert.ok(state.player.boostTimer > 2.0);
  assert.ok(state.player.starAuraTimer > 2.0);
  assert.equal(state.bannerText, 'SONIC: CHAOS EMERALD TURBO!');
  assert.equal(
    state.projectiles.some((proj) => proj.kind === 'tails_energy_orb'),
    false
  );

  // Clicking / useItem with tails_power_volley throws 1 Power Ring at the strictly nearest rival
  state.projectiles = [];
  state.player.boostTimer = 0;
  state.player.starAuraTimer = 0;
  placeKartAtSpline(state.player, 0.3, 0);
  placeKartAtSpline(state.bowser, 0.38, 0); // further ahead
  const cjRival = state.rivals.find((r) => r.driverId === 'cj_ps2')!;
  const juliaRival = state.rivals.find((r) => r.driverId === 'julia_house')!;
  placeKartAtSpline(juliaRival, 0.42, 0); // far ahead
  placeKartAtSpline(cjRival, 0.285, 0); // closest enemy (slightly behind)
  state.player.heldItem = 'tails_power_volley';

  let sawTailsThrow = 0;
  let sawHitBanner: string | null = null;
  for (let i = 0; i < 30; i++) {
    stepKartRace(
      state,
      { ...IDLE_INPUT, accelerate: true, useItem: i === 0 },
      0.05,
      true
    );
    sawTailsThrow += state.events.filter((e) => e === 'tails_power_throw').length;
    if (state.bannerText?.startsWith('TAILS POWER RING HIT ')) {
      sawHitBanner = state.bannerText;
    }
  }
  assert.equal(sawTailsThrow, 1);
  assert.ok(state.shellsHitRival >= 1);
  assert.ok(cjRival.spinoutTimer > 0);
  assert.equal(state.bowser.spinoutTimer, 0);
  assert.ok(sawHitBanner?.startsWith('TAILS POWER RING HIT '));
});




