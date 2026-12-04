import { useEffect, useState } from 'react';
import { ChevronRight, FastForward, Sparkles } from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import {
  playLevelUp,
  playSlash,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';

interface StandArrowCutsceneProps {
  hasSteelBall?: boolean;
  isBlocked?: boolean;
  onComplete: () => void;
}

interface ArrowPanel {
  id: string;
  imageSrc: string;
  imageAlt: string;
  speaker: string;
  narration: string;
  speechText: string;
  sfxKana: string;
  sfxMeaning: string;
  sfxColor: string;
  isPierce?: boolean;
  isAwaken?: boolean;
}

function buildArrowPanels(hasSteelBall: boolean): ArrowPanel[] {
  return [
    {
      id: 'arrow_1',
      imageSrc: getHouseAsset('houseSmugArrow', hasSteelBall),
      imageAlt:
        'Dr. Gregory House smirking smugly with the golden Stand Arrow over his shoulder',
      speaker: 'Dr. Gregory House',
      narration: 'EXAM ROOM 2 · STAND PROCEDURE',
      speechText:
        'Hold still, Julia. Health insurance definitely does not cover Stand awakenings, so I am billing this under "routine birthday shot."',
      sfxKana: 'スッ…',
      sfxMeaning: 'DRAW ARROW',
      sfxColor: '#d97706',
    },
    {
      id: 'arrow_2',
      imageSrc: getHouseAsset('houseArrow', hasSteelBall),
      imageAlt: 'Close-up flash of the golden Stand Arrow piercing Julia’s wrist',
      speaker: 'Julia',
      narration: 'CRITICAL PUNCTURE · GOLDEN VIRUS',
      speechText:
        'OW—wait a second! Why does my arm feel like a bass drop, and why are floating Japanese letters appearing around the exam table?!',
      sfxKana: 'ドゴォォ!!',
      sfxMeaning: 'PIERCE!!',
      sfxColor: '#e11d48',
      isPierce: true,
    },
    {
      id: 'arrow_3',
      imageSrc: GAME_ASSETS.mangaJuliaStand,
      imageAlt: 'Julia awakening her Stand aura in dramatic JoJo manga style',
      speaker: 'Dr. Gregory House',
      narration: hasSteelBall
        ? 'STEEL BALL RESONANCE · PART 7'
        : 'VITAL SIGNS: 100% BIZARRE',
      speechText: hasSteelBall
        ? 'Textbook Golden Spin reaction! Zero tetanus, pure Steel Ball Run resonance. Now let’s spin the Part 7 Stand Lottery!'
        : 'Textbook reaction. Zero tetanus, maximum charisma. Now let’s spin the Stand Arrow Lottery and see which Stand answered your call!',
      sfxKana: 'ゴゴゴゴ',
      sfxMeaning: 'AWAKENING',
      sfxColor: '#9333ea',
      isAwaken: true,
    },
  ];
}

export function StandArrowCutscene({
  hasSteelBall = false,
  isBlocked = false,
  onComplete,
}: StandArrowCutsceneProps) {
  const arrowPanels = buildArrowPanels(hasSteelBall);
  const [step, setStep] = useState(0);
  const [pierceFlash, setPierceFlash] = useState(false);

  const isFinal = step >= arrowPanels.length - 1;

  const handleAdvance = () => {
    if (isFinal) {
      playLevelUp();
      onComplete();
      return;
    }

    const nextStep = step + 1;
    setStep(nextStep);

    if (nextStep === 1) {
      playSlash();
      playWeaknessHit();
      setPierceFlash(true);
      window.setTimeout(() => setPierceFlash(false), 380);
    } else if (nextStep === 2) {
      playLevelUp();
    } else {
      playUiTick();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlocked) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <main className="relative min-h-screen w-full bg-[#11131a] text-[#0a0a0d] pt-16 pb-6 px-3 sm:px-6 flex items-center justify-center overflow-hidden">
      {/* Halftone Manga Screentone Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#f8f6f0 1.25px, transparent 1.25px)',
          backgroundSize: '12px 12px',
        }}
      />

      {/* Golden Impact Flash on Arrow Strike */}
      {pierceFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-[#facc15]/55 transition-opacity"
        />
      )}

      <section
        aria-live="polite"
        className={`relative z-10 max-w-6xl w-full bg-[#f4efe6] border-[4px] border-[#0a0a0d] shadow-[10px_10px_0px_#f59e0b] p-4 sm:p-6 ${
          pierceFlash ? 'animate-hit-shake' : ''
        }`}
      >
        {/* Top Manga Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#0a0a0d] pb-3 mb-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="bg-[#0a0a0d] text-[#facc15] font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider px-3 py-0.5">
              STAND AWAKENING · THE ARROW
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-[#334155] font-bold">
              Exam Room 2 Cutscene · Panel {step + 1} / {arrowPanels.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onComplete();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#ffffff] hover:bg-[#fef3c7] text-[#0a0a0d] font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#0a0a0d] cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Skip Cutscene</span>
          </button>
        </div>

        {/* 3-Panel Manga Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {arrowPanels.map((panel, idx) => {
            const isRevealed = step >= idx;
            const isNewest = step === idx;

            return (
              <article
                key={panel.id}
                className={`relative bg-[#ffffff] border-[4px] border-[#0a0a0d] flex flex-col justify-between transition-all duration-300 ${
                  isRevealed
                    ? isNewest
                      ? 'opacity-100 translate-y-0 shadow-[6px_6px_0px_#e11d48]'
                      : 'opacity-95 translate-y-0'
                    : 'opacity-25 translate-y-2'
                }`}
              >
                <div className="relative h-60 sm:h-72 w-full bg-[#0e1016] overflow-hidden border-b-[3px] border-[#0a0a0d]">
                  <AssetImage
                    src={panel.imageSrc}
                    alt={panel.imageAlt}
                    className={`w-full h-full object-cover object-top transition-all duration-500 ${
                      !isRevealed
                        ? 'grayscale contrast-125 brightness-50'
                        : panel.isPierce
                          ? 'scale-110 contrast-125 saturate-150'
                          : panel.isAwaken
                            ? 'contrast-125'
                            : ''
                    }`}
                    fallbackLabel={panel.speaker}
                  />

                  {/* Dramatic Arrow Strike Slash SVG on Panel 2 */}
                  {panel.isPierce && isRevealed && (
                    <svg
                      viewBox="0 0 300 260"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      aria-hidden="true"
                    >
                      <polygon
                        points="15,245 280,15 295,30 35,255"
                        fill="#facc15"
                        opacity="0.85"
                      />
                      <polygon
                        points="40,250 285,25 290,32 55,255"
                        fill="#ffffff"
                        opacity="0.95"
                      />
                    </svg>
                  )}

                  {/* Golden Stand Aura Vignette on Panel 3 */}
                  {panel.isAwaken && isRevealed && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#e11d48]/35 via-transparent to-[#facc15]/25"
                    />
                  )}

                  {isRevealed && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 bg-[#ffffff]/95 border-2 border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d] -rotate-3"
                    >
                      <div
                        className="font-display text-2xl font-black tracking-widest leading-none"
                        style={{ color: panel.sfxColor }}
                      >
                        {panel.sfxKana}
                      </div>
                      <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#0a0a0d] text-center">
                        {panel.sfxMeaning}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3 bg-[#f8f6f0] flex-1 flex flex-col justify-center">
                  {isRevealed ? (
                    <div className="bg-[#ffffff] text-[#0a0a0d] border-[3px] border-[#0a0a0d] shadow-[4px_4px_0px_#0a0a0d] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider mb-1">
                        <span className="font-bold text-[#0a0a0d]">{panel.speaker}</span>
                        <span className="font-bold text-[#b45309] truncate">
                          {panel.narration}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold leading-snug text-[#0a0a0d]">
                        {panel.speechText}
                      </p>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-[#94a3b8] px-3 py-4 text-center font-mono text-xs uppercase tracking-widest text-[#64748b]">
                      Next Panel Pending...
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Manga Action Bar */}
        <div className="mt-4 pt-3 border-t-[3px] border-[#0a0a0d] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {arrowPanels.map((p, idx) => (
              <span
                key={p.id}
                className={`h-2.5 w-8 border border-[#0a0a0d] transition-colors ${
                  idx <= step ? 'bg-[#f59e0b]' : 'bg-[#ffffff]'
                }`}
                aria-hidden="true"
              />
            ))}
            <span className="ml-2 text-xs font-mono font-bold text-[#334155]">
              Enter / Space to advance
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdvance}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] cursor-pointer transition-transform active:translate-y-0.5"
          >
            {isFinal && <Sparkles className="w-5 h-5" />}
            <span>
              {isFinal ? 'Spin Stand Arrow Lottery!' : 'Next Panel'}
            </span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </main>
  );
}
