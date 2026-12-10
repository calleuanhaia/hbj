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
  getDrawableStands,
  getSkillsForStand,
  rollStandLottery,
  SBR_DRAWABLE_STANDS,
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
  getHospitalRoomName,
  HOUSE_RETURN_POS,
  HOUSE_TILE,
  INITIAL_PLAYER_POS,
  SPIN_DOOR_COLS,
  SPIN_DOOR_ROW,
  TILE_SIZE,
} from './hospitalMap';
import {
  evaluateOcarinaInput,
  mapKeyToOcarinaNote,
  OCARINA_SPIN_SEQUENCE,
  SPIN_SEGMENT_END_SEC,
  SPIN_SEGMENT_START_SEC,
} from './ocarinaSpin';
import {
  createInitialLockerStates,
  storeInventoryItemInLocker,
  transferLockerItemToInventory,
  unlockLockerWithKey,
  unlockLockerWithPin,
} from './hospitalLockers';
import {
  applyFicNoteBonusesToStats,
  createFicNoteEntry,
  FIC_NOTE_RULES,
  isFicNoteUnlocked,
} from './ficNote';
import {
  createFighterState,
  getFighterRosterSlots,
  getStandFighterMoves,
  isStandSelectUnlocked,
  mergeFighterRosterUnlockTier,
  stepFighterFrame,
} from './fighterEngine';
import {
  ANNEX_PLAYER_START,
  ANNEX_TILE_SIZE,
  canMoveAnnexRect,
  CJ_SPAWN_CANDIDATES,
  createAnnexPickups,
  createInitialGuards,
  isNearAnnexExit,
  isNearVaultDoor,
  isPlayerInGuardVision,
  pickRandomCjSpawn,
  VAULT_DOOR_TILE,
} from './clinicAnnexMap';
import {
  activateCjKurwaCheat,
  advancePokemonIntro,
  createPokemonBattleState,
  executePokemonEnemyTurn,
  executePokemonMove,
  switchPokemonFighter,
} from './pokemonBattleEngine';
import {
  CJ_KURWA_MOVES,
  DR_BOWSER_ENEMY_IDX,
  RETRO_CHARACTERS,
} from './retroCharacters';
import {
  advanceDrBowserEndlessPhase,
  createDrBowserState,
  createEmptyDrGrid,
  DR_BOWSER_RECORD_STORAGE_KEY,
  getDrBowserTickMs,
  hardDropCapsule,
  loadDrBowserRecord,
  moveCapsule,
  resolveMatchesAndCascade,
  rotateCapsule,
  saveDrBowserRecord,
} from './drBowserEngine';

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

test('resolveVictoryEnding selects all 10 separated endings cleanly', () => {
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
      standId: 'tusk_act_4',
      collectedCount: 3,
      hasSteelBall: true,
    }),
    'tusk_infinite_spin'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'd4c_love_train',
      collectedCount: 3,
      hasSteelBall: true,
    }),
    'love_train_valentine'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'star_platinum',
      collectedCount: 5,
      retroSquadComplete: true,
    }),
    'retro_crossover'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'mandom',
      collectedCount: 2,
      hasSteelBall: true,
    }),
    'steel_ball_cowboy'
  );
  assert.equal(
    resolveVictoryEnding({
      standId: 'crazy_diamond',
      collectedCount: 3,
      allMedicalProofs: true,
    }),
    'perfect_diagnosis'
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
  assert.equal(
    resolveVictoryEnding({
      standId: 'star_platinum',
      collectedCount: 4,
      emergencyDischarge: true,
    }),
    'emergency_discharge'
  );
});

