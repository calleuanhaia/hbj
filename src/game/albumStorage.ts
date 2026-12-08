export type AlbumFrameTheme =
  | 'classic_cream'
  | 'persona_crimson'
  | 'jojo_gold'
  | 'sbr_turquoise';

export type AlbumSticker =
  | 'none'
  | 'cake'
  | 'star'
  | 'heart'
  | 'menacing'
  | 'crown';

export type AlbumTapeColor = 'gold' | 'crimson' | 'turquoise' | 'noir';

export interface AlbumPhoto {
  id: string;
  sourceType: 'real_photo' | 'game_polaroid';
  imageDataUrl: string;
  title: string;
  caption: string;
  dateLabel: string;
  frameTheme: AlbumFrameTheme;
  sticker: AlbumSticker;
  rotationDeg: number;
  favorite: boolean;
  createdAt: string;
  pageX?: number;
  pageY?: number;
  zIndex?: number;
  tapeColor?: AlbumTapeColor;
  pageIndex?: number;
}

export type AlbumNoteVariant = 'sticky' | 'handwriting';

export interface AlbumPageNote {
  id: string;
  text: string;
  xPct: number;
  yPct: number;
  color: string;
  variant: AlbumNoteVariant;
  rotationDeg: number;
  zIndex: number;
}

export interface AlbumDoodlePoint {
  x: number;
  y: number;
}

export interface AlbumDoodleStroke {
  id: string;
  color: string;
  width: number;
  mode?: 'draw' | 'erase';
  points: AlbumDoodlePoint[];
}

export type AlbumPaperStyle =
  | 'dot_cream'
  | 'lined_diary'
  | 'grid_graph'
  | 'confetti_party'
  | 'crimson_velvet';

export type AlbumSheetStickerId =
  | 'cake_20'
  | 'joestar_star'
  | 'menacing_sfx'
  | 'phantom_mask'
  | 'steel_ball'
  | 'golden_crown'
  | 'house_cane'
  | 'washi_strip'
  | 'emoji';

export interface AlbumPageSticker {
  id: string;
  stickerId: AlbumSheetStickerId;
  emoji?: string;
  scale?: number;
  xPct: number;
  yPct: number;
  rotationDeg: number;
  zIndex: number;
}

export interface AlbumPageDecor {
  pageIndex: number;
  notes: AlbumPageNote[];
  strokes: AlbumDoodleStroke[];
  stickers?: AlbumPageSticker[];
  paperStyle?: AlbumPaperStyle;
}

export type AlbumPagesMap = Record<number, AlbumPageDecor>;

export interface PhotoboothPreset {
  id: string;
  label: string;
  subtitle: string;
  backdropHexA: string;
  backdropHexB: string;
  accentHex: string;
  badgeText: string;
  defaultTitle: string;
  defaultCaption: string;
  frameTheme: AlbumFrameTheme;
  sticker: AlbumSticker;
  avatarKey: 'julia' | 'house' | 'johnny' | 'sephiroth' | 'cake' | 'mario_bowser';
}

