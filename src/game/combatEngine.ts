import {
  BattleLogEntry,
  BattleState,
  ElementType,
  EnemyCombatant,
  EnemyTelegraph,
  PersonaSkill,
  PlayerCombatant,
  SocialStats,
  StandDefinition,
  StandId,
} from './types';

// Drawable Stands in the Stand Arrow Lottery (normal Gold Experience, NOT GER!)
export const DRAWABLE_STANDS: StandDefinition[] = [
  {
    id: 'star_platinum',
    name: 'Star Platinum',
    arcana: 'XVII · The Star',
    battleCry: 'ORA ORA ORA!',
    accentColor: '#38bdf8',
    specialty: 'Electric & Time-Stop Strikes',
    unlockedByDefault: true,
  },
  {
    id: 'magicians_red',
    name: "Magician's Red",
    arcana: 'I · The Magician',
    battleCry: 'CROSSFIRE HURRICANE!',
    accentColor: '#fb7185',
    specialty: 'Pyrokinetic Flames & Flare',
    unlockedByDefault: true,
  },
  {
    id: 'crazy_diamond',
    name: 'Crazy Diamond',
    arcana: 'III · The Empress',
    battleCry: 'DORARARA!',
    accentColor: '#34d399',
    specialty: 'Volt Strikes & Healing',
    unlockedByDefault: true,
  },
  {
    id: 'gold_experience',
    name: 'Gold Experience',
    arcana: '0 · Gold Experience',
    battleCry: 'MUDA MUDA MUDA!',
    accentColor: '#f59e0b',
    specialty: 'Life Vitality · Requiem Eligible',
    unlockedByDefault: true,
  },
  {
    id: 'sticky_fingers',
    name: 'Sticky Fingers',
    arcana: 'XII · Zippers',
    battleCry: 'ARI ARI ARI! ARRIVEDERCI!',
    accentColor: '#60a5fa',
    specialty: 'Zipper Ambush & Almighty',
    unlockedByDefault: true,
  },
  {
    id: 'silver_chariot',
    name: 'Silver Chariot',
    arcana: 'VII · The Chariot',
    battleCry: 'HORA HORA HORA!',
    accentColor: '#cbd5e1',
    specialty: 'Rapier Speed & Blazing Blade',
    unlockedByDefault: true,
  },
];

// Evolved Secret Stand — ONLY reachable by using Requiem Arrow on Gold Experience!
export const REQUIEM_STAND: StandDefinition = {
  id: 'gold_experience_requiem',
  name: 'Gold Experience Requiem',
  arcana: '0 · REQUIEM',
  battleCry: 'KORE GA... REQUIEM DA!',
  accentColor: '#fbbf24',
  specialty: 'Return to Zero · True Secret Evolution',
  unlockedByDefault: false,
};

// Steel Ball Run Drawable Stands (unlocked when Steel Ball is collected BEFORE meeting Dr. House!)
export const SBR_DRAWABLE_STANDS: StandDefinition[] = [
  {
    id: 'tusk',
    name: 'Tusk (Act 1–3)',
    arcana: '0 · The Spin',
    battleCry: 'CHUMIMIN!!',
    accentColor: '#f472b6',
    specialty: 'Spin Nail Bullets · Corpse Race Act 4 Eligible',
    unlockedByDefault: true,
  },
  {
    id: 'ball_breaker',
    name: 'Ball Breaker',
    arcana: 'I · Executioner',
    battleCry: 'NYO-HO!! BALL BREAKER!',
    accentColor: '#22c55e',
    specialty: 'Super Spin Shockwaves & Guard Break',
    unlockedByDefault: true,
  },
  {
    id: 'd4c',
    name: 'D4C',
    arcana: 'IV · The Emperor',
    battleCry: 'DOJYAAN~!!',
    accentColor: '#38bdf8',
    specialty: 'Parallel Worlds · Corpse Race Love Train Eligible',
    unlockedByDefault: true,
  },
  {
    id: 'scary_monsters',
    name: 'Scary Monsters',
    arcana: 'XV · The Raptor',
    battleCry: 'USHAAAA!!',
    accentColor: '#84cc16',
    specialty: 'Cretaceous Claws & Dino Vitality',
    unlockedByDefault: true,
  },
  {
    id: 'mandom',
    name: 'Mandom',
    arcana: 'X · Six Seconds',
    battleCry: 'WELCOME TO THE TRUE MAN’S WORLD!',
    accentColor: '#f59e0b',
    specialty: '6-Second Time Rewind & Duelist Fire',
    unlockedByDefault: true,
  },
  {
    id: 'the_world_sbr',
    name: 'THE WORLD (High Voltage)',
    arcana: 'XXI · High Voltage',
    battleCry: 'WRYYYY!! KONO DIEGO DA!',
    accentColor: '#facc15',
    specialty: 'Time-Stop Knives & Match Ignition',
    unlockedByDefault: true,
  },
];

// Evolved SBR Secret Stands — ONLY reachable by collecting all 7 Saint's Corpse parts in the Horse Race!
export const TUSK_ACT_4_STAND: StandDefinition = {
  id: 'tusk_act_4',
  name: 'Tusk Act 4',
  arcana: '0 · INFINITE ROTATION',
  battleCry: 'ORA ORA ORA!! CHUMIMIIIN!!',
  accentColor: '#ec4899',
  specialty: 'Infinite Rotation · Saint’s Corpse Evolution',
  unlockedByDefault: false,
};

