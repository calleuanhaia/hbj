import { getStandDefinition } from './wallBreachEngine';
import { StandDefinition, StandId } from './types';

export const TUCKER_PLAYER_MAX_HP = 92;
export const TUCKER_MAX_GUARD = 100;
export const TUCKER_RUSH_MAX_HP = 50000;
export const TUCKER_ARENA_W = 360;
export const TUCKER_ARENA_H = 240;

export type TuckerPhase =
  | 'PLAYER_MENU'
  | 'FIGHT_BAR'
  | 'ENEMY_DIALOGUE'
  | 'BULLET_HELL'
  | 'FINAL_RUSH'
  | 'ZIPPER_FINISH'
  | 'STAND_FATE'
  | 'DEFEAT';

export type SoulMode = 'red' | 'blue';

export type TuckerAttackId =
  | 'timestop_knives'
  | 'blue_soul_scalpels'
  | 'alchemy_blasters'
  | 'wall_slam_timestop'
  | 'chimera_ring'
  | 'final_gauntlet';

export type TuckerActId = 'check' | 'expose' | 'guard_breather';

export interface TuckerItemSlot {
  id: 'vicodin_mint' | 'green_herb' | 'chocobo_charm';
  name: string;
  description: string;
  healHp: number;
  count: number;
  grantFocus?: boolean;
}

export interface TuckerRushStamp {
  id: number;
  xPct: number;
  yPct: number;
  label: string;
  rotationDeg: number;
}

export type TuckerFateKind =
  | 'sticky_zippers'
  | 'ger_infinite_death'
  | 'tusk_infinite_rotation'
  | 'star_platinum_timestop'
  | 'magicians_red_ash'
  | 'crazy_diamond_angelo'
  | 'gold_experience_overdose'
  | 'silver_chariot_ribbons'
  | 'tusk_wormhole'
  | 'ball_breaker_age'
  | 'd4c_sponge'
  | 'd4c_love_train_reflect'
  | 'scary_monsters_amber'
  | 'mandom_duel_loop'
  | 'the_world_mirror';

export interface TuckerStandFate {
  standId: StandId;
  fateKind: TuckerFateKind;
  headline: string;
  battleCry: string;
  accentColor: string;
  epilogue: string;
  houseQuip: string;
  rushToken: string;
  beatdownMode: 'punches';
}

export interface TuckerBattleState {
  standId: StandId;
  stand: StandDefinition;
  fate: TuckerStandFate;
  phase: TuckerPhase;
  turnNumber: number;
  hp: number;
  maxHp: number;
  guard: number;
  maxGuard: number;
  items: TuckerItemSlot[];
  checkedEnemy: boolean;
  speedScaleNextWave: number;
  extraIframeNextWave: boolean;
  firstHitShieldNextWave: boolean;
  statusLine: string;
  enemyTaunt: string;
  currentAttack: TuckerAttackId;
  totalHitsTaken: number;

  // Final Rush (long click / spacebar beatdown)
  rushHp: number;
  rushMaxHp: number;
  rushHits: number;
  rushStamps: TuckerRushStamp[];
  nextStampId: number;

  // Sticky Fingers final unzipping (4 zippers -> split into pieces)
  zippersOpened: number;
  zippersTotal: number;
}

export const TUCKER_ATTACK_ORDER: TuckerAttackId[] = [
  'timestop_knives',
  'blue_soul_scalpels',
  'alchemy_blasters',
  'wall_slam_timestop',
  'chimera_ring',
  'final_gauntlet',
];

export const TUCKER_ATTACK_META: Record<
  TuckerAttackId,
  {
    title: string;
    soulMode: SoulMode;
    durationSec: number;
    taunt: string;
    hint: string;
  }
