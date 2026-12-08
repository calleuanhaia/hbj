import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAlbumPageNote,
  addAlbumPageSticker,
  AlbumPagesMap,
  appendAlbumPageStroke,
  CAMERA_TIMER_PRESETS,
  clampCameraTimerSeconds,
  clampNormalizedPoint,
  clampNormalizedPosition,
  clampStickerScale,
  clearAlbumPageStrokes,
  computePageFlipAngleDeg,
  computePageFlipDurationMs,
  computePageTurnProgress,
  computePointerRotationDeg,
  createAlbumPhotoRecord,
  createCopiedAlbumPageSnapshot,
  deleteAlbumPageNote,
  deleteAlbumPageSticker,
  getNextAlbumZIndex,
  getPhotoPageIndex,
  getResolvedPhotoPosition,
  hasAnyPageContent,
  normalizeEmojiStickerText,
  normalizeFullRotationDeg,
  parseAlbumExportBundle,
  pasteAlbumPageSnapshot,
  PHOTOBOOTH_PRESETS,
  serializeAlbumExportBundle,
  setAlbumPagePaperStyle,
  shouldCommitPageTurn,
  sortAlbumPhotos,
  undoAlbumPageStroke,
  updateAlbumPageNote,
  updateAlbumPageSticker,
  updateAlbumPhotoMeta,
} from './albumStorage';
import {
  BUILTIN_ALBUM_BUNDLE,
  mergeBuiltinAlbumDefaults,
} from './albumBuiltinDefaults';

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
  assert.equal(resorted[0].rotationDeg, 25); // full 360 rotation allowed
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
  assert.equal(updated[0].pageX, 74);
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

  assert.equal(computePageFlipAngleDeg('next', 0), 0);
  assert.equal(computePageFlipAngleDeg('next', 0.5), -90);
  assert.equal(computePageFlipAngleDeg('next', 1), -180);
  assert.equal(computePageFlipAngleDeg('prev', 0.5), 90);
  assert.equal(computePageFlipAngleDeg('prev', 1), 180);
  assert.equal(computePageFlipDurationMs(0, 1), 640);
  assert.equal(computePageFlipDurationMs(0.9, 1), 220);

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
  assert.equal(stk.sticker.xPct, 82);
  assert.equal(stk.sticker.yPct, 0);

  pages = updateAlbumPageSticker(pages, 1, 'stk1', { xPct: 45, yPct: 50 });
  assert.equal(pages[1].stickers?.[0].xPct, 45);

  pages = deleteAlbumPageSticker(pages, 1, 'stk1');
  assert.equal(pages[1].stickers?.length, 0);
});

test('Album supports eraser strokes and scalable custom emoji stickers', () => {
  let pages: AlbumPagesMap = {};
  pages = appendAlbumPageStroke(pages, 0, {
    id: 'draw1',
    color: '#8b5cf6',
    width: 6,
    points: [
      { x: 0.1, y: 0.2 },
      { x: 0.6, y: 0.2 },
    ],
  });
  pages = appendAlbumPageStroke(pages, 0, {
    id: 'erase1',
    color: '#000000',
    width: 24,
    mode: 'erase',
    points: [
      { x: 0.3, y: 0.15 },
      { x: 0.3, y: 0.25 },
    ],
  });
  assert.equal(pages[0].strokes[0].mode, 'draw');
  assert.equal(pages[0].strokes[1].mode, 'erase');
  assert.equal(pages[0].strokes[1].width, 24);

  assert.equal(normalizeEmojiStickerText('  🦋🎉  '), '🦋');
  assert.equal(normalizeEmojiStickerText('   '), '✨');
  assert.equal(clampStickerScale(3.5), 1.85);
  assert.equal(clampStickerScale(0.1), 0.65);

  const emojiStk = addAlbumPageSticker(pages, 0, {
    id: 'em1',
    stickerId: 'emoji',
    emoji: '🦋',
    scale: 1.35,
    xPct: 50,
    yPct: 40,
  });
  pages = emojiStk.pages;
  assert.equal(emojiStk.sticker.stickerId, 'emoji');
  assert.equal(emojiStk.sticker.emoji, '🦋');
  assert.equal(emojiStk.sticker.scale, 1.35);

  pages = updateAlbumPageSticker(pages, 0, 'em1', {
    scale: 2.5,
    rotationDeg: 14,
  });
  assert.equal(pages[0].stickers?.[0].scale, 1.85);
  assert.equal(pages[0].stickers?.[0].rotationDeg, 14);
});

