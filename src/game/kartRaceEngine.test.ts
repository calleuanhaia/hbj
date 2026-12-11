import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialKartRaceState,
  formatKartOrdinal,
  getKartDriverDisplayName,
  getKartDriverGenre,
  getKartItemLabel,
  getKartStandings,
  getKartTrackDefinition,
  GREEN_HILL_TRACK_DATA,
  GTA_SA_KART_ITEMS,
  HOUSE_MD_KART_ITEMS,
  isJohnnyKartUnlockedState,
  isKartItemAllowedForDriver,
  JOHNNY_KART_UNLOCK_STORAGE_KEY,
  KART_TOTAL_LAPS,
  loadJohnnyKartUnlock,
  normalizeAngle,
  pickGyroSteelBallTarget,
  placeKartAtSpline,
  rollKartItemForDriver,
  sampleTrackAt,
  saveJohnnyKartUnlock,
  SBR_JOHNNY_KART_ITEMS,
  SONIC_SEGA_KART_ITEMS,
  STEEL_BALL_UNLOCK_ENDINGS,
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

test('CJ & Big Smoke exclusively use GTA SA items (AK-47 & Molotov) from ? boxes and never House/Mario items', () => {
  assert.equal(getKartDriverGenre('julia_house'), 'house_md');
  assert.equal(getKartDriverGenre('bowser_koopa'), 'mario_kart');
  assert.equal(getKartDriverGenre('cj_ps2'), 'gta_sa');
  assert.deepEqual([...GTA_SA_KART_ITEMS], ['big_smoke_ak47', 'big_smoke_molotov']);
  assert.equal(getKartItemLabel('big_smoke_molotov'), 'Molotov');

  // CJ never starts with steel_ball_aura even when hasSteelBall is true
  const cjWithSteelBall = createInitialKartRaceState(true, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house'],
  });
  assert.equal(cjWithSteelBall.player.heldItem, null);

  // Rolling ? blocks across seeds only gives GTA SA items to CJ and only House M.D. items to Julia
  const rolledCjItems = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const cjItem = rollKartItemForDriver('cj_ps2', i % 2 === 0, true, i * 0.17);
    assert.ok(cjItem && GTA_SA_KART_ITEMS.includes(cjItem));
    rolledCjItems.add(cjItem);

    const juliaItem = rollKartItemForDriver('julia_house', i % 2 === 0, true, i * 0.17);
    assert.ok(juliaItem && HOUSE_MD_KART_ITEMS.includes(juliaItem));
    assert.ok(!GTA_SA_KART_ITEMS.includes(juliaItem));
  }
  assert.ok(rolledCjItems.has('big_smoke_ak47'));
  assert.ok(rolledCjItems.has('big_smoke_molotov'));

  // Genre guard blocks House/Mario/SBR/Sonic items if ever present on CJ
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'vicodin_turbo'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'red_capsule'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'lupus_banana'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'steel_ball_aura'), false);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'big_smoke_ak47'), true);
  assert.equal(isKartItemAllowedForDriver('cj_ps2', 'big_smoke_molotov'), true);
  assert.equal(isKartItemAllowedForDriver('julia_house', 'big_smoke_molotov'), false);
  assert.equal(isKartItemAllowedForDriver('sonic_md', 'big_smoke_molotov'), false);
  assert.equal(isKartItemAllowedForDriver('johnny_sbr', 'big_smoke_molotov'), false);

  // Driving through a ? box behind rival as CJ rolls big_smoke_ak47 AND triggers automatic draw + fire!
  placeKartAtSpline(cjWithSteelBall.bowser, 0.35, 0);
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

