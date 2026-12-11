import { useEffect, useState } from 'react';
import { Cake, Clock, Flag, Gamepad2, Lock, Music, Pill, Sparkles, Swords, Trophy, X, Zap } from 'lucide-react';
import { playUiTick } from '../game/audio';
import { DrBowserRecord, loadDrBowserRecord } from '../game/drBowserEngine';
import { formatBigCash } from '../game/electronicsTycoonEngine';
import {
  ALL_RHYTHM_TRACK_IDS,
  getRhythmTrackMeta,
  RhythmTrackId,
} from '../game/ilVentoDoro';
import { RetroCharacterId } from '../game/retroCharacters';
import { ITS_GOING_DOWN_PRICE } from '../game/tycoonShopEngine';
import { StandId } from '../game/types';

export type ArcadeGameId =
  | 'HORSE_RACE'
  | 'PIANO_RHYTHM'
  | 'FOREMAN_FIGHT'
  | 'DR_BOWSER_PUZZLE'
  | 'BOWSER_KART_CHASE'
  | 'WARIOWARE_MEDLEY'
  | 'TUCKER_BATTLE'
  | 'BIRTHDAY_BAKERY';

interface ArcadeReplayModalProps {
  unlockedRetroChars?: RetroCharacterId[];
  isJohnnyKartUnlocked?: boolean;
  unlockedRhythmTracks?: RhythmTrackId[];
  onOpenShop?: () => void;
  onLaunchMinigame: (
    id: ArcadeGameId,
    trackId?: RhythmTrackId,
    standId?: StandId
  ) => void;
  onClose: () => void;
}

const ARCADE_LIST: Array<{
  id: ArcadeGameId;
  title: string;
  genre: string;
  desc: string;
  accent: string;
  icon: typeof Gamepad2;
}> = [
  {
    id: 'BIRTHDAY_BAKERY',
    title: '20th Birthday Bakery',
    genre: 'Cooking Mama × Overcooked',
    desc: 'Whisk, golden-bake, frost with "20" candles, and precision-slice Julia’s birthday cake.',
    accent: '#fb7185',
    icon: Cake,
  },
  {
    id: 'WARIOWARE_MEDLEY',
    title: 'Wario-House Chaos Medley',
    genre: '5-Second Microgames',
    desc: 'Rapid-fire 5-second microgames: dodge needles, pet Chocobos, catch Steel Balls, strike JoJo poses.',
    accent: '#fde047',
    icon: Zap,
  },
  {
    id: 'HORSE_RACE',
    title: 'Steel Ball Run Horse Race',
    genre: '3-Lane Equestrian Dash',
    desc: 'Gallop across America collecting all 7 Saint’s Corpse fragments at full speed.',
    accent: '#2dd4bf',
    icon: Trophy,
  },
  {
    id: 'PIANO_RHYTHM',
    title: 'Guitar Hero · Rhythm Vault',
    genre: 'Rhythm Note Highway',
    desc: 'Shred 4-lane rhythms to Il Vento d’Oro, Dance With Steel Ball Run, or Persona 3 Reload: It’s Going Down Now!',
    accent: '#f59e0b',
    icon: Music,
  },
  {
    id: 'FOREMAN_FIGHT',
    title: 'Foreman Fighter Arena',
    genre: '2D Arcade Fighter',
    desc: 'Street Fighter showdown in the Sentai Dojo. Clear the story to unlock Classic Stands — or with the Steel Ball for all 12!',
    accent: '#e11d48',
    icon: Swords,
  },
  {
    id: 'DR_BOWSER_PUZZLE',
    title: 'Dr. Bowser Pill Clash',
    genre: 'Endless Falling Capsule Arcade',
    desc: 'Wipe out every monster in the bottle to clear each phase! Endless progressive phases until overflow — saves your max phase.',
    accent: '#38bdf8',
    icon: Pill,
  },
  {
    id: 'BOWSER_KART_CHASE',
    title: 'Mt. Differential 3D Kart',
    genre: '3D Arcade Kart GP',
    desc: 'Race Julia & Dr. House against Dr. Bowser’s medical ambulance — plus unlockable drivers CJ & Big Smoke, Sonic & Tails, and Johnny & Gyro (Wheelchair + Steel Ball)!',
    accent: '#4ade80',
    icon: Flag,
  },
  {
    id: 'TUCKER_BATTLE',
    title: 'Shou Tucker · THE WORLD',
    genre: 'Undertale Sans-Style Boss',
    desc: 'Dodge stopped-time knife gaps, Blue Soul scalpels, and Alchemy Blasters—then unleash a long Stand beatdown with unique Stand fates!',
    accent: '#facc15',
    icon: Clock,
  },
];

