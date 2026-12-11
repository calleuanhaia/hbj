export const TYCOON_STORAGE_KEY = 'hbj_julia_electronics_tycoon_v1';
export const DEFAULT_SHOP_NAME = "Julia's Electronics";
export const MAX_OFFLINE_SECONDS = 8 * 60 * 60;
export const BASE_ROBOT_CAP_PER_UNIT = 12;
export const ROBOT_CAP_BONUS_PER_RESET = 8;
export const MAX_CRAFTING_BAYS = 2;
export const MAX_MOD_LEVEL = 5;
export const BASE_ROBOT_LOADOUT_SLOTS = 4;
export const MAX_ROBOT_LOADOUT_SLOTS = 6;

export type RobotUnitId =
  | 'solder_bot'
  | 'desolder_bot'
  | 'scanner_drone'
  | 'conveyor_arm'
  | 'refurb_unit'
  | 'micro_tweezers_bot'
  | 'pcb_printer'
  | 'diag_server'
  | 'laser_calibrator'
  | 'cleanroom_droid'
  | 'nano_swarm'
  | 'cryo_assembler'
  | 'orbital_fabricator'
  | 'quantum_forge';

export type RobotModId =
  | 'solder_twin_core'
  | 'drone_swarm_link'
  | 'bench_autobot_ai'
  | 'gantry_hydraulics'
  | 'refurb_qa_matrix'
  | 'cap_breaker_firmware'
  | 'pcb_litho_array'
  | 'rush_capacitor'
  | 'overclock_bus'
  | 'nano_resonance'
  | 'orbital_zero_g'
  | 'singularity_neural_core';

export interface RobotModDef {
  id: RobotModId;
  name: string;
  category: 'specific' | 'synergy' | 'chassis';
  targetRobotIds: readonly RobotUnitId[] | 'all' | 'bench_autobot';
  targetLabel: string;
  description: string;
  craftChipCost: number;
  craftDurationSec: number;
  upgradeBaseChipCost: number;
  accentColor: string;
  levelValues: readonly [number, number, number, number, number];
  secondaryValues?: readonly [number, number, number, number, number];
}

export interface OwnedRobotMod {
  level: number;
}

export interface CraftingModJob {
  id: string;
  modId: RobotModId;
  startedAtMs: number;
  completesAtMs: number;
  durationSec: number;
}

export interface ElectronicDeviceDef {
  id: string;
  tier: number;
  name: string;
  issueLabel: string;
  baseClickValue: number;
  baseSaleValue: number;
  repairPointsRequired: number;
  unlockCost: number;
  upgradeBaseCost: number;
  upgradeCostGrowth: number;
  autoBotCost: number;
  accentColor: string;
}

export interface ElectronicBenchState {
  unlocked: boolean;
  level: number;
  repairProgress: number;
  soldCount: number;
  hasAutoBot: boolean;
}

export interface RobotUnitDef {
  id: RobotUnitId;
  name: string;
  role: string;
  baseCost: number;
  costGrowth: number;
  baseIncomePerSec: number;
  accentColor: string;
}

export interface TechMultiplierDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  multiplier: number;
}

export interface FacilityUpgradeDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  effectLabel: string;
}

export interface ElectronicsTycoonState {
  shopName: string;
  hasNamedShop: boolean;
  cash: number;
  runCashEarned: number;
  lifetimeCash: number;
  totalDevicesSold: number;
  totalClicks: number;
  selectedDeviceId: string;
  benches: Record<string, ElectronicBenchState>;
  robots: Record<RobotUnitId, number>;
  purchasedTechIds: string[];
  purchasedFacilityIds: string[];
  franchiseLevel: number;
  franchiseMultiplier: number;
  rushRemainingSec: number;
  chips: number;
  unopenedChipCrates: number;
  totalCratesOpened: number;
  ownedMods: Partial<Record<RobotModId, OwnedRobotMod>>;
  craftingJobs: CraftingModJob[];
  equippedModSlots: Array<RobotModId | null>;
  lastSavedAtMs: number;
}