test('Hospital pixel-art 6-room map spawns Julia cleanly and detects all lockers, Spin Door & exit', () => {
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
    getHospitalRoomName(2 * TILE_SIZE + 23, 2 * TILE_SIZE + 23),
    'Pharmacy & Bio Lab'
  );
  assert.equal(
    getHospitalRoomName(8 * TILE_SIZE + 23, 2 * TILE_SIZE + 23),
    'Records & Locker Room'
  );
  assert.equal(
    getHospitalRoomName(17 * TILE_SIZE + 23, 10 * TILE_SIZE + 23),
    'Radiology & Spin Wing'
  );

  assert.equal(
    findNearbyHotspot(HOUSE_RETURN_POS.x, HOUSE_RETURN_POS.y, 'up', [])?.id,
    'dr_house'
  );
  assert.equal(
    findNearbyHotspot(12 * TILE_SIZE + 23, 11 * TILE_SIZE + 23, 'right', [])?.id,
    'locker_lobby'
  );
  assert.equal(
    findNearbyHotspot(1 * TILE_SIZE + 23, 10 * TILE_SIZE + 23, 'down', [])?.id,
    'locker_exam1_supply'
  );
  assert.equal(
    findNearbyHotspot(4 * TILE_SIZE + 23, 2 * TILE_SIZE + 23, 'up', [])?.id,
    'locker_pharmacy'
  );
  assert.equal(
    findNearbyHotspot(1 * TILE_SIZE + 23, 2 * TILE_SIZE + 23, 'up', [])?.id,
    'locker_bio_safe'
  );
  assert.equal(
    findNearbyHotspot(7 * TILE_SIZE + 23, 2 * TILE_SIZE + 23, 'up', [])?.id,
    'locker_records_7'
  );
  assert.equal(
    findNearbyHotspot(8 * TILE_SIZE + 23, 2 * TILE_SIZE + 23, 'up', [])?.id,
    'locker_records_8'
  );
  assert.equal(
    findNearbyHotspot(17 * TILE_SIZE + 23, 11 * TILE_SIZE + 23, 'right', [])?.id,
    'locker_spin_safe'
  );
  assert.equal(
    findNearbyHotspot(18 * TILE_SIZE + 23, 2 * TILE_SIZE + 23, 'up', [])?.id,
    'mountain_exit'
  );
  assert.equal(
    findNearbyHotspot(16 * TILE_SIZE + 23, 6 * TILE_SIZE + 23, 'down', [], false)?.id,
    'spin_wing_door'
  );
  assert.equal(
    findNearbyHotspot(16 * TILE_SIZE + 23, 6 * TILE_SIZE + 23, 'down', [], true),
    null
  );

  // Spin Wing doorway is sealed until the Ocarina SPIN song is played
  const doorCenterX = SPIN_DOOR_COLS[0] * TILE_SIZE + TILE_SIZE / 2;
  const doorCenterY = SPIN_DOOR_ROW * TILE_SIZE + TILE_SIZE / 2;
  assert.equal(canMoveRect(doorCenterX, doorCenterY, 13, false), false);
  assert.equal(canMoveRect(doorCenterX, doorCenterY, 13, true), true);
});

test('Hospital Lockers handle jammed doors, Key locks, PIN 0421 safe, and drag-transfers to inventory', () => {
  let lockers = createInitialLockerStates();
  let inv = createInitialInventory();

  // Jammed lockers cannot open with keys or PINs
  assert.equal(lockers.locker_records_8.jammed, true);
  assert.equal(lockers.locker_exam1_jammed.jammed, true);
  assert.equal(unlockLockerWithKey(lockers, 'locker_records_8', inv).unlocked, false);

  // Records Locker #7 refuses unlock without Brass Key
  assert.equal(unlockLockerWithKey(lockers, 'locker_records_7', inv).unlocked, false);

  // Pharmacy Locker is unlocked -> drag Brass Key (slot 0) to Attache Case slot 4
  const tookBrass = transferLockerItemToInventory(
    lockers,
    'locker_pharmacy',
    0,
    inv,
    4
  );
  assert.equal(tookBrass.transferredItem?.id, 'brass_key');
  lockers = tookBrass.lockers;
  inv = tookBrass.inventory;
  assert.equal(inv[4]?.id, 'brass_key');
  assert.equal(lockers.locker_pharmacy.slots[0], null);

  // Now Brass Key unlocks Records Locker #7 -> take Ocarina of Spin!
  const unlock7 = unlockLockerWithKey(lockers, 'locker_records_7', inv);
  assert.equal(unlock7.unlocked, true);
  lockers = unlock7.lockers;
  const tookOcarina = transferLockerItemToInventory(
    lockers,
    'locker_records_7',
    0,
    inv,
    5
  );
  assert.equal(tookOcarina.transferredItem?.id, 'ocarina');
  lockers = tookOcarina.lockers;
  inv = tookOcarina.inventory;

  // Bio-Lab Safe rejects wrong PIN and unlocks on 0421 -> take Silver Spin Key
  assert.equal(unlockLockerWithPin(lockers, 'locker_bio_safe', '9999').unlocked, false);
  const unlockBio = unlockLockerWithPin(lockers, 'locker_bio_safe', '0421');
  assert.equal(unlockBio.unlocked, true);
  lockers = unlockBio.lockers;
  const tookSilver = transferLockerItemToInventory(
    lockers,
    'locker_bio_safe',
    1,
    inv,
    6
  );
  assert.equal(tookSilver.transferredItem?.id, 'silver_key');
  inv = tookSilver.inventory;
  lockers = tookSilver.lockers;

  // Silver Spin Key unlocks Spin Wing Vault Locker -> take Gyro's Steel Ball
  const unlockSpin = unlockLockerWithKey(lockers, 'locker_spin_safe', inv);
  assert.equal(unlockSpin.unlocked, true);
  lockers = unlockSpin.lockers;
  const tookBall = transferLockerItemToInventory(
    lockers,
    'locker_spin_safe',
    1,
    inv,
    7
  );
  assert.equal(tookBall.transferredItem?.id, 'steel_ball');

  // Storing item back into an open locker works cleanly too
  const stored = storeInventoryItemInLocker(
    tookBall.lockers,
    'locker_spin_safe',
    tookBall.inventory,
    7,
    1
  );
  assert.equal(stored.inventory[7], null);
  assert.equal(stored.lockers.locker_spin_safe.slots[1]?.id, 'steel_ball');
});

