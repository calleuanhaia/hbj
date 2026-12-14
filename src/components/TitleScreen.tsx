import { useCallback, useEffect } from 'react';
import {
  Award,
  Banknote,
  BookHeart,
  BookOpen,
  Gamepad2,
  Gift,
  Mail,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import { ACHIEVEMENTS } from '../game/achievements';
import { playLevelUp, playPaperTearTickSfx, playUiTick } from '../game/audio';
import { ALL_ENDING_IDS } from '../game/endings';
import { formatBigCash } from '../game/electronicsTycoonEngine';

interface TitleScreenProps {
  unlockedEndingsCount?: number;
  ficNoteUnlocked?: boolean;
  ficNoteCount?: number;
  isFicNoteOpen?: boolean;
  albumCount?: number;
  isAlbumOpen?: boolean;
  isArcadeOpen?: boolean;
  isTycoonOpen?: boolean;
  isShopOpen?: boolean;
  tycoonCash?: number;
  isEndingsOpen?: boolean;
  achievementsCount?: number;
  achievementsTotal?: number;
  isAchievementsOpen?: boolean;
  isBlockedByGiftWrap?: boolean;
  onOpenLetter?: () => void;
  onRewrapGift?: () => void;
  onOpenFicNote?: () => void;
  onOpenAlbum?: () => void;
  onOpenArcade?: () => void;
  onOpenTycoon?: () => void;
  onOpenShop?: () => void;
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
  isTycoonOpen = false,
  isShopOpen = false,
  tycoonCash = 0,
  isEndingsOpen = false,
  achievementsCount = 0,
  achievementsTotal = ACHIEVEMENTS.length,
  isAchievementsOpen = false,
  isBlockedByGiftWrap = false,
  onOpenLetter,
  onRewrapGift,
  onOpenFicNote,
  onOpenAlbum,
  onOpenArcade,
  onOpenTycoon,
  onOpenShop,
  onOpenEndings,
  onOpenAchievements,
  onStart,
}: TitleScreenProps) {
  const handleLaunchGame = useCallback(() => {
    playUiTick();
    playLevelUp();
    onStart();
  }, [onStart]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        isBlockedByGiftWrap ||
        isFicNoteOpen ||
        isAlbumOpen ||
        isArcadeOpen ||
        isTycoonOpen ||
        isShopOpen ||
        isEndingsOpen ||
        isAchievementsOpen
      )
        return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleLaunchGame();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    handleLaunchGame,
    isBlockedByGiftWrap,
    isFicNoteOpen,
    isAlbumOpen,
    isArcadeOpen,
    isTycoonOpen,
    isShopOpen,
    isEndingsOpen,
    isAchievementsOpen,
  ]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] flex items-center">
      {/* Illustrated Key-Art Backdrop with Ken Burns Drift & Atmospheric Accents */}
      <div className="absolute inset-0 overflow-hidden">
        <AssetImage
          src={GAME_ASSETS.titleBg}
          alt="Moonlit skyline and distant mountain summit with drifting golden tarot cards"
          className="h-full w-full object-cover object-right animate-title-ken-burns"
          fallbackLabel="Larpersona Key Art"
        />

        {/* Animated Crimson & Amber Summit Aura */}
        <div
          className="pointer-events-none absolute -right-24 top-1/4 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(225,29,72,0.28)_0%,rgba(245,158,11,0.12)_42%,transparent_72%)] blur-2xl animate-title-aura"
          aria-hidden="true"
        />

        {/* Subtle Kinetic Diagonal Phantom Thief Ribbons */}
        <div
          className="pointer-events-none absolute inset-y-0 right-12 w-36 bg-gradient-to-b from-[#e11d48]/25 via-[#f59e0b]/15 to-transparent animate-title-stripe"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-56 w-14 bg-gradient-to-b from-transparent via-[#f8f6f0]/12 to-[#e11d48]/20 animate-title-stripe"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0e1016] via-[#0e1016]/85 to-transparent"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-transparent to-[#0e1016]/45"
          aria-hidden="true"
        />
      </div>

      {/* Decorative Animated Golden Tarot Cards, Embers & JoJo Energy Glyphs on Right Canvas */}
      <div
        className="pointer-events-none absolute inset-0 z-[5] overflow-hidden hidden md:block"
        aria-hidden="true"
      >
        {/* Floating Tarot Card 1 */}
        <svg
          viewBox="0 0 84 128"
          className="absolute right-[10%] top-[16%] w-16 lg:w-20 h-auto drop-shadow-[0_12px_20px_rgba(225,29,72,0.35)] animate-tarot-a opacity-85"
        >
          <rect
            x="3"
            y="3"
            width="78"
            height="122"
            rx="6"
            fill="#141720"
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
          <rect
            x="10"
            y="10"
            width="64"
            height="108"
            rx="3"
            fill="none"
            stroke="#e11d48"
            strokeWidth="1.5"
          />
          <path
            d="M42 28 L48 52 L68 64 L48 76 L42 100 L36 76 L16 64 L36 52 Z"
            fill="#f59e0b"
          />
          <circle cx="42" cy="64" r="6" fill="#0e1016" />
        </svg>

        {/* Floating Tarot Card 2 */}
        <svg
          viewBox="0 0 84 128"
          className="absolute right-[22%] bottom-[18%] w-14 lg:w-16 h-auto drop-shadow-[0_10px_18px_rgba(245,158,11,0.3)] animate-tarot-b opacity-80"
        >
          <rect
            x="3"
            y="3"
            width="78"
            height="122"
            rx="6"
            fill="#1c1118"
            stroke="#fde047"
            strokeWidth="2.5"
          />
          <polygon
            points="42,24 66,64 42,104 18,64"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <circle cx="42" cy="64" r="10" fill="#e11d48" stroke="#f8f6f0" strokeWidth="1.5" />
        </svg>

        {/* Floating JoJo Menacing Glyphs */}
        <span className="absolute right-[18%] top-[12%] font-display text-3xl font-black text-[#e11d48]/70 drop-shadow-[2px_2px_0px_#0e1016] animate-jojo-glyph glyph-slot-1 select-none">
          ゴ
        </span>
        <span className="absolute right-[7%] top-[48%] font-display text-4xl font-black text-[#f59e0b]/65 drop-shadow-[2px_2px_0px_#0e1016] animate-jojo-glyph glyph-slot-2 select-none">
          ゴ
        </span>
        <span className="absolute right-[29%] bottom-[32%] font-display text-2xl font-black text-[#fda4af]/65 drop-shadow-[2px_2px_0px_#0e1016] animate-jojo-glyph glyph-slot-3 select-none">
          ゴ
        </span>

        {/* Rising Golden Sparks */}
        <span className="absolute right-[12%] bottom-[16%] w-2 h-2 rotate-45 bg-[#fde047] shadow-[0_0_10px_#f59e0b] animate-ember-rise ember-slot-1" />
        <span className="absolute right-[19%] bottom-[10%] w-1.5 h-1.5 rotate-45 bg-[#fda4af] shadow-[0_0_8px_#e11d48] animate-ember-rise ember-slot-2" />
        <span className="absolute right-[26%] bottom-[14%] w-2 h-2 rotate-45 bg-[#f59e0b] shadow-[0_0_10px_#f59e0b] animate-ember-rise ember-slot-3" />
        <span className="absolute right-[8%] bottom-[26%] w-1.5 h-1.5 rotate-45 bg-[#f8f6f0] shadow-[0_0_8px_#fde047] animate-ember-rise ember-slot-4" />
        <span className="absolute right-[31%] bottom-[8%] w-2 h-2 rotate-45 bg-[#fde047] shadow-[0_0_10px_#f59e0b] animate-ember-rise ember-slot-5" />
        <span className="absolute right-[15%] bottom-[34%] w-1.5 h-1.5 rotate-45 bg-[#e11d48] shadow-[0_0_8px_#fda4af] animate-ember-rise ember-slot-6" />
      </div>

      {/* Left-Aligned Title Lockup over Calm Negative Space */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-12 py-12 flex flex-col justify-between min-h-screen">
        <div className="pt-4 min-h-[24px] flex flex-wrap items-center justify-end gap-3 animate-title-reveal reveal-delay-0">
          {unlockedEndingsCount > 0 && (
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#4ade80] tabular-nums">
              Endings Unlocked: {unlockedEndingsCount} / {ALL_ENDING_IDS.length}
            </span>
          )}
          {onOpenLetter && (
            <button
              type="button"
              data-testid="open-intro-letter-btn"
              onClick={() => {
                playUiTick();
                onOpenLetter();
              }}
              aria-label="Read birthday letter again"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1b1218]/90 hover:bg-[#2b1922] text-[#fda4af] font-mono text-xs font-bold uppercase tracking-wider border border-[#e11d48]/75 shadow-[2px_2px_0px_#0e1016] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[#fde047]" aria-hidden="true" />
              <span>Letter</span>
            </button>
          )}
          {onRewrapGift && (
            <button
              type="button"
              data-testid="rewrap-gift-btn"
              onClick={() => {
                playUiTick();
                playPaperTearTickSfx(0.45);
                onRewrapGift();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1b1218]/90 hover:bg-[#2b1922] text-[#fde047] font-mono text-xs font-bold uppercase tracking-wider border border-[#f59e0b]/70 shadow-[2px_2px_0px_#0e1016] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap"
            >
              <Gift className="w-3.5 h-3.5 text-[#fda4af]" aria-hidden="true" />
              <span>Re-wrap Gift</span>
            </button>
          )}
        </div>

        <section className="max-w-2xl my-auto py-8">
          {/* Custom SVG Persona-Inspired Animated Title Emblem */}
          <div className="mb-8 animate-title-emblem">
            <svg
              viewBox="0 0 540 138"
              className="w-full max-w-[500px] h-auto overflow-visible drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
              role="img"
              aria-label="LARPERSONA: The Phantom Birthday Diagnosis"
            >
              <defs>
                <clipPath id="larpersona-plaque-clip">
                  <polygon points="6,24 510,8 492,102 18,118" />
                </clipPath>
                <linearGradient id="plaque-sheen-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="50%" stopColor="#fde047" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Subtle offset golden backing shadow */}
              <polygon
                points="12,30 516,14 498,108 24,124"
                fill="#f59e0b"
                opacity="0.28"
              />

              {/* Angled crimson slash plaque */}
              <polygon
                points="6,24 510,8 492,102 18,118"
                fill="#e11d48"
                stroke="#f8f6f0"
                strokeWidth="3"
              />

              {/* Animated Sheen Sweeping Across Crimson Plaque */}
              <g clipPath="url(#larpersona-plaque-clip)">
                <rect
                  x="-80"
                  y="0"
                  width="95"
                  height="140"
                  fill="url(#plaque-sheen-grad)"
                  className="animate-plaque-sheen"
                />
              </g>

              {/* Animated Gold Tarot Star Crest */}
              <path
                d="M462 18 L470 38 L490 46 L470 54 L462 74 L454 54 L434 46 L454 38 Z"
                fill="#f59e0b"
                stroke="#0e1016"
                strokeWidth="2.5"
                className="animate-crest-star"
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

          <div className="flex flex-col items-start gap-3 animate-title-reveal reveal-delay-1">
            {/* Row 1: Start Game */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleLaunchGame}
                className="group relative overflow-hidden inline-flex items-center gap-2.5 px-8 py-3.5 bg-[#e11d48] hover:bg-[#be123c] hover:-translate-y-0.5 active:translate-y-0.5 text-[#f8f6f0] font-display text-2xl font-bold tracking-wider uppercase border-2 border-[#f8f6f0] animate-start-cta transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
              >
                <span
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 translate-x-[-140%] group-hover:translate-x-[420%] transition-transform duration-700"
                  aria-hidden="true"
                />
                <Sparkles className="w-5 h-5 text-[#fde047] transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
                <span>Start Game</span>
              </button>
            </div>

            {/* Row 2: Arcade + Tycoon + Tycoon Shop */}
            {(onOpenArcade || onOpenTycoon || onOpenShop) && (
              <div className="flex flex-wrap items-center gap-3">
                {onOpenArcade && (
                  <button
                    type="button"
                    data-testid="open-arcade-btn"
                    onClick={() => {
                      playUiTick();
                      onOpenArcade();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#141b29] hover:bg-[#1e293b] hover:-translate-y-0.5 text-[#38bdf8] font-display text-xl font-bold tracking-wider uppercase border border-[#38bdf8]/60 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
                  >
                    <Gamepad2 className="w-5 h-5" />
                    <span>Arcade</span>
                  </button>
                )}

                {onOpenTycoon && (
                  <button
                    type="button"
                    data-testid="open-tycoon-btn"
                    onClick={() => {
                      playUiTick();
                      onOpenTycoon();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#0d2118] hover:bg-[#133224] hover:-translate-y-0.5 text-[#4ade80] font-display text-xl font-bold tracking-wider uppercase border-2 border-[#facc15] shadow-[4px_4px_0px_#10b981] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
                  >
                    <Banknote className="w-5 h-5 text-[#fde047]" />
                    <span>Want to make lots of money? Click here!</span>
                  </button>
                )}

                {onOpenShop && (
                  <button
                    type="button"
                    data-testid="open-shop-btn"
                    onClick={() => {
                      playUiTick();
                      onOpenShop();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#1a1524] hover:bg-[#271f37] hover:-translate-y-0.5 text-[#fde047] font-display text-xl font-bold tracking-wider uppercase border-2 border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <ShoppingBag className="w-5 h-5 text-[#fda4af]" />
                    <span>Tycoon Shop ({formatBigCash(tycoonCash)})</span>
                  </button>
                )}
              </div>
            )}

            {/* Row 3: 20th Album + Fic Note */}
            {(onOpenAlbum || (ficNoteUnlocked && onOpenFicNote)) && (
              <div className="flex flex-wrap items-center gap-3">
                {onOpenAlbum && (
                  <button
                    type="button"
                    data-testid="open-album-btn"
                    onClick={() => {
                      playUiTick();
                      onOpenAlbum();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#1b1218] hover:bg-[#2b1922] hover:-translate-y-0.5 text-[#fda4af] font-display text-xl font-bold tracking-wider uppercase border-2 border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
                  >
                    <BookHeart className="w-5 h-5" />
                    <span>
                      20th Album{albumCount > 0 ? ` (${albumCount})` : ''}
                    </span>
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
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#090a0f] hover:bg-[#181b26] hover:-translate-y-0.5 text-[#fde047] font-display text-xl font-bold tracking-wider uppercase border-2 border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-5 h-5" />
                    <span>
                      Fic Note{ficNoteCount > 0 ? ` (${ficNoteCount})` : ''}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Row 4: Endings + Trophies */}
            {(onOpenEndings || onOpenAchievements) && (
              <div className="flex flex-wrap items-center gap-3">
                {onOpenEndings && (
                  <button
                    type="button"
                    data-testid="open-endings-btn"
                    onClick={() => {
                      playUiTick();
                      onOpenEndings();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#111927] hover:bg-[#1a253a] hover:-translate-y-0.5 text-[#38bdf8] font-display text-xl font-bold tracking-wider uppercase border border-[#38bdf8]/65 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0 tabular-nums"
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
                    className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#151824] hover:bg-[#1f2437] hover:-translate-y-0.5 text-[#facc15] font-display text-xl font-bold tracking-wider uppercase border border-[#facc15]/70 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b] whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <Trophy className="w-5 h-5" />
                    <span>
                      Trophies ({achievementsCount}/{achievementsTotal})
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Bottom Safe Margin Control Hint */}
        <footer className="pb-2 animate-title-reveal reveal-delay-3">
          <p className="text-xs sm:text-sm font-mono text-[#94a3b8]">
            Enter / Space Start · WASD / Arrows Move · 1-3 Skills · I Inventory · Esc Pause
          </p>
        </footer>
      </div>
    </main>
  );
}

