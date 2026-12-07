import {
  ANNEX_ENEMIES,
  CJ_KURWA_MOVES,
  PokemonMove,
  RETRO_CHARACTERS,
  RetroCharacterId,
} from './retroCharacters';

export type PokemonBattlePhase =
  | 'intro_flash'
  | 'capsule_throw'
  | 'command'
  | 'enemy_turn'
  | 'victory'
  | 'defeat'
  | 'escaped';

export interface PokemonFighterState {
  charId: RetroCharacterId;
  hp: number;
  maxHp: number;
  guardThisTurn: boolean;
}

export interface PokemonBattleState {
  phase: PokemonBattlePhase;
  triggerLabel: string;
  party: Record<RetroCharacterId, PokemonFighterState>;
  unlockedIds: RetroCharacterId[];
  activeCharacterId: RetroCharacterId;
  activeMoves: [PokemonMove, PokemonMove, PokemonMove, PokemonMove];
  enemyId: string;
  enemyName: string;
  enemyLevel: number;
  enemyTitle: string;
  enemySpriteKey: 'retroAnnexEnemy' | 'drBowserDoc';
  enemyHp: number;
  enemyMaxHp: number;
  enemyMoveIndex: number;
  kurwaUsedThisBattle: boolean;
  playerImmortalThisRound: boolean;
  turnCount: number;
  lastBanner: string;
  logs: string[];
}

export function createPokemonBattleState(
  unlockedInput: RetroCharacterId[],
  enemyIdx = 0,
  triggerLabel = 'ALERT! Annex Patrol spotted Julia!'
): PokemonBattleState {
  const unlockedIds: RetroCharacterId[] =
    unlockedInput.length > 0 ? [...unlockedInput] : ['mario_nes'];
  const enemy = ANNEX_ENEMIES[enemyIdx % ANNEX_ENEMIES.length];

  const party = {} as Record<RetroCharacterId, PokemonFighterState>;
  for (const id of Object.keys(RETRO_CHARACTERS) as RetroCharacterId[]) {
    const def = RETRO_CHARACTERS[id];
    party[id] = {
      charId: id,
      hp: def.maxHp,
      maxHp: def.maxHp,
      guardThisTurn: false,
    };
  }

  // Prefer the newest/strongest non-Mario or first unlocked lead
  const activeCharacterId = unlockedIds[unlockedIds.length - 1] ?? 'mario_nes';
  const activeDef = RETRO_CHARACTERS[activeCharacterId];

  return {
    phase: 'intro_flash',
    triggerLabel,
    party,
    unlockedIds,
    activeCharacterId,
    activeMoves: [...activeDef.moves] as [
      PokemonMove,
      PokemonMove,
      PokemonMove,
      PokemonMove,
    ],
    enemyId: enemy.id,
    enemyName: enemy.name,
    enemyLevel: enemy.level,
    enemyTitle: enemy.title,
    enemySpriteKey: enemy.spriteKey,
    enemyHp: enemy.maxHp,
    enemyMaxHp: enemy.maxHp,
    enemyMoveIndex: 0,
    kurwaUsedThisBattle: false,
    playerImmortalThisRound: false,
    turnCount: 1,
    lastBanner: triggerLabel,
    logs: [triggerLabel, `Go! ${activeDef.name} (${activeDef.consoleName})!`],
  };
}

export function advancePokemonIntro(state: PokemonBattleState): PokemonBattleState {
  if (state.phase === 'intro_flash') {
    const def = RETRO_CHARACTERS[state.activeCharacterId];
    return {
      ...state,
      phase: 'capsule_throw',
      lastBanner: `Julia threw the ${def.consoleName} disc!`,
    };
  }
  if (state.phase === 'capsule_throw') {
    const def = RETRO_CHARACTERS[state.activeCharacterId];
    return {
      ...state,
      phase: 'command',
      lastBanner: def.summonLine,
    };
  }
  return state;
}