export const ELECTRONIC_DEVICES: readonly ElectronicDeviceDef[] = [
  {
    id: 'drifted_controller',
    tier: 0,
    name: 'Pro Gamepad',
    issueLabel: 'Analog Stick Drift',
    baseClickValue: 1,
    baseSaleValue: 8,
    repairPointsRequired: 4,
    unlockCost: 0,
    upgradeBaseCost: 45,
    upgradeCostGrowth: 1.62,
    autoBotCost: 350,
    accentColor: '#38bdf8',
  },
  {
    id: 'wireless_earbuds',
    tier: 1,
    name: 'Wireless Earbuds',
    issueLabel: 'Dead Left Driver',
    baseClickValue: 3,
    baseSaleValue: 20,
    repairPointsRequired: 6,
    unlockCost: 380,
    upgradeBaseCost: 180,
    upgradeCostGrowth: 1.63,
    autoBotCost: 1_200,
    accentColor: '#60a5fa',
  },
  {
    id: 'mech_keyboard',
    tier: 2,
    name: 'Mechanical Keyboard',
    issueLabel: 'Chattering Hot-Swap Keys',
    baseClickValue: 5,
    baseSaleValue: 54,
    repairPointsRequired: 7,
    unlockCost: 2_200,
    upgradeBaseCost: 750,
    upgradeCostGrowth: 1.64,
    autoBotCost: 4_800,
    accentColor: '#818cf8',
  },
  {
    id: 'cracked_phone',
    tier: 3,
    name: 'Flagship Smartphone',
    issueLabel: 'Shattered OLED Glass',
    baseClickValue: 13,
    baseSaleValue: 145,
    repairPointsRequired: 8,
    unlockCost: 12_500,
    upgradeBaseCost: 3_600,
    upgradeCostGrowth: 1.65,
    autoBotCost: 24_000,
    accentColor: '#fb7185',
  },
  {
    id: 'smartwatch_ultra',
    tier: 4,
    name: 'Smartwatch Ultra',
    issueLabel: 'Swollen Battery Cell',
    baseClickValue: 32,
    baseSaleValue: 390,
    repairPointsRequired: 9,
    unlockCost: 68_000,
    upgradeBaseCost: 18_000,
    upgradeCostGrowth: 1.65,
    autoBotCost: 120_000,
    accentColor: '#f472b6',
  },
  {
    id: 'eink_reader',
    tier: 5,
    name: 'E-Ink Tablet',
    issueLabel: 'Ghosting Display Ribbon',
    baseClickValue: 82,
    baseSaleValue: 1_050,
    repairPointsRequired: 10,
    unlockCost: 380_000,
    upgradeBaseCost: 92_000,
    upgradeCostGrowth: 1.66,
    autoBotCost: 620_000,
    accentColor: '#94a3b8',
  },
  {
    id: 'retro_console',
    tier: 6,
    name: '16-Bit Retro Console',
    issueLabel: 'Blown Power Capacitor',
    baseClickValue: 215,
    baseSaleValue: 2_900,
    repairPointsRequired: 11,
    unlockCost: 2_100_000,
    upgradeBaseCost: 480_000,
    upgradeCostGrowth: 1.67,
    autoBotCost: 3_200_000,
    accentColor: '#f59e0b',
  },
  {
    id: 'studio_dj_mixer',
    tier: 7,
    name: 'Studio DJ Mixer',
    issueLabel: 'Crackling Crossfader',
    baseClickValue: 580,
    baseSaleValue: 8_200,
    repairPointsRequired: 12,
    unlockCost: 12_000_000,
    upgradeBaseCost: 2_600_000,
    upgradeCostGrowth: 1.68,
    autoBotCost: 17_500_000,
    accentColor: '#fbbf24',
  },
  {
    id: 'vr_headset',
    tier: 8,
    name: 'VR Headset Pro',
    issueLabel: 'Desynced Gyro Sensor',
    baseClickValue: 1_600,
    baseSaleValue: 24_000,
    repairPointsRequired: 14,
    unlockCost: 68_000_000,
    upgradeBaseCost: 14_500_000,
    upgradeCostGrowth: 1.68,
    autoBotCost: 98_000_000,
    accentColor: '#c084fc',
  },
  {
    id: 'handheld_deck',
    tier: 9,
    name: 'Handheld PC Deck',
    issueLabel: 'Overheating APU Fan',
    baseClickValue: 4_500,
    baseSaleValue: 72_000,
    repairPointsRequired: 15,
    unlockCost: 390_000_000,
    upgradeBaseCost: 82_000_000,
    upgradeCostGrowth: 1.69,
    autoBotCost: 560_000_000,
    accentColor: '#38bdf8',
  },
  {
    id: 'gaming_laptop',
    tier: 10,
    name: 'RGB Gaming Laptop',
    issueLabel: 'Thermal Paste Dryout',
    baseClickValue: 13_000,
    baseSaleValue: 220_000,
    repairPointsRequired: 16,
    unlockCost: 2_300_000_000,
    upgradeBaseCost: 480_000_000,
    upgradeCostGrowth: 1.7,
    autoBotCost: 3_300_000_000,
    accentColor: '#4ade80',
  },
  {
    id: 'oled_monitor',
    tier: 11,
    name: 'Curved OLED Monitor',
    issueLabel: 'Dead Pixel Column',
    baseClickValue: 38_000,
    baseSaleValue: 690_000,
    repairPointsRequired: 18,
    unlockCost: 14_000_000_000,
    upgradeBaseCost: 2_900_000_000,
    upgradeCostGrowth: 1.7,
    autoBotCost: 20_000_000_000,
    accentColor: '#22d3ee',
  },
  {
    id: 'mirrorless_cam',
    tier: 12,
    name: '4K Mirrorless Camera',
    issueLabel: 'Jammed Shutter Blade',
    baseClickValue: 115_000,
    baseSaleValue: 2_200_000,
    repairPointsRequired: 19,
    unlockCost: 88_000_000_000,
    upgradeBaseCost: 18_000_000_000,
    upgradeCostGrowth: 1.71,
    autoBotCost: 125_000_000_000,
    accentColor: '#fb923c',
  },
  {
    id: 'arcade_cabinet',
    tier: 13,
    name: 'Arcade Upright Cabinet',
    issueLabel: 'Flickering CRT Flyback',
    baseClickValue: 350_000,
    baseSaleValue: 7_200_000,
    repairPointsRequired: 20,
    unlockCost: 560_000_000_000,
    upgradeBaseCost: 115_000_000_000,
    upgradeCostGrowth: 1.72,
    autoBotCost: 780_000_000_000,
    accentColor: '#e11d48',
  },
  {
    id: 'rtx_gpu',
    tier: 14,
    name: 'Triple-Fan GPU Rig',
    issueLabel: 'Faulty VRAM Module',
    baseClickValue: 1_100_000,
    baseSaleValue: 24_000_000,
    repairPointsRequired: 22,
    unlockCost: 3_600_000_000_000,
    upgradeBaseCost: 740_000_000_000,
    upgradeCostGrowth: 1.72,
    autoBotCost: 5_000_000_000_000,
    accentColor: '#a78bfa',
  },
  {
    id: 'smart_home_hub',
    tier: 15,
    name: 'Smart Home Core',
    issueLabel: 'Bricked Zigbee Radio',
    baseClickValue: 3_600_000,
    baseSaleValue: 82_000_000,
    repairPointsRequired: 24,
    unlockCost: 24_000_000_000_000,
    upgradeBaseCost: 4_800_000_000_000,
    upgradeCostGrowth: 1.73,
    autoBotCost: 34_000_000_000_000,
    accentColor: '#2dd4bf',
  },
  {
    id: 'auto_drone',
    tier: 16,
    name: 'Autonomous Drone',
    issueLabel: 'Cracked Gimbal Rotor',
    baseClickValue: 12_000_000,
    baseSaleValue: 290_000_000,
    repairPointsRequired: 25,
    unlockCost: 165_000_000_000_000,
    upgradeBaseCost: 33_000_000_000_000,
    upgradeCostGrowth: 1.73,
    autoBotCost: 230_000_000_000_000,
    accentColor: '#34d399',
  },
  {
    id: 'ebike_controller',
    tier: 17,
    name: 'EV Power Controller',
    issueLabel: 'Shorted MOSFET Bank',
    baseClickValue: 41_000_000,
    baseSaleValue: 1_050_000_000,
    repairPointsRequired: 27,
    unlockCost: 1_150_000_000_000_000,
    upgradeBaseCost: 230_000_000_000_000,
    upgradeCostGrowth: 1.74,
    autoBotCost: 1_600_000_000_000_000,
    accentColor: '#f97316',
  },
  {
    id: 'holo_projector',
    tier: 18,
    name: 'Hologram Projector',
    issueLabel: 'Misaligned Laser Prism',
    baseClickValue: 145_000_000,
    baseSaleValue: 3_900_000_000,
    repairPointsRequired: 29,
    unlockCost: 8_200_000_000_000_000,
    upgradeBaseCost: 1_650_000_000_000_000,
    upgradeCostGrowth: 1.74,
    autoBotCost: 11_500_000_000_000_000,
    accentColor: '#22d3ee',
  },
  {
    id: 'neural_synth',
    tier: 19,
    name: 'Neural Synth Rig',
    issueLabel: 'Corrupted DSP Firmware',
    baseClickValue: 520_000_000,
    baseSaleValue: 15_000_000_000,
    repairPointsRequired: 31,
    unlockCost: 60_000_000_000_000_000,
    upgradeBaseCost: 12_000_000_000_000_000,
    upgradeCostGrowth: 1.75,
    autoBotCost: 85_000_000_000_000_000,
    accentColor: '#e879f9',
  },
  {
    id: 'ai_server',
    tier: 20,
    name: 'AI Compute Blade',
    issueLabel: 'Fiber Bus Desync',
    baseClickValue: 1_900_000_000,
    baseSaleValue: 58_000_000_000,
    repairPointsRequired: 34,
    unlockCost: 450_000_000_000_000_000,
    upgradeBaseCost: 90_000_000_000_000_000,
    upgradeCostGrowth: 1.75,
    autoBotCost: 640_000_000_000_000_000,
    accentColor: '#2dd4bf',
  },
  {
    id: 'fusion_reactor',
    tier: 21,
    name: 'Micro-Fusion Core',
    issueLabel: 'Magnetic Coil Drift',
    baseClickValue: 7_200_000_000,
    baseSaleValue: 230_000_000_000,
    repairPointsRequired: 36,
    unlockCost: 3_500_000_000_000_000_000,
    upgradeBaseCost: 700_000_000_000_000_000,
    upgradeCostGrowth: 1.76,
    autoBotCost: 5_000_000_000_000_000_000,
    accentColor: '#fb7185',
  },
  {
    id: 'orbital_array',
    tier: 22,
    name: 'Orbital Sat-Link',
    issueLabel: 'Solar Array Short',
    baseClickValue: 28_000_000_000,
    baseSaleValue: 960_000_000_000,
    repairPointsRequired: 40,
    unlockCost: 28_000_000_000_000_000_000,
    upgradeBaseCost: 5_600_000_000_000_000_000,
    upgradeCostGrowth: 1.76,
    autoBotCost: 40_000_000_000_000_000_000,
    accentColor: '#fde047',
  },
  {
    id: 'quantum_core',
    tier: 23,
    name: 'Quantum Mainframe',
    issueLabel: 'Cryo-Circuit Recalibration',
    baseClickValue: 115_000_000_000,
    baseSaleValue: 4_200_000_000_000,
    repairPointsRequired: 44,
    unlockCost: 240_000_000_000_000_000_000,
    upgradeBaseCost: 48_000_000_000_000_000_000,
    upgradeCostGrowth: 1.78,
    autoBotCost: 340_000_000_000_000_000_000,
    accentColor: '#facc15',
  },
];

export const ROBOT_UNITS: readonly RobotUnitDef[] = [
  {
    id: 'solder_bot',
    name: 'Mini Solder Bot',
    role: 'Auto-solders loose boards on early benches',
    baseCost: 140,
    costGrowth: 1.32,
    baseIncomePerSec: 2,
    accentColor: '#38bdf8',
  },
  {
    id: 'desolder_bot',
    name: 'Flux Vacuum Bot',
    role: 'Strips burnt solder & cleans oxidized pads',
    baseCost: 920,
    costGrowth: 1.32,
    baseIncomePerSec: 8,
    accentColor: '#60a5fa',
  },
  {
    id: 'scanner_drone',
    name: 'Circuit Scanner Drone',
    role: 'Hovers & spots shorted chips in seconds',
    baseCost: 6_200,
    costGrowth: 1.33,
    baseIncomePerSec: 34,
    accentColor: '#34d399',
  },
  {
    id: 'conveyor_arm',
    name: 'Conveyor Arm MK-II',
    role: 'Articulated gantry arm boxing gadgets nonstop',
    baseCost: 48_000,
    costGrowth: 1.35,
    baseIncomePerSec: 115,
    accentColor: '#f59e0b',
  },
  {
    id: 'refurb_unit',
    name: 'Auto-Refurbish Unit',
    role: 'Polishes & stress-tests refurbished consoles',
    baseCost: 380_000,
    costGrowth: 1.35,
    baseIncomePerSec: 520,
    accentColor: '#fb7185',
  },
  {
    id: 'micro_tweezers_bot',
    name: 'SMD Placement Bot',
    role: 'Places microscopic resistors at 400 BPM',
    baseCost: 3_200_000,
    costGrowth: 1.36,
    baseIncomePerSec: 2_600,
    accentColor: '#c084fc',
  },
  {
    id: 'pcb_printer',
    name: 'PCB Print Bot',
    role: 'Etches multi-layer custom circuit boards',
    baseCost: 29_000_000,
    costGrowth: 1.36,
    baseIncomePerSec: 14_000,
    accentColor: '#a78bfa',
  },
  {
    id: 'diag_server',
    name: 'AI Diagnostic Bot',
    role: 'Automated QA rack running 50k tests/sec',
    baseCost: 280_000_000,
    costGrowth: 1.37,
    baseIncomePerSec: 82_000,
    accentColor: '#2dd4bf',
  },
  {
    id: 'laser_calibrator',
    name: 'Laser Optics Bot',
    role: 'Precision-aligns camera & VR optical arrays',
    baseCost: 3_000_000_000,
    costGrowth: 1.37,
    baseIncomePerSec: 520_000,
    accentColor: '#fb923c',
  },
  {
    id: 'cleanroom_droid',
    name: 'Cleanroom Wafer Droid',
    role: 'Handles silicon dies inside sterile airlocks',
    baseCost: 35_000_000_000,
    costGrowth: 1.38,
    baseIncomePerSec: 3_600_000,
    accentColor: '#22d3ee',
  },
  {
    id: 'nano_swarm',
    name: 'Nano-Assembly Swarm',
    role: 'Microscopic repair bots for high-end silicon',
    baseCost: 440_000_000_000,
    costGrowth: 1.38,
    baseIncomePerSec: 27_000_000,
    accentColor: '#fde047',
  },
  {
    id: 'cryo_assembler',
    name: 'Cryo-Weld Mech',
    role: 'Builds EV & superconductor power modules',
    baseCost: 6_200_000_000_000,
    costGrowth: 1.39,
    baseIncomePerSec: 220_000_000,
    accentColor: '#60a5fa',
  },
  {
    id: 'orbital_fabricator',
    name: 'Zero-G Sat Bot',
    role: 'Calibrates orbital transmitters in vacuum chambers',
    baseCost: 95_000_000_000_000,
    costGrowth: 1.39,
    baseIncomePerSec: 1_900_000_000,
    accentColor: '#e879f9',
  },
  {
    id: 'quantum_forge',
    name: 'Quantum Core Robot',
    role: 'Prints next-gen hardware at megafactory scale',
    baseCost: 1_700_000_000_000_000,
    costGrowth: 1.4,
    baseIncomePerSec: 18_500_000_000,
    accentColor: '#facc15',
  },
];