export const D4C_LOVE_TRAIN_STAND: StandDefinition = {
  id: 'd4c_love_train',
  name: 'D4C: Love Train',
  arcana: 'IV · LOVE TRAIN',
  battleCry: 'DOJYAAN~!! LIGHT OF FORTUNE!',
  accentColor: '#38bdf8',
  specialty: 'Misfortune Barrier · Saint’s Corpse Evolution',
  unlockedByDefault: false,
};

export const STANDS: StandDefinition[] = [
  ...DRAWABLE_STANDS,
  REQUIEM_STAND,
  ...SBR_DRAWABLE_STANDS,
  TUSK_ACT_4_STAND,
  D4C_LOVE_TRAIN_STAND,
];

export const STAND_LOTTERY_WEIGHTS: Array<{
  id: StandId;
  chanceLabel: string;
  threshold: number;
}> = [
  { id: 'star_platinum', chanceLabel: '18%', threshold: 0.18 },
  { id: 'magicians_red', chanceLabel: '18%', threshold: 0.36 },
  { id: 'crazy_diamond', chanceLabel: '16%', threshold: 0.52 },
  { id: 'gold_experience', chanceLabel: '16%', threshold: 0.68 },
  { id: 'sticky_fingers', chanceLabel: '16%', threshold: 0.84 },
  { id: 'silver_chariot', chanceLabel: '16%', threshold: 1.0 },
];

export const SBR_STAND_LOTTERY_WEIGHTS: Array<{
  id: StandId;
  chanceLabel: string;
  threshold: number;
}> = [
  { id: 'tusk', chanceLabel: '18%', threshold: 0.18 },
  { id: 'ball_breaker', chanceLabel: '18%', threshold: 0.36 },
  { id: 'd4c', chanceLabel: '16%', threshold: 0.52 },
  { id: 'scary_monsters', chanceLabel: '16%', threshold: 0.68 },
  { id: 'mandom', chanceLabel: '16%', threshold: 0.84 },
  { id: 'the_world_sbr', chanceLabel: '16%', threshold: 1.0 },
];

export function getDrawableStands(useSteelBallRunPool = false): StandDefinition[] {
  return useSteelBallRunPool ? SBR_DRAWABLE_STANDS : DRAWABLE_STANDS;
}

export function getLotteryWeights(useSteelBallRunPool = false) {
  return useSteelBallRunPool ? SBR_STAND_LOTTERY_WEIGHTS : STAND_LOTTERY_WEIGHTS;
}

export function rollStandLottery(
  rng: () => number = Math.random,
  useSteelBallRunPool = false
): StandId {
  const weights = getLotteryWeights(useSteelBallRunPool);
  const roll = Math.min(0.999999, Math.max(0, rng()));
  for (const entry of weights) {
    if (roll < entry.threshold) {
      return entry.id;
    }
  }
  return weights[0].id;
}

