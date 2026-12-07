import { Direction } from './hospitalMap';

export type PixelPalette = Record<string, string>;

// Renders a single-character pixel-art string matrix cleanly using horizontal run-length spans
export function drawPixelMatrix(
  ctx: CanvasRenderingContext2D,
  matrix: string[],
  palette: PixelPalette,
  centerX: number,
  bottomY: number,
  pixelScale = 2,
  flipX = false
): void {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const startX = Math.round(centerX - (cols * pixelScale) / 2);
  const startY = Math.round(bottomY - rows * pixelScale);

  for (let r = 0; r < rows; r++) {
    const row = matrix[r];
    let c = 0;
    while (c < cols) {
      const ch = row[c];
      if (ch === '.' || !palette[ch]) {
        c++;
        continue;
      }
      let run = 1;
      while (c + run < cols && row[c + run] === ch) {
        run++;
      }
      ctx.fillStyle = palette[ch];
      const drawX = flipX
        ? startX + (cols - c - run) * pixelScale
        : startX + c * pixelScale;
      ctx.fillRect(drawX, startY + r * pixelScale, run * pixelScale, pixelScale);
      c += run;
    }
  }
}

export const JULIA_PALETTE: PixelPalette = {
  o: '#0b0e14', // crisp dark outline
  h: '#1e1b4b', // deep indigo hair shadow
  m: '#312e81', // mid indigo hair
  H: '#6366f1', // bright hair sheen
  s: '#ffedd5', // warm skin highlight
  S: '#fdba74', // skin shadow
  w: '#ffffff', // eye specular highlight
  e: '#0f172a', // iris
  k: '#fb7185', // soft cheek blush
  r: '#e11d48', // crimson Persona scarf
  R: '#9f1239', // scarf shadow
  c: '#334155', // charcoal blazer
  C: '#64748b', // blazer lapel highlight
  v: '#f8fafc', // crisp shirt collar
  b: '#1e293b', // boots / skirt
  B: '#0f172a', // boot sole / shadow
  g: '#f59e0b', // gold button / clasp
};

// 18 cols x 24 rows -> 36x48 px at scale 2
const JULIA_DOWN_0 = [
  '......oooooo......',
  '....oohHHHHhoo....',
  '...ohHhhhhhhHho...',
  '..ohHmmmmmmmmHho..',
  '..ohmmhhhhhhmmho..',
  '..ohmsSSSSSSsmho..',
  '..ohmsweSSewsmho..',
  '..ohmksesSseskho..',
  '...oohSssssShoo...',
  '....ooRRRRRRoo....',
  '...oorrrrrrrroo...',
  '..oCCccrvvrccCCo..',
  '..oCcCrrggrrCcCo..',
  '.osCccccrrccccCso.',
  '.oSooccccccccooSo.',
  '..o..obbbbbbbo.o..',
  '.....obBbbbBbo....',
  '.....obBbbbBbo....',
  '.....obbboobbo....',
  '.....obbo.obbo....',
  '.....ogbo.obgo....',
  '.....oBBo.oBBo....',
  '.....oooo.oooo....',
  '..................',
];

const JULIA_DOWN_1 = [
  '......oooooo......',
  '....oohHHHHhoo....',
  '...ohHhhhhhhHho...',
  '..ohHmmmmmmmmHho..',
  '..ohmmhhhhhhmmho..',
  '..ohmsSSSSSSsmho..',
  '..ohmsweSSewsmho..',
  '..ohmksesSseskho..',
  '...oohSssssShoo...',
  '....ooRRRRRRoo....',
  '..oorrrrrrrrroo...',
  '..oCCccrvvrccCCo..',
  '..oCcCrrggrrCcCo..',
  '.osCccccrrccccCso.',
  '.oSoo.ooooooo.oSo.',
  '..o..obbbbbbbo..o.',
  '.....obBbbbBbo....',
  '....oobbo.obboo...',
  '....ogbbo..obgo...',
  '....oBBoo..oooo...',
  '.....oooo.........',
  '..................',
  '..................',
  '..................',
];

