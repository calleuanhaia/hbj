import { useEffect, useState } from 'react';
import { ChevronRight, FastForward } from 'lucide-react';
import { AssetImage, GAME_ASSETS } from './AssetImage';
import {
  playAllOutAttack,
  playToBeContinuedChime,
  playUiTick,
} from '../game/audio';
import { getStandDefinition } from '../game/combatEngine';
import { createHospitalExitMangaPanels } from '../game/storyData';
import { MangaPanelBeat, StandId } from '../game/types';

interface JoJoMangaCutsceneProps {
  standId: StandId;
  hasSteelBall?: boolean;
  isBlocked?: boolean;
  onComplete: () => void;
}

function MangaSpeechBubble({
  panel,
}: {
  panel: MangaPanelBeat;
}) {
  return (
    <div className="bg-[#ffffff] text-[#0a0a0d] border-[3px] border-[#0a0a0d] shadow-[4px_4px_0px_#0a0a0d] px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1">
        <span className="font-bold text-[#0a0a0d]">{panel.speaker}</span>
        {panel.narration && (
          <span className="text-[10px] font-bold text-[#b45309] truncate">
            {panel.narration}
          </span>
        )}
      </div>
      <p className="text-sm sm:text-base font-bold leading-snug text-[#0a0a0d]">
        {panel.speechText}
      </p>
    </div>
  );
}

