import assert from 'node:assert/strict';
import test from 'node:test';
import { STANDS } from './combatEngine';
import {
  advanceTrexMutation,
  applyClickRushHit,
  createWallBreachState,
  extendChariotStroke,
  fireTuskNail,
  getWallBreachMechanic,
  placeStickyZipper,
  regrowTuskNails,
  startChariotStroke,
  stepD4cMovement,
  stepMagicianHeatTick,
  stompWallAsTrex,
  throwSteelBallAtWall,
  toggleD4cUniverse,
  triggerMagicianPulse,
  updateZipperDrag,
} from './wallBreachEngine';

test('Every single StandId maps to an expected interactive Wall Breach mechanic', () => {
  for (const stand of STANDS) {
    const mech = getWallBreachMechanic(stand.id);
    assert.ok(mech.length > 0, `Stand ${stand.id} must resolve a mechanic`);
  }

  assert.equal(getWallBreachMechanic('star_platinum'), 'click_rush');
  assert.equal(getWallBreachMechanic('tusk_act_4'), 'click_rush');
  assert.equal(getWallBreachMechanic('crazy_diamond'), 'click_rush');
  assert.equal(getWallBreachMechanic('gold_experience'), 'click_rush');
  assert.equal(getWallBreachMechanic('gold_experience_requiem'), 'click_rush');
  assert.equal(getWallBreachMechanic('the_world_sbr'), 'click_rush');

  assert.equal(getWallBreachMechanic('magicians_red'), 'magician_heat');
  assert.equal(getWallBreachMechanic('silver_chariot'), 'chariot_draw');
  assert.equal(getWallBreachMechanic('ball_breaker'), 'steel_ball');
  assert.equal(getWallBreachMechanic('mandom'), 'steel_ball');
  assert.equal(getWallBreachMechanic('scary_monsters'), 'trex_transform');
  assert.equal(getWallBreachMechanic('sticky_fingers'), 'zipper_drag');
  assert.equal(getWallBreachMechanic('tusk'), 'tusk_nails');
  assert.equal(getWallBreachMechanic('d4c'), 'd4c_dimension');
  assert.equal(getWallBreachMechanic('d4c_love_train'), 'd4c_dimension');
});

test('Stone barrier is strictly harder than Glass barrier across mechanics', () => {
  const glassRush = createWallBreachState('glass', 'star_platinum');
  const stoneRush = createWallBreachState('stone', 'star_platinum');
  assert.ok(stoneRush.maxIntegrity > glassRush.maxIntegrity);

  const glassFire = createWallBreachState('glass', 'magicians_red');
  const stoneFire = createWallBreachState('stone', 'magicians_red');
  assert.ok(stoneFire.cursorSpeed > glassFire.cursorSpeed);
  assert.ok(stoneFire.heatGainPerHit < glassFire.heatGainPerHit);
  assert.ok(
    stoneFire.greenZoneEnd - stoneFire.greenZoneStart <
      glassFire.greenZoneEnd - glassFire.greenZoneStart
  );

  const glassChariot = createWallBreachState('glass', 'silver_chariot');
  const stoneChariot = createWallBreachState('stone', 'silver_chariot');
  assert.ok(stoneChariot.chariotRequiredSectors > glassChariot.chariotRequiredSectors);
  assert.ok(stoneChariot.chariotRequiredLength > glassChariot.chariotRequiredLength);
});

test('Click Rush breaks glass barrier in ~18-22 rapid punches and stone in ~42-55 punches', () => {
  let glass = createWallBreachState('glass', 'star_platinum');
  assert.equal(glass.maxIntegrity, 10000);
  for (let i = 0; i < 10; i += 1) {
    glass = applyClickRushHit(glass, 50, 50);
  }
  assert.equal(glass.completed, false);
  for (let i = 0; i < 12; i += 1) {
    glass = applyClickRushHit(glass, 50, 50);
  }
  assert.equal(glass.completed, true);
  assert.equal(glass.integrity, 0);

  let stone = createWallBreachState('stone', 'star_platinum');
  assert.equal(stone.maxIntegrity, 50000);
  for (let i = 0; i < 25; i += 1) {
    stone = applyClickRushHit(stone, 50, 50);
  }
  assert.equal(stone.completed, false);
  for (let i = 0; i < 25; i += 1) {
    stone = applyClickRushHit(stone, 50, 50);
  }
  assert.equal(stone.completed, true);
  assert.equal(stone.integrity, 0);
});

test('Magician Red melts wall when striking inside the green zone', () => {
  let state = createWallBreachState('glass', 'magicians_red');
  state = { ...state, cursorPos: 50 };
  state = triggerMagicianPulse(state);
  assert.ok(state.heat > 0);
  state = triggerMagicianPulse({ ...state, cursorPos: 50 });
  state = triggerMagicianPulse({ ...state, cursorPos: 50 });
  assert.equal(state.completed, true);
  assert.equal(state.heat, 100);

  // Miss cools down heat slightly
  let stone = createWallBreachState('stone', 'magicians_red');
  stone = triggerMagicianPulse({ ...stone, cursorPos: 50 });
  const heatAfterHit = stone.heat;
  stone = triggerMagicianPulse({ ...stone, cursorPos: 5 });
  assert.ok(stone.heat < heatAfterHit);

  // Tick oscillates needle cleanly
  const ticked = stepMagicianHeatTick(stone, 0.05);
  assert.notEqual(ticked.cursorPos, stone.cursorPos);
});

