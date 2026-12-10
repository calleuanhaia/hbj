import {
  ChangeEvent,
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Palette,
  PenTool,
  Plus,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  AlbumDoodlePoint,
  AlbumDoodleStroke,
  AlbumPageDecor,
  AlbumPagesMap,
  clampNormalizedPoint,
  computePageFlipAngleDeg,
  computePageFlipDurationMs,
  computePageTurnProgress,
  shouldCommitPageTurn,
} from '../game/albumStorage';
import {
  appendFicNotePageStroke,
  clearFicNotePageStrokes,
  FIC_NOTE_RULES,
  FicNoteEntry,
  getFicNoteEntryPageIndex,
  getFicNotePageDecor,
  loadFicNotePages,
  parseFicNoteExportBundle,
  saveFicNotePages,
  serializeFicNoteExportBundle,
  undoFicNotePageStroke,
} from '../game/ficNote';
import {
  playFicNoteRewriteChime,
  playLevelUp,
  playPageFlipSfx,
  playUiTick,
} from '../game/audio';

export type FicNoteToolMode = 'draw' | 'erase';

interface FicNoteModalProps {
  entries: FicNoteEntry[];
  onInscribeWish?: (wishText: string, pageIndex?: number) => FicNoteEntry | null;
  onUpdateEntry?: (id: string, wishText: string) => void;
  onDeleteEntry?: (id: string) => void;
  onReplaceEntries?: (entries: FicNoteEntry[]) => void;
  onClose: () => void;
}

interface ActiveFlipState {
  token: number;
  direction: 'next' | 'prev';
  progress: number;
  targetSpread: number;
  isDragging: boolean;
  phase: 'drag' | 'prepare' | 'animating';
  durationMs: number;
  commitTurn: boolean;
}

const SIGNED_PAGES_STORAGE_KEY = 'larpersona_fic_note_signed_v1';

const NOTEBOOK_RULED_PAPER_STYLE: CSSProperties = {
  backgroundColor: '#fffdf7',
  backgroundImage:
    'linear-gradient(90deg, transparent 38px, rgba(225, 29, 72, 0.34) 38px, rgba(225, 29, 72, 0.34) 40px, transparent 40px), repeating-linear-gradient(180deg, transparent, transparent 27px, rgba(148, 163, 184, 0.38) 28px)',
};

const DOODLE_COLORS: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#11131a', label: 'Ink Black' },
  { hex: '#e11d48', label: 'Crimson' },
  { hex: '#1d4ed8', label: 'Blue Pen' },
  { hex: '#d97706', label: 'Gold' },
  { hex: '#15803d', label: 'Forest' },
  { hex: '#7c3aed', label: 'Violet' },
];

const DOODLE_WIDTHS: ReadonlyArray<{ size: number; label: string }> = [
  { size: 2.5, label: 'Fine' },
  { size: 5, label: 'Pen' },
  { size: 9, label: 'Marker' },
];

const ERASER_WIDTHS: ReadonlyArray<{ size: number; label: string }> = [
  { size: 10, label: 'Small' },
  { size: 18, label: 'Medium' },
  { size: 30, label: 'Wide' },
];

