import {
  DRAWABLE_STANDS,
  getStandDefinition,
  SBR_DRAWABLE_STANDS,
} from './combatEngine';
import { StandDefinition, StandId } from './types';

export type FighterRosterUnlockTier = 'none' | 'classic_6' | 'all_12';

export const FIGHTER_ROSTER_UNLOCK_KEY = 'larpersona_fighter_unlock_tier_v1';

export interface FighterRosterSlot {
  stand: StandDefinition;
  isSbr: boolean;
  unlocked: boolean;
  isCurrentRunStand: boolean;
  moveProfile: StandMoveProfile;
  lockHint: string;
}

export const FIGHT_ARENA_WIDTH = 900;
export const FIGHT_ARENA_HEIGHT = 440;
export const FIGHT_GROUND_Y = 368;

export type FighterRoundMode = 'julia_vs_foreman' | 'kaiju_house_vs_foreman';
export type FighterActionKind =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'guard'
  | 'light'
  | 'special'
  | 'steel_ball'
  | 'super'
  | 'hitstun';

export interface StandMoveProfile {
  standName: string;
  accentColor: string;
  lightName: string;
  specialName: string;
  specialMode: 'projectile' | 'rush';
  superName: string;
  battleCry: string;
}

export interface FighterActor {
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  superMeter: number; // 0..100
  action: FighterActionKind;
  actionTimer: number;
  cooldownTimer: number;
  hasHitCurrentSwing: boolean;
  isGiant: boolean;
}

export interface FighterProjectile {
  id: number;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  label: string;
  kind: 'stand_beam' | 'steel_ball' | 'lupus_wave' | 'kaiju_beam';
  lifeSec: number;
}

export interface FighterCallout {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  lifeSec: number;
}

export interface FighterInput {
  left: boolean;
  right: boolean;
  up: boolean;
  guard: boolean;
  light: boolean;
  special: boolean;
  steelBall: boolean;
  superMove: boolean;
}

export interface FighterEvents {
  playerHit: boolean;
  enemyHit: boolean;
  specialFired: boolean;
  superFired: boolean;
  steelBallThrown: boolean;
}

export interface FighterState {
  round: FighterRoundMode;
  standId: StandId;
  hasSteelBall: boolean;
  moveProfile: StandMoveProfile;
  phase: 'fighting' | 'round1_ko' | 'kaiju_victory' | 'defeat';
  elapsedSec: number;
  shakeTimer: number;
  superFlashTimer: number;
  player: FighterActor;
  enemy: FighterActor;
  projectiles: FighterProjectile[];
  callouts: FighterCallout[];
  nextEntityId: number;
  aiDecisionTimer: number;
  lastBanner: string;
}