export const PHOTOBOOTH_PRESETS: PhotoboothPreset[] = [
  {
    id: 'booth_20th_cake',
    label: '20th Birthday Cake & House',
    subtitle: 'Candlelit celebration snapshot',
    backdropHexA: '#1f1224',
    backdropHexB: '#7f1d1d',
    accentHex: '#f59e0b',
    badgeText: 'HAPPY 20TH BIRTHDAY',
    defaultTitle: 'Julia’s 20th Candlelight Toast',
    defaultCaption: 'Twenty candles lit, zero Lupus diagnosed.',
    frameTheme: 'classic_cream',
    sticker: 'cake',
    avatarKey: 'cake',
  },
  {
    id: 'booth_phantom_thief',
    label: 'Julia & Stand Awakening',
    subtitle: 'Persona 5 Calling Card Pose',
    backdropHexA: '#18181b',
    backdropHexB: '#9f1239',
    accentHex: '#fde047',
    badgeText: 'TAKE YOUR HEART',
    defaultTitle: 'Phantom Thief Birthday Portrait',
    defaultCaption: 'Looking cool, Julia! Confidant Rank MAX.',
    frameTheme: 'persona_crimson',
    sticker: 'star',
    avatarKey: 'julia',
  },
  {
    id: 'booth_house_clinic',
    label: 'Dr. House’s Differential Selfie',
    subtitle: 'Princeton-Plainsboro whiteboard booth',
    backdropHexA: '#0f172a',
    backdropHexB: '#1e3a5f',
    accentHex: '#38bdf8',
    badgeText: 'EVERYBODY LIES',
    defaultTitle: 'Checkup at Exam Room 2',
    defaultCaption: 'Dr. House says happy 20th—prescribed cake twice daily.',
    frameTheme: 'jojo_gold',
    sticker: 'menacing',
    avatarKey: 'house',
  },
  {
    id: 'booth_sbr_johnny',
    label: 'Steel Ball Run Finish Line',
    subtitle: 'Gyro & Johnny Horizon Polaroid',
    backdropHexA: '#064e3b',
    backdropHexB: '#0284c7',
    accentHex: '#fde047',
    badgeText: 'LESSON 5 · INFINITE SPIN',
    defaultTitle: 'Corpse Parts Sprint Victory',
    defaultCaption: 'Nyo-ho! Crossed the Steel Ball Run finish line for Chapter 20.',
    frameTheme: 'sbr_turquoise',
    sticker: 'crown',
    avatarKey: 'johnny',
  },
  {
    id: 'booth_summit_truce',
    label: 'Summit Truce with Sephiroth',
    subtitle: 'Post-battle peace treaty Polaroid',
    backdropHexA: '#111827',
    backdropHexB: '#4c1d95',
    accentHex: '#fb7185',
    badgeText: 'METEOR CANCELED',
    defaultTitle: 'One-Winged Truce at Mt. Differential',
    defaultCaption: 'Even Sephiroth showed up for birthday cake.',
    frameTheme: 'persona_crimson',
    sticker: 'heart',
    avatarKey: 'sephiroth',
  },
];

const LOCAL_BACKUP_KEY = 'larpersona_album_photos_v1';
const LOCAL_PAGES_BACKUP_KEY = 'larpersona_album_pages_v1';
const DB_NAME = 'larpersona_scrapbook_db';
const DB_VERSION = 2;
const STORE_NAME = 'album_photos';
const PAGES_STORE_NAME = 'album_pages';

const DEFAULT_PHOTO_SLOTS: ReadonlyArray<{ pageX: number; pageY: number }> = [
  { pageX: 4, pageY: 5 },
  { pageX: 52, pageY: 16 },
];

export function clampNormalizedPosition(
  xPct: number,
  yPct: number,
  maxXPct = 58,
  maxYPct = 60
): { xPct: number; yPct: number } {
  const safeMaxX = Math.max(0, maxXPct);
  const safeMaxY = Math.max(0, maxYPct);
  const clampedX = Math.min(safeMaxX, Math.max(0, Number.isFinite(xPct) ? xPct : 0));
  const clampedY = Math.min(safeMaxY, Math.max(0, Number.isFinite(yPct) ? yPct : 0));
  return {
    xPct: Number(clampedX.toFixed(2)),
    yPct: Number(clampedY.toFixed(2)),
  };
}

export function clampNormalizedPoint(x: number, y: number): AlbumDoodlePoint {
  const cx = Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
  const cy = Math.min(1, Math.max(0, Number.isFinite(y) ? y : 0));
  return {
    x: Number(cx.toFixed(4)),
    y: Number(cy.toFixed(4)),
  };
}

export function getDefaultPhotoSlotPosition(slotIndexInPage: number): {
  pageX: number;
  pageY: number;
} {
  const slot = DEFAULT_PHOTO_SLOTS[Math.abs(slotIndexInPage) % DEFAULT_PHOTO_SLOTS.length];
  return { ...slot };
}

export function getResolvedPhotoPosition(
  photo: AlbumPhoto,
  slotIndexInPage: number
): { pageX: number; pageY: number } {
  const fallback = getDefaultPhotoSlotPosition(slotIndexInPage);
  const clamped = clampNormalizedPosition(
    photo.pageX ?? fallback.pageX,
    photo.pageY ?? fallback.pageY,
    62,
    66
  );
  return { pageX: clamped.xPct, pageY: clamped.yPct };
}