function loadSignedPages(): Record<number, boolean> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(SIGNED_PAGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function persistSignedPages(next: Record<number, boolean>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SIGNED_PAGES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function FicNoteModal({
  entries,
  onReplaceEntries,
  onClose,
}: FicNoteModalProps) {
  const [pages, setPages] = useState<AlbumPagesMap>(() => loadFicNotePages());
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [minSpreadCount, setMinSpreadCount] = useState(1);
  const [exportStatus, setExportStatus] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const [flashNonce, setFlashNonce] = useState(0);
  const [isGlowing, setIsGlowing] = useState(false);
  const glowTimerRef = useRef<number | null>(null);
  const importBundleInputRef = useRef<HTMLInputElement | null>(null);

  // 3D Page-Flip drag & CSS transition state
  const bookStageRef = useRef<HTMLDivElement | null>(null);
  const flipRafRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const flipTokenRef = useRef<number>(0);
  const [flipState, setFlipState] = useState<ActiveFlipState | null>(null);

  // Notebook Scribble & Eraser Tools
  const [scrapTool, setScrapTool] = useState<FicNoteToolMode>('draw');
  const [activePageIndex, setActivePageIndex] = useState(1);
  const [drawColor, setDrawColor] = useState<string>('#11131a');
  const [drawWidth, setDrawWidth] = useState<number>(4);
  const [eraserWidth, setEraserWidth] = useState<number>(18);
  const [scribbleActivePage, setScribbleActivePage] = useState<number | null>(
    null
  );
  const [signedPages, setSignedPages] = useState<Record<number, boolean>>(() =>
    loadSignedPages()
  );

  const maxDecorSpread = useMemo(() => {
    let highestPage = 1;
    for (const [k, decor] of Object.entries(pages)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && decor && decor.strokes.length > 0) {
        highestPage = Math.max(highestPage, idx);
      }
    }
    return Math.floor(highestPage / 2) + 1;
  }, [pages]);

  const maxEntrySpread = useMemo(() => {
    if (entries.length === 0) return 1;
    let highestPage = 1;
    for (const entry of entries) {
      highestPage = Math.max(highestPage, getFicNoteEntryPageIndex(entry));
    }
    return Math.floor(highestPage / 2) + 1;
  }, [entries]);

  const totalSpreads = Math.max(
    minSpreadCount,
    maxEntrySpread,
    maxDecorSpread
  );
  const safeSpread = Math.min(spreadIdx, totalSpreads - 1);
  const leftPageIndex = safeSpread * 2;
  const rightPageIndex = safeSpread * 2 + 1;

  const signedPageCount = useMemo(() => {
    const signedSet = new Set<number>();
    for (const [k, val] of Object.entries(signedPages)) {
      const idx = Number(k);
      if (val && pages[idx]?.strokes && pages[idx].strokes.length > 0) {
        signedSet.add(idx);
      }
    }
    return signedSet.size;
  }, [signedPages, pages]);

  const getSpreadSlices = useCallback(
    (sIdx: number) => {
      const lIdx = sIdx * 2;
      const rIdx = sIdx * 2 + 1;
      const leftEntries = entries.filter(
        (entry) => getFicNoteEntryPageIndex(entry) === lIdx
      );
      const rightEntries = entries.filter(
        (entry) => getFicNoteEntryPageIndex(entry) === rIdx
      );
      return {
        leftEntries,
        rightEntries,
        leftIdx: lIdx,
        rightIdx: rIdx,
        leftDecor: getFicNotePageDecor(pages, lIdx),
        rightDecor: getFicNotePageDecor(pages, rIdx),
      };
    },
    [entries, pages]
  );

  const currentSlice = useMemo(
    () => getSpreadSlices(safeSpread),
    [getSpreadSlices, safeSpread]
  );

  useEffect(() => {
    if (activePageIndex !== leftPageIndex && activePageIndex !== rightPageIndex) {
      setActivePageIndex(safeSpread === 0 ? rightPageIndex : leftPageIndex);
    }
  }, [activePageIndex, leftPageIndex, rightPageIndex, safeSpread]);

  useEffect(() => {
    return () => {
      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current);
      }
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      if (glowTimerRef.current !== null) {
        window.clearTimeout(glowTimerRef.current);
      }
    };
  }, []);

  const finalizeFlip = useCallback(
    (token: number, targetSpread: number, commitTurn: boolean) => {
      if (flipTokenRef.current !== token) return;
      flipTokenRef.current += 1;
      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }
      setFlipState(null);
      if (commitTurn) {
        setMinSpreadCount((prev) => Math.max(prev, targetSpread + 1));
        setSpreadIdx(Math.max(0, targetSpread));
        setScribbleActivePage(null);
      }
    },
    []
  );

  const animatePageTurn = useCallback(
    (
      direction: 'next' | 'prev',
      targetSpread: number,
      startProgress: number,
      commitTurn: boolean
    ) => {
      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }

      const endProgress = commitTurn ? 1 : 0;
      const token = flipTokenRef.current + 1;
      flipTokenRef.current = token;

      if (commitTurn) {
        playPageFlipSfx();
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        finalizeFlip(token, targetSpread, commitTurn);
        return;
      }

      const durationMs = computePageFlipDurationMs(startProgress, endProgress);

      setFlipState({
        token,
        direction,
        progress: startProgress,
        targetSpread,
        isDragging: false,
        phase: 'prepare',
        durationMs,
        commitTurn,
      });

      flipRafRef.current = window.requestAnimationFrame(() => {
        flipRafRef.current = window.requestAnimationFrame(() => {
          flipRafRef.current = null;
          setFlipState((prev) =>
            prev && prev.token === token
              ? { ...prev, progress: endProgress, phase: 'animating' }
              : prev
          );
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        finalizeFlip(token, targetSpread, commitTurn);
      }, durationMs + 90);
    },
    [finalizeFlip]
  );

  const handleTurnButton = useCallback(
    (direction: 'next' | 'prev') => {
      if (flipState) return;
      if (direction === 'prev' && safeSpread === 0) return;
      const targetSpread =
        direction === 'next' ? safeSpread + 1 : Math.max(0, safeSpread - 1);
      animatePageTurn(direction, targetSpread, 0, true);
    },
    [flipState, safeSpread, animatePageTurn]
  );

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT');
      if (isTyping) return;

      if (e.key === 'ArrowLeft') {
        handleTurnButton('prev');
      } else if (e.key === 'ArrowRight') {
        handleTurnButton('next');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, handleTurnButton]);

  const beginPageCornerOrEdgeDrag = useCallback(
    (direction: 'next' | 'prev', e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || flipState) return;
      if (direction === 'prev' && safeSpread === 0) return;
      const stage = bookStageRef.current;
      if (!stage) return;

      e.preventDefault();
      e.stopPropagation();

      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = null;
      }

      const token = flipTokenRef.current + 1;
      flipTokenRef.current = token;
      const targetSpread =
        direction === 'next' ? safeSpread + 1 : Math.max(0, safeSpread - 1);
      const stageRect = stage.getBoundingClientRect();
      const pageSpanPx = Math.max(140, stageRect.width * 0.5);
      const startX = e.clientX;
      let lastX = e.clientX;
      let lastTime = performance.now();
      let velocityX = 0;
      let movedEnough = false;
      let latestProgress = 0.03;

      setFlipState({
        token,
        direction,
        progress: latestProgress,
        targetSpread,
        isDragging: true,
        phase: 'drag',
        durationMs: 0,
        commitTurn: false,
      });

      const handleWindowMove = (ev: PointerEvent) => {
        const now = performance.now();
        const dt = Math.max(1, now - lastTime);
        velocityX = (ev.clientX - lastX) / dt;
        lastX = ev.clientX;
        lastTime = now;

        const dx = ev.clientX - startX;
        if (Math.abs(dx) > 5) movedEnough = true;
        latestProgress = Math.max(
          0.02,
          computePageTurnProgress(dx, pageSpanPx, direction)
        );
        setFlipState({
          token,
          direction,
          progress: latestProgress,
          targetSpread,
          isDragging: true,
          phase: 'drag',
          durationMs: 0,
          commitTurn: false,
        });
      };

      const handleWindowUp = () => {
        window.removeEventListener('pointermove', handleWindowMove);
        window.removeEventListener('pointerup', handleWindowUp);
        window.removeEventListener('pointercancel', handleWindowUp);

        const commit = !movedEnough
          ? true
          : shouldCommitPageTurn(latestProgress, velocityX, direction);
        animatePageTurn(direction, targetSpread, latestProgress, commit);
      };

      window.addEventListener('pointermove', handleWindowMove);
      window.addEventListener('pointerup', handleWindowUp);
      window.addEventListener('pointercancel', handleWindowUp);
    },
    [flipState, safeSpread, animatePageTurn]
  );

  // Scribble persistence handlers
  const handleAddStroke = useCallback(
    (pageIndex: number, stroke: AlbumDoodleStroke) => {
      setPages((prev) => appendFicNotePageStroke(prev, pageIndex, stroke));
    },
    []
  );

  const handleUndoStroke = useCallback((pageIndex: number) => {
    setPages((prev) => undoFicNotePageStroke(prev, pageIndex));
  }, []);

  const handleClearStrokes = useCallback((pageIndex: number) => {
    setPages((prev) => clearFicNotePageStrokes(prev, pageIndex));
    setScribbleActivePage((prev) => (prev === pageIndex ? null : prev));
    setSignedPages((prev) => {
      if (!prev[pageIndex]) return prev;
      const next = { ...prev };
      delete next[pageIndex];
      persistSignedPages(next);
      return next;
    });
  }, []);

  const handleScribbleStart = useCallback((pageIndex: number) => {
    setScribbleActivePage(pageIndex);
  }, []);

  const handleFinishScribble = useCallback((pageIndex: number) => {
    setSignedPages((prev) => {
      const next = { ...prev, [pageIndex]: true };
      persistSignedPages(next);
      return next;
    });
    setScribbleActivePage(null);
    setActivePageIndex(pageIndex);
    setIsGlowing(true);
    setFlashNonce((n) => n + 1);
    playFicNoteRewriteChime();

    if (glowTimerRef.current) {
      window.clearTimeout(glowTimerRef.current);
    }
    glowTimerRef.current = window.setTimeout(() => {
      setIsGlowing(false);
    }, 900);
  }, []);

  const handleExportFicNote = useCallback(() => {
    try {
      const json = serializeFicNoteExportBundle(pages, entries);
      const dateStr = new Date().toISOString().slice(0, 10);
      const filename = `julia-fic-note-${dateStr}.json`;
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      playLevelUp();
      setExportStatus({
        kind: 'success',
        message: `Exported "${filename}" with all notebook pages and handwritten signatures.`,
      });
    } catch {
      setExportStatus({
        kind: 'error',
        message: 'Could not export the Fic Note file.',
      });
    }
  }, [pages, entries]);

  const handleImportFicNoteFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseFicNoteExportBundle(text);
      if (!parsed) {
        throw new Error('Invalid exported Fic Note JSON file.');
      }
      saveFicNotePages(parsed.pages);
      setPages(parsed.pages);
      onReplaceEntries?.(parsed.entries);
      setSpreadIdx(0);
      playLevelUp();
      const pageCount = Object.keys(parsed.pages).length;
      setExportStatus({
        kind: 'success',
        message: `Loaded ${pageCount} scribbled page(s) from "${file.name}".`,
      });
    } catch (err) {
      setExportStatus({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Invalid exported Fic Note JSON file.',
      });
    }
  };

  const activeDecor =
    activePageIndex === rightPageIndex
      ? currentSlice.rightDecor
      : currentSlice.leftDecor;
  const activeStrokeCount = activeDecor.strokes.length;

  const targetSlice = useMemo(
    () => (flipState ? getSpreadSlices(flipState.targetSpread) : null),
    [flipState, getSpreadSlices]
  );

  const baseLeftEntries =
    flipState?.direction === 'prev' && targetSlice
      ? targetSlice.leftEntries
      : currentSlice.leftEntries;
  const baseLeftIdx =
    flipState?.direction === 'prev' && targetSlice
      ? targetSlice.leftIdx
      : currentSlice.leftIdx;
  const baseLeftDecor =
    flipState?.direction === 'prev' && targetSlice
      ? targetSlice.leftDecor
      : currentSlice.leftDecor;

  const baseRightEntries =
    flipState?.direction === 'next' && targetSlice
      ? targetSlice.rightEntries
      : currentSlice.rightEntries;
  const baseRightIdx =
    flipState?.direction === 'next' && targetSlice
      ? targetSlice.rightIdx
      : currentSlice.rightIdx;
  const baseRightDecor =
    flipState?.direction === 'next' && targetSlice
      ? targetSlice.rightDecor
      : currentSlice.rightDecor;

  const flipAngleDeg = flipState
    ? computePageFlipAngleDeg(flipState.direction, flipState.progress)
    : 0;
  const flipShadowOpacity = flipState
    ? Math.sin(flipState.progress * Math.PI) * 0.45
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fic-note-heading"
      data-testid="fic-note-modal"
      className="fixed inset-0 z-50 bg-[#07080d]/92 flex justify-center p-2 sm:p-3 overflow-y-auto"
    >
      {isGlowing && (
        <div
          key={`flash-${flashNonce}`}
          data-testid="fic-note-screen-glow"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[70] animate-fic-flash bg-[radial-gradient(circle_at_center,rgba(253,224,71,0.45)_0%,rgba(225,29,72,0.22)_60%,transparent_100%)]"
        />
      )}

      <div
        className={`relative my-auto w-full max-w-[1340px] bg-[#141118] border-4 transition-all duration-300 p-2.5 sm:p-3.5 ${
          isGlowing
            ? 'border-[#fde047] shadow-[0_0_48px_rgba(253,224,71,0.75),8px_8px_0px_#e11d48]'
            : 'border-[#f59e0b] shadow-[0_24px_60px_rgba(0,0,0,0.85),8px_8px_0px_#e11d48]'
        }`}
      >
        {/* Top Notebook Spine Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#f59e0b]/40 pb-2.5 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-[#0a0b10] border border-[#f59e0b] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-[#f59e0b]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#fde047]">
                Julia&apos;s Ruled Notebook · Handwrite &amp; Sign Pages
              </p>
              <h2
                id="fic-note-heading"
                className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0] truncate"
              >
                FIC NOTE
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <input
              ref={importBundleInputRef}
              type="file"
              accept=".json,application/json"
              data-testid="import-fic-note-file-input"
              onChange={handleImportFicNoteFile}
              className="hidden"
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="export-fic-note-btn"
                title="Download a .json backup of your notebook pages & signatures"
                onClick={handleExportFicNote}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 bg-[#0a0b10] hover:bg-[#1e293b] border border-[#22c55e]/70 font-mono text-[11px] sm:text-xs font-bold uppercase text-[#bbf7d0] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
              <button
                type="button"
                data-testid="import-fic-note-btn"
                title="Load a saved .json Fic Note backup"
                onClick={() => importBundleInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 bg-[#0a0b10] hover:bg-[#1e293b] border border-[#f59e0b]/60 font-mono text-[11px] sm:text-xs font-bold uppercase text-[#fde047] cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                playUiTick();
                onClose();
              }}
              aria-label="Close Fic Note"
              className="inline-flex items-center gap-1 px-3 py-1.5 sm:py-2 bg-[#0a0b10] hover:bg-[#3f1d28] border border-[#f8f6f0]/50 font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {exportStatus && (
          <div
            role="status"
            data-testid="fic-note-export-status"
            className={`mb-2.5 px-3 py-2 border flex items-center justify-between gap-2 font-mono text-xs ${
              exportStatus.kind === 'success'
                ? 'bg-[#052e16] border-[#22c55e] text-[#bbf7d0]'
                : 'bg-[#450a0a] border-[#e11d48] text-[#fecdd3]'
            }`}
          >
            <span>{exportStatus.message}</span>
            <button
              type="button"
              aria-label="Dismiss status message"
              onClick={() => setExportStatus(null)}
              className="p-0.5 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {/* Notebook Toolbar: Scribble & Eraser ONLY */}
          <div
            data-testid="fic-note-toolbar"
            className="relative z-30 bg-[#0d0a12] border border-[#f59e0b]/50 p-2 sm:px-3 flex flex-wrap items-center justify-between gap-2 text-[#f8f6f0]"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="fic-tool-draw"
                onClick={() => {
                  playUiTick();
                  setScrapTool('draw');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                  scrapTool === 'draw'
                    ? 'bg-[#f59e0b] text-[#0e1016] border-[#fde047]'
                    : 'bg-[#1a1522] text-[#cbd5e1] border-[#475569] hover:text-white'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Scribble</span>
              </button>

              <button
                type="button"
                data-testid="fic-tool-erase"
                onClick={() => {
                  playUiTick();
                  setScrapTool('erase');
                  setScribbleActivePage(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                  scrapTool === 'erase'
                    ? 'bg-[#f8f6f0] text-[#11131a] border-[#f59e0b]'
                    : 'bg-[#1a1522] text-[#cbd5e1] border-[#475569] hover:text-white'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Eraser</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scrapTool === 'draw' && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    {DOODLE_COLORS.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        data-testid={`draw-color-${sw.label.toLowerCase().replace(/\s+/g, '-')}`}
                        aria-label={`Ink color ${sw.label}`}
                        title={sw.label}
                        onClick={() => setDrawColor(sw.hex)}
                        className={`w-5 h-5 border cursor-pointer transition-transform ${
                          drawColor.toLowerCase() === sw.hex.toLowerCase()
                            ? 'border-white scale-115 ring-1 ring-[#f59e0b]'
                            : 'border-[#64748b]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                    <label
                      title="Pick any custom ink color"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#1a1522] border border-[#64748b] hover:border-[#f59e0b] font-mono text-[10px] uppercase text-[#f8f6f0] cursor-pointer"
                    >
                      <Palette className="w-3 h-3 text-[#fde047]" />
                      <input
                        type="color"
                        data-testid="draw-color-picker"
                        aria-label="Choose custom ink color"
                        value={drawColor}
                        onChange={(e) => setDrawColor(e.target.value)}
                        className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex items-center border border-[#475569] bg-[#1a1522]">
                    {DOODLE_WIDTHS.map((bw) => (
                      <button
                        key={bw.size}
                        type="button"
                        onClick={() => setDrawWidth(bw.size)}
                        className={`px-2 py-1 font-mono text-[11px] uppercase cursor-pointer ${
                          drawWidth === bw.size
                            ? 'bg-[#e11d48] text-white font-bold'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        {bw.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    data-testid="undo-doodle-btn"
                    disabled={activeStrokeCount === 0}
                    onClick={() => {
                      playUiTick();
                      handleUndoStroke(activePageIndex);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1a1522] disabled:opacity-40 border border-[#64748b] font-mono text-[11px] font-bold uppercase text-[#f8f6f0] cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo (P.{activePageIndex + 1})</span>
                  </button>

                  <button
                    type="button"
                    data-testid="clear-doodle-btn"
                    disabled={activeStrokeCount === 0}
                    onClick={() => {
                      playUiTick();
                      handleClearStrokes(activePageIndex);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1a1522] disabled:opacity-40 border border-[#e11d48]/70 font-mono text-[11px] font-bold uppercase text-[#fda4af] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Ink</span>
                  </button>
                </div>
              )}

              {scrapTool === 'erase' && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-[#cbd5e1]">
                    Drag over ink to erase cleanly:
                  </span>

                  <div className="flex items-center border border-[#475569] bg-[#1a1522]">
                    {ERASER_WIDTHS.map((ew) => (
                      <button
                        key={ew.size}
                        type="button"
                        data-testid={`eraser-size-${ew.label.toLowerCase()}`}
                        onClick={() => setEraserWidth(ew.size)}
                        className={`px-2 py-1 font-mono text-[11px] uppercase cursor-pointer ${
                          eraserWidth === ew.size
                            ? 'bg-[#f8f6f0] text-[#11131a] font-bold'
                            : 'text-[#cbd5e1]'
                        }`}
                      >
                        {ew.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    data-testid="undo-doodle-btn"
                    disabled={activeStrokeCount === 0}
                    onClick={() => {
                      playUiTick();
                      handleUndoStroke(activePageIndex);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1a1522] disabled:opacity-40 border border-[#64748b] font-mono text-[11px] font-bold uppercase text-[#f8f6f0] cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo (P.{activePageIndex + 1})</span>
                  </button>

                  <button
                    type="button"
                    data-testid="clear-doodle-btn"
                    disabled={activeStrokeCount === 0}
                    onClick={() => {
                      playUiTick();
                      handleClearStrokes(activePageIndex);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1a1522] disabled:opacity-40 border border-[#e11d48]/70 font-mono text-[11px] font-bold uppercase text-[#fda4af] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All Ink</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Open Two-Page Ruled Notebook Stage with CSS 3D Page Turn */}
          <div
            ref={bookStageRef}
            data-testid="fic-note-book-stage"
            className="album-book-stage relative border-2 border-[#7f745a] bg-[#e9dec7] text-[#11131a] shadow-[inset_0_0_24px_rgba(92,72,38,0.16),0_12px_28px_rgba(0,0,0,0.45)] overflow-visible"
          >
            {/* Layered Page Stack Edge Bars */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-2 z-20"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #d8ccb0 0px, #f7f1e3 1px, #cfc2a4 2px)',
              }}
            />
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 right-0 w-2 z-20"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #cfc2a4 0px, #f7f1e3 1px, #d8ccb0 2px)',
              }}
            />

            {/* Center Book Spine Shadow */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 z-20"
              style={{
                background:
                  'linear-gradient(90deg, rgba(64,46,20,0.18) 0%, rgba(45,30,10,0.34) 48%, rgba(64,46,20,0.14) 100%)',
              }}
            />

            <div className="relative isolate z-10 grid grid-cols-1 lg:grid-cols-2 gap-0">
              <FicNotebookPageSheet
                pageIndex={baseLeftIdx}
                headerTitle={baseLeftIdx === 0 ? 'How To Use It' : 'Fic Note · Ruled Page'}
                bgClass={
                  baseLeftIdx === 0
                    ? 'bg-[#0b0c12] border-b-2 lg:border-b-0 lg:border-r-2 border-[#334155]'
                    : 'bg-[#f4ede0] border-b-2 lg:border-b-0 lg:border-r-2 border-[#c9bea3]'
                }
                pageEntries={baseLeftEntries}
                decor={baseLeftDecor}
                isActivePage={activePageIndex === baseLeftIdx}
                scrapTool={scrapTool}
                drawColor={drawColor}
                drawWidth={drawWidth}
                eraserWidth={eraserWidth}
                onActivatePage={() => setActivePageIndex(baseLeftIdx)}
                onAddStroke={handleAddStroke}
                showFinishScribble={
                  scrapTool === 'draw' && scribbleActivePage === baseLeftIdx
                }
                isSigned={
                  Boolean(signedPages[baseLeftIdx]) && baseLeftDecor.strokes.length > 0
                }
                onScribbleStart={() => handleScribbleStart(baseLeftIdx)}
                onFinishScribble={() => handleFinishScribble(baseLeftIdx)}
              />

              <FicNotebookPageSheet
                pageIndex={baseRightIdx}
                headerTitle="Fic Note · Ruled Page"
                bgClass="bg-[#efe6d4]"
                pageEntries={baseRightEntries}
                decor={baseRightDecor}
                isActivePage={activePageIndex === baseRightIdx}
                scrapTool={scrapTool}
                drawColor={drawColor}
                drawWidth={drawWidth}
                eraserWidth={eraserWidth}
                onActivatePage={() => setActivePageIndex(baseRightIdx)}
                onAddStroke={handleAddStroke}
                showFinishScribble={
                  scrapTool === 'draw' && scribbleActivePage === baseRightIdx
                }
                isSigned={
                  Boolean(signedPages[baseRightIdx]) &&
                  baseRightDecor.strokes.length > 0
                }
                onScribbleStart={() => handleScribbleStart(baseRightIdx)}
                onFinishScribble={() => handleFinishScribble(baseRightIdx)}
              />
            </div>

            {/* Underlying Shadow Cast During Page Turn */}
            {flipState && (
              <div
                aria-hidden="true"
                className={`album-flip-cast-shadow pointer-events-none absolute inset-0 z-[50] ${
                  flipState.phase === 'animating'
                    ? 'album-flip-cast-shadow--animated'
                    : ''
                }`}
                style={{
                  ['--flip-duration' as string]: `${flipState.durationMs}ms`,
                  opacity:
                    flipState.phase === 'drag'
                      ? Math.max(0.08, flipShadowOpacity * 2)
                      : undefined,
                  background:
                    flipState.direction === 'next'
                      ? 'linear-gradient(90deg, rgba(15,10,5,0.22) 0%, rgba(15,10,5,0.44) 48%, rgba(15,10,5,0) 70%)'
                      : 'linear-gradient(270deg, rgba(15,10,5,0.22) 0%, rgba(15,10,5,0.44) 48%, rgba(15,10,5,0) 70%)',
                }}
              />
            )}

            {/* Interactive CSS 3D Double-Sided Turning Leaf */}
            {flipState && targetSlice && (
              <div
                data-testid="turning-page-leaf"
                aria-hidden="true"
                onTransitionEnd={(e) => {
                  if (
                    e.target === e.currentTarget &&
                    e.propertyName === 'transform' &&
                    flipState.phase === 'animating'
                  ) {
                    finalizeFlip(
                      flipState.token,
                      flipState.targetSpread,
                      flipState.commitTurn
                    );
                  }
                }}
                className={`album-flip-leaf ${
                  flipState.phase === 'animating'
                    ? 'album-flip-leaf--animated'
                    : ''
                } hidden lg:block pointer-events-none absolute top-0 bottom-0 z-[60] w-1/2 ${
                  flipState.direction === 'next' ? 'left-1/2' : 'left-0'
                }`}
                style={{
                  transformOrigin:
                    flipState.direction === 'next'
                      ? 'left center'
                      : 'right center',
                  transform: `rotateY(${flipAngleDeg}deg)`,
                  transitionDuration:
                    flipState.phase === 'animating'
                      ? `${flipState.durationMs}ms`
                      : '0ms',
                  ['--flip-duration' as string]: `${flipState.durationMs}ms`,
                }}
              >
                {/* Front Face of Turning Leaf */}
                <div className="album-flip-face absolute inset-0 overflow-hidden ring-1 ring-inset ring-[#b8ab8b]/80 shadow-[0_18px_38px_rgba(24,14,6,0.42)]">
                  <FicNotebookPageSheet
                    isStaticPreview
                    pageIndex={
                      flipState.direction === 'next'
                        ? currentSlice.rightIdx
                        : currentSlice.leftIdx
                    }
                    headerTitle={
                      flipState.direction === 'next'
                        ? 'Fic Note · Ruled Page'
                        : currentSlice.leftIdx === 0
                        ? 'How To Use It'
                        : 'Fic Note · Ruled Page'
                    }
                    bgClass={
                      flipState.direction === 'next'
                        ? 'bg-[#efe6d4]'
                        : currentSlice.leftIdx === 0
                        ? 'bg-[#0b0c12]'
                        : 'bg-[#f4ede0]'
                    }
                    pageEntries={
                      flipState.direction === 'next'
                        ? currentSlice.rightEntries
                        : currentSlice.leftEntries
                    }
                    decor={
                      flipState.direction === 'next'
                        ? currentSlice.rightDecor
                        : currentSlice.leftDecor
                    }
                    isActivePage={false}
                    scrapTool="draw"
                    drawColor={drawColor}
                    drawWidth={drawWidth}
                    eraserWidth={eraserWidth}
                    onActivatePage={() => {}}
                    onAddStroke={() => {}}
                  />
                  <div
                    className={`pointer-events-none absolute inset-y-0 w-10 ${
                      flipState.direction === 'next'
                        ? 'left-0 bg-gradient-to-r from-[#2c1d0c]/25 via-[#2c1d0c]/8 to-transparent'
                        : 'right-0 bg-gradient-to-l from-[#2c1d0c]/25 via-[#2c1d0c]/8 to-transparent'
                    }`}
                  />
                  <div
                    className={`album-flip-leaf-gloss pointer-events-none absolute inset-0 ${
                      flipState.phase === 'animating'
                        ? flipState.direction === 'next'
                          ? 'album-flip-leaf-gloss--next'
                          : 'album-flip-leaf-gloss--prev'
                        : ''
                    }`}
                    style={{
                      background:
                        flipState.direction === 'next'
                          ? 'linear-gradient(90deg, rgba(0,0,0,0.04) 0%, rgba(255,255,255,0.34) 48%, rgba(0,0,0,0.16) 100%)'
                          : 'linear-gradient(270deg, rgba(0,0,0,0.04) 0%, rgba(255,255,255,0.34) 48%, rgba(0,0,0,0.16) 100%)',
                      opacity:
                        flipState.phase === 'drag'
                          ? Math.sin(flipState.progress * Math.PI) * 0.9
                          : undefined,
                    }}
                  />
                </div>

                {/* Back Face of Turning Leaf */}
                <div className="album-flip-face--back absolute inset-0 overflow-hidden ring-1 ring-inset ring-[#b8ab8b]/80 shadow-[0_18px_38px_rgba(24,14,6,0.42)]">
                  <FicNotebookPageSheet
                    isStaticPreview
                    pageIndex={
                      flipState.direction === 'next'
                        ? targetSlice.leftIdx
                        : targetSlice.rightIdx
                    }
                    headerTitle={
                      flipState.direction === 'next'
                        ? targetSlice.leftIdx === 0
                          ? 'How To Use It'
                          : 'Fic Note · Ruled Page'
                        : 'Fic Note · Ruled Page'
                    }
                    bgClass={
                      flipState.direction === 'next'
                        ? targetSlice.leftIdx === 0
                          ? 'bg-[#0b0c12]'
                          : 'bg-[#f4ede0]'
                        : 'bg-[#efe6d4]'
                    }
                    pageEntries={
                      flipState.direction === 'next'
                        ? targetSlice.leftEntries
                        : targetSlice.rightEntries
                    }
                    decor={
                      flipState.direction === 'next'
                        ? targetSlice.leftDecor
                        : targetSlice.rightDecor
                    }
                    isActivePage={false}
                    scrapTool="draw"
                    drawColor={drawColor}
                    drawWidth={drawWidth}
                    eraserWidth={eraserWidth}
                    onActivatePage={() => {}}
                    onAddStroke={() => {}}
                  />
                  <div
                    className={`pointer-events-none absolute inset-y-0 w-10 ${
                      flipState.direction === 'next'
                        ? 'right-0 bg-gradient-to-l from-[#2c1d0c]/25 via-[#2c1d0c]/8 to-transparent'
                        : 'left-0 bg-gradient-to-r from-[#2c1d0c]/25 via-[#2c1d0c]/8 to-transparent'
                    }`}
                  />
                  <div
                    className={`album-flip-leaf-gloss pointer-events-none absolute inset-0 ${
                      flipState.phase === 'animating'
                        ? flipState.direction === 'next'
                          ? 'album-flip-leaf-gloss--next'
                          : 'album-flip-leaf-gloss--prev'
                        : ''
                    }`}
                    style={{
                      background:
                        flipState.direction === 'next'
                          ? 'linear-gradient(270deg, rgba(0,0,0,0.04) 0%, rgba(255,255,255,0.3) 48%, rgba(0,0,0,0.14) 100%)'
                          : 'linear-gradient(90deg, rgba(0,0,0,0.04) 0%, rgba(255,255,255,0.3) 48%, rgba(0,0,0,0.14) 100%)',
                      opacity:
                        flipState.phase === 'drag'
                          ? Math.sin(flipState.progress * Math.PI) * 0.85
                          : undefined,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Mobile / Compact CSS 3D Turning Page Lift */}
            {flipState && (
              <div
                aria-hidden="true"
                className={`album-flip-leaf ${
                  flipState.phase === 'animating'
                    ? 'album-flip-leaf--animated'
                    : ''
                } lg:hidden pointer-events-none absolute inset-0 z-[60] border border-[#b8ab8b] shadow-[0_18px_36px_rgba(0,0,0,0.45)]`}
                style={{
                  transformOrigin:
                    flipState.direction === 'next'
                      ? 'left center'
                      : 'right center',
                  transform: `rotateY(${
                    flipState.direction === 'next'
                      ? -flipState.progress * 102
                      : flipState.progress * 102
                  }deg)`,
                  opacity: Math.max(0.08, 1 - flipState.progress * 0.82),
                  transitionProperty: 'transform, opacity',
                  transitionDuration:
                    flipState.phase === 'animating'
                      ? `${flipState.durationMs}ms`
                      : '0ms',
                  background:
                    'linear-gradient(135deg, rgba(250,245,232,0.96), rgba(226,214,185,0.98))',
                }}
              />
            )}

            {/* Outer Page Edge & Dog-Ear Corner Peel Handles */}
            {safeSpread > 0 && !flipState && (
              <>
                <div
                  aria-hidden="true"
                  onPointerDown={(e) => beginPageCornerOrEdgeDrag('prev', e)}
                  title="Drag right to flip to previous spread"
                  className="hidden lg:block absolute inset-y-4 left-0 w-4 z-[52] cursor-grab active:cursor-grabbing hover:bg-[#f59e0b]/20 transition-colors"
                />
                <button
                  type="button"
                  data-testid="page-corner-prev"
                  aria-label="Drag or click to turn to previous page"
                  title="Drag or click to turn back"
                  onPointerDown={(e) => beginPageCornerOrEdgeDrag('prev', e)}
                  className="group/corner-l absolute bottom-0 left-0 z-[55] w-11 h-11 cursor-grab active:cursor-grabbing touch-none focus:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="block w-full h-full transition-transform duration-150 origin-bottom-left group-hover/corner-l:scale-125"
                    style={{
                      background:
                        'linear-gradient(45deg, rgba(20,13,17,0.38) 0%, rgba(20,13,17,0.12) 45%, #e4d6b7 49%, #fcf8ec 100%)',
                      clipPath: 'polygon(0 0, 0 100%, 100% 100%)',
                      boxShadow: '3px -3px 8px rgba(0,0,0,0.22)',
                    }}
                  />
                </button>
              </>
            )}

            {!flipState && (
              <>
                <div
                  aria-hidden="true"
                  onPointerDown={(e) => beginPageCornerOrEdgeDrag('next', e)}
                  title="Drag left to flip to next spread"
                  className="hidden lg:block absolute inset-y-4 right-0 w-4 z-[52] cursor-grab active:cursor-grabbing hover:bg-[#f59e0b]/20 transition-colors"
                />
                <button
                  type="button"
                  data-testid="page-corner-next"
                  aria-label="Drag or click to turn to next page"
                  title="Drag or click to turn page"
                  onPointerDown={(e) => beginPageCornerOrEdgeDrag('next', e)}
                  className="group/corner-r absolute bottom-0 right-0 z-[55] w-11 h-11 cursor-grab active:cursor-grabbing touch-none focus:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="block w-full h-full transition-transform duration-150 origin-bottom-right group-hover/corner-r:scale-125"
                    style={{
                      background:
                        'linear-gradient(315deg, rgba(20,13,17,0.38) 0%, rgba(20,13,17,0.12) 45%, #e4d6b7 49%, #fcf8ec 100%)',
                      clipPath: 'polygon(100% 0, 0 100%, 100% 100%)',
                      boxShadow: '-3px -3px 8px rgba(0,0,0,0.22)',
                    }}
                  />
                </button>
              </>
            )}
          </div>

          {/* Page Flip Navigation */}
          <div className="relative z-30 flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              data-testid="prev-spread-btn"
              disabled={safeSpread === 0 || Boolean(flipState)}
              onClick={() => handleTurnButton('prev')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0a0b10] disabled:opacity-40 border border-[#f59e0b]/60 font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Spread</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <span
                data-testid="fic-note-spread-indicator"
                className="font-mono text-xs text-[#fde047] tabular-nums"
              >
                Spread {safeSpread + 1} / {totalSpreads} · {signedPageCount} Signed Page
                {signedPageCount === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                data-testid="add-blank-spread-btn"
                onClick={() => {
                  if (flipState) return;
                  const nextTotal = totalSpreads + 1;
                  setMinSpreadCount(nextTotal);
                  animatePageTurn('next', nextTotal - 1, 0, true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0a0b10] hover:bg-[#2a1721] border border-[#f59e0b]/40 font-mono text-[11px] font-bold uppercase text-[#fde047] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>New Blank Spread</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="next-spread-btn"
              disabled={Boolean(flipState)}
              onClick={() => handleTurnButton('next')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0a0b10] disabled:opacity-40 border border-[#f59e0b]/60 font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
            >
              <span>
                {safeSpread >= totalSpreads - 1 ? 'Turn to New Page' : 'Next Spread'}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FicNotebookPageSheet({
  isStaticPreview = false,
  pageIndex,
  headerTitle,
  bgClass,
  pageEntries,
  decor,
  isActivePage,
  scrapTool,
  drawColor,
  drawWidth,
  eraserWidth,
  onActivatePage,
  onAddStroke,
  showFinishScribble = false,
  isSigned = false,
  onScribbleStart,
  onFinishScribble,
}: {
  isStaticPreview?: boolean;
  pageIndex: number;
  headerTitle: string;
  bgClass: string;
  pageEntries: FicNoteEntry[];
  decor: AlbumPageDecor;
  isActivePage: boolean;
  scrapTool: FicNoteToolMode;
  drawColor: string;
  drawWidth: number;
  eraserWidth: number;
  onActivatePage: () => void;
  onAddStroke: (pageIndex: number, stroke: AlbumDoodleStroke) => void;
  showFinishScribble?: boolean;
  isSigned?: boolean;
  onScribbleStart?: () => void;
  onFinishScribble?: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<AlbumDoodleStroke | null>(null);
  const [liveStroke, setLiveStroke] = useState<AlbumDoodleStroke | null>(null);

  const isRulesPage = pageIndex === 0;

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const sheet = sheetRef.current;
    if (!canvas || !sheet) return;
    const width = Math.max(1, Math.round(sheet.clientWidth));
    const height = Math.max(1, Math.round(sheet.clientHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const strokesToDraw = liveStroke
      ? [...decor.strokes, liveStroke]
      : decor.strokes;

    for (const stroke of strokesToDraw) {
      if (stroke.points.length === 0) continue;
      ctx.save();
      ctx.globalCompositeOperation =
        stroke.mode === 'erase' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = stroke.mode === 'erase' ? 'rgba(0,0,0,1)' : stroke.color;
      ctx.fillStyle = stroke.mode === 'erase' ? 'rgba(0,0,0,1)' : stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        const pt = stroke.points[0];
        ctx.beginPath();
        ctx.arc(pt.x * width, pt.y * height, stroke.width * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
        for (let i = 1; i < stroke.points.length; i += 1) {
          ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }, [decor.strokes, liveStroke]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => redrawCanvas());
    obs.observe(sheet);
    return () => obs.disconnect();
  }, [redrawCanvas]);

  const getRelativePoint = (clientX: number, clientY: number): AlbumDoodlePoint => {
    const sheet = sheetRef.current;
    if (!sheet) return { x: 0.5, y: 0.5 };
    const rect = sheet.getBoundingClientRect();
    const rx = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
    const ry = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
    return clampNormalizedPoint(rx, ry);
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (isStaticPreview) return;
    e.preventDefault();
    e.stopPropagation();
    onActivatePage();
    if (scrapTool === 'draw') {
      onScribbleStart?.();
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture support
    }
    const firstPt = getRelativePoint(e.clientX, e.clientY);
    const stroke: AlbumDoodleStroke = {
      id: `stroke_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mode: scrapTool === 'erase' ? 'erase' : 'draw',
      color: scrapTool === 'erase' ? '#000000' : drawColor,
      width: scrapTool === 'erase' ? eraserWidth : drawWidth,
      points: [firstPt],
    };
    activeStrokeRef.current = stroke;
    setLiveStroke(stroke);
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (isStaticPreview || !activeStrokeRef.current) return;
    e.preventDefault();
    const nextPt = getRelativePoint(e.clientX, e.clientY);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (
      prev &&
      Math.hypot(nextPt.x - prev.x, nextPt.y - prev.y) < 0.0025
    ) {
      return;
    }
    const updated: AlbumDoodleStroke = {
      ...activeStrokeRef.current,
      points: [...pts, nextPt],
    };
    activeStrokeRef.current = updated;
    setLiveStroke(updated);
  };

  const finalizeStroke = () => {
    if (!activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setLiveStroke(null);
    onAddStroke(pageIndex, finished);
  };

  return (
    <div
      className={`p-2.5 sm:p-3.5 flex flex-col h-full ${bgClass} ${
        isActivePage && !isStaticPreview ? 'ring-2 ring-inset ring-[#e11d48]/40' : ''
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-1.5 mb-2 font-mono text-xs ${
          isRulesPage
            ? 'border-[#334155] text-[#cbd5e1]'
            : 'border-[#d6cfc2] text-[#64748b]'
        }`}
      >
        <span
          className={`uppercase tracking-widest font-bold ${
            isRulesPage ? 'text-[#fde047]' : 'text-[#991b1b]'
          }`}
        >
          {headerTitle}
        </span>

        <div className="flex items-center gap-2">
          {isSigned && !showFinishScribble && (
            <span
              data-testid={`fic-note-signed-stamp-${pageIndex}`}
              className={`px-1.5 py-0.5 border font-mono text-[9px] font-bold uppercase tracking-wider ${
                isRulesPage
                  ? 'border-[#fde047] text-[#fde047]'
                  : 'border-[#15803d] text-[#15803d] bg-[#dcfce7]/70'
              }`}
            >
              ✓ Signed
            </span>
          )}
          <span className="tabular-nums font-bold">Page {pageIndex + 1}</span>
        </div>
      </div>

      {/* Ruled Notebook Page Sheet */}
      <div
        ref={sheetRef}
        data-testid={
          isStaticPreview ? undefined : `fic-note-page-sheet-${pageIndex}`
        }
        data-paper-style={isRulesPage ? 'death_rules' : 'lined_diary'}
        onPointerDown={() => {
          if (isStaticPreview) return;
          onActivatePage();
        }}
        className={`relative w-full h-[430px] sm:h-[490px] lg:h-[525px] overflow-hidden border select-none ${
          isRulesPage ? 'border-[#334155] bg-[#08090d]' : 'border-[#d6cfc2]/80'
        }`}
        style={isRulesPage ? undefined : NOTEBOOK_RULED_PAPER_STYLE}
      >
        {/* Page 1: Iconic Black Fic Note Rules Cover */}
        {isRulesPage && (
          <div className="h-full p-5 sm:p-7 flex flex-col justify-between text-[#f8f6f0]">
            <div>
              <div className="text-center border-b border-[#334155] pb-3 mb-5">
                <p className="font-display text-4xl font-extrabold tracking-[0.18em] uppercase text-[#f8f6f0]">
                  FIC NOTE
                </p>
                <p className="font-mono text-xs tracking-[0.35em] uppercase text-[#94a3b8] mt-1">
                  HOW TO USE IT
                </p>
              </div>

              <ol className="space-y-4">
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
            </div>

            <div className="pt-3 border-t border-[#272a36] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#94a3b8]">
              <span>Drag corners or use arrows to turn pages</span>
              <span className="text-[#f59e0b] font-bold">Bonus Keepsake</span>
            </div>
          </div>
        )}

        {/* Preserved Read-Only Legacy Written Lines (if any) */}
        {!isRulesPage && pageEntries.length > 0 && (
          <div className="relative z-10 h-full overflow-y-auto pl-12 pr-4 py-[18px] space-y-1 pointer-events-none">
            {pageEntries.map((entry) => (
              <p
                key={entry.id}
                data-testid={`fic-note-entry-${entry.id}`}
                className="text-sm sm:text-[15px] font-medium text-[#11131a] leading-[28px] whitespace-pre-wrap break-words"
              >
                {entry.wish}
              </p>
            ))}
          </div>
        )}

        {/* Freehand Scribble & Eraser Canvas Overlay */}
        <canvas
          ref={canvasRef}
          data-testid={
            isStaticPreview ? undefined : `fic-note-doodle-canvas-${pageIndex}`
          }
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={finalizeStroke}
          onPointerCancel={finalizeStroke}
          className={`absolute inset-0 w-full h-full z-[45] ${
            isStaticPreview
              ? 'pointer-events-none'
              : scrapTool === 'erase'
              ? 'pointer-events-auto cursor-cell touch-none'
              : 'pointer-events-auto cursor-crosshair touch-none'
          }`}
        />

        {/* Finish Button Appears at Bottom as Soon as Scribble Writing Begins */}
        {!isStaticPreview && showFinishScribble && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[55]"
          >
            <button
              type="button"
              data-testid={`fic-note-scribble-finish-${pageIndex}`}
              onClick={() => onFinishScribble?.()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#11131a] hover:bg-[#15803d] text-[#fde047] hover:text-white font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#f59e0b] shadow-[3px_3px_0px_#e11d48] cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Finish</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