test('Sonic & Tails emit voice events for Chaos Emerald boost, Power Ring hit, bump, shell crash, and win', () => {
  // Player Sonic: Chaos Emerald, Power Ring hit, and finish-line win
  const asSonic = createInitialKartRaceState(false, true, {
    playerDriver: 'sonic_md',
    extraRivalDrivers: ['julia_house', 'cj_ps2'],
  });
  placeKartAtSpline(asSonic.player, 0.25, 0);
  placeKartAtSpline(asSonic.bowser, 0.27, 0);
  asSonic.player.heldItem = 'sonic_chaos_boost';
  stepKartRace(
    asSonic,
    { ...IDLE_INPUT, accelerate: true, useItem: true },
    0.05,
    true
  );
  assert.ok(asSonic.events.includes('sonic_emerald_boost'));

  // Power Ring hit emits sonic_power_hit
  asSonic.player.heldItem = 'tails_power_volley';
  let sawPowerHit = false;
  for (let i = 0; i < 30; i++) {
    stepKartRace(
      asSonic,
      { ...IDLE_INPUT, accelerate: true, useItem: i === 0 },
      0.05,
      true
    );
    if (asSonic.events.includes('sonic_power_hit')) {
      sawPowerHit = true;
      break;
    }
  }
  assert.equal(sawPowerHit, true);

  // Finish-line 1st place emits sonic_win alongside finish_win
  placeKartAtSpline(asSonic.player, KART_TOTAL_LAPS - 0.001, 0);
  asSonic.player.speed = 65;
  asSonic.player.vx = Math.sin(asSonic.player.yaw) * 65;
  asSonic.player.vz = Math.cos(asSonic.player.yaw) * 65;
  placeKartAtSpline(asSonic.bowser, KART_TOTAL_LAPS - 0.2, 0);
  stepKartRace(asSonic, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.ok(asSonic.events.includes('finish_win'));
  assert.ok(asSonic.events.includes('sonic_win'));

  // NPC Sonic: side bump emits sonic_bump and shell crash emits sonic_crash_scream
  const asCj = createInitialKartRaceState(false, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['sonic_md'],
  });
  const npcSonic = asCj.rivals.find((r) => r.driverId === 'sonic_md')!;
  assert.ok(npcSonic);
  placeKartAtSpline(asCj.player, 0.2, 0);
  placeKartAtSpline(npcSonic, 0.201, 0.6);
  stepKartRace(asCj, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.ok(asCj.events.includes('sonic_bump'));

  asCj.projectiles.push({
    id: 901,
    kind: 'koopa_green_shell',
    owner: 'bowser',
    s: npcSonic.s,
    lateral: npcSonic.lateral,
    speedS: 0,
    lateralVel: 0,
    ttl: 2,
  });
  stepKartRace(asCj, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.ok(asCj.events.includes('sonic_crash_scream'));
  assert.ok(npcSonic.spinoutTimer > 0);
});

test('Johnny & Gyro unlock with Steel Ball endings, sprint behind wheelchair, and throw Steel Ball ahead or behind in 1st', () => {
  assert.equal(getKartDriverGenre('johnny_sbr'), 'sbr_johnny');
  assert.equal(getKartDriverDisplayName('johnny_sbr'), 'Johnny & Gyro');

  // Unlock condition: false with unrelated endings, true with Steel Ball endings or saved storage flag
  assert.equal(isJohnnyKartUnlockedState([], false), false);
  assert.equal(isJohnnyKartUnlockedState(['perfect_diagnosis', 'lupus_discharge'], false), false);
  for (const ending of STEEL_BALL_UNLOCK_ENDINGS) {
    assert.equal(isJohnnyKartUnlockedState([ending], false), true);
  }
  assert.equal(isJohnnyKartUnlockedState([], true), true);

  // Storage round-trip check
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    },
  };
  try {
    assert.equal(loadJohnnyKartUnlock(), false);
    assert.equal(saveJohnnyKartUnlock(false), false);
    assert.equal(store.get(JOHNNY_KART_UNLOCK_STORAGE_KEY), undefined);
    assert.equal(saveJohnnyKartUnlock(true), true);
    assert.equal(store.get(JOHNNY_KART_UNLOCK_STORAGE_KEY), 'unlocked');
    assert.equal(loadJohnnyKartUnlock(), true);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }

  // Strict genre isolation: Johnny & Gyro roll Steel Ball or Tusk Nails
  const state = createInitialKartRaceState(true, true, {
    playerDriver: 'johnny_sbr',
    extraRivalDrivers: ['julia_house', 'cj_ps2', 'sonic_md'],
  });
  assert.equal(state.playerDriver, 'johnny_sbr');
  assert.equal(state.player.gyroThrowTimer, 0);
  assert.equal(state.player.johnnyNailTimer, 0);
  assert.deepEqual(
    [state.player.driverId, ...state.rivals.map((r) => r.driverId)],
    ['johnny_sbr', 'bowser_koopa', 'julia_house', 'cj_ps2', 'sonic_md']
  );

  assert.deepEqual([...SBR_JOHNNY_KART_ITEMS], ['gyro_steel_ball', 'johnny_tusk_nails']);
  assert.equal(getKartItemLabel('gyro_steel_ball'), 'Steel Ball');
  assert.equal(getKartItemLabel('johnny_tusk_nails'), 'Tusk Nails');
  const rolledJohnnyItems = new Set<string>();
  for (let i = 0; i < 12; i++) {
    const rolled = rollKartItemForDriver('johnny_sbr', i % 2 === 0, true, i * 0.19);
    assert.ok(rolled && SBR_JOHNNY_KART_ITEMS.includes(rolled));
    rolledJohnnyItems.add(rolled);
  }
  assert.ok(rolledJohnnyItems.has('gyro_steel_ball'));
  assert.ok(rolledJohnnyItems.has('johnny_tusk_nails'));
  assert.equal(isKartItemAllowedForDriver('johnny_sbr', 'gyro_steel_ball'), true);
  assert.equal(isKartItemAllowedForDriver('johnny_sbr', 'johnny_tusk_nails'), true);
  for (const item of [...HOUSE_MD_KART_ITEMS, ...SONIC_SEGA_KART_ITEMS, ...GTA_SA_KART_ITEMS] as const) {
    assert.equal(isKartItemAllowedForDriver('johnny_sbr', item), false);
    assert.equal(isKartItemAllowedForDriver('julia_house', 'gyro_steel_ball'), false);
    assert.equal(isKartItemAllowedForDriver('julia_house', 'johnny_tusk_nails'), false);
    assert.equal(isKartItemAllowedForDriver('sonic_md', 'gyro_steel_ball'), false);
    assert.equal(isKartItemAllowedForDriver('sonic_md', 'johnny_tusk_nails'), false);
    assert.equal(isKartItemAllowedForDriver('cj_ps2', 'gyro_steel_ball'), false);
    assert.equal(isKartItemAllowedForDriver('cj_ps2', 'johnny_tusk_nails'), false);
  }

  // Driving through a ? box grants SBR item without auto-firing
  placeKartAtSpline(state.player, 0.2, 0);
  const box = state.itemBoxes[0];
  box.respawnTimer = 0;
  box.s = state.player.s;
  box.lateral = state.player.lateral;
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.ok(state.player.heldItem && SBR_JOHNNY_KART_ITEMS.includes(state.player.heldItem));
  assert.equal(state.projectiles.length, 0);
  assert.ok(state.events.includes('item_pickup'));

  // Place rivals ahead (0.26, 0.38) and behind (0.12): Steel Ball targets the first rival ahead!
  state.player.heldItem = 'gyro_steel_ball';
  placeKartAtSpline(state.rivals[0], 0.38, -2); // bowser
  placeKartAtSpline(state.rivals[1], 0.26, 3);  // first ahead
  placeKartAtSpline(state.rivals[2], 0.12, 0);  // behind
  placeKartAtSpline(state.rivals[3], 0.14, 1);  // behind
  const firstAhead = pickGyroSteelBallTarget(state.player, state.rivals);
  assert.equal(firstAhead.target?.id, state.rivals[1].id);
  assert.equal(firstAhead.direction, 1);

  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, useItem: true }, 0.05, true);
  assert.equal(state.player.heldItem, null);
  assert.ok(state.player.gyroThrowTimer > 0.7);
  assert.ok(state.events.includes('gyro_throw'));
  assert.equal(state.bannerText, 'GYRO: STEEL BALL THROW!');
  const fwdBall = state.projectiles.find((pr) => pr.kind === 'gyro_steel_ball');
  assert.ok(fwdBall);
  assert.equal(fwdBall.targetId, state.rivals[1].id);
  assert.ok(fwdBall.speedS > 0);

  // Step simulation until Steel Ball hits that rival ahead
  for (let i = 0; i < 40 && state.projectiles.some((pr) => pr.kind === 'gyro_steel_ball'); i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  }
  assert.ok(state.rivals[1].spinoutTimer > 0);

  // When player is in 1st place (no rivals ahead), Gyro throws backward at the closest rival behind!
  state.projectiles = [];
  state.rivals.forEach((r) => {
    r.spinoutTimer = 0;
  });
  placeKartAtSpline(state.player, 0.75, 0);
  placeKartAtSpline(state.rivals[0], 0.4, 0);
  placeKartAtSpline(state.rivals[1], 0.55, 1);
  placeKartAtSpline(state.rivals[2], 0.71, -2); // closest behind
  placeKartAtSpline(state.rivals[3], 0.62, 2);
  const behindChoice = pickGyroSteelBallTarget(state.player, state.rivals);
  assert.equal(behindChoice.target?.id, state.rivals[2].id);
  assert.equal(behindChoice.direction, -1);

  state.player.heldItem = 'gyro_steel_ball';
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, useItem: true }, 0.05, true);
  assert.equal(state.bannerText, 'GYRO: BACK-SPIN STEEL BALL!');
  const backBall = state.projectiles.find((pr) => pr.kind === 'gyro_steel_ball');
  assert.ok(backBall);
  assert.equal(backBall.targetId, state.rivals[2].id);
  assert.ok(backBall.speedS < 0);

  for (let i = 0; i < 40 && state.projectiles.some((pr) => pr.kind === 'gyro_steel_ball'); i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  }
  assert.ok(state.rivals[2].spinoutTimer > 0);

  // Boost pad accelerates Johnny & Gyro and crossing finish line in 1st triggers their win banner
  const pad = state.boostPads[0];
  placeKartAtSpline(state.player, pad.s, pad.lateral);
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.ok(state.player.boostTimer > 0);

  placeKartAtSpline(state.player, KART_TOTAL_LAPS - 0.001, 0);
  state.player.speed = 60;
  state.player.vx = Math.sin(state.player.yaw) * 60;
  state.player.vz = Math.cos(state.player.yaw) * 60;
  for (const rival of state.rivals) {
    placeKartAtSpline(rival, KART_TOTAL_LAPS - 0.2, 0);
  }
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 'player');
  assert.equal(state.winnerDriverId, 'johnny_sbr');
  assert.equal(state.bannerText, '1ST PLACE! JOHNNY & GYRO WON THE RUN!');
});