> = {
  timestop_knives: {
    title: 'THE WORLD · Time-Stop Knives',
    soulMode: 'red',
    durationSec: 8.6,
    taunt: 'THE WORLD! Time stops! Let’s see you find the gap before the knives fly!',
    hint: 'When time freezes, dart into the glowing safe GAP (Brecha) before time resumes!',
  },
  blue_soul_scalpels: {
    title: 'Blue Soul · Alchemical Floor',
    soulMode: 'blue',
    durationSec: 8.2,
    taunt: 'Gravity binds your soul to my transmutation table. Jump if you can!',
    hint: 'Blue Soul gravity active! Press [↑ / W / Space] to jump over sweeping scalpels!',
  },
  alchemy_blasters: {
    title: 'Transmutation Circle Blasters',
    soulMode: 'red',
    durationSec: 8.4,
    taunt: 'One transmutation beam is all it takes to fuse you and your Stand!',
    hint: 'Watch the glowing alchemy circles and step out of laser lines before they fire!',
  },
  wall_slam_timestop: {
    title: 'Telekinetic Slam & Frozen Cross',
    soulMode: 'blue',
    durationSec: 8.8,
    taunt: 'Left! Right! Down! Then—TOKI WO TOMARE!',
    hint: 'Hop away from wall spikes after each slam, then find the Time-Stop gap!',
  },
  chimera_ring: {
    title: 'Chimera Knife Cage',
    soulMode: 'red',
    durationSec: 8.5,
    taunt: 'There is no escape from a State Alchemist with THE WORLD!',
    hint: 'Slip through the open gap in the closing knife ring & weave past alchemy orbs!',
  },
  final_gauntlet: {
    title: 'Final Desperation · Full THE WORLD',
    soulMode: 'red',
    durationSec: 9.6,
    taunt: 'Don’t get cocky! Everything I have—knives, blasters, AND stopped time!!',
    hint: 'Stay sharp! Dodge the blaster cross, jump the scalpels, and hit the final Time-Stop gap!',
  },
};