export const BASE_SKILLS: PersonaSkill[] = [
  // Star Platinum
  {
    id: 'tarot_slash',
    name: 'Star Finger',
    personaCallout: 'Star Platinum!',
    element: 'phys',
    spCost: 0,
    power: 30,
    description: 'Precision strike · 0 SP',
    standId: 'star_platinum',
  },
  {
    id: 'ziodyne',
    name: 'Ziodyne Rush',
    personaCallout: 'ORA ORA ORA!',
    element: 'elec',
    spCost: 10,
    power: 50,
    description: 'High-voltage Stand barrage',
    standId: 'star_platinum',
  },
  {
    id: 'star_world',
    name: 'Star Platinum: The World',
    personaCallout: 'TOKI WO TOMARE!',
    element: 'almighty',
    spCost: 15,
    power: 68,
    description: 'Time-stop Almighty burst',
    standId: 'star_platinum',
  },

  // Magician's Red
  {
    id: 'flame_jab',
    name: 'Talon Strike',
    personaCallout: "Magician's Red!",
    element: 'phys',
    spCost: 0,
    power: 28,
    description: 'Quick strike · 0 SP',
    standId: 'magicians_red',
  },
  {
    id: 'diff_burn',
    name: 'Agidyne Roast',
    personaCallout: 'HELL 2 U!',
    element: 'fire',
    spCost: 10,
    power: 52,
    description: 'Searing sarcasm flame',
    standId: 'magicians_red',
  },
  {
    id: 'crossfire_hurricane',
    name: 'Crossfire Hurricane',
    personaCallout: 'CROSSFIRE HURRICANE!',
    element: 'almighty',
    spCost: 15,
    power: 68,
    description: 'Ignores Fire resistance',
    standId: 'magicians_red',
  },

  // Crazy Diamond
  {
    id: 'dora_punch',
    name: 'Dora Barrage',
    personaCallout: 'DORARARA!',
    element: 'phys',
    spCost: 0,
    power: 32,
    description: 'Heavy punch · 0 SP',
    standId: 'crazy_diamond',
  },
  {
    id: 'shining_bolt',
    name: 'Shining Thunderbolt',
    personaCallout: 'SHINE ON!',
    element: 'elec',
    spCost: 10,
    power: 50,
    description: 'High-voltage defib strike',
    standId: 'crazy_diamond',
  },
  {
    id: 'golden_curaga',
    name: 'Crazy Curaga',
    personaCallout: 'Fix It Up!',
    element: 'heal',
    spCost: 10,
    power: 76,
    description: 'Restores warm party HP',
    standId: 'crazy_diamond',
  },

  // Gold Experience (Normal!)
  {
    id: 'ge_life_shot',
    name: 'Life Shot',
    personaCallout: 'Gold Experience!',
    element: 'phys',
    spCost: 0,
    power: 29,
    description: 'Overloads senses · 0 SP',
    standId: 'gold_experience',
  },
  {
    id: 'ge_sprout',
    name: 'Bio-Electric Vine',
    personaCallout: 'MUDA MUDA!',
    element: 'elec',
    spCost: 10,
    power: 48,
    description: 'Nature-charged shock',
    standId: 'gold_experience',
  },
  {
    id: 'ge_heal',
    name: 'Life Giver',
    personaCallout: 'Golden Wind!',
    element: 'heal',
    spCost: 9,
    power: 70,
    description: 'Restores warm vitality',
    standId: 'gold_experience',
  },

  // Sticky Fingers
  {
    id: 'sf_zip_punch',
    name: 'Zipper Punch',
    personaCallout: 'ARI ARI ARI!',
    element: 'phys',
    spCost: 0,
    power: 31,
    description: 'Rapid zipper strike · 0 SP',
    standId: 'sticky_fingers',
  },
  {
    id: 'sf_static_zip',
    name: 'Dimension Zip',
    personaCallout: 'Sticky Fingers!',
    element: 'elec',
    spCost: 10,
    power: 49,
    description: 'Static rift ambush',
    standId: 'sticky_fingers',
  },
  {
    id: 'sf_arrivederci',
    name: 'Arrivederci',
    personaCallout: 'ARRIVEDERCI!',
    element: 'almighty',
    spCost: 15,
    power: 67,
    description: 'Unzips enemy defense',
    standId: 'sticky_fingers',
  },

  // Silver Chariot
  {
    id: 'sc_rapier',
    name: 'Rapier Thrust',
    personaCallout: 'HORA HORA!',
    element: 'phys',
    spCost: 0,
    power: 31,
    description: 'Blinding sword jab · 0 SP',
    standId: 'silver_chariot',
  },
  {
    id: 'sc_flame_saber',
    name: 'Blazing Saber',
    personaCallout: 'Silver Chariot!',
    element: 'fire',
    spCost: 10,
    power: 51,
    description: 'Friction-ignited blade',
    standId: 'silver_chariot',
  },
  {
    id: 'sc_armor_off',
    name: 'Armor-Off Rush',
    personaCallout: 'TRES BIEN!',
    element: 'almighty',
    spCost: 15,
    power: 68,
    description: '7-afterimage slash',
    standId: 'silver_chariot',
  },

  // Gold Experience Requiem (Secret Evolution!)
  {
    id: 'ger_life_shot',
    name: 'Absolute Life',
    personaCallout: 'Gold Experience Requiem!',
    element: 'phys',
    spCost: 0,
    power: 38,
    description: 'Transcendent strike · 0 SP',
    standId: 'gold_experience_requiem',
  },
  {
    id: 'return_to_zero',
    name: 'Return to Zero',
    personaCallout: 'REQUIEM!',
    element: 'almighty',
    spCost: 14,
    power: 78,
    description: 'Nullifies all defense',
    standId: 'gold_experience_requiem',
  },
  {
    id: 'omnislash_requiem',
    name: 'Golden Omnislash',
    personaCallout: 'KORE GA REQUIEM DA!',
    element: 'almighty',
    spCost: 18,
    power: 96,
    description: 'Secret Requiem Limit Break',
    standId: 'gold_experience_requiem',
  },

  // Tusk (Act 1-3)
  {
    id: 'tusk_nail_shot',
    name: 'Spinning Nail Shot',
    personaCallout: 'CHUMIMIN!!',
    element: 'phys',
    spCost: 0,
    power: 30,
    description: 'Spin-charged nail bullet · 0 SP',
    standId: 'tusk',
  },
  {
    id: 'tusk_wormhole',
    name: 'Act 3 Wormhole Zap',
    personaCallout: 'Golden Rectangle!',
    element: 'elec',
    spCost: 10,
    power: 50,
    description: 'Spatial Spin arc · Hits Elec weakness',
    standId: 'tusk',
  },
  {
    id: 'tusk_golden_nail',
    name: 'Act 2 Golden Spiral',
    personaCallout: 'LESSON 5!',
    element: 'almighty',
    spCost: 15,
    power: 68,
    description: 'Tracking Spin burst · Ignores defense',
    standId: 'tusk',
  },

  // Ball Breaker
  {
    id: 'bb_steel_throw',
    name: 'Cavalry Spin Throw',
    personaCallout: 'NYO-HO!!',
    element: 'phys',
    spCost: 0,
    power: 31,
    description: 'High-speed Steel Ball strike · 0 SP',
    standId: 'ball_breaker',
  },
  {
    id: 'bb_super_spin',
    name: 'Super Spin Breaker',
    personaCallout: 'BALL BREAKER!',
    element: 'elec',
    spCost: 10,
    power: 52,
    description: 'Golden Ratio electric shockwave',
    standId: 'ball_breaker',
  },
  {
    id: 'bb_dimensional_pierce',
    name: 'Love Train Crusher',
    personaCallout: 'ARIGATO GYRO!',
    element: 'almighty',
    spCost: 15,
    power: 68,
    description: 'Pierces all dimensional walls',
    standId: 'ball_breaker',
  },

  // D4C
  {
    id: 'd4c_flag_ambush',
    name: 'Dimension Flag Strike',
    personaCallout: 'DOJYAAN~!!',
    element: 'phys',
    spCost: 0,
    power: 30,
    description: 'Between-worlds ambush · 0 SP',
    standId: 'd4c',
  },
  {
    id: 'd4c_merger_spark',
    name: 'Menger Sponge Spark',
    personaCallout: 'D4C!',
    element: 'elec',
    spCost: 10,
    power: 50,
    description: 'Parallel universe collision shock',
    standId: 'd4c',
  },
  {
    id: 'd4c_love_train',
    name: 'D4C: Love Train',
    personaCallout: 'FIRST NAPKIN!',
    element: 'almighty',
    spCost: 15,
    power: 69,
    description: 'Redirects misfortune as Almighty beam',
    standId: 'd4c',
  },

  // Scary Monsters
  {
    id: 'sm_raptor_claw',
    name: 'Raptor Slash',
    personaCallout: 'USHAAAA!!',
    element: 'phys',
    spCost: 0,
    power: 32,
    description: 'Prehistoric claw frenzy · 0 SP',
    standId: 'scary_monsters',
  },
  {
    id: 'sm_tar_ignition',
    name: 'Amber Ignition',
    personaCallout: 'Scary Monsters!',
    element: 'fire',
    spCost: 10,
    power: 51,
    description: 'Volcanic fossil blaze',
    standId: 'scary_monsters',
  },
  {
    id: 'sm_pack_heal',
    name: 'Dino Vitality',
    personaCallout: 'WRYYY?!',
    element: 'heal',
    spCost: 10,
    power: 74,
    description: 'Cretaceous regeneration restores HP',
    standId: 'scary_monsters',
  },

  // Mandom
  {
    id: 'mandom_quickdraw',
    name: 'True Man Quickdraw',
    personaCallout: 'Six Seconds!',
    element: 'phys',
    spCost: 0,
    power: 31,
    description: 'Rewound duel shot · 0 SP',
    standId: 'mandom',
  },
  {
    id: 'mandom_muzzle_flare',
    name: 'Revolver Flare',
    personaCallout: 'Mandom!',
    element: 'fire',
    spCost: 10,
    power: 51,
    description: 'Incendiary Western blast',
    standId: 'mandom',
  },
  {
    id: 'mandom_rewind_heal',
    name: '6-Second Rewind',
    personaCallout: 'TURN BACK TIME!',
    element: 'heal',
    spCost: 9,
    power: 72,
    description: 'Rewinds wounds cleanly',
    standId: 'mandom',
  },

  // THE WORLD (High Voltage)
  {
    id: 'twau_knives',
    name: 'Time-Stop Knives',
    personaCallout: 'MUDA!',
    element: 'phys',
    spCost: 0,
    power: 31,
    description: 'Frozen-time blade volley · 0 SP',
    standId: 'the_world_sbr',
  },
  {
    id: 'twau_gasoline_match',
    name: 'High Voltage Ignition',
    personaCallout: 'WRYYYY!',
    element: 'fire',
    spCost: 10,
    power: 52,
    description: 'Gasoline-spark inferno',
    standId: 'the_world_sbr',
  },
  {
    id: 'twau_time_stop',
    name: 'THE WORLD: High Voltage',
    personaCallout: 'TOKI YO TOMARE!',
    element: 'almighty',
    spCost: 15,
    power: 70,
    description: 'Alternate Diego time-stop burst',
    standId: 'the_world_sbr',
  },

  // Tusk Act 4 (Saint's Corpse Horse Race Evolution!)
  {
    id: 'ta4_infinite_ora',
    name: 'Infinite ORA Barrage',
    personaCallout: 'CHUMIMIN!! ORA!',
    element: 'phys',
    spCost: 0,
    power: 38,
    description: 'Infinite Spin punches · 0 SP',
    standId: 'tusk_act_4',
  },
  {
    id: 'ta4_golden_rectangle',
    name: 'Lesson 5: Infinite Spin',
    personaCallout: 'TUSK ACT 4!',
    element: 'almighty',
    spCost: 14,
    power: 78,
    description: 'Follows targets across dimensions',
    standId: 'tusk_act_4',
  },
  {
    id: 'ta4_act4_finale',
    name: 'Infinite Rotation Finale',
    personaCallout: 'CHUMIMIIIN!! ARIGATO GYRO!',
    element: 'almighty',
    spCost: 18,
    power: 96,
    description: 'Secret Act 4 Corpse Limit Break',
    standId: 'tusk_act_4',
  },

  // D4C: Love Train (Saint's Corpse Horse Race Evolution!)
  {
    id: 'd4c_lt_chop',
    name: 'Dimension Gap Strike',
    personaCallout: 'DOJYAAN~!!',
    element: 'phys',
    spCost: 0,
    power: 38,
    description: 'Light-curtain dimensional slice · 0 SP',
    standId: 'd4c_love_train',
  },
  {
    id: 'd4c_lt_misfortune',
    name: 'Redirect Misfortune',
    personaCallout: 'LOVE TRAIN!',
    element: 'elec',
    spCost: 10,
    power: 62,
    description: 'Golden Fortune gap shock · Hits Elec weakness',
    standId: 'd4c_love_train',
  },
  {
    id: 'd4c_lt_ticket',
    name: 'Ticket to Ride: Love Train',
    personaCallout: 'ONLY FORTUNE REMAINS!',
    element: 'almighty',
    spCost: 18,
    power: 96,
    description: 'Secret Saint’s Corpse Limit Break',
    standId: 'd4c_love_train',
  },
];