export function getStandFighterMoves(standId: StandId): StandMoveProfile {
  const def = getStandDefinition(standId);
  switch (standId) {
    case 'star_platinum':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Star Jab',
        specialName: 'Star Finger Rush',
        specialMode: 'rush',
        superName: 'STAR PLATINUM: THE WORLD!',
        battleCry: 'ORA ORA ORA!',
      };
    case 'magicians_red':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Talon Kick',
        specialName: 'Crossfire Hurricane',
        specialMode: 'projectile',
        superName: 'RED BIND INFERNO!',
        battleCry: 'CROSSFIRE!!',
      };
    case 'crazy_diamond':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Dora Hook',
        specialName: 'Restoration Upper',
        specialMode: 'rush',
        superName: 'DORARARA BARRAGE!',
        battleCry: 'DORARARA!',
      };
    case 'gold_experience':
    case 'gold_experience_requiem':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Life Strike',
        specialName: 'Golden Scorpion Beam',
        specialMode: 'projectile',
        superName:
          standId === 'gold_experience_requiem'
            ? 'RETURN TO ZERO!'
            : 'MUDA OVERDRIVE!',
        battleCry: 'MUDA MUDA MUDA!',
      };
    case 'sticky_fingers':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Zipper Jab',
        specialName: 'Zipper Lunge',
        specialMode: 'rush',
        superName: 'ARI ARI ARRIVEDERCI!',
        battleCry: 'ARRIVEDERCI!',
      };
    case 'silver_chariot':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Rapier Flick',
        specialName: 'Armor-Off Thrust',
        specialMode: 'rush',
        superName: 'SHOOTING STAR RAPIER!',
        battleCry: 'HORA HORA!',
      };
    case 'tusk':
    case 'tusk_act_4':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Spin Palm',
        specialName: 'Nail Bullet Volley',
        specialMode: 'projectile',
        superName:
          standId === 'tusk_act_4'
            ? 'ACT 4: INFINITE ROTATION!'
            : 'GOLDEN NAIL BARRAGE!',
        battleCry: 'CHUMIMIN!!',
      };
    case 'ball_breaker':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Gyro Chop',
        specialName: 'Super Spin Sphere',
        specialMode: 'projectile',
        superName: 'BALL BREAKER FINALE!',
        battleCry: 'NYO-HO!!',
      };
    case 'd4c':
    case 'd4c_love_train':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Flag Strike',
        specialName: 'Dimension Wave',
        specialMode: 'projectile',
        superName:
          standId === 'd4c_love_train'
            ? 'LOVE TRAIN LIGHT BARRIER!'
            : 'DIRTY DEEDS FINISHER!',
        battleCry: 'DOJYAAN~!!',
      };
    case 'scary_monsters':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Raptor Slash',
        specialName: 'Dino Pounce',
        specialMode: 'rush',
        superName: 'CRETACEOUS STAMPEDE!',
        battleCry: 'USHAAAA!!',
      };
    case 'mandom':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Duelist Shot',
        specialName: '6-Second Flash',
        specialMode: 'projectile',
        superName: 'TRUE MAN’S WORLD!',
        battleCry: 'REWIND!!',
      };
    case 'the_world_sbr':
      return {
        standName: def.name,
        accentColor: def.accentColor,
        lightName: 'Diego Slash',
        specialName: 'Time-Stop Knives',
        specialMode: 'projectile',
        superName: 'HIGH VOLTAGE ROAD ROLLER!',
        battleCry: 'WRYYYY!!',
      };
  }
}

export function createFighterState(
  round: FighterRoundMode,
  standId: StandId,
  hasSteelBall: boolean
): FighterState {
  const moveProfile = getStandFighterMoves(standId);
  const isKaiju = round === 'kaiju_house_vs_foreman';

  return {
    round,
    standId,
    hasSteelBall,
    moveProfile,
    phase: 'fighting',
    elapsedSec: 0,
    shakeTimer: 0,
    superFlashTimer: 0,
    player: {
      name: isKaiju
        ? hasSteelBall
          ? 'GIANT JOHNNY HOUSE'
          : 'GIANT DR. HOUSE'
        : `JULIA (${moveProfile.standName})`,
      x: 210,
      y: FIGHT_GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: isKaiju ? 240 : 180,
      maxHp: isKaiju ? 240 : 180,
      superMeter: isKaiju ? 40 : 30,
      action: 'idle',
      actionTimer: 0,
      cooldownTimer: 0,
      hasHitCurrentSwing: false,
      isGiant: isKaiju,
    },
    enemy: {
      name: isKaiju ? 'GIANT FOREMAN' : 'DR. ERIC FOREMAN',
      x: 690,
      y: FIGHT_GROUND_Y,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: isKaiju ? 260 : 180,
      maxHp: isKaiju ? 260 : 180,
      superMeter: 0,
      action: 'idle',
      actionTimer: 0,
      cooldownTimer: 0,
      hasHitCurrentSwing: false,
      isGiant: isKaiju,
    },
    projectiles: [],
    callouts: [],
    nextEntityId: 1,
    aiDecisionTimer: 0.45,
    lastBanner: isKaiju
      ? 'SENTAI KAIJU SHOWDOWN! GIANT HOUSE VS GIANT FOREMAN!'
      : `ROUND 1! JULIA (${moveProfile.standName}) VS FOREMAN!`,
  };
}