export function getTuckerStandFate(standId: StandId): TuckerStandFate {
  const stand = getStandDefinition(standId);
  switch (standId) {
    case 'sticky_fingers':
      return {
        standId,
        fateKind: 'sticky_zippers',
        headline: 'ARRIVEDERCI!! UNZIPPED INTO PIECES',
        battleCry: 'ARI ARI ARI ARI... ARRIVEDERCI!!',
        accentColor: stand.accentColor,
        epilogue:
          'After pounding Shou Tucker with a relentless barrage of punches, Sticky Fingers snapped four glowing zippers across him and yanked them wide open—splitting the alchemist cleanly into drifting pieces!',
        houseQuip:
          'Dr. House: "Finally, an organ separation I actually approve of. Put him in the biohazard bin."',
        rushToken: 'ARI!!',
        beatdownMode: 'punches',
      };
    case 'gold_experience_requiem':
      return {
        standId,
        fateKind: 'ger_infinite_death',
        headline: 'RETURN TO ZERO · INFINITE DEATH LOOP',
        battleCry: 'KORE GA... REQUIEM DA!!',
        accentColor: '#fbbf24',
        epilogue:
          'Shou Tucker tried to stop time, only for Gold Experience Requiem to reset his action to ZERO. Just like Diavolo, he is trapped in an eternal loop of absurd, inescapable deaths—never reaching the truth.',
        houseQuip:
          'Dr. House: "Differential diagnosis: acute mortality, recurring infinitely. No Vicodin for him."',
        rushToken: 'MUDA!!',
        beatdownMode: 'punches',
      };
    case 'tusk_act_4':
      return {
        standId,
        fateKind: 'tusk_infinite_rotation',
        headline: 'LESSON 5 · INFINITE ROTATION PIT',
        battleCry: 'CHUMIMIIIN!! ORA ORA ORA!!',
        accentColor: '#ec4899',
        epilogue:
          'Tusk Act 4 tore open THE WORLD’s stopped time and embedded the Golden Ratio directly into Shou Tucker’s cells. Just like Funny Valentine, every escape attempts snaps him straight back into the spinning crater forever!',
        houseQuip:
          'Dr. House: "Nyo-ho. Turns out infinity beats a State Alchemist license every single time."',
        rushToken: 'ORA!!',
        beatdownMode: 'punches',
      };
    case 'star_platinum':
      return {
        standId,
        fateKind: 'star_platinum_timestop',
        headline: 'SO IT’S THE SAME TYPE OF STAND...',
        battleCry: 'ORA ORA ORA ORA!! YARE YARE DAZE!',
        accentColor: stand.accentColor,
        epilogue:
          'Julia stepped straight through Tucker’s frozen time—"So THE WORLD is the same type of Stand as Star Platinum"—and launched him off Mt. Differential in a single stopped-time ORA barrage!',
        houseQuip:
          'Dr. House: "Stealing his gimmick mid-fight? Brutal. Put that on his discharge papers."',
        rushToken: 'ORA!!',
        beatdownMode: 'punches',
      };
    case 'magicians_red':
      return {
        standId,
        fateKind: 'magicians_red_ash',
        headline: 'CROSSFIRE HURRICANE · ASHES TO ASHES',
        battleCry: 'CROSSFIRE HURRICANE SPECIAL!!',
        accentColor: stand.accentColor,
        epilogue:
          'Magician’s Red lashed Shou Tucker in scorching Red Bind chains and incinerated every chimera blueprint in a blazing ankh vortex, leaving only a comically charred silhouette in the snow.',
        houseQuip:
          'Dr. House: "Third-degree karma burns. Prescription: stay out of my clinic forever."',
        rushToken: 'BURN!!',
        beatdownMode: 'punches',
      };
    case 'crazy_diamond':
      return {
        standId,
        fateKind: 'crazy_diamond_angelo',
        headline: 'YO, TUCKER! FUSED INTO AN ANGELO ROCK',
        battleCry: 'DORARARARARA!!',
        accentColor: stand.accentColor,
        epilogue:
          'Crazy Diamond unleashed a blinding DORA rush and "fixed" Shou Tucker directly into a solid alpine boulder—leaving only his glasses peeking out like Morioh’s infamous Angelo Rock.',
        houseQuip:
          'Dr. House: "Yo, Tucker. Looks like you finally became a permanent landmark."',
        rushToken: 'DORA!!',
        beatdownMode: 'punches',
      };
    case 'gold_experience':
      return {
        standId,
        fateKind: 'gold_experience_overdose',
        headline: 'SEVEN-PAGE MUDA · SENSORY OVERDOSE',
        battleCry: 'MUDA MUDA MUDA MUDA... WRYYYYY!!',
        accentColor: stand.accentColor,
        epilogue:
          'Gold Experience overwhelmed Tucker’s nerves with pure life energy—making every punch feel like an eternity in slow motion across seven whole pages before launching him into a dumpster!',
        houseQuip:
          'Dr. House: "That beatdown lasted longer than a hospital board meeting. Worth every second."',
        rushToken: 'MUDA!!',
        beatdownMode: 'punches',
      };
    case 'silver_chariot':
      return {
        standId,
        fateKind: 'silver_chariot_ribbons',
        headline: 'ARMOR OFF · THOUSAND-SLASH RIBBONS',
        battleCry: 'HORA HORA HORA HORA!!',
        accentColor: stand.accentColor,
        epilogue:
          'Silver Chariot shed its armor to outspeed even THE WORLD’s reflex, slicing Tucker’s lab coat, glasses, and knives into neat confetti strips before knocking him cold into the snow!',
        houseQuip:
          'Dr. House: "Cleanest surgical precision I’ve seen all year—and zero anesthesia."',
        rushToken: 'HORA!!',
        beatdownMode: 'punches',
      };
    case 'tusk':
      return {
        standId,
        fateKind: 'tusk_wormhole',
        headline: 'GOLDEN SPIN · WORMHOLE BANISHMENT',
        battleCry: 'CHUMIMIN!!',
        accentColor: stand.accentColor,
        epilogue:
          'Spinning nail bullets tore open spatial wormholes around Tucker, dragging him head-first into a swirling snowdrift miles away from Mt. Differential!',
        houseQuip:
          'Dr. House: "Get the Corpse Parts and evolve to Act 4 next time—he’ll spin even harder!"',
        rushToken: 'SPIN!!',
        beatdownMode: 'punches',
      };
    case 'ball_breaker':
      return {
        standId,
        fateKind: 'ball_breaker_age',
        headline: 'SUPER SPIN · INSTANT GERIATRIC CHECKUP',
        battleCry: 'NYO-HO!! BALL BREAKER!!',
        accentColor: stand.accentColor,
        epilogue:
          'Gyro’s Super Spin pierced THE WORLD’s barrier and aged Tucker’s Stand fifty years in half a second—causing his knees to buckle and his glasses to crumble on impact!',
        houseQuip:
          'Dr. House: "Accelerated arthritis. I’d prescribe my cane, but he doesn’t deserve it."',
        rushToken: 'NYO-HO!!',
        beatdownMode: 'punches',
      };
    case 'd4c':
      return {
        standId,
        fateKind: 'd4c_sponge',
        headline: 'DOJYAAN~!! PARALLEL MERGER OBLITERATION',
        battleCry: 'DOJYAAN~!! DIRTY DEEDS DONE DIRT CHEAP!',
        accentColor: stand.accentColor,
        epilogue:
          'D4C slammed a flag over Shou Tucker, dragged an alternate-dimension Shou Tucker straight into him, and watched both shatter into harmless Menger-sponge cubes!',
        houseQuip:
          'Dr. House: "Two Shou Tuckers canceling each other out? Best math equation I’ve ever seen."',
        rushToken: 'DOJYAAN!!',
        beatdownMode: 'punches',
      };
    case 'd4c_love_train':
      return {
        standId,
        fateKind: 'd4c_love_train_reflect',
        headline: 'LOVE TRAIN · MISFORTUNE REDIRECTED',
        battleCry: 'DOJYAAN~!! LIGHT OF FORTUNE!',
        accentColor: '#38bdf8',
        epilogue:
          'Every knife, blaster beam, and chimera curse Tucker aimed at Julia bounced straight off Love Train’s golden gap of fortune—sending all his own malice crashing back onto him!',
        houseQuip:
          'Dr. House: "Even the universe’s karma firewall said nope to this guy."',
        rushToken: 'FORTUNE!!',
        beatdownMode: 'punches',
      };
    case 'scary_monsters':
      return {
        standId,
        fateKind: 'scary_monsters_amber',
        headline: 'USHAAAA!! FOSSILIZED IN AMBER',
        battleCry: 'USHAAAA!!',
        accentColor: stand.accentColor,
        epilogue:
          'Scary Monsters overrode Tucker’s chimera alchemy with primeval dinosaur fury—turning him into a tiny screeching Compsognathus trapped harmlessly inside a snow-globe of amber!',
        houseQuip:
          'Dr. House: "You wanted a chimera? Congrats, you’re a pocket-sized Jurassic paperweight."',
        rushToken: 'USHAA!!',
        beatdownMode: 'punches',
      };
    case 'mandom':
      return {
        standId,
        fateKind: 'mandom_duel_loop',
        headline: '6-SECOND REWIND · TRUE MAN’S DUEL',
        battleCry: 'WELCOME TO THE TRUE MAN’S WORLD!',
        accentColor: stand.accentColor,
        epilogue:
          'Every time Tucker tried to stop time, Mandom clicked back 6 seconds—catching him in an inescapable quick-draw showdown where Julia and House outdrew him every single reset!',
        houseQuip:
          'Dr. House: "Six seconds is all it takes to diagnose a coward."',
        rushToken: 'REWIND!!',
        beatdownMode: 'punches',
      };
    case 'the_world_sbr':
      return {
        standId,
        fateKind: 'the_world_mirror',
        headline: 'HIGH VOLTAGE · ONLY ONE THE WORLD!',
        battleCry: 'WRYYYYY!! KONO JULIA DA!!',
        accentColor: '#facc15',
        epilogue:
          'THE WORLD (High Voltage) clashed time-stop for time-stop—winning the mirror duel, stealing Tucker’s own frozen knives, and pinning his coat to an icicle!',
        houseQuip:
          'Dr. House: "Imagine losing with the exact same Stand. Embarrassing."',
        rushToken: 'WRYYY!!',
        beatdownMode: 'punches',
      };
  }
}

