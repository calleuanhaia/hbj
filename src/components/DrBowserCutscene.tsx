import { useEffect, useState } from 'react';
import { ChevronRight, FastForward, Flame } from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import {
  playAllOutAttack,
  playEnemyHit,
  playSlash,
  playToBeContinuedChime,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';

interface DrBowserCutsceneProps {
  hasSteelBall: boolean;
  isBlocked?: boolean;
  onComplete: () => void;
}

type BowserSubPhase = 'persona_confrontation' | 'manga_reveal';

interface BowserPersonaBeat {
  id: string;
  speaker: string;
  role: string;
  portraitSrc: string;
  portraitAlt: string;
  memeTag: string;
  text: string;
}

interface BowserMangaPanel {
  id: string;
  speaker: string;
  narration: string;
  speechText: string;
  imageSrc: string;
  imageAlt: string;
  sfxKana: string;
  sfxMeaning: string;
  sfxColor: string;
  isSetup?: boolean;
  isClipboard?: boolean;
  isFullSpread?: boolean;
}

function buildPersonaBeats(hasSteelBall: boolean): BowserPersonaBeat[] {
  return [
    {
      id: 'bp_1',
      speaker: 'Dr. Gregory House',
      role: hasSteelBall
        ? 'Johnny-Style Diagnostician · ??????’s Hospital'
        : 'Attending Diagnostician · ??????’s Hospital',
      portraitSrc: getHouseAsset('houseSmugArrow', hasSteelBall),
      portraitAlt: 'Dr. Gregory House staring smugly at Dr. Bowser',
      memeTag: 'RESIDENCY REJECTION',
      text: 'Wait a minute... spiky shell, stolen lab coat, zero credentials. You’re the guy who applied for a medical residency at Princeton-Plainsboro because Mario kept wrecking every single Princess Peach kidnapping.',
    },
    {
      id: 'bp_2',
      speaker: 'Dr. Bowser, M.D.',
      role: 'Self-Certified Chief of ??????’s Hospital',
      portraitSrc: GAME_ASSETS.drBowserDoc,
      portraitAlt: 'Dr. Bowser wearing a white doctor coat and stethoscope',
      memeTag: 'MALPRACTICE RAGE',
      text: 'GWAHAHA!! SHUT UP, CANE GUY! You rejected my residency over a "forged medical degree," so I built MY OWN HOSPITAL right here! No Mario, no Princess rescue squads — strictly Koopas and questionable prescriptions!',
    },
    {
      id: 'bp_3',
      speaker: 'Dr. Bowser, M.D.',
      role: 'Furious Hospital Owner',
      portraitSrc: GAME_ASSETS.drBowserDoc,
      portraitAlt: 'Dr. Bowser pointing angrily about the chapter title',
      memeTag: 'CHAPTER TITLE BEEF',
      text: 'Wait — HOW DID YOU NOT KNOW THIS HOSPITAL WAS MINE?! I literally wrote my own name in giant letters right across the Chapter Title when you walked in!!',
    },
    {
      id: 'bp_4',
      speaker: 'Dr. Gregory House',
      role: 'Forensic Handwriting Check',
      portraitSrc: getHouseAsset('houseSmugTwist', hasSteelBall),
      portraitAlt: 'Smug Dr. House pointing forward before revealing the clipboard',
      memeTag: 'FORENSIC CHECKMATE',
      text: 'Oh, that’s where you’re mistaken, Bowser... Take a real good look at the sign pinned to your own clipboard.',
    },
  ];
}

function buildMangaPanels(hasSteelBall: boolean): BowserMangaPanel[] {
  return [
    {
      id: 'bm_1',
      speaker: 'Dr. Gregory House',
      narration: 'SMUG COUNTER-SETUP',
      speechText:
        'You never actually learned how to write, did you? Look closely at your hospital title!',
      imageSrc: getHouseAsset('houseSmugArrow', hasSteelBall),
      imageAlt: 'Dr. Gregory House smirking knowingly',
      sfxKana: 'ニヤリ…',
      sfxMeaning: 'CHECKMATE',
      sfxColor: '#9333ea',
      isSetup: true,
    },
    {
      id: 'bm_2',
      speaker: 'Dr. Bowser, M.D.',
      narration: 'KOOPA CALLIGRAPHY DEFENSE',
      speechText:
        'W-WHAT?! Everyone can read royal Koopa cursive!! Look right at my clipboard!!',
      imageSrc: GAME_ASSETS.drBowserDoc,
      imageAlt: 'Dr. Bowser sweating in his doctor coat',
      sfxKana: 'ザワッ…',
      sfxMeaning: 'CORNERED',
      sfxColor: '#e11d48',
    },
    {
      id: 'bm_3',
      speaker: 'Dr. Gregory House',
      narration: 'EVIDENCE EXHIBIT: BOWSER’S CLIPBOARD',
      speechText:
        'It literally says "??????’s Hospital" surrounded by crayon spikes and an angry turtle doodle!!',
      imageSrc: GAME_ASSETS.drBowserScribble,
      imageAlt: "Bowser's scribbled ??????'s Hospital clipboard",
      sfxKana: 'バァーン!!',
      sfxMeaning: 'SCRIBBLES!!',
      sfxColor: '#d97706',
      isClipboard: true,
    },
    {
      id: 'bm_4',
      speaker: 'Dr. Bowser, M.D. (Exposed)',
      narration: 'BOSS ENCOUNTER · ??????’S HOSPITAL',
      speechText:
        'IT’S ARTISTIC CURSIVE!! NOBODY LEAVES ??????’S HOSPITAL WITHOUT BEATING MY POKÉMON SQUAD AND SURVIVING DR. BOWSER!!',
      imageSrc: GAME_ASSETS.drBowserDoc,
      imageAlt: 'Furious Dr. Bowser challenging Julia and House to battle',
      sfxKana: '何?!',
      sfxMeaning: 'GWAH?! BOSS!!',
      sfxColor: '#e11d48',
      isFullSpread: true,
    },
  ];
}

export function DrBowserCutscene({
  hasSteelBall,
  isBlocked = false,
  onComplete,
}: DrBowserCutsceneProps) {
  const personaBeats = buildPersonaBeats(hasSteelBall);
  const mangaPanels = buildMangaPanels(hasSteelBall);

  const [subPhase, setSubPhase] = useState<BowserSubPhase>('persona_confrontation');
  const [introIdx, setIntroIdx] = useState(0);
  const [mangaStep, setMangaStep] = useState(0);
  const [flashTone, setFlashTone] = useState<'gold' | 'crimson' | null>(null);
  const [calloutBanner, setCalloutBanner] = useState<string | null>(null);

  const handleAdvancePersona = () => {
    if (introIdx < personaBeats.length - 1) {
      playUiTick();
      setIntroIdx((p) => p + 1);
    } else {
      playSlash();
      playWeaknessHit();
      setMangaStep(0);
      setSubPhase('manga_reveal');
    }
  };

  const handleAdvanceManga = () => {
    if (mangaStep < mangaPanels.length - 1) {
      const next = mangaStep + 1;
      setMangaStep(next);
      if (next === 2) {
        playAllOutAttack();
        playWeaknessHit();
        setFlashTone('gold');
        setCalloutBanner('??????’S HOSPITAL!!');
        window.setTimeout(() => setFlashTone(null), 420);
        window.setTimeout(() => setCalloutBanner(null), 900);
      } else if (next === mangaPanels.length - 1) {
        playEnemyHit();
        playToBeContinuedChime();
        setFlashTone('crimson');
        window.setTimeout(() => setFlashTone(null), 450);
      } else {
        playSlash();
      }
    } else {
      playAllOutAttack();
      onComplete();
    }
  };

  const handleSkipAll = () => {
    playUiTick();
    onComplete();
  };

  useEffect(() => {
    if (isBlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      if (subPhase === 'persona_confrontation') {
        handleAdvancePersona();
      } else {
        handleAdvanceManga();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // =========================================================================
  // ACT 1: PERSONA CONFRONTATION (HOUSE EXPOSES DR. BOWSER)
  // =========================================================================
  if (subPhase === 'persona_confrontation') {
    const beat = personaBeats[introIdx];
    const isLast = introIdx >= personaBeats.length - 1;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Dr. Bowser Confrontation Cutscene"
        className="fixed inset-0 z-50 w-full overflow-y-auto bg-[#0e1016] text-[#f8f6f0] flex flex-col justify-end pt-20 pb-6 px-4 sm:px-8"
      >
        {/* Backdrop */}
        <div className="pointer-events-none fixed inset-0">
          <AssetImage
            src={GAME_ASSETS.titleBg}
            alt="Hospital ward midnight backdrop"
            className="h-full w-full object-cover opacity-30"
            fallbackLabel="??????'s Hospital"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-[#0e1016]/80 to-[#0e1016]/70"
            aria-hidden="true"
          />
        </div>

        {/* Persona Crimson & Gold Diagonal Accent */}
        <svg
          viewBox="0 0 1200 600"
          className="pointer-events-none fixed inset-0 w-full h-full opacity-20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="820,0 1200,0 1200,600 640,600" fill="#e11d48" />
          <line x1="640" y1="600" x2="820" y2="0" stroke="#f59e0b" strokeWidth="4" />
        </svg>

        <div className="relative z-10 max-w-5xl w-full mx-auto flex flex-col gap-5">
          {/* Portrait + Meme Tag Row */}
          <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6">
            <div className="w-56 sm:w-64 md:w-72 shrink-0 border-2 border-[#f8f6f0] bg-[#141720] shadow-[6px_6px_0px_#e11d48] overflow-hidden">
              <AssetImage
                src={beat.portraitSrc}
                alt={beat.portraitAlt}
                className={`w-full h-72 sm:h-80 object-cover ${
                  beat.speaker.includes('Bowser') ? 'object-center' : 'object-top'
                }`}
                fallbackLabel={beat.speaker}
              />
            </div>

            <div className="flex flex-col items-start md:items-end gap-3 self-stretch justify-between">
              <button
                type="button"
                onClick={handleSkipAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141720] hover:bg-[#1e2433] border border-[#475569] text-xs font-mono uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Skip Scene</span>
              </button>

              <div className="bg-[#141720] border border-[#f59e0b] px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-[#f59e0b]">
                {beat.memeTag}
              </div>
            </div>
          </div>

          {/* Ivory Persona Dialogue Card */}
          <section
            aria-live="polite"
            className="relative bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[8px_8px_0px_#e11d48] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-3">
                <span className="bg-[#e11d48] text-[#f8f6f0] font-display text-xl sm:text-2xl font-bold uppercase tracking-wider px-4 py-1 -mt-10 border-2 border-[#11131a] shadow-[3px_3px_0px_#11131a]">
                  {beat.speaker}
                </span>
                <span className="text-xs font-mono uppercase tracking-wider text-[#475569]">
                  {beat.role}
                </span>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#475569]">
                Line {introIdx + 1} / {personaBeats.length}
              </span>
            </div>

            <p className="text-base sm:text-lg leading-relaxed font-medium text-[#11131a] max-w-3xl">
              {beat.text}
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleAdvancePersona}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider border-2 border-[#11131a] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d48]"
              >
                <span>{isLast ? 'TRIGGER MANGA REVEAL!' : 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACT 2: JOJO MANGA CLIPBOARD REVEAL -> DR. BOWSER BOSS SPREAD
  // =========================================================================
  const activePanel = mangaPanels[mangaStep];
  const isFinalPanel = mangaStep >= mangaPanels.length - 1;
  const buildupPanels = mangaPanels.filter((panel) => !panel.isFullSpread);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dr. Bowser Manga Reveal Cutscene"
      className="fixed inset-0 z-50 w-full bg-[#11131a] text-[#0a0a0d] pt-16 pb-6 px-3 sm:px-6 flex items-center justify-center overflow-y-auto"
    >
      {/* Halftone Manga Screentone Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#f8f6f0 1.25px, transparent 1.25px)',
          backgroundSize: '12px 12px',
        }}
      />

      {flashTone && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-40 transition-opacity ${
            flashTone === 'gold' ? 'bg-[#facc15]/60' : 'bg-[#e11d48]/60'
          }`}
        />
      )}

      {calloutBanner && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
          <div className="px-8 py-4 border-4 border-[#0a0a0d] shadow-[10px_10px_0px_#e11d48] bg-[#facc15] text-[#0a0a0d] font-display text-4xl sm:text-6xl font-black uppercase tracking-wider -rotate-6 animate-cut-in">
            {calloutBanner}
          </div>
        </div>
      )}

      <section
        key={activePanel.isFullSpread ? 'bowser-full-spread' : 'bowser-buildup-spread'}
        aria-live="polite"
        className={`relative z-10 max-w-6xl w-full bg-[#f4efe6] border-[4px] border-[#0a0a0d] shadow-[10px_10px_0px_#e11d48] p-4 sm:p-6 my-auto ${
          activePanel.isFullSpread || activePanel.isClipboard ? 'animate-hit-shake' : ''
        }`}
      >
        {/* Top Manga Spread Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#0a0a0d] pb-3 mb-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <span
              className={`font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider px-3 py-0.5 ${
                activePanel.isFullSpread
                  ? 'bg-[#e11d48] text-[#ffffff] border-2 border-[#0a0a0d]'
                  : activePanel.isClipboard
                    ? 'bg-[#facc15] text-[#0a0a0d] border-2 border-[#0a0a0d]'
                    : 'bg-[#0a0a0d] text-[#f8f6f0]'
              }`}
            >
              {activePanel.isFullSpread
                ? 'BOSS REVEAL · DR. BOWSER, M.D.!!'
                : activePanel.isClipboard
                  ? 'EXHIBIT: ??????’S HOSPITAL!!'
                  : 'FORENSIC REVEAL · ACT II'}
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-[#334155] font-bold">
              Beat {mangaStep + 1} / {mangaPanels.length}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSkipAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#ffffff] hover:bg-[#fee2e2] text-[#0a0a0d] font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#0a0a0d] cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Skip Cutscene</span>
          </button>
        </div>

        {!activePanel.isFullSpread ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {buildupPanels.map((panel, idx) => {
              const revealed = mangaStep >= idx;
              const newest = mangaStep === idx;

              return (
                <article
                  key={panel.id}
                  className={`relative bg-[#ffffff] border-[4px] border-[#0a0a0d] flex flex-col justify-between transition-all duration-300 ${
                    revealed
                      ? newest
                        ? panel.isClipboard
                          ? 'opacity-100 shadow-[7px_7px_0px_#d97706] ring-4 ring-[#facc15]'
                          : 'opacity-100 shadow-[6px_6px_0px_#e11d48]'
                        : 'opacity-95'
                      : 'opacity-20 translate-y-1'
                  }`}
                >
                  <div className="relative h-60 sm:h-72 w-full bg-[#0e1016] overflow-hidden border-b-[3px] border-[#0a0a0d]">
                    <AssetImage
                      src={panel.imageSrc}
                      alt={panel.imageAlt}
                      className={`w-full h-full object-cover ${
                        panel.isSetup ? 'object-top' : 'object-center'
                      } contrast-125 transition-all duration-300 ${
                        !revealed ? 'grayscale brightness-50' : ''
                      }`}
                      fallbackLabel={panel.speaker}
                    />

                    {revealed && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 ${
                          panel.isClipboard
                            ? 'bg-gradient-to-tr from-[#f59e0b]/25 via-transparent to-[#e11d48]/20'
                            : 'bg-gradient-to-t from-[#0a0a0d]/35 via-transparent to-transparent'
                        }`}
                      />
                    )}

                    {revealed && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-3 right-3 px-3 py-1 bg-[#ffffff]/95 border-2 border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d] -rotate-3"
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
                  </div>

                  <div className="p-3 bg-[#f8f6f0]">
                    {revealed ? (
                      <div
                        className={`border-[3px] border-[#0a0a0d] shadow-[4px_4px_0px_#0a0a0d] px-3 py-2.5 ${
                          panel.isClipboard ? 'bg-[#fef3c7]' : 'bg-[#ffffff]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider mb-1">
                          <span className="font-bold text-[#0a0a0d]">{panel.speaker}</span>
                          <span className="font-bold text-[#b45309] truncate">
                            {panel.narration}
                          </span>
                        </div>
                        <p className="text-sm sm:text-base font-bold leading-snug text-[#0a0a0d]">
                          {panel.speechText}
                        </p>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-[#94a3b8] px-3 py-4 text-center font-mono text-xs uppercase tracking-widest text-[#64748b]">
                        Next Manga Panel...
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <article className="relative border-[4px] border-[#0a0a0d] overflow-hidden bg-[#0e1016] shadow-[10px_10px_0px_#e11d48] ring-4 ring-[#e11d48]">
            <div className="relative h-72 sm:h-[25rem] w-full overflow-hidden border-b-[4px] border-[#0a0a0d]">
              <AssetImage
                src={activePanel.imageSrc}
                alt={activePanel.imageAlt}
                className="w-full h-full object-cover object-center scale-105 contrast-125"
                fallbackLabel={activePanel.speaker}
              />

              {/* JoJo Speedlines SVG */}
              <svg
                viewBox="0 0 1200 500"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
              >
                <line x1="0" y1="0" x2="480" y2="230" stroke="#e11d48" strokeWidth="4" />
                <line x1="0" y1="140" x2="450" y2="250" stroke="#ffffff" strokeWidth="2" />
                <line x1="0" y1="480" x2="470" y2="280" stroke="#f59e0b" strokeWidth="5" />
                <line x1="1200" y1="0" x2="720" y2="230" stroke="#e11d48" strokeWidth="4" />
                <line x1="1200" y1="180" x2="740" y2="250" stroke="#ffffff" strokeWidth="2" />
                <line x1="1200" y1="500" x2="720" y2="290" stroke="#f59e0b" strokeWidth="5" />
              </svg>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#e11d48]/45 via-transparent to-[#f59e0b]/25"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-4 bg-[#0a0a0d]/90 text-[#facc15] border-2 border-[#facc15] px-3 py-1.5 -rotate-3 shadow-[4px_4px_0px_#0a0a0d]"
              >
                <span className="font-display text-2xl sm:text-3xl font-black tracking-widest">
                  ゴゴゴゴ!!
                </span>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 right-4 px-4 py-2 bg-[#ffffff]/95 border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] -rotate-6 scale-105"
              >
                <div
                  className="font-display text-4xl sm:text-5xl font-black tracking-widest leading-none"
                  style={{ color: activePanel.sfxColor }}
                >
                  {activePanel.sfxKana}
                </div>
                <div className="text-xs font-mono font-bold uppercase tracking-widest text-[#0a0a0d] text-center mt-0.5">
                  {activePanel.sfxMeaning}
                </div>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-4 border-[3px] border-[#0a0a0d] px-4 py-1.5 shadow-[4px_4px_0px_#0a0a0d] -rotate-2 font-display text-xl sm:text-2xl font-black uppercase tracking-wider bg-[#facc15] text-[#0a0a0d]"
              >
                CHIEF OF ??????’S HOSPITAL!!
              </div>
            </div>

            <div className="p-4 sm:p-5 bg-[#ffe4e6]">
              <div className="bg-[#ffffff] border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider mb-1">
                    <span className="bg-[#0a0a0d] text-[#f8f6f0] px-2 py-0.5 font-bold">
                      {activePanel.speaker}
                    </span>
                    <span className="font-bold text-[#b45309]">
                      {activePanel.narration}
                    </span>
                  </div>
                  <p className="font-display text-xl sm:text-2xl font-black uppercase tracking-wide leading-tight text-[#0a0a0d]">
                    {activePanel.speechText}
                  </p>
                </div>

                <div className="shrink-0 bg-[#0a0a0d] text-[#ef4444] border-2 border-[#ef4444] px-4 py-2 font-display text-2xl sm:text-3xl font-black tracking-wider shadow-[4px_4px_0px_#facc15] -rotate-2 self-start sm:self-center">
                  LV.30 BOSS
                </div>
              </div>
            </div>
          </article>
        )}

        {/* Bottom Manga Action Bar */}
        <div className="mt-4 pt-3 border-t-[3px] border-[#0a0a0d] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {mangaPanels.map((p, idx) => (
              <span
                key={p.id}
                className={`h-2.5 w-8 border border-[#0a0a0d] transition-colors ${
                  idx <= mangaStep ? 'bg-[#e11d48]' : 'bg-[#ffffff]'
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
            onClick={handleAdvanceManga}
            className="inline-flex items-center gap-2 px-7 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#ffffff] font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider border-[3px] border-[#0a0a0d] shadow-[5px_5px_0px_#0a0a0d] cursor-pointer"
          >
            {isFinalPanel && <Flame className="w-5 h-5 text-[#fef08a]" />}
            <span>
              {isFinalPanel
                ? 'Battle Dr. Bowser!!'
                : mangaStep === 1
                  ? 'SHOW HIS CLIPBOARD!!'
                  : 'Next Panel'}
            </span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </div>
  );
}
