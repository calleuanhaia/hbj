import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activateVipRushOrder,
  BASE_ROBOT_CAP_PER_UNIT,
  BASE_ROBOT_LOADOUT_SLOTS,
  buyBenchAutoBot,
  buyBenchUpgrade,
  buyFacilityUpgrade,
  buyRobotUnits,
  buyTechMultiplier,
  canExpandFranchise,
  computeOfflineEarnings,
  createInitialTycoonState,
  ELECTRONIC_DEVICES,
  ElectronicsTycoonState,
  equipRobotModToSlot,
  expandFranchise,
  FACILITY_UPGRADES,
  formatBigCash,
  formatCraftDuration,
  getBenchClickCashValue,
  getBenchSaleValue,
  getChipCrateRewardAmount,
  getMaxAffordableRobotCount,
  getRobotCapPerUnit,
  getRobotLoadoutSlotCount,
  getRobotModDef,
  getRobotModUpgradeCost,
  getRobotUnitIncomePerSec,
  getTotalIncomePerSec,
  getVipRushMultiplier,
  MAX_CRAFTING_BAYS,
  MAX_MOD_LEVEL,
  openChipCrate,
  performBenchRepairClick,
  resolveCompletedCraftingJobs,
  ROBOT_CAP_BONUS_PER_RESET,
  ROBOT_MOD_DEFS,
  ROBOT_UNITS,
  sanitizeShopName,
  startCraftRobotMod,
  stepTycoonTickDetailed,
  swapRobotModSlots,
  unequipRobotModSlot,
  unlockElectronicBench,
  upgradeOwnedRobotMod,
} from './electronicsTycoonEngine';

test('24 benches track independent progress, upgrades, and dedicated bench Micro-Bots', () => {
  assert.equal(ELECTRONIC_DEVICES.length, 24);
  assert.equal(ROBOT_UNITS.length, 14);
  assert.equal(FACILITY_UPGRADES.length, 6);

  let state = {
    ...createInitialTycoonState(1000),
    cash: 2_000,
    runCashEarned: 2_000,
    lifetimeCash: 2_000,
  };

  for (let i = 0; i < 3; i++) {
    const res = performBenchRepairClick(state, 'drifted_controller');
    assert.equal(res.soldDevice, false);
    state = res.state;
  }
  const saleRes = performBenchRepairClick(state, 'drifted_controller');
  assert.equal(saleRes.soldDevice, true);
  assert.ok(saleRes.saleBonus > 0);
  state = saleRes.state;
  assert.equal(state.benches.drifted_controller.soldCount, 1);

  state = unlockElectronicBench(state, 'wireless_earbuds');
  assert.equal(state.benches.wireless_earbuds.unlocked, true);

  const clickBefore = getBenchClickCashValue(state, 'wireless_earbuds');
  state = buyBenchUpgrade(state, 'wireless_earbuds');
  assert.equal(state.benches.wireless_earbuds.level, 2);
  assert.equal(state.benches.drifted_controller.level, 1);
  assert.ok(getBenchClickCashValue(state, 'wireless_earbuds') > clickBefore);

  // Deploy Bench Micro-Bot on Pro Gamepad bench and advance enough time to complete 1 sale
  state = buyBenchAutoBot(state, 'drifted_controller');
  assert.equal(state.benches.drifted_controller.hasAutoBot, true);
  const tickOut = stepTycoonTickDetailed(state, 4);
  assert.ok(tickOut.autoSoldBenchIds.includes('drifted_controller'));
  assert.ok(tickOut.autoSaleCash > 0);
  assert.equal(tickOut.state.benches.drifted_controller.soldCount, 2);
});

test('facility upgrades scale click, sale, robot income, and VIP duration', () => {
  let state = {
    ...createInitialTycoonState(1000),
    cash: 50_000_000,
    runCashEarned: 50_000_000,
    lifetimeCash: 50_000_000,
  };

  const baseClick = getBenchClickCashValue(state, 'drifted_controller');
  const baseSale = getBenchSaleValue(state, 'drifted_controller');
  state = buyFacilityUpgrade(state, 'power_grid');
  state = buyFacilityUpgrade(state, 'shipping_dock');
  assert.equal(getBenchClickCashValue(state, 'drifted_controller'), Math.round(baseClick * 1.5));
  assert.equal(getBenchSaleValue(state, 'drifted_controller'), Math.round(baseSale * 1.5));

  state = buyFacilityUpgrade(state, 'vip_antenna');
  const rush = activateVipRushOrder(state);
  assert.equal(rush.state.rushRemainingSec, 22);
});