export const TECH_MULTIPLIERS: readonly TechMultiplierDef[] = [
  {
    id: 'flux_paste',
    name: 'Silver Thermal Flux',
    description: '1.5x cash from all benches & robots',
    cost: 4_500,
    multiplier: 1.5,
  },
  {
    id: 'gold_connectors',
    name: 'Gold-Plated Connectors',
    description: '1.35x cash from all benches & robots',
    cost: 65_000,
    multiplier: 1.35,
  },
  {
    id: 'express_checkout',
    name: 'Express Storefront POS',
    description: '1.4x cash from all benches & robots',
    cost: 950_000,
    multiplier: 1.4,
  },
  {
    id: 'overclocked_belts',
    name: 'Overclocked Conveyor Belts',
    description: '1.45x cash from all benches & robots',
    cost: 14_000_000,
    multiplier: 1.45,
  },
  {
    id: 'robot_sync_os',
    name: 'Factory Hive-Mind OS',
    description: '1.55x cash from all benches & robots',
    cost: 240_000_000,
    multiplier: 1.55,
  },
  {
    id: 'cyber_showroom',
    name: 'Neon Showroom Windows',
    description: '1.65x cash from all benches & robots',
    cost: 4_800_000_000,
    multiplier: 1.65,
  },
  {
    id: 'orbital_logistics',
    name: 'Orbital Drone Logistics',
    description: '1.8x cash from all benches & robots',
    cost: 120_000_000_000,
    multiplier: 1.8,
  },
  {
    id: 'cryo_buses',
    name: 'Superconducting Bus Lines',
    description: '1.95x cash from all benches & robots',
    cost: 3_600_000_000_000,
    multiplier: 1.95,
  },
  {
    id: 'quantum_profit_matrix',
    name: 'Quantum Profit Matrix',
    description: '2.15x cash from all benches & robots',
    cost: 130_000_000_000_000,
    multiplier: 2.15,
  },
  {
    id: 'singularity_foundry',
    name: 'Singularity Foundry Core',
    description: '2.5x cash from all benches & robots',
    cost: 6_000_000_000_000_000,
    multiplier: 2.5,
  },
];

export const FACILITY_UPGRADES: readonly FacilityUpgradeDef[] = [
  {
    id: 'power_grid',
    name: '3-Phase Workshop Grid',
    description: 'Boosts manual click payout on every workbench by +50%',
    cost: 18_000,
    effectLabel: '+50% Click Cash',
  },
  {
    id: 'shipping_dock',
    name: 'Express Shipping Bay',
    description: 'Boosts finished device sale bonuses on all benches by +50%',
    cost: 220_000,
    effectLabel: '+50% Sale Bonus',
  },
  {
    id: 'twin_conveyors',
    name: 'Twin-Lane Conveyor Belts',
    description: 'Boosts passive robot $/sec income across the floor by +50%',
    cost: 2_800_000,
    effectLabel: '+50% Robot $/s',
  },
  {
    id: 'vip_antenna',
    name: 'VIP Order Satellite Dish',
    description: 'VIP Rush lasts 22s & awards 1.35x instant cash burst',
    cost: 42_000_000,
    effectLabel: 'Longer & Bigger VIP Rush',
  },
  {
    id: 'robot_overclock',
    name: 'Bench Micro-Bot Overclock',
    description: 'Bench Micro-Bots repair 1.85x faster & robots earn +50% more',
    cost: 750_000_000,
    effectLabel: '1.85x Bench Auto-Bot Speed',
  },
  {
    id: 'megastore_neon',
    name: 'Megastore Neon Atrium',
    description: 'Doubles every bench click & sale bonus across all 24 benches',
    cost: 18_000_000_000,
    effectLabel: '2x All Bench Payouts',
  },
];

export const ROBOT_MOD_DEFS: readonly RobotModDef[] = [
  {
    id: 'solder_twin_core',
    name: 'Solder & Flux Twin-Core',
    category: 'specific',
    targetRobotIds: ['solder_bot', 'desolder_bot'],
    targetLabel: 'Mini Solder Bot + Flux Vacuum Bot',
    description: 'Overcharges early soldering robots with dual-tip thermal arrays.',
    craftChipCost: 3,
    craftDurationSec: 20,
    upgradeBaseChipCost: 3,
    accentColor: '#38bdf8',
    levelValues: [2, 3, 4.5, 6.5, 9],
  },
  {
    id: 'drone_swarm_link',
    name: 'Drone Swarm Telemetry',
    category: 'specific',
    targetRobotIds: ['scanner_drone', 'laser_calibrator'],
    targetLabel: 'Circuit Scanner Drone + Laser Optics Bot',
    description: 'Links airborne drones & optical laser bots onto one target mesh.',
    craftChipCost: 4,
    craftDurationSec: 45,
    upgradeBaseChipCost: 4,
    accentColor: '#34d399',
    levelValues: [2, 3, 4.5, 6.5, 9],
  },
  {
    id: 'bench_autobot_ai',
    name: 'Bench Micro-Bot AI Core',
    category: 'specific',
    targetRobotIds: 'bench_autobot',
    targetLabel: 'All Bench Micro-Bots',
    description: 'Speeds up automated bench repairs & boosts device sale prices.',
    craftChipCost: 4,
    craftDurationSec: 60,
    upgradeBaseChipCost: 4,
    accentColor: '#4ade80',
    levelValues: [1.5, 2, 2.6, 3.3, 4.2],
    secondaryValues: [1.25, 1.5, 1.8, 2.2, 2.75],
  },
  {
    id: 'gantry_hydraulics',
    name: 'Servo Gantry Hydraulics',
    category: 'specific',
    targetRobotIds: ['conveyor_arm', 'micro_tweezers_bot'],
    targetLabel: 'Conveyor Arm MK-II + SMD Placement Bot',
    description: 'High-pressure servos double arm pick-and-place speed.',
    craftChipCost: 5,
    craftDurationSec: 90,
    upgradeBaseChipCost: 5,
    accentColor: '#f59e0b',
    levelValues: [2, 3, 4.5, 6.5, 9],
  },
  {
    id: 'refurb_qa_matrix',
    name: 'QA Neural Diagnostics',
    category: 'specific',
    targetRobotIds: ['refurb_unit', 'diag_server'],
    targetLabel: 'Auto-Refurbish Unit + AI Diagnostic Bot',
    description: 'Predictive fault triage eliminates test-bench bottlenecks.',
    craftChipCost: 5,
    craftDurationSec: 120,
    upgradeBaseChipCost: 5,
    accentColor: '#fb7185',
    levelValues: [2.2, 3.4, 5, 7.5, 11],
  },
  {
    id: 'cap_breaker_firmware',
    name: 'Cap Breaker Firmware',
    category: 'chassis',
    targetRobotIds: 'all',
    targetLabel: 'All Robots (Cap Expander)',
    description: 'Raises per-reset robot purchase cap while slotted.',
    craftChipCost: 6,
    craftDurationSec: 150,
    upgradeBaseChipCost: 6,
    accentColor: '#60a5fa',
    levelValues: [3, 6, 10, 15, 22],
  },
  {
    id: 'pcb_litho_array',
    name: 'EUV Lithography Array',
    category: 'specific',
    targetRobotIds: ['pcb_printer', 'cleanroom_droid'],
    targetLabel: 'PCB Print Bot + Cleanroom Wafer Droid',
    description: 'Sub-nanometer wafer etching for mid-late factory lines.',
    craftChipCost: 7,
    craftDurationSec: 210,
    upgradeBaseChipCost: 7,
    accentColor: '#a78bfa',
    levelValues: [2.5, 4, 6, 9, 13],
  },
  {
    id: 'rush_capacitor',
    name: 'VIP Rush Capacitor',
    category: 'synergy',
    targetRobotIds: 'all',
    targetLabel: 'All Robots & Benches (VIP Rush)',
    description: 'Amplifies VIP Rush multiplier from 4x up to 10x while slotted.',
    craftChipCost: 7,
    craftDurationSec: 240,
    upgradeBaseChipCost: 7,
    accentColor: '#fde047',
    levelValues: [5, 6, 7, 8.5, 10],
  },
  {
    id: 'overclock_bus',
    name: 'Hive-Mind Overclock Bus',
    category: 'synergy',
    targetRobotIds: 'all',
    targetLabel: 'All Robots (Slot Synergy)',
    description: 'Boosts every robot per module equipped in your loadout slots.',
    craftChipCost: 8,
    craftDurationSec: 360,
    upgradeBaseChipCost: 8,
    accentColor: '#22d3ee',
    levelValues: [0.2, 0.35, 0.55, 0.8, 1.15],
  },
  {
    id: 'nano_resonance',
    name: 'Nano-Swarm Resonance',
    category: 'specific',
    targetRobotIds: ['nano_swarm', 'cryo_assembler'],
    targetLabel: 'Nano-Assembly Swarm + Cryo-Weld Mech',
    description: 'Harmonic magnetic containment supercharges heavy assemblers.',
    craftChipCost: 9,
    craftDurationSec: 450,
    upgradeBaseChipCost: 9,
    accentColor: '#e879f9',
    levelValues: [3, 4.8, 7, 10, 15],
  },
  {
    id: 'orbital_zero_g',
    name: 'Zero-G Vacuum Thrusters',
    category: 'specific',
    targetRobotIds: ['orbital_fabricator', 'quantum_forge'],
    targetLabel: 'Zero-G Sat Bot + Quantum Core Robot',
    description: 'Frictionless orbital manufacturing for endgame robot fleets.',
    craftChipCost: 10,
    craftDurationSec: 540,
    upgradeBaseChipCost: 10,
    accentColor: '#2dd4bf',
    levelValues: [3.2, 5.2, 8, 12, 18],
  },
  {
    id: 'singularity_neural_core',
    name: 'Singularity Omni-Core',
    category: 'synergy',
    targetRobotIds: 'all',
    targetLabel: 'All Robots & All 24 Benches',
    description: '10-minute flagship module multiplying total factory & bench output.',
    craftChipCost: 14,
    craftDurationSec: 600,
    upgradeBaseChipCost: 12,
    accentColor: '#facc15',
    levelValues: [1.8, 2.6, 3.8, 5.5, 8],
    secondaryValues: [1.15, 1.3, 1.45, 1.65, 1.9],
  },
];