export function getStandDefinition(standId: StandId): StandDefinition {
  return STANDS.find((s) => s.id === standId) ?? DRAWABLE_STANDS[0];
}

export function getSkillsForStand(standId: StandId): PersonaSkill[] {
  return BASE_SKILLS.filter((skill) => skill.standId === standId);
}

export function createInitialStats(): SocialStats {
  return {
    charm: 2,
    guts: 2,
    knowledge: 2,
    confidantRank: 1,
  };
}

export function applyStatReward(
  stats: SocialStats,
  reward?: Partial<SocialStats>
): SocialStats {
  if (!reward) return stats;
  return {
    charm: stats.charm + (reward.charm ?? 0),
    guts: stats.guts + (reward.guts ?? 0),
    knowledge: stats.knowledge + (reward.knowledge ?? 0),
    confidantRank: Math.min(10, stats.confidantRank + (reward.confidantRank ?? 0)),
  };
}

export function createPlayerCombatant(
  stats: SocialStats,
  drawnStandId: StandId,
  requiemOverdrive: boolean,
  carryOverHp?: number,
  carryOverSp?: number
): PlayerCombatant {
  const isGer = drawnStandId === 'gold_experience_requiem';
  const isAct4 = drawnStandId === 'tusk_act_4';
  const isLoveTrain = drawnStandId === 'd4c_love_train';
  const isEvolved = isGer || isAct4 || isLoveTrain;
  const overdriveHpBonus = requiemOverdrive || isEvolved ? 25 : 0;
  const overdriveSpBonus = requiemOverdrive || isEvolved ? 20 : 0;
  const maxHp = 150 + stats.guts * 8 + overdriveHpBonus;
  const maxSp = 70 + stats.knowledge * 6 + overdriveSpBonus;

  return {
    name: 'Julia',
    title: isGer
      ? 'Requiem Awakened'
      : isAct4
        ? 'Infinite Spin Awakened'
        : isLoveTrain
          ? 'Saint’s Corpse Awakened'
          : requiemOverdrive
            ? 'Overdrive Stand Bearer'
            : 'Destined Stand Bearer',
    activeStandId: drawnStandId,
    requiemOverdrive: requiemOverdrive || isEvolved,
    hp: carryOverHp !== undefined ? Math.min(maxHp, Math.max(40, carryOverHp)) : maxHp,
    maxHp,
    sp: carryOverSp !== undefined ? Math.min(maxSp, Math.max(30, carryOverSp)) : maxSp,
    maxSp,
    isGuarding: false,
    buffTurns: 0,
  };
}

