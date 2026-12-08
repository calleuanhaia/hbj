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
  BookHeart,
  Cake,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  Crown,
  Download,
  Edit3,
  Eraser,
  GripHorizontal,
  Heart,
  ImagePlus,
  Minus,
  Move,
  Palette,
  PenTool,
  Plus,
  RotateCcw,
  RotateCw,
  Smile,
  Sparkles,
  Star,
  Sticker as StickerIcon,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { GAME_ASSETS } from './AssetImage';
import {
  AlbumDoodlePoint,
  AlbumDoodleStroke,
  AlbumFrameTheme,
  AlbumNoteVariant,
  AlbumPageDecor,
  AlbumPageNote,
  AlbumPagesMap,
  AlbumPageSticker,
  AlbumPaperStyle,
  AlbumPhoto,
  AlbumSheetStickerId,
  AlbumSticker,
  AlbumTapeColor,
  clampNormalizedPoint,
  clampNormalizedPosition,
  compressRealPhotoFile,
  computePageFlipAngleDeg,
  computePageFlipDurationMs,
  computePageTurnProgress,
  computePointerRotationDeg,
  CopiedAlbumPageSnapshot,
  createAlbumPhotoRecord,
  createCopiedAlbumPageSnapshot,
  getEmptyPageDecor,
  getNextAlbumZIndex,
  getPhotoPageIndex,
  getResolvedPhotoPosition,
  hasAnyPageContent,
  normalizeEmojiStickerText,
  normalizeFullRotationDeg,
  parseAlbumExportBundle,
  pasteAlbumPageSnapshot,
  PHOTOBOOTH_PRESETS,
  PhotoboothPreset,
  renderPhotoboothPolaroidImage,
  serializeAlbumExportBundle,
  shouldCommitPageTurn,
} from '../game/albumStorage';
import { CameraCapturePanel } from './CameraCapturePanel';
import {
  playCorpseCollect,
  playHeal,
  playLevelUp,
  playPageFlipSfx,
  playStickerPopSfx,
  playUiTick,
} from '../game/audio';

export type ScrapbookToolMode = 'move' | 'note' | 'draw' | 'erase' | 'sticker';

interface BirthdayAlbumModalProps {
  photos: AlbumPhoto[];
  albumPages: AlbumPagesMap;
  hasSteelBall?: boolean;
  initialTab?: 'album' | 'upload' | 'booth';
  onAddPhotos: (newPhotos: AlbumPhoto[]) => void;
  onUpdatePhoto: (
    id: string,
    patch: Partial<
      Pick<
        AlbumPhoto,
        | 'title'
        | 'caption'
        | 'dateLabel'
        | 'frameTheme'
        | 'sticker'
        | 'favorite'
        | 'rotationDeg'
        | 'tapeColor'
        | 'pageX'
        | 'pageY'
        | 'zIndex'
        | 'pageIndex'
      >
    >
  ) => void;
  onDeletePhoto: (id: string) => void;
  onAddNote: (
    pageIndex: number,
    input: {
      text?: string;
      xPct?: number;
      yPct?: number;
      color?: string;
      variant?: AlbumNoteVariant;
    }
  ) => AlbumPageNote;
  onUpdateNote: (
    pageIndex: number,
    noteId: string,
    patch: Partial<
      Pick<
        AlbumPageNote,
        'text' | 'xPct' | 'yPct' | 'color' | 'variant' | 'rotationDeg' | 'zIndex'
      >
    >
  ) => void;
  onDeleteNote: (pageIndex: number, noteId: string) => void;
  onAddStroke: (pageIndex: number, stroke: AlbumDoodleStroke) => void;
  onUndoStroke: (pageIndex: number) => void;
  onClearStrokes: (pageIndex: number) => void;
  onSetPaperStyle: (pageIndex: number, paperStyle: AlbumPaperStyle) => void;
  onPastePage: (snapshot: CopiedAlbumPageSnapshot, targetPageIndex: number) => void;
  onImportBundle: (bundle: { pages: AlbumPagesMap; photos: AlbumPhoto[] }) => void;
  onAddSticker: (
    pageIndex: number,
    input: {
      stickerId: AlbumSheetStickerId;
      emoji?: string;
      scale?: number;
      xPct?: number;
      yPct?: number;
    }
  ) => AlbumPageSticker;
  onUpdateSticker: (
    pageIndex: number,
    stickerRecordId: string,
    patch: Partial<
      Pick<AlbumPageSticker, 'xPct' | 'yPct' | 'rotationDeg' | 'scale' | 'zIndex'>
    >
  ) => void;
  onDeleteSticker: (pageIndex: number, stickerRecordId: string) => void;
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

const FRAME_CLASSES: Record<AlbumFrameTheme, { card: string; text: string; sub: string }> = {
  classic_cream: {
    card: 'bg-[#fcfaf2] border-[#d6cfc2]',
    text: 'text-[#1e293b]',
    sub: 'text-[#64748b]',
  },
  persona_crimson: {
    card: 'bg-[#181016] border-[#e11d48]',
    text: 'text-[#f8f6f0]',
    sub: 'text-[#fda4af]',
  },
  jojo_gold: {
    card: 'bg-[#1c160b] border-[#f59e0b]',
    text: 'text-[#fef3c7]',
    sub: 'text-[#fcd34d]',
  },
  sbr_turquoise: {
    card: 'bg-[#082226] border-[#2dd4bf]',
    text: 'text-[#ecfeff]',
    sub: 'text-[#5eead4]',
  },
};

const TAPE_CLASSES: Record<AlbumTapeColor, string> = {
  gold: 'bg-[#f59e0b]/75 border-[#b45309]/45',
  crimson: 'bg-[#e11d48]/75 border-[#881337]/45',
  turquoise: 'bg-[#14b8a6]/75 border-[#115e59]/45',
  noir: 'bg-[#1e293b]/85 border-[#f8f6f0]/35',
};

const STICKER_LABELS: Record<AlbumSticker, string> = {
  none: 'No Sticker',
  cake: '20th Cake',
  star: 'Joestar ★',
  heart: '♥ Heart',
  menacing: 'ゴゴゴ',
  crown: '20th Crown',
};

const STICKER_BADGE: Record<AlbumSticker, string> = {
  none: '',
  cake: '20TH CAKE',
  star: '★ JOESTAR',
  heart: '♥ LOVED',
  menacing: 'ゴゴゴ',
  crown: 'CHAPTER 20',
};

const SHEET_STICKER_CATALOG: ReadonlyArray<{
  id: Exclude<AlbumSheetStickerId, 'emoji'>;
  label: string;
  badge: string;
  bg: string;
  fg: string;
  border: string;
}> = [
  {
    id: 'cake_20',
    label: '20th Cake',
    badge: 'HAPPY 20TH',
    bg: '#fef08a',
    fg: '#991b1b',
    border: '#d97706',
  },
  {
    id: 'joestar_star',
    label: 'Joestar Star',
    badge: 'JOESTAR',
    bg: '#4c1d95',
    fg: '#fde047',
    border: '#f59e0b',
  },
  {
    id: 'menacing_sfx',
    label: 'Menacing',
    badge: 'ゴゴゴゴ',
    bg: '#181016',
    fg: '#e879f9',
    border: '#a855f7',
  },
  {
    id: 'phantom_mask',
    label: 'Take Heart',
    badge: 'PHANTOM 20',
    bg: '#e11d48',
    fg: '#ffffff',
    border: '#11131a',
  },
  {
    id: 'steel_ball',
    label: 'Steel Ball',
    badge: 'NYO-HO!',
    bg: '#065f46',
    fg: '#a7f3d0',
    border: '#34d399',
  },
  {
    id: 'golden_crown',
    label: '20th Crown',
    badge: 'QUEEN JULIA',
    bg: '#f59e0b',
    fg: '#11131a',
    border: '#78350f',
  },
  {
    id: 'house_cane',
    label: 'Not Lupus',
    badge: 'NOT LUPUS',
    bg: '#0f172a',
    fg: '#38bdf8',
    border: '#0284c7',
  },
  {
    id: 'washi_strip',
    label: 'Washi Tape',
    badge: 'MEMORIES ♥',
    bg: '#fbcfe8',
    fg: '#831843',
    border: '#db2777',
  },
];

const PAPER_STYLE_META: Record<
  AlbumPaperStyle,
  { label: string; style: CSSProperties }
> = {
  dot_cream: {
    label: 'Dotted Linen',
    style: {
      backgroundColor: 'transparent',
      backgroundImage: 'radial-gradient(#c8bda2 1px, transparent 1px)',
      backgroundSize: '20px 20px',
    },
  },
  lined_diary: {
    label: 'Diary Lined',
    style: {
      backgroundColor: '#fffdf7',
      backgroundImage:
        'linear-gradient(90deg, transparent 34px, rgba(225, 29, 72, 0.28) 34px, rgba(225, 29, 72, 0.28) 36px, transparent 36px), repeating-linear-gradient(180deg, transparent, transparent 27px, rgba(148, 163, 184, 0.35) 28px)',
    },
  },
  grid_graph: {
    label: 'Sketch Grid',
    style: {
      backgroundColor: '#f8fafc',
      backgroundImage:
        'linear-gradient(to right, rgba(148, 163, 184, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
      backgroundSize: '20px 20px',
    },
  },
  confetti_party: {
    label: '20th Confetti',
    style: {
      backgroundColor: '#fffbeb',
      backgroundImage:
        'radial-gradient(#f59e0b 1.5px, transparent 1.5px), radial-gradient(#ec4899 1.5px, transparent 1.5px), radial-gradient(#38bdf8 1.5px, transparent 1.5px)',
      backgroundSize: '36px 36px, 44px 44px, 52px 52px',
      backgroundPosition: '0 0, 14px 18px, 26px 8px',
    },
  },
  crimson_velvet: {
    label: 'Calling Card Rose',
    style: {
      backgroundColor: '#fdf2f8',
      backgroundImage:
        'repeating-linear-gradient(-45deg, rgba(225, 29, 72, 0.05), rgba(225, 29, 72, 0.05) 12px, transparent 12px, transparent 24px)',
    },
  },
};

const EMOJI_STICKER_PRESETS: ReadonlyArray<string> = [
  '🎂',
  '💖',
  '✨',
  '👑',
  '🦋',
  '🌟',
  '🍓',
  '🎀',
  '🎉',
  '🔥',
  '🩺',
  '💊',
  '📸',
  '🫶',
  '🐱',
  '🎵',
  '💀',
  '🌺',
];

const DOODLE_COLORS: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#11131a', label: 'Ink Black' },
  { hex: '#e11d48', label: 'Crimson' },
  { hex: '#d97706', label: 'Gold' },
  { hex: '#1d4ed8', label: 'Cobalt' },
  { hex: '#15803d', label: 'Forest' },
  { hex: '#ec4899', label: 'Pink' },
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

const STICKY_COLORS: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#fef08a', label: 'Sunny Cream' },
  { hex: '#fbcfe8', label: 'Blush Pink' },
  { hex: '#bae6fd', label: 'Sky Blue' },
  { hex: '#bbf7d0', label: 'Mint Leaf' },
];

const INK_NOTE_COLORS: ReadonlyArray<{ hex: string; label: string }> = [
  { hex: '#11131a', label: 'Charcoal Ink' },
  { hex: '#be123c', label: 'Crimson Ink' },
  { hex: '#1d4ed8', label: 'Royal Ink' },
  { hex: '#15803d', label: 'Forest Ink' },
];

const PHOTOS_PER_SPREAD = 4;

