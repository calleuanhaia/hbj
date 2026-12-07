import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAlbumPageNote,
  addAlbumPageSticker,
  AlbumPagesMap,
  appendAlbumPageStroke,
  clampNormalizedPoint,
  clampNormalizedPosition,
  clearAlbumPageStrokes,
  computePageTurnProgress,
  createAlbumPhotoRecord,
  deleteAlbumPageNote,
  deleteAlbumPageSticker,
  getNextAlbumZIndex,
  getResolvedPhotoPosition,
  hasAnyPageContent,
  PHOTOBOOTH_PRESETS,
  setAlbumPagePaperStyle,
  shouldCommitPageTurn,
  sortAlbumPhotos,
  undoAlbumPageStroke,
  updateAlbumPageNote,
  updateAlbumPageSticker,
  updateAlbumPhotoMeta,
} from './albumStorage';

test('Album creates, favorites, edits metadata, and sorts favorites first', () => {
  const p1 = createAlbumPhotoRecord({
    id: 'a1',
    sourceType: 'real_photo',
    imageDataUrl: 'data:image/jpeg;base64,AAA',
    title: 'Real Party Snapshot',
    caption: 'Best night ever',
    dateLabel: 'Chapter 20',
    frameTheme: 'classic_cream',
    sticker: 'cake',
    favorite: false,
    createdAt: '2026-12-01T10:00:00.000Z',
  });
  const p2 = createAlbumPhotoRecord({
    id: 'a2',
    sourceType: 'game_polaroid',
    imageDataUrl: 'data:image/jpeg;base64,BBB',
    title: 'House Selfie',
    caption: 'Not Lupus',
    dateLabel: 'Clinic Day',
    frameTheme: 'jojo_gold',
    sticker: 'star',
    favorite: false,
    createdAt: '2026-12-02T10:00:00.000Z',
  });

  let list = sortAlbumPhotos([p1, p2]);
  assert.equal(list[0].id, 'a2'); // newest first

  list = updateAlbumPhotoMeta(list, 'a1', {
    favorite: true,
    caption: 'Updated favorite real-life photo!',
    rotationDeg: 25,
    tapeColor: 'crimson',
  });
  const resorted = sortAlbumPhotos(list);
  assert.equal(resorted[0].id, 'a1');
  assert.equal(resorted[0].caption, 'Updated favorite real-life photo!');
  assert.equal(resorted[0].rotationDeg, 18); // clamped max tilt
  assert.equal(resorted[0].tapeColor, 'crimson');
  assert.ok(PHOTOBOOTH_PRESETS.length >= 4);
});

test('Album clamps photo coordinates strictly inside page sheet and bumps zIndex', () => {
  const p1 = createAlbumPhotoRecord({
    id: 'p1',
    sourceType: 'game_polaroid',
    imageDataUrl: 'data:image/jpeg;base64,AAA',
    title: 'First',
    caption: '',
    dateLabel: 'Today',
    frameTheme: 'classic_cream',
    sticker: 'none',
    favorite: false,
  });
  const slot0 = getResolvedPhotoPosition(p1, 0);
  const slot1 = getResolvedPhotoPosition(p1, 1);
  assert.notEqual(slot0.pageX, slot1.pageX);

  const clamped = clampNormalizedPosition(-25, 140, 56, 62);
  assert.equal(clamped.xPct, 0);
  assert.equal(clamped.yPct, 62);

  const nextZ = getNextAlbumZIndex([p1]);
  const updated = updateAlbumPhotoMeta([p1], 'p1', {
    pageX: 120,
    pageY: -10,
    zIndex: nextZ,
  });
  assert.equal(updated[0].pageX, 66);
  assert.equal(updated[0].pageY, 0);
  assert.equal(updated[0].zIndex, 11);
});

test('Album manages freeform page notes and doodle strokes bounded to sheet', () => {
  let pages: AlbumPagesMap = {};
  assert.equal(hasAnyPageContent(pages), false);

  const added = addAlbumPageNote(pages, 0, {
    id: 'n1',
    text: 'Happy 20th Julia!',
    xPct: -12,
    yPct: 120,
    variant: 'sticky',
  });
  pages = added.pages;
  assert.equal(added.note.xPct, 0);
  assert.equal(added.note.yPct, 80);
  assert.equal(hasAnyPageContent(pages), true);

  pages = updateAlbumPageNote(pages, 0, 'n1', {
    text: 'Edited Note Inside Page',
    xPct: 35,
    yPct: 42,
  });
  assert.equal(pages[0].notes[0].text, 'Edited Note Inside Page');
  assert.equal(pages[0].notes[0].xPct, 35);

  const pt = clampNormalizedPoint(1.5, -0.3);
  assert.deepEqual(pt, { x: 1, y: 0 });

  pages = appendAlbumPageStroke(pages, 1, {
    id: 's1',
    color: '#e11d48',
    width: 5,
    points: [
      { x: -0.2, y: 0.25 },
      { x: 1.4, y: 0.75 },
    ],
  });
  assert.equal(pages[1].strokes.length, 1);
  assert.deepEqual(pages[1].strokes[0].points, [
    { x: 0, y: 0.25 },
    { x: 1, y: 0.75 },
  ]);

  pages = undoAlbumPageStroke(pages, 1);
  assert.equal(pages[1].strokes.length, 0);

  pages = appendAlbumPageStroke(pages, 1, {
    id: 's2',
    color: '#11131a',
    width: 4,
    points: [{ x: 0.2, y: 0.3 }],
  });
  pages = clearAlbumPageStrokes(pages, 1);
  assert.equal(pages[1].strokes.length, 0);

  pages = deleteAlbumPageNote(pages, 0, 'n1');
  assert.equal(pages[0].notes.length, 0);
  assert.equal(hasAnyPageContent(pages), false);
});

test('Album supports 3D page-turn progress math, paper themes, and bounded page stickers', () => {
  assert.equal(computePageTurnProgress(-200, 400, 'next'), 0.5);
  assert.equal(computePageTurnProgress(200, 400, 'next'), 0);
  assert.equal(computePageTurnProgress(500, 400, 'prev'), 1);

  assert.equal(shouldCommitPageTurn(0.35, 0, 'next'), true);
  assert.equal(shouldCommitPageTurn(0.15, -0.6, 'next'), true);
  assert.equal(shouldCommitPageTurn(0.15, 0, 'next'), false);
  assert.equal(shouldCommitPageTurn(0.12, 0.55, 'prev'), true);

  let pages: AlbumPagesMap = {};
  pages = setAlbumPagePaperStyle(pages, 0, 'lined_diary');
  assert.equal(pages[0].paperStyle, 'lined_diary');
  assert.equal(hasAnyPageContent(pages), true);

  const stk = addAlbumPageSticker(pages, 1, {
    id: 'stk1',
    stickerId: 'joestar_star',
    xPct: 95,
    yPct: -5,
  });
  pages = stk.pages;
  assert.equal(stk.sticker.xPct, 80);
  assert.equal(stk.sticker.yPct, 0);

  pages = updateAlbumPageSticker(pages, 1, 'stk1', { xPct: 45, yPct: 50 });
  assert.equal(pages[1].stickers?.[0].xPct, 45);

  pages = deleteAlbumPageSticker(pages, 1, 'stk1');
  assert.equal(pages[1].stickers?.length, 0);
});
