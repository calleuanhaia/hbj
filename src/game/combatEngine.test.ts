import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInventoryEffectToBattle,
  applyStatReward,
  createBattleState,
  createInitialStats,
  DRAWABLE_STANDS,
  executeAllOutAttack,
  executeAnalyze,
  executeEnemyTurn,
  executeGuard,
  executePlayerSkill,
  getSkillsForStand,
  rollStandLottery,
} from './combatEngine';
import { resolveVictoryEnding } from './endings';
import { createHospitalExitMangaPanels } from './storyData';
import {
  addInventoryItem,
  combineInventorySlots,
  createInitialInventory,
  getEcgCondition,
  moveInventorySlot,
  useInventorySlot,
} from './inventory';
import {
  canMoveRect,
  findNearbyHotspot,
  HOUSE_RETURN_POS,
  HOUSE_TILE,
  INITIAL_PLAYER_POS,
  TILE_SIZE,
} from './hospitalMap';

test('Stand Arrow Lottery draws 1 Stand from the 6 drawable Stands including normal Gold Experience', () => {
  assert.equal(DRAWABLE_STANDS.length, 6);
  assert.equal(rollStandLottery(() => 0.05), 'star_platinum');
  assert.equal(rollStandLottery(() => 0.25), 'magicians_red');
  assert.equal(rollStandLottery(() => 0.45), 'crazy_diamond');
  assert.equal(rollStandLottery(() => 0.6), 'gold_experience');
  assert.equal(rollStandLottery(() => 0.75), 'sticky_fingers');
  assert.equal(rollStandLottery(() => 0.95), 'silver_chariot');
});

test('hitting an enemy weakness triggers DOWN and 1 MORE without passing turn', () => {
  const stats = createInitialStats();
  const initial = createBattleState('lupus', stats, 'star_platinum', false);

  const afterElec = executePlayerSkill(initial, 'ziodyne', stats);

  assert.equal(afterElec.enemy.isDown, true);
  assert.equal(afterElec.enemy.revealedWeaknesses, true);
  assert.equal(afterElec.oneMore, true);
  assert.equal(afterElec.actorTurn, 'player');
  assert.equal(afterElec.lastBanner, 'WEAK! 1 MORE!');
  assert.ok(afterElec.enemy.hp < initial.enemy.hp);
});

test('single drawn Stand binds Julia to that Stand and Overdrive boosts stats cleanly', () => {
  const stats = createInitialStats();
  const baseState = createBattleState('sephiroth', stats, 'magicians_red', false);
  assert.equal(baseState.player.activeStandId, 'magicians_red');
  assert.equal(baseState.player.requiemOverdrive, false);
  assert.deepEqual(
    baseState.skills.map((s) => s.standId),
    ['magicians_red', 'magicians_red', 'magicians_red']
  );

  const afterFire = executePlayerSkill(baseState, 'diff_burn', stats);
  assert.equal(afterFire.enemy.isDown, true);
  assert.equal(afterFire.oneMore, true);

  const overdriveState = createBattleState('sephiroth', stats, 'crazy_diamond', true);
  assert.equal(overdriveState.player.activeStandId, 'crazy_diamond');
  assert.equal(overdriveState.player.requiemOverdrive, true);
  assert.equal(overdriveState.player.maxHp, baseState.player.maxHp + 25);
  assert.equal(overdriveState.player.maxSp, baseState.player.maxSp + 20);
  assert.equal(getSkillsForStand('crazy_diamond').length, 3);
});

test('All-Out Attack requires DOWN state, deals heavy damage, and passes turn if boss survives', () => {
  const stats = createInitialStats();
  const initial = createBattleState('lupus', stats, 'star_platinum', false);

  const blocked = executeAllOutAttack(initial, stats);
  assert.equal(blocked.enemy.hp, initial.enemy.hp);

  const downed = executePlayerSkill(initial, 'ziodyne', stats);
  const afterAllOut = executeAllOutAttack(downed, stats);

  assert.ok(afterAllOut.enemy.hp < downed.enemy.hp);
  assert.equal(afterAllOut.allOutCount, 1);
  assert.equal(afterAllOut.enemy.isDown, false);
  if (afterAllOut.outcome === 'ongoing') {
    assert.equal(afterAllOut.actorTurn, 'enemy');
  }
});

test('Analyze reveals weaknesses as a free action on player turn', () => {
  const stats = createInitialStats();
  const initial = createBattleState('sephiroth', stats, 'crazy_diamond', true);
  assert.equal(initial.enemy.revealedWeaknesses, false);

  const analyzed = executeAnalyze(initial);
  assert.equal(analyzed.enemy.revealedWeaknesses, true);
  assert.equal(analyzed.actorTurn, 'player');
});