test('Silver Chariot and Sticky Fingers do not use wall HP while punch/ball/tusk walls scale big epic HP', () => {
  const glassChariot = createWallBreachState('glass', 'silver_chariot');
  const stoneChariot = createWallBreachState('stone', 'silver_chariot');
  assert.equal(glassChariot.maxIntegrity, 0);
  assert.equal(stoneChariot.maxIntegrity, 0);

  const stoneZipper = createWallBreachState('stone', 'sticky_fingers');
  assert.equal(stoneZipper.maxIntegrity, 0);

  const glassRush = createWallBreachState('glass', 'star_platinum');
  const stoneRush = createWallBreachState('stone', 'star_platinum');
  assert.ok(glassRush.maxIntegrity >= 10000);
  assert.ok(stoneRush.maxIntegrity >= 50000);
});

test('Silver Chariot carves around the wall and completes only when connecting back to the starting point', () => {
  let state = createWallBreachState('glass', 'silver_chariot');
  const startPt = {
    xPct: 50 + 28,
    yPct: 50,
  };
  state = startChariotStroke(state, startPt);
  assert.deepEqual(state.chariotOrigin, startPt);

  // Drawing a partial arc does not complete
  for (let step = 1; step <= 18; step += 1) {
    const angle = (step / 24) * Math.PI * 2;
    state = extendChariotStroke(state, {
      xPct: 50 + Math.cos(angle) * 28,
      yPct: 50 + Math.sin(angle) * 28,
    });
  }
  assert.equal(state.completed, false);
  assert.equal(state.chariotReadyToConnect, true);

  // Connecting back to the start point slices open the barrier
  for (let step = 19; step <= 24; step += 1) {
    const angle = (step / 24) * Math.PI * 2;
    state = extendChariotStroke(state, {
      xPct: 50 + Math.cos(angle) * 28,
      yPct: 50 + Math.sin(angle) * 28,
    });
  }

  assert.equal(state.completed, true);
});

test('Ball Breaker and Mandom break wall via Steel Ball throws', () => {
  let state = createWallBreachState('glass', 'mandom');
  for (let i = 0; i < 4; i += 1) {
    state = throwSteelBallAtWall(
      state,
      state.steelBallTarget.xPct,
      state.steelBallTarget.yPct,
      () => 0.5
    );
  }
  assert.equal(state.completed, true);
  assert.ok(state.steelBallThrows >= 2);
});

test('Scary Monsters transforms Dr. House to T-Rex and stomps open the wall', () => {
  let state = createWallBreachState('stone', 'scary_monsters');
  for (let i = 0; i < state.trexMutationMax; i += 1) {
    state = advanceTrexMutation(state);
  }
  assert.equal(state.trexStage, 3);
  assert.equal(state.completed, false);

  for (let i = 0; i < state.trexChompsNeeded; i += 1) {
    state = stompWallAsTrex(state, 60, 50);
  }
  assert.equal(state.completed, true);
});

test('Sticky Fingers throws zipper then pulls open passage to 100%', () => {
  let state = createWallBreachState('stone', 'sticky_fingers');
  // Cannot drag before placing
  state = updateZipperDrag(state, 100);
  assert.equal(state.zipperProgress, 0);

  state = placeStickyZipper(state, 50, 20);
  assert.equal(state.zipperPlaced, true);

  state = updateZipperDrag(state, 60);
  assert.equal(state.zipperProgress, 60);
  assert.equal(state.completed, false);

  state = updateZipperDrag(state, 99);
  assert.equal(state.zipperProgress, 100);
  assert.equal(state.completed, true);
});

test('Tusk Act 1-3 consumes nail ammo, supports regrow, and breaks 8,400 HP stone wall', () => {
  let state = createWallBreachState('stone', 'tusk');
  for (let i = 0; i < 10; i += 1) {
    state = fireTuskNail(state, 10, 10, () => 0.5);
  }
  assert.equal(state.nailsInClip, 0);
  assert.equal(state.completed, false);

  state = regrowTuskNails(state);
  assert.equal(state.nailsInClip, 10);

  // Hit bullseye repeatedly to finish off remaining stone HP
  for (let i = 0; i < 6; i += 1) {
    state = fireTuskNail(
      state,
      state.nailTarget.xPct,
      state.nailTarget.yPct,
      () => 0.5
    );
  }
  assert.equal(state.completed, true);
});

test('D4C blocks walking in original universe, phases through in parallel universe, and exits on far side', () => {
  let state = createWallBreachState('stone', 'd4c');
  // Walking right in original universe stops before wall
  for (let i = 0; i < 30; i += 1) {
    state = stepD4cMovement(state, 1, 0.05);
  }
  assert.ok(state.d4cPlayerX < state.d4cWallStartX);
  assert.equal(state.completed, false);

  // Shift to parallel universe
  state = toggleD4cUniverse(state);
  assert.equal(state.d4cUniverse, 'parallel');

  // Walk across wall to exit zone
  for (let i = 0; i < 45; i += 1) {
    state = stepD4cMovement(state, 1, 0.05);
  }
  assert.ok(state.d4cPlayerX >= state.d4cGoalX - 4);

  // Return to original universe on far side
  state = toggleD4cUniverse(state);
  assert.equal(state.d4cUniverse, 'original');
  assert.equal(state.completed, true);
});