test('Big Smoke throws Molotov backward, explodes in AoE blast, and spins out rivals in radius', () => {
  const state = createInitialKartRaceState(false, true, {
    playerDriver: 'cj_ps2',
    extraRivalDrivers: ['julia_house', 'sonic_md'],
  });
  const npcJulia = state.rivals[1];
  const npcSonic = state.rivals[2];

  // CJ holds Molotov ahead of Bowser & Julia, while Sonic is far ahead outside rear blast radius
  placeKartAtSpline(state.player, 0.5, 0);
  placeKartAtSpline(state.bowser, 0.464, -1.2);
  placeKartAtSpline(npcJulia, 0.462, 2.8);
  placeKartAtSpline(npcSonic, 0.85, 0);
  state.player.heldItem = 'big_smoke_molotov';

  // Must wait for manual activation (button press) rather than auto-firing
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, useItem: false }, 0.05, false);
  assert.equal(state.player.heldItem, 'big_smoke_molotov');
  assert.equal(state.player.smokeMolotovThrowTimer, 0);

  // Trigger manual throw: Big Smoke throws bottle backward and enters throw animation
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, useItem: true }, 0.05, false);
  assert.equal(state.player.heldItem, null);
  assert.ok(state.player.smokeMolotovThrowTimer > 0.5);
  assert.ok(state.events.includes('molotov_throw'));
  assert.equal(state.bannerText, 'BIG SMOKE THREW A MOLOTOV!');
  const bottle = state.projectiles.find((pr) => pr.kind === 'molotov_bottle');
  assert.ok(bottle);
  assert.ok(bottle.speedS < 0);

  // Step until bottle detonates into AoE fire blast and spins out both rivals inside blast radius
  let exploded = false;
  for (let i = 0; i < 20; i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
    if (state.events.includes('molotov_explode')) exploded = true;
    if (state.projectiles.some((pr) => pr.kind === 'molotov_fire_blast')) break;
  }
  assert.ok(exploded);
  assert.ok(state.projectiles.some((pr) => pr.kind === 'molotov_fire_blast'));
  assert.ok(state.bowser.spinoutTimer > 0);
  assert.ok(npcJulia.spinoutTimer > 0);
  assert.equal(npcSonic.spinoutTimer, 0);
});

