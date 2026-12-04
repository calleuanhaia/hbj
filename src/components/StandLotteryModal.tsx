import { useEffect, useRef, useState } from 'react';
import { Sparkles, ChevronRight, Dices } from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import { StandArtwork } from './StandArtwork';
import {
  getDrawableStands,
  getLotteryWeights,
  getSkillsForStand,
  getStandDefinition,
  rollStandLottery,
} from '../game/combatEngine';
import { StandId } from '../game/types';
import { playAllOutAttack, playLevelUp, playUiTick } from '../game/audio';

interface StandLotteryModalProps {
  hasSteelBall?: boolean;
  onClaimStand: (standId: StandId) => void;
}

export function StandLotteryModal({
  hasSteelBall = false,
  onClaimStand,
}: StandLotteryModalProps) {
  const [phase, setPhase] = useState<'ready' | 'spinning' | 'won'>('ready');
  const [highlightIndex, setHighlightIndex] = useState<number>(0);
  const [wonStandId, setWonStandId] = useState<StandId | null>(null);
  const timersRef = useRef<number[]>([]);

  const drawableStands = getDrawableStands(hasSteelBall);
  const lotteryWeights = getLotteryWeights(hasSteelBall);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const handleSpin = () => {
    if (phase !== 'ready') return;
    setPhase('spinning');
    playUiTick();

    const targetId = rollStandLottery(Math.random, hasSteelBall);
    const targetIdx = Math.max(
      0,
      drawableStands.findIndex((s) => s.id === targetId)
    );
    const totalSteps = 18 + targetIdx;
    let delay = 50;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    for (let step = 1; step <= totalSteps; step++) {
      const idx = step % drawableStands.length;
      const stepDelay = delay;
      delay += Math.round(step * 11);
      const timerId = window.setTimeout(() => {
        setHighlightIndex(idx);
        playUiTick();
        if (step === totalSteps) {
          setWonStandId(targetId);
          setPhase('won');
          playAllOutAttack();
          playLevelUp();
        }
      }, stepDelay);
      timersRef.current.push(timerId);
    }
  };

  const wonStand = wonStandId ? getStandDefinition(wonStandId) : null;
  const wonSkills = wonStandId ? getSkillsForStand(wonStandId) : [];

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] pt-20 pb-8 px-4 sm:px-8 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0">
        <AssetImage
          src={GAME_ASSETS.titleBg}
          alt="Velvet Clinic Stand Awakening backdrop"
          className="h-full w-full object-cover opacity-25"
          fallbackLabel="Stand Arrow Lottery"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-[#0e1016]/85 to-[#0e1016]/75"
          aria-hidden="true"
        />
      </div>

      <section
        aria-live="polite"
        className={`relative z-10 max-w-6xl w-full bg-[#141720]/95 border-2 p-5 sm:p-8 ${
          hasSteelBall
            ? 'border-[#4ade80] shadow-[8px_8px_0px_#22c55e]'
            : 'border-[#f8f6f0] shadow-[8px_8px_0px_#e11d48]'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: House holding the Stand Arrow */}
          <div className="lg:col-span-4 flex flex-col items-center text-center gap-3">
            <div
              className={`w-48 sm:w-56 border-2 bg-[#0e1016] overflow-hidden ${
                hasSteelBall
                  ? 'border-[#4ade80] shadow-[6px_6px_0px_#f59e0b]'
                  : 'border-[#f59e0b] shadow-[6px_6px_0px_#e11d48]'
              }`}
            >
              <AssetImage
                src={getHouseAsset('houseArrow', hasSteelBall)}
                alt="Dr. Gregory House holding the Stand Arrow"
                className="w-full h-64 object-cover object-top"
                fallbackLabel="Dr. House"
              />
            </div>
            <p className="text-xs font-mono text-[#cbd5e1] leading-relaxed">
              {phase === 'ready' &&
                (hasSteelBall
                  ? 'Dr. House: "Steel Ball found! Six Steel Ball Run Stands are in the pool. Pull Tusk or D4C and collect all 7 Saint’s Corpse parts in the Horse Race to evolve them!"'
                  : 'Dr. House: "Six Stands in the pool, ONE Stand for the whole climb. Gold Experience hides a secret Requiem reaction!"')}
              {phase === 'spinning' &&
                (hasSteelBall
                  ? 'Dr. House: "Spinning the Golden Rectangle Part 7 wheel... Arigato, Gyro..."'
                  : 'Dr. House: "Spinning the 6-Stand diagnostic wheel... definitely not Lupus..."')}
              {phase === 'won' &&
                `Dr. House: "${wonStand?.name}! Keep the Magic Stand Arrow inside your RE Case!"`}
            </p>
          </div>

          {/* Right: 6-Stand Arrow Roulette Pool */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div>
              <p
                className={`text-xs font-mono uppercase tracking-widest ${
                  hasSteelBall ? 'text-[#4ade80]' : 'text-[#f59e0b]'
                }`}
              >
                {hasSteelBall
                  ? 'Chapter 1 · Steel Ball Run Pool (6 Part 7 Stands) · 1 Stand Only'
                  : 'Chapter 1 · 6 Stands in Pool · 1 Stand Only'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[#f8f6f0] mt-1">
                {phase === 'won' && wonStand
                  ? `Awakened: ${wonStand.name}!`
                  : hasSteelBall
                    ? 'Steel Ball Run Stand Lottery'
                    : 'Stand Arrow Lottery'}
              </h1>
            </div>

            {/* 6 Stand Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {drawableStands.map((stand, idx) => {
                const isHighlighted =
                  (phase === 'spinning' && highlightIndex === idx) ||
                  (phase === 'won' && wonStandId === stand.id);
                const isDimmed = phase === 'won' && wonStandId !== stand.id;
                const weightInfo = lotteryWeights.find(
                  (w) => w.id === stand.id
                );

                return (
                  <div
                    key={stand.id}
                    data-stand-card={stand.id}
                    data-selected={isHighlighted ? 'true' : 'false'}
                    className={`p-3 border-2 transition-all ${
                      isHighlighted
                        ? 'bg-[#1e2433] border-[#f59e0b] shadow-[4px_4px_0px_#e11d48] scale-[1.02]'
                        : isDimmed
                        ? 'bg-[#0b0e14] border-[#1e293b] opacity-40'
                        : 'bg-[#0e1016] border-[#334155]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-12 h-12 shrink-0 bg-[#141720] border border-[#334155] flex items-center justify-center">
                        <StandArtwork
                          standId={stand.id}
                          overdrive={isHighlighted}
                          size="sm"
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span style={{ color: stand.accentColor }} className="font-bold truncate">
                            {stand.arcana}
                          </span>
                          <span className="text-[#94a3b8] shrink-0">
                            {weightInfo?.chanceLabel}
                          </span>
                        </div>
                        <div className="font-display text-xl font-bold uppercase tracking-wide text-[#f8f6f0] mt-0.5 leading-tight">
                          {stand.name}
                        </div>
                        <p className="text-[11px] text-[#cbd5e1] mt-0.5 leading-snug">
                          {stand.specialty}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Result Breakdown or Spin CTA */}
            {phase === 'won' && wonStand ? (
              <div className="bg-[#0e1016] border border-[#f59e0b] p-4 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div
                    className="w-24 h-24 shrink-0 bg-[#141720] border-2 border-[#f8f6f0] flex items-center justify-center"
                    style={{ boxShadow: `4px 4px 0px ${wonStand.accentColor}` }}
                  >
                    <StandArtwork
                      standId={wonStand.id}
                      overdrive
                      size="md"
                      className="w-full h-full"
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-[#f59e0b] font-bold">
                        <Sparkles className="w-4 h-4" />
                        Single Stand Locked In · "{wonStand.battleCry}"
                      </span>
                      <span className="text-xs font-mono text-[#4ade80]">
                        + Magic Stand Arrow added to RE Case
                      </span>
                    </div>

                    {(wonStand.id === 'tusk' || wonStand.id === 'd4c') && (
                      <div className="mt-2 px-3 py-1.5 bg-[#3b0764]/60 border border-[#f472b6] text-[11px] font-mono text-[#fbcfe8]">
                        SECRET EVOLUTION: Collect all 7 Saint’s Corpse fragments during the Steel Ball Run Horse Race to awaken{' '}
                        <strong>{wonStand.id === 'tusk' ? 'Tusk Act 4' : 'D4C: Love Train'}</strong>!
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
                  {wonSkills.map((sk) => (
                    <div
                      key={sk.id}
                      className="bg-[#141720] border border-[#334155] px-2.5 py-2"
                    >
                      <div className="text-[#f8f6f0] font-bold">{sk.name}</div>
                      <div className="text-[#94a3b8] text-[11px]">
                        {sk.element.toUpperCase()} · {sk.spCost} SP
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    onClaimStand(wonStand.id);
                  }}
                  className="w-full py-3.5 px-6 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Claim {wonStand.name} & Return to Hospital</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={phase === 'spinning'}
                onClick={handleSpin}
                className={`w-full py-4 px-6 disabled:opacity-65 text-[#f8f6f0] font-display text-2xl font-extrabold uppercase tracking-wider border-2 border-[#f8f6f0] flex items-center justify-center gap-2.5 cursor-pointer ${
                  hasSteelBall
                    ? 'bg-[#15803d] hover:bg-[#166534] shadow-[5px_5px_0px_#f59e0b]'
                    : 'bg-[#e11d48] hover:bg-[#be123c] shadow-[5px_5px_0px_#f59e0b]'
                }`}
              >
                <Dices className="w-6 h-6" />
                <span>
                  {phase === 'spinning'
                    ? 'Drawing Your Stand...'
                    : hasSteelBall
                      ? 'Spin Steel Ball Run Fate!'
                      : 'Spin Stand Arrow Fate!'}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
