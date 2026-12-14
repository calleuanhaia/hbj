import { useCallback, useEffect, useState } from 'react';
import { Heart, MailOpen, Sparkles, X } from 'lucide-react';
import { playLetterOpenSfx, playUiTick } from '../game/audio';

interface IntroLetterOverlayProps {
  mode: 'intro' | 'replay';
  onDone: () => void;
}

export function IntroLetterOverlay({
  mode,
  onDone,
}: IntroLetterOverlayProps) {
  const [step, setStep] = useState<'sealed' | 'open'>('sealed');

  const handleOpenEnvelope = useCallback(() => {
    if (step !== 'sealed') return;
    playLetterOpenSfx();
    setStep('open');
  }, [step]);

  const handleFinish = useCallback(() => {
    playUiTick();
    onDone();
  }, [onDone]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (step === 'sealed') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpenEnvelope();
        } else if (e.key === 'Escape' && mode === 'replay') {
          e.preventDefault();
          handleFinish();
        }
        return;
      }

      if (e.key === 'Escape' && mode === 'replay') {
        e.preventDefault();
        handleFinish();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFinish, handleOpenEnvelope, mode, step]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-letter-heading"
      data-testid="intro-letter-overlay"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#030407] px-4 py-6 overflow-y-auto"
    >
      {/* Subtle warm ambient candlelight behind the envelope/letter */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(225, 29, 72, 0.14) 0%, rgba(245, 158, 11, 0.06) 28%, rgba(3, 4, 7, 0.98) 70%)',
        }}
        aria-hidden="true"
      />

      {step === 'sealed' ? (
        <div className="animate-letter-envelope-enter relative z-10 flex w-full max-w-md flex-col items-center text-center">
          {/* Interactive Sealed Envelope */}
          <button
            type="button"
            data-testid="open-letter-envelope-btn"
            onClick={handleOpenEnvelope}
            className="group relative w-full max-w-[360px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f59e0b] transition-transform duration-300 hover:-translate-y-1.5 active:translate-y-0"
            aria-label="Open birthday letter from Calléu"
          >
            <svg
              viewBox="0 0 360 240"
              className="w-full h-auto drop-shadow-[0_24px_45px_rgba(0,0,0,0.85)]"
            >
              {/* Envelope Back Body */}
              <rect
                x="10"
                y="16"
                width="340"
                height="212"
                rx="8"
                fill="#f4ecdc"
                stroke="#d6c5ab"
                strokeWidth="3"
              />

              {/* Subtle Inner Crimson Lining Glimpse */}
              <polygon
                points="16,22 344,22 180,136"
                fill="#9f1239"
                opacity="0.16"
              />

              {/* Left & Right Fold Triangles */}
              <polygon
                points="12,20 178,128 12,224"
                fill="#efe4cf"
                stroke="#d6c5ab"
                strokeWidth="2"
              />
              <polygon
                points="348,20 182,128 348,224"
                fill="#ebe0c9"
                stroke="#d6c5ab"
                strokeWidth="2"
              />

              {/* Bottom Envelope Pocket */}
              <polygon
                points="12,226 180,114 348,226"
                fill="#faf6ee"
                stroke="#d6c5ab"
                strokeWidth="2.5"
              />

              {/* Top Closed Flap */}
              <polygon
                points="12,20 348,20 180,144"
                fill="#fbf8f1"
                stroke="#d6c5ab"
                strokeWidth="2.5"
              />

              {/* Crimson Heart Wax Seal */}
              <g className="transition-transform duration-300 origin-[180px_136px] group-hover:scale-110">
                <circle
                  cx="180"
                  cy="136"
                  r="24"
                  fill="#be123c"
                  stroke="#7f1d1d"
                  strokeWidth="3"
                />
                <circle
                  cx="180"
                  cy="136"
                  r="18"
                  fill="#e11d48"
                  stroke="#fda4af"
                  strokeWidth="1.2"
                  strokeOpacity="0.55"
                />
                <path
                  d="M180 146 C180 146 168 138.2 168 131.5 C168 127.8 171 125.2 174.4 125.2 C176.8 125.2 178.9 126.5 180 128.4 C181.1 126.5 183.2 125.2 185.6 125.2 C189 125.2 192 127.8 192 131.5 C192 138.2 180 146 180 146 Z"
                  fill="#fff1f2"
                />
              </g>

              {/* Handwritten-style Address Label */}
              <text
                x="180"
                y="196"
                textAnchor="middle"
                fill="#7f1d1d"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="700"
                fontSize="15"
                letterSpacing="1.2"
              >
                FOR: JULIA ❤️
              </text>
            </svg>
          </button>

          <h1
            id="intro-letter-heading"
            className="mt-5 font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wider text-[#f8f6f0]"
          >
            A Letter For You 💌
          </h1>
          <p className="mt-1.5 font-sans text-sm text-[#cbd5e1]">
            Tap the sealed envelope to read it before opening your gift.
          </p>

          <button
            type="button"
            data-testid="open-letter-cta"
            onClick={handleOpenEnvelope}
            className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] active:translate-y-0.5 text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
          >
            <MailOpen className="w-5 h-5 text-[#fde047]" aria-hidden="true" />
            <span>Open Letter</span>
          </button>
        </div>
      ) : (
        <article className="animate-letter-paper-reveal relative z-10 w-full max-w-xl max-h-[88vh] flex flex-col bg-[#faf6ee] text-[#17161b] border-[3px] border-[#0e1016] shadow-[0_24px_60px_rgba(0,0,0,0.85),8px_8px_0px_#e11d48]">
          {/* Decorative Header Strip */}
          <div className="flex items-center justify-between gap-3 border-b-2 border-[#e6d8c3] bg-[#f4ecdc] px-6 py-4 sm:px-8">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center bg-[#e11d48] text-[#fff1f2] border border-[#0e1016]"
                aria-hidden="true"
              >
                <Heart className="w-4 h-4 fill-current" />
              </span>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#9f1239]">
                  December 20 · 20th Birthday
                </p>
                <h1
                  id="intro-letter-heading"
                  className="font-display text-2xl font-extrabold uppercase tracking-wide text-[#0e1016] leading-none"
                >
                  Dear Julia 💖
                </h1>
              </div>
            </div>

            {mode === 'replay' && (
              <button
                type="button"
                onClick={handleFinish}
                aria-label="Close letter"
                className="p-2 text-[#475569] hover:text-[#0e1016] hover:bg-[#e6d8c3]/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d48]"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Scrollable Letter Body */}
          <div className="overflow-y-auto px-6 py-5 sm:px-8 sm:py-6 space-y-4 font-sans text-[15px] sm:text-base leading-relaxed text-[#1e1b24]">
            <p className="font-semibold text-[#9f1239]">Dear Julia, 💖</p>

            <p>
              I made this to celebrate such a special day for you—your 20th birthday. It’s also a special day for me; after all, if it weren’t for December 20, 2006, my &quot;International Best Friend&quot; wouldn’t have been born. ❤️
            </p>

            <p>
              Even though we don’t talk all that often, whenever we do—beyond just a few quick messages—it makes me truly happy. I hope this brings you some happiness, too. (I’ve told you this countless times, but here it is again—and I’ll probably say it many more times in the future!) 💛
            </p>

            <p>
              Please let me know what you think of the gift once you’ve finished; I’d love to hear and see your reaction.
            </p>

            <p>
              You already got a few spoilers, but I left some other things for you to discover on your own (it’s not difficult, though you might have to go through it more than once). Everything—or at least most of it—was created specifically for you. When I asked what you’d like, you mentioned a job or a lot of money, and you also said it would be cool to work in a setting like the one in that Steve Carell movie. Well, I obviously can’t (and don’t want to) give you actual money, so I came up with a solution that was within my power to create.
            </p>

            <p>
              Anyway, most of what’s included consists of things you enjoy—even the name of the game itself is a tribute.
            </p>

            <p>
              I’m always pestering you by sending memes or random, nonsensical messages, but that’s just because I genuinely like you a lot—which is why I dedicated my time to making this gift for you. ❤️
            </p>

            <p>
              Honestly, I would have gladly dedicated even more time to create something even cooler and more complex. If I could, I’d head over there just to give you a hug and wish you a happy birthday (and maybe bring some <em>pão de queijo</em>—I make a really good version). 🧀💛
            </p>

            <p>
              I truly enjoy talking to you, and honestly, you could flood my Instagram with messages—no matter how strange or bizarre—and I’d read every single one whenever I had the chance.
            </p>

            <p>Feel free to make my life as chaotic as I make yours!</p>

            <p>
              I hope you like it; I put as much care and affection into it as I possibly could. 💕
            </p>

            <p className="pt-2 font-display text-2xl font-extrabold tracking-wide text-[#be123c]">
              - Calléu ❤️
            </p>
          </div>

          {/* Footer Action */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#e6d8c3] bg-[#f4ecdc] px-6 py-4 sm:px-8">
            <span className="font-mono text-xs font-semibold text-[#64748b]">
              💖 Happy 20th Birthday, Julia
            </span>

            <button
              type="button"
              data-testid="letter-continue-btn"
              onClick={handleFinish}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#e11d48] hover:bg-[#be123c] active:translate-y-0.5 text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#0e1016] shadow-[4px_4px_0px_#0e1016] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
            >
              <Sparkles className="w-4 h-4 text-[#fde047]" aria-hidden="true" />
              <span>{mode === 'intro' ? 'Unwrap Your Gift' : 'Close Letter'}</span>
            </button>
          </div>
        </article>
      )}
    </div>
  );
}