test('Album copies a page (paper, notes, strokes, stickers, photos) and pastes independently onto another page', () => {
  let pages: AlbumPagesMap = {};
  pages = setAlbumPagePaperStyle(pages, 0, 'confetti_party');
  pages = addAlbumPageNote(pages, 0, {
    id: 'orig_note',
    text: 'Happy 20th!',
    xPct: 18,
    yPct: 22,
    color: '#fef08a',
    variant: 'sticky',
  }).pages;
  pages = appendAlbumPageStroke(pages, 0, {
    id: 'orig_stroke',
    color: '#e11d48',
    width: 5,
    points: [
      { x: 0.1, y: 0.1 },
      { x: 0.5, y: 0.4 },
    ],
  });
  pages = addAlbumPageSticker(pages, 0, {
    id: 'orig_stk',
    stickerId: 'emoji',
    emoji: '🎂',
    xPct: 60,
    yPct: 70,
  }).pages;

  const p1 = createAlbumPhotoRecord({
    id: 'photo_page0',
    sourceType: 'real_photo',
    imageDataUrl: 'data:image/jpeg;base64,AAA',
    title: 'Memory P1',
    caption: 'Copied snap',
    dateLabel: 'Day 1',
    frameTheme: 'classic_cream',
    sticker: 'heart',
    favorite: false,
  });
  const p2 = createAlbumPhotoRecord({
    id: 'photo_page1',
    sourceType: 'real_photo',
    imageDataUrl: 'data:image/jpeg;base64,BBB',
    title: 'Memory P2',
    caption: 'Keep separate',
    dateLabel: 'Day 2',
    frameTheme: 'classic_cream',
    sticker: 'none',
    favorite: false,
    pageIndex: 1,
  });
  const initialPhotos = [p1, p2];

  const snapshot = createCopiedAlbumPageSnapshot(pages, initialPhotos, 0);
  assert.equal(snapshot.sourcePageIndex, 0);
  assert.equal(snapshot.photos.length, 1);

  const pasted = pasteAlbumPageSnapshot(pages, initialPhotos, snapshot, 3);
  assert.equal(pasted.pages[3].paperStyle, 'confetti_party');
  assert.equal(pasted.pages[3].notes.length, 1);
  assert.equal(pasted.pages[3].notes[0].text, 'Happy 20th!');
  assert.notEqual(pasted.pages[3].notes[0].id, 'orig_note');
  assert.equal(pasted.pages[3].strokes.length, 1);
  assert.notEqual(pasted.pages[3].strokes[0].id, 'orig_stroke');
  assert.equal(pasted.pages[3].stickers?.length, 1);
  assert.equal(pasted.pages[3].stickers?.[0].emoji, '🎂');

  const p3Photos = pasted.photos.filter(
    (ph, idx) => getPhotoPageIndex(ph, idx) === 3
  );
  assert.equal(p3Photos.length, 1);
  assert.equal(p3Photos[0].title, 'Memory P1');
  assert.notEqual(p3Photos[0].id, 'photo_page0');

  // Legacy photo on page 1 stays on page 1
  const p1Photos = pasted.photos.filter(
    (ph, idx) => getPhotoPageIndex(ph, idx) === 1
  );
  assert.equal(p1Photos.length, 1);
  assert.equal(p1Photos[0].id, 'photo_page1');

  // Editing pasted page does not affect source page 0
  const afterEdit = updateAlbumPageNote(
    pasted.pages,
    3,
    pasted.pages[3].notes[0].id,
    { text: 'Edited copy!' }
  );
  assert.equal(afterEdit[0].notes[0].text, 'Happy 20th!');
  assert.equal(afterEdit[3].notes[0].text, 'Edited copy!');
});