export function createTuckerBattleState(standId: StandId): TuckerBattleState {
  const stand = getStandDefinition(standId);
  const fate = getTuckerStandFate(standId);
  return {
    standId,
    stand,
    fate,
    phase: 'ENEMY_DIALOGUE',
    turnNumber: 1,
    hp: TUCKER_PLAYER_MAX_HP,
    maxHp: TUCKER_PLAYER_MAX_HP,
    guard: TUCKER_MAX_GUARD,
    maxGuard: TUCKER_MAX_GUARD,
    items: [
      {
        id: 'vicodin_mint',
        name: 'Vicodin Mint',
        description: 'House’s emergency stash · Restores 35 HP',
        healHp: 35,
        count: 2,
      },
      {
        id: 'green_herb',
        name: 'Green Herb Mix',
        description: 'Raccoon ER special · Restores 50 HP',
        healHp: 50,
        count: 1,
      },
      {
        id: 'chocobo_charm',
        name: 'Chocobo Charm',
        description: 'Restores 28 HP + longer hit i-frames next turn',
        healHp: 28,
        count: 1,
        grantFocus: true,
      },
    ],
    checkedEnemy: false,
    speedScaleNextWave: 1,
    extraIframeNextWave: false,
    firstHitShieldNextWave: false,
    statusLine:
      'Shou Tucker blocks the mountain trail with THE WORLD! Survive his time-stop traps and break his guard!',
    enemyTaunt: TUCKER_ATTACK_META.timestop_knives.taunt,
    currentAttack: 'timestop_knives',
    totalHitsTaken: 0,

    rushHp: TUCKER_RUSH_MAX_HP,
    rushMaxHp: TUCKER_RUSH_MAX_HP,
    rushHits: 0,
    rushStamps: [],
    nextStampId: 1,

    zippersOpened: 0,
    zippersTotal: 4,
  };
}