const JULIA_UP_0 = [
  '......oooooo......',
  '....oohHHHHhoo....',
  '...ohHhhhhhhHho...',
  '..ohHmmmmmmmmHho..',
  '..ohhhhhhhhhhhho..',
  '..ohhhmmmmmmhhho..',
  '..ohhhhhhhhhhhho..',
  '..oohhhmmmmhhhoo..',
  '....ooRRRRRRoo....',
  '...oorrrrrrrroo...',
  '..oCCccccccccCCo..',
  '..oCcccrrrrcccCo..',
  '.osCcccRRRRcccCso.',
  '.oSooooooooooooSo.',
  '..o..obbbbbbbo.o..',
  '.....obBbbbBbo....',
  '.....obBbbbBbo....',
  '.....obbboobbo....',
  '.....obbo.obbo....',
  '.....oBBo.oooo....',
  '.....oooo.........',
  '..................',
  '..................',
  '..................',
];

const JULIA_UP_1 = [
  '......oooooo......',
  '....oohHHHHhoo....',
  '...ohHhhhhhhHho...',
  '..ohHmmmmmmmmHho..',
  '..ohhhhhhhhhhhho..',
  '..ohhhmmmmmmhhho..',
  '..ohhhhhhhhhhhho..',
  '..oohhhmmmmhhhoo..',
  '....ooRRRRRRoo....',
  '...oorrrrrrrrroo..',
  '..oCCccccccccCCo..',
  '..oCcccrrrrcccCo..',
  '.osCcccRRRRcccCso.',
  '.oSooooooooooooSo.',
  '..o..obbbbbbbo.o..',
  '.....obBbbbBbo....',
  '.....obBbbbBbo....',
  '.....obbboobbo....',
  '.....oooo.obbo....',
  '..........oBBo....',
  '..........oooo....',
  '..................',
  '..................',
  '..................',
];

const JULIA_SIDE_0 = [
  '.....ooooooo......',
  '....ohHHHHHho.....',
  '...ohHhhhhhHho....',
  '...ohmmmmmmmho....',
  '...ohmssssSSho....',
  '...ohmswessSho....',
  '...ohmsesskSho....',
  '....oohsssShoo....',
  '....ooRRRRRoo.....',
  '...oorrrrrrro.....',
  '...oCCcrrvcCo.....',
  '...oCcCrrgCCo.....',
  '...oCCCssCCCo.....',
  '....oCooCCCo......',
  '....obbbbbbo......',
  '....obBbbBbo......',
  '....obbbobbo......',
  '....obbo.obbo.....',
  '....ogbo.ogbo.....',
  '....oBBo.oBBo.....',
  '....oooo.oooo.....',
  '..................',
  '..................',
  '..................',
];

const JULIA_SIDE_1 = [
  '.....ooooooo......',
  '....ohHHHHHho.....',
  '...ohHhhhhhHho....',
  '...ohmmmmmmmho....',
  '...ohmssssSSho....',
  '...ohmswessSho....',
  '...ohmsesskSho....',
  '....oohsssShoo....',
  '....ooRRRRRoo.....',
  '..oorrrrrrrro.....',
  '...oCCcrrvcCo.....',
  '...oCcCrrgCCo.....',
  '..osCCCccCCso.....',
  '..oSooCCCooSo.....',
  '....obbbbbbo......',
  '....obBbbBbo......',
  '...oobboobboo.....',
  '...ogbo..ogbo.....',
  '...oBBo..oBBo.....',
  '...oooo..oooo.....',
  '..................',
  '..................',
  '..................',
  '..................',
];

export function drawJuliaPixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: Direction,
  walkDist: number,
  isMoving: boolean
): void {
  ctx.fillStyle = 'rgba(11, 14, 20, 0.42)';
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y + 17), 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const stepFrame = isMoving ? Math.floor(walkDist / 18) % 2 : 0;
  let matrix = JULIA_DOWN_0;
  let flip = false;

  if (dir === 'down') {
    matrix = stepFrame === 1 ? JULIA_DOWN_1 : JULIA_DOWN_0;
  } else if (dir === 'up') {
    matrix = stepFrame === 1 ? JULIA_UP_1 : JULIA_UP_0;
  } else if (dir === 'left') {
    matrix = stepFrame === 1 ? JULIA_SIDE_1 : JULIA_SIDE_0;
    flip = true;
  } else {
    matrix = stepFrame === 1 ? JULIA_SIDE_1 : JULIA_SIDE_0;
    flip = false;
  }

  drawPixelMatrix(ctx, matrix, JULIA_PALETTE, x, y + 19, 2, flip);
}