test('Guarding restores SP and reduces incoming enemy damage', () => {
  const stats = createInitialStats();
  const initial = createBattleState('lupus', stats, 'star_platinum', false);
  const spentSpState = executePlayerSkill(initial, 'tarot_slash', stats);
  const playerTurnLowerSp = {
    ...spentSpState,
    actorTurn: 'player' as const,
    player: { ...spentSpState.player, sp: 20 },
  };

  const guarded = executeGuard(playerTurnLowerSp);
  assert.equal(guarded.player.isGuarding, true);
  assert.equal(guarded.player.sp, 28);
  assert.equal(guarded.actorTurn, 'enemy');

  const afterEnemy = executeEnemyTurn(guarded);
  const rawMoveDmg = guarded.enemy.nextMove.baseDamage;
  const expectedReducedDmg = Math.max(4, Math.round(rawMoveDmg * 0.45));
  assert.equal(
    guarded.player.hp - afterEnemy.player.hp,
    expectedReducedDmg
  );
  assert.equal(afterEnemy.player.isGuarding, false);
  assert.equal(afterEnemy.actorTurn, 'player');
});

test('cannot cast a skill when SP is insufficient', () => {
  const stats = createInitialStats();
  const initial = createBattleState('lupus', stats, 'star_platinum', false);
  const lowSpState = {
    ...initial,
    player: { ...initial.player, sp: 4 },
  };

  const result = executePlayerSkill(lowSpState, 'ziodyne', stats);
  assert.equal(result.player.sp, 4);
  assert.equal(result.enemy.hp, lowSpState.enemy.hp);
});

test('defeat is genuinely reachable when player HP drops to 0', () => {
  const stats = createInitialStats();
  const initial = createBattleState('sephiroth', stats, 'gold_experience_requiem', true);
  const lowHpEnemyTurn = {
    ...initial,
    actorTurn: 'enemy' as const,
    player: { ...initial.player, hp: 10, isGuarding: false },
  };

  const afterEnemy = executeEnemyTurn(lowHpEnemyTurn);
  assert.equal(afterEnemy.player.hp, 0);
  assert.equal(afterEnemy.outcome, 'defeat');
});

test('Resident Evil inventory combines Requiem Arrow, triggers House roast on non-GE Stands, and evolves Gold Experience', () => {
  let inv = createInitialInventory();
  assert.equal(inv[0]?.id, 'green_herb');
  assert.equal(inv[1]?.id, 'first_aid_spray');
  assert.equal(inv[2], null);

  // Add Stand Arrow, Red Herb, Chocobo Feather from hospital
  inv = addInventoryItem(inv, 'stand_arrow').items; // idx 2
  inv = addInventoryItem(inv, 'red_herb').items; // idx 3
  inv = addInventoryItem(inv, 'chocobo_feather').items; // idx 4

  // Move Stand Arrow from idx 2 to empty idx 7
  const moved = moveInventorySlot(inv, 2, 7);
  assert.equal(moved.items[7]?.id, 'stand_arrow');
  assert.equal(moved.items[2], null);

  // Combine Green Herb (0) + Red Herb (3) -> Mixed Herb
  const combinedHerbs = combineInventorySlots(moved.items, 0, 3);
  assert.equal(combinedHerbs.items[0]?.id, 'mixed_herb');
  assert.equal(combinedHerbs.items[3], null);

  // Combine Stand Arrow (7) + Chocobo Feather (4) -> Requiem Arrow
  const combinedArrow = combineInventorySlots(combinedHerbs.items, 7, 4);
  assert.equal(combinedArrow.items[7]?.id, 'requiem_arrow');

  // Using Requiem Arrow on Star Platinum triggers Dr. House rejection cameo
  const rejected = useInventorySlot(combinedArrow.items, 7, true, 'star_platinum');
  assert.equal(rejected.evolveToRequiem, undefined);
  assert.ok(rejected.houseRejectionQuote && rejected.houseRejectionQuote.includes('Gold Experience'));

  // Using Requiem Arrow on Silver Chariot also triggers House rejection cameo
  const rejectedChariot = useInventorySlot(combinedArrow.items, 7, false, 'silver_chariot');
  assert.ok(rejectedChariot.houseRejectionQuote && rejectedChariot.houseRejectionQuote.includes('Polnareff'));

  // Using Requiem Arrow on Gold Experience evolves to Gold Experience Requiem!
  const evolved = useInventorySlot(combinedArrow.items, 7, true, 'gold_experience');
  assert.equal(evolved.evolveToRequiem, true);

  const stats = createInitialStats();
  const geBattle = createBattleState('sephiroth', stats, 'gold_experience', false);
  const gerBattle = applyInventoryEffectToBattle(geBattle, {
    evolveToRequiem: evolved.evolveToRequiem,
    message: evolved.message,
  });
  assert.equal(gerBattle.player.activeStandId, 'gold_experience_requiem');
  assert.equal(gerBattle.player.requiemOverdrive, true);
  assert.equal(gerBattle.player.maxHp, geBattle.player.maxHp + 25);
  assert.ok(gerBattle.skills.some((s) => s.id === 'return_to_zero'));

  // Use Mixed Herb -> fullHp + 25 SP
  const usedMixed = useInventorySlot(combinedArrow.items, 0, true, 'gold_experience');
  assert.equal(usedMixed.fullHp, true);
  assert.equal(usedMixed.spRestore, 25);

  assert.equal(getEcgCondition(100, 100).label, 'FINE');
  assert.equal(getEcgCondition(45, 100).label, 'CAUTION');
  assert.equal(getEcgCondition(15, 100).label, 'DANGER');
});