export function createEnemy(battleId: 'lupus' | 'sephiroth'): EnemyCombatant {
  if (battleId === 'lupus') {
    const movesPool: EnemyTelegraph[] = [
      {
        moveName: 'False Positive MRI',
        quote: '"Wait—check the chart again! Could it be... autoimmune?!"',
        baseDamage: 30,
        isHeavy: false,
      },
      {
        moveName: 'Differential: Sarcoidosis!',
        quote: '"GO-GO-GO-GO! Preparing an unnecessary lumbar puncture!"',
        baseDamage: 52,
        isHeavy: true,
      },
      {
        moveName: 'Muda Muda Stethoscope',
        quote: '"It is ALWAYS Lupus in my heart! MUDA MUDA!"',
        baseDamage: 34,
        isHeavy: false,
      },
    ];
    return {
      id: 'lupus',
      name: 'Shadow It’s-Never-Lupus',
      arcana: 'Arcana IX · The Hermit',
      subtitle: 'Manifestation of Every House M.D. Episode',
      hp: 340,
      maxHp: 340,
      weaknesses: ['elec'],
      resistances: ['fire'],
      revealedWeaknesses: false,
      isDown: false,
      phase: 1,
      nextMove: movesPool[0],
      movesPool,
    };
  }

  const movesPool: EnemyTelegraph[] = [
    {
      moveName: '10-Minute Summon Cutscene',
      quote: '"Watch all 47 planets explode before you can press X!"',
      baseDamage: 38,
      isHeavy: false,
    },
    {
      moveName: 'Supernova of Birthday Stress',
      quote: '"MENACING ゴゴゴ! Charging One-Winged Meteor Slash!"',
      baseDamage: 68,
      isHeavy: true,
    },
    {
      moveName: 'Octaslash & Altitude Sickness',
      quote: '"Estuans interius... why did you climb a whole mountain?!"',
      baseDamage: 44,
      isHeavy: false,
    },
  ];

  return {
    id: 'sephiroth',
    name: 'One-Winged Sephiroth',
    arcana: 'Arcana XV · The Devil',
    subtitle: 'Sephiroth × JoJo × Summit Boss',
    hp: 580,
    maxHp: 580,
    weaknesses: ['fire', 'elec'],
    resistances: ['phys'],
    revealedWeaknesses: false,
    isDown: false,
    phase: 1,
    nextMove: movesPool[0],
    movesPool,
    phaseTwoQuote:
      '"Impossible! That single Stand from the Arrow hits this hard?! Phase 2 begins!"',
  };
}