export const HOUSE_PALETTE: PixelPalette = {
  o: '#0b0e14', // outline
  h: '#451a03', // dark brown messy hair
  H: '#92400e', // hair highlight
  s: '#ffedd5', // skin highlight
  S: '#fdba74', // skin shadow
  t: '#7c2d12', // salt-and-pepper stubble
  e: '#0284c7', // piercing blue eyes
  w: '#ffffff', // eye shine
  c: '#1e293b', // dark blazer
  C: '#475569', // blazer highlight
  g: '#22c55e', // signature green tee
  G: '#15803d', // green tee shadow
  p: '#1d4ed8', // blue jeans
  P: '#1e3a8a', // jeans shadow
  n: '#92400e', // cane wood shaft
  N: '#e2e8f0', // silver crook handle
  b: '#0f172a', // boots
};

export const HOUSE_JOHNNY_PALETTE: PixelPalette = {
  o: '#0b0e14', // outline
  j: '#7dd3fc', // Johnny Joestar light-blue knit beanie & outfit
  J: '#38bdf8', // deeper sky-blue shadow
  k: '#f472b6', // pink stars on beanie & jacket
  u: '#facc15', // gold horseshoe emblem
  h: '#eab308', // blonde Johnny curls
  H: '#fde047', // bright blonde curl highlight
  s: '#ffedd5', // skin highlight
  S: '#fdba74', // skin shadow
  t: '#7c2d12', // House stubble
  e: '#0284c7', // piercing blue eyes
  w: '#ffffff', // eye shine
  l: '#38bdf8', // JoJo blue lipstick
  v: '#a855f7', // purple neckerchief
  V: '#7e22ce', // purple scarf shadow
  n: '#92400e', // cane shaft
  N: '#e2e8f0', // silver crook handle
  b: '#0284c7', // sky-blue boots
};

const HOUSE_SPRITE = [
  '.....ooooooo......',
  '....ohHHHHHho.....',
  '...ohHhhhhhHho....',
  '...ohhhhhhhhho....',
  '...ohsSSSSssho....',
  '...ohsweSSewho....',
  '...ohssSSSSsho....',
  '...ohtttttttto....',
  '....oottttttoo....',
  '...ooCCcggcCCoo...',
  '..oCCccgGGgccCCo..',
  '..oCcCcgGGgcCcCo..',
  '.osCcccgGGgcccCso.',
  '.oSooccggggccoNNN.',
  '..o..oppppppo.oN..',
  '.....opPppPpo.on..',
  '.....opPoopPo.on..',
  '.....opPoopPo.on..',
  '.....opPoopPo.on..',
  '.....obboobbo.on..',
  '.....obboobbo.on..',
  '.....oooooooo.oo..',
  '..................',
  '..................',
];

const HOUSE_JOHNNY_SPRITE = [
  '.....ooooooo......',
  '....ojjjuujjjo....',
  '...ojkjjujjjkjo...',
  '...oJJjjjjjjJJo...',
  '...ohsSSSSssho....',
  '...ohsweSSewho....',
  '...oHssSSSSsHo....',
  '...ohtttllttto....',
  '....oottttttoo....',
  '...ooJJjvvjJJoo...',
  '..oJJkjjVVjjkJJo..',
  '..oJjJjjvvjjJjJo..',
  '.osJjjjkjjkjjjJso.',
  '.oSooccjjjjccoNNN.',
  '..o..ojjkjjjo.oN..',
  '.....oJjjjjJo.on..',
  '.....oJJoJJJo.on..',
  '.....oJkoJko..on..',
  '.....oJJoJJo..on..',
  '.....obboobbo.on..',
  '.....obboobbo.on..',
  '.....oooooooo.oo..',
  '..................',
  '..................',
];

export function drawHousePixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  now: number,
  showQuestExclamation: boolean,
  hasSteelBall = false
): void {
  ctx.fillStyle = 'rgba(11, 14, 20, 0.42)';
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y + 17), 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const idleBob = Math.round(Math.sin(now * 0.003) * 1);
  if (hasSteelBall) {
    drawPixelMatrix(
      ctx,
      HOUSE_JOHNNY_SPRITE,
      HOUSE_JOHNNY_PALETTE,
      x,
      y + 19 + idleBob,
      2,
      false
    );
  } else {
    drawPixelMatrix(ctx, HOUSE_SPRITE, HOUSE_PALETTE, x, y + 19 + idleBob, 2, false);
  }

  if (showQuestExclamation) {
    const bob = Math.round(Math.sin(now * 0.007) * 3);
    const bx = Math.round(x - 8);
    const by = Math.round(y - 46 + bob);
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(bx - 1, by - 1, 18, 18);
    ctx.fillStyle = hasSteelBall ? '#0284c7' : '#e11d48';
    ctx.fillRect(bx, by, 16, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(bx + 6, by + 3, 4, 6);
    ctx.fillRect(bx + 6, by + 11, 4, 3);
  }
}