function addCallout(
  state: FighterState,
  text: string,
  x: number,
  y: number,
  color: string
): void {
  state.callouts.push({
    id: state.nextEntityId++,
    text,
    x,
    y,
    color,
    lifeSec: 0.85,
  });
}

function applyDamage(
  state: FighterState,
  attacker: 'player' | 'enemy',
  rawDamage: number,
  knockbackDir: number,
  calloutLabel: string,
  calloutColor: string,
  events: FighterEvents
): void {
  const target = attacker === 'player' ? state.enemy : state.player;
  const source = attacker === 'player' ? state.player : state.enemy;
  const isBlocked =
    target.action === 'guard' && target.y >= FIGHT_GROUND_Y - 4;
  const finalDamage = isBlocked
    ? Math.max(3, Math.round(rawDamage * 0.25))
    : rawDamage;

  target.hp = Math.max(0, target.hp - finalDamage);
  target.vx = knockbackDir * (isBlocked ? 110 : 230);
  if (!isBlocked) {
    target.action = 'hitstun';
    target.actionTimer = 0.24;
  }

  source.superMeter = Math.min(100, source.superMeter + (isBlocked ? 10 : 20));
  target.superMeter = Math.min(100, target.superMeter + 10);
  state.shakeTimer = Math.max(state.shakeTimer, isBlocked ? 0.1 : 0.22);

  addCallout(
    state,
    isBlocked ? `BLOCK! -${finalDamage}` : `${calloutLabel} -${finalDamage}`,
    target.x,
    target.y - (target.isGiant ? 165 : 105),
    isBlocked ? '#94a3b8' : calloutColor
  );

  if (attacker === 'player') {
    events.enemyHit = true;
  } else {
    events.playerHit = true;
  }
}