test('Johnny fires 3-shot homing Tusk Nail barrage with brief Spin boost and spins out rival', () => {
  const state = createInitialKartRaceState(true, true, {
    playerDriver: 'johnny_sbr',
    extraRivalDrivers: ['julia_house'],
  });
  const npcJulia = state.rivals[1];

  placeKartAtSpline(state.player, 0.3, 0);
  placeKartAtSpline(npcJulia, 0.36, 1.8);
  placeKartAtSpline(state.bowser, 0.7, 0);
  state.player.heldItem = 'johnny_tusk_nails';

  // Manual trigger fires shot #1, starts 2 follow-up shots, raises Johnny firing timer, and gives Spin burst
  stepKartRace(state, { ...IDLE_INPUT, accelerate: true, useItem: true }, 0.05, true);
  assert.equal(state.player.heldItem, null);
  assert.ok(state.events.includes('tusk_nail_fire'));
  assert.ok(state.player.johnnyNailTimer > 0.5);
  assert.ok(state.player.boostTimer > 0.5);
  assert.equal(state.player.johnnyNailShotsRemaining, 2);
  assert.equal(state.bannerText, 'JOHNNY: TUSK NAIL BARRAGE!');

  let totalNailShots = 1;
  for (let i = 0; i < 40; i++) {
    stepKartRace(state, { ...IDLE_INPUT, accelerate: true }, 0.05, true);
    if (state.events.includes('tusk_nail_fire')) totalNailShots += 1;
    if (totalNailShots >= 3 && npcJulia.spinoutTimer > 0) break;
  }
  assert.equal(totalNailShots, 3);
  assert.ok(npcJulia.spinoutTimer > 0);
  assert.ok(state.shellsHitRival >= 1);
});