test('Album exports clean JSON bundle and parses it back cleanly', () => {
  let pages: AlbumPagesMap = {};
  pages = setAlbumPagePaperStyle(pages, 1, 'lined_diary');
  pages = addAlbumPageNote(pages, 1, {
    id: 'exp_n1',
    text: 'Keep forever!',
    xPct: 12,
    yPct: 18,
  }).pages;
  // Page 0 untouched (empty default) should be pruned cleanly from export
  pages[0] = {
    pageIndex: 0,
    notes: [],
    strokes: [],
    stickers: [],
    paperStyle: 'dot_cream',
  };

  const photo = createAlbumPhotoRecord({
    id: 'exp_p1',
    sourceType: 'real_photo',
    imageDataUrl: 'data:image/jpeg;base64,ABC',
    title: 'Exported Photo',
    caption: 'Safe',
    dateLabel: '20th',
    frameTheme: 'persona_crimson',
    sticker: 'cake',
    favorite: true,
    pageIndex: 1,
  });

  const json = serializeAlbumExportBundle(pages, [photo]);
  const parsedBundle = parseAlbumExportBundle(json);
  assert.equal(parsedBundle.pages[0], undefined);
  assert.equal(parsedBundle.pages[1].paperStyle, 'lined_diary');
  assert.equal(parsedBundle.pages[1].notes[0].text, 'Keep forever!');
  assert.equal(parsedBundle.photos.length, 1);
  assert.equal(parsedBundle.photos[0].pageIndex, 1);

  assert.throws(() => parseAlbumExportBundle('not-valid-json'), /Invalid JSON/);
  assert.throws(
    () => parseAlbumExportBundle(JSON.stringify({ hello: 'world' })),
    /does not contain/
  );
});

test('Builtin album defaults lock Page 2 and Page 3 permanently while preserving extra user content', () => {
  assert.ok(BUILTIN_ALBUM_BUNDLE.pages[1]);
  assert.ok(BUILTIN_ALBUM_BUNDLE.pages[2]);
  assert.equal(BUILTIN_ALBUM_BUNDLE.pages[1].strokes.length, 62);
  assert.equal(BUILTIN_ALBUM_BUNDLE.pages[2].notes.length, 3);
  assert.equal(BUILTIN_ALBUM_BUNDLE.pages[2].strokes.length, 124);
  assert.equal(
    BUILTIN_ALBUM_BUNDLE.pages[2].strokes.filter((s) => s.mode === 'erase').length,
    3
  );
  assert.equal(BUILTIN_ALBUM_BUNDLE.pages[2].stickers?.length, 4);
  const cakeSticker = BUILTIN_ALBUM_BUNDLE.pages[2].stickers?.find((s) => s.emoji === '🎂');
  assert.ok(cakeSticker);
  assert.equal(cakeSticker.rotationDeg, 19.3);
  assert.equal(cakeSticker.zIndex, 41);
  assert.equal(BUILTIN_ALBUM_BUNDLE.photos.length, 1);
  assert.equal(BUILTIN_ALBUM_BUNDLE.photos[0].id, 'photo_1796755033215_r8oqm');
  assert.equal(BUILTIN_ALBUM_BUNDLE.photos[0].title, 'MEEEEE');
  assert.equal(BUILTIN_ALBUM_BUNDLE.photos[0].pageIndex, 2);

  // Fresh browser (empty storage) immediately receives built-in pages 2 & 3 and built-in photo
  const fresh = mergeBuiltinAlbumDefaults({}, []);
  assert.equal(fresh.pages[1].strokes.length, 62);
  assert.equal(fresh.pages[2].notes[0].text, 'I Hope your day is truly special and wonderful!');
  assert.equal(fresh.pages[2].stickers?.map((s) => s.emoji).join(','), '🫶,🫶,🎂,🎉');
  assert.equal(fresh.photos.length, 1);
  assert.equal(fresh.photos[0].id, 'photo_1796755033215_r8oqm');

  // Adding extra notes/photos on Page 1 & Page 4 keeps both user additions and permanent defaults
  let customPages: AlbumPagesMap = {};
  customPages = addAlbumPageNote(customPages, 0, {
    id: 'friend_note_p1',
    text: 'Happy 20th from friend!',
  }).pages;
  const friendPhoto = createAlbumPhotoRecord({
    id: 'friend_photo_p4',
    sourceType: 'real_photo',
    imageDataUrl: 'data:image/jpeg;base64,XYZ',
    title: 'Party Selfie',
    caption: 'So fun',
    dateLabel: 'Night',
    frameTheme: 'classic_cream',
    sticker: 'heart',
    favorite: false,
    pageIndex: 3,
  });

  const merged = mergeBuiltinAlbumDefaults(customPages, [friendPhoto]);
  assert.equal(merged.pages[0].notes[0].text, 'Happy 20th from friend!');
  assert.equal(merged.pages[1].strokes.length, 62);
  assert.equal(merged.pages[2].strokes.length, 124);
  assert.equal(merged.photos.length, 2);
  assert.ok(merged.photos.some((p) => p.id === 'friend_photo_p4'));
  assert.ok(merged.photos.some((p) => p.id === 'photo_1796755033215_r8oqm'));

  // Re-merging with built-in photo already present does not duplicate it
  const reMerged = mergeBuiltinAlbumDefaults(merged.pages, merged.photos);
  assert.equal(reMerged.photos.length, 2);
});