export function pickAttackForTurn(turnNumber: number): TuckerAttackId {
  const idx = Math.max(0, turnNumber - 1) % TUCKER_ATTACK_ORDER.length;
  return TUCKER_ATTACK_ORDER[idx];
}

export function applyTuckerFightBarResult(
  state: TuckerBattleState,
  accuracy0to100: number
): TuckerBattleState {
  if (state.phase !== 'FIGHT_BAR') return state;

  const distFromCenter = Math.abs(50 - accuracy0to100);
  let guardDamage = 10;
  let banner = 'Shou Tucker sidesteps with THE WORLD! ("Missed... barely!")';

  if (distFromCenter <= 8) {
    guardDamage = 24;
    banner = 'CRIT PRESSURE! Tucker barely dodged in stopped time! (-24% Guard)';
  } else if (distFromCenter <= 22) {
    guardDamage = 16;
    banner = 'Close Stand strike! Tucker’s THE WORLD stamina cracks! (-16% Guard)';
  } else {
    guardDamage = 11;
    banner = 'Tucker weaves aside—but burning THE WORLD drains him! (-11% Guard)';
  }

  const nextGuard = Math.max(0, state.guard - guardDamage);
  if (nextGuard === 0) {
    return {
      ...state,
      guard: 0,
      phase: 'FINAL_RUSH',
      statusLine: `${state.stand.name} cornered Shou Tucker! MASH CLICK OR SPACEBAR TO UNLEASH THE BEATDOWN!`,
      enemyTaunt: 'N-No! My THE WORLD... I can’t stop time anymore?! Stay back!!',
    };
  }

  const nextAttack = pickAttackForTurn(state.turnNumber);
  return {
    ...state,
    guard: nextGuard,
    phase: 'ENEMY_DIALOGUE',
    currentAttack: nextAttack,
    statusLine: banner,
    enemyTaunt: TUCKER_ATTACK_META[nextAttack].taunt,
  };
}