test('Ocarina of Spin validates Kroi SPIN chorus keys cleanly and bounds exact chorus clip', () => {
  assert.ok(SPIN_SEGMENT_START_SEC >= 59 && SPIN_SEGMENT_START_SEC <= 60.5);
  assert.ok(SPIN_SEGMENT_END_SEC > SPIN_SEGMENT_START_SEC && SPIN_SEGMENT_END_SEC <= 67);
  assert.equal(OCARINA_SPIN_SEQUENCE.length, 11);
  assert.equal(mapKeyToOcarinaNote('w'), 'up');
  assert.equal(mapKeyToOcarinaNote('ArrowLeft'), 'left');
  assert.equal(mapKeyToOcarinaNote(' '), 'a');

  // Step 0 expects 'a' (SPACE / G#5 "Spin-"); pressing 'up' must fail cleanly
  const wrong = evaluateOcarinaInput(0, 'up');
  assert.equal(wrong.matched, false);
  assert.equal(wrong.nextIndex, 0);

  let idx = 0;
  for (let i = 0; i < OCARINA_SPIN_SEQUENCE.length; i += 1) {
    const res = evaluateOcarinaInput(idx, OCARINA_SPIN_SEQUENCE[i].note);
    assert.equal(res.matched, true);
    idx = res.nextIndex;
    assert.equal(res.completed, i === OCARINA_SPIN_SEQUENCE.length - 1);
  }
});