export function getNextAlbumZIndex(photos: AlbumPhoto[]): number {
  return photos.reduce((max, p) => Math.max(max, p.zIndex ?? 10), 10) + 1;
}

export function createAlbumPhotoRecord(
  input: Omit<AlbumPhoto, 'id' | 'rotationDeg' | 'createdAt'> & {
    id?: string;
    rotationDeg?: number;
    createdAt?: string;
  }
): AlbumPhoto {
  const seed = input.title.length + input.caption.length * 3;
  const tilt = ((seed % 5) - 2) * 1.1; // subtle -2.2 .. +2.2 deg
  return {
    ...input,
    id:
      input.id ??
      `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    rotationDeg: input.rotationDeg ?? Number(tilt.toFixed(1)),
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function sortAlbumPhotos(photos: AlbumPhoto[]): AlbumPhoto[] {
  return [...photos].sort((a, b) => {
    if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export const CAMERA_TIMER_PRESETS = [0, 3, 5, 10] as const;

export function clampCameraTimerSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.min(30, Math.max(0, Math.round(seconds)));
}

export function normalizeFullRotationDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let wrapped = ((deg + 180) % 360 + 360) % 360 - 180;
  if (Object.is(wrapped, -0) || Math.abs(wrapped) < 0.05) wrapped = 0;
  if (wrapped === -180) wrapped = 180;
  return Number(wrapped.toFixed(1));
}

export function computePointerRotationDeg(
  centerX: number,
  centerY: number,
  pointerX: number,
  pointerY: number,
  handleOffsetDeg = 90
): number {
  const dx = pointerX - centerX;
  const dy = pointerY - centerY;
  if (Math.hypot(dx, dy) < 1) return 0;
  const rad = Math.atan2(dy, dx);
  const rawDeg = (rad * 180) / Math.PI + handleOffsetDeg;
  return normalizeFullRotationDeg(rawDeg);
}

export function updateAlbumPhotoMeta(
  photos: AlbumPhoto[],
  photoId: string,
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
): AlbumPhoto[] {
  return photos.map((p) => {
    if (p.id !== photoId) return p;
    const next = { ...p, ...patch };
    if (patch.rotationDeg !== undefined) {
      next.rotationDeg = normalizeFullRotationDeg(patch.rotationDeg);
    }
    if (patch.pageX !== undefined || patch.pageY !== undefined) {
      const clamped = clampNormalizedPosition(
        next.pageX ?? 4,
        next.pageY ?? 5,
        74,
        74
      );
      next.pageX = clamped.xPct;
      next.pageY = clamped.yPct;
    }
    return next;
  });
}

export function computePageTurnProgress(
  dragDeltaX: number,
  pageSpanPx: number,
  direction: 'next' | 'prev'
): number {
  const safeSpan = Math.max(80, pageSpanPx);
  const raw =
    direction === 'next' ? -dragDeltaX / safeSpan : dragDeltaX / safeSpan;
  if (!Number.isFinite(raw)) return 0;
  return Number(Math.min(1, Math.max(0, raw)).toFixed(4));
}

export function shouldCommitPageTurn(
  progress: number,
  velocityXPxPerMs: number,
  direction: 'next' | 'prev'
): boolean {
  if (progress >= 0.3) return true;
  if (direction === 'next' && velocityXPxPerMs <= -0.42 && progress >= 0.08) {
    return true;
  }
  if (direction === 'prev' && velocityXPxPerMs >= 0.42 && progress >= 0.08) {
    return true;
  }
  return false;
}

export function computePageFlipAngleDeg(
  direction: 'next' | 'prev',
  progress: number
): number {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const angle = direction === 'next' ? -clamped * 180 : clamped * 180;
  return Number(angle.toFixed(2));
}

export function computePageFlipDurationMs(
  startProgress: number,
  endProgress: number
): number {
  const distance = Math.abs(endProgress - startProgress);
  return Math.max(220, Math.min(720, Math.round(distance * 640)));
}

export function getEmptyPageDecor(pageIndex: number): AlbumPageDecor {
  return {
    pageIndex,
    notes: [],
    strokes: [],
    stickers: [],
    paperStyle: 'dot_cream',
  };
}

export function addAlbumPageNote(
  pages: AlbumPagesMap,
  pageIndex: number,
  input: {
    id?: string;
    text?: string;
    xPct?: number;
    yPct?: number;
    color?: string;
    variant?: AlbumNoteVariant;
  } = {}
): { pages: AlbumPagesMap; note: AlbumPageNote } {
  const existing = pages[pageIndex] ?? getEmptyPageDecor(pageIndex);
  const clamped = clampNormalizedPosition(
    input.xPct ?? 14,
    input.yPct ?? 18,
    72,
    80
  );
  const maxNoteZ = existing.notes.reduce((m, n) => Math.max(m, n.zIndex ?? 20), 20);
  const seed = existing.notes.length;
  const variant = input.variant ?? 'sticky';
  const note: AlbumPageNote = {
    id:
      input.id ??
      `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    text: input.text ?? '',
    xPct: clamped.xPct,
    yPct: clamped.yPct,
    color: input.color ?? (variant === 'sticky' ? '#fef08a' : '#11131a'),
    variant,
    rotationDeg: variant === 'sticky' ? Number((((seed % 3) - 1) * 1.4).toFixed(1)) : 0,
    zIndex: maxNoteZ + 1,
  };

  return {
    note,
    pages: {
      ...pages,
      [pageIndex]: {
        ...existing,
        notes: [...existing.notes, note],
      },
    },
  };
}

