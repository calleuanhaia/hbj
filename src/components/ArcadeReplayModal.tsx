import { useEffect } from 'react';
import { Cake, Gamepad2, Music, Pill, Sparkles, Swords, Trophy, X, Zap } from 'lucide-react';
import { playUiTick } from '../game/audio';

export type ArcadeGameId =
  | 'HORSE_RACE'
  | 'PIANO_RHYTHM'
  | 'FOREMAN_FIGHT'
  | 'DR_BOWSER_PUZZLE'
  | 'WARIOWARE_MEDLEY'
  | 'BIRTHDAY_BAKERY';

interface ArcadeReplayModalProps {
  onLaunchMinigame: (id: ArcadeGameId) => void;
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
    title: 'Guitar Hero · 3:45 Piano Drop',
    genre: 'Rhythm Note Highway',
    desc: 'Shred 4-lane rhythms to Il Vento d’Oro or Dance With Steel Ball Run.',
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
    genre: 'Falling Capsule Puzzle',
    desc: 'Match 4 colored capsules inside the medical bottle to clear all malpractice viruses.',
    accent: '#38bdf8',
    icon: Pill,
  },
];

export function ArcadeReplayModal({
  onLaunchMinigame,
  onClose,
}: ArcadeReplayModalProps) {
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
                Free Play Corner · Replay Any Time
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
                </div>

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
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