export function stepFighterFrame(
  prevState: FighterState,
  input: FighterInput,
  dtRaw: number
): { state: FighterState; events: FighterEvents } {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  const events: FighterEvents = {
    playerHit: false,
    enemyHit: false,
    specialFired: false,
    superFired: false,
    steelBallThrown: false,
  };

  if (prevState.phase !== 'fighting') {
    return { state: prevState, events };
  }

  const state: FighterState = {
    ...prevState,
    elapsedSec: prevState.elapsedSec + dt,
    shakeTimer: Math.max(0, prevState.shakeTimer - dt),
    superFlashTimer: Math.max(0, prevState.superFlashTimer - dt),
    player: { ...prevState.player },
    enemy: { ...prevState.enemy },
    projectiles: prevState.projectiles.map((p) => ({ ...p })),
    callouts: prevState.callouts.map((c) => ({ ...c })),
  };

  const p = state.player;
  const e = state.enemy;
  const isKaiju = state.round === 'kaiju_house_vs_foreman';

  // Update facing toward opponent when idle/walking/guarding
  if (p.action === 'idle' || p.action === 'walk' || p.action === 'guard') {
    p.facing = e.x >= p.x ? 1 : -1;
  }
  if (e.action === 'idle' || e.action === 'walk' || e.action === 'guard') {
    e.facing = p.x >= e.x ? 1 : -1;
  }

  // Cooldowns & timers
  for (const actor of [p, e]) {
    actor.cooldownTimer = Math.max(0, actor.cooldownTimer - dt);
    if (actor.actionTimer > 0) {
      actor.actionTimer = Math.max(0, actor.actionTimer - dt);
      if (actor.actionTimer === 0) {
        actor.action = actor.y < FIGHT_GROUND_Y ? 'jump' : 'idle';
        actor.hasHitCurrentSwing = false;
      }
    }
  }

  // --- PLAYER INPUTS ---
  const canPlayerAct =
    p.action === 'idle' || p.action === 'walk' || p.action === 'jump';
  const moveSpeed = isKaiju ? 210 : 275;

  if (input.guard && p.y >= FIGHT_GROUND_Y - 2 && canPlayerAct) {
    p.action = 'guard';
    p.vx = 0;
  } else {
    if (p.action === 'guard' && !input.guard) {
      p.action = 'idle';
    }

    if (canPlayerAct && p.cooldownTimer <= 0) {
      if (input.superMove && p.superMeter >= 100) {
        p.superMeter = 0;
        p.action = 'super';
        p.actionTimer = 0.48;
        p.cooldownTimer = 0.52;
        p.hasHitCurrentSwing = false;
        p.vx = p.facing * 340;
        state.superFlashTimer = 0.65;
        state.shakeTimer = 0.35;
        events.superFired = true;
        const superLabel = isKaiju
          ? 'HOUSE-ZORD: MEGA DIAGNOSIS BEAM!'
          : state.moveProfile.superName;
        state.lastBanner = superLabel;
        addCallout(
          state,
          superLabel,
          p.x,
          p.y - (isKaiju ? 175 : 120),
          '#fde047'
        );
        if (isKaiju || state.moveProfile.specialMode === 'projectile') {
          state.projectiles.push({
            id: state.nextEntityId++,
            owner: 'player',
            x: p.x + p.facing * 52,
            y: p.y - (isKaiju ? 110 : 56),
            vx: p.facing * 640,
            vy: 0,
            radius: isKaiju ? 36 : 26,
            damage: isKaiju ? 88 : 68,
            color: '#facc15',
            label: isKaiju ? 'MEGA CANE BEAM!' : state.moveProfile.battleCry,
            kind: isKaiju ? 'kaiju_beam' : 'stand_beam',
            lifeSec: 1.5,
          });
        }
      } else if (input.steelBall && state.hasSteelBall) {
        p.action = 'steel_ball';
        p.actionTimer = 0.28;
        p.cooldownTimer = 0.46;
        p.vx = 0;
        events.steelBallThrown = true;
        state.lastBanner = isKaiju
          ? 'GIANT STEEL BALL METEOR!'
          : 'GOLDEN SPIN: STEEL BALL THROW!';
        state.projectiles.push({
          id: state.nextEntityId++,
          owner: 'player',
          x: p.x + p.facing * 44,
          y: p.y - (isKaiju ? 95 : 54),
          vx: p.facing * 530,
          vy: -40,
          radius: isKaiju ? 30 : 18,
          damage: isKaiju ? 42 : 32,
          color: '#22c55e',
          label: 'SPIN!!',
          kind: 'steel_ball',
          lifeSec: 1.8,
        });
      } else if (input.special) {
        p.action = 'special';
        p.actionTimer = 0.34;
        p.cooldownTimer = 0.48;
        p.hasHitCurrentSwing = false;
        events.specialFired = true;
        const specName = isKaiju
          ? 'MALPRACTICE LASER!'
          : state.moveProfile.specialName;
        state.lastBanner = specName;
        if (isKaiju || state.moveProfile.specialMode === 'projectile') {
          p.vx = 0;
          state.projectiles.push({
            id: state.nextEntityId++,
            owner: 'player',
            x: p.x + p.facing * 48,
            y: p.y - (isKaiju ? 105 : 56),
            vx: p.facing * 520,
            vy: 0,
            radius: isKaiju ? 24 : 18,
            damage: isKaiju ? 46 : 36,
            color: isKaiju ? '#f59e0b' : state.moveProfile.accentColor,
            label: specName,
            kind: isKaiju ? 'kaiju_beam' : 'stand_beam',
            lifeSec: 1.4,
          });
        } else {
          p.vx = p.facing * 390;
        }
      } else if (input.light) {
        p.action = 'light';
        p.actionTimer = 0.22;
        p.cooldownTimer = 0.28;
        p.hasHitCurrentSwing = false;
        p.vx = p.facing * 140;
      }
    }

    if (p.action === 'idle' || p.action === 'walk' || p.action === 'jump') {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      p.vx = dir * moveSpeed;
      if (p.y >= FIGHT_GROUND_Y - 1) {
        p.action = dir !== 0 ? 'walk' : 'idle';
        if (input.up) {
          p.vy = isKaiju ? -540 : -610;
          p.action = 'jump';
        }
      }
    }
  }

  // --- ENEMY AI (DR. FOREMAN / GIANT FOREMAN) ---
  state.aiDecisionTimer -= dt;
  const distX = Math.abs(p.x - e.x);
  const canEnemyAct =
    e.action === 'idle' || e.action === 'walk' || e.action === 'jump';

  if (canEnemyAct && e.cooldownTimer <= 0 && state.aiDecisionTimer <= 0) {
    state.aiDecisionTimer = isKaiju ? 0.55 : 0.62;
    const roll = ((Math.sin(state.elapsedSec * 19.7) + 1) / 2);

    if (e.superMeter >= 100 && distX < 360) {
      e.superMeter = 0;
      e.action = 'super';
      e.actionTimer = 0.52;
      e.cooldownTimer = 1.2;
      e.hasHitCurrentSwing = false;
      e.vx = e.facing * 240;
      state.lastBanner = isKaiju
        ? 'GIANT FOREMAN: MEGA LUPUS METEOR!!'
        : 'FOREMAN SUPER: EMERGENCY ETHICS SLAM!!';
      state.projectiles.push({
        id: state.nextEntityId++,
        owner: 'enemy',
        x: e.x + e.facing * 48,
        y: e.y - (isKaiju ? 105 : 54),
        vx: e.facing * 420,
        vy: 0,
        radius: isKaiju ? 24 : 18,
        damage: isKaiju ? 20 : 16,
        color: '#a855f7',
        label: 'LUPUS WAVE!!',
        kind: 'lupus_wave',
        lifeSec: 1.5,
      });
    } else if (distX < (isKaiju ? 145 : 105)) {
      if (roll < 0.18 && p.action === 'light') {
        e.action = 'guard';
        e.actionTimer = 0.28;
        e.vx = 0;
      } else if (roll < 0.74) {
        e.action = 'light';
        e.actionTimer = 0.26;
        e.cooldownTimer = 0.85;
        e.hasHitCurrentSwing = false;
        e.vx = e.facing * 80;
      } else {
        e.action = 'special';
        e.actionTimer = 0.38;
        e.cooldownTimer = 1.15;
        e.hasHitCurrentSwing = false;
        e.vx = e.facing * 165;
      }
    } else if (distX > 240 && roll < 0.4) {
      e.action = 'special';
      e.actionTimer = 0.36;
      e.cooldownTimer = 1.25;
      e.vx = 0;
      state.projectiles.push({
        id: state.nextEntityId++,
        owner: 'enemy',
        x: e.x + e.facing * 44,
        y: e.y - (isKaiju ? 100 : 52),
        vx: e.facing * 370,
        vy: 0,
        radius: isKaiju ? 20 : 14,
        damage: isKaiju ? 13 : 10,
        color: '#c084fc',
        label: isKaiju ? 'KAIJU LUPUS!' : 'SUBPOENA!',
        kind: 'lupus_wave',
        lifeSec: 1.6,
      });
    } else {
      e.action = 'walk';
      e.vx = e.facing * (isKaiju ? 135 : 160);
    }
  } else if (e.action === 'walk' && distX < (isKaiju ? 120 : 90)) {
    e.vx = 0;
    e.action = 'idle';
  }

  // --- PHYSICS & BOUNDS ---
  for (const actor of [p, e]) {
    actor.x += actor.vx * dt;
    actor.y += actor.vy * dt;
    if (actor.y < FIGHT_GROUND_Y) {
      actor.vy += 1550 * dt;
    }
    if (actor.y >= FIGHT_GROUND_Y) {
      actor.y = FIGHT_GROUND_Y;
      actor.vy = 0;
    }
    const margin = actor.isGiant ? 78 : 48;
    actor.x = Math.max(margin, Math.min(FIGHT_ARENA_WIDTH - margin, actor.x));
    if (
      actor.action === 'hitstun' ||
      actor.action === 'light' ||
      actor.action === 'special' ||
      actor.action === 'super'
    ) {
      actor.vx *= 0.88;
    }
  }

  // Prevent overlapping completely on ground
  const minSep = isKaiju ? 95 : 58;
  const dxCenter = e.x - p.x;
  if (
    Math.abs(dxCenter) < minSep &&
    Math.abs(e.y - p.y) < 70
  ) {
    const push = (minSep - Math.abs(dxCenter)) / 2;
    const sign = dxCenter >= 0 ? 1 : -1;
    p.x -= sign * push;
    e.x += sign * push;
  }

  // --- MELEE HITBOX CHECKS ---
  const meleeReach = isKaiju ? 155 : 112;
  if (
    (p.action === 'light' || p.action === 'special' || p.action === 'super') &&
    !p.hasHitCurrentSwing &&
    p.actionTimer < (p.action === 'light' ? 0.17 : 0.3)
  ) {
    const inFront = (e.x - p.x) * p.facing > -15;
    if (inFront && Math.abs(e.x - p.x) <= meleeReach && Math.abs(e.y - p.y) <= 95) {
      p.hasHitCurrentSwing = true;
      const dmg =
        p.action === 'super'
          ? isKaiju
            ? 88
            : 68
          : p.action === 'special'
            ? isKaiju
              ? 46
              : 36
            : isKaiju
              ? 32
              : 24;
      const label =
        p.action === 'super'
          ? state.moveProfile.battleCry
          : p.action === 'special'
            ? isKaiju
              ? 'CANE SLAM!'
              : state.moveProfile.specialName.toUpperCase()
            : isKaiju
              ? 'SMASH!'
              : 'POW!';
      applyDamage(state, 'player', dmg, p.facing, label, '#facc15', events);
    }
  }

  if (
    (e.action === 'light' || e.action === 'special' || e.action === 'super') &&
    !e.hasHitCurrentSwing &&
    e.actionTimer < 0.22
  ) {
    const inFront = (p.x - e.x) * e.facing > -15;
    if (inFront && Math.abs(p.x - e.x) <= meleeReach - 8 && Math.abs(p.y - e.y) <= 90) {
      e.hasHitCurrentSwing = true;
      const dmg = e.action === 'super' ? 20 : e.action === 'special' ? 14 : 10;
      applyDamage(
        state,
        'enemy',
        dmg,
        e.facing,
        isKaiju ? 'STOMP!' : 'OBJECTION!',
        '#fb7185',
        events
      );
    }
  }

  // --- PROJECTILES ---
  const remainingProjectiles: FighterProjectile[] = [];
  for (const proj of state.projectiles) {
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    if (proj.kind === 'steel_ball') {
      proj.vy += 420 * dt;
      if (proj.y >= FIGHT_GROUND_Y - proj.radius) {
        proj.y = FIGHT_GROUND_Y - proj.radius;
        proj.vy = -210;
      }
    }
    proj.lifeSec -= dt;

    if (
      proj.lifeSec <= 0 ||
      proj.x < -40 ||
      proj.x > FIGHT_ARENA_WIDTH + 40
    ) {
      continue;
    }

    const target = proj.owner === 'player' ? e : p;
    const hitHalfW = target.isGiant ? 56 : 34;
    const hitH = target.isGiant ? 150 : 95;
    if (
      Math.abs(proj.x - target.x) <= hitHalfW + proj.radius &&
      proj.y >= target.y - hitH &&
      proj.y <= target.y + 10
    ) {
      applyDamage(
        state,
        proj.owner,
        proj.damage,
        proj.vx >= 0 ? 1 : -1,
        proj.label,
        proj.color,
        events
      );
      continue;
    }

    remainingProjectiles.push(proj);
  }
  state.projectiles = remainingProjectiles;

  // --- CALLOUTS DECAY ---
  state.callouts = state.callouts
    .map((c) => ({ ...c, y: c.y - 26 * dt, lifeSec: c.lifeSec - dt }))
    .filter((c) => c.lifeSec > 0);

  // --- KO CHECK ---
  if (e.hp <= 0) {
    e.hp = 0;
    if (state.round === 'julia_vs_foreman') {
      state.phase = 'round1_ko';
      state.lastBanner = 'K.O.!! FOREMAN IS DEFEATED... WAIT—WHAT IS HE DOING?!';
    } else {
      state.phase = 'kaiju_victory';
      state.lastBanner =
        'SUPER SENTAI VICTORY!! GIANT HOUSE SAVES PRINCETON-PLAINSBORO!!';
    }
  } else if (p.hp <= 0) {
    p.hp = 0;
    state.phase = 'defeat';
    state.lastBanner = 'DOWN!! HIT RETRY TO JUMP BACK INTO THE RING!';
  }

  return { state, events };
}