const BENCH_TOOL_NAMES = [
  'Precision Screwdriver',
  'Pro Soldering Station',
  'Ultrasonic Cleaner',
  'Micro-BGA Rework Rig',
  'Laser Chip Etcher',
  'Quantum Repair Beam',
];

export function createEmptyRobotsMap(): Record<RobotUnitId, number> {
  return {
    solder_bot: 0,
    desolder_bot: 0,
    scanner_drone: 0,
    conveyor_arm: 0,
    refurb_unit: 0,
    micro_tweezers_bot: 0,
    pcb_printer: 0,
    diag_server: 0,
    laser_calibrator: 0,
    cleanroom_droid: 0,
    nano_swarm: 0,
    cryo_assembler: 0,
    orbital_fabricator: 0,
    quantum_forge: 0,
  };
}

export function createInitialBenchesMap(): Record<string, ElectronicBenchState> {
  const benches: Record<string, ElectronicBenchState> = {};
  for (const device of ELECTRONIC_DEVICES) {
    benches[device.id] = {
      unlocked: device.tier === 0,
      level: 1,
      repairProgress: 0,
      soldCount: 0,
      hasAutoBot: false,
    };
  }
  return benches;
}

export function getRobotLoadoutSlotCount(franchiseLevel: number): number {
  return Math.min(
    MAX_ROBOT_LOADOUT_SLOTS,
    BASE_ROBOT_LOADOUT_SLOTS + Math.floor(Math.max(0, franchiseLevel) / 2)
  );
}

export function createInitialTycoonState(
  nowMs: number = Date.now()
): ElectronicsTycoonState {
  return {
    shopName: DEFAULT_SHOP_NAME,
    hasNamedShop: false,
    cash: 0,
    runCashEarned: 0,
    lifetimeCash: 0,
    totalDevicesSold: 0,
    totalClicks: 0,
    selectedDeviceId: ELECTRONIC_DEVICES[0].id,
    benches: createInitialBenchesMap(),
    robots: createEmptyRobotsMap(),
    purchasedTechIds: [],
    purchasedFacilityIds: [],
    franchiseLevel: 0,
    franchiseMultiplier: 1,
    rushRemainingSec: 0,
    chips: 0,
    unopenedChipCrates: 0,
    totalCratesOpened: 0,
    ownedMods: {},
    craftingJobs: [],
    equippedModSlots: Array.from(
      { length: BASE_ROBOT_LOADOUT_SLOTS },
      () => null
    ),
    lastSavedAtMs: nowMs,
  };
}

export function sanitizeShopName(raw: string): string {
  const trimmed = raw.replace(/\s+/g, ' ').trim().slice(0, 32);
  return trimmed.length > 0 ? trimmed : DEFAULT_SHOP_NAME;
}

export function getShopTierLabel(franchiseLevel: number): string {
  if (franchiseLevel >= 5) return 'Interstellar Tech Syndicate';
  if (franchiseLevel === 4) return 'Galactic Quantum Conglomerate';
  if (franchiseLevel === 3) return 'Quantum Mega-Factory';
  if (franchiseLevel === 2) return 'Automated Robot Complex';
  if (franchiseLevel === 1) return 'Mall Tech Superstore';
  return 'Corner Repair Shop';
}

export function getWorkbenchToolName(level: number): string {
  const idx = Math.min(
    BENCH_TOOL_NAMES.length - 1,
    Math.floor(Math.max(0, level - 1) / 4)
  );
  return BENCH_TOOL_NAMES[idx];
}

export function getDeviceDefById(deviceId: string): ElectronicDeviceDef {
  return (
    ELECTRONIC_DEVICES.find((d) => d.id === deviceId) ?? ELECTRONIC_DEVICES[0]
  );
}

export function getBenchState(
  state: ElectronicsTycoonState,
  deviceId: string
): ElectronicBenchState {
  return (
    state.benches[deviceId] ?? {
      unlocked: deviceId === ELECTRONIC_DEVICES[0].id,
      level: 1,
      repairProgress: 0,
      soldCount: 0,
      hasAutoBot: false,
    }
  );
}

export function getUnlockedBenchCount(state: ElectronicsTycoonState): number {
  let count = 0;
  for (const device of ELECTRONIC_DEVICES) {
    if (state.benches[device.id]?.unlocked) count += 1;
  }
  return count;
}

export function getNextLockedDevice(
  state: ElectronicsTycoonState
): ElectronicDeviceDef | null {
  for (const device of ELECTRONIC_DEVICES) {
    if (!state.benches[device.id]?.unlocked) {
      return device;
    }
  }
  return null;
}

export function getBenchMilestoneMultiplier(level: number): number {
  if (level >= 50) return 4;
  if (level >= 25) return 2.5;
  if (level >= 10) return 1.75;
  if (level >= 5) return 1.35;
  return 1;
}

export function getNextBenchMilestone(
  level: number
): { targetLevel: number; bonusLabel: string } | null {
  if (level < 5) return { targetLevel: 5, bonusLabel: '1.35x' };
  if (level < 10) return { targetLevel: 10, bonusLabel: '1.75x' };
  if (level < 25) return { targetLevel: 25, bonusLabel: '2.5x' };
  if (level < 50) return { targetLevel: 50, bonusLabel: '4x' };
  return null;
}

export function getRobotModDef(modId: RobotModId): RobotModDef {
  return ROBOT_MOD_DEFS.find((m) => m.id === modId) ?? ROBOT_MOD_DEFS[0];
}

export function getRobotModUpgradeCost(
  modId: RobotModId,
  currentLevel: number
): number {
  const def = getRobotModDef(modId);
  return Math.round(
    def.upgradeBaseChipCost * Math.pow(1.6, Math.max(0, currentLevel - 1))
  );
}

export function getEquippedModLevel(
  state: ElectronicsTycoonState,
  modId: RobotModId
): number {
  if (!state.equippedModSlots.includes(modId)) return 0;
  return state.ownedMods[modId]?.level ?? 0;
}

