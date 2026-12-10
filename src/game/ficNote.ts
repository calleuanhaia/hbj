import {
  addAlbumPageNote,
  addAlbumPageSticker,
  AlbumDoodleStroke,
  AlbumNoteVariant,
  AlbumPageDecor,
  AlbumPageNote,
  AlbumPagesMap,
  AlbumPageSticker,
  AlbumPaperStyle,
  AlbumSheetStickerId,
  appendAlbumPageStroke,
  clearAlbumPageStrokes,
  CopiedAlbumPageSnapshot,
  deleteAlbumPageNote,
  deleteAlbumPageSticker,
  getEmptyPageDecor,
  pasteAlbumPageSnapshot,
  setAlbumPagePaperStyle,
  undoAlbumPageStroke,
  updateAlbumPageNote,
  updateAlbumPageSticker,
} from './albumStorage';
import { EndingId, SocialStats } from './types';

export interface FicNoteRule {
  number: number;
  text: string;
}

export interface FicNoteEntry {
  id: string;
  wish: string;
  pageIndex?: number;
  canonTitle: string;
  fanficText: string;
  realityEffect: string;
  crossoverTag: string;
  statBoost: Partial<Pick<SocialStats, 'charm' | 'guts' | 'knowledge'>>;
  createdAt: string;
}

export const FIC_NOTE_RULES: FicNoteRule[] = [
  {
    number: 1,
    text: 'Write anything you wish inside these notebook pages, and scribble or draw freely across as many pages as you like.',
  },
  {
    number: 2,
    text: 'Have fun.',
  },
  {
    number: 3,
    text: 'Happy Birthday, Julia.',
  },
];

const STORAGE_KEY = 'larpersona_fic_note_entries_v1';
const PAGES_STORAGE_KEY = 'larpersona_fic_note_pages_v1';

export function isFicNoteUnlocked(unlockedEndings: EndingId[]): boolean {
  return unlockedEndings.length > 0;
}