export function updateAlbumPageNote(
  pages: AlbumPagesMap,
  pageIndex: number,
  noteId: string,
  patch: Partial<
    Pick<
      AlbumPageNote,
      'text' | 'xPct' | 'yPct' | 'color' | 'variant' | 'rotationDeg' | 'zIndex'
    >
  >
): AlbumPagesMap {
  const existing = pages[pageIndex];
  if (!existing) return pages;

  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      notes: existing.notes.map((n) => {
        if (n.id !== noteId) return n;
        const next = { ...n, ...patch };
        if (patch.xPct !== undefined || patch.yPct !== undefined) {
          const clamped = clampNormalizedPosition(next.xPct, next.yPct, 74, 82);
          next.xPct = clamped.xPct;
          next.yPct = clamped.yPct;
        }
        if (patch.rotationDeg !== undefined) {
          next.rotationDeg = normalizeFullRotationDeg(patch.rotationDeg);
        }
        return next;
      }),
    },
  };
}

export function deleteAlbumPageNote(
  pages: AlbumPagesMap,
  pageIndex: number,
  noteId: string
): AlbumPagesMap {
  const existing = pages[pageIndex];
  if (!existing) return pages;
  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      notes: existing.notes.filter((n) => n.id !== noteId),
    },
  };
}

export function appendAlbumPageStroke(
  pages: AlbumPagesMap,
  pageIndex: number,
  stroke: AlbumDoodleStroke
): AlbumPagesMap {
  const cleanPoints = stroke.points.map((pt) => clampNormalizedPoint(pt.x, pt.y));
  if (cleanPoints.length === 0) return pages;
  const existing = pages[pageIndex] ?? getEmptyPageDecor(pageIndex);
  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      strokes: [
        ...existing.strokes,
        {
          ...stroke,
          mode: stroke.mode === 'erase' ? 'erase' : 'draw',
          width: Math.min(36, Math.max(1.5, stroke.width || 4)),
          points: cleanPoints,
        },
      ],
    },
  };
}

export function undoAlbumPageStroke(
  pages: AlbumPagesMap,
  pageIndex: number
): AlbumPagesMap {
  const existing = pages[pageIndex];
  if (!existing || existing.strokes.length === 0) return pages;
  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      strokes: existing.strokes.slice(0, -1),
    },
  };
}

export function clearAlbumPageStrokes(
  pages: AlbumPagesMap,
  pageIndex: number
): AlbumPagesMap {
  const existing = pages[pageIndex];
  if (!existing || existing.strokes.length === 0) return pages;
  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      strokes: [],
    },
  };
}

export function setAlbumPagePaperStyle(
  pages: AlbumPagesMap,
  pageIndex: number,
  paperStyle: AlbumPaperStyle
): AlbumPagesMap {
  const existing = pages[pageIndex] ?? getEmptyPageDecor(pageIndex);
  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      paperStyle,
    },
  };
}