export function activateCjKurwaCheat(
  state: PokemonBattleState
): {
  state: PokemonBattleState;
  activated: boolean;
  blockedByBowser?: boolean;
  bowserQuote?: string;
} {
  if (state.activeCharacterId !== 'cj_ps2' || state.phase !== 'command') {
    return { state, activated: false };
  }

  if (state.enemyId === 'dr_bowser') {
    const bowserQuote =
      'GWAHAHA!! Nice try with "kurwa", kid! Cheat codes do NOT work against Dr. Bowser — fight me fair with CJ’s normal moves!';
    return {
      activated: false,
      blockedByBowser: true,
      bowserQuote,
      state: {
        ...state,
        playerImmortalThisRound: false,
        activeMoves: [...RETRO_CHARACTERS.cj_ps2.moves] as [
          PokemonMove,
          PokemonMove,
          PokemonMove,
          PokemonMove,
        ],
        lastBanner: `DR. BOWSER: "${bowserQuote}"`,
        logs: [`Dr. Bowser: "${bowserQuote}"`, ...state.logs].slice(0, 6),
      },
    };
  }

  if (state.kurwaUsedThisBattle) {
    return { state, activated: false };
  }

  return {
    activated: true,
    state: {
      ...state,
      kurwaUsedThisBattle: true,
      playerImmortalThisRound: true,
      activeMoves: [...CJ_KURWA_MOVES] as [
        PokemonMove,
        PokemonMove,
        PokemonMove,
        PokemonMove,
      ],
      lastBanner:
        'CHEAT ACTIVATED: KURWA! CJ IS IMMORTAL FOR THIS ENTIRE BATTLE!',
      logs: [
        'CHEAT CODE [KURWA] ENTERED! CJ gained God-Mode moves & Immortality for the entire battle (returns to normal moves afterward)!',
        ...state.logs,
      ].slice(0, 6),
    },
  };
}

export function switchPokemonFighter(
  state: PokemonBattleState,
  newCharId: RetroCharacterId
): PokemonBattleState {
  if (
    state.phase !== 'command' ||
    newCharId === state.activeCharacterId ||
    !state.unlockedIds.includes(newCharId) ||
    state.party[newCharId].hp <= 0
  ) {
    return state;
  }

  const def = RETRO_CHARACTERS[newCharId];
  const keepKurwaForCj =
    newCharId === 'cj_ps2' &&
    state.kurwaUsedThisBattle &&
    state.enemyId !== 'dr_bowser';

  return {
    ...state,
    phase: 'capsule_throw',
    activeCharacterId: newCharId,
    activeMoves: keepKurwaForCj
      ? ([...CJ_KURWA_MOVES] as [
          PokemonMove,
          PokemonMove,
          PokemonMove,
          PokemonMove,
        ])
      : ([...def.moves] as [
          PokemonMove,
          PokemonMove,
          PokemonMove,
          PokemonMove,
        ]),
    playerImmortalThisRound: keepKurwaForCj,
    lastBanner: `Come back! Go, ${def.name} (${def.consoleName})!`,
    logs: [`Julia switched to ${def.name} (${def.gameTitle})!`, ...state.logs].slice(
      0,
      6
    ),
  };
}

export function executePokemonMove(
  state: PokemonBattleState,
  moveIdx: number,
  rng: () => number = Math.random
): PokemonBattleState {
  if (state.phase !== 'command') return state;
  const move = state.activeMoves[moveIdx];
  if (!move) return state;

  const charDef = RETRO_CHARACTERS[state.activeCharacterId];
  const currentFighter = state.party[state.activeCharacterId];
  const hitRoll = rng() * 100;

  if (hitRoll > move.accuracy) {
    return {
      ...state,
      phase: 'enemy_turn',
      lastBanner: `${charDef.name} used ${move.name}... but missed!`,
      logs: [`${charDef.name}'s ${move.name} missed!`, ...state.logs].slice(0, 6),
    };
  }

  let nextHp = currentFighter.hp;
  let nextEnemyHp = state.enemyHp;
  const logs = [...state.logs];

  if (move.healAmount && move.healAmount > 0) {
    nextHp = Math.min(currentFighter.maxHp, currentFighter.hp + move.healAmount);
    logs.unshift(`${charDef.name} restored +${nextHp - currentFighter.hp} HP!`);
  }

  if (move.power > 0) {
    const enemyDef =
      ANNEX_ENEMIES.find((e) => e.id === state.enemyId) ?? ANNEX_ENEMIES[0];
    const statMult = 0.56 + charDef.attackStat / 95;
    const armorFactor = move.bypassDefense ? 1 : (enemyDef.defenseFactor ?? 0.72);
    const variance = 0.94 + rng() * 0.12;
    const rawDamage = Math.max(
      8,
      Math.round(move.power * statMult * armorFactor * variance)
    );
    nextEnemyHp = Math.max(0, state.enemyHp - rawDamage);
    logs.unshift(
      `${charDef.name} used ${move.name} for ${rawDamage} DMG!`
    );
  }

  const nextParty = {
    ...state.party,
    [state.activeCharacterId]: {
      ...currentFighter,
      hp: nextHp,
      guardThisTurn: Boolean(move.guardThisTurn),
    },
  };

  if (nextEnemyHp <= 0) {
    const endedCheat = state.activeCharacterId === 'cj_ps2' && state.kurwaUsedThisBattle;
    return {
      ...state,
      phase: 'victory',
      party: nextParty,
      enemyHp: 0,
      playerImmortalThisRound: false,
      activeMoves: endedCheat
        ? ([...RETRO_CHARACTERS.cj_ps2.moves] as [
            PokemonMove,
            PokemonMove,
            PokemonMove,
            PokemonMove,
          ])
        : state.activeMoves,
      lastBanner: endedCheat
        ? `${state.enemyName} fainted! Cheat ended — CJ returned to his normal moves!`
        : `${state.enemyName} fainted! ${charDef.name} wins!`,
      logs: [`VICTORY! ${state.enemyName} fainted!`, ...logs].slice(0, 6),
    };
  }

  return {
    ...state,
    phase: 'enemy_turn',
    party: nextParty,
    enemyHp: nextEnemyHp,
    lastBanner: `${charDef.name} used ${move.name}!`,
    logs: logs.slice(0, 6),
  };
}