test('robot purchase cap per reset is enforced and expands after franchise reset', () => {
  const capRun0 = getRobotCapPerUnit(0);
  assert.equal(capRun0, BASE_ROBOT_CAP_PER_UNIT);

  let state = {
    ...createInitialTycoonState(1000),
    cash: 100_000_000,
    runCashEarned: 100_000_000,
    lifetimeCash: 100_000_000,
  };

  const maxBuy = getMaxAffordableRobotCount(
    'solder_bot',
    0,
    state.cash,
    state.franchiseLevel
  );
  assert.equal(maxBuy, capRun0);

  const overCap = buyRobotUnits(state, 'solder_bot', capRun0 + 1);
  assert.equal(overCap.robots.solder_bot, 0);

  state = buyRobotUnits(state, 'solder_bot', capRun0);
  assert.equal(state.robots.solder_bot, capRun0);

  const plusOne = buyRobotUnits(state, 'solder_bot', 1);
  assert.equal(plusOne.robots.solder_bot, capRun0);

  assert.equal(canExpandFranchise(state), true);
  const resetState = expandFranchise(state);
  assert.equal(resetState.franchiseLevel, 1);
  assert.equal(resetState.franchiseMultiplier, 2.5);
  assert.equal(resetState.robots.solder_bot, 0);
  assert.equal(resetState.unopenedChipCrates, 1);
  assert.equal(
    getRobotCapPerUnit(resetState.franchiseLevel),
    BASE_ROBOT_CAP_PER_UNIT + ROBOT_CAP_BONUS_PER_RESET
  );
});

test('tech multipliers, offline earnings, and big number formatting behave accurately', () => {
  let state = {
    ...createInitialTycoonState(1000),
    cash: 10_000,
    runCashEarned: 10_000,
    lifetimeCash: 10_000,
  };

  state = buyRobotUnits(state, 'solder_bot', 5); // $10/s
  assert.equal(getTotalIncomePerSec(state), 10);

  state = buyTechMultiplier(state, 'flux_paste'); // 1.5x -> $15/s
  assert.equal(getTotalIncomePerSec(state), 15);

  const offline = computeOfflineEarnings(state, 1000 + 60_000);
  assert.equal(offline.elapsedSec, 60);
  assert.equal(offline.earnedCash, 900);

  assert.equal(formatBigCash(950), '$950');
  assert.equal(formatBigCash(1_500_000), '$1.50M');
  assert.equal(formatBigCash(2_400_000_000), '$2.40B');
  assert.equal(sanitizeShopName('   '), "Julia's Electronics");
});

test('chip crates, real-time crafting queue (up to 10m), and module upgrades work cleanly', () => {
  assert.equal(ROBOT_MOD_DEFS.length, 12);
  const longestMod = ROBOT_MOD_DEFS.reduce(
    (max, def) => (def.craftDurationSec > max.craftDurationSec ? def : max),
    ROBOT_MOD_DEFS[0]
  );
  assert.equal(longestMod.id, 'singularity_neural_core');
  assert.equal(longestMod.craftDurationSec, 600);
  assert.equal(formatCraftDuration(600), '10:00');

  let state = {
    ...createInitialTycoonState(1_000),
    runCashEarned: 20_000_000,
  };

  // Franchise reset grants 1 unopened Chip Crate and preserves lab progress
  state = expandFranchise(state);
  assert.equal(state.unopenedChipCrates, 1);

  const crateOpen = openChipCrate(state);
  assert.equal(crateOpen.chipsAwarded, getChipCrateRewardAmount(state.franchiseLevel));
  state = crateOpen.state;
  assert.equal(state.unopenedChipCrates, 0);
  assert.equal(state.totalCratesOpened, 1);
  assert.equal(state.chips, crateOpen.chipsAwarded);

  // Give enough chips to test concurrent bay limit & 10m flagship crafting
  state = { ...state, chips: 60 };
  const startTime = 10_000;
  state = startCraftRobotMod(state, 'solder_twin_core', startTime); // 20s
  state = startCraftRobotMod(state, 'singularity_neural_core', startTime); // 600s
  assert.equal(state.craftingJobs.length, MAX_CRAFTING_BAYS);

  // 3rd concurrent craft must be blocked while 2 crafting bays are busy
  const blockedThird = startCraftRobotMod(state, 'drone_swarm_link', startTime);
  assert.equal(blockedThird.craftingJobs.length, MAX_CRAFTING_BAYS);

  // Before 20s finishes, neither module is owned
  const earlyTick = stepTycoonTickDetailed(state, 0.1, startTime + 19_000);
  assert.equal(earlyTick.completedModIds.length, 0);
  assert.equal(earlyTick.state.ownedMods.solder_twin_core, undefined);

  // At 20s, solder_twin_core finishes while singularity_neural_core stays crafting
  const midTick = stepTycoonTickDetailed(earlyTick.state, 0.1, startTime + 20_000);
  assert.deepEqual(midTick.completedModIds, ['solder_twin_core']);
  assert.equal(midTick.state.ownedMods.solder_twin_core?.level, 1);
  assert.equal(midTick.state.craftingJobs.length, 1);

  // At 10 minutes (600s), singularity_neural_core finishes
  const finalResolved = resolveCompletedCraftingJobs(midTick.state, startTime + 600_000);
  assert.deepEqual(finalResolved.completedModIds, ['singularity_neural_core']);
  assert.equal(finalResolved.state.ownedMods.singularity_neural_core?.level, 1);
  assert.equal(finalResolved.state.craftingJobs.length, 0);

  // Upgrade solder_twin_core from Lv.1 to Lv.5 and verify max cap
  let modState = finalResolved.state;
  for (let expectedLevel = 2; expectedLevel <= MAX_MOD_LEVEL; expectedLevel++) {
    const cost = getRobotModUpgradeCost('solder_twin_core', expectedLevel - 1);
    modState = { ...modState, chips: cost };
    modState = upgradeOwnedRobotMod(modState, 'solder_twin_core');
    assert.equal(modState.ownedMods.solder_twin_core?.level, expectedLevel);
  }
  const overMax = upgradeOwnedRobotMod({ ...modState, chips: 999 }, 'solder_twin_core');
  assert.equal(overMax.ownedMods.solder_twin_core?.level, MAX_MOD_LEVEL);

  // Subsequent Franchise reset preserves chips, crates, ownedMods, and craftingJobs
  const nextReset = expandFranchise({
    ...overMax,
    runCashEarned: 999_999_999_999,
  });
  assert.equal(nextReset.ownedMods.solder_twin_core?.level, MAX_MOD_LEVEL);
  assert.equal(nextReset.ownedMods.singularity_neural_core?.level, 1);
  assert.equal(nextReset.unopenedChipCrates, 1);
});