export function applyTuckerAct(
  state: TuckerBattleState,
  actId: TuckerActId
): TuckerBattleState {
  if (state.phase !== 'PLAYER_MENU') return state;
  const nextAttack = pickAttackForTurn(state.turnNumber);

  if (actId === 'check') {
    return {
      ...state,
      checkedEnemy: true,
      speedScaleNextWave: Math.min(state.speedScaleNextWave, 0.9),
      phase: 'ENEMY_DIALOGUE',
      currentAttack: nextAttack,
      statusLine:
        'CHECK: Shou Tucker · ATK 99 DEF 1 · His THE WORLD exhausts fast—keep pressuring him!',
      enemyTaunt: TUCKER_ATTACK_META[nextAttack].taunt,
    };
  }

  if (actId === 'expose') {
    const nextGuard = Math.max(0, state.guard - 10);
    if (nextGuard === 0) {
      return {
        ...state,
        guard: 0,
        phase: 'FINAL_RUSH',
        statusLine:
          'House’s roast shattered Tucker’s composure! MASH CLICK OR SPACEBAR NOW!',
        enemyTaunt: 'Shut up! SHUT UP!! My license—my chimera!!',
      };
    }
    return {
      ...state,
      guard: nextGuard,
      speedScaleNextWave: 0.84,
      phase: 'ENEMY_DIALOGUE',
      currentAttack: nextAttack,
      statusLine:
        'Dr. House roasts Tucker’s malpractice! He’s rattled—next barrage slowed & -10% Guard!',
      enemyTaunt: 'Don’t lecture me on ethics, Doctor! Take this!!',
    };
  }

  // guard_breather
  const healed = Math.min(state.maxHp, state.hp + 14);
  return {
    ...state,
    hp: healed,
    firstHitShieldNextWave: true,
    phase: 'ENEMY_DIALOGUE',
    currentAttack: nextAttack,
    statusLine: `${state.stand.name} braces! +14 HP and first hit next wave reduced by 50%!`,
    enemyTaunt: TUCKER_ATTACK_META[nextAttack].taunt,
  };
}

export function applyTuckerItem(
  state: TuckerBattleState,
  itemId: TuckerItemSlot['id']
): TuckerBattleState {
  if (state.phase !== 'PLAYER_MENU') return state;
  const idx = state.items.findIndex((it) => it.id === itemId && it.count > 0);
  if (idx < 0) return state;

  const picked = state.items[idx];
  const nextItems = state.items.map((it, i) =>
    i === idx ? { ...it, count: it.count - 1 } : it
  );
  const nextHp = Math.min(state.maxHp, state.hp + picked.healHp);
  const nextAttack = pickAttackForTurn(state.turnNumber);

  return {
    ...state,
    hp: nextHp,
    items: nextItems,
    extraIframeNextWave: state.extraIframeNextWave || Boolean(picked.grantFocus),
    phase: 'ENEMY_DIALOGUE',
    currentAttack: nextAttack,
    statusLine: `Used ${picked.name}! Restored to ${nextHp}/${state.maxHp} HP!`,
    enemyTaunt: TUCKER_ATTACK_META[nextAttack].taunt,
  };
}