export function mergeFighterRosterUnlockTier(
  current: FighterRosterUnlockTier,
  clearedWithSteelBall: boolean
): FighterRosterUnlockTier {
  if (current === 'all_12' || clearedWithSteelBall) {
    return 'all_12';
  }
  return 'classic_6';
}

export function loadFighterRosterUnlock(): FighterRosterUnlockTier {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'none';
  }
  try {
    const raw = window.localStorage.getItem(FIGHTER_ROSTER_UNLOCK_KEY);
    if (raw === 'classic_6' || raw === 'all_12') {
      return raw;
    }
    return 'none';
  } catch {
    return 'none';
  }
}

export function saveFighterRosterUnlock(
  clearedWithSteelBall: boolean
): FighterRosterUnlockTier {
  const current = loadFighterRosterUnlock();
  const next = mergeFighterRosterUnlockTier(current, clearedWithSteelBall);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(FIGHTER_ROSTER_UNLOCK_KEY, next);
    } catch {
      // Ignore storage quota / privacy mode errors cleanly
    }
  }
  return next;
}

export function isStandSelectUnlocked(
  tier: FighterRosterUnlockTier,
  isArcadeMode = true
): boolean {
  if (!isArcadeMode) {
    return false;
  }
  return tier === 'classic_6' || tier === 'all_12';
}

