export type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

export type ChapterStage =
  | 'PROLOGUE'
  | 'HOSPITAL_EXPLORE'
  | 'HOUSE_EXAM'
  | 'ARROW_CUTSCENE'
  | 'STAND_LOTTERY'
  | 'FOREMAN_TRIAL'
  | 'FOREMAN_FIGHT'
  | 'GLASS_BREACH'
  | 'HOSPITAL_EXIT_CUTSCENE'
  | 'HORSE_RACE'
  | 'BATTLE_INTRO'
  | 'BATTLE_1'
  | 'CLINIC_ANNEX'
  | 'DR_BOWSER_PUZZLE'
  | 'BOWSER_KART_CHASE'
  | 'STONE_BREACH'
  | 'WARIOWARE_MEDLEY'
  | 'TUCKER_INTRO'
  | 'TUCKER_BATTLE'
  | 'INTERMISSION'
  | 'PIANO_RHYTHM'
  | 'BOSS_INTRO'
  | 'BATTLE_2'
  | 'BIRTHDAY_BAKERY'
  | 'FINALE';

export type ElementType = 'phys' | 'elec' | 'fire' | 'almighty' | 'heal' | 'support';

export type StandId =
  | 'star_platinum'
  | 'magicians_red'
  | 'crazy_diamond'
  | 'gold_experience'
  | 'sticky_fingers'
  | 'silver_chariot'
  | 'gold_experience_requiem'
  | 'tusk'
  | 'ball_breaker'
  | 'd4c'
  | 'scary_monsters'
  | 'mandom'
  | 'the_world_sbr'
  | 'tusk_act_4'
  | 'd4c_love_train';

export type EndingId =
  | 'requiem_true'
  | 'tusk_infinite_spin'
  | 'love_train_valentine'
  | 'retro_crossover'
  | 'steel_ball_cowboy'
  | 'perfect_diagnosis'
  | 'differential_cure'
  | 'speedrun_chaos'
  | 'lupus_discharge'
  | 'emergency_discharge';

export interface SocialStats {
  charm: number;
  guts: number;
  knowledge: number;
  confidantRank: number;
}

export interface PersonaSkill {
  id: string;
  name: string;
  personaCallout: string;
  element: ElementType;
  spCost: number;
  power: number;
  description: string;
  standId: StandId;
}

export interface StandDefinition {
  id: StandId;
  name: string;
  arcana: string;
  battleCry: string;
  accentColor: string;
  specialty: string;
  unlockedByDefault: boolean;
}

export interface PlayerCombatant {
  name: string;
  title: string;
  activeStandId: StandId;
  requiemOverdrive: boolean;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  isGuarding: boolean;
  buffTurns: number;
}

export interface EnemyTelegraph {
  moveName: string;
  quote: string;
  baseDamage: number;
  isHeavy: boolean;
}

export interface EnemyCombatant {
  id: string;
  name: string;
  arcana: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  weaknesses: ElementType[];
  resistances: ElementType[];
  revealedWeaknesses: boolean;
  isDown: boolean;
  phase: 1 | 2;
  nextMove: EnemyTelegraph;
  movesPool: EnemyTelegraph[];
  phaseTwoQuote?: string;
}

export type CombatOutcome = 'ongoing' | 'victory' | 'defeat';

export interface BattleLogEntry {
  id: number;
  text: string;
  tone: 'neutral' | 'weak' | 'crit' | 'heal' | 'enemy' | 'system';
}

export interface BattleState {
  battleId: 'lupus' | 'sephiroth';
  turnNumber: number;
  actorTurn: 'player' | 'enemy';
  oneMore: boolean;
  player: PlayerCombatant;
  enemy: EnemyCombatant;
  skills: PersonaSkill[];
  outcome: CombatOutcome;
  lastBanner: string | null;
  allOutCount: number;
  damageDealtTotal: number;
  logs: BattleLogEntry[];
}

export type PortraitId =
  | 'julia'
  | 'house'
  | 'house_arrow'
  | 'lupus'
  | 'sephiroth'
  | 'shou_tucker'
  | 'none';

export interface DialogueChoice {
  id: string;
  label: string;
  statReward?: Partial<SocialStats>;
  replySpeaker: string;
  replyPortrait: PortraitId;
  replyText: string;
  rankUpLabel?: string;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  speakerRole: string;
  portrait: PortraitId;
  text: string;
  memeTag?: string;
  choices?: DialogueChoice[];
}

export interface MangaPanelBeat {
  id: string;
  page: 1 | 2;
  imageSrc: string;
  imageAlt: string;
  speaker: string;
  speechText: string;
  narration?: string;
  sfxKana: string;
  sfxMeaning: string;
  sfxColor: string;
}