test('resolveVictoryEnding selects all 4 endings based on Requiem, hospital loot, and Lupus choice', () => {
  assert.equal(
    resolveVictoryEnding({
      standId: 'gold_experience_requiem',
      collectedCount: 3,
      pickedLupusFinale: false,
    }),
    'requiem_true'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'sticky_fingers',
      collectedCount: 2,
      pickedLupusFinale: false,
    }),
    'differential_cure'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'silver_chariot',
      collectedCount: 1,
      pickedLupusFinale: false,
    }),
    'speedrun_chaos'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'gold_experience_requiem',
      collectedCount: 4,
      pickedLupusFinale: true,
    }),
    'lupus_discharge'
  );
});

test('Hospital pixel-art map spawns Julia on walkable tiles and detects Dr. House, pickups & exit', () => {
  assert.equal(canMoveRect(INITIAL_PLAYER_POS.x, INITIAL_PLAYER_POS.y), true);
  assert.equal(canMoveRect(HOUSE_RETURN_POS.x, HOUSE_RETURN_POS.y), true);
  assert.equal(canMoveRect(10, 10), false);
  assert.equal(
    canMoveRect(
      HOUSE_TILE.x * TILE_SIZE + TILE_SIZE / 2,
      HOUSE_TILE.y * TILE_SIZE + TILE_SIZE / 2
    ),
    false
  );

  assert.equal(
    findNearbyHotspot(HOUSE_RETURN_POS.x, HOUSE_RETURN_POS.y, 'up', [])?.id,
    'dr_house'
  );
  assert.equal(
    findNearbyHotspot(2 * TILE_SIZE + 24, 8 * TILE_SIZE + 24, 'down', [])?.id,
    'pickup_red_herb'
  );
  assert.equal(
    findNearbyHotspot(1 * TILE_SIZE + 24, 7 * TILE_SIZE + 24, 'left', [])?.id,
    'pickup_feather'
  );
  assert.equal(
    findNearbyHotspot(4 * TILE_SIZE + 24, 2 * TILE_SIZE + 24, 'up', [])?.id,
    'pickup_mints'
  );
  assert.equal(
    findNearbyHotspot(4 * TILE_SIZE + 24, 3 * TILE_SIZE + 24, 'down', [])?.id,
    'pickup_chart'
  );
  assert.equal(
    findNearbyHotspot(14 * TILE_SIZE + 24, 2 * TILE_SIZE + 24, 'up', [])?.id,
    'mountain_exit'
  );
});

test('social stat rewards and confidant rank cap properly', () => {
  const stats = createInitialStats();
  const boosted = applyStatReward(stats, {
    charm: 3,
    guts: 2,
    confidantRank: 15,
  });
  assert.equal(boosted.charm, 5);
  assert.equal(boosted.guts, 4);
  assert.equal(boosted.confidantRank, 10);
});

test('JoJo manga hospital exit cutscene builds 4 panels across 2 pages with drawn Stand callout', () => {
  const panels = createHospitalExitMangaPanels('Gold Experience');
  assert.equal(panels.length, 4);
  assert.deepEqual(
    panels.map((p) => p.page),
    [1, 1, 2, 2]
  );
  assert.ok(panels[2].speechText.includes('Gold Experience'));
  assert.ok(panels[2].narration?.includes('GOLD EXPERIENCE'));
});