export function createBattleState(
  battleId: 'lupus' | 'sephiroth',
  stats: SocialStats,
  drawnStandId: StandId,
  requiemOverdrive: boolean,
  hasSteelBall = false
): BattleState {
  const player = createPlayerCombatant(stats, drawnStandId, requiemOverdrive);
  const enemy = createEnemy(battleId);
  const baseSkills = getSkillsForStand(player.activeStandId);
  const skills: PersonaSkill[] = hasSteelBall
    ? [
        ...baseSkills,
        {
          id: 'steel_ball_spin',
          name: 'Steel Ball: Golden Spin',
          personaCallout: 'NYO-HO!!',
          element: 'elec',
          spCost: 6,
          power: 54,
          description: 'Golden Rectangle Spin · Hits Elec weakness!',
          standId: player.activeStandId,
        },
      ]
    : baseSkills;
  const standDef = getStandDefinition(player.activeStandId);

  return {
    battleId,
    turnNumber: 1,
    actorTurn: 'player',
    oneMore: false,
    player,
    enemy,
    skills,
    outcome: 'ongoing',
    lastBanner:
      battleId === 'lupus'
        ? `AWAKENED STAND: ${standDef.name.toUpperCase()}!`
        : 'FINAL SHADOW: The One-Winged Sephiroth!',
    allOutCount: 0,
    damageDealtTotal: 0,
    logs: [
      {
        id: 1,
        text:
          battleId === 'lupus'
            ? `Dr. House: "Show us what ${standDef.name} can do! Analyze weaknesses or open your RE Bag!"`
            : `Dr. House: "Give Sephiroth everything ${standDef.name} has got! Watch its Supernova telegraph!"`,
        tone: 'system',
      },
    ],
  };
}

function appendLog(
  logs: BattleLogEntry[],
  text: string,
  tone: BattleLogEntry['tone']
): BattleLogEntry[] {
  const nextId = (logs[logs.length - 1]?.id ?? 0) + 1;
  return [...logs.slice(-5), { id: nextId, text, tone }];
}

export function calculateSkillDamage(
  skill: PersonaSkill,
  enemy: EnemyCombatant,
  stats: SocialStats,
  requiemOverdrive = false
): {
  damage: number;
  isWeak: boolean;
  isResisted: boolean;
} {
  const statBonus =
    skill.element === 'phys'
      ? Math.round(stats.guts * 1.5)
      : Math.round(stats.charm * 1.5 + stats.knowledge * 0.8);
  const overdriveBonus = requiemOverdrive ? 9 : 0;
  const base = skill.power + statBonus + overdriveBonus;

  const isWeak = enemy.weaknesses.includes(skill.element);
  const isResisted = enemy.resistances.includes(skill.element);

  let multiplier = 0.76;
  if (isWeak) multiplier = 1.26;
  else if (isResisted) multiplier = 0.5;

  return {
    damage: Math.round(base * multiplier),
    isWeak,
    isResisted,
  };
}

export function executePlayerSkill(
  state: BattleState,
  skillId: string,
  stats: SocialStats
): BattleState {
  if (state.outcome !== 'ongoing' || state.actorTurn !== 'player') {
    return state;
  }

  const skill = state.skills.find((s) => s.id === skillId);
  if (!skill || state.player.sp < skill.spCost) {
    return state;
  }

  let nextPlayer: PlayerCombatant = {
    ...state.player,
    sp: state.player.sp - skill.spCost,
    isGuarding: false,
  };
  let nextEnemy: EnemyCombatant = { ...state.enemy };
  let nextLogs = state.logs;
  let nextOneMore = false;
  let nextActorTurn: 'player' | 'enemy' = 'enemy';
  let nextBanner: string | null = null;
  let damageDealtTotal = state.damageDealtTotal;

  if (skill.element === 'heal') {
    const healAmount =
      skill.power + stats.charm * 3 + (state.player.requiemOverdrive ? 15 : 0);
    nextPlayer.hp = Math.min(nextPlayer.maxHp, nextPlayer.hp + healAmount);
    nextLogs = appendLog(
      nextLogs,
      `Julia used ${skill.name}! Restored ${healAmount} HP.`,
      'heal'
    );
    nextBanner = `+${healAmount} HP RESTORED!`;
  } else {
    const { damage, isWeak, isResisted } = calculateSkillDamage(
      skill,
      nextEnemy,
      stats,
      state.player.requiemOverdrive
    );
    const updatedHp = Math.max(0, nextEnemy.hp - damage);
    nextEnemy.hp = updatedHp;
    damageDealtTotal += damage;

    if (isWeak) {
      nextEnemy.revealedWeaknesses = true;
      nextEnemy.isDown = true;
      nextOneMore = true;
      nextActorTurn = 'player';
      nextBanner = 'WEAK! 1 MORE!';
      nextLogs = appendLog(
        nextLogs,
        `${skill.personaCallout} ${skill.name} hit WEAKNESS for ${damage} DMG! 1 MORE!`,
        'weak'
      );
    } else if (isResisted) {
      nextBanner = 'RESISTED!';
      nextLogs = appendLog(
        nextLogs,
        `${skill.name} dealt ${damage} DMG (Resisted). Use your signature Stand skill!`,
        'neutral'
      );
    } else {
      nextBanner = skill.element === 'almighty' ? 'STAND BURST!' : null;
      nextLogs = appendLog(
        nextLogs,
        `${skill.personaCallout} ${skill.name} dealt ${damage} DMG!`,
        skill.element === 'almighty' ? 'crit' : 'neutral'
      );
    }

    if (
      nextEnemy.phase === 1 &&
      nextEnemy.hp > 0 &&
      nextEnemy.hp <= nextEnemy.maxHp * 0.5 &&
      nextEnemy.phaseTwoQuote
    ) {
      nextEnemy.phase = 2;
      nextLogs = appendLog(nextLogs, nextEnemy.phaseTwoQuote, 'enemy');
    }
  }

  if (nextEnemy.hp <= 0) {
    return {
      ...state,
      player: nextPlayer,
      enemy: { ...nextEnemy, hp: 0, isDown: true },
      oneMore: false,
      outcome: 'victory',
      lastBanner: 'SHADOW DEFEATED!',
      damageDealtTotal,
      logs: appendLog(nextLogs, `${nextEnemy.name} was vanquished!`, 'system'),
    };
  }

  return {
    ...state,
    player: nextPlayer,
    enemy: nextEnemy,
    actorTurn: nextActorTurn,
    oneMore: nextOneMore,
    lastBanner: nextBanner,
    damageDealtTotal,
    logs: nextLogs,
  };
}