export function getFighterRosterSlots(
  tier: FighterRosterUnlockTier,
  currentRunStandId: StandId
): FighterRosterSlot[] {
  const all12: Array<{ stand: StandDefinition; isSbr: boolean }> = [
    ...DRAWABLE_STANDS.map((stand) => ({ stand, isSbr: false })),
    ...SBR_DRAWABLE_STANDS.map((stand) => ({ stand, isSbr: true })),
  ];

  const normalizedRunBase: StandId =
    currentRunStandId === 'gold_experience_requiem'
      ? 'gold_experience'
      : currentRunStandId === 'tusk_act_4'
        ? 'tusk'
        : currentRunStandId === 'd4c_love_train'
          ? 'd4c'
          : currentRunStandId;

  return all12.map(({ stand, isSbr }) => {
    const isCurrentRunStand = stand.id === normalizedRunBase;
    const unlocked =
      tier === 'all_12' ||
      (tier === 'classic_6' && !isSbr) ||
      isCurrentRunStand;

    let lockHint = 'Unlocked!';
    if (!unlocked) {
      if (isSbr) {
        lockHint =
          tier === 'classic_6'
            ? 'Clear the story WITH the Steel Ball to unlock all 6 SBR Stands!'
            : 'Clear the story WITH the Steel Ball to unlock all 12 Stands!';
      } else {
        lockHint = 'Beat the story once to unlock all 6 Classic Stands!';
      }
    }

    return {
      stand,
      isSbr,
      unlocked,
      isCurrentRunStand,
      moveProfile: getStandFighterMoves(stand.id),
      lockHint,
    };
  });
}
