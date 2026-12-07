import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Cake, Flame, Sparkles, Utensils } from 'lucide-react';
import { AssetImage, getHouseAsset } from './AssetImage';
import {
  playAllOutAttack,
  playEnemyHit,
  playHeal,
  playLevelUp,
  playSlash,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';
import {
  advanceMix,
  BakeryState,
  BakerySummary,
  calculateBakerySummary,
  completeFrostingSpot,
  createBakeryState,
  resolveBakePull,
  resolveCakeSlice,
  stepBakeryGauge,
} from '../game/bakeryEngine';

interface BirthdayBakeryMinigameProps {
  hasSteelBall?: boolean;
  isBlocked?: boolean;
  isArcadeReplay?: boolean;
  onComplete: (summary: BakerySummary) => void;
}

export function BirthdayBakeryMinigame({
  hasSteelBall = false,
  isBlocked = false,
  isArcadeReplay = false,
  onComplete,
}: BirthdayBakeryMinigameProps) {
  const [game, setGame] = useState<BakeryState>(() => createBakeryState());
  const [mixOsc, setMixOsc] = useState(50);
  const mixDirRef = useRef<1 | -1>(1);
  const mixPosRef = useRef(50);

  // Smooth RAF loop for Mix rhythm needle, Oven thermometer, and Knife slice cursor
  useEffect(() => {
    if (isBlocked) return;
    if (game.phase !== 'mix' && game.phase !== 'bake' && game.phase !== 'slice') {
      return;
    }

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (game.phase === 'mix') {
        let next = mixPosRef.current + mixDirRef.current * 115 * dt;
        if (next >= 96) {
          next = 96;
          mixDirRef.current = -1;
        } else if (next <= 4) {
          next = 4;
          mixDirRef.current = 1;
        }
        mixPosRef.current = next;
        setMixOsc(next);
      } else {
        setGame((prev) => stepBakeryGauge(prev, dt));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [game.phase, isBlocked]);

  const handleWhiskAction = useCallback(() => {
    const pos = mixPosRef.current;
    const isSweet = pos >= 30 && pos <= 70;
    if (isSweet) {
      playWeaknessHit();
    } else {
      playUiTick();
    }
    setGame((prev) => advanceMix(prev, isSweet));
  }, []);

  const handleOvenPull = useCallback(() => {
    setGame((prev) => {
      const next = resolveBakePull(prev);
      if (next.bakeScore >= 350) {
        playLevelUp();
      } else if (next.bakeScore >= 220) {
        playHeal();
      } else {
        playEnemyHit();
      }
      return next;
    });
  }, []);

  const handlePlaceSpot = useCallback((spotId: string) => {
    setGame((prev) => {
      const next = completeFrostingSpot(prev, spotId);
      if (next.phase === 'slice') {
        playAllOutAttack();
      } else {
        playHeal();
      }
      return next;
    });
  }, []);

  const handleSliceAction = useCallback(() => {
    setGame((prev) => {
      const next = resolveCakeSlice(prev);
      if (next.sliceScore >= 400) {
        playAllOutAttack();
        playLevelUp();
      } else {
        playSlash();
      }
      return next;
    });
  }, []);

  // Keyboard support across stations
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) return;

      if (game.phase === 'intro' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playUiTick();
        setGame((prev) => ({
          ...prev,
          phase: 'mix',
          chefHouseLine:
            'Station 1: Hit SPACE or WHISK when the cursor crosses the golden rhythm zone!',
        }));
        return;
      }

      if (game.phase === 'mix' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleWhiskAction();
        return;
      }

      if (game.phase === 'bake' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleOvenPull();
        return;
      }

      if (game.phase === 'frost') {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < game.frostingSpots.length) {
          e.preventDefault();
          handlePlaceSpot(game.frostingSpots[idx].id);
        } else if (e.key === ' ') {
          e.preventDefault();
          const nextSpot = game.frostingSpots.find((s) => !s.placed);
          if (nextSpot) handlePlaceSpot(nextSpot.id);
        }
        return;
      }

      if (game.phase === 'slice' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleSliceAction();
        return;
      }

      if (game.phase === 'summary' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playUiTick();
        onComplete(calculateBakerySummary(game));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isBlocked,
    game,
    handleWhiskAction,
    handleOvenPull,
    handlePlaceSpot,
    handleSliceAction,
    onComplete,
  ]);

  const placedCount = game.frostingSpots.filter((s) => s.placed).length;
  const summary = game.phase === 'summary' ? calculateBakerySummary(game) : null;

  return (
    <main
      data-testid="birthday-bakery-arena"
      className="min-h-screen w-full bg-[#130d16] text-[#f8f6f0] pt-16 pb-8 px-4 flex flex-col items-center justify-center"
    >
      <div className="w-full max-w-5xl bg-[#1c1421] border-2 border-[#f59e0b] shadow-[10px_10px_0px_#e11d48] overflow-hidden">
        {/* Patisserie Header */}
        <div className="px-5 py-3.5 bg-[#291726] border-b-2 border-[#f59e0b]/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cake className="w-5 h-5 text-[#f59e0b]" />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]">
              Julia’s 20th Birthday Bakery
            </h1>
            <span className="font-mono text-xs uppercase tracking-wider text-[#fda4af]">
              Cooking Mama Kitchen Dash
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-[#f59e0b] font-bold">
              CHEF SCORE: {game.score}
            </span>
            {game.combo > 1 && (
              <span className="text-[#4ade80] font-bold">
                COMBO x{game.combo}
              </span>
            )}
          </div>
        </div>

        {/* Chef House Line Strip */}
        <div className="px-5 py-3 bg-[#140e18] border-b border-[#3f293c] flex items-center gap-3.5">
          <div className="w-12 h-12 border-2 border-[#f59e0b] overflow-hidden shrink-0 bg-[#0e1016]">
            <AssetImage
              src={getHouseAsset('house', hasSteelBall)}
              alt="Chef Dr. House"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#f59e0b]">
              Head Pastry Diagnostician · Dr. House
            </p>
            <p className="text-sm text-[#f1f5f9] leading-snug">
              &ldquo;{game.chefHouseLine}&rdquo;
            </p>
          </div>
        </div>

        {/* Kitchen Body */}
        {game.phase === 'intro' && (
          <div className="p-6 sm:p-10 text-center space-y-6">
            <div className="max-w-2xl mx-auto space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#fb7185]">
                Final Pre-Party Emergency · 4 Kitchen Stations
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-[#f8f6f0]">
                Bake Julia’s 20th Birthday Cake!
              </h2>
              <p className="text-sm sm:text-base text-[#e2e8f0] leading-relaxed">
                Hospital management forgot the bakery pickup. Complete all four
                Cooking Mama style stations with Dr. House before opening your
                birthday card:
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
              {[
                { step: '01', name: 'Whisk Batter', note: 'Hit rhythm center' },
                { step: '02', name: 'Golden Bake', note: 'Pull at 58°–82°' },
                { step: '03', name: '20th Frosting', note: 'Place 5 toppings' },
                { step: '04', name: 'Precision Cut', note: 'Dead-center slice' },
              ].map((card) => (
                <div
                  key={card.step}
                  className="p-3.5 bg-[#120d16] border border-[#4a3248]"
                >
                  <p className="font-mono text-xs text-[#f59e0b] font-bold">
                    {card.step}.
                  </p>
                  <p className="font-display text-xl font-bold uppercase text-[#f8f6f0]">
                    {card.name}
                  </p>
                  <p className="text-xs text-[#cbd5e1]">{card.note}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              data-testid="bakery-start-btn"
              onClick={() => {
                playUiTick();
                setGame((prev) => ({
                  ...prev,
                  phase: 'mix',
                  chefHouseLine:
                    'Station 1: Hit SPACE or WHISK when the cursor crosses the golden rhythm zone!',
                }));
              }}
              className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[5px_5px_0px_#f59e0b] cursor-pointer"
            >
              <Utensils className="w-6 h-6" />
              <span>Start Baking!</span>
            </button>
          </div>
        )}

        {(game.phase === 'mix' ||
          game.phase === 'bake' ||
          game.phase === 'frost' ||
          game.phase === 'slice') && (
          <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Interactive Left Station Controls */}
            <div className="lg:col-span-6 space-y-5">
              {/* Station Progress Steps */}
              <div className="flex items-center gap-2 text-xs font-mono uppercase">
                {(['mix', 'bake', 'frost', 'slice'] as const).map((step, i) => {
                  const order = ['mix', 'bake', 'frost', 'slice'].indexOf(
                    game.phase
                  );
                  const active = step === game.phase;
                  const done = i < order;
                  return (
                    <span
                      key={step}
                      className={`px-2.5 py-1 border ${
                        active
                          ? 'bg-[#e11d48] border-[#f8f6f0] text-[#f8f6f0] font-bold'
                          : done
                          ? 'bg-[#14532d] border-[#22c55e] text-[#bbf7d0]'
                          : 'bg-[#120d16] border-[#334155] text-[#94a3b8]'
                      }`}
                    >
                      {i + 1}. {step}
                    </span>
                  );
                })}
              </div>

              {game.phase === 'mix' && (
                <div className="p-5 bg-[#140e18] border-2 border-[#f59e0b] space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-3xl font-extrabold uppercase text-[#f8f6f0]">
                      Station 1 · Whisk Vanilla Batter
                    </h2>
                    <span className="font-mono text-sm font-bold text-[#f59e0b] tabular-nums">
                      {game.mixProgress}%
                    </span>
                  </div>

                  {/* Mix Progress Fill */}
                  <div className="h-4 bg-[#090b10] border border-[#475569] overflow-hidden">
                    <div
                      className="h-full bg-[#f59e0b] transition-all duration-150"
                      style={{ width: `${game.mixProgress}%` }}
                    />
                  </div>

                  {/* Rhythm Sweet-Spot Bar */}
                  <div className="space-y-1.5">
                    <p className="font-mono text-xs text-[#cbd5e1]">
                      Whisk inside the GOLD zone for +20% boost:
                    </p>
                    <div className="relative h-8 bg-[#090b10] border-2 border-[#475569]">
                      <div
                        className="absolute inset-y-0 bg-[#f59e0b]/35 border-x-2 border-[#f59e0b]"
                        style={{ left: '30%', width: '40%' }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-2 bg-[#f8f6f0] shadow-[0_0_8px_#fff]"
                        style={{ left: `calc(${mixOsc}% - 4px)` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="bakery-whisk-btn"
                    onClick={handleWhiskAction}
                    className="w-full py-3.5 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] cursor-pointer"
                  >
                    Whisk Batter! [Space]
                  </button>
                </div>
              )}

              {game.phase === 'bake' && (
                <div className="p-5 bg-[#140e18] border-2 border-[#f59e0b] space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-3xl font-extrabold uppercase text-[#f8f6f0] flex items-center gap-2">
                      <Flame className="w-6 h-6 text-[#f59e0b]" />
                      <span>Station 2 · Golden Oven</span>
                    </h2>
                    <span className="font-mono text-lg font-bold text-[#fde047] tabular-nums">
                      {Math.round(game.ovenHeat)}°
                    </span>
                  </div>

                  <p className="font-mono text-xs text-[#cbd5e1]">
                    Pull the cake out when the temperature hits{' '}
                    <strong className="text-[#4ade80]">58°–82°</strong>!
                  </p>

                  <div className="relative h-10 bg-[#090b10] border-2 border-[#475569]">
                    <div
                      className="absolute inset-y-0 bg-[#22c55e]/35 border-x-2 border-[#4ade80]"
                      style={{ left: '58%', width: '24%' }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-2.5 bg-[#fde047]"
                      style={{ left: `calc(${game.ovenHeat}% - 5px)` }}
                    />
                  </div>

                  <button
                    type="button"
                    data-testid="bakery-pull-btn"
                    onClick={handleOvenPull}
                    className="w-full py-3.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#0e1016] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
                  >
                    Pull From Oven! [Space]
                  </button>
                </div>
              )}

              {game.phase === 'frost' && (
                <div className="p-5 bg-[#140e18] border-2 border-[#f59e0b] space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-3xl font-extrabold uppercase text-[#f8f6f0]">
                      Station 3 · Frosting &amp; Candles
                    </h2>
                    <span className="font-mono text-sm font-bold text-[#4ade80] tabular-nums">
                      {placedCount} / {game.frostingSpots.length}
                    </span>
                  </div>
                  <p className="text-sm text-[#e2e8f0]">
                    Tap all 5 frosting &amp; candle placements on the buttons
                    below (or press keys 1–5 / Space):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {game.frostingSpots.map((spot, idx) => (
                      <button
                        key={spot.id}
                        type="button"
                        disabled={spot.placed}
                        data-testid={`frost-spot-${spot.id}`}
                        onClick={() => handlePlaceSpot(spot.id)}
                        className={`px-3.5 py-2.5 text-left font-mono text-xs font-bold uppercase border transition-colors ${
                          spot.placed
                            ? 'bg-[#14532d]/60 border-[#22c55e] text-[#bbf7d0] opacity-75 cursor-default'
                            : 'bg-[#2a1829] hover:bg-[#e11d48] border-[#f59e0b] text-[#f8f6f0] cursor-pointer'
                        }`}
                      >
                        [{idx + 1}] {spot.placed ? '✓ ' : '+ '}
                        {spot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {game.phase === 'slice' && (
                <div className="p-5 bg-[#140e18] border-2 border-[#f59e0b] space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-3xl font-extrabold uppercase text-[#f8f6f0]">
                      Station 4 · Precision Birthday Slice
                    </h2>
                    <span className="font-mono text-sm font-bold text-[#fb7185] tabular-nums">
                      {Math.round(game.sliceCursor)}%
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[#cbd5e1]">
                    Slice right inside the center Golden Ratio bullseye
                    (40%–60%)!
                  </p>
                  <div className="relative h-10 bg-[#090b10] border-2 border-[#475569]">
                    <div
                      className="absolute inset-y-0 bg-[#f59e0b]/40 border-x-2 border-[#fde047]"
                      style={{ left: '40%', width: '20%' }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-2 bg-[#fb7185] shadow-[0_0_8px_#fb7185]"
                      style={{ left: `calc(${game.sliceCursor}% - 4px)` }}
                    />
                  </div>
                  <button
                    type="button"
                    data-testid="bakery-slice-btn"
                    onClick={handleSliceAction}
                    className="w-full py-3.5 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] cursor-pointer"
                  >
                    Slice Cake! [Space]
                  </button>
                </div>
              )}
            </div>

            {/* Live Visual 20th Cake Preview SVG */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center p-4 bg-[#120c15] border border-[#3f293c]">
              <CakePreviewSvg
                phase={game.phase}
                mixProgress={game.mixProgress}
                frostingSpots={game.frostingSpots.map((s) => ({
                  id: s.id,
                  placed: s.placed,
                }))}
                sliced={false}
              />
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-[#f59e0b]">
                {game.phase === 'mix' && 'Mixing Velvet Sponge Batter...'}
                {game.phase === 'bake' && 'Baking in Princeton Oven...'}
                {game.phase === 'frost' &&
                  `Decorating 20th Cake (${placedCount}/5)...`}
                {game.phase === 'slice' && 'Ready for the First Slice!'}
              </p>
            </div>
          </div>
        )}

        {game.phase === 'summary' && summary && (
          <div className="p-6 sm:p-9 text-center space-y-6">
            <div className="flex flex-col items-center">
              <CakePreviewSvg
                phase="summary"
                mixProgress={100}
                frostingSpots={game.frostingSpots.map((s) => ({
                  id: s.id,
                  placed: s.placed,
                }))}
                sliced
              />
              <div className="mt-4 inline-flex items-center gap-2 px-4 py-1 border border-[#f59e0b] text-[#fde047] font-mono text-xs font-bold uppercase">
                <Award className="w-4 h-4" />
                <span>
                  Rank {summary.grade} · {summary.title}
                </span>
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-[#f8f6f0] mt-2">
                20th Birthday Cake Complete!
              </h2>
              <p className="text-sm sm:text-base text-[#cbd5e1] max-w-xl mt-2">
                {summary.chefQuote}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto font-mono tabular-nums">
              <div className="p-3 bg-[#120d16] border border-[#3f293c]">
                <div className="text-xs text-[#94a3b8]">Bake Result</div>
                <div className="text-sm font-bold text-[#fde047]">
                  +{game.bakeScore} pts
                </div>
              </div>
              <div className="p-3 bg-[#120d16] border border-[#3f293c]">
                <div className="text-xs text-[#94a3b8]">Slice Result</div>
                <div className="text-sm font-bold text-[#fb7185]">
                  +{game.sliceScore} pts
                </div>
              </div>
              <div className="p-3 bg-[#120d16] border border-[#3f293c]">
                <div className="text-xs text-[#94a3b8]">Rewards</div>
                <div className="text-sm font-bold text-[#4ade80]">
                  +{summary.charmBonus} Chm · +{summary.gutsBonus} Gts
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="bakery-finish-btn"
              onClick={() => {
                playUiTick();
                onComplete(summary);
              }}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#0e1016] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>
                {isArcadeReplay ? 'Return to Title Screen' : 'Bring Cake to Party!'}
              </span>
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

function CakePreviewSvg({
  phase,
  mixProgress,
  frostingSpots,
  sliced,
}: {
  phase: BakeryState['phase'];
  mixProgress: number;
  frostingSpots: Array<{ id: string; placed: boolean }>;
  sliced: boolean;
}) {
  const has = (id: string) => frostingSpots.some((s) => s.id === id && s.placed);

  return (
    <svg
      viewBox="0 0 280 220"
      className="w-60 h-48 overflow-visible"
      role="img"
      aria-label="Julia's 20th Birthday Cake preview"
    >
      {/* Porcelain Cake Stand */}
      <ellipse cx="140" cy="186" rx="108" ry="18" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
      <rect x="122" y="188" width="36" height="18" fill="#94a3b8" />
      <ellipse cx="140" cy="206" rx="58" ry="8" fill="#cbd5e1" />

      {phase === 'mix' ? (
        <g>
          {/* Mixing Bowl */}
          <path
            d="M58 108 C58 175 222 175 222 108 Z"
            fill="#334155"
            stroke="#f8f6f0"
            strokeWidth="3"
          />
          <ellipse cx="140" cy="108" rx="82" ry="18" fill="#1e293b" stroke="#f8f6f0" strokeWidth="3" />
          <ellipse
            cx="140"
            cy="112"
            rx={50 + mixProgress * 0.25}
            ry={11 + mixProgress * 0.04}
            fill="#fde68a"
          />
          {/* Whisk */}
          <path d="M140 42 L140 112" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
          <circle cx="140" cy="112" r="14" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
        </g>
      ) : (
        <g>
          {/* Golden Sponge Body */}
          <rect
            x="62"
            y="104"
            width="156"
            height="76"
            rx="14"
            fill={phase === 'bake' ? '#f59e0b' : '#eab308'}
            stroke="#78350f"
            strokeWidth="3"
          />
          <ellipse
            cx="140"
            cy="104"
            rx="78"
            ry="18"
            fill={has('cream_ring') ? '#fff1f2' : '#fde047'}
            stroke="#78350f"
            strokeWidth="2.5"
          />

          {/* Strawberry Whip Drizzle */}
          {has('cream_ring') && (
            <path
              d="M62 110 Q80 135 98 114 Q118 140 140 114 Q162 140 182 114 Q200 135 218 110 L218 104 L62 104 Z"
              fill="#fff1f2"
              stroke="#fb7185"
              strokeWidth="2.5"
            />
          )}

          {/* Joestar Birthmark Star Berry */}
          {has('star_berry') && (
            <path
              d="M92 94 L96 102 L105 103 L98 109 L100 118 L92 113 L84 118 L86 109 L79 103 L88 102 Z"
              fill="#e11d48"
              stroke="#f8f6f0"
              strokeWidth="1.5"
            />
          )}

          {/* Gold Chocobo Berry */}
          {has('chocobo_mint') && (
            <g>
              <circle cx="188" cy="105" r="10" fill="#f59e0b" stroke="#f8f6f0" strokeWidth="2" />
              <path d="M188 95 L195 87" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}

          {/* Golden Candle "2" */}
          {has('candle_two') && (
            <g>
              <rect x="113" y="54" width="12" height="44" rx="3" fill="#e11d48" stroke="#f8f6f0" strokeWidth="2" />
              <text x="119" y="84" textAnchor="middle" fill="#fde047" fontSize="16" fontWeight="bold">
                2
              </text>
              <ellipse cx="119" cy="44" rx="5" ry="9" fill="#fde047" />
            </g>
          )}

          {/* Golden Candle "0" */}
          {has('candle_zero') && (
            <g>
              <rect x="151" y="54" width="12" height="44" rx="3" fill="#e11d48" stroke="#f8f6f0" strokeWidth="2" />
              <text x="157" y="84" textAnchor="middle" fill="#fde047" fontSize="16" fontWeight="bold">
                0
              </text>
              <ellipse cx="157" cy="44" rx="5" ry="9" fill="#fde047" />
            </g>
          )}

          {/* Clean Party Slice Line */}
          {sliced && (
            <path
              d="M140 104 L168 178"
              stroke="#e11d48"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
          )}
        </g>
      )}
    </svg>
  );
}