export function normalizeEmojiStickerText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '✨';
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const SegmenterCtor = (
        Intl as unknown as {
          Segmenter: new (
            locale?: string,
            options?: { granularity: 'grapheme' }
          ) => { segment: (input: string) => Iterable<{ segment: string }> };
        }
      ).Segmenter;
      const seg = new SegmenterCtor(undefined, { granularity: 'grapheme' });
      for (const item of seg.segment(trimmed)) {
        if (item.segment.trim()) {
          return item.segment.slice(0, 12);
        }
      }
    } catch {
      // Fallback below
    }
  }
  return Array.from(trimmed).slice(0, 2).join('') || '✨';
}

export function clampStickerScale(scale?: number): number {
  const safe = typeof scale === 'number' && Number.isFinite(scale) ? scale : 1;
  return Number(Math.min(1.85, Math.max(0.65, safe)).toFixed(2));
}

export function addAlbumPageSticker(
  pages: AlbumPagesMap,
  pageIndex: number,
  input: {
    id?: string;
    stickerId: AlbumSheetStickerId;
    emoji?: string;
    scale?: number;
    xPct?: number;
    yPct?: number;
    rotationDeg?: number;
  }
): { pages: AlbumPagesMap; sticker: AlbumPageSticker } {
  const existing = pages[pageIndex] ?? getEmptyPageDecor(pageIndex);
  const currentStickers = existing.stickers ?? [];
  const clamped = clampNormalizedPosition(
    input.xPct ?? 24,
    input.yPct ?? 24,
    82,
    86
  );
  const maxZ = currentStickers.reduce((m, s) => Math.max(m, s.zIndex ?? 28), 28);
  const seed = currentStickers.length;
  const sticker: AlbumPageSticker = {
    id:
      input.id ??
      `stk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    stickerId: input.stickerId,
    ...(input.stickerId === 'emoji'
      ? { emoji: normalizeEmojiStickerText(input.emoji ?? '✨') }
      : {}),
    scale: clampStickerScale(input.scale),
    xPct: clamped.xPct,
    yPct: clamped.yPct,
    rotationDeg:
      input.rotationDeg ?? Number((((seed % 5) - 2) * 3.5).toFixed(1)),
    zIndex: maxZ + 1,
  };

  return {
    sticker,
    pages: {
      ...pages,
      [pageIndex]: {
        ...existing,
        stickers: [...currentStickers, sticker],
      },
    },
  };
}

export function updateAlbumPageSticker(
  pages: AlbumPagesMap,
  pageIndex: number,
  stickerRecordId: string,
  patch: Partial<
    Pick<AlbumPageSticker, 'xPct' | 'yPct' | 'rotationDeg' | 'scale' | 'zIndex'>
  >
): AlbumPagesMap {
  const existing = pages[pageIndex];
  if (!existing || !existing.stickers) return pages;

  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      stickers: existing.stickers.map((s) => {
        if (s.id !== stickerRecordId) return s;
        const next = { ...s, ...patch };
        if (patch.xPct !== undefined || patch.yPct !== undefined) {
          const clamped = clampNormalizedPosition(next.xPct, next.yPct, 84, 88);
          next.xPct = clamped.xPct;
          next.yPct = clamped.yPct;
        }
        if (patch.scale !== undefined) {
          next.scale = clampStickerScale(patch.scale);
        }
        if (patch.rotationDeg !== undefined) {
          next.rotationDeg = normalizeFullRotationDeg(patch.rotationDeg);
        }
        return next;
      }),
    },
  };
}

export function deleteAlbumPageSticker(
  pages: AlbumPagesMap,
  pageIndex: number,
  stickerRecordId: string
): AlbumPagesMap {
  const existing = pages[pageIndex];
  if (!existing || !existing.stickers) return pages;
  return {
    ...pages,
    [pageIndex]: {
      ...existing,
      stickers: existing.stickers.filter((s) => s.id !== stickerRecordId),
    },
  };
}

export function hasAnyPageContent(pages: AlbumPagesMap): boolean {
  return Object.values(pages).some(
    (page) =>
      page.notes.length > 0 ||
      page.strokes.length > 0 ||
      (page.stickers?.length ?? 0) > 0 ||
      (page.paperStyle !== undefined && page.paperStyle !== 'dot_cream')
  );
}

export function getPhotoPageIndex(photo: AlbumPhoto, arrayIndex: number): number {
  if (
    typeof photo.pageIndex === 'number' &&
    Number.isInteger(photo.pageIndex) &&
    photo.pageIndex >= 0
  ) {
    return photo.pageIndex;
  }
  return Math.floor(Math.max(0, arrayIndex) / 2);
}

export interface CopiedAlbumPageSnapshot {
  sourcePageIndex: number;
  decor: AlbumPageDecor;
  photos: AlbumPhoto[];
}

function cloneDecorForPage(
  sourceDecor: AlbumPageDecor,
  targetPageIndex: number,
  uidPrefix: string
): AlbumPageDecor {
  return {
    pageIndex: targetPageIndex,
    paperStyle: sourceDecor.paperStyle ?? 'dot_cream',
    notes: sourceDecor.notes.map((n, idx) => ({
      ...n,
      id: `${uidPrefix}_note_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    })),
    strokes: sourceDecor.strokes.map((s, idx) => ({
      ...s,
      id: `${uidPrefix}_stk_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      points: s.points.map((pt) => ({ ...pt })),
    })),
    stickers: (sourceDecor.stickers ?? []).map((st, idx) => ({
      ...st,
      id: `${uidPrefix}_em_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    })),
  };
}

