import { useEffect, useState } from 'react';
import { Award, BookHeart, BookOpen, Gamepad2, Landmark, Trophy } from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import { ACHIEVEMENTS } from '../game/achievements';
import { playUiTick } from '../game/audio';
import { ALL_ENDING_IDS } from '../game/endings';

interface TitleScreenProps {
  unlockedEndingsCount?: number;
  ficNoteUnlocked?: boolean;
  ficNoteCount?: number;
  isFicNoteOpen?: boolean;
  albumCount?: number;
  isAlbumOpen?: boolean;
  isArcadeOpen?: boolean;
  isMuseumOpen?: boolean;
  isEndingsOpen?: boolean;
  achievementsCount?: number;
  achievementsTotal?: number;
  isAchievementsOpen?: boolean;
  onOpenFicNote?: () => void;
  onOpenAlbum?: () => void;
  onOpenArcade?: () => void;
  onOpenMuseum?: () => void;
  onOpenEndings?: () => void;
  onOpenAchievements?: () => void;
  onStart: () => void;
}

export function TitleScreen({
  unlockedEndingsCount = 0,
  ficNoteUnlocked = false,
  ficNoteCount = 0,
  isFicNoteOpen = false,
  albumCount = 0,
  isAlbumOpen = false,
  isArcadeOpen = false,
  isMuseumOpen = false,
  isEndingsOpen = false,
  achievementsCount = 0,
  achievementsTotal = ACHIEVEMENTS.length,
  isAchievementsOpen = false,
  onOpenFicNote,
  onOpenAlbum,
  onOpenArcade,
  onOpenMuseum,
  onOpenEndings,
  onOpenAchievements,
  onStart,
}: TitleScreenProps) {
  const [showHowTo, setShowHowTo] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        isFicNoteOpen ||
        isAlbumOpen ||
        isArcadeOpen ||
        isMuseumOpen ||
        isEndingsOpen ||
        isAchievementsOpen
      )
        return;
      if (showHowTo && e.key === 'Escape') {
        e.preventDefault();
        setShowHowTo(false);
        return;
      }
      if (!showHowTo && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playUiTick();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    onStart,
    showHowTo,
    isFicNoteOpen,
    isAlbumOpen,
    isArcadeOpen,
    isMuseumOpen,
    isEndingsOpen,
    isAchievementsOpen,
  ]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] flex items-center">
      {/* Illustrated Key-Art Backdrop */}
      <div className="absolute inset-0">
        <AssetImage
          src={GAME_ASSETS.titleBg}
          alt="Moonlit skyline and distant mountain summit with drifting golden tarot cards"
          className="h-full w-full object-cover object-right"
          fallbackLabel="Larpersona Key Art"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0e1016] via-[#0e1016]/85 to-transparent"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-transparent to-[#0e1016]/40"
          aria-hidden="true"
        />
      </div>

      {/* Left-Aligned Title Lockup over 40% Calm Negative Space */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-12 py-12 flex flex-col justify-between min-h-screen">
        <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-mono tracking-widest uppercase text-[#f59e0b]">
            Birthday Special Edition · Princeton-Plainsboro Summit
          </p>
          {unlockedEndingsCount > 0 && (
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#4ade80] tabular-nums">
              Endings Unlocked: {unlockedEndingsCount} / {ALL_ENDING_IDS.length}
              {ficNoteUnlocked ? ' · Fic Note Unlocked' : ''}
            </span>
          )}
        </div>

        <section className="max-w-2xl my-auto py-8">
          {/* Custom SVG Persona-Inspired Title Emblem */}
          <div className="mb-6">
            <svg
              viewBox="0 0 540 138"
              className="w-full max-w-[500px] h-auto overflow-visible"
              role="img"
              aria-label="LARPERSONA: The Phantom Birthday Diagnosis"
            >
              {/* Angled crimson slash plaque */}
              <polygon
                points="6,24 510,8 492,102 18,118"
                fill="#e11d48"
                stroke="#f8f6f0"
                strokeWidth="3"
              />
              {/* Gold tarot star crest */}
              <path
                d="M462 18 L470 38 L490 46 L470 54 L462 74 L454 54 L434 46 L454 38 Z"
                fill="#f59e0b"
                stroke="#0e1016"
                strokeWidth="2.5"
              />
              <text
                x="34"
                y="84"
                fill="#f8f6f0"
                fontFamily="Barlow Condensed, sans-serif"
                fontWeight="800"
                fontStyle="italic"
                fontSize="74"
                letterSpacing="3"
              >
                LARPERSONA
              </text>
              <rect
                x="32"
                y="102"
                width="368"
                height="28"
                fill="#0e1016"
                stroke="#f59e0b"
                strokeWidth="2"
              />
              <text
                x="46"
                y="121"
                fill="#f8f6f0"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                fontSize="14"
                letterSpacing="1.8"
              >
                THE PHANTOM BIRTHDAY DIAGNOSIS
              </text>
            </svg>
          </div>

          <p className="text-base sm:text-lg text-[#e2e8f0] leading-relaxed max-w-md mb-8">
            After a strange hospital checkup,{' '}
            <span className="font-semibold text-[#f8f6f0]">Julia</span> and{' '}
            <span className="font-semibold text-[#f59e0b]">Dr. Gregory House</span>{' '}
            spin a 6-Stand Arrow Lottery, manage a Resident Evil supply case,
            and climb Mt. Differential toward {ALL_ENDING_IDS.length} unlockable endings.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={() => {
                playUiTick();
                onStart();
              }}
              className="px-8 py-3.5 bg-[#e11d48] hover:bg-[#be123c] active:translate-y-0.5 text-[#f8f6f0] font-display text-2xl font-bold tracking-wider uppercase border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
            >
              Start Game
            </button>

            {onOpenAlbum && (
              <button
                type="button"
                data-testid="open-album-btn"
                onClick={() => {
                  playUiTick();
                  onOpenAlbum();
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#1b1218] hover:bg-[#2b1922] text-[#fda4af] font-display text-xl font-bold tracking-wider uppercase border-2 border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
              >
                <BookHeart className="w-5 h-5" />
                <span>
                  20th Album{albumCount > 0 ? ` (${albumCount})` : ''}
                </span>
              </button>
            )}

            {onOpenArcade && (
              <button
                type="button"
                data-testid="open-arcade-btn"
                onClick={() => {
                  playUiTick();
                  onOpenArcade();
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#141b29] hover:bg-[#1e293b] text-[#38bdf8] font-display text-xl font-bold tracking-wider uppercase border border-[#38bdf8]/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
              >
                <Gamepad2 className="w-5 h-5" />
                <span>Arcade</span>
              </button>
            )}

            {onOpenMuseum && (
              <button
                type="button"
                data-testid="open-museum-btn"
                onClick={() => {
                  playUiTick();
                  onOpenMuseum();
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#101c1a] hover:bg-[#162b26] text-[#34d399] font-display text-xl font-bold tracking-wider uppercase border border-[#10b981]/65 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
              >
                <Landmark className="w-5 h-5" />
                <span>3D Museum</span>
              </button>
            )}

            {ficNoteUnlocked && onOpenFicNote && (
              <button
                type="button"
                data-testid="open-fic-note-btn"
                onClick={() => {
                  playUiTick();
                  onOpenFicNote();
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#090a0f] hover:bg-[#181b26] text-[#fde047] font-display text-xl font-bold tracking-wider uppercase border-2 border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-5 h-5" />
                <span>
                  Fic Note{ficNoteCount > 0 ? ` (${ficNoteCount})` : ''}
                </span>
              </button>
            )}

            {onOpenEndings && (
              <button
                type="button"
                data-testid="open-endings-btn"
                onClick={() => {
                  playUiTick();
                  onOpenEndings();
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#111927] hover:bg-[#1a253a] text-[#38bdf8] font-display text-xl font-bold tracking-wider uppercase border border-[#38bdf8]/65 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0 tabular-nums"
              >
                <Award className="w-5 h-5" />
                <span>
                  Endings ({unlockedEndingsCount}/{ALL_ENDING_IDS.length})
                </span>
              </button>
            )}

            {onOpenAchievements && (
              <button
                type="button"
                data-testid="open-achievements-btn"
                onClick={() => {
                  playUiTick();
                  onOpenAchievements();
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#151824] hover:bg-[#1f2437] text-[#facc15] font-display text-xl font-bold tracking-wider uppercase border border-[#facc15]/70 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0 tabular-nums"
              >
                <Trophy className="w-5 h-5" />
                <span>
                  Trophies ({achievementsCount}/{achievementsTotal})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playUiTick();
                setShowHowTo((prev) => !prev);
              }}
              aria-expanded={showHowTo}
              className="px-6 py-3.5 bg-[#1d2230] hover:bg-[#283044] text-[#f8f6f0] font-display text-xl font-bold tracking-wider uppercase border border-[#475569] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
            >
              {showHowTo ? 'Close Guide' : 'How to Play'}
            </button>
          </div>

          {showHowTo && (
            <div className="mt-6 p-5 bg-[#141720]/95 border border-[#475569] text-sm text-[#e2e8f0] space-y-2 max-w-lg">
              <h2 className="font-display text-lg uppercase tracking-wider text-[#f59e0b]">
                Phantom Thief Field Manual
              </h2>
              <p>
                <strong className="text-[#f8f6f0]">1. Hospital &amp; 6-Stand Lottery:</strong>{' '}
                Explore the 16-bit hospital, get examined by Dr. House, and draw
                1 destined Stand from 6 candidates (rumor says Gold Experience
                reacts to a Requiem Arrow!).
              </p>
              <p>
                <strong className="text-[#f8f6f0]">2. Classic RE Case &amp; Minigames:</strong>{' '}
                Press <span className="text-[#4ade80]">[I] or [B]</span> for your
                RE bag, and clear any ending to unlock replayable minigames &amp;
                bonus rhythm tracks in the <span className="text-[#38bdf8]">Arcade</span>!
              </p>
              <p>
                <strong className="text-[#f8f6f0]">3. 20th Scrapbook &amp; Fic Note:</strong>{' '}
                Add real-life photos and Photo Booth Polaroids inside your{' '}
                <span className="text-[#fda4af]">20th Album</span>, and unlock the{' '}
                <span className="text-[#fde047]">Fic Note</span> after any ending!
              </p>
            </div>
          )}
        </section>

        {/* Bottom Safe Margin Control Hint */}
        <footer className="pb-2">
          <p className="text-xs sm:text-sm font-mono text-[#94a3b8]">
            Enter / Space Start · WASD / Arrows Move · 1-3 Skills · I Inventory · Esc Pause
          </p>
        </footer>
      </div>
    </main>
  );
}
