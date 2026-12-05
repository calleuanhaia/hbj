import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  createSpinClipPlayer,
  evaluateOcarinaInput,
  mapKeyToOcarinaNote,
  OCARINA_NOTE_SPECS,
  OCARINA_PERFORMANCE_TOTAL_MS,
  OCARINA_SPIN_SEQUENCE,
  OcarinaNoteId,
  playOcarinaFluteNote,
  playOcarinaSpinPerformance,
  playOcarinaWrongNote,
  playZeldaSongSolvedChime,
  preloadSpinClip,
  SPIN_SEGMENT_DURATION_SEC,
  SpinClipPlayer,
} from '../game/ocarinaSpin';
import { playUiTick } from '../game/audio';

interface OcarinaSpinModalProps {
  isBlocked?: boolean;
  onSolved: () => void;
  onClose: () => void;
}

const NOTE_BUTTON_ORDER: OcarinaNoteId[] = ['left', 'up', 'down', 'right', 'a'];

export function OcarinaSpinModal({
  isBlocked = false,
  onSolved,
  onClose,
}: OcarinaSpinModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [activeNotePulse, setActiveNotePulse] = useState<OcarinaNoteId | null>(null);
  const [playingNoteGlyph, setPlayingNoteGlyph] = useState<string | null>(null);
  const [playbackStep, setPlaybackStep] = useState<number | null>(null);
  const [clipPlaying, setClipPlaying] = useState(false);
  const [clipElapsed, setClipElapsed] = useState(0);

  const playerRef = useRef<SpinClipPlayer | null>(null);
  const stopPerfRef = useRef<(() => void) | null>(null);
  const solvedTimerRef = useRef<number | null>(null);
  const perfStartTimerRef = useRef<number | null>(null);
  const glyphTimerRef = useRef<number | null>(null);
  const stepIndexRef = useRef(0);
  const solvedRef = useRef(false);
  const isBlockedRef = useRef(isBlocked);

  stepIndexRef.current = stepIndex;
  solvedRef.current = solved;
  isBlockedRef.current = isBlocked;

  const stopOcarinaDemo = useCallback(() => {
    if (perfStartTimerRef.current !== null) {
      window.clearTimeout(perfStartTimerRef.current);
      perfStartTimerRef.current = null;
    }
    stopPerfRef.current?.();
    stopPerfRef.current = null;
    setPlaybackStep(null);
  }, []);

  const playOcarinaDemo = useCallback(
    (onFinish?: () => void) => {
      stopOcarinaDemo();
      playerRef.current?.stop();
      setClipPlaying(false);
      stopPerfRef.current = playOcarinaSpinPerformance(
        (idx) => {
          setPlaybackStep(idx);
          const step = OCARINA_SPIN_SEQUENCE[idx];
          if (step) {
            setPlayingNoteGlyph(OCARINA_NOTE_SPECS[step.note].symbol);
          }
        },
        () => {
          setPlaybackStep(null);
          setPlayingNoteGlyph(null);
          stopPerfRef.current = null;
          onFinish?.();
        }
      );
    },
    [stopOcarinaDemo]
  );

  const playReferenceClip = useCallback(
    async (volume = 0.78) => {
      stopOcarinaDemo();
      if (!playerRef.current) {
        playerRef.current = createSpinClipPlayer();
      }
      setClipPlaying(true);
      setClipElapsed(0);
      await playerRef.current.play(volume);
    },
    [stopOcarinaDemo]
  );

  useEffect(() => {
    void preloadSpinClip();
    const p = createSpinClipPlayer();
    playerRef.current = p;

    const timer = window.setInterval(() => {
      if (playerRef.current) {
        const playing = playerRef.current.isPlaying();
        setClipPlaying(playing);
        setClipElapsed(playing ? playerRef.current.getElapsedSec() : 0);
      }
    }, 60);

    return () => {
      window.clearInterval(timer);
      if (solvedTimerRef.current !== null) {
        window.clearTimeout(solvedTimerRef.current);
      }
      if (glyphTimerRef.current !== null) {
        window.clearTimeout(glyphTimerRef.current);
      }
      stopOcarinaDemo();
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, [stopOcarinaDemo]);

  const handlePressNote = useCallback(
    (note: OcarinaNoteId) => {
      if (solvedRef.current || isBlockedRef.current) return;

      const currentIdx = stepIndexRef.current;
      const result = evaluateOcarinaInput(currentIdx, note);

      if (result.matched) {
        stopOcarinaDemo();
        playerRef.current?.stop();

        const step = OCARINA_SPIN_SEQUENCE[currentIdx];
        playOcarinaFluteNote(note, step?.durationSec ?? 0.52);

        setActiveNotePulse(note);
        setPlayingNoteGlyph(OCARINA_NOTE_SPECS[note].symbol);
        if (glyphTimerRef.current !== null) {
          window.clearTimeout(glyphTimerRef.current);
        }
        glyphTimerRef.current = window.setTimeout(() => {
          setActiveNotePulse(null);
          setPlayingNoteGlyph(null);
        }, 280);

        setWrongFlash(null);
        setStepIndex(result.nextIndex);

        if (result.completed) {
          setSolved(true);
          playZeldaSongSolvedChime();
          // After Zelda sparkle chime, Julia performs the full completed melody on her Ocarina
          perfStartTimerRef.current = window.setTimeout(() => {
            playOcarinaDemo(() => {
              solvedTimerRef.current = window.setTimeout(() => {
                onSolved();
              }, 350);
            });
          }, 420);
        }
      } else {
        playOcarinaWrongNote();
        setActiveNotePulse(note);
        window.setTimeout(() => setActiveNotePulse(null), 160);
        const expected = OCARINA_SPIN_SEQUENCE[currentIdx];
        const expectedSpec = expected ? OCARINA_NOTE_SPECS[expected.note] : null;
        setWrongFlash(
          expectedSpec
            ? `Wrong note! Press ${expectedSpec.keyBadge}`
            : 'Try again!'
        );
      }
    },
    [onSolved, playOcarinaDemo, stopOcarinaDemo]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBlockedRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
        return;
      }
      if (e.key.toLowerCase() === 'r' && !solvedRef.current) {
        e.preventDefault();
        void playReferenceClip(0.8);
        return;
      }
      if (e.key.toLowerCase() === 't' && !solvedRef.current) {
        e.preventDefault();
        playOcarinaDemo();
        return;
      }
      const mapped = mapKeyToOcarinaNote(e.key);
      if (mapped) {
        e.preventDefault();
        handlePressNote(mapped);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePressNote, onClose, playOcarinaDemo, playReferenceClip]);

  const currentStep = OCARINA_SPIN_SEQUENCE[stepIndex];
  const currentExpectedSpec = currentStep
    ? OCARINA_NOTE_SPECS[currentStep.note]
    : null;
  const isOcarinaPerforming = playbackStep !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ocarina of Spin Musical Seal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/90 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="relative w-full max-w-4xl bg-[#0c1428] border-[3px] border-[#facc15] shadow-[10px_10px_0px_#16a34a] text-[#f8f6f0] overflow-hidden">
        {/* Top Zelda x SBR Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#091020] border-b-2 border-[#1e3a5f]">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`relative w-11 h-11 bg-[#1d4ed8] border-2 border-[#facc15] flex items-center justify-center shrink-0 transition-transform ${
                playingNoteGlyph || isOcarinaPerforming ? 'scale-110' : ''
              }`}
            >
              <Music className="w-5 h-5 text-[#facc15]" />
              {playingNoteGlyph && (
                <span className="absolute -top-2.5 -right-2 px-1 bg-[#facc15] text-[#0e1016] font-mono text-[10px] font-black rounded-sm animate-bounce">
                  ♪ {playingNoteGlyph}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#4ade80] font-bold">
                Ocarina of Time × Steel Ball Run · Sealed Door
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#facc15] truncate">
                Julia Plays “SPIN” on Ocarina
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onClose();
            }}
            aria-label="Close Ocarina"
            className="w-9 h-9 flex items-center justify-center bg-[#141d33] hover:bg-[#be123c] border border-[#334155] text-[#f8f6f0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Lyric Prompt + Zelda Ocarina Demo / Original Reference Controls */}
          <div className="bg-[#091020] border-2 border-[#1e3a5f] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#94a3b8]">
                Play Every Note to Form the Melody
              </p>
              <p className="font-display text-lg sm:text-2xl font-bold tracking-wide text-[#f8fafc]">
                “Spinning, Spinning, itsumo to kawari nai my brain”
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!solved && (
                <button
                  type="button"
                  onClick={() => playOcarinaDemo()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1d4ed8] hover:bg-[#2563eb] border border-[#60a5fa] font-mono text-xs font-bold uppercase tracking-wider text-[#f8fafc] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {isOcarinaPerforming ? 'Playing Ocarina...' : 'Hear Ocarina [T]'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void playReferenceClip(0.8)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#166534] hover:bg-[#15803d] border border-[#4ade80] font-mono text-xs font-bold uppercase tracking-wider text-[#f8fafc] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{clipPlaying ? 'Playing SPIN...' : 'Original Vocal [R]'}</span>
              </button>

              {!solved && (
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    stopOcarinaDemo();
                    setStepIndex(0);
                    setWrongFlash(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#141d33] hover:bg-[#1e293b] border border-[#334155] font-mono text-xs uppercase text-[#cbd5e1] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Subtle progress bar */}
            <div className="w-full h-1.5 bg-[#1e293b] overflow-hidden">
              <div
                className="h-full bg-[#facc15] transition-all duration-100"
                style={{
                  width: `${
                    clipPlaying
                      ? Math.min(100, (clipElapsed / SPIN_SEGMENT_DURATION_SEC) * 100)
                      : playbackStep !== null
                        ? Math.min(
                            100,
                            ((playbackStep + 1) / OCARINA_SPIN_SEQUENCE.length) * 100
                          )
                        : (stepIndex / OCARINA_SPIN_SEQUENCE.length) * 100
                  }%`,
                }}
              />
            </div>
          </div>

          {/* Zelda 5-Line Ocarina Musical Staff */}
          <div className="relative bg-[#070b18] border-2 border-[#3b82f6] px-3 sm:px-4 py-5 overflow-x-auto">
            <div className="relative min-w-[680px]">
              {/* 5 horizontal musical staff lines */}
              <div className="pointer-events-none absolute inset-x-0 top-5 bottom-12 flex flex-col justify-between">
                {[0, 1, 2, 3, 4].map((line) => (
                  <div key={line} className="h-[2px] w-full bg-[#334155]" />
                ))}
              </div>

              <div className="relative z-10 grid grid-cols-11 gap-1.5">
                {OCARINA_SPIN_SEQUENCE.map((step, idx) => {
                  const spec = OCARINA_NOTE_SPECS[step.note];
                  const isDone = idx < stepIndex;
                  const isCurrent = idx === stepIndex && !solved;
                  const isReplayingNow = playbackStep === idx;
                  const topOffsetPx = spec.staffRow * 24;

                  return (
                    <div
                      key={step.index}
                      data-ocarina-step={idx}
                      data-note={step.note}
                      data-done={isDone ? 'true' : 'false'}
                      className="flex flex-col items-center"
                    >
                      {/* Vertical staff placement slot */}
                      <div className="relative h-36 w-full flex justify-center">
                        <div
                          className={`absolute flex flex-col items-center transition-all duration-150 ${
                            isCurrent || isReplayingNow ? 'scale-115' : ''
                          }`}
                          style={{ top: `${topOffsetPx}px` }}
                        >
                          {isCurrent && (
                            <span className="mb-0.5 px-1 py-0.2 bg-[#facc15] text-[#0e1016] font-mono text-[8px] font-black uppercase tracking-wider animate-bounce">
                              PRESS
                            </span>
                          )}
                          <div
                            className={`w-9 h-9 rounded-full border-[3px] flex items-center justify-center font-display text-lg font-black transition-all ${
                              isReplayingNow
                                ? 'bg-[#facc15] border-[#ffffff] text-[#0e1016] ring-4 ring-[#facc15]/80 shadow-[0_0_20px_rgba(250,204,21,0.95)]'
                                : isDone
                                  ? 'bg-[#22c55e] border-[#f8fafc] text-[#052e16] shadow-[0_0_12px_rgba(34,197,94,0.65)]'
                                  : isCurrent
                                    ? 'border-[#ffffff] ring-4 ring-[#facc15]/60 shadow-[0_0_16px_rgba(250,204,21,0.85)]'
                                    : 'opacity-70 border-[#0f172a]'
                            }`}
                            style={{
                              backgroundColor: isReplayingNow
                                ? '#facc15'
                                : isDone
                                  ? '#22c55e'
                                  : spec.color,
                              color: isDone || isReplayingNow ? '#052e16' : spec.textColor,
                            }}
                          >
                            {isReplayingNow ? '♪' : isDone ? '✓' : spec.symbol}
                          </div>
                        </div>
                      </div>

                      {/* Exact Keyboard Key to Press + Lyric Syllable */}
                      <div
                        className={`mt-1 w-full text-center px-0.5 py-1 border transition-colors ${
                          isReplayingNow || isCurrent
                            ? 'bg-[#1e293b] border-[#facc15] text-[#facc15]'
                            : isDone
                              ? 'bg-[#052e16] border-[#22c55e] text-[#4ade80]'
                              : 'bg-[#0f172a] border-[#1e293b] text-[#94a3b8]'
                        }`}
                      >
                        <div className="font-mono text-[10px] font-extrabold tracking-tight">
                          {spec.keyBadge}
                        </div>
                        <div className="font-display text-[11px] uppercase tracking-wide truncate">
                          {step.lyric}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Prompt / Feedback Strip */}
          {solved ? (
            <div className="bg-[#052e16] border-2 border-[#4ade80] p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#4ade80] shrink-0" />
                <div>
                  <p className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#facc15]">
                    Julia Played “SPIN”!! Spin Wing Seal Broken!
                  </p>
                  <p className="font-mono text-xs text-[#bbf7d0]">
                    {isOcarinaPerforming
                      ? `Performing your Ocarina melody (${Math.ceil(OCARINA_PERFORMANCE_TOTAL_MS / 1000)}s)...`
                      : '“Spinning, Spinning, itsumo to kawari nai my brain!” — Radiology & Spin Wing is open!'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (solvedTimerRef.current !== null) {
                    window.clearTimeout(solvedTimerRef.current);
                  }
                  stopOcarinaDemo();
                  onSolved();
                }}
                className="px-5 py-2.5 bg-[#facc15] hover:bg-[#eab308] text-[#0e1016] font-display text-lg font-extrabold uppercase tracking-wider border-2 border-[#0e1016] cursor-pointer"
              >
                Enter Spin Wing →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#facc15] font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {currentExpectedSpec
                    ? `Note ${stepIndex + 1}/${OCARINA_SPIN_SEQUENCE.length}: Press [${currentExpectedSpec.keyBadge}] — “${currentStep.lyric}”`
                    : 'Ready!'}
                </span>
                {wrongFlash && (
                  <span className="px-2.5 py-0.5 bg-[#450a0a] border border-[#f87171] text-[#fca5a5] font-bold">
                    {wrongFlash}
                  </span>
                )}
              </div>

              {/* Clickable Ocarina Pads (Keyboard + Mouse/Touch) */}
              <div className="grid grid-cols-5 gap-2.5">
                {NOTE_BUTTON_ORDER.map((noteId) => {
                  const spec = OCARINA_NOTE_SPECS[noteId];
                  const isTarget = currentStep?.note === noteId;
                  const isPulsing = activeNotePulse === noteId;
                  return (
                    <button
                      key={noteId}
                      type="button"
                      data-ocarina-pad={noteId}
                      onClick={() => handlePressNote(noteId)}
                      className={`py-2.5 px-2 border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform ${
                        isPulsing ? 'scale-95' : 'hover:-translate-y-0.5'
                      } ${
                        isTarget
                          ? 'ring-2 ring-[#facc15] shadow-[0_0_14px_rgba(250,204,21,0.45)]'
                          : 'opacity-90'
                      }`}
                      style={{
                        backgroundColor: isTarget ? '#1e293b' : '#0f172a',
                        borderColor: spec.color,
                      }}
                    >
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center font-display text-base font-black"
                        style={{
                          backgroundColor: spec.color,
                          color: spec.textColor,
                        }}
                      >
                        {spec.symbol}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#f8fafc]">
                        {spec.keyBadge}
                      </span>
                      <span className="font-mono text-[10px] text-[#94a3b8]">
                        {spec.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