export function getEquippedModCount(state: ElectronicsTycoonState): number {
  return state.equippedModSlots.filter(
    (id): id is RobotModId => Boolean(id && state.ownedMods[id])
  ).length;
}

export function getRobotModPrimaryValue(
  modId: RobotModId,
  level: number
): number {
  const def = getRobotModDef(modId);
  const idx = Math.max(0, Math.min(MAX_MOD_LEVEL - 1, level - 1));
  return def.levelValues[idx];
}

export function getRobotModSecondaryValue(
  modId: RobotModId,
  level: number
): number {
  const def = getRobotModDef(modId);
  if (!def.secondaryValues) return 1;
  const idx = Math.max(0, Math.min(MAX_MOD_LEVEL - 1, level - 1));
  return def.secondaryValues[idx];
}

export function getChipCrateRewardAmount(franchiseLevel: number): number {
  return 10 + Math.max(1, franchiseLevel) * 6;
}

export function getTechMultiplierFactor(
  purchasedTechIds: readonly string[]
): number {
  let factor = 1;
  for (const tech of TECH_MULTIPLIERS) {
    if (purchasedTechIds.includes(tech.id)) {
      factor *= tech.multiplier;
    }
  }
  return factor;
}

export function getVipRushMultiplier(state: ElectronicsTycoonState): number {
  const rushModLevel = getEquippedModLevel(state, 'rush_capacitor');
  if (rushModLevel > 0) {
    return getRobotModPrimaryValue('rush_capacitor', rushModLevel);
  }
  return 4;
}

export function getGlobalMultiplier(state: ElectronicsTycoonState): number {
  const rush =
    state.rushRemainingSec > 0 ? getVipRushMultiplier(state) : 1;
  const omniLevel = getEquippedModLevel(state, 'singularity_neural_core');
  const omniMult =
    omniLevel > 0
      ? getRobotModPrimaryValue('singularity_neural_core', omniLevel)
      : 1;
  return (
    Math.max(1, state.franchiseMultiplier) *
    getTechMultiplierFactor(state.purchasedTechIds) *
    omniMult *
    rush
  );
}

export function hasFacility(
  state: ElectronicsTycoonState,
  facilityId: string
): boolean {
  return state.purchasedFacilityIds.includes(facilityId);
}

export function getBenchRepairPower(benchLevel: number): number {
  return 1 + Math.floor((Math.max(1, benchLevel) - 1) * 0.45);
}

export function getBenchUpgradeCost(
  deviceId: string,
  benchLevel: number
): number {
  const def = getDeviceDefById(deviceId);
  return Math.round(
    def.upgradeBaseCost * Math.pow(def.upgradeCostGrowth, Math.max(0, benchLevel - 1))
  );
}

export function getBenchClickCashValue(
  state: ElectronicsTycoonState,
  deviceId: string
): number {
  const def = getDeviceDefById(deviceId);
  const bench = getBenchState(state, deviceId);
  const levelScale = 1 + (Math.max(1, bench.level) - 1) * 0.25;
  const milestone = getBenchMilestoneMultiplier(bench.level);
  const facilityMult =
    (hasFacility(state, 'power_grid') ? 1.5 : 1) *
    (hasFacility(state, 'megastore_neon') ? 2 : 1);
  return Math.max(
    1,
    Math.round(
      def.baseClickValue *
        levelScale *
        milestone *
        facilityMult *
        getGlobalMultiplier(state)
    )
  );
}

export function getBenchSaleValue(
  state: ElectronicsTycoonState,
  deviceId: string
): number {
  const def = getDeviceDefById(deviceId);
  const bench = getBenchState(state, deviceId);
  const levelScale = 1 + (Math.max(1, bench.level) - 1) * 0.24;
  const milestone = getBenchMilestoneMultiplier(bench.level);
  const facilityMult =
    (hasFacility(state, 'shipping_dock') ? 1.5 : 1) *
    (hasFacility(state, 'megastore_neon') ? 2 : 1);
  const autoBotModLevel = getEquippedModLevel(state, 'bench_autobot_ai');
  const autoBotSaleMult =
    autoBotModLevel > 0
      ? getRobotModSecondaryValue('bench_autobot_ai', autoBotModLevel)
      : 1;
  return Math.max(
    1,
    Math.round(
      def.baseSaleValue *
        levelScale *
        milestone *
        facilityMult *
        autoBotSaleMult *
        getGlobalMultiplier(state)
    )
  );
}

export function getRobotCapPerUnit(
  franchiseLevel: number,
  state?: ElectronicsTycoonState
): number {
  const baseCap =
    BASE_ROBOT_CAP_PER_UNIT +
    Math.max(0, franchiseLevel) * ROBOT_CAP_BONUS_PER_RESET;
  if (!state) return baseCap;
  const capModLevel = getEquippedModLevel(state, 'cap_breaker_firmware');
  const modBonus =
    capModLevel > 0
      ? getRobotModPrimaryValue('cap_breaker_firmware', capModLevel)
      : 0;
  return baseCap + modBonus;
}

export function getTotalRobotCap(
  franchiseLevel: number,
  state?: ElectronicsTycoonState
): number {
  return getRobotCapPerUnit(franchiseLevel, state) * ROBOT_UNITS.length;
}

export function getRobotUnitDef(id: RobotUnitId): RobotUnitDef {
  return ROBOT_UNITS.find((r) => r.id === id) ?? ROBOT_UNITS[0];
}

export function getRobotUnitCost(
  id: RobotUnitId,
  owned: number,
  quantity = 1
): number {
  const def = getRobotUnitDef(id);
  let total = 0;
  for (let i = 0; i < quantity; i++) {
    total += Math.round(def.baseCost * Math.pow(def.costGrowth, owned + i));
  }
  return total;
}

export function getMaxAffordableRobotCount(
  id: RobotUnitId,
  owned: number,
  cash: number,
  franchiseLevel: number,
  state?: ElectronicsTycoonState
): number {
  const unitCap = getRobotCapPerUnit(franchiseLevel, state);
  const remainingSlots = Math.max(0, unitCap - owned);
  if (remainingSlots <= 0) return 0;

  const def = getRobotUnitDef(id);
  let remainingCash = cash;
  let count = 0;
  while (count < remainingSlots) {
    const nextCost = Math.round(
      def.baseCost * Math.pow(def.costGrowth, owned + count)
    );
    if (remainingCash < nextCost) break;
    remainingCash -= nextCost;
    count += 1;
  }
  return count;
}

export function getRobotFacilityMultiplier(
  state: ElectronicsTycoonState
): number {
  return (
    (hasFacility(state, 'twin_conveyors') ? 1.5 : 1) *
    (hasFacility(state, 'robot_overclock') ? 1.5 : 1)
  );
}

export function getRobotUnitModMultiplier(
  id: RobotUnitId,
  state: ElectronicsTycoonState
): number {
  let mult = 1;
  const equippedCount = getEquippedModCount(state);

  const busLevel = getEquippedModLevel(state, 'overclock_bus');
  if (busLevel > 0 && equippedCount > 0) {
    mult *= 1 + getRobotModPrimaryValue('overclock_bus', busLevel) * equippedCount;
  }

  for (const modId of state.equippedModSlots) {
    if (!modId) continue;
    const modState = state.ownedMods[modId];
    if (!modState) continue;
    const def = getRobotModDef(modId);
    if (
      def.category === 'specific' &&
      Array.isArray(def.targetRobotIds) &&
      def.targetRobotIds.includes(id)
    ) {
      mult *= getRobotModPrimaryValue(modId, modState.level);
    }
  }

  return mult;
}

export function getRobotUnitIncomePerSec(
  id: RobotUnitId,
  owned: number,
  state: ElectronicsTycoonState
): number {
  if (owned <= 0) return 0;
  const def = getRobotUnitDef(id);
  return (
    def.baseIncomePerSec *
    owned *
    getRobotFacilityMultiplier(state) *
    getRobotUnitModMultiplier(id, state) *
    getGlobalMultiplier(state)
  );
}

export function getTotalIncomePerSec(state: ElectronicsTycoonState): number {
  let sum = 0;
  for (const unit of ROBOT_UNITS) {
    sum += getRobotUnitIncomePerSec(unit.id, state.robots[unit.id] ?? 0, state);
  }
  return sum;
}

export function getTotalRobotCount(state: ElectronicsTycoonState): number {
  let count = 0;
  for (const unit of ROBOT_UNITS) {
    count += state.robots[unit.id] ?? 0;
  }
  return count;
}

export function getActiveAutoBenchCount(state: ElectronicsTycoonState): number {
  let count = 0;
  for (const device of ELECTRONIC_DEVICES) {
    const b = state.benches[device.id];
    if (b?.unlocked && b.hasAutoBot) count += 1;
  }
  return count;
}

export function getFranchiseUnlockThreshold(franchiseLevel: number): number {
  return Math.round(20_000_000 * Math.pow(45, Math.max(0, franchiseLevel)));
}