test('Album supports full 360-degree rotation math and persistence across photos, notes, and stickers', () => {
  assert.equal(normalizeFullRotationDeg(0), 0);
  assert.equal(normalizeFullRotationDeg(180), 180);
  assert.equal(normalizeFullRotationDeg(270), -90);
  assert.equal(normalizeFullRotationDeg(-270), 90);
  assert.equal(normalizeFullRotationDeg(495), 135);

  // Cardinal bearings around center (100, 100)
  assert.equal(computePointerRotationDeg(100, 100, 100, 50), 0); // top
  assert.equal(computePointerRotationDeg(100, 100, 150, 100), 90); // right
  assert.equal(computePointerRotationDeg(100, 100, 100, 150), 180); // bottom
  assert.equal(computePointerRotationDeg(100, 100, 50, 100), -90); // left

  const photo = createAlbumPhotoRecord({
    id: 'rot_photo',
    sourceType: 'real_photo',
    imageDataUrl: 'data:image/jpeg;base64,AAA',
    title: 'Spin Photo',
    caption: 'Upside down!',
    dateLabel: 'Today',
    frameTheme: 'classic_cream',
    sticker: 'cake',
    favorite: false,
    pageIndex: 0,
  });
  const rotatedPhotos = updateAlbumPhotoMeta([photo], 'rot_photo', {
    rotationDeg: 145,
  });
  assert.equal(rotatedPhotos[0].rotationDeg, 145);

  let pages: AlbumPagesMap = {};
  const addedNote = addAlbumPageNote(pages, 0, {
    id: 'rot_note',
    text: 'Spinning note!',
  });
  pages = updateAlbumPageNote(addedNote.pages, 0, 'rot_note', {
    rotationDeg: -135,
  });
  assert.equal(pages[0].notes[0].rotationDeg, -135);

  const addedStk = addAlbumPageSticker(pages, 0, {
    id: 'rot_stk',
    stickerId: 'emoji',
    emoji: '🦋',
  });
  pages = updateAlbumPageSticker(addedStk.pages, 0, 'rot_stk', {
    rotationDeg: 225,
  });
  assert.equal(pages[0].stickers?.[0].rotationDeg, -135);
});

test('Camera timer supports presets and custom duration clamping between 0 and 30 seconds', () => {
  assert.deepEqual([...CAMERA_TIMER_PRESETS], [0, 3, 5, 10]);
  assert.equal(clampCameraTimerSeconds(-5), 0);
  assert.equal(clampCameraTimerSeconds(0), 0);
  assert.equal(clampCameraTimerSeconds(4.6), 5);
  assert.equal(clampCameraTimerSeconds(12), 12);
  assert.equal(clampCameraTimerSeconds(99), 30);
  assert.equal(clampCameraTimerSeconds(Number.NaN), 0);
});
