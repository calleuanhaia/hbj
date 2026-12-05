import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { BookOpen, Feather, Sparkles, Trash2, X } from 'lucide-react';
import {
  FIC_NOTE_RULES,
  FIC_NOTE_SAMPLE_PROMPTS,
  FicNoteEntry,
} from '../game/ficNote';
import { playFicNoteRewriteChime, playUiTick } from '../game/audio';

interface FicNoteModalProps {
  entries: FicNoteEntry[];
  onInscribeWish: (wishText: string) => FicNoteEntry | null;
  onDeleteEntry: (id: string) => void;
  onClose: () => void;
}

export function FicNoteModal({
  entries,
  onInscribeWish,
  onDeleteEntry,
  onClose,
}: FicNoteModalProps) {
  const [draft, setDraft] = useState('');
  const [flashNonce, setFlashNonce] = useState(0);
  const [isGlowing, setIsGlowing] = useState(false);
  const [justWritten, setJustWritten] = useState<FicNoteEntry | null>(
    entries[0] ?? null
  );
  const [spreadPage, setSpreadPage] = useState<'rules_and_write' | 'chronicles'>(
    'rules_and_write'
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const glowTimerRef = useRef<number | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    return () => {
      if (glowTimerRef.current) {
        window.clearTimeout(glowTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const submitWish = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const created = onInscribeWish(trimmed);
    if (!created) return;

    setDraft('');
    setJustWritten(created);
    setIsGlowing(true);
    setFlashNonce((n) => n + 1);
    playFicNoteRewriteChime();

    if (glowTimerRef.current) {
      window.clearTimeout(glowTimerRef.current);
    }
    glowTimerRef.current = window.setTimeout(() => {
      setIsGlowing(false);
    }, 1200);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitWish();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitWish();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fic-note-heading"
      data-testid="fic-note-modal"
      className="fixed inset-0 z-50 bg-[#05060a]/92 backdrop-blur-sm flex justify-center p-3 sm:p-5 overflow-y-auto"
    >
      {/* Full-Screen Reality Rewrite Glow Overlay */}
      {isGlowing && (
        <div
          key={`flash-${flashNonce}`}
          data-testid="fic-note-screen-glow"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[60] animate-fic-flash bg-[radial-gradient(circle_at_center,rgba(253,224,71,0.75)_0%,rgba(245,158,11,0.42)_38%,rgba(225,29,72,0.28)_72%,transparent_100%)]"
        />
      )}

      {/* Open Death Note Style Two-Page Notebook */}
      <div
        className={`relative my-auto w-full max-w-5xl bg-[#0b0c10] border-2 transition-all duration-300 p-3 sm:p-4 ${
          isGlowing
            ? 'border-[#fde047] shadow-[0_0_55px_rgba(253,224,71,0.85),0_0_24px_rgba(225,29,72,0.65)] scale-[1.01]'
            : 'border-[#475569] shadow-[0_24px_60px_rgba(0,0,0,0.85),8px_8px_0px_#e11d48]'
        }`}
      >
        {/* Notebook Top Spine Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#272a36] pb-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#11131a] border border-[#f59e0b] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#f59e0b]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#f59e0b]">
                Unlocked Post-Victory Artifact · Reality Rewrite Notebook
              </p>
              <h2
                id="fic-note-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-widest text-[#f8f6f0] truncate"
              >
                FIC NOTE
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Segmented Notebook Tab Switcher */}
            <div className="flex items-center bg-[#141720] border border-[#334155] p-0.5">
              <button
                type="button"
                onClick={() => {
                  playUiTick();
                  setSpreadPage('rules_and_write');
                }}
                className={`px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  spreadPage === 'rules_and_write'
                    ? 'bg-[#e11d48] text-[#f8f6f0]'
                    : 'text-[#94a3b8] hover:text-[#f8f6f0]'
                }`}
              >
                Rules &amp; Write
              </button>
              <button
                type="button"
                data-testid="fic-note-tab-chronicles"
                onClick={() => {
                  playUiTick();
                  setSpreadPage('chronicles');
                }}
                className={`px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  spreadPage === 'chronicles'
                    ? 'bg-[#e11d48] text-[#f8f6f0]'
                    : 'text-[#94a3b8] hover:text-[#f8f6f0]'
                }`}
              >
                Canon Pages ({entries.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                playUiTick();
                onClose();
              }}
              aria-label="Close Fic Note"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#161922] hover:bg-[#232836] border border-[#475569] font-mono text-xs uppercase tracking-wider text-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* SPREAD 1: LEFT PAGE (DEATH NOTE RULES) + RIGHT PAGE (WRITE & FLASH) */}
        {spreadPage === 'rules_and_write' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 border-2 border-[#1e2433] bg-[#07080c]">
            {/* LEFT PAGE: Iconic Black Death Note Rules Cover Sheet */}
            <section
              aria-label="Fic Note Rules"
              className="lg:col-span-5 bg-[#08090d] text-[#f8f6f0] p-5 sm:p-6 flex flex-col justify-between border-b-2 lg:border-b-0 lg:border-r-2 border-[#272a36]"
            >
              <div>
                <div className="text-center border-b border-[#334155] pb-3 mb-4">
                  <p className="font-display text-4xl font-extrabold tracking-[0.18em] uppercase text-[#f8f6f0]">
                    FIC NOTE
                  </p>
                  <p className="font-mono text-xs tracking-[0.35em] uppercase text-[#94a3b8] mt-1">
                    HOW TO USE IT
                  </p>
                </div>

                <ol className="space-y-3.5">
                  {FIC_NOTE_RULES.map((rule) => (
                    <li
                      key={rule.number}
                      className="flex items-start gap-3 text-sm sm:text-base leading-relaxed text-[#e2e8f0]"
                    >
                      <span className="font-mono text-xs font-bold text-[#f59e0b] pt-1 shrink-0 tabular-nums">
                        Rule {rule.number}.
                      </span>
                      <span
                        className={
                          rule.number === 3
                            ? 'font-semibold text-[#fb7185]'
                            : ''
                        }
                      >
                        {rule.text}
                      </span>
                    </li>
                  ))}
                </ol>

                <div className="mt-4 pt-3 border-t border-[#1e293b] text-xs font-mono text-[#94a3b8] leading-relaxed">
                  Purely an extra post-game fanfic notebook—every story you
                  write here stays saved in your personal Canon Pages without
                  changing stats, battles, or story routes.
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#272a36] flex flex-wrap items-center gap-2 text-xs font-mono text-[#cbd5e1]">
                <span className="text-[#f59e0b] font-bold">
                  Saved Fanfic Pages: {entries.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#94a3b8]">Bonus Mode Only</span>
              </div>
            </section>

            {/* RIGHT PAGE: Cream Ruled Notebook Writing Sheet */}
            <section className="lg:col-span-7 bg-[#f6f0df] text-[#11131a] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#b91c1c]/60 pb-2.5 mb-4">
                  <div className="flex items-center gap-2">
                    <Feather className="w-4 h-4 text-[#991b1b]" />
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#11131a]">
                      Inscribe New Reality
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748b] tabular-nums">
                    Page {entries.length + 1} · English Canon
                  </span>
                </div>

                {/* Reality Rewritten Glow Banner */}
                {justWritten && (
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid="fic-note-canon-result"
                    className={`mb-4 p-4 border transition-all duration-300 ${
                      isGlowing
                        ? 'bg-[#fef08a] border-[#b45309] shadow-[0_0_24px_rgba(245,158,11,0.65)]'
                        : 'bg-[#fffbeb] border-[#cbd5e1]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono mb-1.5">
                      <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#991b1b]">
                        <Sparkles className="w-3.5 h-3.5 text-[#d97706]" />
                        <span>{justWritten.canonTitle}</span>
                      </span>
                      <span className="text-[#475569]">
                        {justWritten.crossoverTag}
                      </span>
                    </div>
                    <p className="text-sm text-[#1e293b] leading-relaxed mb-2">
                      {justWritten.fanficText}
                    </p>
                    <p className="font-mono text-[11px] font-semibold text-[#15803d]">
                      Reality Effect: {justWritten.realityEffect}
                    </p>
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="space-y-3">
                  <label
                    htmlFor="fic-note-input"
                    className="block font-mono text-xs font-bold uppercase tracking-wider text-[#475569]"
                  >
                    Write anything you want to become reality (Press Enter to
                    rewrite)
                  </label>
                  <div className="relative">
                    <textarea
                      ref={textareaRef}
                      id="fic-note-input"
                      data-testid="fic-note-input"
                      rows={3}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={handleTextareaKeyDown}
                      placeholder='e.g. "I wish the fanfic where Kakyoin laid an egg was canon..."'
                      className="w-full p-3.5 bg-[#fcf9f0] text-[#11131a] placeholder:text-[#94a3b8] border-2 border-[#334155] focus:border-[#b91c1c] focus:outline-none font-sans text-base leading-[1.75] resize-none"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(transparent, transparent 27px, rgba(59, 130, 246, 0.16) 27px, rgba(59, 130, 246, 0.16) 28px)',
                      }}
                    />
                  </div>

                  {/* Quick Inspiration Prompts */}
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] text-[#64748b]">
                      Quick Fanfic Ideas (click to fill):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {FIC_NOTE_SAMPLE_PROMPTS.map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => {
                            playUiTick();
                            setDraft(sample);
                            textareaRef.current?.focus();
                          }}
                          className="text-left px-2.5 py-1 bg-[#ebe3cd] hover:bg-[#dfd3b2] border border-[#b6aa8a] font-mono text-[11px] text-[#1e293b] cursor-pointer transition-colors"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-[#64748b]">
                      Enter to Rewrite · Shift+Enter for new line
                    </span>
                    <button
                      type="submit"
                      data-testid="fic-note-submit"
                      disabled={!draft.trim()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#11131a] hover:bg-[#b91c1c] disabled:opacity-40 disabled:cursor-not-allowed text-[#f8f6f0] font-display text-xl font-bold uppercase tracking-wider border-2 border-[#11131a] shadow-[4px_4px_0px_#f59e0b] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      <Feather className="w-4 h-4" />
                      <span>Rewrite Reality</span>
                    </button>
                  </div>
                </form>
              </div>
            </section>
          </div>
        ) : (
          /* SPREAD 2: SAVED CANON CHRONICLE PAGES */
          <section className="bg-[#f6f0df] text-[#11131a] border-2 border-[#334155] p-6 sm:p-8 min-h-[420px] flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#b91c1c]/60 pb-3 mb-5">
                <div>
                  <h3 className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#11131a]">
                    Written Canon Chronicles
                  </h3>
                  <p className="font-mono text-xs text-[#475569]">
                    Every reality patch permanently inscribed by Julia
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setSpreadPage('rules_and_write');
                  }}
                  className="px-4 py-2 bg-[#11131a] hover:bg-[#b91c1c] text-[#f8f6f0] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
                >
                  Write New Page
                </button>
              </div>

              {entries.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-[#94a3b8] bg-[#fcf9f0] p-6">
                  <p className="font-display text-2xl font-bold uppercase text-[#334155] mb-2">
                    No Reality Patches Written Yet
                  </p>
                  <p className="text-sm text-[#475569] max-w-md mx-auto">
                    Switch to Rules &amp; Write to inscribe your first crossover
                    fanfic decree—the page will remember everything you make
                    canon.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[430px] overflow-y-auto pr-1">
                  {entries.map((entry, idx) => (
                    <article
                      key={entry.id}
                      className="p-4 bg-[#fcf9f0] border border-[#cbd5e1]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-1.5">
                        <div className="text-xs font-mono text-[#64748b]">
                          <span className="font-bold text-[#991b1b]">
                            Entry #{entries.length - idx}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{entry.crossoverTag}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playUiTick();
                            onDeleteEntry(entry.id);
                          }}
                          aria-label={`Erase ${entry.canonTitle}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono text-[#64748b] hover:text-[#b91c1c] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Erase</span>
                        </button>
                      </div>
                      <h4 className="font-display text-xl font-bold uppercase tracking-wide text-[#11131a] mb-1">
                        {entry.canonTitle}
                      </h4>
                      <p className="font-mono text-xs text-[#475569] italic mb-2">
                        Decree: &ldquo;{entry.wish}&rdquo;
                      </p>
                      <p className="text-sm text-[#1e293b] leading-relaxed mb-2">
                        {entry.fanficText}
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-[#15803d]">
                        {entry.realityEffect}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