test('loadout slots enforce limits, support swap/unequip, and apply robot-specific vs universal mods', () => {
  assert.equal(getRobotLoadoutSlotCount(0), BASE_ROBOT_LOADOUT_SLOTS);
  assert.equal(getRobotLoadoutSlotCount(2), 5);
  assert.equal(getRobotLoadoutSlotCount(4), 6);

  let state: ElectronicsTycoonState = {
    ...createInitialTycoonState(1_000),
    cash: 1_000_000,
    ownedMods: {
      solder_twin_core: { level: 1 },
      cap_breaker_firmware: { level: 2 },
      rush_capacitor: { level: 3 },
      bench_autobot_ai: { level: 2 },
      overclock_bus: { level: 1 },
    },
  };

  state = buyRobotUnits(state, 'solder_bot', 2);
  state = buyRobotUnits(state, 'quantum_forge', 1);

  const baseSolderIncome = getRobotUnitIncomePerSec('solder_bot', 2, state);
  const baseQuantumIncome = getRobotUnitIncomePerSec('quantum_forge', 1, state);
  const baseSale = getBenchSaleValue(state, 'drifted_controller');
  assert.equal(getVipRushMultiplier(state), 4);
  assert.equal(getRobotCapPerUnit(0, state), BASE_ROBOT_CAP_PER_UNIT);

  // Equip robot-specific solder_twin_core (2x on solder_bot + desolder_bot only)
  state = equipRobotModToSlot(state, 'solder_twin_core', 0);
  assert.equal(getRobotUnitIncomePerSec('solder_bot', 2, state), baseSolderIncome * 2);
  assert.equal(getRobotUnitIncomePerSec('quantum_forge', 1, state), baseQuantumIncome);

  // Equip cap_breaker_firmware Lv.2 (+6 robot cap), rush_capacitor Lv.3 (7x VIP Rush), bench_autobot_ai Lv.2 (1.5x sale)
  state = equipRobotModToSlot(state, 'cap_breaker_firmware', 1);
  state = equipRobotModToSlot(state, 'rush_capacitor', 2);
  state = equipRobotModToSlot(state, 'bench_autobot_ai', 3);

  assert.equal(
    getRobotCapPerUnit(0, state),
    BASE_ROBOT_CAP_PER_UNIT + getRobotModDef('cap_breaker_firmware').levelValues[1]
  );
  assert.equal(getVipRushMultiplier(state), getRobotModDef('rush_capacitor').levelValues[2]);
  assert.equal(
    getBenchSaleValue(state, 'drifted_controller'),
    Math.round(baseSale * (getRobotModDef('bench_autobot_ai').secondaryValues?.[1] ?? 1))
  );

  // Swap slots 0 and 2, and reject out-of-range slot index (>= 4 at franchise 0)
  state = swapRobotModSlots(state, 0, 2);
  assert.equal(state.equippedModSlots[0], 'rush_capacitor');
  assert.equal(state.equippedModSlots[2], 'solder_twin_core');

  const outOfRange = equipRobotModToSlot(state, 'overclock_bus', 4);
  assert.equal(outOfRange.equippedModSlots.includes('overclock_bus'), false);

  // Unequip slot 2 removes solder_twin_core multiplier
  state = unequipRobotModSlot(state, 2);
  assert.equal(state.equippedModSlots[2], null);
  assert.equal(getRobotUnitIncomePerSec('solder_bot', 2, state), baseSolderIncome);
});
