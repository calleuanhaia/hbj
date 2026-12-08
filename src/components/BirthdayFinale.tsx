import { useEffect, useRef, useState } from 'react';
import { Award, BookHeart, BookOpen, Camera, CheckCircle2, Heart, Lock, MailOpen, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import { ACHIEVEMENTS } from '../game/achievements';
import { getStandDefinition } from '../game/combatEngine';
import {
  ALL_ENDING_IDS,
  ENDING_CATEGORIES,
  ENDINGS,
  getEndingsByCategory,
} from '../game/endings';
import { EndingId, SocialStats, StandId } from '../game/types';
import { playBirthdayFanfare, playUiTick } from '../game/audio';

interface BirthdayFinaleProps {
  endingId: EndingId;
  unlockedEndings: EndingId[];
  drawnStandId: StandId | null;
  stats: SocialStats;
  totalAllOuts: number;
  totalDamage: number;
  albumCount?: number;
  achievementsCount?: number;
  achievementsTotal?: number;
  onOpenAlbum?: (tab?: 'album' | 'upload' | 'booth') => void;
  onOpenFicNote?: () => void;
  onOpenEndings?: () => void;
  onOpenAchievements?: () => void;
  onPlayAgain: () => void;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

const CONFETTI_COLORS = ['#f59e0b', '#e11d48', '#f8f6f0', '#fb7185', '#fde68a'];

export function BirthdayFinale({
  endingId,
  unlockedEndings,
  drawnStandId,
  stats,
  totalAllOuts,
  totalDamage,
  albumCount = 0,
  achievementsCount = 0,
  achievementsTotal = ACHIEVEMENTS.length,
  onOpenAlbum,
  onOpenFicNote,
  onOpenEndings,
  onOpenAchievements,
  onPlayAgain,
}: BirthdayFinaleProps) {
  const [cardOpened, setCardOpened] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ending = ENDINGS[endingId];
  const standDef = drawnStandId ? getStandDefinition(drawnStandId) : null;

  // Subtle golden stardust confetti canvas (pooled fixed buffer)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const pool: ConfettiParticle[] = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 28,
      vy: 24 + Math.random() * 44,
      size: 3 + (i % 4) * 1.5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      alpha: 0.45 + Math.random() * 0.45,
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!prefersReduced) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y > canvas.height + 12) {
            p.y = -12;
            p.x = Math.random() * canvas.width;
          }
          if (p.x < -12) p.x = canvas.width + 12;
          if (p.x > canvas.width + 12) p.x = -12;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size * 1.4);
      }
      ctx.globalAlpha = 1;
      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleOpenCard = () => {
    setCardOpened(true);
    playBirthdayFanfare();
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] pt-16 pb-10 px-4 sm:px-8 flex items-center justify-center">
      {/* Warm Candlelit Birthday Backdrop */}
      <div className="absolute inset-0">
        <AssetImage
          src={GAME_ASSETS.finaleCake}
          alt="Warm candlelit birthday celebration table with cake and sealed tarot envelope"
          className="h-full w-full object-cover opacity-55"
          fallbackLabel="Birthday Celebration"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-[#0e1016]/65 to-[#0e1016]/50"
          aria-hidden="true"
        />
      </div>

      {/* Confetti Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-10"
        aria-hidden="true"
      />

      <div className="relative z-20 max-w-3xl w-full mx-auto">
        {!cardOpened ? (
          <section className="bg-[#141720]/95 border-2 border-[#f59e0b] shadow-[8px_8px_0px_#e11d48] p-7 sm:p-10 text-center">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 mb-3 border font-mono text-xs font-bold uppercase tracking-widest"
              style={{
                borderColor: ending.accentColor,
                color: ending.accentColor,
              }}
            >
              <Award className="w-3.5 h-3.5" />
              <span>
                {ending.roman} · {ending.title}
              </span>
            </div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b] mb-2">
              {ending.subtitle}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-[#f8f6f0] mb-4">
              A Sealed Envelope Awaits, Julia
            </h1>
            <p className="text-base sm:text-lg text-[#e2e8f0] max-w-xl mx-auto leading-relaxed mb-7">
              {ending.epilogueLead}
            </p>

            <button
              type="button"
              data-open-card="true"
              onClick={handleOpenCard}
              className="inline-flex items-center gap-3 px-8 py-4 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[5px_5px_0px_#f59e0b] cursor-pointer transition-transform active:translate-y-0.5"
            >
              <MailOpen className="w-6 h-6" />
              <span>Open Your Birthday Card</span>
            </button>
          </section>
        ) : (
          <section className="bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[10px_10px_0px_#e11d48] p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cbd5e1] pb-4 mb-5">
              <div>
                <p
                  className="text-xs font-mono uppercase tracking-widest font-bold"
                  style={{ color: ending.accentColor === '#f59e0b' ? '#b45309' : ending.accentColor }}
                >
                  {ending.roman} · {ending.title}
                  {standDef ? ` · Stand: ${standDef.name}` : ''}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-[#11131a] mt-1">
                  Happy Birthday, Julia!
                </h1>
              </div>
              <div className="w-12 h-12 bg-[#e11d48] text-[#f8f6f0] flex items-center justify-center border-2 border-[#11131a] shadow-[3px_3px_0px_#f59e0b]">
                <Heart className="w-6 h-6" />
              </div>
            </div>

            <div
              className="mb-5 p-3.5 bg-[#fffbeb] border-l-4 text-sm text-[#334155] leading-relaxed"
              style={{ borderColor: ending.accentColor }}
            >
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0f172a] block mb-1">
                {ending.subtitle}
              </span>
              {ending.epilogueLead}
            </div>

            <div className="space-y-4 text-base sm:text-lg leading-relaxed text-[#1e293b]">
              <p>
                Dear <strong className="text-[#11131a]">Julia</strong>,
              </p>
              <p>
                Even without a cane-wielding diagnostician dragging you up a
                mountain, a Golden Wind piano solo, or a suspiciously dramatic
                Sephiroth boss fight, one diagnosis is 100% certain: the world
                is genuinely brighter, funnier, and kinder with you in it.
              </p>
              <p>
                Thank you for every laugh, every meme, every great conversation,
                and for being such an unforgettable friend. May this new year
                bring you incredible adventures, cozy nights, zero unsolicited
                lumbar punctures, plenty of good cake, and every bit of happiness
                you deserve.
              </p>
              <p className="font-semibold text-[#e11d48] flex items-center gap-2 pt-1">
                <Sparkles className="w-5 h-5 shrink-0" />
                <span>
                  Happy Birthday, Julia! Wishing you the absolute best year ahead.
                </span>
              </p>
              <p className="text-sm sm:text-base italic text-[#475569] border-t border-[#e2e8f0] pt-3">
                P.S. For future updates, ask your{' '}
                <strong className="not-italic text-[#11131a]">
                  International Best Friend
                </strong>
                —ask for anything you’d like added!
              </p>
            </div>

            {/* Keepsake Confidant Stats */}
            <div className="mt-7 p-4 bg-[#141720] text-[#f8f6f0] border-2 border-[#11131a]">
              <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b] mb-3">
                Julia’s Birthday Arcana Record
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-center">
                <div className="p-2 bg-[#0e1016] border border-[#334155]">
                  <div className="text-xs text-[#94a3b8]">Charm / Guts</div>
                  <div className="text-lg font-bold">
                    {stats.charm} / {stats.guts}
                  </div>
                </div>
                <div className="p-2 bg-[#0e1016] border border-[#334155]">
                  <div className="text-xs text-[#94a3b8]">Knowledge</div>
                  <div className="text-lg font-bold">{stats.knowledge}</div>
                </div>
                <div className="p-2 bg-[#0e1016] border border-[#334155]">
                  <div className="text-xs text-[#94a3b8]">All-Out Hits</div>
                  <div className="text-lg font-bold text-[#f59e0b]">
                    {totalAllOuts}
                  </div>
                </div>
                <div className="p-2 bg-[#0e1016] border border-[#334155]">
                  <div className="text-xs text-[#94a3b8]">Total Damage</div>
                  <div className="text-lg font-bold text-[#fb7185]">
                    {totalDamage}
                  </div>
                </div>
              </div>
            </div>

            {/* Endings Discovered Tracker (10 Separated Endings across 3 Branches) */}
            <div className="mt-5 p-4 bg-[#0e1016] text-[#f8f6f0] border-2 border-[#11131a] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-mono uppercase tracking-widest text-[#f59e0b]">
                  Endings Discovered · Separated Routes
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-[#4ade80] tabular-nums">
                    {unlockedEndings.length} / {ALL_ENDING_IDS.length} Unlocked
                  </span>
                  {onOpenEndings && (
                    <button
                      type="button"
                      data-testid="finale-open-endings"
                      onClick={() => {
                        playUiTick();
                        onOpenEndings();
                      }}
                      className="px-2.5 py-1 bg-[#111927] hover:bg-[#1e293b] border border-[#38bdf8]/70 font-mono text-[11px] uppercase text-[#38bdf8] cursor-pointer"
                    >
                      Open Gallery
                    </button>
                  )}
                </div>
              </div>

              {ENDING_CATEGORIES.map((category) => {
                const groupItems = getEndingsByCategory(category.id);
                const groupUnlocked = groupItems.filter((item) =>
                  unlockedEndings.includes(item.id)
                ).length;

                return (
                  <div
                    key={category.id}
                    data-testid={`finale-ending-group-${category.id}`}
                    className="space-y-2"
                  >
                    <div
                      className="flex items-center justify-between gap-2 border-l-4 pl-2.5 font-mono text-[11px] uppercase tracking-wider"
                      style={{ borderColor: category.accentColor }}
                    >
                      <span
                        className="font-bold"
                        style={{ color: category.accentColor }}
                      >
                        {category.label}
                      </span>
                      <span className="text-[#94a3b8] tabular-nums">
                        {groupUnlocked} / {groupItems.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {groupItems.map((item) => {
                        const isUnlocked = unlockedEndings.includes(item.id);
                        const isCurrent = item.id === endingId;
                        return (
                          <div
                            key={item.id}
                            className={`p-2.5 border ${
                              isCurrent
                                ? 'bg-[#1e2433] border-[#f59e0b]'
                                : isUnlocked
                                ? 'bg-[#141720] border-[#334155]'
                                : 'bg-[#090b10] border-[#1e293b] opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                              <span
                                className="font-bold"
                                style={{
                                  color: isUnlocked ? item.accentColor : '#94a3b8',
                                }}
                              >
                                {item.roman}
                              </span>
                              {isUnlocked ? (
                                <span className="inline-flex items-center gap-1 text-[#4ade80]">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{isCurrent ? 'THIS RUN' : 'UNLOCKED'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[#64748b]">
                                  <Lock className="w-3 h-3" />
                                  <span>LOCKED</span>
                                </span>
                              )}
                            </div>
                            <div className="font-semibold text-[#f8f6f0] mt-0.5">
                              {isUnlocked ? item.title : '???'}
                            </div>
                            <div className="text-[11px] text-[#94a3b8] mt-0.5 leading-snug">
                              {item.hint}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Keepsake 20th Birthday Scrapbook Album + Photo Booth */}
            {onOpenAlbum && (
              <div className="mt-5 p-4 bg-[#2b191d] text-[#f8f6f0] border-2 border-[#f59e0b] flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#fda4af]">
                    20th Birthday Keepsake · Real Photos &amp; Polaroids
                  </p>
                  <p className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                    The Chapter 20 Scrapbook Album
                  </p>
                  <p className="text-xs text-[#f1f5f9] leading-relaxed">
                    Add your favorite real-life photos or snap Polaroids in the
                    Photo Booth with House, Julia, and your Stand!
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="finale-open-booth"
                    onClick={() => {
                      playUiTick();
                      onOpenAlbum('booth');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-lg font-extrabold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Photo Booth</span>
                  </button>
                  <button
                    type="button"
                    data-testid="finale-open-album"
                    onClick={() => {
                      playUiTick();
                      onOpenAlbum('album');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#090a0f] font-display text-lg font-extrabold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer whitespace-nowrap"
                  >
                    <BookHeart className="w-4 h-4" />
                    <span>Album ({albumCount})</span>
                  </button>
                </div>
              </div>
            )}

            {/* Post-Clear Bonus Reward: FIC NOTE Unlocked */}
            <div className="mt-4 p-4 bg-[#090a0f] text-[#f8f6f0] border-2 border-[#f59e0b] flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#fde047]">
                  First-Clear Reward Unlocked · Title Screen
                </p>
                <p className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
                  The Fic Note
                </p>
                <p className="text-xs text-[#cbd5e1] leading-relaxed">
                  Anything you write inside this black notebook rewrites reality
                  and canonizes your favorite fanfics. Now permanently unlocked on
                  the Title Screen!
                </p>
              </div>
              {onOpenFicNote && (
                <button
                  type="button"
                  data-testid="finale-open-fic-note"
                  onClick={() => {
                    playUiTick();
                    onOpenFicNote();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#090a0f] font-display text-lg font-extrabold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Open Fic Note</span>
                </button>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-mono text-[#475569]">
                Crafted with care for Julia’s Special Day
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenAchievements && (
                  <button
                    type="button"
                    data-testid="finale-open-achievements"
                    onClick={() => {
                      playUiTick();
                      onOpenAchievements();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#1e2433] hover:bg-[#283044] text-[#facc15] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#11131a] cursor-pointer transition-colors tabular-nums"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>
                      Trophies ({achievementsCount}/{achievementsTotal})
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  data-start="true"
                  onClick={() => {
                    playUiTick();
                    onPlayAgain();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#11131a] cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