const TUCKER_ARCADE_STANDS: Array<{ id: StandId; label: string }> = [
  { id: 'sticky_fingers', label: 'Sticky Fingers (Zippers)' },
  { id: 'gold_experience_requiem', label: 'GER (Infinite Death)' },
  { id: 'tusk_act_4', label: 'Tusk Act 4 (Infinite Spin)' },
  { id: 'star_platinum', label: 'Star Platinum (ORA!)' },
];

export function ArcadeReplayModal({
  unlockedRetroChars = [],
  isJohnnyKartUnlocked = false,
  unlockedRhythmTracks = ['il_vento', 'dance_sbr'],
  onOpenShop,
  onLaunchMinigame,
  onClose,
}: ArcadeReplayModalProps) {
  const [bowserRecord] = useState<DrBowserRecord>(() => loadDrBowserRecord());
  const cjUnlocked = unlockedRetroChars.includes('cj_ps2');
  const sonicUnlocked = unlockedRetroChars.includes('sonic_md');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="arcade-replay-title"
      data-testid="arcade-replay-modal"
      className="fixed inset-0 z-50 bg-[#07080d]/92 flex justify-center p-4 overflow-y-auto"
    >
      <div className="relative my-auto w-full max-w-4xl bg-[#131722] border-2 border-[#f59e0b] shadow-[10px_10px_0px_#e11d48] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#e11d48] border border-[#f8f6f0] flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-[#f8f6f0]" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#f59e0b]">
                Post-Clear Bonus · Replay Any Time
              </p>
              <h2
                id="arcade-replay-title"
                className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]"
              >
                Minigame Arcade Shelf
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onClose();
            }}
            aria-label="Close Arcade"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e2433] hover:bg-[#283044] border border-[#475569] font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ARCADE_LIST.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="p-4 bg-[#0d1018] border border-[#334155] flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: item.accent }}
                    >
                      {item.genre}
                    </span>
                    <Icon className="w-4 h-4" style={{ color: item.accent }} />
                  </div>
                  <h3 className="font-display text-2xl font-bold uppercase text-[#f8f6f0]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    {item.desc}
                  </p>
                  {item.id === 'DR_BOWSER_PUZZLE' && (
                    <div
                      data-testid="arcade-bowser-record"
                      className="mt-2 inline-flex flex-wrap items-center gap-2 px-2.5 py-1 bg-[#141720] border border-[#38bdf8]/60 font-mono text-[11px] text-[#38bdf8]"
                    >
                      <span className="font-bold">
                        {bowserRecord.maxPhase > 0
                          ? `MAX PHASE: LV. ${bowserRecord.maxPhase}`
                          : 'MAX PHASE: NOT PLAYED'}
                      </span>
                      {bowserRecord.bestScore > 0 && (
                        <span className="text-[#fde047]">
                          · BEST SCORE: {bowserRecord.bestScore}
                        </span>
                      )}
                    </div>
                  )}
                  {item.id === 'BOWSER_KART_CHASE' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <div
                        data-testid="arcade-kart-cj-status"
                        className={`inline-flex flex-wrap items-center gap-2 px-2.5 py-1 bg-[#141720] border font-mono text-[11px] ${
                          cjUnlocked
                            ? 'border-[#4ade80]/70 text-[#4ade80]'
                            : 'border-[#64748b]/70 text-[#94a3b8]'
                        }`}
                      >
                        <span className="font-bold">
                          {cjUnlocked
                            ? 'CJ UNLOCKED · GROVE LOWRIDER READY'
                            : 'CJ LOCKED · Collect GTA: SA PS2 DVD in Hospital Annex'}
                        </span>
                      </div>
                      <div
                        data-testid="arcade-kart-sonic-status"
                        className={`inline-flex flex-wrap items-center gap-2 px-2.5 py-1 bg-[#141720] border font-mono text-[11px] ${
                          sonicUnlocked
                            ? 'border-[#60a5fa]/70 text-[#60a5fa]'
                            : 'border-[#64748b]/70 text-[#94a3b8]'
                        }`}
                      >
                        <span className="font-bold">
                          {sonicUnlocked
                            ? 'SONIC & TAILS UNLOCKED · SPEED STAR READY'
                            : 'SONIC & TAILS LOCKED · Find Mega Drive Cartridge in Annex'}
                        </span>
                      </div>
                      <div
                        data-testid="arcade-kart-johnny-status"
                        className={`inline-flex flex-wrap items-center gap-2 px-2.5 py-1 bg-[#141720] border font-mono text-[11px] ${
                          isJohnnyKartUnlocked
                            ? 'border-[#38bdf8]/70 text-[#38bdf8]'
                            : 'border-[#64748b]/70 text-[#94a3b8]'
                        }`}
                      >
                        <span className="font-bold">
                          {isJohnnyKartUnlocked
                            ? 'JOHNNY & GYRO UNLOCKED · STEEL BALL READY'
                            : 'JOHNNY & GYRO LOCKED · Clear the game with the Steel Ball'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {item.id === 'PIANO_RHYTHM' ? (
                  <div className="flex flex-col gap-1.5">
                    {ALL_RHYTHM_TRACK_IDS.map((trackId) => {
                      const track = getRhythmTrackMeta(trackId);
                      const isLocked =
                        trackId === 'its_going_down' &&
                        !unlockedRhythmTracks.includes('its_going_down');

                      if (isLocked) {
                        return (
                          <button
                            key={trackId}
                            type="button"
                            data-testid={`arcade-locked-rhythm-${trackId}`}
                            disabled={!onOpenShop}
                            onClick={() => {
                              if (!onOpenShop) return;
                              playUiTick();
                              onOpenShop();
                            }}
                            className={`inline-flex items-center justify-between gap-2 px-3 py-2 bg-[#10131c] border border-[#475569] text-[#94a3b8] transition-colors text-left ${
                              onOpenShop
                                ? 'hover:border-[#f59e0b] hover:text-[#fde047] cursor-pointer'
                                : 'opacity-75 cursor-not-allowed'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider">
                              <Lock className="w-3.5 h-3.5 text-[#fb7185] shrink-0" />
                              <span>{track.title}</span>
                            </span>
                            <span className="font-mono text-[10px] uppercase text-[#fde047] tabular-nums shrink-0 whitespace-nowrap">
                              LOCKED · BUY ({formatBigCash(ITS_GOING_DOWN_PRICE)})
                            </span>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={trackId}
                          type="button"
                          data-testid={`arcade-play-rhythm-${trackId}`}
                          onClick={() => {
                            playUiTick();
                            onLaunchMinigame('PIANO_RHYTHM', trackId);
                          }}
                          className="inline-flex items-center justify-between gap-2 px-3 py-2 bg-[#1e2433] hover:bg-[#e11d48] border border-[#f59e0b]/70 text-[#f8f6f0] transition-colors cursor-pointer text-left"
                        >
                          <span className="inline-flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider">
                            <Music className="w-3.5 h-3.5 text-[#fde047] shrink-0" />
                            <span>{track.title}</span>
                          </span>
                          <span className="font-mono text-[10px] uppercase text-[#fde047] shrink-0">
                            {track.bpm} BPM
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : item.id === 'TUCKER_BATTLE' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {TUCKER_ARCADE_STANDS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`arcade-play-tucker-${preset.id}`}
                        onClick={() => {
                          playUiTick();
                          onLaunchMinigame('TUCKER_BATTLE', undefined, preset.id);
                        }}
                        className="inline-flex items-center justify-between gap-1.5 px-2.5 py-2 bg-[#1e2433] hover:bg-[#e11d48] border border-[#facc15]/70 text-[#f8f6f0] transition-colors cursor-pointer text-left"
                      >
                        <span className="font-display text-sm font-bold uppercase tracking-wider truncate">
                          {preset.label}
                        </span>
                        <Clock className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid={`arcade-play-${item.id}`}
                    onClick={() => {
                      playUiTick();
                      onLaunchMinigame(item.id);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#1e2433] hover:bg-[#e11d48] border border-[#f59e0b]/70 text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#fde047]" />
                    <span>Play Minigame</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