export function BirthdayAlbumModal({
  photos,
  albumPages,
  hasSteelBall = false,
  initialTab = 'album',
  onAddPhotos,
  onUpdatePhoto,
  onDeletePhoto,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddStroke,
  onUndoStroke,
  onClearStrokes,
  onSetPaperStyle,
  onPastePage,
  onImportBundle,
  onAddSticker,
  onUpdateSticker,
  onDeleteSticker,
  onClose,
}: BirthdayAlbumModalProps) {
  const [tab, setTab] = useState<'album' | 'upload' | 'booth'>(initialTab);
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [blankBookOpened, setBlankBookOpened] = useState(false);
  const [minSpreadCount, setMinSpreadCount] = useState(1);
  const [copiedPage, setCopiedPage] = useState<CopiedAlbumPageSnapshot | null>(null);
  const [exportStatus, setExportStatus] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  // 3D Page-Flip drag & CSS transition state
  const bookStageRef = useRef<HTMLDivElement | null>(null);
  const flipRafRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const flipTokenRef = useRef<number>(0);
  const [flipState, setFlipState] = useState<ActiveFlipState | null>(null);

  // Scrapbook freeform tools
  const [scrapTool, setScrapTool] = useState<ScrapbookToolMode>('move');
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [drawColor, setDrawColor] = useState<string>('#e11d48');
  const [drawWidth, setDrawWidth] = useState<number>(5);
  const [eraserWidth, setEraserWidth] = useState<number>(18);
  const [noteVariant, setNoteVariant] = useState<AlbumNoteVariant>('sticky');
  const [noteColor, setNoteColor] = useState<string>('#fef08a');
  const [selectedStickerId, setSelectedStickerId] =
    useState<AlbumSheetStickerId>('emoji');
  const [selectedEmoji, setSelectedEmoji] = useState<string>('🦋');
  const [customEmojiInput, setCustomEmojiInput] = useState<string>('');
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);

  // Polaroid inline meta edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editDate, setEditDate] = useState('');

  // Upload real photo draft state
  const [uploadPreviews, setUploadPreviews] = useState<string[]>([]);
  const [uploadTitle, setUploadTitle] = useState('Chapter 20 Memory');
  const [uploadCaption, setUploadCaption] = useState('Real-life moment pinned to Julia’s 20th Album.');
  const [uploadDate, setUploadDate] = useState('Birthday Year 20');
  const [uploadFrame, setUploadFrame] = useState<AlbumFrameTheme>('classic_cream');
  const [uploadSticker, setUploadSticker] = useState<AlbumSticker>('heart');
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);

  // Photo Booth state
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PHOTOBOOTH_PRESETS[0].id);
  const [boothCaption, setBoothCaption] = useState<string>(PHOTOBOOTH_PRESETS[0].defaultCaption);
  const [boothSticker, setBoothSticker] = useState<AlbumSticker>(PHOTOBOOTH_PRESETS[0].sticker);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [boothStatus, setBoothStatus] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importBundleInputRef = useRef<HTMLInputElement | null>(null);

  const selectedPreset: PhotoboothPreset = useMemo(
    () => PHOTOBOOTH_PRESETS.find((p) => p.id === selectedPresetId) ?? PHOTOBOOTH_PRESETS[0],
    [selectedPresetId]
  );

  const maxDecorSpread = useMemo(() => {
    let highestPage = 0;
    for (const [k, decor] of Object.entries(albumPages)) {
      const idx = Number(k);
      if (
        Number.isInteger(idx) &&
        decor &&
        (decor.notes.length > 0 ||
          decor.strokes.length > 0 ||
          (decor.stickers?.length ?? 0) > 0 ||
          (decor.paperStyle !== undefined && decor.paperStyle !== 'dot_cream'))
      ) {
        highestPage = Math.max(highestPage, idx);
      }
    }
    return Math.floor(highestPage / 2) + 1;
  }, [albumPages]);

  const maxPhotoSpread = useMemo(() => {
    if (photos.length === 0) return 1;
    let highestPhotoPage = 0;
    photos.forEach((p, idx) => {
      highestPhotoPage = Math.max(highestPhotoPage, getPhotoPageIndex(p, idx));
    });
    return Math.floor(highestPhotoPage / 2) + 1;
  }, [photos]);

  const totalSpreads = Math.max(
    minSpreadCount,
    maxPhotoSpread,
    maxDecorSpread
  );
  const safeSpread = Math.min(spreadIdx, totalSpreads - 1);
  const leftPageIndex = safeSpread * 2;
  const rightPageIndex = safeSpread * 2 + 1;

  const getSpreadSlices = useCallback(
    (sIdx: number) => {
      const lIdx = sIdx * 2;
      const rIdx = sIdx * 2 + 1;
      const leftPhotos = photos.filter(
        (photo, idx) => getPhotoPageIndex(photo, idx) === lIdx
      );
      const rightPhotos = photos.filter(
        (photo, idx) => getPhotoPageIndex(photo, idx) === rIdx
      );
      return {
        leftPhotos,
        rightPhotos,
        leftIdx: lIdx,
        rightIdx: rIdx,
        leftDecor: albumPages[lIdx] ?? getEmptyPageDecor(lIdx),
        rightDecor: albumPages[rIdx] ?? getEmptyPageDecor(rIdx),
      };
    },
    [photos, albumPages]
  );

  const currentSlice = useMemo(
    () => getSpreadSlices(safeSpread),
    [getSpreadSlices, safeSpread]
  );

  const hasSavedBookContent =
    photos.length > 0 || hasAnyPageContent(albumPages) || blankBookOpened;

  useEffect(() => {
    if (activePageIndex !== leftPageIndex && activePageIndex !== rightPageIndex) {
      setActivePageIndex(leftPageIndex);
    }
  }, [activePageIndex, leftPageIndex, rightPageIndex]);

  useEffect(() => {
    return () => {
      if (flipRafRef.current !== null) {
        window.cancelAnimationFrame(flipRafRef.current);
      }
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (editingNoteKey) {
          setEditingNoteKey(null);
          return;
        }
        if (editingId) {
          setEditingId(null);
          return;
        }
        playUiTick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, editingNoteKey, editingId]);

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
        setEditingNoteKey(null);
        setEditingId(null);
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

  const handleSelectFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setIsProcessingUpload(true);
    try {
      const urls = await Promise.all(files.map((file) => compressRealPhotoFile(file)));
      setUploadPreviews(urls.filter(Boolean));
      playHeal();
    } finally {
      setIsProcessingUpload(false);
      e.target.value = '';
    }
  };

  const handlePinUploadedPhotos = () => {
    if (uploadPreviews.length === 0) return;
    const records = uploadPreviews.map((url, idx) =>
      createAlbumPhotoRecord({
        sourceType: 'real_photo',
        imageDataUrl: url,
        pageIndex: activePageIndex,
        title:
          uploadPreviews.length > 1
            ? `${uploadTitle.trim() || 'Real Memory'} #${idx + 1}`
            : uploadTitle.trim() || 'Real Memory',
        caption: uploadCaption.trim() || 'A special Chapter 20 snapshot.',
        dateLabel: uploadDate.trim() || '20th Birthday',
        frameTheme: uploadFrame,
        sticker: uploadSticker,
        favorite: false,
      })
    );
    onAddPhotos(records);
    playLevelUp();
    setUploadPreviews([]);
    setSpreadIdx(Math.floor(activePageIndex / 2));
    setTab('album');
  };

  const handlePinDirectCameraPhoto = (dataUrl: string) => {
    const record = createAlbumPhotoRecord({
      sourceType: 'real_photo',
      imageDataUrl: dataUrl,
      pageIndex: activePageIndex,
      title: uploadTitle.trim() || 'Camera Polaroid',
      caption: uploadCaption.trim() || 'Captured right inside Julia’s 20th Album!',
      dateLabel: uploadDate.trim() || '20th Birthday',
      frameTheme: uploadFrame,
      sticker: uploadSticker,
      favorite: false,
    });
    onAddPhotos([record]);
    setCameraFlash(true);
    window.setTimeout(() => setCameraFlash(false), 450);
    setSpreadIdx(Math.floor(activePageIndex / 2));
    setTab('album');
  };

  const handleSnapPhotobooth = () => {
    const assetMap: Record<PhotoboothPreset['avatarKey'], string> = {
      cake: GAME_ASSETS.finaleCake,
      julia: GAME_ASSETS.julia,
      house: hasSteelBall ? GAME_ASSETS.houseJohnny : GAME_ASSETS.house,
      johnny: GAME_ASSETS.houseJohnny,
      sephiroth: GAME_ASSETS.sephiroth,
      mario_bowser: GAME_ASSETS.drBowserDoc,
    };
    const imgSrc = assetMap[selectedPreset.avatarKey];

    const img = new Image();
    img.crossOrigin = 'anonymous';
    const finalizeCapture = (loadedImg: HTMLImageElement | null) => {
      const dataUrl = renderPhotoboothPolaroidImage(selectedPreset, loadedImg);
      if (!dataUrl) return;
      const record = createAlbumPhotoRecord({
        sourceType: 'game_polaroid',
        imageDataUrl: dataUrl,
        pageIndex: activePageIndex,
        title: selectedPreset.defaultTitle,
        caption: boothCaption.trim() || selectedPreset.defaultCaption,
        dateLabel: 'In-Game Photo Booth',
        frameTheme: selectedPreset.frameTheme,
        sticker: boothSticker,
        favorite: false,
      });
      onAddPhotos([record]);
      playCorpseCollect();
      setCameraFlash(true);
      setBoothStatus(`Saved "${record.title}" to Page ${activePageIndex + 1} of your Album!`);
      window.setTimeout(() => setCameraFlash(false), 450);
    };

    img.onload = () => finalizeCapture(img);
    img.onerror = () => finalizeCapture(null);
    img.src = imgSrc;
  };

  const beginEdit = (photo: AlbumPhoto) => {
    setEditingId(photo.id);
    setEditTitle(photo.title);
    setEditCaption(photo.caption);
    setEditDate(photo.dateLabel);
  };

  const saveEdit = (id: string) => {
    onUpdatePhoto(id, {
      title: editTitle.trim() || 'Memory',
      caption: editCaption.trim(),
      dateLabel: editDate.trim() || 'Chapter 20',
    });
    setEditingId(null);
    playUiTick();
  };

  const handleCreateNoteAt = useCallback(
    (pageIndex: number, xPct: number, yPct: number) => {
      setActivePageIndex(pageIndex);
      const created = onAddNote(pageIndex, {
        text: '',
        xPct,
        yPct,
        variant: noteVariant,
        color: noteColor,
      });
      setEditingNoteKey(`${pageIndex}:${created.id}`);
      playUiTick();
    },
    [onAddNote, noteVariant, noteColor]
  );

  const applyNoteColor = useCallback(
    (hex: string) => {
      setNoteColor(hex);
      if (editingNoteKey) {
        const sep = editingNoteKey.indexOf(':');
        if (sep > 0) {
          const pIdx = Number(editingNoteKey.slice(0, sep));
          const noteId = editingNoteKey.slice(sep + 1);
          if (Number.isInteger(pIdx) && noteId) {
            onUpdateNote(pIdx, noteId, { color: hex });
          }
        }
      }
    },
    [editingNoteKey, onUpdateNote]
  );

  const handlePlaceStickerAt = useCallback(
    (
      pageIndex: number,
      xPct: number,
      yPct: number,
      override?: { stickerId: AlbumSheetStickerId; emoji?: string }
    ) => {
      setActivePageIndex(pageIndex);
      const nextStickerId = override?.stickerId ?? selectedStickerId;
      const nextEmoji = override?.emoji ?? selectedEmoji;
      onAddSticker(pageIndex, {
        stickerId: nextStickerId,
        ...(nextStickerId === 'emoji' ? { emoji: nextEmoji } : {}),
        xPct,
        yPct,
      });
      playStickerPopSfx();
    },
    [onAddSticker, selectedStickerId, selectedEmoji]
  );

  const handleCopyPage = useCallback(
    (pageIndex: number) => {
      setActivePageIndex(pageIndex);
      setCopiedPage(createCopiedAlbumPageSnapshot(albumPages, photos, pageIndex));
      playUiTick();
    },
    [albumPages, photos]
  );

  const handlePasteToPage = useCallback(
    (targetPageIndex: number) => {
      if (!copiedPage) return;
      setActivePageIndex(targetPageIndex);
      onPastePage(copiedPage, targetPageIndex);
      playStickerPopSfx();
    },
    [copiedPage, onPastePage]
  );

  const handleExportAlbum = useCallback(() => {
    try {
      const json = serializeAlbumExportBundle(albumPages, photos);
      const dateStr = new Date().toISOString().slice(0, 10);
      const filename = `julia-20th-album-${dateStr}.json`;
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
        message: `Exported "${filename}"! Send this file in chat so your pages can be locked into the game permanently.`,
      });
    } catch {
      setExportStatus({
        kind: 'error',
        message: 'Could not export the album file.',
      });
    }
  }, [albumPages, photos]);

  const handleImportAlbumFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseAlbumExportBundle(text);
      onImportBundle(parsed);
      setBlankBookOpened(true);
      setSpreadIdx(0);
      setTab('album');
      playLevelUp();
      const pageCount = Object.keys(parsed.pages).length;
      setExportStatus({
        kind: 'success',
        message: `Loaded ${pageCount} decorated page(s) and ${parsed.photos.length} photo(s) from "${file.name}".`,
      });
    } catch (err) {
      setExportStatus({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Invalid exported album JSON file.',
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

  const baseLeftPhotos =
    flipState?.direction === 'prev' && targetSlice
      ? targetSlice.leftPhotos
      : currentSlice.leftPhotos;
  const baseLeftIdx =
    flipState?.direction === 'prev' && targetSlice
      ? targetSlice.leftIdx
      : currentSlice.leftIdx;
  const baseLeftDecor =
    flipState?.direction === 'prev' && targetSlice
      ? targetSlice.leftDecor
      : currentSlice.leftDecor;

  const baseRightPhotos =
    flipState?.direction === 'next' && targetSlice
      ? targetSlice.rightPhotos
      : currentSlice.rightPhotos;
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
      aria-labelledby="album-modal-title"
      data-testid="birthday-album-modal"
      className="fixed inset-0 z-50 bg-[#07080d]/92 flex justify-center p-2 sm:p-3 overflow-y-auto"
    >
      {/* Camera Flash Effect */}
      {cameraFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[70] bg-white/80 animate-fic-flash"
        />
      )}

      <div className="relative my-auto w-full max-w-[1340px] bg-[#2b191d] border-4 border-[#f59e0b] shadow-[0_24px_60px_rgba(0,0,0,0.85),8px_8px_0px_#e11d48] p-2.5 sm:p-3.5">
        {/* Leather Scrapbook Top Spine */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#f59e0b]/40 pb-2.5 mb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-[#140d11] border border-[#f59e0b] flex items-center justify-center shrink-0">
              <BookHeart className="w-4 h-4 text-[#f59e0b]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#fde047]">
                Julia’s 20th Birthday Keepsake · Real Photos &amp; Game Polaroids
              </p>
              <h2
                id="album-modal-title"
                className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0] truncate"
              >
                The Chapter 20 Scrapbook Album
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <div className="flex flex-wrap items-center bg-[#140d11] border border-[#f59e0b]/50 p-0.5 max-w-full">
              <button
                type="button"
                data-testid="album-tab-book"
                onClick={() => {
                  playUiTick();
                  setTab('album');
                }}
                className={`px-2.5 sm:px-3 py-1.5 font-mono text-[11px] sm:text-xs font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'album'
                    ? 'bg-[#e11d48] text-[#f8f6f0]'
                    : 'text-[#cbd5e1] hover:text-[#f8f6f0]'
                }`}
              >
                Album ({photos.length})
              </button>
              <button
                type="button"
                data-testid="album-tab-upload"
                onClick={() => {
                  playUiTick();
                  setTab('upload');
                }}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 font-mono text-[11px] sm:text-xs font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'upload'
                    ? 'bg-[#e11d48] text-[#f8f6f0]'
                    : 'text-[#cbd5e1] hover:text-[#f8f6f0]'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add / Camera</span>
              </button>
              <button
                type="button"
                data-testid="album-tab-booth"
                onClick={() => {
                  playUiTick();
                  setTab('booth');
                }}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 font-mono text-[11px] sm:text-xs font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'booth'
                    ? 'bg-[#e11d48] text-[#f8f6f0]'
                    : 'text-[#cbd5e1] hover:text-[#f8f6f0]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Photo Booth</span>
              </button>
            </div>

            <input
              ref={importBundleInputRef}
              type="file"
              accept=".json,application/json"
              data-testid="import-album-file-input"
              onChange={handleImportAlbumFile}
              className="hidden"
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="export-album-btn"
                title="Download a .json file with all your pages, drawings, notes, stickers & photos"
                onClick={handleExportAlbum}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 bg-[#140d11] hover:bg-[#1e293b] border border-[#22c55e]/70 font-mono text-[11px] sm:text-xs font-bold uppercase text-[#bbf7d0] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
              <button
                type="button"
                data-testid="import-album-btn"
                title="Load a saved .json album backup"
                onClick={() => importBundleInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 bg-[#140d11] hover:bg-[#1e293b] border border-[#f59e0b]/60 font-mono text-[11px] sm:text-xs font-bold uppercase text-[#fde047] cursor-pointer whitespace-nowrap"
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
              aria-label="Close Birthday Album"
              className="inline-flex items-center gap-1 px-3 py-1.5 sm:py-2 bg-[#140d11] hover:bg-[#3f1d28] border border-[#f8f6f0]/50 font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {exportStatus && (
          <div
            role="status"
            data-testid="album-export-status"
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

        {/* TAB 1: OPEN TWO-PAGE SCRAPBOOK SPREAD */}
        {tab === 'album' && (
          <div className="space-y-2.5">
            {!hasSavedBookContent ? (
              <div className="bg-[#f5efe0] text-[#1e293b] border-2 border-[#b6aa8a] p-8 sm:p-12 text-center space-y-5">
                <p className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-[#11131a]">
                  Your 20th Birthday Photo Book Awaits!
                </p>
                <p className="text-sm sm:text-base text-[#475569] max-w-xl mx-auto leading-relaxed">
                  Add your own real-life photos, snap commemorative Polaroids in the
                  Photo Booth, or open the interactive book to drag pages, stick
                  stamps, write notes, and doodle anywhere inside!
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    data-testid="album-empty-add-real-btn"
                    onClick={() => {
                      playUiTick();
                      setTab('upload');
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-xl font-bold uppercase border-2 border-[#11131a] shadow-[4px_4px_0px_#f59e0b] cursor-pointer"
                  >
                    <ImagePlus className="w-5 h-5" />
                    <span>Upload Real-Life Photos</span>
                  </button>
                  <button
                    type="button"
                    data-testid="album-empty-booth-btn"
                    onClick={() => {
                      playUiTick();
                      setTab('booth');
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#141720] hover:bg-[#283044] text-[#fde047] font-display text-xl font-bold uppercase border-2 border-[#11131a] cursor-pointer"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Open Game Photo Booth</span>
                  </button>
                  <button
                    type="button"
                    data-testid="album-empty-blank-btn"
                    onClick={() => {
                      playUiTick();
                      setBlankBookOpened(true);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#fef08a] hover:bg-[#fde047] text-[#11131a] font-display text-xl font-bold uppercase border-2 border-[#11131a] cursor-pointer"
                  >
                    <PenTool className="w-5 h-5" />
                    <span>Open Interactive Book</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Scrapbook Interactive Toolbar */}
                <div
                  data-testid="album-scrapbook-toolbar"
                  className="relative z-30 bg-[#140d11] border border-[#f59e0b]/50 p-2 sm:px-3 flex flex-wrap items-center justify-between gap-2 text-[#f8f6f0]"
                >
                  {/* Primary Tool Switcher */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="scrap-tool-move"
                      onClick={() => {
                        playUiTick();
                        setScrapTool('move');
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                        scrapTool === 'move'
                          ? 'bg-[#f59e0b] text-[#0e1016] border-[#fde047]'
                          : 'bg-[#1f131a] text-[#cbd5e1] border-[#475569] hover:text-white'
                      }`}
                    >
                      <Move className="w-3.5 h-3.5" />
                      <span>Arrange</span>
                    </button>

                    <button
                      type="button"
                      data-testid="scrap-tool-note"
                      onClick={() => {
                        playUiTick();
                        setScrapTool('note');
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                        scrapTool === 'note'
                          ? 'bg-[#fde047] text-[#0e1016] border-white'
                          : 'bg-[#1f131a] text-[#cbd5e1] border-[#475569] hover:text-white'
                      }`}
                    >
                      <Type className="w-3.5 h-3.5" />
                      <span>Write Note</span>
                    </button>

                    <button
                      type="button"
                      data-testid="scrap-tool-draw"
                      onClick={() => {
                        playUiTick();
                        setScrapTool('draw');
                        setEditingNoteKey(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                        scrapTool === 'draw'
                          ? 'bg-[#e11d48] text-white border-[#fda4af]'
                          : 'bg-[#1f131a] text-[#cbd5e1] border-[#475569] hover:text-white'
                      }`}
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>Scribble</span>
                    </button>

                    <button
                      type="button"
                      data-testid="scrap-tool-erase"
                      onClick={() => {
                        playUiTick();
                        setScrapTool('erase');
                        setEditingNoteKey(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                        scrapTool === 'erase'
                          ? 'bg-[#f8f6f0] text-[#11131a] border-[#f59e0b]'
                          : 'bg-[#1f131a] text-[#cbd5e1] border-[#475569] hover:text-white'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>Eraser</span>
                    </button>

                    <button
                      type="button"
                      data-testid="scrap-tool-sticker"
                      onClick={() => {
                        playUiTick();
                        setScrapTool('sticker');
                        setEditingNoteKey(null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase border cursor-pointer transition-colors ${
                        scrapTool === 'sticker'
                          ? 'bg-[#14b8a6] text-[#042f2e] border-[#99f6e4]'
                          : 'bg-[#1f131a] text-[#cbd5e1] border-[#475569] hover:text-white'
                      }`}
                    >
                      <StickerIcon className="w-3.5 h-3.5" />
                      <span>Stickers</span>
                    </button>
                  </div>

                  {/* Contextual Tool Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {scrapTool === 'move' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#cbd5e1]">
                          Drag or spin items 360° · Drag corners to flip pages
                        </span>
                        <button
                          type="button"
                          data-testid="quick-add-camera-btn"
                          onClick={() => {
                            playUiTick();
                            setTab('upload');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#e11d48] hover:bg-[#be123c] border border-white/70 font-mono text-[11px] font-bold uppercase text-white cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          <span>Photo / Cam (P.{activePageIndex + 1})</span>
                        </button>
                        <button
                          type="button"
                          data-testid="quick-add-note-btn"
                          onClick={() => handleCreateNoteAt(activePageIndex, 16, 20)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#2e1a24] hover:bg-[#3f2231] border border-[#f59e0b]/60 font-mono text-[11px] font-bold uppercase text-[#fde047] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Note (P.{activePageIndex + 1})</span>
                        </button>
                      </div>
                    )}
                    {copiedPage && (
                      <div
                        data-testid="copied-page-banner"
                        className="flex items-center gap-1.5 bg-[#1f131a] border border-[#22c55e]/60 px-2 py-1 font-mono text-[10px] uppercase text-[#bbf7d0]"
                      >
                        <span>Copied P.{copiedPage.sourcePageIndex + 1}</span>
                        <button
                          type="button"
                          data-testid="toolbar-paste-active-btn"
                          onClick={() => handlePasteToPage(activePageIndex)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#15803d] hover:bg-[#16a34a] text-white font-bold cursor-pointer"
                        >
                          <ClipboardPaste className="w-3 h-3" />
                          <span>Paste to P.{activePageIndex + 1}</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Clear copied page"
                          onClick={() => setCopiedPage(null)}
                          className="p-0.5 text-[#94a3b8] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {scrapTool === 'note' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center border border-[#475569] bg-[#1f131a] p-0.5">
                          <button
                            type="button"
                            data-testid="note-variant-sticky"
                            onClick={() => {
                              setNoteVariant('sticky');
                              applyNoteColor(STICKY_COLORS[0].hex);
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[11px] font-bold uppercase cursor-pointer ${
                              noteVariant === 'sticky'
                                ? 'bg-[#fef08a] text-[#11131a]'
                                : 'text-[#cbd5e1]'
                            }`}
                          >
                            <StickyNote className="w-3 h-3" />
                            <span>Sticky</span>
                          </button>
                          <button
                            type="button"
                            data-testid="note-variant-handwriting"
                            onClick={() => {
                              setNoteVariant('handwriting');
                              applyNoteColor(INK_NOTE_COLORS[0].hex);
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[11px] font-bold uppercase cursor-pointer ${
                              noteVariant === 'handwriting'
                                ? 'bg-[#f8f6f0] text-[#11131a]'
                                : 'text-[#cbd5e1]'
                            }`}
                          >
                            <Type className="w-3 h-3" />
                            <span>Paper Ink</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {(noteVariant === 'sticky' ? STICKY_COLORS : INK_NOTE_COLORS).map(
                            (sw) => (
                              <button
                                key={sw.hex}
                                type="button"
                                aria-label={sw.label}
                                title={sw.label}
                                onClick={() => applyNoteColor(sw.hex)}
                                className={`w-5 h-5 border cursor-pointer transition-transform ${
                                  noteColor.toLowerCase() === sw.hex.toLowerCase()
                                    ? 'border-white scale-110 ring-1 ring-[#f59e0b]'
                                    : 'border-[#475569]'
                                }`}
                                style={{ backgroundColor: sw.hex }}
                              />
                            )
                          )}
                          <label
                            title="Pick any custom note color"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#1f131a] border border-[#64748b] hover:border-[#f59e0b] font-mono text-[10px] uppercase text-[#f8f6f0] cursor-pointer"
                          >
                            <Palette className="w-3 h-3 text-[#fde047]" />
                            <input
                              type="color"
                              data-testid="note-color-picker"
                              aria-label="Choose custom note color"
                              value={noteColor}
                              onChange={(e) => applyNoteColor(e.target.value)}
                              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                            />
                          </label>
                        </div>

                        <button
                          type="button"
                          data-testid="quick-add-note-btn"
                          onClick={() => handleCreateNoteAt(activePageIndex, 16, 20)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#fde047] text-[#11131a] font-mono text-[11px] font-bold uppercase border border-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add on P.{activePageIndex + 1}</span>
                        </button>
                      </div>
                    )}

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
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#1f131a] border border-[#64748b] hover:border-[#f59e0b] font-mono text-[10px] uppercase text-[#f8f6f0] cursor-pointer"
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

                        <div className="flex items-center border border-[#475569] bg-[#1f131a]">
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
                            onUndoStroke(activePageIndex);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1f131a] disabled:opacity-40 border border-[#64748b] font-mono text-[11px] font-bold uppercase text-[#f8f6f0] cursor-pointer"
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
                            onClearStrokes(activePageIndex);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1f131a] disabled:opacity-40 border border-[#e11d48]/70 font-mono text-[11px] font-bold uppercase text-[#fda4af] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Ink</span>
                        </button>
                      </div>
                    )}

                    {scrapTool === 'erase' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#cbd5e1]">
                          Drag over doodles to erase cleanly:
                        </span>

                        <div className="flex items-center border border-[#475569] bg-[#1f131a]">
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
                            onUndoStroke(activePageIndex);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1f131a] disabled:opacity-40 border border-[#64748b] font-mono text-[11px] font-bold uppercase text-[#f8f6f0] cursor-pointer"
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
                            onClearStrokes(activePageIndex);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1f131a] disabled:opacity-40 border border-[#e11d48]/70 font-mono text-[11px] font-bold uppercase text-[#fda4af] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear All Ink</span>
                        </button>
                      </div>
                    )}

                    {scrapTool === 'sticker' && (
                      <div className="flex flex-col gap-1.5 w-full lg:w-auto">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#99f6e4]">
                            <Smile className="w-3 h-3" />
                            <span>Emojis:</span>
                          </span>
                          {EMOJI_STICKER_PRESETS.map((em, idx) => (
                            <button
                              key={em}
                              type="button"
                              data-testid={`emoji-pick-${idx}`}
                              aria-label={`Select emoji sticker ${em}`}
                              onClick={() => {
                                playUiTick();
                                setSelectedStickerId('emoji');
                                setSelectedEmoji(em);
                              }}
                              className={`w-7 h-7 inline-flex items-center justify-center rounded-md text-base cursor-pointer transition-transform ${
                                selectedStickerId === 'emoji' && selectedEmoji === em
                                  ? 'bg-[#f8f6f0] ring-2 ring-[#fde047] scale-110'
                                  : 'bg-[#1f131a] hover:bg-[#2d1c26] border border-[#475569]'
                              }`}
                            >
                              {em}
                            </button>
                          ))}

                          <div className="flex items-center gap-1 bg-[#1f131a] border border-[#475569] px-1.5 py-0.5">
                            <input
                              type="text"
                              value={customEmojiInput}
                              onChange={(e) => setCustomEmojiInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && customEmojiInput.trim()) {
                                  e.preventDefault();
                                  const clean = normalizeEmojiStickerText(customEmojiInput);
                                  const count = activeDecor.stickers?.length ?? 0;
                                  setSelectedStickerId('emoji');
                                  setSelectedEmoji(clean);
                                  setCustomEmojiInput('');
                                  handlePlaceStickerAt(
                                    activePageIndex,
                                    22 + (count % 4) * 14,
                                    24 + ((count * 2) % 4) * 12,
                                    {
                                      stickerId: 'emoji',
                                      emoji: clean,
                                    }
                                  );
                                }
                              }}
                              placeholder="Any emoji..."
                              aria-label="Type or paste custom emoji sticker"
                              data-testid="custom-emoji-input"
                              maxLength={12}
                              className="w-20 bg-transparent text-xs text-[#f8f6f0] placeholder:text-[#94a3b8] focus:outline-none"
                            />
                            <button
                              type="button"
                              data-testid="custom-emoji-stamp-btn"
                              disabled={!customEmojiInput.trim()}
                              onClick={() => {
                                const clean = normalizeEmojiStickerText(customEmojiInput);
                                const count = activeDecor.stickers?.length ?? 0;
                                setSelectedStickerId('emoji');
                                setSelectedEmoji(clean);
                                setCustomEmojiInput('');
                                handlePlaceStickerAt(
                                  activePageIndex,
                                  22 + (count % 4) * 14,
                                  24 + ((count * 2) % 4) * 12,
                                  {
                                    stickerId: 'emoji',
                                    emoji: clean,
                                  }
                                );
                              }}
                              className="px-1.5 py-0.5 bg-[#14b8a6] disabled:opacity-40 text-[#042f2e] font-mono text-[10px] font-bold uppercase cursor-pointer"
                            >
                              Use
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {SHEET_STICKER_CATALOG.map((stk) => (
                            <button
                              key={stk.id}
                              type="button"
                              data-testid={`sticker-pick-${stk.id}`}
                              onClick={() => {
                                playUiTick();
                                setSelectedStickerId(stk.id);
                              }}
                              className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold uppercase border-2 cursor-pointer transition-transform ${
                                selectedStickerId === stk.id
                                  ? 'scale-105 ring-2 ring-[#fde047]'
                                  : 'opacity-85 hover:opacity-100'
                              }`}
                              style={{
                                backgroundColor: stk.bg,
                                color: stk.fg,
                                borderColor: '#ffffff',
                              }}
                            >
                              {stk.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            data-testid="quick-add-sticker-btn"
                            onClick={() => {
                              const count = activeDecor.stickers?.length ?? 0;
                              handlePlaceStickerAt(
                                activePageIndex,
                                20 + (count % 4) * 14,
                                26 + ((count * 2) % 4) * 12
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#14b8a6] text-[#042f2e] font-mono text-[11px] font-bold uppercase border border-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>
                              Stamp {selectedStickerId === 'emoji' ? selectedEmoji : ''} (P.
                              {activePageIndex + 1})
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Open Two-Page Cream Linen Scrapbook with CSS 3D Page Turning Stage */}
                <div
                  ref={bookStageRef}
                  data-testid="album-book-stage"
                  className="album-book-stage relative border-2 border-[#94886c] bg-[#e9dec7] text-[#11131a] shadow-[inset_0_0_24px_rgba(92,72,38,0.16),0_12px_28px_rgba(0,0,0,0.45)] overflow-visible"
                >
                  {/* Realistic Layered Page Stack Edge Bars */}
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
                    <ScrapbookPageSheet
                      pageIndex={baseLeftIdx}
                      headerTitle="Julia · Turning 20"
                      bgClass="bg-[#f4ede0] border-b-2 lg:border-b-0 lg:border-r-2 border-[#c9bea3]"
                      photos={baseLeftPhotos}
                      allPhotos={photos}
                      decor={baseLeftDecor}
                      isActivePage={activePageIndex === baseLeftIdx}
                      scrapTool={scrapTool}
                      drawColor={drawColor}
                      drawWidth={drawWidth}
                      eraserWidth={eraserWidth}
                      editingPhotoId={editingId}
                      editTitle={editTitle}
                      editCaption={editCaption}
                      editDate={editDate}
                      editingNoteKey={editingNoteKey}
                      onActivatePage={() => setActivePageIndex(baseLeftIdx)}
                      onChangeTitle={setEditTitle}
                      onChangeCaption={setEditCaption}
                      onChangeDate={setEditDate}
                      onStartEditPhoto={beginEdit}
                      onSaveEditPhoto={saveEdit}
                      onCancelEditPhoto={() => setEditingId(null)}
                      onUpdatePhoto={onUpdatePhoto}
                      onDeletePhoto={onDeletePhoto}
                      onCreateNoteAt={handleCreateNoteAt}
                      onStartEditNote={(noteId) =>
                        setEditingNoteKey(`${baseLeftIdx}:${noteId}`)
                      }
                      onFinishEditNote={() => setEditingNoteKey(null)}
                      onUpdateNote={onUpdateNote}
                      onDeleteNote={onDeleteNote}
                      onAddStroke={onAddStroke}
                      onSetPaperStyle={onSetPaperStyle}
                      isCopiedSource={copiedPage?.sourcePageIndex === baseLeftIdx}
                      canPaste={copiedPage !== null}
                      onCopyPage={() => handleCopyPage(baseLeftIdx)}
                      onPastePage={() => handlePasteToPage(baseLeftIdx)}
                      onPlaceStickerAt={handlePlaceStickerAt}
                      onUpdateSticker={onUpdateSticker}
                      onDeleteSticker={onDeleteSticker}
                      onOpenUpload={() => {
                        playUiTick();
                        setTab('upload');
                      }}
                    />

                    <ScrapbookPageSheet
                      pageIndex={baseRightIdx}
                      headerTitle="Memories & Keepsakes"
                      bgClass="bg-[#efe6d4]"
                      photos={baseRightPhotos}
                      allPhotos={photos}
                      decor={baseRightDecor}
                      isActivePage={activePageIndex === baseRightIdx}
                      scrapTool={scrapTool}
                      drawColor={drawColor}
                      drawWidth={drawWidth}
                      eraserWidth={eraserWidth}
                      editingPhotoId={editingId}
                      editTitle={editTitle}
                      editCaption={editCaption}
                      editDate={editDate}
                      editingNoteKey={editingNoteKey}
                      onActivatePage={() => setActivePageIndex(baseRightIdx)}
                      onChangeTitle={setEditTitle}
                      onChangeCaption={setEditCaption}
                      onChangeDate={setEditDate}
                      onStartEditPhoto={beginEdit}
                      onSaveEditPhoto={saveEdit}
                      onCancelEditPhoto={() => setEditingId(null)}
                      onUpdatePhoto={onUpdatePhoto}
                      onDeletePhoto={onDeletePhoto}
                      onCreateNoteAt={handleCreateNoteAt}
                      onStartEditNote={(noteId) =>
                        setEditingNoteKey(`${baseRightIdx}:${noteId}`)
                      }
                      onFinishEditNote={() => setEditingNoteKey(null)}
                      onUpdateNote={onUpdateNote}
                      onDeleteNote={onDeleteNote}
                      onAddStroke={onAddStroke}
                      onSetPaperStyle={onSetPaperStyle}
                      isCopiedSource={copiedPage?.sourcePageIndex === baseRightIdx}
                      canPaste={copiedPage !== null}
                      onCopyPage={() => handleCopyPage(baseRightIdx)}
                      onPastePage={() => handlePasteToPage(baseRightIdx)}
                      onPlaceStickerAt={handlePlaceStickerAt}
                      onUpdateSticker={onUpdateSticker}
                      onDeleteSticker={onDeleteSticker}
                      onOpenUpload={() => {
                        playUiTick();
                        setTab('upload');
                      }}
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

                  {/* Interactive CSS 3D Double-Sided Turning Leaf (Desktop Two-Page Spine Pivot) */}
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
                        <ScrapbookPageSheet
                          isStaticPreview
                          pageIndex={
                            flipState.direction === 'next'
                              ? currentSlice.rightIdx
                              : currentSlice.leftIdx
                          }
                          headerTitle={
                            flipState.direction === 'next'
                              ? 'Memories & Keepsakes'
                              : 'Julia · Turning 20'
                          }
                          bgClass={
                            flipState.direction === 'next'
                              ? 'bg-[#efe6d4]'
                              : 'bg-[#f4ede0]'
                          }
                          photos={
                            flipState.direction === 'next'
                              ? currentSlice.rightPhotos
                              : currentSlice.leftPhotos
                          }
                          allPhotos={photos}
                          decor={
                            flipState.direction === 'next'
                              ? currentSlice.rightDecor
                              : currentSlice.leftDecor
                          }
                          isActivePage={false}
                          scrapTool="move"
                          drawColor={drawColor}
                          drawWidth={drawWidth}
                          eraserWidth={eraserWidth}
                          editingPhotoId={null}
                          editTitle=""
                          editCaption=""
                          editDate=""
                          editingNoteKey={null}
                          onActivatePage={() => {}}
                          onChangeTitle={() => {}}
                          onChangeCaption={() => {}}
                          onChangeDate={() => {}}
                          onStartEditPhoto={() => {}}
                          onSaveEditPhoto={() => {}}
                          onCancelEditPhoto={() => {}}
                          onUpdatePhoto={() => {}}
                          onDeletePhoto={() => {}}
                          onCreateNoteAt={() => {}}
                          onStartEditNote={() => {}}
                          onFinishEditNote={() => {}}
                          onUpdateNote={() => {}}
                          onDeleteNote={() => {}}
                          onAddStroke={() => {}}
                          onSetPaperStyle={() => {}}
                          onPlaceStickerAt={() => {}}
                          onUpdateSticker={() => {}}
                          onDeleteSticker={() => {}}
                          onOpenUpload={() => {}}
                        />
                        {/* Book Spine Crease Shadow */}
                        <div
                          className={`pointer-events-none absolute inset-y-0 w-10 ${
                            flipState.direction === 'next'
                              ? 'left-0 bg-gradient-to-r from-[#2c1d0c]/25 via-[#2c1d0c]/8 to-transparent'
                              : 'right-0 bg-gradient-to-l from-[#2c1d0c]/25 via-[#2c1d0c]/8 to-transparent'
                          }`}
                        />
                        {/* Animated Paper Curl Specular Highlight */}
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

                      {/* Back Face of Turning Leaf (Reveals New Opposite Page Past 90deg) */}
                      <div className="album-flip-face--back absolute inset-0 overflow-hidden ring-1 ring-inset ring-[#b8ab8b]/80 shadow-[0_18px_38px_rgba(24,14,6,0.42)]">
                        <ScrapbookPageSheet
                          isStaticPreview
                          pageIndex={
                            flipState.direction === 'next'
                              ? targetSlice.leftIdx
                              : targetSlice.rightIdx
                          }
                          headerTitle={
                            flipState.direction === 'next'
                              ? 'Julia · Turning 20'
                              : 'Memories & Keepsakes'
                          }
                          bgClass={
                            flipState.direction === 'next'
                              ? 'bg-[#f4ede0]'
                              : 'bg-[#efe6d4]'
                          }
                          photos={
                            flipState.direction === 'next'
                              ? targetSlice.leftPhotos
                              : targetSlice.rightPhotos
                          }
                          allPhotos={photos}
                          decor={
                            flipState.direction === 'next'
                              ? targetSlice.leftDecor
                              : targetSlice.rightDecor
                          }
                          isActivePage={false}
                          scrapTool="move"
                          drawColor={drawColor}
                          drawWidth={drawWidth}
                          eraserWidth={eraserWidth}
                          editingPhotoId={null}
                          editTitle=""
                          editCaption=""
                          editDate=""
                          editingNoteKey={null}
                          onActivatePage={() => {}}
                          onChangeTitle={() => {}}
                          onChangeCaption={() => {}}
                          onChangeDate={() => {}}
                          onStartEditPhoto={() => {}}
                          onSaveEditPhoto={() => {}}
                          onCancelEditPhoto={() => {}}
                          onUpdatePhoto={() => {}}
                          onDeletePhoto={() => {}}
                          onCreateNoteAt={() => {}}
                          onStartEditNote={() => {}}
                          onFinishEditNote={() => {}}
                          onUpdateNote={() => {}}
                          onDeleteNote={() => {}}
                          onAddStroke={() => {}}
                          onSetPaperStyle={() => {}}
                          onPlaceStickerAt={() => {}}
                          onUpdateSticker={() => {}}
                          onDeleteSticker={() => {}}
                          onOpenUpload={() => {}}
                        />
                        {/* Book Spine Crease Shadow on Back Face */}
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#140d11] disabled:opacity-40 border border-[#f59e0b]/60 font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Spread</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      data-testid="album-spread-indicator"
                      className="font-mono text-xs text-[#fde047] tabular-nums"
                    >
                      Spread {safeSpread + 1} / {totalSpreads} · {photos.length} Photos Saved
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#140d11] hover:bg-[#2a1721] border border-[#f59e0b]/40 font-mono text-[11px] font-bold uppercase text-[#fde047] cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#140d11] disabled:opacity-40 border border-[#f59e0b]/60 font-mono text-xs font-bold uppercase text-[#f8f6f0] cursor-pointer"
                  >
                    <span>
                      {safeSpread >= totalSpreads - 1 ? 'Turn to New Page' : 'Next Spread'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: ADD REAL-LIFE PHOTOS FROM DEVICE OR LIVE CAMERA */}
        {tab === 'upload' && (
          <div className="bg-[#f4ede0] text-[#11131a] border-2 border-[#b6aa8a] p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <h3 className="font-display text-3xl font-extrabold uppercase text-[#11131a]">
                Take or Add Real Photos
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Snap a fresh Polaroid straight from your camera or pick photos
                from your device. Each photo drops neatly framed as a compact
                Polaroid onto <strong>Page {activePageIndex + 1}</strong>!
              </p>

              <CameraCapturePanel
                targetPageIndex={activePageIndex}
                onAddPreviewUrl={(url) =>
                  setUploadPreviews((prev) => [...prev, url])
                }
                onPinDirectToAlbum={handlePinDirectCameraPhoto}
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                data-testid="real-photo-file-input"
                onChange={handleSelectFiles}
                className="hidden"
              />

              <button
                type="button"
                data-testid="pick-real-photos-btn"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-5 border-2 border-dashed border-[#b91c1c] bg-[#fffaf0] hover:bg-[#fef2f2] flex flex-col items-center justify-center gap-1.5 text-[#991b1b] cursor-pointer transition-colors"
              >
                <ImagePlus className="w-7 h-7" />
                <span className="font-display text-xl font-bold uppercase">
                  {isProcessingUpload
                    ? 'Optimizing Photos...'
                    : 'Choose Photos From Device'}
                </span>
                <span className="font-mono text-xs text-[#64748b]">
                  JPG, PNG, WebP · Supports multiple selection
                </span>
              </button>

              {uploadPreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  {uploadPreviews.map((src, i) => (
                    <div
                      key={i}
                      className="aspect-square bg-white p-1.5 border border-[#cbd5e1] shadow-sm"
                    >
                      <img
                        src={src}
                        alt={`Selected real photo preview ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 space-y-3.5 bg-[#fffcf5] p-5 border border-[#d6cfc2]">
              <div>
                <label className="block font-mono text-xs font-bold uppercase text-[#475569] mb-1">
                  Photo Title
                </label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#94a3b8] text-[#11131a] text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-xs font-bold uppercase text-[#475569] mb-1">
                  Polaroid Caption
                </label>
                <textarea
                  rows={2}
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#94a3b8] text-[#11131a] text-sm resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-xs font-bold uppercase text-[#475569] mb-1">
                    Date / Label
                  </label>
                  <input
                    type="text"
                    value={uploadDate}
                    onChange={(e) => setUploadDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#94a3b8] text-[#11131a] text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs font-bold uppercase text-[#475569] mb-1">
                    Frame Style
                  </label>
                  <select
                    value={uploadFrame}
                    onChange={(e) => setUploadFrame(e.target.value as AlbumFrameTheme)}
                    className="w-full px-3 py-2 bg-white border border-[#94a3b8] text-[#11131a] text-sm"
                  >
                    <option value="classic_cream">Classic Polaroid Cream</option>
                    <option value="persona_crimson">Phantom Thief Crimson</option>
                    <option value="jojo_gold">Stand User Gold</option>
                    <option value="sbr_turquoise">Steel Ball Turquoise</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-xs font-bold uppercase text-[#475569] mb-1">
                  Corner Sticker
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(STICKER_LABELS) as AlbumSticker[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setUploadSticker(st)}
                      className={`px-2.5 py-1 font-mono text-xs border cursor-pointer ${
                        uploadSticker === st
                          ? 'bg-[#e11d48] text-white border-[#11131a]'
                          : 'bg-white text-[#334155] border-[#cbd5e1]'
                      }`}
                    >
                      {STICKER_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={uploadPreviews.length === 0}
                data-testid="pin-real-photos-btn"
                onClick={handlePinUploadedPhotos}
                className="w-full py-3.5 bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-40 text-white font-display text-2xl font-bold uppercase border-2 border-[#11131a] shadow-[4px_4px_0px_#f59e0b] cursor-pointer"
              >
                Pin {uploadPreviews.length > 0 ? `${uploadPreviews.length} ` : ''}
                Photo{uploadPreviews.length === 1 ? '' : 's'} to Album!
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: IN-GAME POLAROID PHOTO BOOTH */}
        {tab === 'booth' && (
          <div className="bg-[#140d11] border-2 border-[#f59e0b]/40 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 text-[#f8f6f0]">
            <div className="lg:col-span-5 space-y-3">
              <h3 className="font-display text-3xl font-extrabold uppercase text-[#fde047]">
                Character Photo Booth
              </h3>
              <p className="text-xs text-[#cbd5e1]">
                Choose a commemorative Larpersona scene, customize the quote,
                and snap a Polaroid straight into your album book!
              </p>
              <div className="space-y-2">
                {PHOTOBOOTH_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`booth-preset-${preset.id}`}
                    onClick={() => {
                      playUiTick();
                      setSelectedPresetId(preset.id);
                      setBoothCaption(preset.defaultCaption);
                      setBoothSticker(preset.sticker);
                      setBoothStatus('');
                    }}
                    className={`w-full text-left p-3 border transition-colors cursor-pointer ${
                      selectedPresetId === preset.id
                        ? 'bg-[#2e1620] border-[#f59e0b]'
                        : 'bg-[#1b1218] border-[#3f293c] hover:border-[#94a3b8]'
                    }`}
                  >
                    <p className="font-display text-lg font-bold uppercase text-[#f8f6f0]">
                      {preset.label}
                    </p>
                    <p className="font-mono text-[11px] text-[#cbd5e1]">
                      {preset.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between bg-[#1c1319] border border-[#3f293c] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-5 items-center">
                {/* Preview Polaroid Frame */}
                <div className="w-48 bg-[#fcfaf2] text-[#11131a] p-2.5 border-2 border-[#d6cfc2] shadow-lg shrink-0">
                  <div
                    className="aspect-square flex items-center justify-center p-2"
                    style={{
                      background: `linear-gradient(135deg, ${selectedPreset.backdropHexA}, ${selectedPreset.backdropHexB})`,
                    }}
                  >
                    <img
                      src={
                        selectedPreset.avatarKey === 'cake'
                          ? GAME_ASSETS.finaleCake
                          : selectedPreset.avatarKey === 'julia'
                          ? GAME_ASSETS.julia
                          : selectedPreset.avatarKey === 'johnny'
                          ? GAME_ASSETS.houseJohnny
                          : selectedPreset.avatarKey === 'sephiroth'
                          ? GAME_ASSETS.sephiroth
                          : hasSteelBall
                          ? GAME_ASSETS.houseJohnny
                          : GAME_ASSETS.house
                      }
                      alt={selectedPreset.label}
                      className="w-full h-full object-cover border-2 border-[#f8f6f0]"
                    />
                  </div>
                  <p className="mt-2 font-mono text-[10px] font-bold uppercase text-center text-[#991b1b]">
                    {selectedPreset.badgeText}
                  </p>
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase text-[#f59e0b] mb-1">
                      Polaroid Caption
                    </label>
                    <textarea
                      rows={3}
                      value={boothCaption}
                      onChange={(e) => setBoothCaption(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0e1016] border border-[#475569] text-[#f8f6f0] text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase text-[#f59e0b] mb-1">
                      Sticker Tag
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(STICKER_LABELS) as AlbumSticker[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setBoothSticker(st)}
                          className={`px-2 py-1 font-mono text-[11px] border cursor-pointer ${
                            boothSticker === st
                              ? 'bg-[#f59e0b] text-[#0e1016] border-[#f8f6f0] font-bold'
                              : 'bg-[#0e1016] text-[#cbd5e1] border-[#334155]'
                          }`}
                        >
                          {STICKER_LABELS[st]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {boothStatus && (
                <p
                  role="status"
                  className="font-mono text-xs font-bold text-[#4ade80] flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{boothStatus}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  data-testid="booth-view-album-btn"
                  onClick={() => setTab('album')}
                  className="px-4 py-2.5 bg-[#0e1016] hover:bg-[#1e2433] border border-[#475569] font-mono text-xs font-bold uppercase text-[#cbd5e1] cursor-pointer"
                >
                  View Album Pages ({photos.length})
                </button>
                <button
                  type="button"
                  data-testid="snap-polaroid-btn"
                  onClick={handleSnapPhotobooth}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-2xl font-bold uppercase border-2 border-[#f8f6f0] shadow-[4px_4px_0px_#f59e0b] cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                  <span>Snap Polaroid!</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScrapbookPageSheet({
  isStaticPreview = false,
  pageIndex,
  headerTitle,
  bgClass,
  photos,
  allPhotos,
  decor,
  isActivePage,
  scrapTool,
  drawColor,
  drawWidth,
  eraserWidth,
  editingPhotoId,
  editTitle,
  editCaption,
  editDate,
  editingNoteKey,
  onActivatePage,
  onChangeTitle,
  onChangeCaption,
  onChangeDate,
  onStartEditPhoto,
  onSaveEditPhoto,
  onCancelEditPhoto,
  onUpdatePhoto,
  onDeletePhoto,
  onCreateNoteAt,
  onStartEditNote,
  onFinishEditNote,
  onUpdateNote,
  onDeleteNote,
  onAddStroke,
  onSetPaperStyle,
  isCopiedSource = false,
  canPaste = false,
  onCopyPage,
  onPastePage,
  onPlaceStickerAt,
  onUpdateSticker,
  onDeleteSticker,
  onOpenUpload,
}: {
  isStaticPreview?: boolean;
  pageIndex: number;
  headerTitle: string;
  bgClass: string;
  photos: AlbumPhoto[];
  allPhotos: AlbumPhoto[];
  decor: AlbumPageDecor;
  isActivePage: boolean;
  scrapTool: ScrapbookToolMode;
  drawColor: string;
  drawWidth: number;
  eraserWidth: number;
  editingPhotoId: string | null;
  editTitle: string;
  editCaption: string;
  editDate: string;
  editingNoteKey: string | null;
  onActivatePage: () => void;
  onChangeTitle: (v: string) => void;
  onChangeCaption: (v: string) => void;
  onChangeDate: (v: string) => void;
  onStartEditPhoto: (p: AlbumPhoto) => void;
  onSaveEditPhoto: (id: string) => void;
  onCancelEditPhoto: () => void;
  onUpdatePhoto: BirthdayAlbumModalProps['onUpdatePhoto'];
  onDeletePhoto: (id: string) => void;
  onCreateNoteAt: (pageIndex: number, xPct: number, yPct: number) => void;
  onStartEditNote: (noteId: string) => void;
  onFinishEditNote: () => void;
  onUpdateNote: BirthdayAlbumModalProps['onUpdateNote'];
  onDeleteNote: BirthdayAlbumModalProps['onDeleteNote'];
  onAddStroke: BirthdayAlbumModalProps['onAddStroke'];
  onSetPaperStyle: BirthdayAlbumModalProps['onSetPaperStyle'];
  isCopiedSource?: boolean;
  canPaste?: boolean;
  onCopyPage?: () => void;
  onPastePage?: () => void;
  onPlaceStickerAt: (pageIndex: number, xPct: number, yPct: number) => void;
  onUpdateSticker: BirthdayAlbumModalProps['onUpdateSticker'];
  onDeleteSticker: BirthdayAlbumModalProps['onDeleteSticker'];
  onOpenUpload: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<AlbumDoodleStroke | null>(null);
  const [liveStroke, setLiveStroke] = useState<AlbumDoodleStroke | null>(null);
  const [draggingPhotoPos, setDraggingPhotoPos] = useState<{
    id: string;
    xPct: number;
    yPct: number;
  } | null>(null);
  const [draggingNotePos, setDraggingNotePos] = useState<{
    id: string;
    xPct: number;
    yPct: number;
  } | null>(null);
  const [draggingStickerPos, setDraggingStickerPos] = useState<{
    id: string;
    xPct: number;
    yPct: number;
  } | null>(null);

  const paperStyleKey: AlbumPaperStyle = decor.paperStyle ?? 'dot_cream';
  const paperTheme =
    PAPER_STYLE_META[paperStyleKey] ?? PAPER_STYLE_META.dot_cream;
  const pageStickers = decor.stickers ?? [];
  const isDrawingOrErasing = scrapTool === 'draw' || scrapTool === 'erase';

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
    if (isStaticPreview || !isDrawingOrErasing) return;
    e.preventDefault();
    e.stopPropagation();
    onActivatePage();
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
    if (isStaticPreview || !isDrawingOrErasing || !activeStrokeRef.current) return;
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

  const handleSheetBackgroundClick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isStaticPreview) return;
    onActivatePage();
    if (scrapTool !== 'note' && scrapTool !== 'sticker') return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest(
        '[data-scrap-item="photo"], [data-scrap-item="note"], [data-scrap-item="sticker"], button, input, textarea, select'
      )
    ) {
      return;
    }
    const sheet = sheetRef.current;
    if (!sheet) return;
    const rect = sheet.getBoundingClientRect();
    const rawX = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 100 - 10 : 14;
    const rawY = rect.height > 0 ? ((e.clientY - rect.top) / rect.height) * 100 - 6 : 16;

    if (scrapTool === 'note') {
      const clamped = clampNormalizedPosition(rawX, rawY, 64, 76);
      onCreateNoteAt(pageIndex, clamped.xPct, clamped.yPct);
    } else if (scrapTool === 'sticker') {
      const clamped = clampNormalizedPosition(rawX, rawY, 82, 86);
      onPlaceStickerAt(pageIndex, clamped.xPct, clamped.yPct);
    }
  };

  const isEmptySheet =
    photos.length === 0 &&
    decor.notes.length === 0 &&
    decor.strokes.length === 0 &&
    pageStickers.length === 0;

  return (
    <div
      className={`p-2.5 sm:p-3.5 flex flex-col h-full ${bgClass} ${
        isActivePage && !isStaticPreview ? 'ring-2 ring-inset ring-[#e11d48]/35' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6cfc2] pb-1.5 mb-2 font-mono text-xs text-[#64748b]">
        <span className="uppercase tracking-widest font-bold text-[#991b1b]">
          {headerTitle}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isStaticPreview && (
            <>
              <button
                type="button"
                data-testid={`copy-page-btn-${pageIndex}`}
                aria-label={`Copy Page ${pageIndex + 1}`}
                title="Copy this page (paper style, notes, doodles, stickers & photos)"
                onClick={() => onCopyPage?.()}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 border text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                  isCopiedSource
                    ? 'bg-[#dcfce7] border-[#16a34a] text-[#15803d]'
                    : 'bg-[#fffcf5] border-[#c9bea3] hover:border-[#991b1b] text-[#475569] hover:text-[#991b1b]'
                }`}
              >
                {isCopiedSource ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{isCopiedSource ? 'Copied' : 'Copy'}</span>
              </button>
              {canPaste && (
                <button
                  type="button"
                  data-testid={`paste-page-btn-${pageIndex}`}
                  aria-label={`Paste into Page ${pageIndex + 1}`}
                  title="Paste copied page onto this sheet"
                  onClick={() => onPastePage?.()}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#141720] hover:bg-[#1e293b] border border-[#f59e0b] text-[10px] font-bold uppercase text-[#fde047] cursor-pointer"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  <span>Paste</span>
                </button>
              )}
              <select
                aria-label={`Page ${pageIndex + 1} paper style`}
                data-testid={`paper-style-select-${pageIndex}`}
                value={paperStyleKey}
                onChange={(e) => {
                  playUiTick();
                  onSetPaperStyle(pageIndex, e.target.value as AlbumPaperStyle);
                }}
                className="bg-[#fffcf5] border border-[#c9bea3] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#475569] cursor-pointer"
              >
                {(Object.keys(PAPER_STYLE_META) as AlbumPaperStyle[]).map((styleKey) => (
                  <option key={styleKey} value={styleKey}>
                    {PAPER_STYLE_META[styleKey].label}
                  </option>
                ))}
              </select>
            </>
          )}
          <span className="tabular-nums font-bold">Page {pageIndex + 1}</span>
        </div>
      </div>

      {/* Interactive Bounded Page Sheet */}
      <div
        ref={sheetRef}
        data-testid={
          isStaticPreview ? undefined : `album-page-sheet-${pageIndex}`
        }
        data-paper-style={paperStyleKey}
        onPointerDown={handleSheetBackgroundClick}
        className={`relative w-full h-[430px] sm:h-[490px] lg:h-[525px] overflow-hidden border border-[#d6cfc2]/80 select-none ${
          scrapTool === 'note'
            ? 'cursor-text'
            : scrapTool === 'sticker'
            ? 'cursor-copy'
            : ''
        }`}
        style={paperTheme.style}
      >

        {isEmptySheet && !isStaticPreview && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-3 z-[5]">
            <p className="font-mono text-xs text-[#64748b] max-w-[260px]">
              Empty sheet — drop or snap Polaroid photos, stamp emoji stickers, write notes, doodle, or drag corners to flip pages!
            </p>
            <button
              type="button"
              onClick={() => {
                onActivatePage();
                onOpenUpload();
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141720] text-[#f8f6f0] font-mono text-xs font-bold uppercase cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Take / Add Photo Here</span>
            </button>
          </div>
        )}

        {/* Positioned Draggable Photos */}
        {photos.map((photo, slotIdx) => {
          const basePos = getResolvedPhotoPosition(photo, slotIdx);
          const pos =
            draggingPhotoPos?.id === photo.id
              ? { pageX: draggingPhotoPos.xPct, pageY: draggingPhotoPos.yPct }
              : basePos;

          return (
            <DraggablePhotoSlot
              key={photo.id}
              photo={photo}
              pageX={pos.pageX}
              pageY={pos.pageY}
              isDragging={draggingPhotoPos?.id === photo.id}
              canDrag={
                !isStaticPreview &&
                !isDrawingOrErasing &&
                editingPhotoId !== photo.id
              }
              sheetRef={sheetRef}
              onDragStart={() => {
                onActivatePage();
                onUpdatePhoto(photo.id, { zIndex: getNextAlbumZIndex(allPhotos) });
              }}
              onDragMove={(xPct, yPct) =>
                setDraggingPhotoPos({ id: photo.id, xPct, yPct })
              }
              onDragEnd={(xPct, yPct) => {
                setDraggingPhotoPos(null);
                onUpdatePhoto(photo.id, {
                  pageX: xPct,
                  pageY: yPct,
                  zIndex: getNextAlbumZIndex(allPhotos),
                });
              }}
            >
              <PolaroidCard
                photo={photo}
                canRotate={
                  !isStaticPreview &&
                  !isDrawingOrErasing &&
                  editingPhotoId !== photo.id
                }
                isEditing={!isStaticPreview && editingPhotoId === photo.id}
                editTitle={editTitle}
                editCaption={editCaption}
                editDate={editDate}
                onChangeTitle={onChangeTitle}
                onChangeCaption={onChangeCaption}
                onChangeDate={onChangeDate}
                onRotateCommit={(deg) =>
                  onUpdatePhoto(photo.id, {
                    rotationDeg: deg,
                    zIndex: getNextAlbumZIndex(allPhotos),
                  })
                }
                onRotateDelta={(delta) =>
                  onUpdatePhoto(photo.id, {
                    rotationDeg: photo.rotationDeg + delta,
                  })
                }
                onChangeFrame={(frameTheme) =>
                  onUpdatePhoto(photo.id, { frameTheme })
                }
                onChangeTape={(tapeColor) =>
                  onUpdatePhoto(photo.id, { tapeColor })
                }
                onStartEdit={() => onStartEditPhoto(photo)}
                onSaveEdit={() => onSaveEditPhoto(photo.id)}
                onCancelEdit={onCancelEditPhoto}
                onToggleFav={() => {
                  playUiTick();
                  onUpdatePhoto(photo.id, { favorite: !photo.favorite });
                }}
                onDelete={() => {
                  playUiTick();
                  onDeletePhoto(photo.id);
                }}
              />
            </DraggablePhotoSlot>
          );
        })}

        {/* Positioned Draggable Decorative & Emoji Stickers */}
        {pageStickers.map((stk) => {
          const pos =
            draggingStickerPos?.id === stk.id
              ? { xPct: draggingStickerPos.xPct, yPct: draggingStickerPos.yPct }
              : { xPct: stk.xPct, yPct: stk.yPct };

          return (
            <PageStickerItem
              key={stk.id}
              pageIndex={pageIndex}
              sticker={stk}
              xPct={pos.xPct}
              yPct={pos.yPct}
              canDrag={!isStaticPreview && !isDrawingOrErasing}
              sheetRef={sheetRef}
              onActivatePage={onActivatePage}
              onDragMove={(xPct, yPct) =>
                setDraggingStickerPos({ id: stk.id, xPct, yPct })
              }
              onDragEnd={(xPct, yPct) => {
                setDraggingStickerPos(null);
                const maxZ = pageStickers.reduce(
                  (m, s) => Math.max(m, s.zIndex ?? 28),
                  28
                );
                onUpdateSticker(pageIndex, stk.id, {
                  xPct,
                  yPct,
                  zIndex: maxZ + 1,
                });
              }}
              onScaleDelta={(delta) =>
                onUpdateSticker(pageIndex, stk.id, {
                  scale: (stk.scale ?? 1) + delta,
                })
              }
              onRotateCommit={(deg) => {
                const maxZ = pageStickers.reduce(
                  (m, s) => Math.max(m, s.zIndex ?? 28),
                  28
                );
                onUpdateSticker(pageIndex, stk.id, {
                  rotationDeg: deg,
                  zIndex: maxZ + 1,
                });
              }}
              onRotateDelta={(delta) =>
                onUpdateSticker(pageIndex, stk.id, {
                  rotationDeg: stk.rotationDeg + delta,
                })
              }
              onDelete={() => {
                playUiTick();
                onDeleteSticker(pageIndex, stk.id);
              }}
            />
          );
        })}

        {/* Positioned Draggable Handwritten / Sticky Notes */}
        {decor.notes.map((note) => {
          const isNoteEditing =
            !isStaticPreview && editingNoteKey === `${pageIndex}:${note.id}`;
          const pos =
            draggingNotePos?.id === note.id
              ? { xPct: draggingNotePos.xPct, yPct: draggingNotePos.yPct }
              : { xPct: note.xPct, yPct: note.yPct };

          return (
            <PageNoteItem
              key={note.id}
              pageIndex={pageIndex}
              note={note}
              xPct={pos.xPct}
              yPct={pos.yPct}
              isEditing={isNoteEditing}
              canDrag={!isStaticPreview && !isDrawingOrErasing}
              sheetRef={sheetRef}
              onActivatePage={onActivatePage}
              onStartEdit={() => {
                onActivatePage();
                onStartEditNote(note.id);
              }}
              onFinishEdit={onFinishEditNote}
              onDragMove={(xPct, yPct) =>
                setDraggingNotePos({ id: note.id, xPct, yPct })
              }
              onDragEnd={(xPct, yPct) => {
                setDraggingNotePos(null);
                const maxZ = decor.notes.reduce(
                  (m, n) => Math.max(m, n.zIndex ?? 20),
                  20
                );
                onUpdateNote(pageIndex, note.id, {
                  xPct,
                  yPct,
                  zIndex: maxZ + 1,
                });
              }}
              onRotateCommit={(deg) => {
                const maxZ = decor.notes.reduce(
                  (m, n) => Math.max(m, n.zIndex ?? 20),
                  20
                );
                onUpdateNote(pageIndex, note.id, {
                  rotationDeg: deg,
                  zIndex: maxZ + 1,
                });
              }}
              onChangeText={(text) => onUpdateNote(pageIndex, note.id, { text })}
              onToggleVariant={() => {
                const nextVariant: AlbumNoteVariant =
                  note.variant === 'sticky' ? 'handwriting' : 'sticky';
                onUpdateNote(pageIndex, note.id, {
                  variant: nextVariant,
                  color:
                    nextVariant === 'sticky'
                      ? STICKY_COLORS[0].hex
                      : INK_NOTE_COLORS[0].hex,
                });
              }}
              onDelete={() => {
                playUiTick();
                if (isNoteEditing) onFinishEditNote();
                onDeleteNote(pageIndex, note.id);
              }}
            />
          );
        })}

        {/* Freehand Doodle & Eraser Canvas Overlay (Strictly Bounded Inside Sheet) */}
        <canvas
          ref={canvasRef}
          data-testid={
            isStaticPreview ? undefined : `album-doodle-canvas-${pageIndex}`
          }
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={finalizeStroke}
          onPointerCancel={finalizeStroke}
          className={`absolute inset-0 w-full h-full z-[45] ${
            !isStaticPreview && isDrawingOrErasing
              ? scrapTool === 'erase'
                ? 'pointer-events-auto cursor-cell touch-none'
                : 'pointer-events-auto cursor-crosshair touch-none'
              : 'pointer-events-none'
          }`}
        />
      </div>
    </div>
  );
}

function DraggablePhotoSlot({
  photo,
  pageX,
  pageY,
  isDragging,
  canDrag,
  sheetRef,
  onDragStart,
  onDragMove,
  onDragEnd,
  children,
}: {
  photo: AlbumPhoto;
  pageX: number;
  pageY: number;
  isDragging: boolean;
  canDrag: boolean;
  sheetRef: { current: HTMLDivElement | null };
  onDragStart: () => void;
  onDragMove: (xPct: number, yPct: number) => void;
  onDragEnd: (xPct: number, yPct: number) => void;
  children: React.ReactNode;
}) {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [safeBounds, setSafeBounds] = useState<{ maxX: number; maxY: number }>({
    maxX: 54,
    maxY: 50,
  });

  useEffect(() => {
    const updateBounds = () => {
      const sheet = sheetRef.current;
      const slot = slotRef.current;
      if (!sheet || !slot) return;
      const sheetRect = sheet.getBoundingClientRect();
      const cardRect = slot.getBoundingClientRect();
      if (sheetRect.width <= 0 || sheetRect.height <= 0) return;
      const marginPx = 8;
      const maxX = Math.max(
        0,
        ((sheetRect.width - cardRect.width - marginPx) / sheetRect.width) * 100
      );
      const maxY = Math.max(
        0,
        ((sheetRect.height - cardRect.height - marginPx) / sheetRect.height) * 100
      );
      setSafeBounds({ maxX, maxY });
    };

    updateBounds();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(updateBounds);
    if (sheetRef.current) obs.observe(sheetRef.current);
    if (slotRef.current) obs.observe(slotRef.current);
    return () => obs.disconnect();
  }, [sheetRef]);

  const clampedPos = clampNormalizedPosition(
    pageX,
    pageY,
    safeBounds.maxX,
    safeBounds.maxY
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDrag || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a, label')) return;

    const sheet = sheetRef.current;
    const slotEl = slotRef.current;
    if (!sheet || !slotEl) return;

    e.preventDefault();
    e.stopPropagation();
    onDragStart();

    const sheetRect = sheet.getBoundingClientRect();
    const cardRect = slotEl.getBoundingClientRect();
    const marginPx = 8;
    const maxX =
      sheetRect.width > 0
        ? Math.max(
            0,
            ((sheetRect.width - cardRect.width - marginPx) / sheetRect.width) * 100
          )
        : 54;
    const maxY =
      sheetRect.height > 0
        ? Math.max(
            0,
            ((sheetRect.height - cardRect.height - marginPx) / sheetRect.height) * 100
          )
        : 50;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startXPct = clampedPos.xPct;
    const startYPct = clampedPos.yPct;
    let latest = { xPct: startXPct, yPct: startYPct };

    const handleWindowMove = (ev: PointerEvent) => {
      const dxPct =
        sheetRect.width > 0 ? ((ev.clientX - startClientX) / sheetRect.width) * 100 : 0;
      const dyPct =
        sheetRect.height > 0 ? ((ev.clientY - startClientY) / sheetRect.height) * 100 : 0;
      latest = clampNormalizedPosition(startXPct + dxPct, startYPct + dyPct, maxX, maxY);
      onDragMove(latest.xPct, latest.yPct);
    };

    const handleWindowUp = () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
      onDragEnd(latest.xPct, latest.yPct);
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
  };

  return (
    <div
      ref={slotRef}
      data-scrap-item="photo"
      data-testid={`album-photo-slot-${photo.id}`}
      onPointerDown={handlePointerDown}
      className={`group absolute w-[28%] min-w-[104px] max-w-[144px] pt-2 touch-none ${
        canDrag ? 'cursor-grab active:cursor-grabbing' : ''
      } ${isDragging ? 'drop-shadow-[0_12px_20px_rgba(0,0,0,0.35)] scale-[1.03]' : ''}`}
      style={{
        left: `${clampedPos.xPct}%`,
        top: `${clampedPos.yPct}%`,
        zIndex: isDragging ? 42 : photo.zIndex ?? 12,
      }}
    >
      {children}
    </div>
  );
}

function beginFreeRotateDrag(
  e: ReactPointerEvent<HTMLElement>,
  itemEl: HTMLElement | null,
  initialDeg: number,
  onLiveDeg: (deg: number | null) => void,
  onCommitDeg: (deg: number) => void
) {
  if (e.button !== 0 || !itemEl) return;
  e.preventDefault();
  e.stopPropagation();

  const rect = itemEl.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const startPointerDeg = computePointerRotationDeg(
    centerX,
    centerY,
    e.clientX,
    e.clientY
  );
  const offset = initialDeg - startPointerDeg;
  let latestDeg = initialDeg;

  const handleMove = (ev: PointerEvent) => {
    const pointerDeg = computePointerRotationDeg(
      centerX,
      centerY,
      ev.clientX,
      ev.clientY
    );
    latestDeg = normalizeFullRotationDeg(pointerDeg + offset);
    onLiveDeg(latestDeg);
  };

  const handleUp = () => {
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', handleUp);
    window.removeEventListener('pointercancel', handleUp);
    onLiveDeg(null);
    onCommitDeg(latestDeg);
  };

  window.addEventListener('pointermove', handleMove);
  window.addEventListener('pointerup', handleUp);
  window.addEventListener('pointercancel', handleUp);
}

function PageStickerItem({
  pageIndex,
  sticker,
  xPct,
  yPct,
  canDrag,
  sheetRef,
  onActivatePage,
  onDragMove,
  onDragEnd,
  onScaleDelta,
  onRotateCommit,
  onRotateDelta,
  onDelete,
}: {
  pageIndex: number;
  sticker: AlbumPageSticker;
  xPct: number;
  yPct: number;
  canDrag: boolean;
  sheetRef: { current: HTMLDivElement | null };
  onActivatePage: () => void;
  onDragMove: (xPct: number, yPct: number) => void;
  onDragEnd: (xPct: number, yPct: number) => void;
  onScaleDelta: (delta: number) => void;
  onRotateCommit: (deg: number) => void;
  onRotateDelta: (delta: number) => void;
  onDelete: () => void;
}) {
  const stkRef = useRef<HTMLDivElement | null>(null);
  const [liveRotDeg, setLiveRotDeg] = useState<number | null>(null);
  const isEmojiSticker = sticker.stickerId === 'emoji';
  const spec =
    SHEET_STICKER_CATALOG.find((s) => s.id === sticker.stickerId) ??
    SHEET_STICKER_CATALOG[0];
  const scale = sticker.scale ?? 1;
  const displayRotation = liveRotDeg ?? sticker.rotationDeg;

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDrag || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, [data-rotate-handle="true"]')) return;

    const sheet = sheetRef.current;
    const el = stkRef.current;
    if (!sheet || !el) return;

    e.preventDefault();
    e.stopPropagation();
    onActivatePage();

    const sheetRect = sheet.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const maxX =
      sheetRect.width > 0
        ? Math.max(0, ((sheetRect.width - elRect.width - 4) / sheetRect.width) * 100)
        : 84;
    const maxY =
      sheetRect.height > 0
        ? Math.max(0, ((sheetRect.height - elRect.height - 4) / sheetRect.height) * 100)
        : 88;

    const startX = e.clientX;
    const startY = e.clientY;
    const startXPct = xPct;
    const startYPct = yPct;
    let latest = { xPct: startXPct, yPct: startYPct };

    const handleMove = (ev: PointerEvent) => {
      const dxPct =
        sheetRect.width > 0 ? ((ev.clientX - startX) / sheetRect.width) * 100 : 0;
      const dyPct =
        sheetRect.height > 0 ? ((ev.clientY - startY) / sheetRect.height) * 100 : 0;
      latest = clampNormalizedPosition(startXPct + dxPct, startYPct + dyPct, maxX, maxY);
      onDragMove(latest.xPct, latest.yPct);
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      onDragEnd(latest.xPct, latest.yPct);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  return (
    <div
      ref={stkRef}
      data-scrap-item="sticker"
      data-sticker-kind={isEmojiSticker ? 'emoji' : sticker.stickerId}
      data-testid={`album-sticker-${pageIndex}-${sticker.id}`}
      onPointerDown={handlePointerDown}
      className={`group absolute touch-none select-none ${
        liveRotDeg === null ? 'transition-transform duration-150' : ''
      } ${canDrag ? 'cursor-grab active:cursor-grabbing hover:scale-105' : ''}`}
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        zIndex: liveRotDeg !== null ? 44 : sticker.zIndex,
        transformOrigin: 'center center',
        transform: `rotate(${displayRotation}deg) scale(${scale})`,
      }}
    >
      {isEmojiSticker ? (
        <div
          className="relative inline-flex items-center justify-center p-1"
          style={{
            filter:
              'drop-shadow(2px 0 0 #ffffff) drop-shadow(-2px 0 0 #ffffff) drop-shadow(0 2px 0 #ffffff) drop-shadow(0 -2px 0 #ffffff) drop-shadow(1.5px 1.5px 0 #ffffff) drop-shadow(-1.5px -1.5px 0 #ffffff) drop-shadow(1.5px -1.5px 0 #ffffff) drop-shadow(-1.5px 1.5px 0 #ffffff) drop-shadow(0 4px 8px rgba(15,23,42,0.34))',
          }}
        >
          <span
            className="text-[40px] leading-none block pointer-events-none"
            aria-label={`Emoji sticker ${sticker.emoji || '✨'}`}
          >
            {sticker.emoji || '✨'}
          </span>
        </div>
      ) : (
        <div
          className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-[3px] border-white font-display text-sm font-extrabold uppercase tracking-wider overflow-hidden"
          style={{
            backgroundColor: spec.bg,
            color: spec.fg,
            boxShadow: `0 0 0 1.5px ${spec.border}, 0 5px 12px rgba(0,0,0,0.28)`,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.06) 48%, transparent 52%)',
            }}
          />
          {sticker.stickerId === 'cake_20' && <Cake className="w-3.5 h-3.5 shrink-0" />}
          {sticker.stickerId === 'joestar_star' && (
            <Star className="w-3.5 h-3.5 fill-current shrink-0" />
          )}
          {sticker.stickerId === 'golden_crown' && (
            <Crown className="w-3.5 h-3.5 shrink-0" />
          )}
          {sticker.stickerId === 'phantom_mask' && (
            <Heart className="w-3.5 h-3.5 fill-current shrink-0" />
          )}
          <span className="relative">{spec.badge}</span>
        </div>
      )}

      {canDrag && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-[#140d11]/95 border border-[#f59e0b]/70 px-1 py-0.5 rounded shadow-md opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20">
          <button
            type="button"
            aria-label="Shrink sticker"
            onClick={() => {
              playUiTick();
              onScaleDelta(-0.15);
            }}
            className="p-0.5 text-[#f8f6f0] hover:text-[#fde047] cursor-pointer"
          >
            <Minus className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            aria-label="Enlarge sticker"
            onClick={() => {
              playUiTick();
              onScaleDelta(0.15);
            }}
            className="p-0.5 text-[#f8f6f0] hover:text-[#fde047] cursor-pointer"
          >
            <Plus className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            data-rotate-handle="true"
            data-testid={`rotate-sticker-${pageIndex}-${sticker.id}`}
            aria-label={`Drag to rotate ${isEmojiSticker ? sticker.emoji || 'emoji' : spec.label} sticker 360 degrees`}
            title="Drag to spin 360° or click to step rotate"
            onPointerDown={(e) => {
              onActivatePage();
              beginFreeRotateDrag(
                e,
                stkRef.current,
                sticker.rotationDeg,
                setLiveRotDeg,
                (finalDeg) => {
                  onRotateCommit(finalDeg);
                  playUiTick();
                }
              );
            }}
            onClick={(e) => {
              if (e.detail > 0) return;
              playUiTick();
              onRotateDelta(15);
            }}
            className="p-0.5 text-[#fde047] hover:text-white cursor-grab active:cursor-grabbing"
          >
            <RotateCw className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            aria-label={`Remove ${isEmojiSticker ? sticker.emoji || 'emoji' : spec.label} sticker`}
            onClick={onDelete}
            className="p-0.5 text-[#fda4af] hover:text-[#e11d48] cursor-pointer"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      )}

      {liveRotDeg !== null && (
        <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#140d11] text-[#fde047] font-mono text-[9px] font-bold rounded border border-[#f59e0b]/70 whitespace-nowrap z-30">
          {Math.round(liveRotDeg)}°
        </span>
      )}
    </div>
  );
}

function PageNoteItem({
  pageIndex,
  note,
  xPct,
  yPct,
  isEditing,
  canDrag,
  sheetRef,
  onActivatePage,
  onStartEdit,
  onFinishEdit,
  onDragMove,
  onDragEnd,
  onRotateCommit,
  onChangeText,
  onToggleVariant,
  onDelete,
}: {
  pageIndex: number;
  note: AlbumPageNote;
  xPct: number;
  yPct: number;
  isEditing: boolean;
  canDrag: boolean;
  sheetRef: { current: HTMLDivElement | null };
  onActivatePage: () => void;
  onStartEdit: () => void;
  onFinishEdit: () => void;
  onDragMove: (xPct: number, yPct: number) => void;
  onDragEnd: (xPct: number, yPct: number) => void;
  onRotateCommit: (deg: number) => void;
  onChangeText: (text: string) => void;
  onToggleVariant: () => void;
  onDelete: () => void;
}) {
  const noteRef = useRef<HTMLDivElement | null>(null);
  const movedRef = useRef(false);
  const [liveRotDeg, setLiveRotDeg] = useState<number | null>(null);
  const displayRotation = liveRotDeg ?? note.rotationDeg;

  const handleDragPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDrag || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, textarea, input, [data-rotate-handle="true"]')) {
      return;
    }

    const sheet = sheetRef.current;
    const noteEl = noteRef.current;
    if (!sheet || !noteEl) return;

    e.preventDefault();
    e.stopPropagation();
    onActivatePage();
    movedRef.current = false;

    const sheetRect = sheet.getBoundingClientRect();
    const elRect = noteEl.getBoundingClientRect();
    const maxX =
      sheetRect.width > 0
        ? Math.max(0, ((sheetRect.width - elRect.width) / sheetRect.width) * 100)
        : 70;
    const maxY =
      sheetRect.height > 0
        ? Math.max(0, ((sheetRect.height - elRect.height) / sheetRect.height) * 100)
        : 78;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startXPct = xPct;
    const startYPct = yPct;
    let latest = { xPct: startXPct, yPct: startYPct };

    const handleMove = (ev: PointerEvent) => {
      if (
        Math.abs(ev.clientX - startClientX) > 3 ||
        Math.abs(ev.clientY - startClientY) > 3
      ) {
        movedRef.current = true;
      }
      const dxPct =
        sheetRect.width > 0 ? ((ev.clientX - startClientX) / sheetRect.width) * 100 : 0;
      const dyPct =
        sheetRect.height > 0 ? ((ev.clientY - startClientY) / sheetRect.height) * 100 : 0;
      latest = clampNormalizedPosition(startXPct + dxPct, startYPct + dyPct, maxX, maxY);
      onDragMove(latest.xPct, latest.yPct);
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      if (
        movedRef.current ||
        Math.abs(latest.xPct - startXPct) > 0.2 ||
        Math.abs(latest.yPct - startYPct) > 0.2
      ) {
        onDragEnd(latest.xPct, latest.yPct);
      } else {
        onStartEdit();
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const isSticky = note.variant === 'sticky';

  return (
    <div
      ref={noteRef}
      data-scrap-item="note"
      data-testid={`album-note-${pageIndex}-${note.id}`}
      onPointerDown={handleDragPointerDown}
      className={`group absolute w-[45%] min-w-[130px] max-w-[225px] touch-none transition-shadow ${
        isSticky
          ? 'border border-[#b45309]/40 shadow-[2px_4px_10px_rgba(0,0,0,0.18)] p-2 pt-1.5'
          : 'border border-dashed border-transparent hover:border-[#94a3b8]/70 focus-within:border-[#e11d48] p-1.5'
      } ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        zIndex: isEditing || liveRotDeg !== null ? 43 : note.zIndex,
        backgroundColor: isSticky ? note.color : 'rgba(255, 252, 244, 0.72)',
        transformOrigin: 'center center',
        transform: `rotate(${displayRotation}deg)`,
      }}
    >
      {/* Note Header Bar */}
      <div
        className={`flex items-center justify-between gap-1 mb-1 ${
          isEditing || liveRotDeg !== null
            ? 'opacity-100'
            : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100'
        } transition-opacity`}
      >
        <span className="inline-flex items-center gap-0.5 font-mono text-[9px] uppercase tracking-wider text-[#475569]">
          <GripHorizontal className="w-3 h-3" />
          <span>Drag</span>
        </span>
        <div className="flex items-center gap-1">
          {canDrag && (
            <button
              type="button"
              data-rotate-handle="true"
              data-testid={`rotate-note-${pageIndex}-${note.id}`}
              aria-label="Drag to rotate note 360 degrees"
              title="Drag to spin note 360°"
              onPointerDown={(e) => {
                onActivatePage();
                beginFreeRotateDrag(
                  e,
                  noteRef.current,
                  note.rotationDeg,
                  setLiveRotDeg,
                  (finalDeg) => {
                    onRotateCommit(finalDeg);
                    playUiTick();
                  }
                );
              }}
              className="p-0.5 bg-[#140d11] border border-[#f59e0b]/80 text-[#fde047] hover:text-white cursor-grab active:cursor-grabbing"
            >
              <RotateCw className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            aria-label="Toggle note style"
            title={isSticky ? 'Switch to Paper Ink' : 'Switch to Sticky Note'}
            onClick={onToggleVariant}
            className="px-1 py-0.5 bg-white/80 border border-[#cbd5e1] font-mono text-[9px] uppercase text-[#11131a] cursor-pointer"
          >
            {isSticky ? 'Ink' : 'Sticky'}
          </button>
          {isEditing ? (
            <button
              type="button"
              data-testid={`note-done-btn-${note.id}`}
              aria-label="Finish note"
              onClick={onFinishEdit}
              className="p-0.5 bg-[#22c55e] text-[#052e16] cursor-pointer"
            >
              <Check className="w-3 h-3" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Edit note"
              onClick={onStartEdit}
              className="p-0.5 bg-white/80 border border-[#cbd5e1] text-[#11131a] cursor-pointer"
            >
              <Edit3 className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            aria-label="Delete note"
            onClick={onDelete}
            className="p-0.5 bg-white/80 border border-[#cbd5e1] text-[#be123c] cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {isEditing ? (
        <textarea
          autoFocus
          rows={3}
          maxLength={220}
          placeholder="Write anything inside this page..."
          data-testid={`note-textarea-${note.id}`}
          value={note.text}
          onChange={(e) => onChangeText(e.target.value)}
          className="w-full bg-white/90 border border-[#94a3b8] px-1.5 py-1 text-xs sm:text-sm font-medium leading-snug focus:outline-none focus:border-[#e11d48] resize-none"
          style={{ color: isSticky ? '#11131a' : note.color }}
        />
      ) : (
        <p
          onDoubleClick={onStartEdit}
          className="text-xs sm:text-sm font-semibold leading-snug whitespace-pre-wrap break-words min-h-[24px]"
          style={{ color: isSticky ? '#11131a' : note.color }}
        >
          {note.text.trim() ? note.text : 'Tap to write note...'}
        </p>
      )}

      {liveRotDeg !== null && (
        <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#140d11] text-[#fde047] font-mono text-[9px] font-bold rounded border border-[#f59e0b]/70 whitespace-nowrap z-30">
          {Math.round(liveRotDeg)}°
        </span>
      )}
    </div>
  );
}

function PolaroidCard({
  photo,
  canRotate,
  isEditing,
  editTitle,
  editCaption,
  editDate,
  onChangeTitle,
  onChangeCaption,
  onChangeDate,
  onRotateCommit,
  onRotateDelta,
  onChangeFrame,
  onChangeTape,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onToggleFav,
  onDelete,
}: {
  photo: AlbumPhoto;
  canRotate: boolean;
  isEditing: boolean;
  editTitle: string;
  editCaption: string;
  editDate: string;
  onChangeTitle: (v: string) => void;
  onChangeCaption: (v: string) => void;
  onChangeDate: (v: string) => void;
  onRotateCommit: (deg: number) => void;
  onRotateDelta: (delta: number) => void;
  onChangeFrame: (frameTheme: AlbumFrameTheme) => void;
  onChangeTape: (tapeColor: AlbumTapeColor) => void;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onToggleFav: () => void;
  onDelete: () => void;
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [liveRotDeg, setLiveRotDeg] = useState<number | null>(null);
  const theme = FRAME_CLASSES[photo.frameTheme] ?? FRAME_CLASSES.classic_cream;
  const tapeCls = TAPE_CLASSES[photo.tapeColor ?? 'gold'] ?? TAPE_CLASSES.gold;
  const displayRotation = liveRotDeg ?? photo.rotationDeg;

  return (
    <article
      ref={cardRef}
      data-testid={`polaroid-card-${photo.id}`}
      className={`relative p-1.5 pb-3.5 border shadow-[0_6px_14px_rgba(15,23,42,0.28)] ${
        liveRotDeg === null ? 'transition-transform' : ''
      } ${theme.card}`}
      style={{
        transformOrigin: 'center center',
        transform: `rotate(${displayRotation}deg)`,
      }}
    >
      {/* Top Washi Tape Accent */}
      <div
        aria-hidden="true"
        className={`absolute -top-2 left-1/2 -translate-x-1/2 w-9 h-2.5 border ${tapeCls}`}
      />

      {/* 360-Degree Free-Rotate Corner Handle */}
      {canRotate && (
        <button
          type="button"
          data-rotate-handle="true"
          data-testid={`rotate-photo-${photo.id}`}
          aria-label={`Drag to rotate ${photo.title} 360 degrees`}
          title="Drag to spin photo 360°"
          onPointerDown={(e) => {
            beginFreeRotateDrag(
              e,
              cardRef.current,
              photo.rotationDeg,
              setLiveRotDeg,
              (finalDeg) => {
                onRotateCommit(finalDeg);
                playUiTick();
              }
            );
          }}
          className={`absolute -top-2.5 -right-2.5 z-20 w-5 h-5 rounded-full bg-[#140d11] border border-[#fde047] text-[#fde047] hover:text-white flex items-center justify-center shadow cursor-grab active:cursor-grabbing transition-opacity ${
            liveRotDeg !== null
              ? 'opacity-100 scale-110'
              : 'opacity-85 sm:opacity-0 sm:group-hover:opacity-100'
          }`}
        >
          <RotateCw className="w-2.5 h-2.5" />
        </button>
      )}

      {/* Classic Square Polaroid Instant-Film Photo Window */}
      <div className="relative aspect-square bg-[#0e1016] overflow-hidden border border-black/25 shadow-[inset_0_1px_5px_rgba(0,0,0,0.45)]">
        <img
          src={photo.imageDataUrl}
          alt={photo.title}
          draggable={false}
          className="w-full h-full object-cover pointer-events-none"
        />
        {photo.sticker !== 'none' && (
          <span className="absolute bottom-1 right-1 px-1 py-0.5 bg-[#0e1016]/90 border border-[#f59e0b] font-mono text-[8px] font-bold text-[#fde047]">
            {STICKER_BADGE[photo.sticker]}
          </span>
        )}
      </div>

      {isEditing ? (
        <div className="mt-1.5 space-y-1 text-[10px]">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => onChangeTitle(e.target.value)}
            className="w-full px-1 py-0.5 bg-white text-[#11131a] border border-[#94a3b8]"
          />
          <textarea
            rows={2}
            value={editCaption}
            onChange={(e) => onChangeCaption(e.target.value)}
            className="w-full px-1 py-0.5 bg-white text-[#11131a] border border-[#94a3b8] resize-none"
          />
          <input
            type="text"
            value={editDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="w-full px-1 py-0.5 bg-white text-[#11131a] border border-[#94a3b8]"
          />

          {/* Tilt, Frame & Washi Tape Quick Controls */}
          <div className="flex items-center justify-between gap-1 bg-black/10 p-1">
            <button
              type="button"
              aria-label="Rotate photo counter-clockwise"
              onClick={() => onRotateDelta(-15)}
              className="p-0.5 bg-white text-[#11131a] border border-[#94a3b8] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <div className="flex items-center gap-1">
              {(['gold', 'crimson', 'turquoise', 'noir'] as AlbumTapeColor[]).map(
                (tc) => (
                  <button
                    key={tc}
                    type="button"
                    aria-label={`Washi tape ${tc}`}
                    onClick={() => onChangeTape(tc)}
                    className={`w-3 h-3 border border-[#11131a] cursor-pointer ${TAPE_CLASSES[tc]} ${
                      (photo.tapeColor ?? 'gold') === tc ? 'ring-1 ring-[#f59e0b]' : ''
                    }`}
                  />
                )
              )}
            </div>
            <button
              type="button"
              aria-label="Rotate photo clockwise"
              onClick={() => onRotateDelta(15)}
              className="p-0.5 bg-white text-[#11131a] border border-[#94a3b8] cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
            </button>
          </div>

          <select
            aria-label="Photo frame theme"
            value={photo.frameTheme}
            onChange={(e) => onChangeFrame(e.target.value as AlbumFrameTheme)}
            className="w-full px-1 py-0.5 bg-white text-[#11131a] border border-[#94a3b8]"
          >
            <option value="classic_cream">Cream Polaroid</option>
            <option value="persona_crimson">Phantom Crimson</option>
            <option value="jojo_gold">Stand Gold</option>
            <option value="sbr_turquoise">SBR Turquoise</option>
          </select>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={onSaveEdit}
              className="flex-1 py-0.5 bg-[#22c55e] text-[#052e16] font-mono font-bold uppercase cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="flex-1 py-0.5 bg-[#334155] text-white font-mono uppercase cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-1.5 space-y-0.5">
          <div className="flex items-start justify-between gap-1">
            <h4 className={`font-display text-xs font-bold leading-tight line-clamp-1 ${theme.text}`}>
              {photo.title}
            </h4>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                aria-label={`Favorite ${photo.title}`}
                onClick={onToggleFav}
                className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
              >
                {photo.favorite ? (
                  <Star className="w-3 h-3 fill-[#f59e0b] text-[#f59e0b]" />
                ) : (
                  <Heart className={`w-3 h-3 ${theme.sub}`} />
                )}
              </button>
              <button
                type="button"
                aria-label={`Edit ${photo.title}`}
                onClick={onStartEdit}
                className="p-0.5 cursor-pointer"
              >
                <Edit3 className={`w-3 h-3 ${theme.sub}`} />
              </button>
              <button
                type="button"
                aria-label={`Remove ${photo.title}`}
                onClick={onDelete}
                className="p-0.5 cursor-pointer hover:text-[#e11d48]"
              >
                <Trash2 className={`w-3 h-3 ${theme.sub}`} />
              </button>
            </div>
          </div>
          {photo.caption && (
            <p className={`text-[10px] leading-tight line-clamp-1 ${theme.sub}`}>
              {photo.caption}
            </p>
          )}
          <p className={`font-mono text-[8px] uppercase tracking-wider truncate ${theme.sub}`}>
            {photo.dateLabel}
          </p>
        </div>
      )}

      {liveRotDeg !== null && (
        <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#140d11] text-[#fde047] font-mono text-[9px] font-bold rounded border border-[#f59e0b]/70 whitespace-nowrap z-30">
          {Math.round(liveRotDeg)}°
        </span>
      )}
    </article>
  );
}