export function canExpandFranchise(state: ElectronicsTycoonState): boolean {
  return state.runCashEarned >= getFranchiseUnlockThreshold(state.franchiseLevel);
}

export interface ClickRepairOutcome {
  state: ElectronicsTycoonState;
  deviceId: string;
  clickCash: number;
  saleBonus: number;
  soldDevice: boolean;
}

export function performBenchRepairClick(
  prev: ElectronicsTycoonState,
  deviceId: string = prev.selectedDeviceId
): ClickRepairOutcome {
  const def = getDeviceDefById(deviceId);
  const bench = getBenchState(prev, def.id);
  if (!bench.unlocked) {
    return {
      state: prev,
      deviceId: def.id,
      clickCash: 0,
      saleBonus: 0,
      soldDevice: false,
    };
  }

  const clickCash = getBenchClickCashValue(prev, def.id);
  const repairPower = getBenchRepairPower(bench.level);
  const nextProgress = bench.repairProgress + repairPower;
  const soldDevice = nextProgress >= def.repairPointsRequired;
  const saleBonus = soldDevice ? getBenchSaleValue(prev, def.id) : 0;
  const totalGain = clickCash + saleBonus;

  return {
    deviceId: def.id,
    clickCash,
    saleBonus,
    soldDevice,
    state: {
      ...prev,
      selectedDeviceId: def.id,
      cash: prev.cash + totalGain,
      runCashEarned: prev.runCashEarned + totalGain,
      lifetimeCash: prev.lifetimeCash + totalGain,
      totalClicks: prev.totalClicks + 1,
      totalDevicesSold: prev.totalDevicesSold + (soldDevice ? 1 : 0),
      benches: {
        ...prev.benches,
        [def.id]: {
          ...bench,
          repairProgress: soldDevice ? 0 : nextProgress,
          soldCount: bench.soldCount + (soldDevice ? 1 : 0),
        },
      },
    },
  };
}

export interface TycoonTickOutcome {
  state: ElectronicsTycoonState;
  autoSoldBenchIds: string[];
  autoSaleCash: number;
  completedModIds: RobotModId[];
}

export function resolveCompletedCraftingJobs(
  prev: ElectronicsTycoonState,
  nowMs: number = Date.now()
): { state: ElectronicsTycoonState; completedModIds: RobotModId[] } {
  if (prev.craftingJobs.length === 0) {
    return { state: prev, completedModIds: [] };
  }

  const stillCrafting: CraftingModJob[] = [];
  const completedModIds: RobotModId[] = [];
  let nextOwnedMods = prev.ownedMods;

  for (const job of prev.craftingJobs) {
    if (nowMs >= job.completesAtMs) {
      if (nextOwnedMods === prev.ownedMods) {
        nextOwnedMods = { ...prev.ownedMods };
      }
      if (!nextOwnedMods[job.modId]) {
        nextOwnedMods[job.modId] = { level: 1 };
      }
      completedModIds.push(job.modId);
    } else {
      stillCrafting.push(job);
    }
  }

  if (completedModIds.length === 0) {
    return { state: prev, completedModIds: [] };
  }

  return {
    completedModIds,
    state: {
      ...prev,
      ownedMods: nextOwnedMods,
      craftingJobs: stillCrafting,
    },
  };
}

export function stepTycoonTickDetailed(
  prev: ElectronicsTycoonState,
  dtSec: number,
  nowMs: number = Date.now()
): TycoonTickOutcome {
  const craftResolved = resolveCompletedCraftingJobs(prev, nowMs);
  const current = craftResolved.state;

  const dt = Math.max(0, Math.min(dtSec, 5));
  const robotIncome = getTotalIncomePerSec(current) * dt;
  const nextRush = Math.max(0, current.rushRemainingSec - dt);

  const benchModLevel = getEquippedModLevel(current, 'bench_autobot_ai');
  const benchModSpeed =
    benchModLevel > 0
      ? getRobotModPrimaryValue('bench_autobot_ai', benchModLevel)
      : 1;
  const omniLevel = getEquippedModLevel(current, 'singularity_neural_core');
  const omniBenchSpeed =
    omniLevel > 0
      ? getRobotModSecondaryValue('singularity_neural_core', omniLevel)
      : 1;
  const autoBotSpeedMult =
    (hasFacility(current, 'robot_overclock') ? 1.85 : 1.0) *
    benchModSpeed *
    omniBenchSpeed;

  let nextBenches = current.benches;
  let benchesChanged = false;
  let autoSaleCash = 0;
  let autoSoldCount = 0;
  const autoSoldBenchIds: string[] = [];

  for (const device of ELECTRONIC_DEVICES) {
    const bench = current.benches[device.id];
    if (!bench?.unlocked || !bench.hasAutoBot) continue;

    const powerPerSec = getBenchRepairPower(bench.level) * autoBotSpeedMult;
    const rawProgress = bench.repairProgress + powerPerSec * dt;
    const completions = Math.floor(rawProgress / device.repairPointsRequired);
    const remProgress = rawProgress - completions * device.repairPointsRequired;

    if (!benchesChanged) {
      nextBenches = { ...current.benches };
      benchesChanged = true;
    }

    if (completions > 0) {
      const earned = getBenchSaleValue(current, device.id) * completions;
      autoSaleCash += earned;
      autoSoldCount += completions;
      autoSoldBenchIds.push(device.id);
    }

    nextBenches[device.id] = {
      ...bench,
      repairProgress: Number(remProgress.toFixed(3)),
      soldCount: bench.soldCount + completions,
    };
  }

  const totalGain = robotIncome + autoSaleCash;
  if (
    totalGain <= 0 &&
    !benchesChanged &&
    nextRush === current.rushRemainingSec &&
    craftResolved.completedModIds.length === 0
  ) {
    return {
      state: current,
      autoSoldBenchIds,
      autoSaleCash: 0,
      completedModIds: craftResolved.completedModIds,
    };
  }

  return {
    autoSoldBenchIds,
    autoSaleCash,
    completedModIds: craftResolved.completedModIds,
    state: {
      ...current,
      cash: current.cash + totalGain,
      runCashEarned: current.runCashEarned + totalGain,
      lifetimeCash: current.lifetimeCash + totalGain,
      totalDevicesSold: current.totalDevicesSold + autoSoldCount,
      rushRemainingSec: nextRush,
      benches: nextBenches,
    },
  };
}

export function stepTycoonTick(
  prev: ElectronicsTycoonState,
  dtSec: number,
  nowMs: number = Date.now()
): ElectronicsTycoonState {
  return stepTycoonTickDetailed(prev, dtSec, nowMs).state;
}

export function unlockElectronicBench(
  prev: ElectronicsTycoonState,
  deviceId: string
): ElectronicsTycoonState {
  const def = getDeviceDefById(deviceId);
  const bench = getBenchState(prev, def.id);
  if (bench.unlocked || prev.cash < def.unlockCost) return prev;
  if (def.tier > 0) {
    const prevDef = ELECTRONIC_DEVICES[def.tier - 1];
    if (!getBenchState(prev, prevDef.id).unlocked) {
      return prev;
    }
  }

  return {
    ...prev,
    cash: prev.cash - def.unlockCost,
    selectedDeviceId: def.id,
    benches: {
      ...prev.benches,
      [def.id]: {
        ...bench,
        unlocked: true,
        level: Math.max(1, bench.level),
        repairProgress: 0,
      },
    },
  };
}

export function buyBenchUpgrade(
  prev: ElectronicsTycoonState,
  deviceId: string = prev.selectedDeviceId
): ElectronicsTycoonState {
  const bench = getBenchState(prev, deviceId);
  if (!bench.unlocked) return prev;
  const cost = getBenchUpgradeCost(deviceId, bench.level);
  if (prev.cash < cost) return prev;
  return {
    ...prev,
    cash: prev.cash - cost,
    benches: {
      ...prev.benches,
      [deviceId]: {
        ...bench,
        level: bench.level + 1,
      },
    },
  };
}

export function buyBenchAutoBot(
  prev: ElectronicsTycoonState,
  deviceId: string
): ElectronicsTycoonState {
  const def = getDeviceDefById(deviceId);
  const bench = getBenchState(prev, def.id);
  if (!bench.unlocked || bench.hasAutoBot || prev.cash < def.autoBotCost) {
    return prev;
  }
  return {
    ...prev,
    cash: prev.cash - def.autoBotCost,
    benches: {
      ...prev.benches,
      [def.id]: {
        ...bench,
        hasAutoBot: true,
      },
    },
  };
}

export function buyRobotUnits(
  prev: ElectronicsTycoonState,
  unitId: RobotUnitId,
  quantity: number
): ElectronicsTycoonState {
  if (quantity <= 0) return prev;
  const owned = prev.robots[unitId] ?? 0;
  const unitCap = getRobotCapPerUnit(prev.franchiseLevel, prev);
  if (owned + quantity > unitCap) return prev;

  const cost = getRobotUnitCost(unitId, owned, quantity);
  if (prev.cash < cost) return prev;
  return {
    ...prev,
    cash: prev.cash - cost,
    robots: {
      ...prev.robots,
      [unitId]: owned + quantity,
    },
  };
}