export function executeAnalyze(state: BattleState): BattleState {
  if (state.outcome !== 'ongoing' || state.actorTurn !== 'player') {
    return state;
  }

  const weaknessList = state.enemy.weaknesses
    .map((w) => w.toUpperCase())
    .join(' / ');
  const nextLogs = appendLog(
    state.logs,
    `House M.D. Differential: ${state.enemy.name} is WEAK to ${weaknessList}! (Free Action)`,
    'system'
  );

  return {
    ...state,
    enemy: {
      ...state.enemy,
      revealedWeaknesses: true,
    },
    lastBanner: `DIAGNOSIS: WEAK TO ${weaknessList}`,
    logs: nextLogs,
  };
}

export function executeGuard(state: BattleState): BattleState {
  if (state.outcome !== 'ongoing' || state.actorTurn !== 'player') {
    return state;
  }

  const spRecovery = 8;
  const nextPlayer: PlayerCombatant = {
    ...state.player,
    isGuarding: true,
    sp: Math.min(state.player.maxSp, state.player.sp + spRecovery),
  };

  return {
    ...state,
    player: nextPlayer,
    actorTurn: 'enemy',
    oneMore: false,
    lastBanner: 'GUARDING! (+8 SP)',
    logs: appendLog(
      state.logs,
      `Julia braces with a Stand Guard! Incoming damage -55% and +${spRecovery} SP.`,
      'system'
    ),
  };
}

export function executeAllOutAttack(
  state: BattleState,
  stats: SocialStats,
  mashHits = 0,
  rushLabel = 'STAND'
): BattleState {
  if (
    state.outcome !== 'ongoing' ||
    state.actorTurn !== 'player' ||
    !state.enemy.isDown
  ) {
    return state;
  }

  const normalizedHits = Math.max(0, Math.round(mashHits));
  const rushMultiplier =
    normalizedHits > 0 ? 1 + Math.min(1.0, normalizedHits * 0.045) : 1;
  const baseDamage =
    48 + Math.round((stats.charm + stats.guts) * 2.5) + (state.player.requiemOverdrive ? 12 : 0);
  const burstDamage = Math.round(baseDamage * rushMultiplier);
  const updatedHp = Math.max(0, state.enemy.hp - burstDamage);
  const nextEnemy: EnemyCombatant = {
    ...state.enemy,
    hp: updatedHp,
    isDown: false,
  };
  const nextAllOutCount = state.allOutCount + 1;
  const damageDealtTotal = state.damageDealtTotal + burstDamage;
  const cleanRushWord = rushLabel.replace(/!+$/, '');
  const logMessage =
    normalizedHits > 0
      ? `ALL-OUT ATTACK (${normalizedHits}x ${cleanRushWord} RUSH · ${rushMultiplier.toFixed(2)}x)! Julia & Dr. House unleash ${burstDamage} DMG!`
      : `ALL-OUT ATTACK! Julia & Dr. House unleash Stand Rush for ${burstDamage} DMG!`;
  let nextLogs = appendLog(state.logs, logMessage, 'crit');

  if (updatedHp <= 0) {
    return {
      ...state,
      enemy: { ...nextEnemy, hp: 0 },
      oneMore: false,
      outcome: 'victory',
      allOutCount: nextAllOutCount,
      damageDealtTotal,
      lastBanner:
        normalizedHits > 0
          ? `SHOW’S OVER! ${normalizedHits} HITS!`
          : 'SHOW’S OVER! VICTORY!',
      logs: appendLog(nextLogs, `${nextEnemy.name} shattered into stardust!`, 'system'),
    };
  }

  if (
    nextEnemy.phase === 1 &&
    nextEnemy.hp <= nextEnemy.maxHp * 0.5 &&
    nextEnemy.phaseTwoQuote
  ) {
    nextEnemy.phase = 2;
    nextLogs = appendLog(nextLogs, nextEnemy.phaseTwoQuote, 'enemy');
  }

  return {
    ...state,
    enemy: nextEnemy,
    actorTurn: 'enemy',
    oneMore: false,
    allOutCount: nextAllOutCount,
    damageDealtTotal,
    lastBanner:
      normalizedHits > 0
        ? `${cleanRushWord} RUSH x${normalizedHits}! ${burstDamage} DMG!`
        : `ALL-OUT ATTACK! ${burstDamage} DMG!`,
    logs: nextLogs,
  };
}