// IMPORTANT: Every key in TILE_PALETTE MUST be a single character because drawPixelMatrix reads row[c]!
const TILE_PALETTE: PixelPalette = {
  o: '#0f172a', // crisp dark pixel outline
  a: '#1e293b', // dark slate wall
  b: '#334155', // mid slate wall
  c: '#475569', // light slate trim
  d: '#64748b', // crown highlight
  e: '#451a03', // dark oak wood
  f: '#78350f', // mid mahogany wood
  g: '#b45309', // warm desk top
  h: '#d97706', // wood bevel highlight
  i: '#0284c7', // CRT monitor dark cyan
  j: '#38bdf8', // CRT monitor bright cyan
  k: '#e0f2fe', // CRT monitor screen shine
  l: '#14532d', // deep fern green
  m: '#16a34a', // mid fern green
  n: '#4ade80', // bright leaf highlight
  p: '#7c2d12', // terracotta shadow
  q: '#c2410c', // terracotta mid
  r: '#ea580c', // terracotta rim highlight
  s: '#94a3b8', // hospital bed / locker metal frame
  t: '#cbd5e1', // pillow / locker front panel
  u: '#f8fafc', // crisp pillow white / locker highlight
  v: '#0369a1', // blanket deep blue
  w: '#0ea5e9', // blanket mid blue
  x: '#7dd3fc', // blanket highlight fold
  y: '#581c87', // MRI dark violet core
  z: '#a855f7', // MRI glowing violet ring
  Z: '#e9d5ff', // MRI bright highlight
};

// 16 cols x 16 rows -> rendered cleanly at tileSize
const WALL_TILE = [
  'dddddddddddddddd',
  'cccccccccccccccc',
  'bbbbbbbbbbbbbbbb',
  'aaaaaaaaaaaaaaaa',
  'bbbbbbbbbbbbbbbb',
  'bbbbcbbbbbbbcbbb',
  'bbbbcbbbbbbbcbbb',
  'cccccccccccccccc',
  'aaaaaaaaaaaaaaaa',
  'bbbdbbbdbbbdbbbd',
  'bbbdbbbdbbbdbbbd',
  'bbbdbbbdbbbdbbbd',
  'aaaaaaaaaaaaaaaa',
  'cccccccccccccccc',
  'bbbbbbbbbbbbbbbb',
  'oooooooooooooooo',
];

const DESK_TILE = [
  '.....oooooo.....',
  '....okkkjijo....',
  '....okjjiiio....',
  '.ooookiiiiooooo.',
  'ohhhhhhhhhhhhhho',
  'oggggggoodgkkjjo',
  'oggggggggggggggo',
  'offffffffffffffo',
  'ofggggggggggggfo',
  'offffffffffffffo',
  'oeeeeeeeeeeeeeeo',
  'offffffffffffffo',
  'oeeeeeeeeeeeeeeo',
  '.oooooooooooooo.',
  '................',
  '................',
];

const BED_TILE = [
  '..oooooooooooo..',
  '.osssssssssssso.',
  '.osuuuuuuuuuuso.',
  '.osutttttttutso.',
  '.osuuuuuuuuuuso.',
  '.osxxxxxxxxxxso.',
  '.oswwwwwwwwwwso.',
  '.oswwwwwwwwwwso.',
  '.osvvwwwwwwvvso.',
  '.osvvvvvvvvvvso.',
  '.osvvvvvvvvvvso.',
  '.osvvvvvvvvvvso.',
  '.osssssssssssso.',
  '..ooss....ssoo..',
  '..oooo....oooo..',
  '................',
];

const PLANT_TILE = [
  '......oooo......',
  '....oonnnnoo....',
  '...onmmmmmmno...',
  '..onmnnnnnnmno..',
  '..olmlmllmlmlo..',
  '...ommmmmmmmo...',
  '..oolmnnnmmloo..',
  '..omlllllllmlo..',
  '...ooollllooo...',
  '....oprqrrpo....',
  '....opqqqqpo....',
  '....opqqqqpo....',
  '.....oppppo.....',
  '.....oppppo.....',
  '......oooo......',
  '................',
];