export function createFicNoteEntry(
  rawWish: string,
  pageIndex = 1
): FicNoteEntry {
  const wish = rawWish.trim().slice(0, 600);
  const safePageIndex =
    typeof pageIndex === 'number' && Number.isFinite(pageIndex)
      ? Math.max(0, Math.floor(pageIndex))
      : 1;

  return {
    id: `fic_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    wish,
    pageIndex: safePageIndex,
    canonTitle: '',
    fanficText: wish,
    realityEffect: '',
    crossoverTag: '',
    statBoost: {},
    createdAt: new Date().toISOString(),
  };
}

export function getFicNoteEntryPageIndex(entry: FicNoteEntry): number {
  if (
    typeof entry.pageIndex === 'number' &&
    Number.isFinite(entry.pageIndex) &&
    entry.pageIndex >= 0
  ) {
    return Math.floor(entry.pageIndex);
  }
  return 1;
}

export function loadFicNoteEntries(): FicNoteEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is FicNoteEntry =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.wish === 'string'
      )
      .map((entry) => ({
        ...entry,
        pageIndex: getFicNoteEntryPageIndex(entry),
        canonTitle: '',
        fanficText: entry.wish,
        realityEffect: '',
        crossoverTag: '',
        statBoost: {},
      }));
  } catch {
    return [];
  }
}

export function saveFicNoteEntries(entries: FicNoteEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function appendFicNoteEntry(
  entries: FicNoteEntry[],
  wishText: string,
  pageIndex = 1
): { entries: FicNoteEntry[]; created: FicNoteEntry | null } {
  const trimmed = wishText.trim();
  if (!trimmed) {
    return { entries, created: null };
  }
  const created = createFicNoteEntry(trimmed, pageIndex);
  const next = [...entries, created].slice(-120);
  saveFicNoteEntries(next);
  return { entries: next, created };
}

export function updateFicNoteEntryText(
  entries: FicNoteEntry[],
  id: string,
  nextText: string
): FicNoteEntry[] {
  const trimmed = nextText.slice(0, 600);
  const next = entries.map((item) =>
    item.id === id
      ? {
          ...item,
          wish: trimmed,
          fanficText: trimmed,
        }
      : item
  );
  saveFicNoteEntries(next);
  return next;
}

export function removeFicNoteEntry(
  entries: FicNoteEntry[],
  id: string
): FicNoteEntry[] {
  const next = entries.filter((item) => item.id !== id);
  saveFicNoteEntries(next);
  return next;
}

export function applyFicNoteBonusesToStats(
  baseStats: SocialStats,
  _entries: FicNoteEntry[]
): SocialStats {
  // Fic Note is purely an extra post-game creative feature and never alters gameplay stats.
  return baseStats;
}

export function getFicNoteDefaultPaperStyle(pageIndex: number): AlbumPaperStyle {
  return pageIndex === 0 ? 'crimson_velvet' : 'lined_diary';
}

export function getFicNotePageDecor(
  pages: AlbumPagesMap,
  pageIndex: number
): AlbumPageDecor {
  const existing = pages[pageIndex];
  if (existing) {
    return {
      ...existing,
      paperStyle: existing.paperStyle ?? getFicNoteDefaultPaperStyle(pageIndex),
    };
  }
  return {
    ...getEmptyPageDecor(pageIndex),
    paperStyle: getFicNoteDefaultPaperStyle(pageIndex),
  };
}

export function loadFicNotePages(): AlbumPagesMap {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(PAGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AlbumPagesMap;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: AlbumPagesMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      const idx = Number(key);
      if (!Number.isInteger(idx) || idx < 0 || !val || typeof val !== 'object') {
        continue;
      }
      clean[idx] = {
        pageIndex: idx,
        notes: Array.isArray(val.notes) ? val.notes : [],
        strokes: Array.isArray(val.strokes) ? val.strokes : [],
        stickers: Array.isArray(val.stickers) ? val.stickers : [],
        paperStyle: val.paperStyle ?? getFicNoteDefaultPaperStyle(idx),
      };
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveFicNotePages(pages: AlbumPagesMap): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PAGES_STORAGE_KEY, JSON.stringify(pages));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function addFicNotePageNote(
  pages: AlbumPagesMap,
  pageIndex: number,
  input: {
    text?: string;
    xPct?: number;
    yPct?: number;
    color?: string;
    variant?: AlbumNoteVariant;
  }
): { pages: AlbumPagesMap; note: AlbumPageNote } {
  const res = addAlbumPageNote(pages, pageIndex, input);
  saveFicNotePages(res.pages);
  return res;
}

export function updateFicNotePageNote(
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
  const next = updateAlbumPageNote(pages, pageIndex, noteId, patch);
  saveFicNotePages(next);
  return next;
}

export function deleteFicNotePageNote(
  pages: AlbumPagesMap,
  pageIndex: number,
  noteId: string
): AlbumPagesMap {
  const next = deleteAlbumPageNote(pages, pageIndex, noteId);
  saveFicNotePages(next);
  return next;
}

export function appendFicNotePageStroke(
  pages: AlbumPagesMap,
  pageIndex: number,
  stroke: AlbumDoodleStroke
): AlbumPagesMap {
  const next = appendAlbumPageStroke(pages, pageIndex, stroke);
  saveFicNotePages(next);
  return next;
}

export function undoFicNotePageStroke(
  pages: AlbumPagesMap,
  pageIndex: number
): AlbumPagesMap {
  const next = undoAlbumPageStroke(pages, pageIndex);
  saveFicNotePages(next);
  return next;
}

export function clearFicNotePageStrokes(
  pages: AlbumPagesMap,
  pageIndex: number
): AlbumPagesMap {
  const next = clearAlbumPageStrokes(pages, pageIndex);
  saveFicNotePages(next);
  return next;
}

export function setFicNotePagePaperStyle(
  pages: AlbumPagesMap,
  pageIndex: number,
  paperStyle: AlbumPaperStyle
): AlbumPagesMap {
  const next = setAlbumPagePaperStyle(pages, pageIndex, paperStyle);
  saveFicNotePages(next);
  return next;
}

export function addFicNotePageSticker(
  pages: AlbumPagesMap,
  pageIndex: number,
  input: {
    stickerId: AlbumSheetStickerId;
    emoji?: string;
    scale?: number;
    xPct?: number;
    yPct?: number;
  }
): { pages: AlbumPagesMap; sticker: AlbumPageSticker } {
  const res = addAlbumPageSticker(pages, pageIndex, input);
  saveFicNotePages(res.pages);
  return res;
}

export function updateFicNotePageSticker(
  pages: AlbumPagesMap,
  pageIndex: number,
  stickerRecordId: string,
  patch: Partial<
    Pick<AlbumPageSticker, 'xPct' | 'yPct' | 'rotationDeg' | 'scale' | 'zIndex'>
  >
): AlbumPagesMap {
  const next = updateAlbumPageSticker(pages, pageIndex, stickerRecordId, patch);
  saveFicNotePages(next);
  return next;
}

export function deleteFicNotePageSticker(
  pages: AlbumPagesMap,
  pageIndex: number,
  stickerRecordId: string
): AlbumPagesMap {
  const next = deleteAlbumPageSticker(pages, pageIndex, stickerRecordId);
  saveFicNotePages(next);
  return next;
}

export function pasteFicNotePageSnapshot(
  pages: AlbumPagesMap,
  snapshot: CopiedAlbumPageSnapshot,
  targetPageIndex: number
): AlbumPagesMap {
  const res = pasteAlbumPageSnapshot(pages, [], snapshot, targetPageIndex);
  saveFicNotePages(res.pages);
  return res.pages;
}

export function serializeFicNoteExportBundle(
  pages: AlbumPagesMap,
  entries: FicNoteEntry[]
): string {
  return JSON.stringify(
    {
      format: 'larpersona_fic_note_bundle_v1',
      exportedAt: new Date().toISOString(),
      pages,
      entries,
    },
    null,
    2
  );
}

export function parseFicNoteExportBundle(
  rawJson: string
): { pages: AlbumPagesMap; entries: FicNoteEntry[] } | null {
  try {
    const parsed = JSON.parse(rawJson) as {
      format?: string;
      pages?: AlbumPagesMap;
      entries?: FicNoteEntry[];
    };
    if (!parsed || typeof parsed !== 'object') return null;
    if (
      parsed.format &&
      parsed.format !== 'larpersona_fic_note_bundle_v1'
    ) {
      return null;
    }

    const cleanPages: AlbumPagesMap = {};
    if (parsed.pages && typeof parsed.pages === 'object') {
      for (const [key, val] of Object.entries(parsed.pages)) {
        const idx = Number(key);
        if (!Number.isInteger(idx) || idx < 0 || !val || typeof val !== 'object') {
          continue;
        }
        cleanPages[idx] = {
          pageIndex: idx,
          notes: Array.isArray(val.notes) ? val.notes : [],
          strokes: Array.isArray(val.strokes) ? val.strokes : [],
          stickers: Array.isArray(val.stickers) ? val.stickers : [],
          paperStyle: val.paperStyle ?? getFicNoteDefaultPaperStyle(idx),
        };
      }
    }

    const cleanEntries: FicNoteEntry[] = Array.isArray(parsed.entries)
      ? parsed.entries
          .filter(
            (e): e is FicNoteEntry =>
              Boolean(e) &&
              typeof e.id === 'string' &&
              typeof e.wish === 'string'
          )
          .map((e) => ({
            ...e,
            pageIndex: getFicNoteEntryPageIndex(e),
            canonTitle: '',
            fanficText: e.wish,
            realityEffect: '',
            crossoverTag: '',
            statBoost: {},
          }))
      : [];

    return { pages: cleanPages, entries: cleanEntries };
  } catch {
    return null;
  }
}
