import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AssetImage, GAME_ASSETS, getHouseAsset } from './AssetImage';
import { DialogueChoice, DialogueLine, SocialStats } from '../game/types';
import { playLevelUp, playUiTick } from '../game/audio';

interface DialogueSceneProps {
  lines: DialogueLine[];
  backdropSrc: string;
  hasSteelBall?: boolean;
  onApplyReward: (reward?: Partial<SocialStats>) => void;
  onUnlockRequiem?: () => void;
  onChoicePicked?: (choiceId: string) => void;
  onComplete: () => void;
  continueLabel?: string;
  isBlocked?: boolean;
}

function getPortraitSrc(
  portrait: DialogueLine['portrait'],
  hasSteelBall: boolean
): string | null {
  switch (portrait) {
    case 'julia':
      return GAME_ASSETS.julia;
    case 'house':
      return getHouseAsset('house', hasSteelBall);
    case 'house_arrow':
      return getHouseAsset('houseArrow', hasSteelBall);
    case 'lupus':
      return GAME_ASSETS.lupus;
    case 'sephiroth':
      return GAME_ASSETS.sephiroth;
    case 'shou_tucker':
      return GAME_ASSETS.shouTucker;
    default:
      return null;
  }
}

export function DialogueScene({
  lines,
  backdropSrc,
  hasSteelBall = false,
  onApplyReward,
  onUnlockRequiem,
  onChoicePicked,
  onComplete,
  continueLabel = 'Continue',
  isBlocked = false,
}: DialogueSceneProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [activeReply, setActiveReply] = useState<DialogueChoice | null>(null);

  const linesSignature = lines.map((l) => l.id).join('|');

  // Reset local index only when the dialogue scene's line sequence actually changes
  useEffect(() => {
    setLineIndex(0);
    setActiveReply(null);
  }, [linesSignature]);

  const currentLine = lines[lineIndex];
  const isLastLine = lineIndex >= lines.length - 1;
  const hasPendingChoices = Boolean(currentLine?.choices && !activeReply);

  const handleAdvance = () => {
    if (!currentLine || hasPendingChoices) return;
    playUiTick();
    if (activeReply) {
      setActiveReply(null);
    }
    if (isLastLine) {
      onComplete();
    } else {
      setLineIndex((prev) => prev + 1);
    }
  };

  const handlePickChoice = (choice: DialogueChoice) => {
    if (choice.rankUpLabel) {
      playLevelUp();
      onUnlockRequiem?.();
    } else {
      playUiTick();
    }
    onApplyReward(choice.statReward);
    onChoicePicked?.(choice.id);
    setActiveReply(choice);
  };

  useEffect(() => {
    if (isBlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (hasPendingChoices) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!currentLine) return null;

  const displayedSpeaker = activeReply ? activeReply.replySpeaker : currentLine.speaker;
  const displayedRole = activeReply ? 'Confidant Response' : currentLine.speakerRole;
  const displayedText = activeReply ? activeReply.replyText : currentLine.text;
  const portraitSrc = getPortraitSrc(
    activeReply ? activeReply.replyPortrait : currentLine.portrait,
    hasSteelBall
  );

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0e1016] text-[#f8f6f0] flex flex-col justify-end pt-20 pb-6 px-4 sm:px-8">
      {/* Scene Backdrop */}
      <div className="absolute inset-0 overflow-hidden">
        <AssetImage
          src={backdropSrc}
          alt="Velvet Clinic midnight backdrop"
          className="h-full w-full object-cover opacity-35 animate-dialogue-backdrop"
          fallbackLabel="Midnight Clinic"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0e1016] via-[#0e1016]/75 to-[#0e1016]/65"
          aria-hidden="true"
        />
      </div>

      {/* Subtle Persona Comic Diagonal Accent */}
      <svg
        viewBox="0 0 1200 600"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points="820,0 1200,0 1200,600 640,600" fill="#e11d48" />
        <line x1="640" y1="600" x2="820" y2="0" stroke="#f59e0b" strokeWidth="4" />
      </svg>

      <div className="relative z-10 max-w-5xl w-full mx-auto flex flex-col gap-5">
        {/* Character Portrait + Meme Tag Stage */}
        <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6">
          {portraitSrc ? (
            <div
              key={`${currentLine.id}-${portraitSrc}`}
              className="w-56 sm:w-64 md:w-72 shrink-0 border-2 border-[#f8f6f0] bg-[#141720] shadow-[6px_6px_0px_#e11d48] overflow-hidden animate-dialogue-portrait"
            >
              <AssetImage
                src={portraitSrc}
                alt={displayedSpeaker}
                className={`w-full h-72 sm:h-80 object-cover ${
                  (activeReply ? activeReply.replyPortrait : currentLine.portrait) ===
                  'house'
                    ? 'object-center'
                    : 'object-top'
                }`}
                fallbackLabel={displayedSpeaker}
              />
            </div>
          ) : (
            <div
              key={`${currentLine.id}-stage`}
              className="w-56 sm:w-64 h-48 border-2 border-[#f59e0b] bg-[#141720]/90 flex flex-col items-center justify-center p-6 text-center shadow-[6px_6px_0px_#e11d48] animate-dialogue-portrait"
            >
              <span className="font-display text-3xl font-bold uppercase tracking-wider text-[#f59e0b]">
                ER Room 2
              </span>
              <span className="text-sm text-[#cbd5e1] mt-1">
                Hospital → Mt. Differential
              </span>
            </div>
          )}

          {/* Right-side callout / Rank-Up Banner */}
          <div className="flex flex-col items-start md:items-end gap-3 self-stretch justify-end">
            {currentLine.memeTag && !activeReply && (
              <div
                key={`${currentLine.id}-tag`}
                className="bg-[#141720] border border-[#f59e0b] px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-[#f59e0b] animate-dialogue-portrait"
              >
                {currentLine.memeTag}
              </div>
            )}
            {activeReply?.rankUpLabel && (
              <div className="bg-[#e11d48] border-2 border-[#f8f6f0] px-5 py-2.5 shadow-[4px_4px_0px_#f59e0b] font-display text-xl font-bold uppercase tracking-wider text-[#f8f6f0] animate-dialogue-portrait">
                {activeReply.rankUpLabel}
              </div>
            )}
          </div>
        </div>

        {/* High-Contrast Ivory Persona Dialogue Card */}
        <section
          key={currentLine.id}
          aria-live="polite"
          className="relative bg-[#f8f6f0] text-[#11131a] border-2 border-[#11131a] shadow-[8px_8px_0px_#e11d48] p-5 sm:p-7 animate-dialogue-card"
        >
          {/* Speaker Nameplate */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <div className="inline-flex items-center gap-3">
              <span className="bg-[#e11d48] text-[#f8f6f0] font-display text-xl sm:text-2xl font-bold uppercase tracking-wider px-4 py-1 -mt-10 border-2 border-[#11131a] shadow-[3px_3px_0px_#11131a]">
                {displayedSpeaker}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-[#475569]">
                {displayedRole}
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#475569]">
              Line {lineIndex + 1} / {lines.length}
            </span>
          </div>

          <p className="text-base sm:text-lg leading-relaxed font-medium text-[#11131a] max-w-3xl">
            {displayedText}
          </p>

          {/* Interactive Choices or Continue Button */}
          {hasPendingChoices && currentLine.choices ? (
            <div className="mt-5 grid grid-cols-1 gap-2.5">
              {currentLine.choices.map((choice, idx) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => handlePickChoice(choice)}
                  className="w-full text-left px-4 py-3 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-medium text-sm sm:text-base border-2 border-[#11131a] transition-colors flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d48]"
                >
                  <span>
                    <span className="font-mono text-[#f59e0b] mr-2.5">
                      {idx + 1}.
                    </span>
                    {choice.label}
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleAdvance}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#141720] hover:bg-[#e11d48] text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider border-2 border-[#11131a] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d48]"
              >
                <span>{isLastLine ? continueLabel : 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