const LOCKER_TILE = [
  '..oooooooooooo..',
  '.obbbbbbbbbbbbo.',
  '.obtuuuuuuuutbo.',
  '.obtsbbbbbbstbo.',
  '.obtssbbbbbstbo.',
  '.obtssssssssbbo.',
  '.obtuuuuuuuutbo.',
  '.obttsttttsttbo.',
  '.obttsbbbstttbo.',
  '.obttsbbbstttbo.',
  '.obttttttttttbo.',
  '.obttsttttsttbo.',
  '.obbbbbbbbbbbbo.',
  '.osssssssssssso.',
  '..ooo......ooo..',
  '................',
];

const MRI_TILE = [
  '..oooooooooooo..',
  '.ossuuuuuuuusso.',
  'ossuooooooooousso',
  'osuoooyzzzzoyouso',
  'osuooyZzzzzzoyuso',
  'osuooyzoZzzooyuso',
  'osuooyyyyyyyoyuso',
  'ossuoooooooouusso',
  'ossssssssssssssso',
  '.ostttttttttttso.',
  '.osswwwwwxwwwsso.',
  '..o..oswwso..o..',
  '.....osvvso.....',
  '.....osvvso.....',
  '.....oooooo.....',
  '................',
];

const MRI_TILE_16 = MRI_TILE.map((row) => row.slice(0, 16));

export function drawDetailedHospitalTile(
  ctx: CanvasRenderingContext2D,
  tile: string,
  col: number,
  row: number,
  tileSize: number,
  now: number,
  portalUnlocked: boolean
): void {
  const tx = col * tileSize;
  const ty = row * tileSize;
  const checker = (row + col) % 2 === 0;
  const tileScale = tileSize / 16;

  // Base clinical floor with subtle tile bevel & grout
  ctx.fillStyle = checker ? '#cbd5e1' : '#e2e8f0';
  ctx.fillRect(tx, ty, tileSize, tileSize);
  ctx.fillStyle = checker ? '#dce4ee' : '#f1f5f9';
  ctx.fillRect(tx, ty, tileSize, 2);
  ctx.fillRect(tx, ty, 2, tileSize);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(tx, ty + tileSize - 1, tileSize, 1);

  if (tile === 'hall_tile') {
    ctx.fillStyle = checker ? '#dbeafe' : '#eff6ff';
    ctx.fillRect(tx, ty, tileSize, tileSize);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx + 2, ty + 2, tileSize - 4, 2);
    ctx.fillStyle = '#bfdbfe';
    ctx.fillRect(tx, ty + tileSize - 2, tileSize, 2);
  } else if (tile === 'carpet') {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(tx, ty, tileSize, tileSize);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(tx + 7, ty + 7, tileSize - 14, tileSize - 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(tx + 4, ty + 4, 3, 3);
    ctx.fillRect(tx + tileSize - 7, ty + 4, 3, 3);
    ctx.fillRect(tx + 4, ty + tileSize - 7, 3, 3);
    ctx.fillRect(tx + tileSize - 7, ty + tileSize - 7, 3, 3);
  } else if (tile === 'wall') {
    drawPixelMatrix(ctx, WALL_TILE, TILE_PALETTE, tx + tileSize / 2, ty + tileSize, tileScale);
  } else if (tile === 'desk') {
    drawPixelMatrix(ctx, DESK_TILE, TILE_PALETTE, tx + tileSize / 2, ty + tileSize, tileScale);
  } else if (tile === 'bed') {
    drawPixelMatrix(ctx, BED_TILE, TILE_PALETTE, tx + tileSize / 2, ty + tileSize, tileScale);
  } else if (tile === 'plant') {
    drawPixelMatrix(ctx, PLANT_TILE, TILE_PALETTE, tx + tileSize / 2, ty + tileSize, tileScale);
  } else if (tile === 'locker') {
    drawPixelMatrix(ctx, LOCKER_TILE, TILE_PALETTE, tx + tileSize / 2, ty + tileSize, tileScale);
  } else if (tile === 'mri') {
    drawPixelMatrix(ctx, MRI_TILE_16, TILE_PALETTE, tx + tileSize / 2, ty + tileSize, tileScale);
  } else if (tile === 'exit') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(tx + 3, ty + 2, tileSize - 6, tileSize - 4);
    ctx.fillStyle = '#475569';
    ctx.fillRect(tx + 5, ty + 4, tileSize - 10, tileSize - 8);
    if (portalUnlocked) {
      const pulse = Math.floor((now * 0.008) % 3);
      const colors = ['#e11d48', '#f59e0b', '#fb7185'];
      ctx.fillStyle = colors[pulse];
      ctx.fillRect(tx + 9, ty + 8, tileSize - 18, tileSize - 14);
      ctx.fillStyle = colors[(pulse + 1) % 3];
      ctx.fillRect(tx + 14, ty + 13, tileSize - 28, tileSize - 24);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(tx + 18, ty + 18, 10, 10);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(tx + 9, ty + 8, tileSize - 18, tileSize - 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(tx + 19, ty + 17, 8, 10);
    }
  }
}