export function buyTechMultiplier(
  prev: ElectronicsTycoonState,
  techId: string
): ElectronicsTycoonState {
  if (prev.purchasedTechIds.includes(techId)) return prev;
  const def = TECH_MULTIPLIERS.find((t) => t.id === techId);
  if (!def || prev.cash < def.cost) return prev;
  return {
    ...prev,
    cash: prev.cash - def.cost,
    purchasedTechIds: [...prev.purchasedTechIds, techId],
  };
}

export function buyFacilityUpgrade(
  prev: ElectronicsTycoonState,
  facilityId: string
): ElectronicsTycoonState {
  if (prev.purchasedFacilityIds.includes(facilityId)) return prev;
  const def = FACILITY_UPGRADES.find((f) => f.id === facilityId);
  if (!def || prev.cash < def.cost) return prev;
  return {
    ...prev,
    cash: prev.cash - def.cost,
    purchasedFacilityIds: [...prev.purchasedFacilityIds, facilityId],
  };
}

export function activateVipRushOrder(
  prev: ElectronicsTycoonState
): { state: ElectronicsTycoonState; instantBonus: number } {
  const vipMult = hasFacility(prev, 'vip_antenna') ? 1.35 : 1;
  const passiveBurst = getTotalIncomePerSec(prev) * 4;
  const benchBurst = getBenchSaleValue(prev, prev.selectedDeviceId) * 2.5;
  const instantBonus = Math.max(
    45,
    Math.round(Math.max(passiveBurst, benchBurst) * vipMult)
  );
  return {
    instantBonus,
    state: {
      ...prev,
      cash: prev.cash + instantBonus,
      runCashEarned: prev.runCashEarned + instantBonus,
      lifetimeCash: prev.lifetimeCash + instantBonus,
      rushRemainingSec: hasFacility(prev, 'vip_antenna') ? 22 : 12,
    },
  };
}

export function openChipCrate(
  prev: ElectronicsTycoonState
): { state: ElectronicsTycoonState; chipsAwarded: number } {
  if (prev.unopenedChipCrates <= 0) {
    return { state: prev, chipsAwarded: 0 };
  }
  const chipsAwarded = getChipCrateRewardAmount(prev.franchiseLevel);
  return {
    chipsAwarded,
    state: {
      ...prev,
      unopenedChipCrates: prev.unopenedChipCrates - 1,
      totalCratesOpened: prev.totalCratesOpened + 1,
      chips: prev.chips + chipsAwarded,
    },
  };
}

export function startCraftRobotMod(
  prev: ElectronicsTycoonState,
  modId: RobotModId,
  nowMs: number = Date.now()
): ElectronicsTycoonState {
  if (prev.ownedMods[modId]) return prev;
  if (prev.craftingJobs.some((j) => j.modId === modId)) return prev;
  if (prev.craftingJobs.length >= MAX_CRAFTING_BAYS) return prev;
  const def = getRobotModDef(modId);
  if (prev.chips < def.craftChipCost) return prev;

  const job: CraftingModJob = {
    id: `${modId}_${nowMs}`,
    modId,
    startedAtMs: nowMs,
    completesAtMs: nowMs + def.craftDurationSec * 1000,
    durationSec: def.craftDurationSec,
  };

  return {
    ...prev,
    chips: prev.chips - def.craftChipCost,
    craftingJobs: [...prev.craftingJobs, job],
  };
}

export function upgradeOwnedRobotMod(
  prev: ElectronicsTycoonState,
  modId: RobotModId
): ElectronicsTycoonState {
  const owned = prev.ownedMods[modId];
  if (!owned || owned.level >= MAX_MOD_LEVEL) return prev;
  const cost = getRobotModUpgradeCost(modId, owned.level);
  if (prev.chips < cost) return prev;
  return {
    ...prev,
    chips: prev.chips - cost,
    ownedMods: {
      ...prev.ownedMods,
      [modId]: { level: owned.level + 1 },
    },
  };
}

export function equipRobotModToSlot(
  prev: ElectronicsTycoonState,
  modId: RobotModId,
  slotIndex: number
): ElectronicsTycoonState {
  if (!prev.ownedMods[modId]) return prev;
  const maxSlots = getRobotLoadoutSlotCount(prev.franchiseLevel);
  if (slotIndex < 0 || slotIndex >= maxSlots) return prev;

  const slots: Array<RobotModId | null> = Array.from(
    { length: maxSlots },
    (_, i) => prev.equippedModSlots[i] ?? null
  );
  const existingIdx = slots.indexOf(modId);
  if (existingIdx === slotIndex) return prev;

  if (existingIdx !== -1) {
    const displaced = slots[slotIndex];
    slots[slotIndex] = modId;
    slots[existingIdx] = displaced;
  } else {
    slots[slotIndex] = modId;
  }

  return {
    ...prev,
    equippedModSlots: slots,
  };
}

export function swapRobotModSlots(
  prev: ElectronicsTycoonState,
  fromSlot: number,
  toSlot: number
): ElectronicsTycoonState {
  const maxSlots = getRobotLoadoutSlotCount(prev.franchiseLevel);
  if (
    fromSlot < 0 ||
    fromSlot >= maxSlots ||
    toSlot < 0 ||
    toSlot >= maxSlots ||
    fromSlot === toSlot
  ) {
    return prev;
  }
  const slots: Array<RobotModId | null> = Array.from(
    { length: maxSlots },
    (_, i) => prev.equippedModSlots[i] ?? null
  );
  const temp = slots[fromSlot];
  slots[fromSlot] = slots[toSlot];
  slots[toSlot] = temp;
  return {
    ...prev,
    equippedModSlots: slots,
  };
}

export function unequipRobotModSlot(
  prev: ElectronicsTycoonState,
  slotIndex: number
): ElectronicsTycoonState {
  const maxSlots = getRobotLoadoutSlotCount(prev.franchiseLevel);
  if (slotIndex < 0 || slotIndex >= maxSlots) return prev;
  const slots: Array<RobotModId | null> = Array.from(
    { length: maxSlots },
    (_, i) => prev.equippedModSlots[i] ?? null
  );
  if (slots[slotIndex] === null) return prev;
  slots[slotIndex] = null;
  return {
    ...prev,
    equippedModSlots: slots,
  };
}

export function expandFranchise(
  prev: ElectronicsTycoonState
): ElectronicsTycoonState {
  if (!canExpandFranchise(prev)) return prev;
  const nextFranchiseLevel = prev.franchiseLevel + 1;
  const nextSlotCount = getRobotLoadoutSlotCount(nextFranchiseLevel);
  const preservedSlots: Array<RobotModId | null> = Array.from(
    { length: nextSlotCount },
    (_, i) => prev.equippedModSlots[i] ?? null
  );
  return {
    ...prev,
    cash: 0,
    runCashEarned: 0,
    selectedDeviceId: ELECTRONIC_DEVICES[0].id,
    benches: createInitialBenchesMap(),
    robots: createEmptyRobotsMap(),
    purchasedTechIds: [],
    purchasedFacilityIds: [],
    rushRemainingSec: 0,
    franchiseLevel: nextFranchiseLevel,
    franchiseMultiplier: Number((prev.franchiseMultiplier * 2.5).toFixed(2)),
    unopenedChipCrates: prev.unopenedChipCrates + 1,
    equippedModSlots: preservedSlots,
  };
}

export function computeOfflineEarnings(
  state: ElectronicsTycoonState,
  nowMs: number = Date.now()
): { elapsedSec: number; earnedCash: number } {
  const rawElapsed = Math.max(0, (nowMs - state.lastSavedAtMs) / 1000);
  if (rawElapsed < 5) {
    return { elapsedSec: 0, earnedCash: 0 };
  }
  const cappedElapsed = Math.min(MAX_OFFLINE_SECONDS, rawElapsed);
  const baseState: ElectronicsTycoonState = {
    ...state,
    rushRemainingSec: 0,
  };
  const perSec = getTotalIncomePerSec(baseState);
  const earnedCash = Math.floor(perSec * cappedElapsed);
  return {
    elapsedSec: Math.floor(cappedElapsed),
    earnedCash,
  };
}

export function formatBigCash(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  if (safe < 1_000) {
    return `$${Math.floor(safe).toLocaleString('en-US')}`;
  }
  const suffixes = [
    '',
    'K',
    'M',
    'B',
    'T',
    'Qa',
    'Qi',
    'Sx',
    'Sp',
    'Oc',
    'No',
    'Dc',
  ];
  const tier = Math.min(
    suffixes.length - 1,
    Math.floor(Math.log10(safe) / 3)
  );
  const scaled = safe / Math.pow(10, tier * 3);
  return `$${scaled.toFixed(scaled >= 100 ? 1 : 2)}${suffixes[tier]}`;
}

export function formatOfflineDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}

export function formatCraftDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins > 0) {
    return `${mins}:${String(rem).padStart(2, '0')}`;
  }
  return `${rem}s`;
}