export function executePokemonEnemyTurn(
  state: PokemonBattleState,
  rng: () => number = Math.random
): PokemonBattleState {
  if (state.phase !== 'enemy_turn') return state;

  const enemyDef =
    ANNEX_ENEMIES.find((e) => e.id === state.enemyId) ?? ANNEX_ENEMIES[0];
  const move = enemyDef.moves[state.enemyMoveIndex % enemyDef.moves.length];
  const activeId = state.activeCharacterId;
  const fighter = state.party[activeId];
  const charDef = RETRO_CHARACTERS[activeId];

  // KURWA cheat stays active for the ENTIRE battle (unless against Dr. Bowser)
  const shouldKeepKurwa =
    activeId === 'cj_ps2' &&
    state.playerImmortalThisRound &&
    state.enemyId !== 'dr_bowser';

  if (shouldKeepKurwa) {
    return {
      ...state,
      phase: 'command',
      activeMoves: state.activeMoves,
      playerImmortalThisRound: true,
      enemyMoveIndex: state.enemyMoveIndex + 1,
      turnCount: state.turnCount + 1,
      party: {
        ...state.party,
        [activeId]: { ...fighter, guardThisTurn: false },
      },
      lastBanner: `IMMORTAL! ${charDef.name} took 0 DMG from ${move.name}!`,
      logs: [
        `${state.enemyName} used ${move.name} — IMMORTAL KURWA SHIELD BLOCKED ALL DAMAGE (0 DMG)!`,
        ...state.logs,
      ].slice(0, 6),
    };
  }

  // Fallback safeguard: revert CJ moves if cheat expired or disallowed
  const normalizedMoves =
    activeId === 'cj_ps2' && state.playerImmortalThisRound
      ? ([...RETRO_CHARACTERS.cj_ps2.moves] as [
          PokemonMove,
          PokemonMove,
          PokemonMove,
          PokemonMove,
        ])
      : state.activeMoves;

  const variance = 0.9 + rng() * 0.2;
  let dmg = Math.round(move.power * variance);
  if (fighter.guardThisTurn) {
    dmg = Math.max(4, Math.round(dmg * 0.5));
  }

  const nextHp = Math.max(0, fighter.hp - dmg);
  const nextParty = {
    ...state.party,
    [activeId]: {
      ...fighter,
      hp: nextHp,
      guardThisTurn: false,
    },
  };

  if (nextHp <= 0) {
    // Check if Julia still has another healthy retro fighter in party!
    const fallback = state.unlockedIds.find(
      (id) => id !== activeId && nextParty[id].hp > 0
    );
    if (fallback) {
      const nextDef = RETRO_CHARACTERS[fallback];
      return {
        ...state,
        phase: 'capsule_throw',
        party: nextParty,
        activeCharacterId: fallback,
        activeMoves: [...nextDef.moves] as [
          PokemonMove,
          PokemonMove,
          PokemonMove,
          PokemonMove,
        ],
        enemyMoveIndex: state.enemyMoveIndex + 1,
        turnCount: state.turnCount + 1,
        lastBanner: `${charDef.name} fainted! Julia throws ${nextDef.name}!`,
        logs: [
          `${state.enemyName} hit ${charDef.name} for ${dmg} DMG — KO! Switching to ${nextDef.name}!`,
          ...state.logs,
        ].slice(0, 6),
      };
    }

    return {
      ...state,
      phase: 'defeat',
      party: nextParty,
      enemyMoveIndex: state.enemyMoveIndex + 1,
      lastBanner: `All retro fighters fainted! Blacked out...`,
      logs: [`${charDef.name} took ${dmg} DMG and fainted!`, ...state.logs].slice(
        0,
        6
      ),
    };
  }

  return {
    ...state,
    phase: 'command',
    activeMoves: normalizedMoves,
    playerImmortalThisRound: false,
    party: nextParty,
    enemyMoveIndex: state.enemyMoveIndex + 1,
    turnCount: state.turnCount + 1,
    lastBanner: `${state.enemyName} used ${move.name} (${dmg} DMG)!`,
    logs: [`${state.enemyName} used ${move.name} for ${dmg} DMG!`, ...state.logs].slice(
      0,
      6
    ),
  };
}