export function drawRetroHardwarePickup(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: 'cartridge_nes' | 'cartridge_snes' | 'cartridge_md' | 'dvd_ps2',
  blink: boolean,
  isUltraRare = false
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Drop glow shadow
  ctx.fillStyle = isUltraRare
    ? blink
      ? 'rgba(16, 185, 129, 0.5)'
      : 'rgba(250, 204, 21, 0.35)'
    : 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.arc(x, y, isUltraRare ? 15 : 13, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'cartridge_nes') {
    // Classic chunky gray NES cartridge with red Mario label
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(x - 10, y - 12, 20, 24);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x - 9, y - 11, 18, 22);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 9, y - 11, 18, 3);
    // Horizontal NES grip grooves
    ctx.fillStyle = '#475569';
    ctx.fillRect(x - 7, y - 7, 14, 2);
    ctx.fillRect(x - 7, y - 4, 14, 1);
    // Red Mario center label
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x - 6, y - 1, 12, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x - 4, y + 1, 8, 3);
  } else if (kind === 'cartridge_snes') {
    // Rounded grey/violet SNES cartridge
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(x - 11, y - 10, 22, 20);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 10, y - 9, 20, 18);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x - 10, y - 9, 20, 4);
    // Purple SNES switches + Yoshi green label
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(x - 8, y - 8, 4, 2);
    ctx.fillRect(x + 4, y - 8, 4, 2);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x - 7, y - 3, 14, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x - 4, y, 8, 3);
  } else if (kind === 'cartridge_md') {
    // Sleek black curved Mega Drive cartridge with Sonic cobalt banner
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(x - 11, y - 10, 22, 20);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 10, y - 9, 20, 18);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 9, y - 8, 18, 3);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(x - 7, y - 3, 14, 10);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x - 5, y + 1, 10, 3);
  } else {
    // PS2 DVD Case (Deep Cobalt Blue spine + glossy artwork; emerald-gold border for CJ ultra-rare)
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(x - 9, y - 13, 18, 26);
    ctx.fillStyle = isUltraRare ? '#065f46' : '#1d4ed8';
    ctx.fillRect(x - 8, y - 12, 16, 24);
    // Top PS2 black header stripe
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x - 8, y - 12, 16, 5);
    ctx.fillStyle = isUltraRare ? '#4ade80' : '#38bdf8';
    ctx.fillRect(x - 6, y - 10, 12, 2);
    // Inner cover art
    ctx.fillStyle = isUltraRare ? '#10b981' : '#0284c7';
    ctx.fillRect(x - 6, y - 5, 12, 14);
    ctx.fillStyle = isUltraRare ? '#fde047' : '#e0f2fe';
    ctx.fillRect(x - 4, y - 2, 8, 4);
    if (isUltraRare && blink) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 10, y - 14, 20, 28);
    }
  }
}