export function executeEnemyTurn(state: BattleState): BattleState {
  if (state.outcome !== 'ongoing' || state.actorTurn !== 'enemy') {
    return state;
  }

  const move = state.enemy.nextMove;
  const phaseBonus = state.enemy.phase === 2 ? 10 : 0;
  const rawDamage = move.baseDamage + phaseBonus;
  const finalDamage = state.player.isGuarding
    ? Math.max(4, Math.round(rawDamage * 0.45))
    : rawDamage;

  const updatedHp = Math.max(0, state.player.hp - finalDamage);
  const nextMoveIndex = state.turnNumber % state.enemy.movesPool.length;
  const upcomingMove = state.enemy.movesPool[nextMoveIndex];

  const guardNote = state.player.isGuarding ? ' (GUARDED!)' : '';
  const nextLogs = appendLog(
    state.logs,
    `${state.enemy.name} used ${move.moveName} for ${finalDamage} DMG${guardNote}.`,
    'enemy'
  );

  if (updatedHp <= 0) {
    return {
      ...state,
      player: {
        ...state.player,
        hp: 0,
        isGuarding: false,
      },
      enemy: {
        ...state.enemy,
        isDown: false,
      },
      outcome: 'defeat',
      lastBanner: 'KNOCKED OUT...',
      logs: appendLog(
        nextLogs,
        'Dr. House: "Alright, nobody dies on my birthday shift. Get back up!"',
        'system'
      ),
    };
  }

  return {
    ...state,
    turnNumber: state.turnNumber + 1,
    actorTurn: 'player',
    oneMore: false,
    player: {
      ...state.player,
      hp: updatedHp,
      isGuarding: false,
    },
    enemy: {
      ...state.enemy,
      isDown: false,
      nextMove: upcomingMove,
    },
    lastBanner: null,
    logs: nextLogs,
  };
}

export function applyInventoryEffectToBattle(
  state: BattleState,
  effect: {
    hpRestore?: number;
    spRestore?: number;
    fullHp?: boolean;
    steelBallDamage?: number;
    evolveToRequiem?: boolean;
    message: string;
  }
): BattleState {
  let nextStandId = state.player.activeStandId;
  let nextSkills = state.skills;
  let nextOverdrive = state.player.requiemOverdrive;
  let nextMaxHp = state.player.maxHp;
  let nextMaxSp = state.player.maxSp;
  let extraHp = 0;
  let extraSp = 0;

  if (effect.evolveToRequiem && nextStandId !== 'gold_experience_requiem') {
    nextStandId = 'gold_experience_requiem';
    nextSkills = getSkillsForStand('gold_experience_requiem');
    if (state.skills.some((s) => s.id === 'steel_ball_spin')) {
      nextSkills = [
        ...nextSkills,
        {
          id: 'steel_ball_spin',
          name: 'Steel Ball: Golden Spin',
          personaCallout: 'NYO-HO!!',
          element: 'elec',
          spCost: 6,
          power: 54,
          description: 'Golden Rectangle Spin · Hits Elec weakness!',
          standId: 'gold_experience_requiem',
        },
      ];
    }
    if (!nextOverdrive) {
      nextOverdrive = true;
      nextMaxHp += 25;
      nextMaxSp += 20;
      extraHp = 25;
      extraSp = 20;
    }
  }

  const nextHp = effect.fullHp
    ? nextMaxHp
    : Math.min(nextMaxHp, state.player.hp + (effect.hpRestore ?? 0) + extraHp);
  const nextSp = Math.min(
    nextMaxSp,
    state.player.sp + (effect.spRestore ?? 0) + extraSp
  );

  let nextEnemy = state.enemy;
  let nextOutcome = state.outcome;
  let nextDamageTotal = state.damageDealtTotal;
  let nextOneMore = state.oneMore;
  let nextBanner = effect.evolveToRequiem ? 'GOLD EXPERIENCE REQUIEM!' : 'ITEM USED!';

  if (effect.steelBallDamage && effect.steelBallDamage > 0 && state.outcome === 'ongoing') {
    const updatedEnemyHp = Math.max(0, state.enemy.hp - effect.steelBallDamage);
    nextDamageTotal += effect.steelBallDamage;
    const isElecWeak = state.enemy.weaknesses.includes('elec');
    nextEnemy = {
      ...state.enemy,
      hp: updatedEnemyHp,
      isDown: isElecWeak ? true : state.enemy.isDown,
      revealedWeaknesses: isElecWeak ? true : state.enemy.revealedWeaknesses,
    };
    if (isElecWeak) {
      nextOneMore = true;
    }
    if (updatedEnemyHp <= 0) {
      nextOutcome = 'victory';
      nextOneMore = false;
      nextBanner = 'STEEL BALL VICTORY!';
    } else {
      nextBanner = `GOLDEN SPIN! ${effect.steelBallDamage} DMG!`;
    }
  }

  return {
    ...state,
    player: {
      ...state.player,
      activeStandId: nextStandId,
      hp: nextHp,
      maxHp: nextMaxHp,
      sp: nextSp,
      maxSp: nextMaxSp,
      requiemOverdrive: nextOverdrive,
      title:
        nextStandId === 'gold_experience_requiem'
          ? 'Requiem Awakened'
          : state.player.title,
    },
    enemy: nextEnemy,
    outcome: nextOutcome,
    oneMore: nextOneMore,
    damageDealtTotal: nextDamageTotal,
    skills: nextSkills,
    lastBanner: nextBanner,
    logs: appendLog(
      state.logs,
      effect.message,
      effect.steelBallDamage ? 'weak' : 'heal'
    ),
  };
}