test('Steel Ball grants Golden Spin battle skill, deals non-consumable inventory damage, and proofs populate 16-slot case', () => {
  let inv = createInitialInventory();
  assert.equal(inv.length, 16);

  inv = addInventoryItem(inv, 'steel_ball').items; // idx 2
  inv = addInventoryItem(inv, 'never_lupus_note').items; // idx 3
  inv = addInventoryItem(inv, 'tetanus_report').items; // idx 4
  inv = addInventoryItem(inv, 'stand_scan').items; // idx 5

  assert.equal(inv[3]?.name, 'Locker Note: "It’s Never Lupus"');

  const outsideSpin = useInventorySlot(inv, 2, false, 'star_platinum');
  assert.ok(outsideSpin.message.includes('Johnny Joestar'));
  assert.equal(outsideSpin.items[2]?.id, 'steel_ball');

  const battleSpin = useInventorySlot(inv, 2, true, 'star_platinum');
  assert.equal(battleSpin.steelBallDamage, 62);
  assert.equal(battleSpin.spRestore, 8);
  assert.equal(battleSpin.items[2]?.id, 'steel_ball');

  const stats = createInitialStats();
  const battleWithSpin = createBattleState(
    'lupus',
    stats,
    'silver_chariot',
    false,
    true
  );
  assert.ok(battleWithSpin.skills.some((s) => s.id === 'steel_ball_spin'));

  const afterItemSpin = applyInventoryEffectToBattle(battleWithSpin, {
    steelBallDamage: battleSpin.steelBallDamage,
    spRestore: battleSpin.spRestore,
    message: battleSpin.message,
  });
  assert.equal(afterItemSpin.enemy.hp, battleWithSpin.enemy.hp - 62);
  assert.equal(afterItemSpin.enemy.isDown, true);
  assert.equal(afterItemSpin.oneMore, true);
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

test('JoJo manga hospital exit cutscene builds 4 panels across 2 pages with drawn Stand callout and Johnny skin flag', () => {
  const panels = createHospitalExitMangaPanels('Gold Experience', true);
  assert.equal(panels.length, 4);
  assert.deepEqual(
    panels.map((p) => p.page),
    [1, 1, 2, 2]
  );
  assert.ok(panels[2].speechText.includes('Gold Experience'));
  assert.ok(panels[2].narration?.includes('GOLD EXPERIENCE'));
});

test('Steel Ball Run lottery replaces pool with 6 SBR Stands and Tusk Act 4 unlocks evolved stats & ending', () => {
  assert.equal(SBR_DRAWABLE_STANDS.length, 6);
  assert.equal(getDrawableStands(false), DRAWABLE_STANDS);
  assert.equal(getDrawableStands(true), SBR_DRAWABLE_STANDS);

  assert.equal(rollStandLottery(() => 0.05, true), 'tusk');
  assert.equal(rollStandLottery(() => 0.25, true), 'ball_breaker');
  assert.equal(rollStandLottery(() => 0.45, true), 'd4c');
  assert.equal(rollStandLottery(() => 0.6, true), 'scary_monsters');
  assert.equal(rollStandLottery(() => 0.75, true), 'mandom');
  assert.equal(rollStandLottery(() => 0.95, true), 'the_world_sbr');

  const stats = createInitialStats();
  const baseTusk = createBattleState('sephiroth', stats, 'tusk', false, true);
  const act4 = createBattleState('sephiroth', stats, 'tusk_act_4', true, true);
  assert.equal(act4.player.activeStandId, 'tusk_act_4');
  assert.equal(act4.player.requiemOverdrive, true);
  assert.equal(act4.player.maxHp, baseTusk.player.maxHp + 25);
  assert.ok(act4.skills.some((s) => s.id === 'ta4_act4_finale'));

  assert.equal(
    resolveVictoryEnding({
      standId: 'tusk_act_4',
      collectedCount: 3,
      pickedLupusFinale: false,
    }),
    'tusk_infinite_spin'
  );

  let inv = createInitialInventory();
  inv = addInventoryItem(inv, 'stand_arrow').items;
  inv = addInventoryItem(inv, 'chocobo_feather').items;
  const forged = combineInventorySlots(inv, 2, 3);
  const tuskRoast = useInventorySlot(forged.items, 2, false, 'tusk');
  assert.ok(
    tuskRoast.houseRejectionQuote &&
      tuskRoast.houseRejectionQuote.includes('Tusk Act 4')
  );
});

test('Stand Rush mash hits scale All-Out Attack burst damage up to 2.0x and log battle cry', () => {
  const stats = createInitialStats();
  const baseState = createBattleState('sephiroth', stats, 'tusk_act_4', true, true);
  const downed = {
    ...baseState,
    enemy: { ...baseState.enemy, isDown: true },
  };

  const zeroHits = executeAllOutAttack(downed, stats, 0, 'ORA! CHUMIMIN!');
  const highHits = executeAllOutAttack(downed, stats, 23, 'ORA! CHUMIMIN!');

  assert.ok(highHits.damageDealtTotal > zeroHits.damageDealtTotal);
  assert.equal(highHits.damageDealtTotal, zeroHits.damageDealtTotal * 2);
  assert.ok(highHits.logs.some((entry) => entry.text.includes('23x ORA! CHUMIMIN RUSH')));
});

test('Fic Note enforces unlock gate, renders 3 Death Note rules, keeps only exact written text without speeches, and leaves gameplay stats unchanged', () => {
  assert.equal(isFicNoteUnlocked([]), false);
  assert.equal(isFicNoteUnlocked(['differential_cure']), true);
  assert.equal(FIC_NOTE_RULES.length, 3);
  assert.ok(FIC_NOTE_RULES[2].text.includes('Happy Birthday'));

  const kakyoin = createFicNoteEntry(
    'Make the fanfic where Kakyoin laid an egg 100% canon'
  );
  assert.equal(
    kakyoin.wish,
    'Make the fanfic where Kakyoin laid an egg 100% canon'
  );
  assert.equal(kakyoin.fanficText, kakyoin.wish);
  assert.equal(kakyoin.canonTitle, '');
  assert.equal(kakyoin.realityEffect, '');
  assert.deepEqual(kakyoin.statBoost, {});

  const arbitrary = createFicNoteEntry(
    'Everyone opens an intergalactic taco stand on Mars',
    3
  );
  assert.equal(
    arbitrary.wish,
    'Everyone opens an intergalactic taco stand on Mars'
  );
  assert.equal(arbitrary.fanficText, arbitrary.wish);
  assert.equal(arbitrary.pageIndex, 3);

  const base = createInitialStats();
  const afterFicNote = applyFicNoteBonusesToStats(base, [
    kakyoin,
    arbitrary,
  ]);
  assert.deepEqual(afterFicNote, base);
});

test('Street Fighter & Super Sentai Kaiju Engine runs Julia+Stand+Steel Ball Round 1 and Giant House Round 2', () => {
  const starMoves = getStandFighterMoves('star_platinum');
  assert.equal(starMoves.specialName, 'Star Finger Rush');
  assert.equal(starMoves.battleCry, 'ORA ORA ORA!');

  const tuskMoves = getStandFighterMoves('tusk_act_4');
  assert.equal(tuskMoves.superName, 'ACT 4: INFINITE ROTATION!');

  const idleInput = {
    left: false,
    right: false,
    up: false,
    guard: false,
    light: false,
    special: false,
    steelBall: false,
    superMove: false,
  };

  // Without Steel Ball, throwing Steel Ball produces no projectile
  const noBallState = createFighterState('julia_vs_foreman', 'star_platinum', false);
  const noBallStep = stepFighterFrame(
    noBallState,
    { ...idleInput, steelBall: true },
    0.016
  );
  assert.equal(noBallStep.events.steelBallThrown, false);
  assert.equal(noBallStep.state.projectiles.length, 0);

  // With Steel Ball, throwing Steel Ball spawns emerald spinning projectile & hits Foreman
  let r1 = createFighterState('julia_vs_foreman', 'star_platinum', true);
  const threwBall = stepFighterFrame(r1, { ...idleInput, steelBall: true }, 0.016);
  assert.equal(threwBall.events.steelBallThrown, true);
  assert.equal(threwBall.state.projectiles[0]?.kind, 'steel_ball');
  r1 = threwBall.state;

  // Put Foreman near KO and land final blow -> transitions to round1_ko (Super Sentai grow trigger)
  r1 = {
    ...r1,
    enemy: { ...r1.enemy, hp: 10, x: r1.player.x + 65, action: 'idle' },
  };
  const r1Ko = stepFighterFrame(r1, { ...idleInput, light: true }, 0.04);
  assert.equal(r1Ko.state.phase, 'round1_ko');
  assert.equal(r1Ko.state.enemy.hp, 0);

  // Round 2: Giant Johnny House vs Giant Foreman
  let r2 = createFighterState('kaiju_house_vs_foreman', 'star_platinum', true);
  assert.equal(r2.player.isGiant, true);
  assert.equal(r2.enemy.isGiant, true);
  assert.equal(r2.player.name, 'GIANT JOHNNY HOUSE');
  assert.equal(r2.enemy.name, 'GIANT FOREMAN');

  r2 = {
    ...r2,
    player: { ...r2.player, superMeter: 100 },
    enemy: { ...r2.enemy, hp: 40, x: r2.player.x + 110, action: 'idle' },
  };
  const r2Super = stepFighterFrame(r2, { ...idleInput, superMove: true }, 0.04);
  assert.equal(r2Super.events.superFired, true);
  assert.equal(r2Super.state.phase, 'kaiju_victory');
});

test('Hospital waiting lobby has 1 starter NES Mario cartridge pickup cleanly separated from existing spots', () => {
  const marioSpot = findNearbyHotspot(6 * TILE_SIZE + 23, 9 * TILE_SIZE + 23, 'left', []);
  assert.equal(marioSpot?.id, 'pickup_retro_mario');
  assert.equal(marioSpot?.cartridgeId, 'mario_nes');
  assert.equal(marioSpot?.hardwareKind, 'cartridge_nes');
});

test('Clinic Annex Metal Gear stealth blocks vision when boxed, spawns CJ randomly on walkable tiles, and unlocks all 5 retro icons', () => {
  assert.equal(canMoveAnnexRect(ANNEX_PLAYER_START.x, ANNEX_PLAYER_START.y), true);

  // Every random CJ spawn candidate must be walkable and in distinct corners/alcoves
  const seenCoords = new Set<string>();
  for (let i = 0; i < CJ_SPAWN_CANDIDATES.length; i += 1) {
    const pos = pickRandomCjSpawn(() => i / CJ_SPAWN_CANDIDATES.length + 0.01);
    seenCoords.add(`${pos.x},${pos.y}`);
    assert.equal(
      canMoveAnnexRect(pos.x * TILE_SIZE + TILE_SIZE / 2, pos.y * TILE_SIZE + TILE_SIZE / 2),
      true
    );
  }
  assert.equal(seenCoords.size, CJ_SPAWN_CANDIDATES.length);

  const pickups = createAnnexPickups(pickRandomCjSpawn(() => 0.4));
  assert.deepEqual(
    pickups.map((p) => p.charId),
    ['yoshi_snes', 'sonic_md', 'makoto_ps2', 'cj_ps2']
  );

  // Guard spots exposed player right in front of them, but ignores player inside Cardboard Box
  const guards = createInitialGuards();
  const frontGuard = guards[0];
  const spottedX = frontGuard.x + Math.cos(frontGuard.angleRad) * 75;
  const spottedY = frontGuard.y + Math.sin(frontGuard.angleRad) * 75;
  assert.equal(isPlayerInGuardVision(frontGuard, spottedX, spottedY, false), true);
  assert.equal(isPlayerInGuardVision(frontGuard, spottedX, spottedY, true), false);

  // Vault doorway (16, 4) locks until all 3 sentinels are defeated, and (16, 3) behind it is open floor
  const doorX = VAULT_DOOR_TILE.col * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  const doorY = VAULT_DOOR_TILE.row * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  const pastDoorY = 3 * ANNEX_TILE_SIZE + ANNEX_TILE_SIZE / 2;
  assert.equal(canMoveAnnexRect(doorX, doorY, 13, false), false);
  assert.equal(canMoveAnnexRect(doorX, doorY, 13, true), true);
  assert.equal(canMoveAnnexRect(doorX, pastDoorY, 13, true), true);
  assert.equal(isNearVaultDoor(doorX, doorY + ANNEX_TILE_SIZE), true);
  assert.equal(isNearAnnexExit(17 * ANNEX_TILE_SIZE + 23, 2 * ANNEX_TILE_SIZE + 23), true);
});

test('Pokemon Retro Battle handles capsule throw, party switch, full-battle CJ kurwa cheat, and reset after battle', () => {
  let battle = createPokemonBattleState(['mario_nes', 'makoto_ps2', 'cj_ps2'], 0);
  assert.equal(battle.phase, 'intro_flash');
  assert.equal(battle.activeCharacterId, 'cj_ps2');

  battle = advancePokemonIntro(battle);
  assert.equal(battle.phase, 'capsule_throw');
  battle = advancePokemonIntro(battle);
  assert.equal(battle.phase, 'command');

  // Cannot reuse kurwa twice in the same battle, and grants god moves + 0 enemy dmg for the ENTIRE fight
  const cheatRes = activateCjKurwaCheat(battle);
  assert.equal(cheatRes.activated, true);
  assert.equal(cheatRes.state.kurwaUsedThisBattle, true);
  assert.equal(cheatRes.state.playerImmortalThisRound, true);
  assert.deepEqual(
    cheatRes.state.activeMoves.map((m) => m.id),
    CJ_KURWA_MOVES.map((m) => m.id)
  );

  const secondCheat = activateCjKurwaCheat(cheatRes.state);
  assert.equal(secondCheat.activated, false);

  // Turn 1 & Turn 2: CJ keeps God-Mode moves and takes 0 DMG across the whole battle
  const afterAttack1 = executePokemonMove(
    { ...cheatRes.state, enemyHp: 300 },
    0,
    () => 0.5
  );
  assert.equal(afterAttack1.phase, 'enemy_turn');
  const hpBeforeEnemy = afterAttack1.party.cj_ps2.hp;
  const afterEnemy1 = executePokemonEnemyTurn(afterAttack1, () => 0.5);
  assert.equal(afterEnemy1.party.cj_ps2.hp, hpBeforeEnemy);
  assert.equal(afterEnemy1.playerImmortalThisRound, true);
  assert.equal(afterEnemy1.kurwaUsedThisBattle, true);
  assert.deepEqual(
    afterEnemy1.activeMoves.map((m) => m.id),
    CJ_KURWA_MOVES.map((m) => m.id)
  );

  // Switching to Makoto and back to CJ in the same battle preserves KURWA
  const switchedToMakoto = switchPokemonFighter(afterEnemy1, 'makoto_ps2');
  assert.equal(switchedToMakoto.phase, 'capsule_throw');
  assert.equal(switchedToMakoto.activeCharacterId, 'makoto_ps2');
  const readyMakoto = advancePokemonIntro(switchedToMakoto);
  const backToCj = advancePokemonIntro(switchPokemonFighter(readyMakoto, 'cj_ps2'));
  assert.equal(backToCj.playerImmortalThisRound, true);
  assert.deepEqual(
    backToCj.activeMoves.map((m) => m.id),
    CJ_KURWA_MOVES.map((m) => m.id)
  );

  // Finishing the battle restores CJ back to his normal moves
  const winState = executePokemonMove({ ...backToCj, enemyHp: 1 }, 0, () => 0.5);
  assert.equal(winState.phase, 'victory');
  assert.equal(winState.playerImmortalThisRound, false);
  assert.deepEqual(
    winState.activeMoves.map((m) => m.id),
    RETRO_CHARACTERS.cj_ps2.moves.map((m) => m.id)
  );

  // New fight also starts with normal moves and fresh kurwa availability
  const nextBattle = advancePokemonIntro(
    advancePokemonIntro(createPokemonBattleState(['cj_ps2'], 1))
  );
  assert.deepEqual(
    nextBattle.activeMoves.map((m) => m.id),
    RETRO_CHARACTERS.cj_ps2.moves.map((m) => m.id)
  );
  assert.equal(activateCjKurwaCheat(nextBattle).activated, true);
});

test('Dr. Bowser M.D. Pokémon boss loads custom doctor artwork, higher HP pool, and blocks CJ kurwa cheat with dialogue', () => {
  const bossBattle = createPokemonBattleState(['mario_nes', 'cj_ps2'], DR_BOWSER_ENEMY_IDX);
  assert.equal(bossBattle.enemyId, 'dr_bowser');
  assert.equal(bossBattle.enemySpriteKey, 'drBowserDoc');
  assert.equal(bossBattle.enemyMaxHp, 340);

  // Attempting "kurwa" against Dr. Bowser fails, keeps normal CJ moves, and returns Bowser's speech
  const ready = advancePokemonIntro(advancePokemonIntro(bossBattle));
  const blockedRes = activateCjKurwaCheat(ready);
  assert.equal(blockedRes.activated, false);
  assert.equal(blockedRes.blockedByBowser, true);
  assert.ok(blockedRes.bowserQuote && blockedRes.bowserQuote.length > 10);
  assert.equal(blockedRes.state.playerImmortalThisRound, false);
  assert.deepEqual(
    blockedRes.state.activeMoves.map((m) => m.id),
    RETRO_CHARACTERS.cj_ps2.moves.map((m) => m.id)
  );

  // Regular non-bypass attacks do NOT one-shot Dr. Bowser; defenseFactor softens non-almighty hits
  const hitByCjBat = executePokemonMove(blockedRes.state, 0, () => 0.5);
  assert.ok(hitByCjBat.enemyHp > 260 && hitByCjBat.enemyHp < 340);

  // Stand RPG bosses also have higher durability (Lupus 340 HP, Sephiroth 580 HP)
  const stats = createInitialStats();
  assert.equal(createBattleState('lupus', stats, 'star_platinum', false).enemy.maxHp, 340);
  assert.equal(createBattleState('sephiroth', stats, 'star_platinum', false).enemy.maxHp, 580);
});

test('Dr. Bowser pill puzzle moves, rotates with wall-kick, clears 4-in-a-row viruses, cascades floating pills, and wins when all viruses clear', () => {
  let state = createDrBowserState(() => 0.1);
  assert.equal(state.virusesRemaining, 6);
  assert.equal(state.status, 'playing');

  // Move right to wall and verify wall-kick rotation works cleanly
  let rotated = state;
  for (let i = 0; i < 6; i += 1) {
    rotated = moveCapsule(rotated, 1, 0).state;
  }
  const vertical = rotateCapsule(rotated);
  assert.equal(vertical.active.orientation, 1);

  // Horizontal 4-in-a-row clear + unsupported half-pill gravity cascade check
  const grid = createEmptyDrGrid();
  grid[12][2] = { kind: 'virus', color: 'red' };
  grid[13][1] = { kind: 'pill', color: 'red', link: 'single' };
  grid[13][2] = { kind: 'pill', color: 'red', link: 'single' };
  grid[13][3] = { kind: 'pill', color: 'red', link: 'single' };
  grid[13][4] = { kind: 'pill', color: 'red', link: 'right' };
  grid[13][5] = { kind: 'pill', color: 'blue', link: 'left' };
  // Floating blue single pill above virus row 12 should drop once virus/bottom clears? Wait - put floating pill at row 11 col 2!
  grid[11][2] = { kind: 'pill', color: 'yellow', link: 'single' };
  const resolved = resolveMatchesAndCascade(grid);
  assert.equal(resolved.virusesCleared, 0); // row 13 had 4 reds, row 12 col 2 virus stayed above
  assert.equal(resolved.pillsCleared, 4);
  assert.equal(resolved.grid[13][5].kind, 'pill'); // surviving blue half unlinked

  // Hard drop on single-virus board triggers instant victory!
  const oneVirusGrid = createEmptyDrGrid();
  oneVirusGrid[13][3] = { kind: 'virus', color: 'red' };
  oneVirusGrid[12][3] = { kind: 'pill', color: 'red', link: 'single' };
  oneVirusGrid[11][3] = { kind: 'pill', color: 'red', link: 'single' };
  const winReady = {
    ...createDrBowserState(() => 0.01),
    grid: oneVirusGrid,
    virusesRemaining: 1,
    active: {
      row: 1,
      col: 3,
      orientation: 1 as const,
      colorA: 'red' as const,
      colorB: 'red' as const,
    },
  };
  const won = hardDropCapsule(winReady, () => 0.01);
  assert.equal(won.virusesRemaining, 0);
  assert.equal(won.bowserHp, 0);
  assert.equal(won.status, 'victory');
});

test('Fighter Stand Select unlocks 6 Classic Stands on normal clear and all 12 Stands (including SBR) on Steel Ball clear without downgrading', () => {
  // Tier transitions never downgrade
  assert.equal(mergeFighterRosterUnlockTier('none', false), 'classic_6');
  assert.equal(mergeFighterRosterUnlockTier('classic_6', false), 'classic_6');
  assert.equal(mergeFighterRosterUnlockTier('classic_6', true), 'all_12');
  assert.equal(mergeFighterRosterUnlockTier('none', true), 'all_12');
  assert.equal(mergeFighterRosterUnlockTier('all_12', false), 'all_12');

  assert.equal(isStandSelectUnlocked('none', true), false);
  assert.equal(isStandSelectUnlocked('classic_6', true), true);
  assert.equal(isStandSelectUnlocked('all_12', true), true);
  // Story Mode strictly keeps the player's current Stand even after unlocking Arcade roster
  assert.equal(isStandSelectUnlocked('classic_6', false), false);
  assert.equal(isStandSelectUnlocked('all_12', false), false);

  // Before clearing: only current run stand is playable
  const noneSlots = getFighterRosterSlots('none', 'star_platinum');
  assert.equal(noneSlots.length, 12);
  assert.equal(noneSlots.filter((s) => s.unlocked).length, 1);
  assert.equal(noneSlots[0].stand.id, 'star_platinum');
  assert.equal(noneSlots[0].unlocked, true);

  // Normal clear without Steel Ball: all 6 Classic Stands unlocked, all 6 SBR Stands locked
  const classicSlots = getFighterRosterSlots('classic_6', 'star_platinum');
  assert.equal(classicSlots.length, 12);
  const classicUnlocked = classicSlots.filter((s) => s.unlocked);
  const classicLocked = classicSlots.filter((s) => !s.unlocked);
  assert.equal(classicUnlocked.length, 6);
  assert.equal(classicUnlocked.every((s) => !s.isSbr), true);
  assert.equal(classicLocked.length, 6);
  assert.equal(classicLocked.every((s) => s.isSbr), true);
  assert.ok(classicLocked[0].lockHint.includes('Steel Ball'));

  // Clear WITH Steel Ball: all 12 Stands (6 Classic + 6 SBR) unlocked
  const all12Slots = getFighterRosterSlots('all_12', 'star_platinum');
  assert.equal(all12Slots.length, 12);
  assert.equal(all12Slots.filter((s) => s.unlocked).length, 12);
  assert.equal(all12Slots.filter((s) => s.isSbr && s.unlocked).length, 6);
  assert.ok(all12Slots.some((s) => s.stand.id === 'tusk' && s.unlocked));
  assert.ok(all12Slots.some((s) => s.stand.id === 'd4c' && s.unlocked));
  assert.ok(all12Slots.some((s) => s.stand.id === 'the_world_sbr' && s.unlocked));
});

test('Dr. Bowser cannot be defeated until ALL viruses are destroyed and endless Arcade scales phases and saves max phase', () => {
  // Even if many pills clear via chains, surviving viruses keep Dr. Bowser alive (> 0 HP)
  const grid = createEmptyDrGrid();
  grid[13][0] = { kind: 'virus', color: 'blue' }; // 1 virus left untouched
  // Stack 12 red pills across rows 11-13 in cols 2..5 so dropping completes a multi-pill clear without touching the blue virus
  for (let c = 2; c <= 4; c += 1) {
    grid[13][c] = { kind: 'pill', color: 'red', link: 'single' };
    grid[12][c] = { kind: 'pill', color: 'yellow', link: 'single' };
  }
  const endlessStart = createDrBowserState(() => 0.1, { phase: 1, isEndless: true });
  const nonLethalState = {
    ...endlessStart,
    grid,
    virusesRemaining: 1,
    bowserHp: 30,
    bowserMaxHp: 180,
    active: {
      row: 1,
      col: 5,
      orientation: 1 as const,
      colorA: 'red' as const,
      colorB: 'red' as const,
    },
  };
  const afterPillOnlyClear = hardDropCapsule(nonLethalState, () => 0.1);
  assert.equal(afterPillOnlyClear.virusesRemaining, 1);
  assert.ok(afterPillOnlyClear.bowserHp > 0);
  assert.equal(afterPillOnlyClear.status, 'playing');

  // Now clear the final virus -> Dr. Bowser drops to 0 HP and Phase 1 clears with endless bonus
  const oneVirusGrid = createEmptyDrGrid();
  oneVirusGrid[13][3] = { kind: 'virus', color: 'blue' };
  oneVirusGrid[12][3] = { kind: 'pill', color: 'blue', link: 'single' };
  oneVirusGrid[11][3] = { kind: 'pill', color: 'blue', link: 'single' };
  const phaseCleared = hardDropCapsule(
    {
      ...afterPillOnlyClear,
      grid: oneVirusGrid,
      active: {
        row: 1,
        col: 3,
        orientation: 1 as const,
        colorA: 'blue' as const,
        colorB: 'blue' as const,
      },
    },
    () => 0.2
  );
  assert.equal(phaseCleared.status, 'victory');
  assert.equal(phaseCleared.bowserHp, 0);
  assert.equal(phaseCleared.virusesRemaining, 0);
  assert.ok(phaseCleared.score > afterPillOnlyClear.score);

  // Advancing to Phase 2 and Phase 3 escalates viruses and drop speed while preserving score
  const phase2 = advanceDrBowserEndlessPhase(phaseCleared, () => 0.37);
  assert.equal(phase2.phase, 2);
  assert.equal(phase2.isEndless, true);
  assert.equal(phase2.score, phaseCleared.score);
  assert.ok(phase2.initialViruses > endlessStart.initialViruses);
  assert.ok(getDrBowserTickMs(3) < getDrBowserTickMs(2));
  assert.ok(getDrBowserTickMs(2) < getDrBowserTickMs(1));

  // Mock window.localStorage to verify max phase & best score never downgrade
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };
  try {
    assert.deepEqual(loadDrBowserRecord(), { maxPhase: 0, bestScore: 0 });
    const r1 = saveDrBowserRecord(4, 3200);
    assert.equal(r1.isNewMaxPhase, true);
    assert.deepEqual(r1.record, { maxPhase: 4, bestScore: 3200 });

    const r2 = saveDrBowserRecord(2, 1500);
    assert.equal(r2.isNewMaxPhase, false);
    assert.deepEqual(loadDrBowserRecord(), { maxPhase: 4, bestScore: 3200 });
    assert.ok(store.has(DR_BOWSER_RECORD_STORAGE_KEY));
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});