export function drawCardboardBoxJulia(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  walkDist: number,
  isMoving: boolean
): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  const bob = isMoving ? Math.sin(walkDist * 0.25) * 1.5 : 0;

  // Shadow
  ctx.fillStyle = 'rgba(11, 14, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 17, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Peeking boots when moving inside box
  if (isMoving) {
    const stride = Math.floor(walkDist / 16) % 2 === 0 ? -2 : 2;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 10 + stride, cy + 12, 6, 6);
    ctx.fillRect(cx + 4 - stride, cy + 12, 6, 6);
  }

  // Cardboard Box body
  const bx = cx - 16;
  const by = Math.round(cy - 18 + bob);
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(bx - 1, by - 1, 34, 34);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(bx, by, 32, 32);
  // Top cardboard flaps & tape
  ctx.fillStyle = '#d97706';
  ctx.fillRect(bx + 1, by + 1, 30, 9);
  ctx.fillStyle = '#fcd34d';
  ctx.fillRect(cx - 3, by + 1, 6, 12);
  // Front box shading + peeking eye-slit
  ctx.fillStyle = '#92400e';
  ctx.fillRect(bx + 2, by + 11, 28, 19);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cx - 8, by + 14, 16, 3);
  ctx.fillStyle = '#6366f1';
  ctx.fillRect(cx - 5, by + 15, 2, 1);
  ctx.fillRect(cx + 3, by + 15, 2, 1);
  // Stencil text
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LUPUS?', cx, by + 27);
}

const GUARD_PALETTE: PixelPalette = {
  o: '#0b0e14',
  h: '#334155', // helmet / cap
  H: '#64748b', // cap visor highlight
  s: '#fed7aa', // skin
  v: '#ef4444', // glowing red security visor
  u: '#1e293b', // dark tactical vest
  U: '#475569', // vest plate
  b: '#0f172a', // boots
  y: '#facc15', // badge
};

const GUARD_SPRITE = [
  '.....oooooo.....',
  '....ohHHHHho....',
  '...ohhhhhhhho...',
  '...oHHHHHHHHo...',
  '...osvvvvvvso...',
  '...osssssssso...',
  '....oooooooo....',
  '..ooUUUUUUUUoo..',
  '.oUuuuuuyuuuuUo.',
  '.oUuuuuuuuuuuUo.',
  '.osooooooooooso.',
  '..o..obbbbo..o..',
  '.....ob..bo.....',
  '.....ob..bo.....',
  '.....oo..oo.....',
  '................',
];

export function drawAnnexGuardSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingRight: boolean,
  isAlerted: boolean,
  isBoxHidden: boolean
): void {
  ctx.fillStyle = 'rgba(11, 14, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y + 15), 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawPixelMatrix(ctx, GUARD_SPRITE, GUARD_PALETTE, x, y + 17, 2.1, !facingRight);

  if (isAlerted) {
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(Math.round(x - 9), Math.round(y - 38), 18, 18);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(Math.round(x - 8), Math.round(y - 37), 16, 16);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', Math.round(x), Math.round(y - 24));
  } else if (isBoxHidden) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(Math.round(x - 8), Math.round(y - 35), 16, 14);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', Math.round(x), Math.round(y - 24));
  }
}

const BOWSER_PALETTE: PixelPalette = {
  o: '#0b0e14',
  h: '#facc15', // golden horns / spikes
  r: '#dc2626', // red tuft & shell rim
  g: '#16a34a', // green Koopa scales
  s: '#fde047', // yellow snout/belly
  m: '#e2e8f0', // shiny doctor mirror
  c: '#f8fafc', // white doctor coat
  C: '#cbd5e1', // lab coat shadow
  k: '#334155', // spiked collar & stethoscope
};

const BOWSER_DOC_SPRITE = [
  '....oh....oh....',
  '...ohro..orho...',
  '...ohrrmmrrho...',
  '....oggggggo....',
  '...ogorssrogo...',
  '...ooossssooo...',
  '..orrkkkkkkrro..',
  '.oorocCCCCcoroo.',
  '.orocCCCCCCcoro.',
  '.oroccCsssCcoro.',
  '.ohocccsssccoho.',
  '..ooccccccccoo..',
  '...occc..ccco...',
  '...oggg..gggo...',
  '...ohho..ohho...',
  '....oo....oo....',
];

export function drawDrBowserPixelSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  now: number
): void {
  const bob = Math.round(Math.sin(now * 0.004) * 1.5);
  ctx.fillStyle = 'rgba(11, 14, 20, 0.5)';
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y + 17), 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawPixelMatrix(ctx, BOWSER_DOC_SPRITE, BOWSER_PALETTE, x, y + 19 + bob, 2.3, false);

  const bx = Math.round(x - 21);
  const by = Math.round(y - 40 + bob);
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(bx - 1, by - 1, 44, 15);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(bx, by, 42, 13);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DR.BOSS', Math.round(x), by + 10);
}