export function createCopiedAlbumPageSnapshot(
  pages: AlbumPagesMap,
  photos: AlbumPhoto[],
  sourcePageIndex: number
): CopiedAlbumPageSnapshot {
  const safeIndex = Math.max(0, Math.floor(sourcePageIndex));
  const rawDecor = pages[safeIndex] ?? getEmptyPageDecor(safeIndex);
  const pagePhotos = photos
    .filter((photo, idx) => getPhotoPageIndex(photo, idx) === safeIndex)
    .map((photo) => ({ ...photo, pageIndex: safeIndex }));

  return {
    sourcePageIndex: safeIndex,
    decor: cloneDecorForPage(rawDecor, safeIndex, `copy_${Date.now()}`),
    photos: pagePhotos,
  };
}

export function pasteAlbumPageSnapshot(
  pages: AlbumPagesMap,
  photos: AlbumPhoto[],
  snapshot: CopiedAlbumPageSnapshot,
  targetPageIndex: number
): { pages: AlbumPagesMap; photos: AlbumPhoto[] } {
  const safeTarget = Math.max(0, Math.floor(targetPageIndex));
  const stamp = `paste_${Date.now()}`;

  const clonedDecor = cloneDecorForPage(snapshot.decor, safeTarget, stamp);
  const nextPages: AlbumPagesMap = {
    ...pages,
    [safeTarget]: clonedDecor,
  };

  // Pin resolved pageIndex on kept photos so removing target page photos never shifts legacy slots
  const keptPhotos: AlbumPhoto[] = [];
  photos.forEach((photo, idx) => {
    const resolvedIdx = getPhotoPageIndex(photo, idx);
    if (resolvedIdx !== safeTarget) {
      keptPhotos.push({ ...photo, pageIndex: resolvedIdx });
    }
  });

  const pastedPhotos: AlbumPhoto[] = snapshot.photos.map((photo, idx) => ({
    ...photo,
    id: `${stamp}_photo_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    pageIndex: safeTarget,
  }));

  return {
    pages: nextPages,
    photos: [...keptPhotos, ...pastedPhotos],
  };
}

export interface AlbumExportBundle {
  version: 1;
  exportedAt: string;
  photos: AlbumPhoto[];
  pages: AlbumPagesMap;
}

function isDecorWorthExporting(decor?: AlbumPageDecor): boolean {
  if (!decor) return false;
  return (
    decor.notes.length > 0 ||
    decor.strokes.length > 0 ||
    (decor.stickers?.length ?? 0) > 0 ||
    (decor.paperStyle !== undefined && decor.paperStyle !== 'dot_cream')
  );
}

export function createAlbumExportBundle(
  pages: AlbumPagesMap,
  photos: AlbumPhoto[]
): AlbumExportBundle {
  const cleanPages: AlbumPagesMap = {};
  const sortedIndices = Object.keys(pages)
    .map(Number)
    .filter((idx) => Number.isInteger(idx) && idx >= 0)
    .sort((a, b) => a - b);

  for (const idx of sortedIndices) {
    const decor = pages[idx];
    if (!isDecorWorthExporting(decor)) continue;
    cleanPages[idx] = {
      pageIndex: idx,
      paperStyle: decor.paperStyle ?? 'dot_cream',
      notes: decor.notes.map((n) => ({ ...n })),
      strokes: decor.strokes.map((s) => ({
        ...s,
        points: s.points.map((pt) => ({ ...pt })),
      })),
      stickers: (decor.stickers ?? []).map((st) => ({ ...st })),
    };
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    photos: photos.map((p) => ({ ...p })),
    pages: cleanPages,
  };
}

export function serializeAlbumExportBundle(
  pages: AlbumPagesMap,
  photos: AlbumPhoto[]
): string {
  return JSON.stringify(createAlbumExportBundle(pages, photos), null, 2);
}

export function parseAlbumExportBundle(rawJson: string): {
  pages: AlbumPagesMap;
  photos: AlbumPhoto[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid album export bundle.');
  }

  const candidate = parsed as Partial<AlbumExportBundle>;
  if (!Array.isArray(candidate.photos) && (!candidate.pages || typeof candidate.pages !== 'object')) {
    throw new Error('File does not contain album pages or photos.');
  }

  const parsedPages: AlbumPagesMap = {};
  if (candidate.pages && typeof candidate.pages === 'object') {
    for (const [k, rawPage] of Object.entries(candidate.pages)) {
      const idx = Number(k);
      if (!Number.isInteger(idx) || idx < 0 || !rawPage || typeof rawPage !== 'object') {
        continue;
      }
      const p = rawPage as Partial<AlbumPageDecor>;
      parsedPages[idx] = {
        pageIndex: idx,
        paperStyle: p.paperStyle ?? 'dot_cream',
        notes: Array.isArray(p.notes) ? p.notes : [],
        strokes: Array.isArray(p.strokes) ? p.strokes : [],
        stickers: Array.isArray(p.stickers) ? p.stickers : [],
      };
    }
  }

  const parsedPhotos: AlbumPhoto[] = Array.isArray(candidate.photos)
    ? candidate.photos.filter(
        (item): item is AlbumPhoto =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.imageDataUrl === 'string'
      )
    : [];

  return {
    pages: parsedPages,
    photos: parsedPhotos,
  };
}

function openAlbumDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(PAGES_STORE_NAME)) {
          db.createObjectStore(PAGES_STORE_NAME, { keyPath: 'pageIndex' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function loadFromLocalStorage(): AlbumPhoto[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(LOCAL_BACKUP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AlbumPhoto =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.imageDataUrl === 'string'
    );
  } catch {
    return [];
  }
}

function saveToLocalStorage(photos: AlbumPhoto[]): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(photos));
  } catch {
    // Expected when large real photos exceed localStorage 5MB quota; IndexedDB handles full set
  }
}

function loadPagesFromLocalStorage(): AlbumPagesMap {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(LOCAL_PAGES_BACKUP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const map: AlbumPagesMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      const idx = Number(key);
      if (!Number.isInteger(idx) || idx < 0 || !val || typeof val !== 'object') continue;
      const item = val as Partial<AlbumPageDecor>;
      map[idx] = {
        pageIndex: idx,
        notes: Array.isArray(item.notes) ? item.notes : [],
        strokes: Array.isArray(item.strokes) ? item.strokes : [],
        stickers: Array.isArray(item.stickers) ? item.stickers : [],
        paperStyle: item.paperStyle ?? 'dot_cream',
      };
    }
    return map;
  } catch {
    return {};
  }
}

function savePagesToLocalStorage(pages: AlbumPagesMap): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_PAGES_BACKUP_KEY, JSON.stringify(pages));
  } catch {
    // Ignore quota failure; IndexedDB remains authoritative
  }
}

export async function loadAlbumPhotos(): Promise<AlbumPhoto[]> {
  const db = await openAlbumDb();
  if (!db) {
    return sortAlbumPhotos(loadFromLocalStorage());
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const result = Array.isArray(req.result) ? (req.result as AlbumPhoto[]) : [];
        if (result.length === 0) {
          const fallback = loadFromLocalStorage();
          resolve(sortAlbumPhotos(fallback));
          return;
        }
        resolve(sortAlbumPhotos(result));
      };
      req.onerror = () => resolve(sortAlbumPhotos(loadFromLocalStorage()));
    } catch {
      resolve(sortAlbumPhotos(loadFromLocalStorage()));
    }
  });
}

export async function saveAlbumPhotos(photos: AlbumPhoto[]): Promise<void> {
  saveToLocalStorage(photos);
  const db = await openAlbumDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const photo of photos) {
        store.put(photo);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadAlbumPages(): Promise<AlbumPagesMap> {
  const db = await openAlbumDb();
  if (!db || !db.objectStoreNames.contains(PAGES_STORE_NAME)) {
    return loadPagesFromLocalStorage();
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PAGES_STORE_NAME, 'readonly');
      const store = tx.objectStore(PAGES_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as AlbumPageDecor[]) : [];
        if (rows.length === 0) {
          resolve(loadPagesFromLocalStorage());
          return;
        }
        const map: AlbumPagesMap = {};
        for (const row of rows) {
          if (typeof row?.pageIndex === 'number') {
            map[row.pageIndex] = {
              pageIndex: row.pageIndex,
              notes: Array.isArray(row.notes) ? row.notes : [],
              strokes: Array.isArray(row.strokes) ? row.strokes : [],
              stickers: Array.isArray(row.stickers) ? row.stickers : [],
              paperStyle: row.paperStyle ?? 'dot_cream',
            };
          }
        }
        resolve(map);
      };
      req.onerror = () => resolve(loadPagesFromLocalStorage());
    } catch {
      resolve(loadPagesFromLocalStorage());
    }
  });
}

export async function saveAlbumPages(pages: AlbumPagesMap): Promise<void> {
  savePagesToLocalStorage(pages);
  const db = await openAlbumDb();
  if (!db || !db.objectStoreNames.contains(PAGES_STORE_NAME)) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(PAGES_STORE_NAME, 'readwrite');
      const store = tx.objectStore(PAGES_STORE_NAME);
      store.clear();
      for (const page of Object.values(pages)) {
        store.put(page);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function compressRealPhotoFile(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') return rawUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1080;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve(rawUrl);
      }
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export function renderPhotoboothPolaroidImage(
  preset: PhotoboothPreset,
  portraitImg: HTMLImageElement | null
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Rich two-tone diagonal backdrop
  const grad = ctx.createLinearGradient(0, 0, 640, 640);
  grad.addColorStop(0, preset.backdropHexA);
  grad.addColorStop(1, preset.backdropHexB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 640);

  // Subtle Persona/JoJo diagonal speed stripe
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.translate(320, 320);
  ctx.rotate(-0.22);
  ctx.fillRect(-420, -90, 840, 180);
  ctx.restore();

  // Golden border frame inside photo
  ctx.strokeStyle = preset.accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 600, 600);

  // Draw center character/cake portrait cleanly cropped (cover fit)
  if (portraitImg && portraitImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(68, 56, 504, 438, 12);
    ctx.clip();

    const iw = portraitImg.naturalWidth;
    const ih = portraitImg.naturalHeight;
    const scale = Math.max(504 / iw, 438 / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(portraitImg, 68 + (504 - dw) / 2, 56 + (438 - dh) / 2, dw, dh);
    ctx.restore();

    ctx.strokeStyle = '#f8f6f0';
    ctx.lineWidth = 4;
    ctx.strokeRect(68, 56, 504, 438);
  } else {
    // Festive illustrated geometric cake emblem fallback
    ctx.fillStyle = '#0e1016';
    ctx.fillRect(68, 56, 504, 438);
    ctx.fillStyle = preset.accentHex;
    ctx.beginPath();
    ctx.arc(320, 260, 110, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom Polaroid plaque banner
  ctx.fillStyle = '#0e1016';
  ctx.fillRect(48, 514, 544, 72);
  ctx.strokeStyle = preset.accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 514, 544, 72);

  ctx.fillStyle = preset.accentHex;
  ctx.font = 'bold 26px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(preset.badgeText, 320, 559);

  return canvas.toDataURL('image/jpeg', 0.9);
}