export function JoJoMangaCutscene({
  standId,
  hasSteelBall = false,
  isBlocked = false,
  onComplete,
}: JoJoMangaCutsceneProps) {
  const standDef = getStandDefinition(standId);
  const panels = createHospitalExitMangaPanels(standDef.name, hasSteelBall);

  // 0 -> panel 1 shown, 1 -> panels 1+2 (page 1), 2 -> panel 3 (page 2), 3 -> panels 3+4 (page 2 complete)
  const [step, setStep] = useState(0);

  const activePage: 1 | 2 = step < 2 ? 1 : 2;
  const isFinalPanel = step >= panels.length - 1;
  const pagePanels = panels.filter((p) => p.page === activePage);

  const handleAdvance = () => {
    if (isFinalPanel) {
      playAllOutAttack();
      onComplete();
    } else {
      const nextStep = Math.min(panels.length - 1, step + 1);
      if (nextStep === panels.length - 1) {
        playToBeContinuedChime();
      } else {
        playUiTick();
      }
      setStep(nextStep);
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
      {/* Subtle Screentone Halftone Outer Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(#f8f6f0 1.25px, transparent 1.25px)',
          backgroundSize: '12px 12px',
        }}
      />

      {/* Japanese Manga Paper Spread Container */}
      <section
        aria-live="polite"
        data-manga-page={activePage}
        className="relative z-10 max-w-6xl w-full bg-[#f4efe6] border-[4px] border-[#0a0a0d] shadow-[10px_10px_0px_#e11d48] p-4 sm:p-6"
      >
        {/* Top Manga Chapter Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#0a0a0d] pb-3 mb-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="bg-[#0a0a0d] text-[#f8f6f0] font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider px-3 py-0.5">
              LARPERSONA · ACT {activePage}
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-[#334155] font-bold">
              Hospital Exit Cutscene · Page {activePage} / 2 · Panel {step + 1} /{' '}
              {panels.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onComplete();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#ffffff] hover:bg-[#fee2e2] text-[#0a0a0d] font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#0a0a0d] cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Skip Cutscene</span>
          </button>
        </div>

        {/* 2-Panel Manga Page Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {pagePanels.map((panel, idxOnPage) => {
            const globalIndex = activePage === 1 ? idxOnPage : idxOnPage + 2;
            const isRevealed = step >= globalIndex;
            const isNewest = step === globalIndex;

            // Give Page 1 Panel 1 wide 7 cols & Panel 2 tall 5 cols; Page 2 Panel 3 5 cols & Panel 4 wide 7 cols
            const colSpanClass =
              activePage === 1
                ? idxOnPage === 0
                  ? 'lg:col-span-7'
                  : 'lg:col-span-5'
                : idxOnPage === 0
                ? 'lg:col-span-5'
                : 'lg:col-span-7';

            return (
              <article
                key={panel.id}
                data-manga-panel={panel.id}
                data-revealed={isRevealed ? 'true' : 'false'}
                className={`${colSpanClass} relative bg-[#ffffff] border-[4px] border-[#0a0a0d] flex flex-col justify-between transition-all duration-300 ${
                  isRevealed
                    ? isNewest
                      ? 'opacity-100 translate-y-0 shadow-[6px_6px_0px_#0a0a0d]'
                      : 'opacity-95 translate-y-0'
                    : 'opacity-20 translate-y-2'
                }`}
              >
                {/* Inked Manga Artwork Frame */}
                <div className="relative h-64 sm:h-80 lg:h-[360px] w-full bg-[#0e1016] overflow-hidden border-b-[3px] border-[#0a0a0d]">
                  <AssetImage
                    src={panel.imageSrc}
                    alt={panel.imageAlt}
                    className={`w-full h-full object-cover transition-[filter] duration-500 ${
                      panel.id === 'm2' || panel.id === 'm3'
                        ? 'object-top'
                        : 'object-center'
                    } ${
                      !isRevealed
                        ? 'grayscale contrast-125 brightness-50'
                        : panel.id === 'm4'
                        ? 'sepia-[0.88] contrast-115 brightness-95'
                        : ''
                    }`}
                    fallbackLabel={panel.speaker}
                  />

                  {/* Subtle JoJo Anime Sepia Vignette on Freeze Frame */}
                  {panel.id === 'm4' && isRevealed && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#3b2f1e]/45 via-transparent to-[#785c32]/20"
                    />
                  )}

                  {/* Katakana JoJo SFX Stamp */}
                  {isRevealed && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 bg-[#ffffff]/95 border-2 border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d] -rotate-3"
                    >
                      <div
                        className="font-display text-2xl sm:text-3xl font-black tracking-widest leading-none"
                        style={{ color: panel.sfxColor }}
                      >
                        {panel.sfxKana}
                      </div>
                      <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#0a0a0d] text-center">
                        {panel.sfxMeaning}
                      </div>
                    </div>
                  )}

                  {/* Authentic JoJo Anime "To Be Continued" Arrow */}
                  {panel.id === 'm4' && isRevealed && (
                    <div className="pointer-events-none absolute bottom-3 left-3 w-56 sm:w-68 animate-to-be-continued drop-shadow-[4px_4px_0px_rgba(10,10,13,0.85)]">
                      <AssetImage
                        src={GAME_ASSETS.toBeContinued}
                        alt="To Be Continued"
                        className="w-full h-auto object-contain"
                        fallbackLabel="To Be Continued"
                      />
                    </div>
                  )}
                </div>

                {/* Speech Bubble Footer */}
                <div className="p-3 bg-[#f8f6f0]">
                  {isRevealed ? (
                    <MangaSpeechBubble panel={panel} />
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
            {panels.map((p, idx) => (
              <span
                key={p.id}
                className={`h-2.5 w-8 border border-[#0a0a0d] transition-colors ${
                  idx <= step ? 'bg-[#e11d48]' : 'bg-[#ffffff]'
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
            data-manga-next="true"
            onClick={handleAdvance}
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-2xl font-extrabold uppercase tracking-wider border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] cursor-pointer transition-transform active:translate-y-0.5"
          >
            <span>
              {isFinalPanel
                ? hasSteelBall
                  ? 'Ride into the Steel Ball Run!!'
                  : 'Ascend Mt. Differential!'
                : step === 1
                ? 'Turn Manga Page'
                : 'Next Panel'}
            </span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </main>
  );
}
