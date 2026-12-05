import { useEffect, useState } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import { StandArtwork } from './StandArtwork';
import { getSkillsForStand, getStandDefinition } from '../game/combatEngine';
import {
  playAllOutAttack,
  playLevelUp,
  playUiTick,
  playWeaknessHit,
} from '../game/audio';

export type StandEvolutionKind =
  | 'tusk_act_4'
  | 'd4c_love_train'
  | 'gold_experience_requiem';

interface StandEvolutionOverlayProps {
  kind: StandEvolutionKind;
  hasSteelBall?: boolean;
  isBlocked?: boolean;
  onComplete: () => void;
}

export function StandEvolutionOverlay({
  kind,
  hasSteelBall = false,
  isBlocked = false,
  onComplete,
}: StandEvolutionOverlayProps) {
  const [beat, setBeat] = useState<0 | 1 | 2>(0);
  const [flashTone, setFlashTone] = useState<'gold' | 'crimson' | null>('gold');

  const isAct4 = kind === 'tusk_act_4';
  const isLoveTrain = kind === 'd4c_love_train';
  const isRequiem = kind === 'gold_experience_requiem';
  const baseStandId = isAct4 ? 'tusk' : isLoveTrain ? 'd4c' : 'gold_experience';
  const evolvedStandId = kind;
  const baseStand = getStandDefinition(baseStandId);
  const evolvedStand = getStandDefinition(evolvedStandId);
  const evolvedSkills = getSkillsForStand(evolvedStandId);

  useEffect(() => {
    playWeaknessHit();
    const t = window.setTimeout(() => setFlashTone(null), 420);
    return () => window.clearTimeout(t);
  }, []);

  const handleAdvance = () => {
    if (isBlocked) return;
    if (beat === 0) {
      playUiTick();
      playAllOutAttack();
      setFlashTone('crimson');
      window.setTimeout(() => setFlashTone(null), 400);
      setBeat(1);
    } else if (beat === 1) {
      playLevelUp();
      playAllOutAttack();
      setFlashTone('gold');
      window.setTimeout(() => setFlashTone(null), 450);
      setBeat(2);
    } else {
      playUiTick();
      onComplete();
    }
  };

  useEffect(() => {
    if (isBlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const accentBorder = isAct4
    ? 'border-[#ec4899]'
    : isLoveTrain
      ? 'border-[#38bdf8]'
      : 'border-[#fbbf24]';
  const accentShadow = isAct4
    ? 'shadow-[8px_8px_0px_#facc15]'
    : isLoveTrain
      ? 'shadow-[8px_8px_0px_#facc15]'
      : 'shadow-[8px_8px_0px_#e11d48]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${evolvedStand.name} Awakening Cutscene`}
      className="fixed inset-0 z-50 bg-[#0e1016]/95 flex justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {flashTone && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[60] transition-opacity ${
            flashTone === 'gold' ? 'bg-[#facc15]/55' : 'bg-[#e11d48]/50'
          }`}
        />
      )}

      {/* Background Halftone / Menacing Kanji Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage: isAct4
            ? 'radial-gradient(circle at 50% 45%, rgba(236,72,153,0.45), transparent 65%)'
            : isLoveTrain
              ? 'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.45), transparent 65%)'
              : 'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.45), transparent 65%)',
        }}
      />

      <section
        key={`evo-beat-${beat}`}
        className={`relative z-10 my-auto w-full max-w-4xl bg-[#141720] border-4 ${accentBorder} ${accentShadow} p-5 sm:p-8 text-[#f8f6f0] ${
          beat === 0 || beat === 2 ? 'animate-hit-shake' : ''
        }`}
      >
        {/* Top Manga Strip Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] pb-3 mb-5">
          <div className="flex items-center gap-2">
            <Sparkles
              className="w-5 h-5"
              style={{ color: evolvedStand.accentColor }}
            />
            <span className="font-mono text-xs uppercase tracking-widest font-bold text-[#f59e0b]">
              {isAct4
                ? 'Steel Ball Run · Saint’s Corpse Awakening'
                : isLoveTrain
                  ? 'Steel Ball Run · Ticket to Ride Awakening'
                  : 'Golden Wind · Requiem Awakening'}
            </span>
          </div>
          <span className="font-mono text-xs uppercase tracking-widest text-[#94a3b8]">
            Beat {beat + 1} / 3 · ゴゴゴゴ
          </span>
        </div>

        {/* Beat 0: Trigger Moment */}
        {beat === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="relative w-52 h-52 sm:w-60 sm:h-60 bg-[#0e1016] border-2 border-[#f8f6f0] animate-hit-shake flex items-center justify-center overflow-hidden">
                <StandArtwork
                  standId={baseStandId}
                  overdrive
                  size="lg"
                  className="w-full h-full"
                />
                {isRequiem && (
                  <>
                    <svg
                      viewBox="0 0 240 240"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      aria-hidden="true"
                    >
                      <polygon
                        points="195,12 228,45 92,182 58,148"
                        fill="#facc15"
                        opacity="0.72"
                      />
                      <line
                        x1="215"
                        y1="25"
                        x2="90"
                        y2="150"
                        stroke="#ffffff"
                        strokeWidth="6"
                      />
                      <polygon
                        points="70,170 112,156 84,128"
                        fill="#e11d48"
                        stroke="#fde047"
                        strokeWidth="2.5"
                      />
                    </svg>
                    <div className="pointer-events-none absolute top-2 right-2 bg-[#ffffff] text-[#e11d48] border-2 border-[#0a0a0d] px-2 py-0.5 font-display text-lg font-black -rotate-6">
                      貫通!!
                    </div>
                  </>
                )}
              </div>
              <span className="mt-2 font-mono text-xs uppercase tracking-widest text-[#cbd5e1]">
                {baseStand.name} · Resonance Critical
              </span>
            </div>

            <div className="md:col-span-7 flex flex-col gap-3">
              <div className="inline-block self-start px-3 py-1 bg-[#e11d48] text-[#f8f6f0] font-display text-xl font-extrabold uppercase tracking-wider border border-[#f8f6f0]">
                {isAct4
                  ? 'ALL 7 SAINT’S CORPSE PARTS ASSEMBLED!'
                  : isLoveTrain
                    ? 'ALL 7 SAINT’S CORPSE PARTS · LIGHT GAP!'
                    : 'REQUIEM ARROW PIERCES GOLD EXPERIENCE!'}
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-wide leading-none">
                {isAct4
                  ? 'The Golden Spin Breaks Through Time!'
                  : isLoveTrain
                    ? 'The Golden Gap of Fortune Opens!'
                    : 'KORE GA... REQUIEM DA!!'}
              </h2>
              <p className="text-sm sm:text-base text-[#e2e8f0] leading-relaxed">
                {isAct4
                  ? 'Julia assembled all 7 Saint’s Corpse fragments across the Steel Ball Run horse race! Tusk’s starry shell cracks open as infinite golden energy spirals across Mt. Differential!'
                  : isLoveTrain
                    ? 'All 7 Saint’s Corpse fragments converge around D4C! Columns of sacred golden light slice open between parallel dimensions—redirecting every ounce of misfortune away from Julia!'
                    : 'The beetle-crested Requiem Arrow sinks straight into Gold Experience! Golden cracks shatter its outer shell as reality resets to zero across Princeton-Plainsboro!'}
              </p>
            </div>
          </div>
        )}

        {/* Beat 1: House & Julia Reaction */}
        {beat === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex items-center justify-center gap-3">
              <div className="w-36 h-48 sm:w-44 sm:h-56 border-2 border-[#f8f6f0] bg-[#0e1016] overflow-hidden shadow-[4px_4px_0px_#e11d48]">
                <AssetImage
                  src={getHouseAsset(
                    isAct4 || isLoveTrain ? 'houseSmugTwist' : 'houseSmugArrow',
                    hasSteelBall
                  )}
                  alt="Dr. House reacting to Stand evolution"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Dr. House"
                />
              </div>
              <div className="w-36 h-48 sm:w-40 sm:h-56 border-2 border-[#f59e0b] bg-[#0e1016] overflow-hidden shadow-[4px_4px_0px_#38bdf8]">
                <AssetImage
                  src={isRequiem ? GAME_ASSETS.mangaJuliaStand : GAME_ASSETS.julia}
                  alt="Julia summoning evolved Stand"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Julia"
                />
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col gap-3">
              <div className="bg-[#0e1016] border border-[#f59e0b] p-4">
                <p className="font-mono text-xs uppercase tracking-widest text-[#f59e0b] mb-1">
                  Dr. Gregory House
                </p>
                <p className="text-base sm:text-lg font-medium text-[#f8f6f0] leading-relaxed">
                  {isAct4
                    ? '"All 7 Saint’s Corpse parts on horseback?! Lesson 5 just cracked gravity wide open—this differential is officially Infinite Rotation!"'
                    : isLoveTrain
                      ? '"Every single Saint’s Corpse relic inside D4C?! Even Funny Valentine is taking notes—Love Train is redirecting all misfortune straight off this mountain!"'
                      : '"Impossible... the Requiem Arrow actually chose you! Every differential diagnosis Sephiroth tries is about to return to ZERO!"'}
                </p>
              </div>
              <div className="bg-[#0e1016] border border-[#e11d48] p-4">
                <p className="font-mono text-xs uppercase tracking-widest text-[#fb7185] mb-1">
                  Julia · Birthday Stand Bearer
                </p>
                <p className="text-base sm:text-lg font-bold uppercase tracking-wide text-[#f8f6f0]">
                  {isAct4
                    ? '"ARIGATO, GYRO!! TUSK ACT 4 — INFINITE ROTATION!"'
                    : isLoveTrain
                      ? '"DOJYAAN~!! D4C LOVE TRAIN — ONLY FORTUNE REMAINS!"'
                      : '"THIS IS... REQUIEM! NOBODY RUINS MY 20TH BIRTHDAY!"'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Beat 2: Full Evolved Stand Showcase */}
        {beat === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex flex-col items-center">
              <div
                className="w-56 h-56 sm:w-64 sm:h-64 bg-[#0e1016] border-2 border-[#f8f6f0] flex items-center justify-center"
                style={{
                  boxShadow: `6px 6px 0px ${evolvedStand.accentColor}`,
                }}
              >
                <StandArtwork
                  standId={evolvedStandId}
                  overdrive
                  size="lg"
                  className="w-full h-full"
                />
              </div>
              <span
                className="mt-2 font-display text-2xl font-extrabold uppercase tracking-wider text-center"
                style={{ color: evolvedStand.accentColor }}
              >
                {evolvedStand.battleCry}
              </span>
            </div>

            <div className="md:col-span-7 flex flex-col gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#f59e0b]">
                  {evolvedStand.arcana} · Secret Evolution Unlocked
                </p>
                <h2
                  className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide mt-0.5"
                  style={{ color: evolvedStand.accentColor }}
                >
                  {evolvedStand.name}
                </h2>
                <p className="text-xs font-mono text-[#4ade80] mt-1">
                  +25 Max HP · +20 Max SP · Overdrive Active · Unlocks True Secret Finale!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {evolvedSkills.map((skill) => (
                  <div
                    key={skill.id}
                    className="bg-[#0e1016] border border-[#334155] p-2.5"
                  >
                    <div className="text-xs font-bold text-[#f8f6f0]">
                      {skill.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#f59e0b] mt-0.5">
                      {skill.element.toUpperCase()} · {skill.spCost} SP
                    </div>
                    <div className="text-[11px] text-[#cbd5e1] mt-1 leading-snug">
                      {skill.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer CTA */}
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#334155] pt-4">
          <span className="text-xs font-mono text-[#94a3b8]">
            Press Space / Enter or click to continue
          </span>
          <button
            type="button"
            onClick={handleAdvance}
            className="px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] inline-flex items-center gap-2 cursor-pointer"
          >
            <span>
              {beat < 2
                ? 'Next Beat'
                : isAct4
                  ? 'Ascend With Tusk Act 4!'
                  : isLoveTrain
                    ? 'Ascend With Love Train!'
                    : 'Return With Requiem!'}
            </span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </div>
  );
}