export function completeTuckerBulletWave(
  state: TuckerBattleState,
  survivedHp: number,
  hitsTakenInWave: number
): TuckerBattleState {
  if (survivedHp <= 0) {
    return {
      ...state,
      hp: 0,
      totalHitsTaken: state.totalHitsTaken + hitsTakenInWave,
      phase: 'DEFEAT',
      statusLine: 'Your Soul shattered inside THE WORLD’s stopped time...',
    };
  }

  const strainDrain = 6;
  const nextGuard = Math.max(0, state.guard - strainDrain);
  const nextTurn = state.turnNumber + 1;

  if (nextGuard === 0) {
    return {
      ...state,
      hp: survivedHp,
      guard: 0,
      turnNumber: nextTurn,
      totalHitsTaken: state.totalHitsTaken + hitsTakenInWave,
      speedScaleNextWave: 1,
      extraIframeNextWave: false,
      firstHitShieldNextWave: false,
      phase: 'FINAL_RUSH',
      statusLine: `${state.stand.name} broke Shou Tucker’s guard! MASH CLICK OR SPACEBAR FOR THE BEATDOWN!`,
      enemyTaunt: 'No... no more time stops... my knees won’t move!!',
    };
  }

  return {
    ...state,
    hp: survivedHp,
    guard: nextGuard,
    turnNumber: nextTurn,
    totalHitsTaken: state.totalHitsTaken + hitsTakenInWave,
    speedScaleNextWave: 1,
    extraIframeNextWave: false,
    firstHitShieldNextWave: false,
    phase: 'PLAYER_MENU',
    currentAttack: pickAttackForTurn(nextTurn),
    statusLine:
      hitsTakenInWave === 0
        ? `Flawless dodge! Tucker’s THE WORLD strained (-${strainDrain}% Guard). Choose your move!`
        : `Survived the barrage! Tucker burned -${strainDrain}% Guard. Strike back with FIGHT!`,
  };
}

export function applyTuckerRushHit(
  state: TuckerBattleState,
  xPct = 50,
  yPct = 48
): TuckerBattleState {
  if (state.phase !== 'FINAL_RUSH') return state;

  const isTopStand =
    state.standId === 'gold_experience_requiem' ||
    state.standId === 'tusk_act_4' ||
    state.standId === 'star_platinum' ||
    state.standId === 'the_world_sbr';

  const baseDmg = isTopStand ? 1050 : 940;
  const momentum = state.rushHits >= 25 ? 160 : state.rushHits >= 12 ? 80 : 0;
  const dmg = baseDmg + momentum;

  const nextRushHp = Math.max(0, state.rushHp - dmg);
  const nextHits = state.rushHits + 1;
  const stamp = {
    id: state.nextStampId,
    xPct: Math.max(10, Math.min(90, xPct)),
    yPct: Math.max(12, Math.min(88, yPct)),
    label: `${state.fate.rushToken} -${dmg.toLocaleString('en-US')}`,
    rotationDeg: ((state.nextStampId * 37) % 28) - 14,
  };

  if (nextRushHp === 0) {
    if (state.fate.fateKind === 'sticky_zippers') {
      return {
        ...state,
        rushHp: 0,
        rushHits: nextHits,
        rushStamps: [...state.rushStamps.slice(-17), stamp],
        nextStampId: state.nextStampId + 1,
        phase: 'ZIPPER_FINISH',
        statusLine:
          'ARI ARI ARI!! Tucker is stunned—OPEN ALL 4 ZIPPERS on him to split him into pieces!',
      };
    }
    return {
      ...state,
      rushHp: 0,
      rushHits: nextHits,
      rushStamps: [...state.rushStamps.slice(-17), stamp],
      nextStampId: state.nextStampId + 1,
      phase: 'STAND_FATE',
      statusLine: state.fate.headline,
    };
  }

  return {
    ...state,
    rushHp: nextRushHp,
    rushHits: nextHits,
    rushStamps: [...state.rushStamps.slice(-17), stamp],
    nextStampId: state.nextStampId + 1,
    statusLine: `${nextHits}-HIT BEATDOWN! ${state.fate.rushToken} (${nextRushHp.toLocaleString('en-US')} HP left)`,
  };
}

export function openTuckerZipper(state: TuckerBattleState): TuckerBattleState {
  if (state.phase !== 'ZIPPER_FINISH') return state;
  const nextOpened = Math.min(state.zippersTotal, state.zippersOpened + 1);
  const done = nextOpened >= state.zippersTotal;

  return {
    ...state,
    zippersOpened: nextOpened,
    phase: done ? 'STAND_FATE' : 'ZIPPER_FINISH',
    statusLine: done
      ? 'ARRIVEDERCI!! Shou Tucker split completely into pieces!'
      : `Zipper ${nextOpened}/${state.zippersTotal} ripped open! Keep unzipping!`,
  };
}