export function loadTycoonState(
  nowMs: number = Date.now()
): ElectronicsTycoonState {
  const fallback = createInitialTycoonState(nowMs);
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(TYCOON_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ElectronicsTycoonState> & {
      catalogTier?: number;
      workbenchLevel?: number;
    };

    const franchiseLevel =
      typeof parsed.franchiseLevel === 'number' &&
      Number.isFinite(parsed.franchiseLevel)
        ? Math.max(0, Math.floor(parsed.franchiseLevel))
        : 0;

    const validModIds = new Set<string>(ROBOT_MOD_DEFS.map((m) => m.id));
    const ownedMods: Partial<Record<RobotModId, OwnedRobotMod>> = {};
    if (parsed.ownedMods && typeof parsed.ownedMods === 'object') {
      for (const def of ROBOT_MOD_DEFS) {
        const rawMod = (
          parsed.ownedMods as Record<string, Partial<OwnedRobotMod>>
        )[def.id];
        if (rawMod && typeof rawMod === 'object') {
          const lvl =
            typeof rawMod.level === 'number' && Number.isFinite(rawMod.level)
              ? Math.max(1, Math.min(MAX_MOD_LEVEL, Math.floor(rawMod.level)))
              : 1;
          ownedMods[def.id] = { level: lvl };
        }
      }
    }

    const slotCount = getRobotLoadoutSlotCount(franchiseLevel);
    const seenEquipped = new Set<RobotModId>();
    const equippedModSlots: Array<RobotModId | null> = Array.from(
      { length: slotCount },
      (_, idx) => {
        const rawId = Array.isArray(parsed.equippedModSlots)
          ? parsed.equippedModSlots[idx]
          : null;
        if (
          typeof rawId === 'string' &&
          validModIds.has(rawId) &&
          ownedMods[rawId as RobotModId] &&
          !seenEquipped.has(rawId as RobotModId)
        ) {
          seenEquipped.add(rawId as RobotModId);
          return rawId as RobotModId;
        }
        return null;
      }
    );

    const craftingJobs: CraftingModJob[] = Array.isArray(parsed.craftingJobs)
      ? parsed.craftingJobs
          .filter(
            (j): j is CraftingModJob =>
              Boolean(j) &&
              typeof j.modId === 'string' &&
              validModIds.has(j.modId) &&
              typeof j.completesAtMs === 'number' &&
              Number.isFinite(j.completesAtMs) &&
              typeof j.startedAtMs === 'number' &&
              typeof j.durationSec === 'number'
          )
          .slice(0, MAX_CRAFTING_BAYS)
      : [];

    const benches = createInitialBenchesMap();
    if (parsed.benches && typeof parsed.benches === 'object') {
      for (const device of ELECTRONIC_DEVICES) {
        const b = (
          parsed.benches as Record<string, Partial<ElectronicBenchState>>
        )[device.id];
        if (b && typeof b === 'object') {
          benches[device.id] = {
            unlocked: device.tier === 0 ? true : Boolean(b.unlocked),
            level:
              typeof b.level === 'number' && Number.isFinite(b.level)
                ? Math.max(1, Math.floor(b.level))
                : 1,
            repairProgress:
              typeof b.repairProgress === 'number' &&
              Number.isFinite(b.repairProgress)
                ? Math.max(0, b.repairProgress)
                : 0,
            soldCount:
              typeof b.soldCount === 'number' && Number.isFinite(b.soldCount)
                ? Math.max(0, Math.floor(b.soldCount))
                : 0,
            hasAutoBot: Boolean(b.hasAutoBot),
          };
        }
      }
    } else if (typeof parsed.catalogTier === 'number') {
      const legacyTier = Math.max(
        0,
        Math.min(ELECTRONIC_DEVICES.length - 1, Math.floor(parsed.catalogTier))
      );
      for (let i = 0; i <= legacyTier; i++) {
        const dev = ELECTRONIC_DEVICES[i];
        if (dev) {
          benches[dev.id].unlocked = true;
          if (i === legacyTier && typeof parsed.workbenchLevel === 'number') {
            benches[dev.id].level = Math.max(1, Math.floor(parsed.workbenchLevel));
          }
        }
      }
    }

    const techIds = Array.isArray(parsed.purchasedTechIds)
      ? parsed.purchasedTechIds.filter(
          (id): id is string =>
            typeof id === 'string' && TECH_MULTIPLIERS.some((t) => t.id === id)
        )
      : [];

    const facilityIds = Array.isArray(parsed.purchasedFacilityIds)
      ? parsed.purchasedFacilityIds.filter(
          (id): id is string =>
            typeof id === 'string' &&
            FACILITY_UPGRADES.some((f) => f.id === id)
        )
      : [];

    const selectedDeviceId =
      typeof parsed.selectedDeviceId === 'string' &&
      benches[parsed.selectedDeviceId]?.unlocked
        ? parsed.selectedDeviceId
        : ELECTRONIC_DEVICES[0].id;

    const baseLoaded: ElectronicsTycoonState = {
      shopName:
        typeof parsed.shopName === 'string'
          ? sanitizeShopName(parsed.shopName)
          : DEFAULT_SHOP_NAME,
      hasNamedShop: Boolean(parsed.hasNamedShop),
      cash:
        typeof parsed.cash === 'number' && Number.isFinite(parsed.cash)
          ? Math.max(0, parsed.cash)
          : 0,
      runCashEarned:
        typeof parsed.runCashEarned === 'number' &&
        Number.isFinite(parsed.runCashEarned)
          ? Math.max(0, parsed.runCashEarned)
          : 0,
      lifetimeCash:
        typeof parsed.lifetimeCash === 'number' &&
        Number.isFinite(parsed.lifetimeCash)
          ? Math.max(0, parsed.lifetimeCash)
          : 0,
      totalDevicesSold:
        typeof parsed.totalDevicesSold === 'number' &&
        Number.isFinite(parsed.totalDevicesSold)
          ? Math.max(0, Math.floor(parsed.totalDevicesSold))
          : 0,
      totalClicks:
        typeof parsed.totalClicks === 'number' &&
        Number.isFinite(parsed.totalClicks)
          ? Math.max(0, Math.floor(parsed.totalClicks))
          : 0,
      selectedDeviceId,
      benches,
      robots: createEmptyRobotsMap(),
      purchasedTechIds: techIds,
      purchasedFacilityIds: facilityIds,
      franchiseLevel,
      franchiseMultiplier:
        typeof parsed.franchiseMultiplier === 'number' &&
        Number.isFinite(parsed.franchiseMultiplier)
          ? Math.max(1, parsed.franchiseMultiplier)
          : 1,
      rushRemainingSec: 0,
      chips:
        typeof parsed.chips === 'number' && Number.isFinite(parsed.chips)
          ? Math.max(0, Math.floor(parsed.chips))
          : 0,
      unopenedChipCrates:
        typeof parsed.unopenedChipCrates === 'number' &&
        Number.isFinite(parsed.unopenedChipCrates)
          ? Math.max(0, Math.floor(parsed.unopenedChipCrates))
          : 0,
      totalCratesOpened:
        typeof parsed.totalCratesOpened === 'number' &&
        Number.isFinite(parsed.totalCratesOpened)
          ? Math.max(0, Math.floor(parsed.totalCratesOpened))
          : 0,
      ownedMods,
      craftingJobs,
      equippedModSlots,
      lastSavedAtMs:
        typeof parsed.lastSavedAtMs === 'number' &&
        Number.isFinite(parsed.lastSavedAtMs)
          ? parsed.lastSavedAtMs
          : nowMs,
    };

    const unitCap = getRobotCapPerUnit(franchiseLevel, baseLoaded);
    if (parsed.robots && typeof parsed.robots === 'object') {
      for (const unit of ROBOT_UNITS) {
        const val = Number(
          (parsed.robots as Record<string, unknown>)[unit.id] ?? 0
        );
        baseLoaded.robots[unit.id] =
          Number.isFinite(val) && val >= 0
            ? Math.min(unitCap, Math.floor(val))
            : 0;
      }
    }

    return resolveCompletedCraftingJobs(baseLoaded, nowMs).state;
  } catch {
    return fallback;
  }
}

export function spendTycoonCash(
  prev: ElectronicsTycoonState,
  amount: number
): { state: ElectronicsTycoonState; spent: boolean } {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { state: prev, spent: false };
  }
  if (prev.cash < amount) {
    return { state: prev, spent: false };
  }
  return {
    state: {
      ...prev,
      cash: prev.cash - amount,
    },
    spent: true,
  };
}

export function grantTycoonChips(
  prev: ElectronicsTycoonState,
  chipCount: number
): ElectronicsTycoonState {
  const safeCount = Math.max(0, Math.floor(chipCount));
  if (safeCount <= 0) return prev;
  return {
    ...prev,
    chips: prev.chips + safeCount,
  };
}

export function saveTycoonState(
  state: ElectronicsTycoonState,
  nowMs: number = Date.now()
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      TYCOON_STORAGE_KEY,
      JSON.stringify({
        ...state,
        lastSavedAtMs: nowMs,
      })
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}