test('Green Hill Zone Arcade circuit is extended, builds two non-overlapping 360 loops, and traverses upside-down smoothly', () => {
  // Default (Story Mode) must always default to mt_differential
  const storyDefault = createInitialKartRaceState(true, true);
  assert.equal(storyDefault.trackId, 'mt_differential');
  assert.equal(getKartTrackDefinition('green_hill_zone').shortName, 'Green Hill Zone');

  // Significantly longer track than Mt. Differential + smooth closure
  assert.ok(GREEN_HILL_TRACK_DATA.samples.length >= 600);
  assert.ok(GREEN_HILL_TRACK_DATA.trackLength > 1800);
  assert.ok(GREEN_HILL_TRACK_DATA.trackLength > TRACK_DATA.trackLength * 1.45);
  const ghStart = sampleTrackAt(0.0, 'green_hill_zone');
  const ghWrap = sampleTrackAt(1.0, 'green_hill_zone');
  assert.ok(Math.abs(ghStart.x - ghWrap.x) < 0.001);
  assert.ok(Math.abs(ghStart.z - ghWrap.z) < 0.001);

  // Two distinct 360-degree vertical loop segments that invert overhead (uy < -0.9) and climb > 40 units
  const loopSamples = GREEN_HILL_TRACK_DATA.samples.filter((p) => p.isLoop);
  assert.ok(loopSamples.length > 60);
  assert.ok(loopSamples.some((p) => p.uy < -0.9));
  assert.ok(loopSamples.some((p) => p.y > 40));

  // Verify helix separation inside both loops (no self-intersection when s differs by >= 0.025)
  let loopClusters = 0;
  let inCluster = false;
  for (const p of GREEN_HILL_TRACK_DATA.samples) {
    if (p.isLoop && !inCluster) {
      loopClusters += 1;
      inCluster = true;
    } else if (!p.isLoop) {
      inCluster = false;
    }
  }
  assert.equal(loopClusters, 2);

  for (let i = 0; i < GREEN_HILL_TRACK_DATA.samples.length; i++) {
    const a = GREEN_HILL_TRACK_DATA.samples[i];
    if (!a.isLoop) continue;
    for (let j = i + 1; j < GREEN_HILL_TRACK_DATA.samples.length; j++) {
      const b = GREEN_HILL_TRACK_DATA.samples[j];
      const ds = Math.min(Math.abs(a.s - b.s), 1 - Math.abs(a.s - b.s));
      if (ds < 0.025) continue;
      const dist3d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      assert.ok(
        dist3d >= 26,
        `Loop lane overlap detected at s=${a.s.toFixed(3)} vs ${b.s.toFixed(3)}: dist=${dist3d.toFixed(2)}`
      );
    }
  }

  // Race state uses Green Hill spline & completes Loop #1 smoothly without stalling or snapping
  const ghState = createInitialKartRaceState(false, true, {
    playerDriver: 'sonic_md',
    extraRivalDrivers: ['julia_house', 'cj_ps2'],
    trackId: 'green_hill_zone',
  });
  assert.equal(ghState.trackId, 'green_hill_zone');
  const entryPad = ghState.boostPads.find((p) => p.id === 'gh_pad_loop1_entry');
  assert.ok(entryPad);
  placeKartAtSpline(ghState.player, entryPad.s, 0, 'green_hill_zone');
  let sawInvertedApex = false;
  let exitedLoopSpeed = 0;
  let exitedLoopLateral = 999;
  for (let i = 0; i < 80; i++) {
    stepKartRace(ghState, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
    const curPt = sampleTrackAt(ghState.player.s, 'green_hill_zone');
    if (curPt.isLoop && curPt.uy < -0.85) {
      sawInvertedApex = true;
    }
    if (sawInvertedApex && !curPt.isLoop) {
      exitedLoopSpeed = ghState.player.speed;
      exitedLoopLateral = ghState.player.lateral;
      break;
    }
  }
  assert.equal(sawInvertedApex, true);
  assert.ok(exitedLoopSpeed >= 48);
  assert.ok(Math.abs(exitedLoopLateral) < 2.5);

  // Coastal ramp/spring jump triggers Green Hill banner & boost
  const rampPad = ghState.boostPads.find((p) => p.isRamp);
  assert.ok(rampPad);
  placeKartAtSpline(ghState.player, rampPad.s, rampPad.lateral, 'green_hill_zone');
  stepKartRace(ghState, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.ok(ghState.events.includes('ramp_jump'));
  assert.equal(ghState.bannerText, 'GREEN HILL SPRING JUMP!');
  assert.ok(ghState.player.boostTimer > 0);

  // Crossing finish line on Green Hill Zone resolves 1st place cleanly
  placeKartAtSpline(
    ghState.player,
    KART_TOTAL_LAPS - 0.001,
    0,
    'green_hill_zone'
  );
  ghState.player.speed = 64;
  ghState.player.vx = Math.sin(ghState.player.yaw) * 64;
  ghState.player.vz = Math.cos(ghState.player.yaw) * 64;
  for (const rival of ghState.rivals) {
    placeKartAtSpline(rival, KART_TOTAL_LAPS - 0.25, 0, 'green_hill_zone');
  }
  stepKartRace(ghState, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.equal(ghState.phase, 'finished');
  assert.equal(ghState.winner, 'player');
  assert.equal(ghState.winnerDriverId, 'sonic_md');
});

test('Green Hill ramp only climbs & launches when touching the ramp deck, midair karts clear enemies, and loop landings/walls resolve smoothly', () => {
  const gh = createInitialKartRaceState(false, true, {
    playerDriver: 'sonic_md',
    extraRivalDrivers: ['julia_house', 'cj_ps2'],
    trackId: 'green_hill_zone',
  });
  const ramp = gh.boostPads.find((p) => p.isRamp)!;
  const trackLen = gh.trackLength;

  // 1. Driving 10m BEFORE the ramp must NOT trigger premature midair jump
  placeKartAtSpline(gh.player, ramp.s - 10 / trackLen, 0, 'green_hill_zone');
  gh.player.speed = 50;
  gh.player.vx = Math.sin(gh.player.yaw) * 50;
  gh.player.vz = Math.cos(gh.player.yaw) * 50;
  stepKartRace(gh, { ...IDLE_INPUT, accelerate: true }, 0.05, false);
  assert.equal(gh.events.includes('ramp_jump'), false);
  assert.equal(gh.player.hopY, 0);

  // 2. Riding onto the ramp slope (-2.2m before center) lifts onto the deck without premature launch, then launches at crest
  placeKartAtSpline(gh.player, ramp.s - 2.2 / trackLen, 0, 'green_hill_zone');
  gh.player.speed = 54;
  gh.player.vx = Math.sin(gh.player.yaw) * 54;
  gh.player.vz = Math.cos(gh.player.yaw) * 54;
  stepKartRace(gh, { ...IDLE_INPUT, accelerate: true }, 0.03, false);
  assert.equal(gh.events.includes('ramp_jump'), false);
  assert.ok(gh.player.hopY > 0.2);

  let launchedAtCrest = false;
  for (let i = 0; i < 8; i++) {
    stepKartRace(gh, { ...IDLE_INPUT, accelerate: true }, 0.03, false);
    if (gh.events.includes('ramp_jump')) {
      launchedAtCrest = true;
      break;
    }
  }
  assert.equal(launchedAtCrest, true);
  assert.ok(gh.player.hopVel > 8);

  // 3. Airborne jump (hopY = 2.4) clears a rival kart below without bumping
  placeKartAtSpline(gh.player, 0.25, 0, 'green_hill_zone');
  placeKartAtSpline(gh.bowser, 0.25, 0.5, 'green_hill_zone');
  gh.player.hopY = 2.4;
  gh.player.hopVel = 0;
  stepKartRace(gh, { ...IDLE_INPUT, accelerate: true }, 0.04, false);
  assert.equal(gh.events.includes('wall_bump'), false);

  // 4. Jumping right into Loop 1 settles cleanly onto the curved loop deck and deflects inward off guardrails
  placeKartAtSpline(gh.player, 0.046, 11.1, 'green_hill_zone');
  gh.player.speed = 55;
  gh.player.hopY = 1.4;
  gh.player.hopVel = 2.0;
  gh.player.loopRelYaw = -0.35;
  stepKartRace(gh, { ...IDLE_INPUT, accelerate: true, right: true }, 0.05, false);
  assert.ok(gh.player.hopY < 1.4);
  assert.ok(gh.player.lateral <= 11.2);
  assert.ok(gh.events.includes('wall_bump'));
});



