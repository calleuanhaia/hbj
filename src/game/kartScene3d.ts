import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { resolveAssetUrl } from './assetUrl';
import {
  getKartTrackSamples,
  KartBoostPadState,
  KartDriverId,
  KartItemBoxState,
  KartItemId,
  KartProjectileState,
  KartRacerState,
  KartTrackId,
  KartTrackPoint,
  normalizeAngle,
  sampleTrackAt,
  TRACK_DATA,
  TRACK_HALF_WIDTH,
} from './kartRaceEngine';

const _loopBasisMat = new THREE.Matrix4();
const _loopVecX = new THREE.Vector3();
const _loopVecY = new THREE.Vector3();
const _loopVecZ = new THREE.Vector3();
const _spinQuat = new THREE.Quaternion();
const _localYAxis = new THREE.Vector3(0, 1, 0);

export interface HeroKartRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  shadowMesh: THREE.Mesh;
  frontLeftWheel: THREE.Group;
  frontRightWheel: THREE.Group;
  rearLeftWheel: THREE.Group;
  rearRightWheel: THREE.Group;
  steeringWheel: THREE.Group;
  flameLeft: THREE.Mesh;
  flameRight: THREE.Mesh;
  flameCoreLeft: THREE.Mesh;
  flameCoreRight: THREE.Mesh;
  sparkLeft: THREE.Group;
  sparkRight: THREE.Group;
  sparkMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  juliaHead: THREE.Group;
  houseGroup: THREE.Group | null;
  heldItemAnchor: THREE.Group;
  heldItemVisuals: Record<KartItemId, THREE.Group>;
  updateDriverPose?: (racer: KartRacerState, timeSec: number, dt: number) => void;
  disposeAsync?: () => void;
}

export interface BowserAmbulanceRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Group[];
  sirenRedMat: THREE.MeshStandardMaterial;
  sirenBlueMat: THREE.MeshStandardMaterial;
  sirenBeamGroup: THREE.Group;
  bowserHead: THREE.Group;
  koopaGroup: THREE.Group;
  koopaArmRight: THREE.Group;
}

export interface KartWorldRacersConfig {
  playerDriver: KartDriverId;
  extraRivalDrivers: KartDriverId[];
  trackId?: KartTrackId;
}

export interface KartWorldHandles {
  heroKart: HeroKartRig;
  bowserKart: BowserAmbulanceRig;
  extraRivalKarts: Map<string, HeroKartRig>;
  boxGroups: Map<string, THREE.Group>;
  projectileGroup: THREE.Group;
  projectileMeshes: Map<number, THREE.Group>;
  updateVisuals: (
    timeSec: number,
    dt: number,
    player: KartRacerState,
    rivalsOrBowser: KartRacerState | KartRacerState[],
    boxes: KartItemBoxState[],
    projectiles: KartProjectileState[],
    koopaAnimTimer: number,
    racePhase: 'countdown' | 'racing' | 'finished',
    countdownTimer: number
  ) => void;
}

// ---------- PROCEDURAL TEXTURES ----------

export function createAlpineSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Crisp Nintendo-style twilight alpine sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0.0, '#0b1536');
  sky.addColorStop(0.28, '#1e3a8a');
  sky.addColorStop(0.47, '#38bdf8');
  sky.addColorStop(0.55, '#fed7aa');
  sky.addColorStop(0.62, '#fb7185');
  sky.addColorStop(0.75, '#1e293b');
  sky.addColorStop(1.0, '#0f172a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle sun glow at horizon
  const sunGrad = ctx.createRadialGradient(740, 272, 12, 740, 272, 175);
  sunGrad.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
  sunGrad.addColorStop(0.22, 'rgba(253, 224, 71, 0.55)');
  sunGrad.addColorStop(0.6, 'rgba(251, 113, 133, 0.2)');
  sunGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(520, 90, 440, 360);

  // Stylized Mario-Kart painterly horizon clouds
  for (let i = 0; i < 18; i++) {
    const cx = (i * 61 + 40) % 1024;
    const cy = 195 + ((i * 29) % 58);
    const rw = 65 + (i % 4) * 28;
    const rh = 16 + (i % 3) * 6;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 245, 235, 0.45)' : 'rgba(253, 186, 116, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twinkling high-altitude twilight stars
  for (let i = 0; i < 95; i++) {
    const sx = (i * 137 + 19) % 1024;
    const sy = 14 + ((i * 53) % 145);
    const r = i % 5 === 0 ? 1.8 : 1.0;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + (i % 5) * 0.14})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export function createGreenHillSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Classic 16-bit SEGA azure sky above bright coastal sea horizon
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0.0, '#0369a1');
  sky.addColorStop(0.22, '#0ea5e9');
  sky.addColorStop(0.42, '#7dd3fc');
  sky.addColorStop(0.51, '#e0f2fe');
  sky.addColorStop(0.55, '#fef3c7');
  sky.addColorStop(0.60, '#0284c7');
  sky.addColorStop(1.0, '#0c4a6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  // Bright coastal afternoon sun
  const sunGrad = ctx.createRadialGradient(780, 195, 16, 780, 195, 155);
  sunGrad.addColorStop(0, 'rgba(255, 253, 232, 0.98)');
  sunGrad.addColorStop(0.28, 'rgba(254, 240, 138, 0.52)');
  sunGrad.addColorStop(0.68, 'rgba(186, 230, 253, 0.16)');
  sunGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(580, 20, 380, 340);

  // Distant Green Hill turquoise & emerald mountain silhouettes along the sea horizon
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(0, 282);
  for (let x = 0; x <= 1024; x += 32) {
    const h = 24 + Math.sin(x * 0.018) * 18 + Math.cos(x * 0.043) * 10;
    ctx.lineTo(x, 282 - h);
  }
  ctx.lineTo(1024, 288);
  ctx.closePath();
  ctx.fill();

  // Sparkling water horizon glints
  ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
  for (let i = 0; i < 42; i++) {
    const wx = (i * 97 + 15) % 1024;
    const wy = 290 + (i % 6) * 12;
    ctx.fillRect(wx, wy, 26 + (i % 4) * 12, 3);
  }

  // Iconic crisp puffy Green Hill cloud bands
  for (let i = 0; i < 16; i++) {
    const cx = (i * 68 + 28) % 1024;
    const cy = 112 + (i % 3) * 34;
    const w = 78 + (i % 3) * 26;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.5, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - w * 0.22, cy - 8, w * 0.28, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.18, cy - 10, w * 0.26, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.fillRect(cx - w * 0.42, cy + 8, w * 0.84, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

function createGreenHillGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle checkerboard grass patches reminiscent of Green Hill turf
  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      if ((x / tile + y / tile) % 2 === 0) {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }

  // Crisp grass zig-zag tufts and tiny coastal wildflowers
  for (let i = 0; i < 160; i++) {
    const gx = (i * 73 + 11) % 512;
    const gy = (i * 119 + 29) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#4ade80' : '#15803d';
    ctx.fillRect(gx, gy, 5, 10);
    ctx.fillRect(gx + 6, gy + 2, 4, 8);
    if (i % 7 === 0) {
      ctx.fillStyle = i % 14 === 0 ? '#fde047' : '#ffffff';
      ctx.fillRect(gx + 10, gy - 2, 5, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 20);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGreenHillCheckerCliffTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const sq = 64;
  for (let y = 0; y < 256; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      const dark = (x / sq + y / sq) % 2 === 0;
      ctx.fillStyle = dark ? '#78350f' : '#d97706';
      ctx.fillRect(x, y, sq, sq);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(254,243,199,0.18)';
      ctx.fillRect(x + 4, y + 4, sq - 8, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y + sq - 6, sq, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGreenHillRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Sun-kissed slate coastal roadway with warm racing grooves
  const roadGrad = ctx.createLinearGradient(0, 0, 512, 0);
  roadGrad.addColorStop(0, '#334155');
  roadGrad.addColorStop(0.24, '#475569');
  roadGrad.addColorStop(0.5, '#3b4a62');
  roadGrad.addColorStop(0.76, '#475569');
  roadGrad.addColorStop(1, '#334155');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 2000; i++) {
    const x = (i * 89) % 512;
    const y = (i * 151) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Iconic Red & White Checkered Green Hill Curbs
  const stripes = 8;
  const stripeH = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
    ctx.fillRect(0, i * stripeH, 42, stripeH);
    ctx.fillRect(512 - 42, i * stripeH, 42, stripeH);
  }

  // Emerald grass trim & Chaos Gold shoulder lines
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(42, 0, 10, 512);
  ctx.fillRect(512 - 52, 0, 10, 512);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(55, 0, 9, 512);
  ctx.fillRect(512 - 64, 0, 9, 512);

  // Center Chaos Ring gold dashed racing strip
  ctx.fillStyle = '#fde047';
  for (let y = 10; y < 512; y += 64) {
    ctx.fillRect(248, y, 16, 38);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGreenHillBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 512, 128);
  bg.addColorStop(0, '#1d4ed8');
  bg.addColorStop(0.5, '#0284c7');
  bg.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#78350f' : '#d97706';
    ctx.fillRect(14, 16 + i * 24, 24, 24);
    ctx.fillRect(512 - 38, 16 + i * 24, 24, 24);
  }

  ctx.fillStyle = '#16a34a';
  ctx.fillRect(46, 16, 420, 96);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GREEN HILL ZONE GP', 256, 48);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ACT 1 · EMERALD COAST · 2 LAPS', 256, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAsphaltRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich Mario Kart cobalt-indigo tarmac with high-contrast racing grooves
  const roadGrad = ctx.createLinearGradient(0, 0, 512, 0);
  roadGrad.addColorStop(0, '#273452');
  roadGrad.addColorStop(0.24, '#36466d');
  roadGrad.addColorStop(0.5, '#2b3959');
  roadGrad.addColorStop(0.76, '#36466d');
  roadGrad.addColorStop(1, '#273452');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dark tire tracks
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fillRect(108, 0, 56, 512);
  ctx.fillRect(348, 0, 56, 512);

  // Asphalt micro-aggregate texture
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Wide crimson & snow-white Mario Kart racing curbs along left & right edges
  const stripes = 8;
  const stripeH = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#ffffff';
    ctx.fillRect(0, i * stripeH, 42, stripeH);
    ctx.fillRect(512 - 42, i * stripeH, 42, stripeH);
  }

  // Vibrant gold shoulder stripes + cyan racing accent lines
  ctx.fillStyle = '#facc15';
  ctx.fillRect(46, 0, 9, 512);
  ctx.fillRect(512 - 55, 0, 9, 512);

  ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.fillRect(62, 0, 5, 512);
  ctx.fillRect(512 - 67, 0, 5, 512);

  // Bright center dashed racing stripes
  ctx.fillStyle = '#f8fafc';
  for (let y = 12; y < 512; y += 64) {
    ctx.fillRect(248, y, 16, 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSnowTerrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(0, 0, 512, 512);

  // Soft icy blue & crisp white drift bands
  for (let i = 0; i < 42; i++) {
    const x = (i * 89) % 512;
    const y = (i * 113) % 512;
    const r = 34 + (i % 5) * 18;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(147,197,253,0.42)');
    g.addColorStop(1, 'rgba(219,234,254,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCheckerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const size = 32;
  for (let y = 0; y < 128; y += size) {
    for (let x = 0; x < 512; x += size) {
      const dark = ((x / size) + (y / size)) % 2 === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 512, 128);
  bg.addColorStop(0, '#0e1016');
  bg.addColorStop(0.5, '#1e1b4b');
  bg.addColorStop(1, '#0e1016');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  // Racing checkered corners
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#e11d48';
    ctx.fillRect(14, 16 + i * 24, 24, 24);
    ctx.fillRect(512 - 38, 16 + i * 24, 24, 24);
  }

  ctx.fillStyle = '#e11d48';
  ctx.fillRect(46, 16, 420, 96);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MT. DIFFERENTIAL GP', 256, 48);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('DR. BOWSER AMBULANCE CHASE · 2 LAPS', 256, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createItemBoxTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.35, '#fb923c');
  grad.addColorStop(0.7, '#ec4899');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 9;
  ctx.strokeRect(6, 6, 116, 116);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 82px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 67, 71);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAmbulanceDecalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Dark upper window trim
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(28, 22, 168, 62);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(36, 28, 152, 50);

  // Emergency Red + Gold stripes
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 168, 512, 34);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 204, 512, 10);

  // Crisp Medical Cross
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(262, 38, 30, 86);
  ctx.fillRect(234, 66, 86, 30);

  // Bold Bowser Medical Typography
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('DR. BOWSER', 332, 74);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('AMBULANCE 911', 332, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createKartNumberDecalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('20', 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBoostChevronTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 248);

  const colors = ['#38bdf8', '#fde047', '#f43f5e'];
  for (let i = 0; i < 3; i++) {
    const y = 38 + i * 74;
    ctx.strokeStyle = colors[i];
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, y + 38);
    ctx.lineTo(64, y);
    ctx.lineTo(108, y + 38);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCurveSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(34, 24);
  ctx.lineTo(90, 64);
  ctx.lineTo(34, 104);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowMesh(radiusX: number, radiusZ: number): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(3, 6, 14, 0.82)');
  grad.addColorStop(0.6, 'rgba(3, 6, 14, 0.42)');
  grad.addColorStop(1, 'rgba(3, 6, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2),
    mat
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  return mesh;
}

// ---------- SHARED VEHICLE HELPERS ----------

function buildDetailedWheel(
  radius: number,
  width: number,
  rimColor: number,
  spikedHub = false
): THREE.Group {
  const g = new THREE.Group();
  const spinGroup = new THREE.Group();
  g.add(spinGroup);

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.82,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.2,
    metalness: 0.88,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  });

  // Chunky bevelled tire
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 20),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  spinGroup.add(tire);

  // Sidewall racing ring
  const sidewall = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, 0.035, 6, 20),
    rimMat
  );
  sidewall.rotation.y = Math.PI / 2;
  sidewall.position.x = width * 0.48;
  spinGroup.add(sidewall);

  const sidewallInner = sidewall.clone();
  sidewallInner.position.x = -width * 0.48;
  spinGroup.add(sidewallInner);

  // Alloy Rim + 4 rotating spokes so wheel spin reads clearly!
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.04, 16),
    rimMat
  );
  rim.rotation.z = Math.PI / 2;
  spinGroup.add(rim);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.07, radius * 0.88, 0.07),
      boltMat
    );
    spoke.rotation.x = (i / 4) * Math.PI;
    spinGroup.add(spoke);
  }

  if (spikedHub) {
    for (const sx of [-1, 1]) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.28, 8),
        boltMat
      );
      spike.rotation.z = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      spike.position.x = sx * (width * 0.58);
      spinGroup.add(spike);
    }
  }

  return g;
}

function addAnimeEyes(
  headGroup: THREE.Group,
  eyeColorHex: number,
  radius: number,
  angryBrows = false
) {
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: eyeColorHex });
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.6,
  });

  for (const ex of [-0.095, 0.095]) {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 10, 8),
      whiteMat
    );
    sclera.scale.set(0.95, 1.2, 0.6);
    sclera.position.set(ex, 0.02, radius * 0.9);
    headGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      pupilMat
    );
    pupil.scale.set(0.9, 1.15, 0.65);
    pupil.position.set(ex, 0.015, radius * 0.98);
    headGroup.add(pupil);

    if (angryBrows) {
      const brow = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.045, 0.05),
        browMat
      );
      brow.position.set(ex, 0.1, radius * 0.96);
      brow.rotation.z = ex < 0 ? -0.35 : 0.35;
      headGroup.add(brow);
    }
  }
}

// ---------- HERO DOUBLE KART (JULIA & DR. HOUSE) ----------

export function buildHeroDoubleKart(
  maxAnisotropy: number,
  standAccentHex: string,
  hasSteelBall: boolean
): HeroKartRig {
  const root = new THREE.Group();
  const shadowMesh = createContactShadowMesh(1.65, 2.35);
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const standColor = new THREE.Color(standAccentHex);
  const numberTex = createKartNumberDecalTexture(maxAnisotropy);

  const chassisMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    roughness: 0.16,
    metalness: 0.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.2,
    metalness: 0.88,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    metalness: 0.32,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const decalSideMat = new THREE.MeshStandardMaterial({
    map: numberTex,
    roughness: 0.3,
    metalness: 0.25,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const standAccentMat = new THREE.MeshStandardMaterial({
    color: standColor,
    emissive: standColor,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.78,
  });

  // Sculpted Lower Chassis Floor + Tapered F1 Nose + Side Pods
  const lowerHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.28, 3.25),
    chassisMat
  );
  lowerHull.position.set(0, 0.38, 0.05);
  lowerHull.castShadow = true;
  bodyPivot.add(lowerHull);

  // Side aerodynamic pods with #20 racing badge
  for (const sx of [-0.78, 0.78]) {
    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, 1.85),
      [
        sx > 0 ? decalSideMat : chassisMat,
        sx < 0 ? decalSideMat : chassisMat,
        chassisMat,
        carbonMat,
        chassisMat,
        chassisMat,
      ]
    );
    pod.position.set(sx, 0.44, 0.12);
    pod.castShadow = true;
    bodyPivot.add(pod);

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 1.8),
      standAccentMat
    );
    rail.position.set(sx + (sx > 0 ? 0.22 : -0.22), 0.32, 0.12);
    bodyPivot.add(rail);
  }

  // Tapered Gold + Crimson Nosecone + Front F1 Wing Splitter
  const noseCone = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.28, 0.92),
    trimGoldMat
  );
  noseCone.position.set(0, 0.43, 1.72);
  noseCone.rotation.x = 0.12;
  noseCone.castShadow = true;
  bodyPivot.add(noseCone);

  const frontSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.12, 0.36),
    carbonMat
  );
  frontSplitter.position.set(0, 0.28, 2.08);
  bodyPivot.add(frontSplitter);

  const frontStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.06, 0.12),
    standAccentMat
  );
  frontStripe.position.set(0, 0.29, 2.22);
  bodyPivot.add(frontStripe);

  // Twin Glowing Headlights
  for (const hx of [-0.46, 0.46]) {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.14, 0.16, 12),
      chromeMat
    );
    pod.rotation.x = Math.PI / 2;
    pod.position.set(hx, 0.56, 1.98);
    bodyPivot.add(pod);

    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 12),
      headlightMat
    );
    lens.position.set(hx, 0.56, 2.07);
    bodyPivot.add(lens);
  }

  // Tinted Curved Cockpit Windshield Visor
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.28, 0.12),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
    })
  );
  windshield.position.set(0, 0.78, 1.15);
  windshield.rotation.x = -0.52;
  bodyPivot.add(windshield);

  // Racing Seats (Front Julia + Rear Double-Dash Gunner Deck for House)
  const frontSeatBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.52, 0.16),
    carbonMat
  );
  frontSeatBack.position.set(0, 0.82, -0.08);
  frontSeatBack.rotation.x = -0.15;
  bodyPivot.add(frontSeatBack);

  const rearDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.24, 1.24),
    carbonMat
  );
  rearDeck.position.set(0, 0.62, -1.04);
  bodyPivot.add(rearDeck);

  // Rollbar arch + Rear Tail-lights
  const rollBar = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 8, 18, Math.PI),
    chromeMat
  );
  rollBar.position.set(0, 1.0, -0.18);
  bodyPivot.add(rollBar);

  for (const tx of [-0.55, 0.55]) {
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.1),
      taillightMat
    );
    tail.position.set(tx, 0.6, -1.68);
    bodyPivot.add(tail);
  }

  // Sculpted Stand-Colored Dual-Plane Rear Spoiler Wing
  const spoilerMain = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.11, 0.48),
    standAccentMat
  );
  spoilerMain.position.set(0, 1.32, -1.62);
  spoilerMain.rotation.x = 0.16;
  spoilerMain.castShadow = true;
  bodyPivot.add(spoilerMain);

  for (const sx of [-1.02, 1.02]) {
    const endplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.34, 0.58),
      trimGoldMat
    );
    endplate.position.set(sx, 1.3, -1.6);
    bodyPivot.add(endplate);
  }

  for (const sx of [-0.66, 0.66]) {
    const strut = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.66, 0.22),
      carbonMat
    );
    strut.position.set(sx, 0.98, -1.58);
    bodyPivot.add(strut);
  }

  // Twin Chrome Exhaust Pipes + Dual-Layer Boost Flames
  const outerFlameGeo = new THREE.ConeGeometry(0.22, 1.05, 12);
  outerFlameGeo.rotateX(-Math.PI / 2);
  const innerFlameGeo = new THREE.ConeGeometry(0.11, 0.72, 10);
  innerFlameGeo.rotateX(-Math.PI / 2);

  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
  });

  const flameLeft = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameRight = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameCoreLeft = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  const flameCoreRight = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  flameLeft.visible = false;
  flameRight.visible = false;
  flameCoreLeft.visible = false;
  flameCoreRight.visible = false;

  for (const [idx, ex] of [-0.46, 0.46].entries()) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.17, 0.78, 12),
      chromeMat
    );
    pipe.rotation.x = Math.PI / 2 - 0.22;
    pipe.position.set(ex, 0.68, -1.86);
    bodyPivot.add(pipe);

    const flame = idx === 0 ? flameLeft : flameRight;
    const core = idx === 0 ? flameCoreLeft : flameCoreRight;
    flame.position.set(ex, 0.78, -2.38);
    core.position.set(ex, 0.76, -2.26);
    bodyPivot.add(flame, core);
  }

  // 4 Detailed Racing Wheels
  const frontLeftWheel = buildDetailedWheel(0.43, 0.34, 0xfacc15);
  frontLeftWheel.position.set(-1.05, 0.43, 1.18);
  const frontRightWheel = buildDetailedWheel(0.43, 0.34, 0xfacc15);
  frontRightWheel.position.set(1.05, 0.43, 1.18);
  const rearLeftWheel = buildDetailedWheel(0.52, 0.44, 0xfacc15);
  rearLeftWheel.position.set(-1.12, 0.52, -1.04);
  const rearRightWheel = buildDetailedWheel(0.52, 0.44, 0xfacc15);
  rearRightWheel.position.set(1.12, 0.52, -1.04);
  bodyPivot.add(frontLeftWheel, frontRightWheel, rearLeftWheel, rearRightWheel);

  // Rotating Steering Wheel Group
  const steeringCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.46, 8),
    carbonMat
  );
  steeringCol.rotation.x = -0.55;
  steeringCol.position.set(0, 0.74, 0.9);
  bodyPivot.add(steeringCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, 0.9, 0.74);
  steeringWheel.rotation.x = 0.45;
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.045, 8, 18),
    trimGoldMat
  );
  const wheelCross = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.05, 0.04),
    carbonMat
  );
  steeringWheel.add(wheelRim, wheelCross);
  bodyPivot.add(steeringWheel);

  // Driver 1: JULIA (Expressive Anime Driver with Goggles, Scarf & Hands on Wheel!)
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfad2bc,
    roughness: 0.62,
    metalness: 0.02,
  });
  const juliaJacketMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.45,
    metalness: 0.14,
  });
  const juliaHairMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f16,
    roughness: 0.68,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
  });

  const juliaTorso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.27, 0.36, 4, 10),
    juliaJacketMat
  );
  juliaTorso.position.set(0, 0.88, 0.26);
  juliaTorso.castShadow = true;
  bodyPivot.add(juliaTorso);

  // Flowing Red Scarf trailing in the wind
  const juliaScarf = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.1, 0.62),
    trimGoldMat
  );
  juliaScarf.position.set(0.14, 1.08, -0.02);
  juliaScarf.rotation.x = 0.2;
  bodyPivot.add(juliaScarf);

  // Arms reaching forward to grip steering wheel
  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.075, 0.34, 4, 8),
      juliaJacketMat
    );
    arm.position.set(ax * 0.92, 0.92, 0.5);
    arm.rotation.x = -1.25;
    arm.rotation.z = ax < 0 ? -0.25 : 0.25;
    bodyPivot.add(arm);

    const glove = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 8),
      gloveMat
    );
    glove.position.set(ax * 0.72, 0.91, 0.69);
    bodyPivot.add(glove);
  }

  const juliaHead = new THREE.Group();
  juliaHead.position.set(0, 1.42, 0.26);
  const jHeadSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 14),
    skinMat
  );
  juliaHead.add(jHeadSphere);
  addAnimeEyes(juliaHead, 0x0f172a, 0.28, false);

  const jHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64),
    juliaHairMat
  );
  jHair.rotation.x = -0.32;
  jHair.position.y = 0.04;
  juliaHead.add(jHair);

  // Twin hair tails sweeping backward
  for (const px of [-0.22, 0.22]) {
    const ponytail = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.42, 8),
      juliaHairMat
    );
    ponytail.rotation.x = 1.15;
    ponytail.rotation.z = px < 0 ? 0.35 : -0.35;
    ponytail.position.set(px, 0.02, -0.22);
    juliaHead.add(ponytail);
  }

  // Shiny Teal & Gold Racing Goggles on forehead
  const goggleFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.14, 0.14),
    trimGoldMat
  );
  goggleFrame.position.set(0, 0.13, 0.23);
  const goggleLens = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.09, 0.15),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.1,
      metalness: 0.5,
    })
  );
  goggleLens.position.set(0, 0.13, 0.24);
  juliaHead.add(goggleFrame, goggleLens);
  bodyPivot.add(juliaHead);

  // Co-Pilot 2: DR. GREGORY HOUSE (or Johnny-House with Steel Ball!)
  const houseGroup = new THREE.Group();
  houseGroup.position.set(0, 0.72, -0.96);

  const houseCoatMat = new THREE.MeshStandardMaterial({
    color: hasSteelBall ? 0x38bdf8 : 0x334155,
    roughness: 0.56,
    metalness: 0.12,
  });
  const houseHairMat = new THREE.MeshStandardMaterial({
    color: hasSteelBall ? 0xfacc15 : 0x475569,
    roughness: 0.72,
  });
  const houseTorso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.27, 0.44, 4, 10),
    houseCoatMat
  );
  houseTorso.position.y = 0.38;
  houseTorso.castShadow = true;
  houseGroup.add(houseTorso);

  // White Shirt + Tie / Star Collar
  const shirtV = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.32, 0.08),
    new THREE.MeshStandardMaterial({ color: hasSteelBall ? 0xfde047 : 0xf8fafc })
  );
  shirtV.position.set(0, 0.46, 0.24);
  houseGroup.add(shirtV);

  const houseHead = new THREE.Group();
  houseHead.position.y = 0.88;
  const houseSkull = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 14, 12),
    skinMat
  );
  houseHead.add(houseSkull);
  addAnimeEyes(houseHead, 0x0284c7, 0.255, true);

  const houseHatOrHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hasSteelBall ? houseCoatMat : houseHairMat
  );
  houseHatOrHair.position.y = 0.05;
  houseHead.add(houseHatOrHair);
  houseGroup.add(houseHead);

  // Left arm holding onto rollbar / deck
  const hArmL = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.32, 4, 8),
    houseCoatMat
  );
  hArmL.position.set(-0.3, 0.46, 0.2);
  hArmL.rotation.x = -0.7;
  houseGroup.add(hArmL);

  // Right arm brandishing Flame Cane OR Spinning Steel Ball!
  const hArmR = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.32, 4, 8),
    houseCoatMat
  );
  hArmR.position.set(0.32, 0.56, 0.12);
  hArmR.rotation.z = -0.5;
  houseGroup.add(hArmR);

  if (hasSteelBall) {
    const steelBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.4,
        roughness: 0.16,
        metalness: 0.88,
      })
    );
    steelBall.position.set(0.46, 0.72, 0.18);
    houseGroup.add(steelBall);
  } else {
    const cane = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.035, 1.08, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 })
    );
    cane.position.set(0.42, 0.62, 0.15);
    cane.rotation.z = -0.32;
    houseGroup.add(cane);

    const caneFlameTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.07, 0.07),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.5,
      })
    );
    caneFlameTip.position.set(0.58, 1.08, 0.15);
    houseGroup.add(caneFlameTip);
  }

  bodyPivot.add(houseGroup);

  // Held Item 3D Display Anchor hovering right behind the Kart!
  const heldItemAnchor = new THREE.Group();
  heldItemAnchor.position.set(0, 1.1, -2.25);
  bodyPivot.add(heldItemAnchor);

  const heldItemVisuals: Record<KartItemId, THREE.Group> = {
    red_capsule: createProjectileMesh('red_capsule'),
    lupus_banana: createProjectileMesh('lupus_banana'),
    vicodin_turbo: (() => {
      const g = new THREE.Group();
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.65, 12),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12),
        chromeMat
      );
      cap.position.y = 0.38;
      g.add(bottle, cap);
      return g;
    })(),
    steel_ball_aura: (() => {
      const g = new THREE.Group();
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 14, 12),
        new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: 0x22c55e,
          emissiveIntensity: 0.7,
          roughness: 0.15,
          metalness: 0.85,
        })
      );
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.055, 8, 20),
        trimGoldMat
      );
      orbit.rotation.x = Math.PI / 3;
      g.add(ball, orbit);
      return g;
    })(),
    big_smoke_ak47: createAk47FallbackGroup(),
    big_smoke_molotov: new THREE.Group(),
    sonic_chaos_boost: createChaosEmeraldBoostGroup(),
    tails_power_volley: createTailsChaosRingsGroup(),
    gyro_steel_ball: new THREE.Group(),
    johnny_tusk_nails: new THREE.Group(),
  };

  (Object.values(heldItemVisuals) as THREE.Group[]).forEach((grp) => {
    grp.visible = false;
    heldItemAnchor.add(grp);
  });

  // Drift Spark Clusters (multi-shard starburst at rear tires)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const createSparkCluster = () => {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), sparkMat);
    const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), sparkMat);
    s2.position.set(0.22, 0.18, -0.15);
    const s3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sparkMat);
    s3.position.set(-0.18, 0.24, -0.1);
    g.add(s1, s2, s3);
    g.visible = false;
    return g;
  };
  const sparkLeft = createSparkCluster();
  sparkLeft.position.set(-1.18, 0.25, -1.32);
  const sparkRight = createSparkCluster();
  sparkRight.position.set(1.18, 0.25, -1.32);
  bodyPivot.add(sparkLeft, sparkRight);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.11, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.55;
  auraRing.visible = false;
  bodyPivot.add(auraRing);

  return {
    root,
    bodyPivot,
    shadowMesh,
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    steeringWheel,
    flameLeft,
    flameRight,
    flameCoreLeft,
    flameCoreRight,
    sparkLeft,
    sparkRight,
    sparkMat,
    auraRing,
    juliaHead,
    houseGroup,
    heldItemAnchor,
    heldItemVisuals,
  };
}

// ---------- CJ'S GROVE STREET GREEN CONVERTIBLE LOWRIDER + REAL .GLB MODEL ----------

function createGrovePlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAN ANDREAS', 128, 34);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('GROVE', 128, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLowriderGrilleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 64);
    ctx.stroke();
  }
  for (let y = 0; y <= 64; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildWhitewallLowriderWheel(radius: number, width: number): THREE.Group {
  const g = buildDetailedWheel(radius, width, 0xf1f5f9, false);
  const spinGroup = g.children[0] as THREE.Group;
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.05,
  });
  for (const sx of [-1, 1]) {
    const whiteRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.67, 0.045, 6, 22),
      whiteMat
    );
    whiteRing.rotation.y = Math.PI / 2;
    whiteRing.position.x = sx * (width * 0.49);
    spinGroup.add(whiteRing);
  }
  return g;
}

function rotateBoneInWorldSpace(
  bone: THREE.Object3D | undefined,
  worldAxis: THREE.Vector3,
  angleRad: number
) {
  if (!bone || !bone.parent) return;
  bone.parent.updateMatrixWorld(true);
  const parentWorldQuat = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWorldQuat);
  const worldDelta = new THREE.Quaternion().setFromAxisAngle(
    worldAxis.clone().normalize(),
    angleRad
  );
  const localDelta = parentWorldQuat
    .clone()
    .invert()
    .multiply(worldDelta)
    .multiply(parentWorldQuat);
  bone.quaternion.premultiply(localDelta);
  bone.updateMatrixWorld(true);
}

function createAk47FallbackGroup(): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x854d0e,
    roughness: 0.65,
    metalness: 0.08,
  });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.1, 0.36), steelMat);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.02, 0.4, 8),
    steelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, 0.36);

  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.2), woodMat);
  handguard.position.set(0, 0.005, 0.24);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.25), woodMat);
  stock.position.set(0, -0.025, -0.28);
  stock.rotation.x = 0.12;

  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.08), steelMat);
  mag.position.set(0, -0.14, 0.08);
  mag.rotation.x = -0.32;

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.065), woodMat);
  grip.position.set(0, -0.095, -0.1);
  grip.rotation.x = 0.28;

  g.add(receiver, barrel, handguard, stock, mag, grip);
  return g;
}

function createChaosEmeraldBoostGroup(): THREE.Group {
  const g = new THREE.Group();
  const emerald = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.14,
      metalness: 0.82,
    })
  );
  emerald.scale.set(0.95, 1.25, 0.95);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.065, 8, 22),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.9,
    })
  );
  ring.rotation.x = Math.PI / 3;
  g.add(emerald, ring);
  return g;
}

function createTailsChaosRingsGroup(): THREE.Group {
  const g = new THREE.Group();
  const powerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.088, 10, 26),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.92,
    })
  );
  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.032, 8, 22),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
    })
  );
  const sparkCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.4,
    })
  );
  g.add(powerRing, innerRim, sparkCore);
  return g;
}

function createSteelBallFallbackGroup(diameter = 0.64): THREE.Group {
  const g = new THREE.Group();
  const radius = diameter * 0.5;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 14),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.85,
    })
  );
  const spinRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.18, radius * 0.12, 8, 22),
    new THREE.MeshBasicMaterial({
      color: 0x86efac,
      transparent: true,
      opacity: 0.78,
    })
  );
  spinRing.rotation.x = Math.PI / 3;
  g.add(ball, spinRing);
  return g;
}

function createMolotovFlameTip(scale = 1): THREE.Group {
  const f = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.ConeGeometry(0.1 * scale, 0.28 * scale, 8),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.92,
    })
  );
  outer.position.y = 0.1 * scale;
  const inner = new THREE.Mesh(
    new THREE.ConeGeometry(0.055 * scale, 0.18 * scale, 7),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  inner.position.y = 0.08 * scale;
  f.add(outer, inner);
  return f;
}

function createMolotovFallbackGroup(targetHeight = 0.62): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    emissive: 0x166534,
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88,
  });
  const ragMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.9,
  });
  const fuelMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.34, 12),
    glassMat
  );
  body.position.y = 0.17;
  const fuel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.1, 0.2, 10),
    fuelMat
  );
  fuel.position.y = 0.11;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.095, 0.16, 10),
    glassMat
  );
  neck.position.y = 0.41;
  const rag = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.036, 0.12, 8),
    ragMat
  );
  rag.position.set(0.02, 0.51, 0);
  rag.rotation.z = -0.3;

  const flame = createMolotovFlameTip(1.0);
  flame.position.set(0.04, 0.56, 0);

  g.add(body, fuel, neck, rag, flame);
  g.scale.setScalar(targetHeight / 0.68);
  return g;
}

function normalizeAndStripLightsFromMolotov(
  rawScene: THREE.Object3D,
  targetHeight: number
): THREE.Group {
  const drop: THREE.Object3D[] = [];
  rawScene.traverse((obj) => {
    if (obj instanceof THREE.Light || obj instanceof THREE.Camera) {
      drop.push(obj);
    } else if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.roughness = Math.min(Math.max(m.roughness, 0.2), 0.7);
        }
      }
    }
  });
  for (const d of drop) {
    d.parent?.remove(d);
  }

  rawScene.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(rawScene);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const scale = targetHeight / maxDim;
  rawScene.scale.setScalar(scale);

  rawScene.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(rawScene);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  rawScene.position.set(-center.x, -scaledBox.min.y, -center.z);

  const wrapper = new THREE.Group();
  wrapper.add(rawScene);

  const flame = createMolotovFlameTip(Math.max(0.65, targetHeight * 1.45));
  flame.position.set(0, Math.max(0.32, scaledBox.max.y - scaledBox.min.y - 0.04), 0);
  wrapper.add(flame);
  return wrapper;
}

function createTuskNailsGroup(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const nailMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xec4899,
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.72,
  });
  const spinRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.86,
  });
  const goldRingMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.85,
  });

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.048, 8, 24),
    spinRingMat
  );
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.036, 8, 20),
    goldRingMat
  );
  innerRing.rotation.x = Math.PI / 3;
  g.add(outerRing, innerRing);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const nail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 8), nailMat);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.06);
    g.add(nail);
  }
  g.scale.setScalar(scale);
  return g;
}

function createMolotovBlastMesh(): THREE.Group {
  const g = new THREE.Group();
  const domeMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    domeMat
  );
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 12, 8),
    coreMat
  );
  core.position.y = 0.55;

  const shockRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.6, 26), ringMat);
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.y = 0.06;

  g.add(dome, core, shockRing);

  const tongueGeo = new THREE.ConeGeometry(0.45, 2.1, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tongue = new THREE.Mesh(tongueGeo, i % 2 === 0 ? domeMat : coreMat);
    tongue.position.set(Math.cos(a) * 1.45, 0.85, Math.sin(a) * 1.45);
    tongue.rotation.z = -Math.cos(a) * 0.35;
    tongue.rotation.x = Math.sin(a) * 0.35;
    g.add(tongue);
  }
  return g;
}

interface KhrSpecGlossDef {
  diffuseFactor?: [number, number, number, number];
  diffuseTexture?: { index: number; texCoord?: number; extensions?: Record<string, unknown> };
  specularFactor?: [number, number, number];
  glossinessFactor?: number;
  specularGlossinessTexture?: {
    index: number;
    texCoord?: number;
    extensions?: Record<string, unknown>;
  };
}

function createCompatGltfLoader(): GLTFLoader {
  const loader = new GLTFLoader();
  loader.register((parser) => ({
    name: 'KHR_materials_pbrSpecularGlossiness',
    getMaterialType(materialIndex: number) {
      const matDef = parser.json?.materials?.[materialIndex];
      return matDef?.extensions?.KHR_materials_pbrSpecularGlossiness
        ? THREE.MeshPhysicalMaterial
        : null;
    },
    extendMaterialParams(
      materialIndex: number,
      materialParams: Record<string, unknown>
    ) {
      const ext = parser.json?.materials?.[materialIndex]?.extensions
        ?.KHR_materials_pbrSpecularGlossiness as KhrSpecGlossDef | undefined;
      if (!ext) return null;

      const pending: Array<Promise<unknown>> = [];
      materialParams.metalness = 0.0;

      const diffuse = ext.diffuseFactor;
      if (diffuse) {
        materialParams.color = new THREE.Color(diffuse[0], diffuse[1], diffuse[2]);
        if (diffuse[3] !== undefined && diffuse[3] < 1.0) {
          materialParams.opacity = diffuse[3];
        }
      } else {
        materialParams.color = new THREE.Color(1, 1, 1);
      }

      if (ext.diffuseTexture) {
        pending.push(
          parser.assignTexture(
            materialParams,
            'map',
            ext.diffuseTexture,
            THREE.SRGBColorSpace
          )
        );
      }

      const glossiness =
        ext.glossinessFactor !== undefined ? ext.glossinessFactor : 1.0;
      materialParams.roughness = THREE.MathUtils.clamp(1.0 - glossiness, 0.04, 1.0);

      const spec = ext.specularFactor;
      materialParams.specularColor = spec
        ? new THREE.Color(spec[0], spec[1], spec[2])
        : new THREE.Color(1, 1, 1);
      materialParams.specularIntensity = 1.0;

      if (ext.specularGlossinessTexture) {
        pending.push(
          parser.assignTexture(
            materialParams,
            'specularColorMap',
            ext.specularGlossinessTexture,
            THREE.SRGBColorSpace
          )
        );
      }

      return pending.length > 0 ? Promise.all(pending) : Promise.resolve();
    },
  }));
  return loader;
}

function normalizeAndStripLightsFromSteelBall(
  rawScene: THREE.Object3D,
  diameter: number
): THREE.Group {
  const lights: THREE.Light[] = [];
  rawScene.traverse((obj) => {
    if (obj instanceof THREE.Light) {
      lights.push(obj);
    } else if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshPhysicalMaterial && m.specularIntensity > 0) {
          m.roughness = Math.min(Math.max(m.roughness, 0.08), 0.28);
          m.clearcoat = Math.max(m.clearcoat, 0.45);
          m.clearcoatRoughness = 0.1;
        } else if (m instanceof THREE.MeshStandardMaterial) {
          m.roughness = Math.min(Math.max(m.roughness, 0.14), 0.35);
          m.metalness = Math.max(m.metalness, 0.78);
        }
      }
    }
  });
  for (const l of lights) {
    l.parent?.remove(l);
  }

  rawScene.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(rawScene);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
  const scale = maxDim > 0.001 ? diameter / maxDim : 1;
  rawScene.scale.setScalar(scale);

  rawScene.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(rawScene);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  rawScene.position.sub(center);

  const wrapper = new THREE.Group();
  wrapper.add(rawScene);
  return wrapper;
}

function loadGyroSteelBallInto(
  targetGroup: THREE.Group,
  diameter: number,
  isDisposed: () => boolean,
  withAuraRing = false
): void {
  targetGroup.clear();
  const fallback = createSteelBallFallbackGroup(diameter);
  targetGroup.add(fallback);

  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  const loader = createCompatGltfLoader();
  loader.load(
    resolveAssetUrl('models/gyro_steel_ball.glb'),
    (gltf) => {
      if (isDisposed()) {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
        });
        return;
      }
      targetGroup.remove(fallback);
      const ballWrap = normalizeAndStripLightsFromSteelBall(gltf.scene, diameter);
      targetGroup.add(ballWrap);
      if (withAuraRing) {
        const aura = new THREE.Mesh(
          new THREE.TorusGeometry(diameter * 0.78, diameter * 0.075, 8, 24),
          new THREE.MeshBasicMaterial({
            color: 0x4ade80,
            transparent: true,
            opacity: 0.78,
          })
        );
        aura.rotation.x = Math.PI / 3;
        targetGroup.add(aura);
      }
    },
    undefined,
    () => {
      // Keep emerald Steel Ball fallback if offline
    }
  );
}

interface GyroSkeletonRig {
  hipsCenter: THREE.Bone;
  upperBody: THREE.Bone;
  chest: THREE.Bone;
  upperChest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  leftShoulder: THREE.Bone;
  leftElbow: THREE.Bone;
  leftWrist: THREE.Bone;
  rightShoulder: THREE.Bone;
  rightElbow: THREE.Bone;
  rightWrist: THREE.Bone;
  leftHip: THREE.Bone;
  leftKnee: THREE.Bone;
  leftAnkle: THREE.Bone;
  rightHip: THREE.Bone;
  rightKnee: THREE.Bone;
  rightAnkle: THREE.Bone;
  capeRoots: THREE.Bone[];
  capeMids: THREE.Bone[];
  bindQuats: Map<THREE.Bone, THREE.Quaternion>;
}

function extractGyroSkeletonRig(model: THREE.Object3D): GyroSkeletonRig | null {
  let skeletonBones: THREE.Bone[] | null = null;
  model.traverse((obj) => {
    if (
      !skeletonBones &&
      obj instanceof THREE.SkinnedMesh &&
      obj.skeleton &&
      obj.skeleton.bones.length >= 200
    ) {
      skeletonBones = obj.skeleton.bones;
    }
  });
  if (!skeletonBones) return null;

  const bones: THREE.Bone[] = skeletonBones;
  const req = [2, 4, 5, 6, 7, 8, 61, 63, 65, 97, 99, 101, 188, 189, 190, 194, 195, 196];
  if (req.some((idx) => !bones[idx])) return null;

  const capeRootIds = [130, 138, 146, 154, 162, 170, 178];
  const capeMidIds = [131, 139, 147, 155, 163, 171, 179];
  const capeRoots = capeRootIds.map((idx) => bones[idx]).filter(Boolean);
  const capeMids = capeMidIds.map((idx) => bones[idx]).filter(Boolean);

  const trackedBones = [
    bones[2],
    bones[4],
    bones[5],
    bones[6],
    bones[7],
    bones[8],
    bones[61],
    bones[63],
    bones[65],
    bones[97],
    bones[99],
    bones[101],
    bones[188],
    bones[189],
    bones[190],
    bones[194],
    bones[195],
    bones[196],
    ...capeRoots,
    ...capeMids,
  ];

  const bindQuats = new Map<THREE.Bone, THREE.Quaternion>();
  for (const b of trackedBones) {
    bindQuats.set(b, b.quaternion.clone());
  }

  return {
    hipsCenter: bones[2],
    upperBody: bones[4],
    chest: bones[5],
    upperChest: bones[6],
    neck: bones[7],
    head: bones[8],
    leftShoulder: bones[61],
    leftElbow: bones[63],
    leftWrist: bones[65],
    rightShoulder: bones[97],
    rightElbow: bones[99],
    rightWrist: bones[101],
    leftHip: bones[188],
    leftKnee: bones[189],
    leftAnkle: bones[190],
    rightHip: bones[194],
    rightKnee: bones[195],
    rightAnkle: bones[196],
    capeRoots,
    capeMids,
    bindQuats,
  };
}

const _ikSPos = new THREE.Vector3();
const _ikEPos = new THREE.Vector3();
const _ikWPos = new THREE.Vector3();
const _ikToTarget = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPoleVec = new THREE.Vector3();
const _ikProjPole = new THREE.Vector3();
const _ikDesiredElbow = new THREE.Vector3();
const _ikCurDir = new THREE.Vector3();
const _ikWantDir = new THREE.Vector3();
const _ikRotWorld = new THREE.Quaternion();
const _ikParentWorldQuat = new THREE.Quaternion();
const _ikInvParent = new THREE.Quaternion();
const _ikLocalDelta = new THREE.Quaternion();

function aimBoneTowardWorld(
  bone: THREE.Object3D,
  childBone: THREE.Object3D,
  targetWorldPos: THREE.Vector3
): void {
  if (!bone.parent) return;
  bone.parent.updateMatrixWorld(true);
  bone.getWorldPosition(_ikSPos);
  childBone.getWorldPosition(_ikEPos);

  _ikCurDir.copy(_ikEPos).sub(_ikSPos);
  _ikWantDir.copy(targetWorldPos).sub(_ikSPos);
  if (_ikCurDir.lengthSq() < 1e-8 || _ikWantDir.lengthSq() < 1e-8) return;
  _ikCurDir.normalize();
  _ikWantDir.normalize();

  _ikRotWorld.setFromUnitVectors(_ikCurDir, _ikWantDir);
  bone.parent.getWorldQuaternion(_ikParentWorldQuat);
  _ikInvParent.copy(_ikParentWorldQuat).invert();
  _ikLocalDelta.copy(_ikInvParent).multiply(_ikRotWorld).multiply(_ikParentWorldQuat);
  bone.quaternion.premultiply(_ikLocalDelta);
  bone.updateMatrixWorld(true);
}

function solveTwoBoneArmIK(
  shoulder: THREE.Object3D,
  elbow: THREE.Object3D,
  wrist: THREE.Object3D,
  targetWorld: THREE.Vector3,
  poleWorld: THREE.Vector3
): void {
  if (!shoulder.parent) return;
  shoulder.parent.updateMatrixWorld(true);
  shoulder.getWorldPosition(_ikSPos);
  elbow.getWorldPosition(_ikEPos);
  wrist.getWorldPosition(_ikWPos);

  const len1 = _ikSPos.distanceTo(_ikEPos);
  const len2 = _ikEPos.distanceTo(_ikWPos);
  if (len1 < 1e-4 || len2 < 1e-4) return;

  _ikToTarget.copy(targetWorld).sub(_ikSPos);
  const dist = THREE.MathUtils.clamp(
    _ikToTarget.length(),
    Math.abs(len1 - len2) + 0.01,
    len1 + len2 - 0.004
  );
  _ikDir.copy(_ikToTarget).normalize();

  _ikPoleVec.copy(poleWorld).sub(_ikSPos);
  _ikProjPole.copy(_ikPoleVec).addScaledVector(_ikDir, -_ikPoleVec.dot(_ikDir));
  if (_ikProjPole.lengthSq() < 1e-6) {
    _ikProjPole.set(0, -1, 0);
  } else {
    _ikProjPole.normalize();
  }

  const cosAngle = THREE.MathUtils.clamp(
    (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist),
    -1,
    1
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));
  _ikDesiredElbow
    .copy(_ikSPos)
    .addScaledVector(_ikDir, len1 * cosAngle)
    .addScaledVector(_ikProjPole, len1 * sinAngle);

  aimBoneTowardWorld(shoulder, elbow, _ikDesiredElbow);
  aimBoneTowardWorld(elbow, wrist, targetWorld);
}

interface BigSmokeSkeletonRig {
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  head: THREE.Bone;
  leftShoulder: THREE.Bone;
  leftElbow: THREE.Bone;
  leftHand: THREE.Bone;
  rightShoulder: THREE.Bone;
  rightElbow: THREE.Bone;
  rightHand: THREE.Bone;
  leftThigh: THREE.Bone;
  leftKnee: THREE.Bone;
  rightThigh: THREE.Bone;
  rightKnee: THREE.Bone;
  bindQuats: Map<THREE.Bone, THREE.Quaternion>;
}

export function repairCjModelSkinWeights(model: THREE.Object3D): void {
  const normName = (s: string) => s.replace(/[\s_]+/g, '_').toLowerCase();
  model.traverse((obj) => {
    if (!(obj instanceof THREE.SkinnedMesh) || !obj.skeleton) return;
    const bones = obj.skeleton.bones;
    const findBoneIdx = (target: string) =>
      bones.findIndex((b) => normName(b.name).includes(target));

    const groundIdx = findBoneIdx('root_ground_01');
    const rootJointIdx = findBoneIdx('rootjoint');
    const leftAnkleIdx = findBoneIdx('leg_left_ankle_05');
    const rightAnkleIdx = findBoneIdx('leg_right_ankle_09');
    const leftKneeIdx = findBoneIdx('leg_left_knee_04');
    const rightKneeIdx = findBoneIdx('leg_right_knee_08');
    if (leftAnkleIdx < 0 || rightAnkleIdx < 0) return;

    const posAttr = obj.geometry.getAttribute('position');
    const skinIdxAttr = obj.geometry.getAttribute('skinIndex');
    const skinWAttr = obj.geometry.getAttribute('skinWeight');
    if (!posAttr || !skinIdxAttr || !skinWAttr) return;

    const isLegsMesh = obj.name.toLowerCase().includes('legs');
    let modified = false;
    for (let i = 0; i < posAttr.count; i++) {
      let hasBadRoot = false;
      for (let k = 0; k < 4; k++) {
        const bi = skinIdxAttr.getComponent(i, k);
        const bw = skinWAttr.getComponent(i, k);
        if (bw > 0.001 && (bi === groundIdx || bi === rootJointIdx)) {
          hasBadRoot = true;
          break;
        }
      }
      if (!hasBadRoot) continue;

      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const isLeft = x >= 0;
      const targetIdx =
        isLegsMesh && y > 4.5
          ? isLeft && leftKneeIdx >= 0
            ? leftKneeIdx
            : !isLeft && rightKneeIdx >= 0
            ? rightKneeIdx
            : isLeft
            ? leftAnkleIdx
            : rightAnkleIdx
          : isLeft
          ? leftAnkleIdx
          : rightAnkleIdx;

      skinIdxAttr.setXYZW(i, targetIdx, 0, 0, 0);
      skinWAttr.setXYZW(i, 1, 0, 0, 0);
      modified = true;
    }

    if (modified) {
      skinIdxAttr.needsUpdate = true;
      skinWAttr.needsUpdate = true;
    }
  });
}

function rigBigSmokeCutsceneToSkinnedMesh(
  root: THREE.Object3D
): BigSmokeSkeletonRig | null {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  let sourceMesh: THREE.Mesh | null = null;
  root.traverse((obj) => {
    if (!sourceMesh && obj instanceof THREE.Mesh && obj.geometry) {
      sourceMesh = obj;
    }
  });
  if (!sourceMesh) return null;

  const mesh = sourceMesh as THREE.Mesh;
  mesh.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  const normalMat = new THREE.Matrix3().getNormalMatrix(toRoot);

  const geom = mesh.geometry.clone();
  const posAttr = geom.attributes.position as THREE.BufferAttribute;
  const normAttr = geom.attributes.normal as THREE.BufferAttribute | undefined;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(toRoot);
    posAttr.setXYZ(i, v.x, v.y, v.z);
    if (normAttr) {
      n.fromBufferAttribute(normAttr, i).applyMatrix3(normalMat).normalize();
      normAttr.setXYZ(i, n.x, n.y, n.z);
    }
  }
  posAttr.needsUpdate = true;
  if (normAttr) normAttr.needsUpdate = true;
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  const bbox = geom.boundingBox!;
  const minY = bbox.min.y;
  const meshH = Math.max(1e-3, bbox.max.y - bbox.min.y);
  // Reference model proportions map cleanly onto 0..159.4 regardless of node transforms
  const normS = meshH / 159.4;

  const skinIndices = new Uint16Array(posAttr.count * 4);
  const skinWeights = new Float32Array(posAttr.count * 4);

  const smoothstep01 = (edge0: number, edge1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i) / normS;
    const ny = (posAttr.getY(i) - minY) / normS;
    const ax = Math.abs(nx);

    let b0 = 0;
    let b1 = 0;
    let w0 = 1;
    let w1 = 0;

    if ((ny >= 70 && ax > 21.4) || (ny >= 60 && ax > 34)) {
      // A-pose arms & fingertips -> chest (2), shoulder (4/7), elbow (5/8), hand (6/9)
      const isLeft = nx > 0;
      const sh = isLeft ? 4 : 7;
      const el = isLeft ? 5 : 8;
      const hd = isLeft ? 6 : 9;
      if (ax < 26.5) {
        const t = smoothstep01(21.4, 26.5, ax);
        b0 = 2;
        w0 = 1 - t;
        b1 = sh;
        w1 = t;
      } else if (ax < 38.5) {
        const t = smoothstep01(29.5, 38.5, ax);
        b0 = sh;
        w0 = 1 - t;
        b1 = el;
        w1 = t;
      } else {
        const t = smoothstep01(42.5, 48.5, ax);
        b0 = el;
        w0 = 1 - t;
        b1 = hd;
        w1 = t;
      }
    } else if (ny < 68) {
      // Lower body & wide pants -> hips (0), thighs (10/12), knees (11/13)
      const isLeft = nx >= 0;
      const thigh = isLeft ? 10 : 12;
      const knee = isLeft ? 11 : 13;
      if (ny >= 56) {
        const t = smoothstep01(56, 68, ny);
        b0 = thigh;
        w0 = 1 - t;
        b1 = 0;
        w1 = t;
      } else if (ny >= 26) {
        const t = smoothstep01(26, 44, ny);
        b0 = knee;
        w0 = 1 - t;
        b1 = thigh;
        w1 = t;
      } else {
        b0 = knee;
        w0 = 1;
      }
    } else if (ny < 84) {
      const t = smoothstep01(70, 84, ny);
      b0 = 0;
      w0 = 1 - t;
      b1 = 1;
      w1 = t;
    } else if (ny < 105) {
      const t = smoothstep01(86, 104, ny);
      b0 = 1;
      w0 = 1 - t;
      b1 = 2;
      w1 = t;
    } else if (ny < 126) {
      b0 = 2;
      w0 = 1;
    } else {
      const t = smoothstep01(126, 132, ny);
      b0 = 2;
      w0 = 1 - t;
      b1 = 3;
      w1 = t;
    }

    const base = i * 4;
    skinIndices[base] = b0;
    skinIndices[base + 1] = b1;
    skinWeights[base] = w0;
    skinWeights[base + 1] = w1;
  }

  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  // Build 14-bone hierarchy scaled cleanly into geom local coordinates
  const hips = new THREE.Bone();
  hips.position.set(0, minY + 65 * normS, 0);

  const spine = new THREE.Bone();
  spine.position.set(0, 19 * normS, 0);
  hips.add(spine);

  const chest = new THREE.Bone();
  chest.position.set(0, 22 * normS, 0);
  spine.add(chest);

  const head = new THREE.Bone();
  head.position.set(0, 23 * normS, 0);
  chest.add(head);

  const leftShoulder = new THREE.Bone();
  leftShoulder.position.set(20.5 * normS, 8 * normS, -1.5 * normS);
  chest.add(leftShoulder);

  const leftElbow = new THREE.Bone();
  leftElbow.position.set(14.0 * normS, -16 * normS, 1.5 * normS);
  leftShoulder.add(leftElbow);

  const leftHand = new THREE.Bone();
  leftHand.position.set(12.5 * normS, -16 * normS, 1.0 * normS);
  leftElbow.add(leftHand);

  const rightShoulder = new THREE.Bone();
  rightShoulder.position.set(-20.5 * normS, 8 * normS, -1.5 * normS);
  chest.add(rightShoulder);

  const rightElbow = new THREE.Bone();
  rightElbow.position.set(-14.0 * normS, -16 * normS, 1.5 * normS);
  rightShoulder.add(rightElbow);

  const rightHand = new THREE.Bone();
  rightHand.position.set(-12.5 * normS, -16 * normS, 1.0 * normS);
  rightElbow.add(rightHand);

  const leftThigh = new THREE.Bone();
  leftThigh.position.set(11.0 * normS, -1 * normS, 0);
  hips.add(leftThigh);

  const leftKnee = new THREE.Bone();
  leftKnee.position.set(0.5 * normS, -30 * normS, 0);
  leftThigh.add(leftKnee);

  const rightThigh = new THREE.Bone();
  rightThigh.position.set(-11.0 * normS, -1 * normS, 0);
  hips.add(rightThigh);

  const rightKnee = new THREE.Bone();
  rightKnee.position.set(-0.5 * normS, -30 * normS, 0);
  rightThigh.add(rightKnee);

  const bones = [
    hips,
    spine,
    chest,
    head,
    leftShoulder,
    leftElbow,
    leftHand,
    rightShoulder,
    rightElbow,
    rightHand,
    leftThigh,
    leftKnee,
    rightThigh,
    rightKnee,
  ];

  const skinned = new THREE.SkinnedMesh(geom, mesh.material);
  skinned.castShadow = true;
  skinned.frustumCulled = false;
  skinned.normalizeSkinWeights();
  skinned.add(hips);
  const skeleton = new THREE.Skeleton(bones);
  skinned.updateMatrixWorld(true);
  skinned.bind(skeleton);

  root.clear();
  root.add(skinned);

  const bindQuats = new Map<THREE.Bone, THREE.Quaternion>();
  for (const b of bones) {
    bindQuats.set(b, b.quaternion.clone());
  }

  return {
    hips,
    spine,
    chest,
    head,
    leftShoulder,
    leftElbow,
    leftHand,
    rightShoulder,
    rightElbow,
    rightHand,
    leftThigh,
    leftKnee,
    rightThigh,
    rightKnee,
    bindQuats,
  };
}

export function buildCjConvertibleKart(
  maxAnisotropy: number,
  standAccentHex: string
): HeroKartRig {
  const root = new THREE.Group();
  const shadowMesh = createContactShadowMesh(1.75, 2.65);
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const greenPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b7650,
    roughness: 0.22,
    metalness: 0.46,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
  });
  const greenTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2a573a,
    roughness: 0.35,
    metalness: 0.38,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });
  const tanLeatherMat = new THREE.MeshStandardMaterial({
    color: 0xd6cab3,
    roughness: 0.68,
    metalness: 0.04,
  });
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.25,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.75,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.5,
    roughness: 0.18,
  });
  const standAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(standAccentHex),
    emissive: new THREE.Color(standAccentHex),
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.75,
  });

  // Lower Chassis Floorpan
  const floorPan = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.22, 4.18),
    dashMat
  );
  floorPan.position.set(0, 0.28, 0.0);
  floorPan.castShadow = true;
  bodyPivot.add(floorPan);

  // Classic 60s Impala / Savanna Long Hood (Front Half)
  const frontHood = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.46, 1.58),
    greenPaintMat
  );
  frontHood.position.set(0, 0.58, 1.28);
  frontHood.castShadow = true;
  bodyPivot.add(frontHood);

  // Subtle hood crease trim
  const hoodCrease = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.05, 1.48),
    chromeMat
  );
  hoodCrease.position.set(0, 0.82, 1.28);
  bodyPivot.add(hoodCrease);

  // Open Convertible Left & Right Side Doors / Quarter Panels
  for (const sx of [-0.91, 0.91]) {
    const sidePanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.5, 2.58),
      greenPaintMat
    );
    sidePanel.position.set(sx, 0.6, -0.78);
    sidePanel.castShadow = true;
    bodyPivot.add(sidePanel);

    // Chrome side trim molding along door & fender
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 4.02),
      chromeMat
    );
    trim.position.set(sx + (sx > 0 ? 0.1 : -0.1), 0.64, 0.0);
    bodyPivot.add(trim);

    // Side Mirror (like screenshot!)
    const mirrorArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.05, 0.05),
      chromeMat
    );
    mirrorArm.position.set(sx + (sx > 0 ? 0.14 : -0.14), 0.86, 0.56);
    const mirrorCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.11, 0.08),
      chromeMat
    );
    mirrorCap.position.set(sx + (sx > 0 ? 0.21 : -0.21), 0.89, 0.54);
    bodyPivot.add(mirrorArm, mirrorCap);
  }

  // Rear Trunk Deck
  const rearTrunk = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 0.46, 1.08),
    greenPaintMat
  );
  rearTrunk.position.set(0, 0.59, -1.54);
  rearTrunk.castShadow = true;
  bodyPivot.add(rearTrunk);

  const trunkCrease = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.05, 0.92),
    greenTrimMat
  );
  trunkCrease.position.set(0, 0.83, -1.54);
  bodyPivot.add(trunkCrease);

  // Wide Chrome Front Bumper & Quad Headlight Grille (faithful to Savanna screenshot!)
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.24, 0.28),
    chromeMat
  );
  frontBumper.position.set(0, 0.36, 2.12);
  frontBumper.castShadow = true;
  bodyPivot.add(frontBumper);

  const grilleFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.32, 0.12),
    chromeMat
  );
  grilleFrame.position.set(0, 0.6, 2.06);
  bodyPivot.add(grilleFrame);

  const grilleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.24, 0.14),
    new THREE.MeshStandardMaterial({
      map: createLowriderGrilleTexture(maxAnisotropy),
      roughness: 0.35,
      metalness: 0.6,
    })
  );
  grilleMesh.position.set(0, 0.6, 2.07);
  bodyPivot.add(grilleMesh);

  for (const hx of [-0.78, -0.52, 0.52, 0.78]) {
    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.12, 12),
      chromeMat
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(hx, 0.6, 2.1);
    bodyPivot.add(bezel);

    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.092, 12),
      headlightMat
    );
    lens.position.set(hx, 0.6, 2.17);
    bodyPivot.add(lens);
  }

  // Rear Chrome Bumper, Taillights & "GROVE" San Andreas Plate
  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.22, 0.26),
    chromeMat
  );
  rearBumper.position.set(0, 0.36, -2.1);
  bodyPivot.add(rearBumper);

  const grovePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.26, 0.06),
    new THREE.MeshStandardMaterial({
      map: createGrovePlateTexture(maxAnisotropy),
      roughness: 0.35,
    })
  );
  grovePlate.position.set(0, 0.58, -2.09);
  grovePlate.rotation.y = Math.PI;
  bodyPivot.add(grovePlate);

  for (const tx of [-0.72, -0.5, 0.5, 0.72]) {
    const tail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.1, 10),
      taillightMat
    );
    tail.rotation.x = Math.PI / 2;
    tail.position.set(tx, 0.62, -2.08);
    bodyPivot.add(tail);
  }

  // Raked Chrome-Framed Convertible Windshield + Rearview Mirror
  const windshieldGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.44, 0.06),
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
    })
  );
  windshieldGlass.position.set(0, 0.98, 0.54);
  windshieldGlass.rotation.x = -0.58;
  bodyPivot.add(windshieldGlass);

  const windshieldTopBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.84, 0.06, 0.09),
    chromeMat
  );
  windshieldTopBar.position.set(0, 1.15, 0.42);
  bodyPivot.add(windshieldTopBar);

  for (const px of [-0.88, 0.88]) {
    const aPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.46, 0.08),
      chromeMat
    );
    aPillar.position.set(px, 0.98, 0.54);
    aPillar.rotation.x = -0.58;
    bodyPivot.add(aPillar);
  }

  const rearviewMirror = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.07, 0.06),
    dashMat
  );
  rearviewMirror.position.set(0, 1.09, 0.42);
  bodyPivot.add(rearviewMirror);

  // Dashboard + Tan Leather Front & Rear Convertible Bench Seats
  const dashboard = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.24, 0.34),
    dashMat
  );
  dashboard.position.set(0, 0.72, 0.58);
  bodyPivot.add(dashboard);

  const frontBenchCushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.18, 0.58),
    tanLeatherMat
  );
  frontBenchCushion.position.set(0, 0.42, 0.0);
  bodyPivot.add(frontBenchCushion);

  const frontBenchBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.46, 0.16),
    tanLeatherMat
  );
  frontBenchBack.position.set(0, 0.66, -0.26);
  frontBenchBack.rotation.x = -0.16;
  bodyPivot.add(frontBenchBack);

  const rearBenchCushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.18, 0.52),
    tanLeatherMat
  );
  rearBenchCushion.position.set(0, 0.42, -0.74);
  bodyPivot.add(rearBenchCushion);

  const rearBenchBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.44, 0.16),
    tanLeatherMat
  );
  rearBenchBack.position.set(0, 0.66, -0.98);
  rearBenchBack.rotation.x = -0.15;
  bodyPivot.add(rearBenchBack);

  // Left-Hand Drive Steering Column & Lowrider Chain/Chrome Steering Wheel
  const steeringCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.44, 8),
    chromeMat
  );
  steeringCol.rotation.x = -0.58;
  steeringCol.position.set(-0.36, 0.76, 0.41);
  bodyPivot.add(steeringCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.36, 0.89, 0.27);
  steeringWheel.rotation.x = 0.46;
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.036, 8, 18),
    chromeMat
  );
  const wheelCross = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.045, 0.035),
    dashMat
  );
  steeringWheel.add(wheelRim, wheelCross);
  bodyPivot.add(steeringWheel);

  // Twin Chrome Exhausts + Dual-Layer Boost Flames
  const outerFlameGeo = new THREE.ConeGeometry(0.2, 1.05, 12);
  outerFlameGeo.rotateX(-Math.PI / 2);
  const innerFlameGeo = new THREE.ConeGeometry(0.1, 0.72, 10);
  innerFlameGeo.rotateX(-Math.PI / 2);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  const flameLeft = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameRight = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameCoreLeft = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  const flameCoreRight = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  flameLeft.visible = false;
  flameRight.visible = false;
  flameCoreLeft.visible = false;
  flameCoreRight.visible = false;

  for (const [idx, ex] of [-0.56, 0.56].entries()) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.45, 10),
      chromeMat
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.25, -2.05);
    bodyPivot.add(pipe);

    const flame = idx === 0 ? flameLeft : flameRight;
    const core = idx === 0 ? flameCoreLeft : flameCoreRight;
    flame.position.set(ex, 0.28, -2.55);
    core.position.set(ex, 0.28, -2.42);
    bodyPivot.add(flame, core);
  }

  // 4 Whitewall Lowrider Tires
  const frontLeftWheel = buildWhitewallLowriderWheel(0.42, 0.3);
  frontLeftWheel.position.set(-1.02, 0.42, 1.32);
  const frontRightWheel = buildWhitewallLowriderWheel(0.42, 0.3);
  frontRightWheel.position.set(1.02, 0.42, 1.32);
  const rearLeftWheel = buildWhitewallLowriderWheel(0.44, 0.32);
  rearLeftWheel.position.set(-1.02, 0.44, -1.36);
  const rearRightWheel = buildWhitewallLowriderWheel(0.44, 0.32);
  rearRightWheel.position.set(1.02, 0.44, -1.36);
  bodyPivot.add(frontLeftWheel, frontRightWheel, rearLeftWheel, rearRightWheel);

  // Driver Anchor (Left Seat): Loads real carl_johnson_cj.glb & poses skeleton!
  const cjAnchor = new THREE.Group();
  cjAnchor.position.set(-0.36, 0.5, -0.06);
  bodyPivot.add(cjAnchor);

  const cjHeadPivot = new THREE.Group();
  cjHeadPivot.position.set(0, 0.62, 0);
  cjAnchor.add(cjHeadPivot);

  // Lightweight fallback visible during instant async .glb load
  const cjFallbackGroup = new THREE.Group();
  const cjSkinMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.72 });
  const cjTankMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
  const cjHairMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.85 });
  const fbTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.36, 4, 10), cjTankMat);
  fbTorso.position.set(0, 0.24, 0);
  const fbHead = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), cjSkinMat);
  fbHead.position.set(0, 0.04, 0.02);
  const fbBuzz = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    cjHairMat
  );
  fbBuzz.position.set(0, 0.06, 0.01);
  cjHeadPivot.add(fbHead, fbBuzz);
  cjFallbackGroup.add(fbTorso);
  cjAnchor.add(cjFallbackGroup);

  // Grip targets mounted onto the rotating steeringWheel rim (left = +X, right = -X in driver frame)
  const leftGripMarker = new THREE.Object3D();
  leftGripMarker.position.set(0.195, 0.015, -0.02);
  const rightGripMarker = new THREE.Object3D();
  rightGripMarker.position.set(-0.195, 0.015, -0.02);
  steeringWheel.add(leftGripMarker, rightGripMarker);

  // Pre-allocated IK & bone-pose math helpers (zero per-frame allocations)
  const _ikTargetL = new THREE.Vector3();
  const _ikTargetR = new THREE.Vector3();
  const _ikPoleL = new THREE.Vector3();
  const _ikPoleR = new THREE.Vector3();
  const _carRightWorld = new THREE.Vector3();
  const _carUpWorld = new THREE.Vector3();
  const _carFwdWorld = new THREE.Vector3();
  const _carBasisMat = new THREE.Matrix4();

  interface CjSkeletonRig {
    spineLower?: THREE.Object3D;
    spineMiddle?: THREE.Object3D;
    spineUpper?: THREE.Object3D;
    neckLower?: THREE.Object3D;
    neckUpper?: THREE.Object3D;
    leftShoulder1?: THREE.Object3D;
    leftShoulder?: THREE.Object3D;
    leftElbow?: THREE.Object3D;
    leftWrist?: THREE.Object3D;
    rightShoulder1?: THREE.Object3D;
    rightShoulder?: THREE.Object3D;
    rightElbow?: THREE.Object3D;
    rightWrist?: THREE.Object3D;
    bindQuats: Map<THREE.Object3D, THREE.Quaternion>;
  }

  let cjSkeleton: CjSkeletonRig | null = null;
  let smokeSkeleton: BigSmokeSkeletonRig | null = null;
  let disposed = false;

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    const loader = createCompatGltfLoader();
    loader.load(
      resolveAssetUrl('models/carl_johnson_cj.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry?.dispose();
            }
          });
          return;
        }

        const cjModel = gltf.scene;
        repairCjModelSkinWeights(cjModel);
        cjModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.72);
                m.metalness = Math.min(m.metalness, 0.08);
              }
            }
          }
        });

        // Normalize CJ scale (~1.38 world units tall standing)
        cjModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(cjModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 1.38;
        const scale = size.y > 0.01 ? targetH / size.y : 0.79;
        cjModel.scale.setScalar(scale);

        // Seat pelvis flush on the tan leather bench with clear windshield sightline
        cjModel.position.set(0, -0.60, 0.02);
        cjAnchor.remove(cjFallbackGroup);
        cjHeadPivot.clear();
        cjAnchor.add(cjModel);
        cjAnchor.updateMatrixWorld(true);

        // GLTFLoader sanitizes spaces in bone names to underscores!
        const pelvis = cjModel.getObjectByName('pelvis_02');
        const leftThigh = cjModel.getObjectByName('leg_left_thigh_03');
        const rightThigh = cjModel.getObjectByName('leg_right_thigh_07');
        const leftKnee = cjModel.getObjectByName('leg_left_knee_04');
        const rightKnee = cjModel.getObjectByName('leg_right_knee_08');

        const spineLower = cjModel.getObjectByName('spine_lower_011');
        const spineMiddle = cjModel.getObjectByName('spine_middle_012');
        const spineUpper = cjModel.getObjectByName('spine_upper_013');
        const neckLower = cjModel.getObjectByName('head_neck_lower_014');
        const neckUpper = cjModel.getObjectByName('head_neck_upper_015');

        const leftShoulder1 = cjModel.getObjectByName('arm_left_shoulder_1_038');
        const leftShoulder = cjModel.getObjectByName('arm_left_shoulder_2_039');
        const leftElbow = cjModel.getObjectByName('arm_left_elbow_040');
        const leftWrist = cjModel.getObjectByName('arm_left_wrist_041');
        const rightShoulder1 = cjModel.getObjectByName('arm_right_shoulder_1_048');
        const rightShoulder = cjModel.getObjectByName('arm_right_shoulder_2_049');
        const rightElbow = cjModel.getObjectByName('arm_right_elbow_050');
        const rightWrist = cjModel.getObjectByName('arm_right_wrist_051');

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);
        const axisZ = new THREE.Vector3(0, 0, 1);

        // Natural relaxed seated legs: slight pelvis tilt, thighs splayed onto cushion, shins vertical in footwell
        rotateBoneInWorldSpace(pelvis, axisX, -0.14);
        rotateBoneInWorldSpace(leftThigh, axisX, -1.26);
        rotateBoneInWorldSpace(rightThigh, axisX, -1.26);
        rotateBoneInWorldSpace(leftThigh, axisY, 0.14);
        rotateBoneInWorldSpace(rightThigh, axisY, -0.14);
        rotateBoneInWorldSpace(leftKnee, axisX, 1.36);
        rotateBoneInWorldSpace(rightKnee, axisX, 1.36);

        // Curl fingers slightly into a natural wheel-gripping fist
        const leftFingers = [
          'arm_left_finger_1a_045',
          'arm_left_finger_1b_046',
          'arm_left_finger_2a_042',
          'arm_left_finger_2b_043',
        ];
        const rightFingers = [
          'arm_right_finger_1a_055',
          'arm_right_finger_1b_056',
          'arm_right_finger_2a_052',
          'arm_right_finger_2b_053',
        ];
        for (const fn of leftFingers) {
          rotateBoneInWorldSpace(cjModel.getObjectByName(fn), axisZ, -0.58);
        }
        for (const fn of rightFingers) {
          rotateBoneInWorldSpace(cjModel.getObjectByName(fn), axisZ, 0.58);
        }

        // Snapshot bind quaternions for all animated upper-body bones
        const bindQuats = new Map<THREE.Object3D, THREE.Quaternion>();
        for (const bone of [
          spineLower,
          spineMiddle,
          spineUpper,
          neckLower,
          neckUpper,
          leftShoulder1,
          leftShoulder,
          leftElbow,
          leftWrist,
          rightShoulder1,
          rightShoulder,
          rightElbow,
          rightWrist,
        ]) {
          if (bone) {
            bindQuats.set(bone, bone.quaternion.clone());
          }
        }

        cjSkeleton = {
          spineLower,
          spineMiddle,
          spineUpper,
          neckLower,
          neckUpper,
          leftShoulder1,
          leftShoulder,
          leftElbow,
          leftWrist,
          rightShoulder1,
          rightShoulder,
          rightElbow,
          rightWrist,
          bindQuats,
        };
      },
      undefined,
      () => {
        // Keep stylish fallback if offline or asset missing
      }
    );
  }

  // Passenger Anchor (Right Seat): Big Smoke riding shotgun!
  const bigSmokeAnchor = new THREE.Group();
  bigSmokeAnchor.position.set(0.35, 0.5, -0.06);
  bodyPivot.add(bigSmokeAnchor);

  const smokeHeadPivot = new THREE.Group();
  smokeHeadPivot.position.set(0, 0.58, 0);
  bigSmokeAnchor.add(smokeHeadPivot);

  const smokeFallbackGroup = new THREE.Group();
  const smokeShirtMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
  const smokeHatMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.65 });
  const smokeTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.29, 0.38, 4, 10), smokeShirtMat);
  smokeTorso.position.set(0, 0.24, 0);
  const smokeFbHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), cjSkinMat);
  smokeFbHead.position.set(0, 0.04, 0.02);
  const smokeHatBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14),
    smokeHatMat
  );
  smokeHatBrim.position.set(0, 0.18, 0.02);
  const smokeHatCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.18, 12),
    smokeHatMat
  );
  smokeHatCrown.position.set(0, 0.27, 0.02);
  smokeHeadPivot.add(smokeFbHead, smokeHatBrim, smokeHatCrown);
  smokeFallbackGroup.add(smokeTorso);
  bigSmokeAnchor.add(smokeFallbackGroup);

  // AK-47 Weapon Mount in Big Smoke's Hands (hidden until grabbed from a ? block!)
  const akMount = new THREE.Group();
  akMount.position.set(0.4, 0.48, 0.34);
  akMount.visible = false;
  bigSmokeAnchor.add(akMount);

  const akPivot = new THREE.Group();
  akMount.add(akPivot);

  // Dual AK-47 grip anchors so Big Smoke's hands physically hold and recoil with the rifle!
  const akTriggerGripMarker = new THREE.Object3D();
  akTriggerGripMarker.position.set(0, -0.05, -0.14);
  const akHandguardGripMarker = new THREE.Object3D();
  akHandguardGripMarker.position.set(0, -0.01, 0.12);
  akPivot.add(akTriggerGripMarker, akHandguardGripMarker);

  const akFallbackGroup = createAk47FallbackGroup();
  akPivot.add(akFallbackGroup);

  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.04, 0.54);
  muzzleFlashGroup.visible = false;
  const flashCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const flashOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.9,
  });
  const flashSphere = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), flashCoreMat);
  const flashConeFwd = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 8), flashOuterMat);
  flashConeFwd.rotation.x = Math.PI / 2;
  flashConeFwd.position.z = 0.22;
  const flashCrossA = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), flashCoreMat);
  const flashCrossB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), flashCoreMat);
  muzzleFlashGroup.add(flashSphere, flashConeFwd, flashCrossA, flashCrossB);
  akPivot.add(muzzleFlashGroup);

  // Lit Molotov Mount in Big Smoke's outer door-side hand (hidden until ? block grants big_smoke_molotov)
  const smokeMolotovMount = new THREE.Group();
  smokeMolotovMount.position.set(0.36, 0.34, 0.12);
  smokeMolotovMount.visible = false;
  bigSmokeAnchor.add(smokeMolotovMount);

  const smokeMolotovPivot = new THREE.Group();
  smokeMolotovMount.add(smokeMolotovPivot);
  const smokeMolotovFallback = createMolotovFallbackGroup(0.44);
  smokeMolotovPivot.add(smokeMolotovFallback);

  const _ikMolotovTarget = new THREE.Vector3();
  const _ikMolotovPole = new THREE.Vector3();

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    const gtaPropLoader = createCompatGltfLoader();
    gtaPropLoader.load(
      resolveAssetUrl('models/gta_sa_big_smoke_cutscene_model.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const smokeModel = gltf.scene;
        smokeModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.72);
                m.metalness = Math.min(m.metalness, 0.08);
              }
            }
          }
        });

        smokeModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(smokeModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 1.4;
        const scale = size.y > 0.01 ? targetH / size.y : 0.0088;

        // Rig Big Smoke's static cutscene mesh into an articulated 14-bone SkinnedMesh at 1:1 scale
        const rigged = rigBigSmokeCutsceneToSkinnedMesh(smokeModel);
        smokeModel.scale.setScalar(scale);
        smokeModel.position.set(0, -0.44, 0.02);

        bigSmokeAnchor.remove(smokeFallbackGroup);
        smokeHeadPivot.clear();
        bigSmokeAnchor.add(smokeModel);
        smokeModel.updateMatrixWorld(true);

        if (rigged) {
          // Seat Big Smoke's thighs onto passenger cushion & drop shins cleanly into footwell
          rigged.hips.rotation.x = -0.08;
          rigged.leftThigh.rotation.set(-1.26, 0, 0.12);
          rigged.rightThigh.rotation.set(-1.26, 0, -0.12);
          rigged.leftKnee.rotation.set(1.36, 0, 0);
          rigged.rightKnee.rotation.set(1.36, 0, 0);
          // Snapshot seated leg rotations into bindQuats so hips/thighs stay seated on pose reset
          rigged.bindQuats.set(rigged.hips, rigged.hips.quaternion.clone());
          rigged.bindQuats.set(rigged.leftThigh, rigged.leftThigh.quaternion.clone());
          rigged.bindQuats.set(rigged.rightThigh, rigged.rightThigh.quaternion.clone());
          rigged.bindQuats.set(rigged.leftKnee, rigged.leftKnee.quaternion.clone());
          rigged.bindQuats.set(rigged.rightKnee, rigged.rightKnee.quaternion.clone());
          smokeSkeleton = rigged;
        }
      },
      undefined,
      () => {
        // Keep stylized Big Smoke fallback if offline
      }
    );

    gtaPropLoader.load(
      resolveAssetUrl('models/low_poly_ak_47__gta_saps2_style.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const akModel = gltf.scene;
        akModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.45);
                m.metalness = Math.min(m.metalness, 0.45);
              }
            }
          }
        });

        akModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(akModel);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.01);
        const targetLen = 0.96;
        const scale = targetLen / maxDim;
        akModel.scale.setScalar(scale);
        akModel.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale + 0.06
        );
        akPivot.remove(akFallbackGroup);
        akPivot.add(akModel);
      },
      undefined,
      () => {
        // Keep stylized AK-47 fallback if offline
      }
    );

    gtaPropLoader.load(
      resolveAssetUrl('models/chicken_gun_molotov.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const molotovWrap = normalizeAndStripLightsFromMolotov(gltf.scene, 0.44);
        smokeMolotovPivot.remove(smokeMolotovFallback);
        smokeMolotovPivot.add(molotovWrap);
      },
      undefined,
      () => {
        // Keep stylized Molotov fallback if offline
      }
    );
  }

  const updateDriverPose = (
    racer: KartRacerState,
    timeSec: number,
    _dt: number
  ) => {
    const steer = THREE.MathUtils.clamp(racer.steerAngle, -1, 1);
    const boosting = racer.boostTimer > 0 || racer.starAuraTimer > 0;
    const speedFactor = THREE.MathUtils.clamp(Math.abs(racer.speed) / 48, 0, 1.2);
    const idleBounce = Math.sin(timeSec * 12) * 0.022 * speedFactor;

    bodyPivot.updateMatrixWorld(true);
    _carBasisMat.extractRotation(bodyPivot.matrixWorld);
    _carRightWorld.setFromMatrixColumn(_carBasisMat, 0).normalize();
    _carUpWorld.setFromMatrixColumn(_carBasisMat, 1).normalize();
    _carFwdWorld.setFromMatrixColumn(_carBasisMat, 2).normalize();

    const lateralLean = steer * 0.14 + (racer.drifting ? racer.driftDir * 0.11 : 0);
    const boostLeanBack = boosting ? -0.12 : 0.03;
    const hopBounce = THREE.MathUtils.clamp(-racer.hopVel * 0.012, -0.12, 0.12);

    // Big Smoke: reveals AK-47 when grabbed OR visibly holds & throws Molotov backward!
    const isDrawing = racer.smokeDrawTimer > 0;
    const isFiring = racer.smokeFireTimer > 0;
    const isThrowingMolotov = racer.smokeMolotovThrowTimer > 0;
    const molotovT = isThrowingMolotov
      ? THREE.MathUtils.clamp(1 - racer.smokeMolotovThrowTimer / 0.72, 0, 1)
      : 0;
    const hasMolotovHeld = racer.heldItem === 'big_smoke_molotov';
    const showMolotovInHand =
      hasMolotovHeld || (isThrowingMolotov && molotovT < 0.46);
    const hasGunOut =
      !isThrowingMolotov &&
      (isDrawing || isFiring || racer.heldItem === 'big_smoke_ak47');
    const drawAlpha = isFiring
      ? 1
      : isDrawing
      ? 1 - Math.pow(THREE.MathUtils.clamp(racer.smokeDrawTimer / 0.18, 0, 1), 2)
      : hasGunOut
      ? 1
      : 0;
    const recoilWave = isFiring ? Math.abs(Math.sin(timeSec * 56)) : 0;

    akMount.visible = hasGunOut;
    if (hasGunOut) {
      akMount.position.set(
        THREE.MathUtils.lerp(0.14, 0.20, drawAlpha),
        THREE.MathUtils.lerp(0.18, 0.39, drawAlpha),
        THREE.MathUtils.lerp(0.14, 0.36, drawAlpha)
      );
      akMount.rotation.set(
        THREE.MathUtils.lerp(0.45, -0.04, drawAlpha) - recoilWave * 0.08,
        THREE.MathUtils.lerp(-0.15, 0.06, drawAlpha),
        0.04
      );
      akPivot.position.z = -recoilWave * 0.11;
      muzzleFlashGroup.visible = isFiring && Math.sin(timeSec * 85) > -0.35;
      muzzleFlashGroup.rotation.z = timeSec * 42;
      muzzleFlashGroup.scale.setScalar(0.95 + recoilWave * 0.55);
    } else {
      akPivot.position.z = 0;
      muzzleFlashGroup.visible = false;
    }

    smokeMolotovMount.visible = showMolotovInHand;
    if (showMolotovInHand) {
      if (isThrowingMolotov) {
        if (molotovT < 0.28) {
          const w = molotovT / 0.28;
          smokeMolotovMount.position.set(
            THREE.MathUtils.lerp(0.36, 0.32, w),
            THREE.MathUtils.lerp(0.34, 0.64, w),
            THREE.MathUtils.lerp(0.12, 0.22, w)
          );
          smokeMolotovMount.rotation.set(-0.4 * w, 0, -0.25 * w);
        } else {
          const t = Math.min(1, (molotovT - 0.28) / 0.18);
          smokeMolotovMount.position.set(
            THREE.MathUtils.lerp(0.32, 0.48, t),
            THREE.MathUtils.lerp(0.64, 0.44, t),
            THREE.MathUtils.lerp(0.22, -0.46, t)
          );
          smokeMolotovMount.rotation.set(-0.4 - t * 1.4, 0, -0.25 - t * 0.5);
        }
      } else {
        smokeMolotovMount.position.set(
          0.36,
          0.34 + Math.sin(timeSec * 6) * 0.025,
          0.12
        );
        smokeMolotovMount.rotation.set(0.12, Math.sin(timeSec * 3) * 0.12, -0.15);
      }
    }

    // Update Big Smoke articulated skeleton (or fallback anchor if still loading)
    bigSmokeAnchor.position.y = 0.5 + idleBounce * 0.35;
    if (smokeSkeleton) {
      for (const [bone, bindQ] of smokeSkeleton.bindQuats.entries()) {
        bone.quaternion.copy(bindQ);
      }
      const groove = Math.sin(timeSec * 4.6) * 0.035;
      rotateBoneInWorldSpace(
        smokeSkeleton.spine,
        _carFwdWorld,
        lateralLean * 0.45
      );
      rotateBoneInWorldSpace(
        smokeSkeleton.spine,
        _carRightWorld,
        boostLeanBack * 0.7 + hopBounce * 0.8 + idleBounce * 0.6
      );

      if (hasMolotovHeld || isThrowingMolotov) {
        const twistYaw = isThrowingMolotov
          ? molotovT < 0.28
            ? THREE.MathUtils.lerp(0.15, -0.35, molotovT / 0.28)
            : molotovT < 0.62
            ? THREE.MathUtils.lerp(-0.35, 0.72, (molotovT - 0.28) / 0.34)
            : THREE.MathUtils.lerp(0.72, 0, (molotovT - 0.62) / 0.38)
          : 0.18;
        rotateBoneInWorldSpace(
          smokeSkeleton.chest,
          _carUpWorld,
          twistYaw - steer * 0.1
        );
        rotateBoneInWorldSpace(
          smokeSkeleton.head,
          _carUpWorld,
          twistYaw * 0.9 - steer * 0.14
        );

        // Inner arm stays relaxed at lap while outer door-side arm (+X) holds & flings Molotov backward!
        rotateBoneInWorldSpace(smokeSkeleton.rightShoulder, _carFwdWorld, 0.38);
        rotateBoneInWorldSpace(smokeSkeleton.rightShoulder, _carRightWorld, -0.16);
        rotateBoneInWorldSpace(smokeSkeleton.rightElbow, _carRightWorld, -0.95);
        rotateBoneInWorldSpace(smokeSkeleton.rightElbow, _carUpWorld, 0.22);

        bigSmokeAnchor.updateMatrixWorld(true);
        smokeMolotovMount.updateMatrixWorld(true);

        if (showMolotovInHand) {
          smokeMolotovMount.getWorldPosition(_ikMolotovTarget);
        } else if (molotovT < 0.65) {
          const f = (molotovT - 0.46) / 0.19;
          _ikMolotovTarget.set(0.48, 0.44 - 0.16 * f, -0.46 - 0.1 * f);
          bigSmokeAnchor.localToWorld(_ikMolotovTarget);
        } else {
          const r = (molotovT - 0.65) / 0.35;
          _ikMolotovTarget.set(
            THREE.MathUtils.lerp(0.48, 0.2, r),
            THREE.MathUtils.lerp(0.28, 0.12, r),
            THREE.MathUtils.lerp(-0.56, 0.16, r)
          );
          bigSmokeAnchor.localToWorld(_ikMolotovTarget);
        }

        _ikMolotovPole.set(0.55, 0.18, -0.18);
        bigSmokeAnchor.localToWorld(_ikMolotovPole);
        rotateBoneInWorldSpace(smokeSkeleton.leftShoulder, _carFwdWorld, -0.45);
        solveTwoBoneArmIK(
          smokeSkeleton.leftShoulder,
          smokeSkeleton.leftElbow,
          smokeSkeleton.leftHand,
          _ikMolotovTarget,
          _ikMolotovPole
        );
      } else if (hasGunOut) {
        rotateBoneInWorldSpace(
          smokeSkeleton.chest,
          _carUpWorld,
          (0.18 - steer * 0.1) * drawAlpha
        );
        rotateBoneInWorldSpace(
          smokeSkeleton.chest,
          _carRightWorld,
          0.1 * drawAlpha - recoilWave * 0.06
        );
        rotateBoneInWorldSpace(
          smokeSkeleton.head,
          _carUpWorld,
          0.16 * drawAlpha - steer * 0.14
        );
        rotateBoneInWorldSpace(
          smokeSkeleton.head,
          _carRightWorld,
          -0.05 + recoilWave * 0.03
        );

        // Dual-hand 2-bone IK gripping pistol grip (outer arm) and handguard (inner arm)
        bigSmokeAnchor.updateMatrixWorld(true);
        akMount.updateMatrixWorld(true);
        akTriggerGripMarker.getWorldPosition(_ikTargetL);
        akHandguardGripMarker.getWorldPosition(_ikTargetR);

        _ikPoleL.set(0.46, 0.02, -0.02);
        _ikPoleR.set(-0.34, -0.02, 0.04);
        bigSmokeAnchor.localToWorld(_ikPoleL);
        bigSmokeAnchor.localToWorld(_ikPoleR);

        // Pre-lower shoulders gently from A-pose before IK so arm twists stay clean
        rotateBoneInWorldSpace(smokeSkeleton.leftShoulder, _carFwdWorld, -0.45);
        rotateBoneInWorldSpace(smokeSkeleton.rightShoulder, _carFwdWorld, 0.45);

        solveTwoBoneArmIK(
          smokeSkeleton.leftShoulder,
          smokeSkeleton.leftElbow,
          smokeSkeleton.leftHand,
          _ikTargetL,
          _ikPoleL
        );
        solveTwoBoneArmIK(
          smokeSkeleton.rightShoulder,
          smokeSkeleton.rightElbow,
          smokeSkeleton.rightHand,
          _ikTargetR,
          _ikPoleR
        );
      } else {
        // Relaxed lowrider cruise posture: arms folded neatly forward inside the cabin
        rotateBoneInWorldSpace(
          smokeSkeleton.chest,
          _carUpWorld,
          -steer * 0.16 + groove * 0.6
        );
        rotateBoneInWorldSpace(
          smokeSkeleton.head,
          _carUpWorld,
          -steer * 0.24 + Math.sin(timeSec * 2.1) * 0.06
        );
        rotateBoneInWorldSpace(
          smokeSkeleton.head,
          _carRightWorld,
          0.04 + groove
        );

        rotateBoneInWorldSpace(smokeSkeleton.leftShoulder, _carFwdWorld, -0.38);
        rotateBoneInWorldSpace(smokeSkeleton.leftShoulder, _carRightWorld, -0.16);
        rotateBoneInWorldSpace(smokeSkeleton.leftElbow, _carRightWorld, -0.95);
        rotateBoneInWorldSpace(smokeSkeleton.leftElbow, _carUpWorld, -0.22);

        rotateBoneInWorldSpace(smokeSkeleton.rightShoulder, _carFwdWorld, 0.38);
        rotateBoneInWorldSpace(smokeSkeleton.rightShoulder, _carRightWorld, -0.16);
        rotateBoneInWorldSpace(smokeSkeleton.rightElbow, _carRightWorld, -0.95);
        rotateBoneInWorldSpace(smokeSkeleton.rightElbow, _carUpWorld, 0.22);
      }
    } else {
      bigSmokeAnchor.rotation.y = isThrowingMolotov
        ? Math.sin(molotovT * Math.PI) * 0.55
        : hasGunOut
        ? 0.14 - steer * 0.08
        : -steer * 0.14;
      bigSmokeAnchor.rotation.z = -steer * 0.06;
      smokeHeadPivot.rotation.y = isThrowingMolotov
        ? Math.sin(molotovT * Math.PI) * 0.45
        : -steer * 0.22;
    }

    if (!cjSkeleton) {
      cjHeadPivot.rotation.y = -racer.steerAngle * 0.28;
      return;
    }

    // Restore clean bind pose before computing CJ's per-frame dynamic posture & twist-free IK
    for (const [bone, bindQ] of cjSkeleton.bindQuats.entries()) {
      bone.quaternion.copy(bindQ);
    }

    // 1. Dynamic Torso Lean, Shoulder Twist & Acceleration Pitch
    rotateBoneInWorldSpace(
      cjSkeleton.spineLower,
      _carRightWorld,
      0.04
    );
    rotateBoneInWorldSpace(
      cjSkeleton.spineMiddle,
      _carFwdWorld,
      lateralLean * 0.55
    );
    rotateBoneInWorldSpace(
      cjSkeleton.spineMiddle,
      _carRightWorld,
      boostLeanBack + hopBounce + idleBounce
    );
    rotateBoneInWorldSpace(
      cjSkeleton.spineUpper,
      _carUpWorld,
      -steer * 0.22
    );
    rotateBoneInWorldSpace(
      cjSkeleton.spineUpper,
      _carFwdWorld,
      lateralLean * 0.45
    );

    // 2. Dynamic Head Turn Into Corners & Drift Gaze
    rotateBoneInWorldSpace(
      cjSkeleton.neckLower,
      _carUpWorld,
      -steer * 0.22
    );
    rotateBoneInWorldSpace(
      cjSkeleton.neckUpper,
      _carUpWorld,
      -steer * 0.24
    );
    rotateBoneInWorldSpace(
      cjSkeleton.neckUpper,
      _carFwdWorld,
      -steer * 0.08
    );
    rotateBoneInWorldSpace(
      cjSkeleton.neckUpper,
      _carRightWorld,
      boosting ? 0.08 : -0.03 + idleBounce * 0.6
    );

    // 3. Relax clavicles forward/down & pre-drop shoulders BEFORE 2-Bone Arm IK to prevent elbow corkscrew twist
    rotateBoneInWorldSpace(cjSkeleton.leftShoulder1, _carUpWorld, -0.18);
    rotateBoneInWorldSpace(cjSkeleton.leftShoulder1, _carFwdWorld, -0.14);
    rotateBoneInWorldSpace(cjSkeleton.rightShoulder1, _carUpWorld, 0.18);
    rotateBoneInWorldSpace(cjSkeleton.rightShoulder1, _carFwdWorld, 0.14);

    rotateBoneInWorldSpace(cjSkeleton.leftShoulder, _carFwdWorld, -0.92);
    rotateBoneInWorldSpace(cjSkeleton.rightShoulder, _carFwdWorld, 0.92);

    cjAnchor.updateMatrixWorld(true);
    steeringWheel.updateMatrixWorld(true);
    leftGripMarker.getWorldPosition(_ikTargetL);
    rightGripMarker.getWorldPosition(_ikTargetR);

    _ikPoleL.set(0.54 + steer * 0.06, -0.04, 0.04);
    _ikPoleR.set(-0.54 + steer * 0.06, -0.04, 0.04);
    cjAnchor.localToWorld(_ikPoleL);
    cjAnchor.localToWorld(_ikPoleR);

    if (cjSkeleton.leftShoulder && cjSkeleton.leftElbow && cjSkeleton.leftWrist) {
      solveTwoBoneArmIK(
        cjSkeleton.leftShoulder,
        cjSkeleton.leftElbow,
        cjSkeleton.leftWrist,
        _ikTargetL,
        _ikPoleL
      );
      rotateBoneInWorldSpace(cjSkeleton.leftWrist, _carFwdWorld, -steer * 0.24);
    }

    if (cjSkeleton.rightShoulder && cjSkeleton.rightElbow && cjSkeleton.rightWrist) {
      solveTwoBoneArmIK(
        cjSkeleton.rightShoulder,
        cjSkeleton.rightElbow,
        cjSkeleton.rightWrist,
        _ikTargetR,
        _ikPoleR
      );
      rotateBoneInWorldSpace(cjSkeleton.rightWrist, _carFwdWorld, -steer * 0.24);
    }
  };

  // Held Item 3D Display Anchor hovering behind trunk!
  const heldItemAnchor = new THREE.Group();
  heldItemAnchor.position.set(0, 1.18, -2.55);
  bodyPivot.add(heldItemAnchor);

  const heldItemVisuals: Record<KartItemId, THREE.Group> = {
    red_capsule: createProjectileMesh('red_capsule'),
    lupus_banana: createProjectileMesh('lupus_banana'),
    vicodin_turbo: (() => {
      const g = new THREE.Group();
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.65, 12),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12),
        chromeMat
      );
      cap.position.y = 0.38;
      g.add(bottle, cap);
      return g;
    })(),
    steel_ball_aura: (() => {
      const g = new THREE.Group();
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 14, 12),
        standAccentMat
      );
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.055, 8, 20),
        chromeMat
      );
      orbit.rotation.x = Math.PI / 3;
      g.add(ball, orbit);
      return g;
    })(),
    // Big Smoke visually wields his AK-47 / Molotov in the passenger seat, keeping trunk anchor clean
    big_smoke_ak47: new THREE.Group(),
    big_smoke_molotov: new THREE.Group(),
    sonic_chaos_boost: createChaosEmeraldBoostGroup(),
    tails_power_volley: createTailsChaosRingsGroup(),
    gyro_steel_ball: new THREE.Group(),
    johnny_tusk_nails: new THREE.Group(),
  };

  (Object.values(heldItemVisuals) as THREE.Group[]).forEach((grp) => {
    grp.visible = false;
    heldItemAnchor.add(grp);
  });

  // Drift Spark Clusters
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const createSparkCluster = () => {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), sparkMat);
    const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), sparkMat);
    s2.position.set(0.22, 0.18, -0.15);
    const s3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sparkMat);
    s3.position.set(-0.18, 0.24, -0.1);
    g.add(s1, s2, s3);
    g.visible = false;
    return g;
  };
  const sparkLeft = createSparkCluster();
  sparkLeft.position.set(-1.12, 0.25, -1.62);
  const sparkRight = createSparkCluster();
  sparkRight.position.set(1.12, 0.25, -1.62);
  bodyPivot.add(sparkLeft, sparkRight);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.11, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.55;
  auraRing.visible = false;
  bodyPivot.add(auraRing);

  return {
    root,
    bodyPivot,
    shadowMesh,
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    steeringWheel,
    flameLeft,
    flameRight,
    flameCoreLeft,
    flameCoreRight,
    sparkLeft,
    sparkRight,
    sparkMat,
    auraRing,
    juliaHead: cjHeadPivot,
    houseGroup: null,
    heldItemAnchor,
    heldItemVisuals,
    updateDriverPose,
    disposeAsync: () => {
      disposed = true;
    },
  };
}

// ---------- SONIC'S SPEED STAR + REAL .GLB SONIC UNLEASHED & SPEED STAR MODELS ----------

export function buildSonicSpeedStarKart(
  _maxAnisotropy: number,
  standAccentHex: string
): HeroKartRig {
  const root = new THREE.Group();
  const shadowMesh = createContactShadowMesh(1.65, 2.55);
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const speedStarBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.16,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.3,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.94,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.85,
  });
  const standAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(standAccentHex),
    emissive: new THREE.Color(standAccentHex),
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.78,
  });

  // Stylish low-poly fallback chassis shown instantaneously until Speed Star .glb finishes loading
  const carFallbackGroup = new THREE.Group();
  const fbHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.34, 3.85),
    speedStarBlueMat
  );
  fbHull.position.set(0, 0.42, 0);
  const fbNose = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.26, 0.95),
    whiteTrimMat
  );
  fbNose.position.set(0, 0.38, 1.82);
  const fbWing = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.12, 0.48),
    speedStarBlueMat
  );
  fbWing.position.set(0, 1.24, -1.65);
  carFallbackGroup.add(fbHull, fbNose, fbWing);
  bodyPivot.add(carFallbackGroup);

  // Invisible wheel spin pivots (Speed Star .glb includes its own sculpted tires)
  const makeDummyWheel = () => {
    const g = new THREE.Group();
    g.add(new THREE.Group());
    return g;
  };
  const frontLeftWheel = makeDummyWheel();
  const frontRightWheel = makeDummyWheel();
  const rearLeftWheel = makeDummyWheel();
  const rearRightWheel = makeDummyWheel();
  bodyPivot.add(frontLeftWheel, frontRightWheel, rearLeftWheel, rearRightWheel);

  // Steering grip rig positioned at Speed Star's cockpit steering wheel
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, 0.8, 0.42);
  steeringWheel.rotation.x = 0.44;
  bodyPivot.add(steeringWheel);

  const leftGripMarker = new THREE.Object3D();
  leftGripMarker.position.set(0.16, 0.015, -0.02);
  const rightGripMarker = new THREE.Object3D();
  rightGripMarker.position.set(-0.16, 0.015, -0.02);
  steeringWheel.add(leftGripMarker, rightGripMarker);

  // Twin-core supersonic exhaust boost flames right behind Speed Star's rear thruster
  const outerFlameGeo = new THREE.ConeGeometry(0.22, 1.15, 12);
  outerFlameGeo.rotateX(-Math.PI / 2);
  const innerFlameGeo = new THREE.ConeGeometry(0.12, 0.78, 10);
  innerFlameGeo.rotateX(-Math.PI / 2);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  const flameLeft = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameRight = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameCoreLeft = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  const flameCoreRight = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  flameLeft.visible = false;
  flameRight.visible = false;
  flameCoreLeft.visible = false;
  flameCoreRight.visible = false;

  flameLeft.position.set(-0.13, 0.37, -1.92);
  flameRight.position.set(0.13, 0.37, -1.92);
  flameCoreLeft.position.set(-0.13, 0.37, -1.78);
  flameCoreRight.position.set(0.13, 0.37, -1.78);
  bodyPivot.add(flameLeft, flameRight, flameCoreLeft, flameCoreRight);

  // Driver Anchor (Cockpit Seat): Loads Sonic Unleashed .glb & poses skeleton!
  const sonicAnchor = new THREE.Group();
  sonicAnchor.position.set(0, 0.50, 0.02);
  bodyPivot.add(sonicAnchor);

  const sonicHeadPivot = new THREE.Group();
  sonicHeadPivot.position.set(0, 0.54, 0);
  sonicAnchor.add(sonicHeadPivot);

  const sonicFallbackGroup = new THREE.Group();
  const sonicFurMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 });
  const sonicPeachMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
  const fbTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.28, 4, 10), sonicFurMat);
  fbTorso.position.set(0, 0.22, 0);
  const fbHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), sonicFurMat);
  fbHead.position.set(0, 0.04, 0.02);
  const fbMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), sonicPeachMat);
  fbMuzzle.position.set(0, -0.02, 0.16);
  sonicHeadPivot.add(fbHead, fbMuzzle);
  sonicFallbackGroup.add(fbTorso);
  sonicAnchor.add(sonicFallbackGroup);

  const _ikTargetL = new THREE.Vector3();
  const _ikTargetR = new THREE.Vector3();
  const _ikPoleL = new THREE.Vector3();
  const _ikPoleR = new THREE.Vector3();
  const _carRightWorld = new THREE.Vector3();
  const _carUpWorld = new THREE.Vector3();
  const _carFwdWorld = new THREE.Vector3();
  const _carBasisMat = new THREE.Matrix4();

  interface SonicSkeletonRig {
    spine?: THREE.Object3D;
    spine1?: THREE.Object3D;
    neck?: THREE.Object3D;
    head?: THREE.Object3D;
    shoulderL?: THREE.Object3D;
    upperArmL?: THREE.Object3D;
    foreArmL?: THREE.Object3D;
    handL?: THREE.Object3D;
    shoulderR?: THREE.Object3D;
    upperArmR?: THREE.Object3D;
    foreArmR?: THREE.Object3D;
    handR?: THREE.Object3D;
    bindQuats: Map<THREE.Object3D, THREE.Quaternion>;
  }

  let sonicSkeleton: SonicSkeletonRig | null = null;
  let disposed = false;

  // Wingman Flying Anchor (Right Flank): Tails flies alongside Speed Star & throws powers!
  const tailsShadowMesh = createContactShadowMesh(0.58, 0.78);
  tailsShadowMesh.position.set(1.98, 0.03, -0.22);
  root.add(tailsShadowMesh);

  const tailsAnchor = new THREE.Group();
  tailsAnchor.position.set(1.98, 1.48, -0.22);
  bodyPivot.add(tailsAnchor);

  const tailsFallbackGroup = new THREE.Group();
  const tailsFurMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.58 });
  const tailsCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const tailsShoeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
  const tailsFbBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 0.26, 4, 10),
    tailsFurMat
  );
  tailsFbBody.position.set(0, -0.02, 0);
  const tailsFbBelly = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    tailsCreamMat
  );
  tailsFbBelly.position.set(0, -0.02, 0.08);
  const tailsFbHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    tailsFurMat
  );
  tailsFbHead.position.set(0, 0.28, 0.02);
  const tailsFbShoeL = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.09, 0.2),
    tailsShoeMat
  );
  tailsFbShoeL.position.set(0.09, -0.28, -0.1);
  const tailsFbShoeR = tailsFbShoeL.clone();
  tailsFbShoeR.position.set(-0.09, -0.28, -0.1);
  const tailsFbRotor = new THREE.Group();
  tailsFbRotor.position.set(0, 0.02, -0.22);
  const fbTailBladeL = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.34, 4, 8),
    tailsFurMat
  );
  fbTailBladeL.rotation.z = Math.PI / 2;
  fbTailBladeL.position.set(0.18, 0, 0);
  const fbTailBladeR = fbTailBladeL.clone();
  fbTailBladeR.position.set(-0.18, 0, 0);
  tailsFbRotor.add(fbTailBladeL, fbTailBladeR);
  tailsFallbackGroup.add(
    tailsFbBody,
    tailsFbBelly,
    tailsFbHead,
    tailsFbShoeL,
    tailsFbShoeR,
    tailsFbRotor
  );
  tailsAnchor.add(tailsFallbackGroup);

  // Crisp Sonic-style translucent motion-streak arcs behind Tails's spinning twin tails
  const tailsPropBlurGroup = new THREE.Group();
  tailsPropBlurGroup.position.set(0, -0.02, -0.27);
  tailsPropBlurGroup.rotation.x = 0.14;
  const propBlurMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const propBlurRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 28),
    propBlurMat
  );
  const propStreakMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const propArcA = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.54, 16, 1, 0, Math.PI * 0.36),
    propStreakMat
  );
  const propArcB = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.54, 16, 1, Math.PI, Math.PI * 0.36),
    propStreakMat
  );
  tailsPropBlurGroup.add(propBlurRing, propArcA, propArcB);
  tailsAnchor.add(tailsPropBlurGroup);

  // Glowing golden Power Ring held in Tails's hand when ready or throwing at nearest enemy
  const tailsPowerOrbMount = createTailsChaosRingsGroup();
  tailsPowerOrbMount.scale.setScalar(0.36);
  tailsPowerOrbMount.position.set(-0.14, 0.02, 0.34);
  tailsPowerOrbMount.visible = false;
  tailsAnchor.add(tailsPowerOrbMount);

  const _tailsRotorAxis = new THREE.Vector3();
  const _tailsThrowTarget = new THREE.Vector3();
  const _tailsThrowPole = new THREE.Vector3();
  const _tailsHandPos = new THREE.Vector3();

  interface TailsSkeletonRig {
    spine?: THREE.Object3D;
    spine1?: THREE.Object3D;
    neck?: THREE.Object3D;
    head?: THREE.Object3D;
    earL?: THREE.Object3D;
    earR?: THREE.Object3D;
    shoulderL?: THREE.Object3D;
    upperArmL?: THREE.Object3D;
    foreArmL?: THREE.Object3D;
    handL?: THREE.Object3D;
    shoulderR?: THREE.Object3D;
    upperArmR?: THREE.Object3D;
    foreArmR?: THREE.Object3D;
    handR?: THREE.Object3D;
    thighL?: THREE.Object3D;
    calfL?: THREE.Object3D;
    footL?: THREE.Object3D;
    thighR?: THREE.Object3D;
    calfR?: THREE.Object3D;
    footR?: THREE.Object3D;
    handOrbMarker: THREE.Object3D;
    tail1L?: THREE.Object3D;
    tail2L?: THREE.Object3D;
    tail3L?: THREE.Object3D;
    tail1R?: THREE.Object3D;
    tail2R?: THREE.Object3D;
    tail3R?: THREE.Object3D;
    bindQuats: Map<THREE.Object3D, THREE.Quaternion>;
  }

  let tailsSkeleton: TailsSkeletonRig | null = null;

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    const loader = createCompatGltfLoader();

    // Load Speed Star kart chassis (Sketchfab node matrix already maps +Y up, +Z forward)
    loader.load(
      resolveAssetUrl('models/speed_star_sonic_and_sega_all-_stars_racing.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const carModel = gltf.scene;
        carModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.min(Math.max(m.roughness, 0.25), 0.72);
              }
            }
          }
        });

        carModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(carModel);
        const size = new THREE.Vector3();
        box.getSize(size);

        const targetLen = 4.28;
        const scale = size.z > 0.01 ? targetLen / size.z : 1.0;
        carModel.scale.setScalar(scale);

        carModel.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(carModel);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        carModel.position.set(
          -scaledCenter.x,
          -scaledBox.min.y,
          -scaledCenter.z
        );

        bodyPivot.remove(carFallbackGroup);
        bodyPivot.add(carModel);
      },
      undefined,
      () => {
        // Keep stylized Speed Star fallback if offline
      }
    );

    // Load Sonic Unleashed rigged character (.glb) & seat cleanly inside Speed Star cockpit
    loader.load(
      resolveAssetUrl('models/xbox_360_-_sonic_unleashed_-_sonic_the_hedgehog.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const sonicModel = gltf.scene;
        sonicModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.58);
                m.metalness = Math.min(m.metalness, 0.14);
              }
            }
          }
        });

        sonicModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(sonicModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 1.28;
        const scale = size.y > 0.01 ? targetH / size.y : 1.16;
        sonicModel.scale.setScalar(scale);

        sonicModel.position.set(0, -0.44, 0.02);
        sonicAnchor.remove(sonicFallbackGroup);
        sonicHeadPivot.clear();
        sonicAnchor.add(sonicModel);
        sonicAnchor.updateMatrixWorld(true);

        const hips = sonicModel.getObjectByName('Hips_02');
        const thighL = sonicModel.getObjectByName('Thigh_L_091');
        const calfL = sonicModel.getObjectByName('Calf_L_092');
        const thighR = sonicModel.getObjectByName('Thigh_R_097');
        const calfR = sonicModel.getObjectByName('Calf_R_098');

        const spine = sonicModel.getObjectByName('Spine_04');
        const spine1 = sonicModel.getObjectByName('Spine1_01');
        const neck = sonicModel.getObjectByName('Neck_05');
        const head = sonicModel.getObjectByName('Head_06');

        const shoulderL = sonicModel.getObjectByName('Shoulder_L_048');
        const upperArmL = sonicModel.getObjectByName('UpperArm_L_049');
        const foreArmL = sonicModel.getObjectByName('ForeArm_L_050');
        const handL = sonicModel.getObjectByName('Hand_L_051');

        const shoulderR = sonicModel.getObjectByName('Shoulder_R_068');
        const upperArmR = sonicModel.getObjectByName('UpperArm_R_069');
        const foreArmR = sonicModel.getObjectByName('ForeArm_R_070');
        const handR = sonicModel.getObjectByName('Hand_R_071');

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);
        const axisZ = new THREE.Vector3(0, 0, 1);

        // Seat Sonic cleanly inside the cockpit bucket with knees bent forward into footwell
        rotateBoneInWorldSpace(hips, axisX, -0.14);
        rotateBoneInWorldSpace(thighL, axisX, -1.16);
        rotateBoneInWorldSpace(thighR, axisX, -1.16);
        rotateBoneInWorldSpace(thighL, axisY, 0.14);
        rotateBoneInWorldSpace(thighR, axisY, -0.14);
        rotateBoneInWorldSpace(calfL, axisX, 1.24);
        rotateBoneInWorldSpace(calfR, axisX, 1.24);

        const curlLeftFingers = [
          'Index1_L_055',
          'Middle1_L_058',
          'Ring1_L_061',
          'Pinky1_L_064',
        ];
        const curlRightFingers = [
          'Index1_R_075',
          'Middle1_R_078',
          'Ring1_R_081',
          'Pinky1_R_084',
        ];
        for (const fn of curlLeftFingers) {
          rotateBoneInWorldSpace(sonicModel.getObjectByName(fn), axisZ, -0.62);
        }
        for (const fn of curlRightFingers) {
          rotateBoneInWorldSpace(sonicModel.getObjectByName(fn), axisZ, 0.62);
        }

        const bindQuats = new Map<THREE.Object3D, THREE.Quaternion>();
        for (const bone of [
          spine,
          spine1,
          neck,
          head,
          shoulderL,
          upperArmL,
          foreArmL,
          handL,
          shoulderR,
          upperArmR,
          foreArmR,
          handR,
        ]) {
          if (bone) {
            bindQuats.set(bone, bone.quaternion.clone());
          }
        }

        sonicSkeleton = {
          spine,
          spine1,
          neck,
          head,
          shoulderL,
          upperArmL,
          foreArmL,
          handL,
          shoulderR,
          upperArmR,
          foreArmR,
          handR,
          bindQuats,
        };
      },
      undefined,
      () => {
        // Keep stylized Sonic fallback if offline
      }
    );

    // Load Tails (.glb) flying alongside Sonic's Speed Star with spinning twin tails!
    loader.load(
      resolveAssetUrl('models/tails_sonic_the_hedgehog.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const tailsModel = gltf.scene;

        // Strip embedded Sketchfab camera / LightPreset lights so scene lighting stays clean
        const extraneous: THREE.Object3D[] = [];
        tailsModel.traverse((obj) => {
          if (
            obj instanceof THREE.Light ||
            obj instanceof THREE.Camera ||
            obj.name === 'LightPreset' ||
            obj.name === 'Camera'
          ) {
            extraneous.push(obj);
          }
        });
        for (const extra of extraneous) {
          extra.parent?.remove(extra);
        }

        tailsModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.56);
                m.metalness = Math.min(m.metalness, 0.12);
              }
            }
          }
        });

        tailsModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(tailsModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 1.08;
        const scale = size.y > 0.01 ? targetH / size.y : 1.26;
        tailsModel.scale.setScalar(scale);

        tailsModel.position.set(0, -0.52, 0.06);
        tailsAnchor.remove(tailsFallbackGroup);
        tailsAnchor.add(tailsModel);
        tailsAnchor.updateMatrixWorld(true);

        const hips = tailsModel.getObjectByName('Hips_090');
        const thighL = tailsModel.getObjectByName('Thigh_L_096');
        const calfL = tailsModel.getObjectByName('Calf_L_097');
        const footL = tailsModel.getObjectByName('Foot_L_098');
        const thighR = tailsModel.getObjectByName('Thigh_R_0102');
        const calfR = tailsModel.getObjectByName('Calf_R_0103');
        const footR = tailsModel.getObjectByName('Foot_R_0104');

        const spine = tailsModel.getObjectByName('Spine_03');
        const spine1 = tailsModel.getObjectByName('Spine1_04');
        const neck = tailsModel.getObjectByName('Neck_05');
        const head = tailsModel.getObjectByName('Head_06');
        const earL = tailsModel.getObjectByName('Ear_L_09');
        const earR = tailsModel.getObjectByName('Ear_R_046');

        const shoulderL = tailsModel.getObjectByName('Shoulder_L_048');
        const upperArmL = tailsModel.getObjectByName('UpperArm_L_049');
        const foreArmL = tailsModel.getObjectByName('ForeArm_L_050');
        const handL = tailsModel.getObjectByName('Hand_L_052');

        const shoulderR = tailsModel.getObjectByName('Shoulder_R_069');
        const upperArmR = tailsModel.getObjectByName('UpperArm_R_070');
        const foreArmR = tailsModel.getObjectByName('ForeArm_R_071');
        const handR = tailsModel.getObjectByName('Hand_R_072');

        const tail1L = tailsModel.getObjectByName('Tail1_L_091');
        const tail2L = tailsModel.getObjectByName('Tail2_L_092');
        const tail3L = tailsModel.getObjectByName('Tail3_L_093');
        const tail1R = tailsModel.getObjectByName('Tail1_R_0107');
        const tail2R = tailsModel.getObjectByName('Tail2_R_0108');
        const tail3R = tailsModel.getObjectByName('Tail3_R_0109');

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);

        // Pose Tails in a superhero flight posture & splay twin tails symmetrically behind his back for true 360 propeller spin!
        rotateBoneInWorldSpace(hips, axisX, 0.24);
        rotateBoneInWorldSpace(thighL, axisX, 0.42);
        rotateBoneInWorldSpace(thighR, axisX, 0.28);
        rotateBoneInWorldSpace(calfL, axisX, 0.42);
        rotateBoneInWorldSpace(calfR, axisX, 0.34);

        rotateBoneInWorldSpace(tail2L, axisX, 0.25);
        rotateBoneInWorldSpace(tail3L, axisX, 0.28);
        rotateBoneInWorldSpace(tail2R, axisX, 0.25);
        rotateBoneInWorldSpace(tail3R, axisX, 0.28);
        rotateBoneInWorldSpace(tail1L, axisX, 0.42);
        rotateBoneInWorldSpace(tail1R, axisX, 0.42);
        rotateBoneInWorldSpace(tail1L, axisY, -0.92);
        rotateBoneInWorldSpace(tail1R, axisY, 0.92);

        const handOrbMarker = new THREE.Object3D();
        handOrbMarker.position.set(2.4, 0, 0);
        if (handR) {
          handR.add(handOrbMarker);
        } else {
          tailsAnchor.add(handOrbMarker);
        }

        const bindQuats = new Map<THREE.Object3D, THREE.Quaternion>();
        for (const bone of [
          spine,
          spine1,
          neck,
          head,
          earL,
          earR,
          shoulderL,
          upperArmL,
          foreArmL,
          handL,
          shoulderR,
          upperArmR,
          foreArmR,
          handR,
          thighL,
          calfL,
          footL,
          thighR,
          calfR,
          footR,
          tail1L,
          tail2L,
          tail3L,
          tail1R,
          tail2R,
          tail3R,
        ]) {
          if (bone) {
            bindQuats.set(bone, bone.quaternion.clone());
          }
        }

        tailsSkeleton = {
          spine,
          spine1,
          neck,
          head,
          earL,
          earR,
          shoulderL,
          upperArmL,
          foreArmL,
          handL,
          shoulderR,
          upperArmR,
          foreArmR,
          handR,
          thighL,
          calfL,
          footL,
          thighR,
          calfR,
          footR,
          handOrbMarker,
          tail1L,
          tail2L,
          tail3L,
          tail1R,
          tail2R,
          tail3R,
          bindQuats,
        };
      },
      undefined,
      () => {
        // Keep stylized Tails fallback if offline
      }
    );
  }

  const updateDriverPose = (
    racer: KartRacerState,
    timeSec: number,
    _dt: number
  ) => {
    const steer = THREE.MathUtils.clamp(racer.steerAngle, -1, 1);
    const boosting = racer.boostTimer > 0 || racer.starAuraTimer > 0;
    const speedFactor = THREE.MathUtils.clamp(Math.abs(racer.speed) / 52, 0, 1.25);
    const idleBounce = Math.sin(timeSec * 13) * 0.02 * speedFactor;

    bodyPivot.updateMatrixWorld(true);
    _carBasisMat.extractRotation(bodyPivot.matrixWorld);
    _carRightWorld.setFromMatrixColumn(_carBasisMat, 0).normalize();
    _carUpWorld.setFromMatrixColumn(_carBasisMat, 1).normalize();
    _carFwdWorld.setFromMatrixColumn(_carBasisMat, 2).normalize();

    // Update Flying Tails accompanying Sonic alongside Speed Star!
    const hoverBob = Math.sin(timeSec * 5.8) * 0.22;
    const sideSway = Math.sin(timeSec * 2.9) * 0.26;
    const forwardSurge = Math.cos(timeSec * 2.2) * 0.16;
    const tailCastAlpha =
      racer.tailsCastTimer > 0
        ? Math.sin(
            (1 - THREE.MathUtils.clamp(racer.tailsCastTimer / 0.72, 0, 1)) * Math.PI
          )
        : 0;
    const showPowerOrb =
      racer.tailsCastTimer > 0 || racer.heldItem === 'tails_power_volley';

    tailsAnchor.position.set(
      1.92 + sideSway - steer * 0.2,
      1.52 + hoverBob + tailCastAlpha * 0.18,
      -0.2 + forwardSurge + (boosting ? 0.34 : speedFactor * 0.14) + tailCastAlpha * 0.28
    );
    tailsAnchor.rotation.set(
      0.22 + speedFactor * 0.22 + (boosting ? 0.16 : 0) + Math.sin(timeSec * 4.4) * 0.08,
      -steer * 0.22 + tailCastAlpha * 0.34 + Math.sin(timeSec * 2.4) * 0.1,
      -steer * 0.34 - Math.cos(timeSec * 2.9) * 0.16
    );
    tailsShadowMesh.position.set(
      tailsAnchor.position.x,
      0.03,
      tailsAnchor.position.z
    );
    tailsShadowMesh.scale.setScalar(
      THREE.MathUtils.clamp(1.0 - (tailsAnchor.position.y - 1.3) * 0.18, 0.55, 1.05)
    );

    const rotorSpinAngle = timeSec * (21 + speedFactor * 11 + (boosting ? 9 : 0));
    tailsPropBlurGroup.rotation.z = -rotorSpinAngle;
    propBlurMat.opacity = 0.04 + speedFactor * 0.05 + (boosting ? 0.06 : 0);
    propStreakMat.opacity = 0.16 + speedFactor * 0.12 + (boosting ? 0.1 : 0);

    if (tailsSkeleton) {
      for (const [bone, bindQ] of tailsSkeleton.bindQuats.entries()) {
        bone.quaternion.copy(bindQ);
      }
      tailsAnchor.updateMatrixWorld(true);

      // True 360-degree game-accurate Twin-Tail Propeller spinning cleanly behind Tails's back!
      _tailsRotorAxis
        .copy(_carFwdWorld)
        .multiplyScalar(-0.99)
        .addScaledVector(_carUpWorld, 0.14)
        .normalize();
      rotateBoneInWorldSpace(tailsSkeleton.tail1L, _tailsRotorAxis, rotorSpinAngle);
      rotateBoneInWorldSpace(tailsSkeleton.tail1R, _tailsRotorAxis, rotorSpinAngle);

      // Lively kicking legs & shoes so Tails floats actively like Sonic Adventure / Sonic Heroes!
      const legKick = Math.sin(timeSec * 8.4) * (0.24 + speedFactor * 0.1);
      const kneeKick = Math.cos(timeSec * 8.4) * (0.2 + speedFactor * 0.08);
      rotateBoneInWorldSpace(tailsSkeleton.thighL, _carRightWorld, legKick);
      rotateBoneInWorldSpace(tailsSkeleton.thighR, _carRightWorld, -legKick);
      rotateBoneInWorldSpace(tailsSkeleton.calfL, _carRightWorld, kneeKick);
      rotateBoneInWorldSpace(tailsSkeleton.calfR, _carRightWorld, -kneeKick);
      rotateBoneInWorldSpace(tailsSkeleton.footL, _carRightWorld, -kneeKick * 0.65);
      rotateBoneInWorldSpace(tailsSkeleton.footR, _carRightWorld, kneeKick * 0.65);

      // Expressive torso twist, head look-around & wind-fluttering fox ears!
      rotateBoneInWorldSpace(
        tailsSkeleton.spine,
        _carRightWorld,
        Math.sin(timeSec * 5.8) * 0.08
      );
      rotateBoneInWorldSpace(
        tailsSkeleton.spine1,
        _carUpWorld,
        -steer * 0.2 + tailCastAlpha * 0.4 + Math.sin(timeSec * 3.2) * 0.09
      );
      rotateBoneInWorldSpace(
        tailsSkeleton.head,
        _carUpWorld,
        -steer * 0.28 + tailCastAlpha * 0.2 + Math.sin(timeSec * 2.6) * 0.14
      );
      rotateBoneInWorldSpace(
        tailsSkeleton.head,
        _carRightWorld,
        -0.16 - speedFactor * 0.08 + Math.cos(timeSec * 5.8) * 0.07
      );
      rotateBoneInWorldSpace(
        tailsSkeleton.earL,
        _carRightWorld,
        Math.sin(timeSec * 14) * 0.09
      );
      rotateBoneInWorldSpace(
        tailsSkeleton.earR,
        _carRightWorld,
        Math.cos(timeSec * 14) * 0.09
      );

      // Animated flight balancing arms (left arm waves dynamically; right arm prepares/throws Power Ring!)
      const armWave = Math.sin(timeSec * 6.5) * 0.24;
      rotateBoneInWorldSpace(tailsSkeleton.upperArmL, _carFwdWorld, -0.68 + armWave);
      rotateBoneInWorldSpace(tailsSkeleton.upperArmL, _carUpWorld, 0.36 + armWave * 0.5);
      rotateBoneInWorldSpace(tailsSkeleton.foreArmL, _carUpWorld, 0.35 + armWave * 0.6);

      if (showPowerOrb) {
        // Aim Tails's casting arm forward & launch the golden Power Ring!
        rotateBoneInWorldSpace(tailsSkeleton.shoulderR, _carUpWorld, 0.26);
        _tailsThrowTarget.set(
          -0.24 - tailCastAlpha * 0.3,
          0.14 + tailCastAlpha * 0.22,
          0.66 + tailCastAlpha * 0.38
        );
        tailsAnchor.localToWorld(_tailsThrowTarget);
        _tailsThrowPole.set(-0.65, -0.25, -0.1);
        tailsAnchor.localToWorld(_tailsThrowPole);

        if (
          tailsSkeleton.upperArmR &&
          tailsSkeleton.foreArmR &&
          tailsSkeleton.handR
        ) {
          solveTwoBoneArmIK(
            tailsSkeleton.upperArmR,
            tailsSkeleton.foreArmR,
            tailsSkeleton.handR,
            _tailsThrowTarget,
            _tailsThrowPole
          );
        }

        tailsSkeleton.handOrbMarker.getWorldPosition(_tailsHandPos);
        tailsAnchor.worldToLocal(_tailsHandPos);
        tailsPowerOrbMount.visible = true;
        tailsPowerOrbMount.position.copy(_tailsHandPos);
        tailsPowerOrbMount.rotation.y = timeSec * 10;
        tailsPowerOrbMount.rotation.x = timeSec * 4.5;
        tailsPowerOrbMount.scale.setScalar(0.32 + tailCastAlpha * 0.14);
      } else {
        rotateBoneInWorldSpace(tailsSkeleton.upperArmR, _carFwdWorld, 0.68 + armWave);
        rotateBoneInWorldSpace(tailsSkeleton.upperArmR, _carUpWorld, -0.36 + armWave * 0.5);
        rotateBoneInWorldSpace(tailsSkeleton.foreArmR, _carUpWorld, -0.35 + armWave * 0.6);
        tailsPowerOrbMount.visible = false;
      }
    } else {
      tailsFbRotor.rotation.z = rotorSpinAngle;
      tailsPowerOrbMount.visible = showPowerOrb;
      if (showPowerOrb) {
        tailsPowerOrbMount.position.set(-0.22, 0.04, 0.42 + tailCastAlpha * 0.24);
        tailsPowerOrbMount.scale.setScalar(0.36);
        tailsPowerOrbMount.rotation.y = timeSec * 10;
      }
    }

    if (!sonicSkeleton) {
      sonicHeadPivot.rotation.y = -steer * 0.28;
      return;
    }

    for (const [bone, bindQ] of sonicSkeleton.bindQuats.entries()) {
      bone.quaternion.copy(bindQ);
    }

    const lateralLean = steer * 0.16 + (racer.drifting ? racer.driftDir * 0.12 : 0);
    const boostLean = boosting ? -0.1 : 0.05;
    const hopBounce = THREE.MathUtils.clamp(-racer.hopVel * 0.012, -0.1, 0.1);

    rotateBoneInWorldSpace(sonicSkeleton.spine, _carFwdWorld, lateralLean * 0.5);
    rotateBoneInWorldSpace(
      sonicSkeleton.spine,
      _carRightWorld,
      boostLean + hopBounce + idleBounce
    );
    rotateBoneInWorldSpace(sonicSkeleton.spine1, _carUpWorld, -steer * 0.2);
    rotateBoneInWorldSpace(sonicSkeleton.spine1, _carFwdWorld, lateralLean * 0.4);

    // Dynamic gaze into corners and boost tilt
    rotateBoneInWorldSpace(sonicSkeleton.neck, _carUpWorld, -steer * 0.2);
    rotateBoneInWorldSpace(sonicSkeleton.head, _carUpWorld, -steer * 0.26);
    rotateBoneInWorldSpace(sonicSkeleton.head, _carFwdWorld, -steer * 0.07);
    rotateBoneInWorldSpace(
      sonicSkeleton.head,
      _carRightWorld,
      boosting ? 0.06 : -0.02 + idleBounce * 0.5
    );

    // Pre-drop shoulders forward/down before 2-bone IK to avoid elbow twist
    rotateBoneInWorldSpace(sonicSkeleton.shoulderL, _carUpWorld, -0.16);
    rotateBoneInWorldSpace(sonicSkeleton.shoulderL, _carFwdWorld, -0.14);
    rotateBoneInWorldSpace(sonicSkeleton.shoulderR, _carUpWorld, 0.16);
    rotateBoneInWorldSpace(sonicSkeleton.shoulderR, _carFwdWorld, 0.14);

    rotateBoneInWorldSpace(sonicSkeleton.upperArmL, _carFwdWorld, -0.88);
    rotateBoneInWorldSpace(sonicSkeleton.upperArmR, _carFwdWorld, 0.88);

    sonicAnchor.updateMatrixWorld(true);
    steeringWheel.updateMatrixWorld(true);
    leftGripMarker.getWorldPosition(_ikTargetL);
    rightGripMarker.getWorldPosition(_ikTargetR);

    _ikPoleL.set(0.46 + steer * 0.05, -0.02, 0.02);
    _ikPoleR.set(-0.46 + steer * 0.05, -0.02, 0.02);
    sonicAnchor.localToWorld(_ikPoleL);
    sonicAnchor.localToWorld(_ikPoleR);

    if (sonicSkeleton.upperArmL && sonicSkeleton.foreArmL && sonicSkeleton.handL) {
      solveTwoBoneArmIK(
        sonicSkeleton.upperArmL,
        sonicSkeleton.foreArmL,
        sonicSkeleton.handL,
        _ikTargetL,
        _ikPoleL
      );
      rotateBoneInWorldSpace(sonicSkeleton.handL, _carFwdWorld, -steer * 0.24);
    }

    if (sonicSkeleton.upperArmR && sonicSkeleton.foreArmR && sonicSkeleton.handR) {
      solveTwoBoneArmIK(
        sonicSkeleton.upperArmR,
        sonicSkeleton.foreArmR,
        sonicSkeleton.handR,
        _ikTargetR,
        _ikPoleR
      );
      rotateBoneInWorldSpace(sonicSkeleton.handR, _carFwdWorld, -steer * 0.24);
    }
  };

  // Held Item 3D Display Anchor hovering behind Speed Star wing!
  const heldItemAnchor = new THREE.Group();
  heldItemAnchor.position.set(0, 1.56, -2.35);
  bodyPivot.add(heldItemAnchor);

  const heldItemVisuals: Record<KartItemId, THREE.Group> = {
    red_capsule: createProjectileMesh('red_capsule'),
    lupus_banana: createProjectileMesh('lupus_banana'),
    vicodin_turbo: (() => {
      const g = new THREE.Group();
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.65, 12),
        standAccentMat
      );
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12),
        chromeMat
      );
      cap.position.y = 0.38;
      g.add(bottle, cap);
      return g;
    })(),
    steel_ball_aura: (() => {
      const g = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), goldMat);
      g.add(ball);
      return g;
    })(),
    big_smoke_ak47: new THREE.Group(),
    big_smoke_molotov: new THREE.Group(),
    sonic_chaos_boost: createChaosEmeraldBoostGroup(),
    // Tails visibly holds the glowing Chaos Ring orb in his outstretched hand while flying!
    tails_power_volley: new THREE.Group(),
    gyro_steel_ball: new THREE.Group(),
    johnny_tusk_nails: new THREE.Group(),
  };

  (Object.values(heldItemVisuals) as THREE.Group[]).forEach((grp) => {
    grp.visible = false;
    heldItemAnchor.add(grp);
  });

  // Drift Spark Clusters at Speed Star rear tires
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const createSparkCluster = () => {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), sparkMat);
    const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), sparkMat);
    s2.position.set(0.22, 0.18, -0.15);
    const s3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sparkMat);
    s3.position.set(-0.18, 0.24, -0.1);
    g.add(s1, s2, s3);
    g.visible = false;
    return g;
  };
  const sparkLeft = createSparkCluster();
  sparkLeft.position.set(-1.1, 0.24, -1.08);
  const sparkRight = createSparkCluster();
  sparkRight.position.set(1.1, 0.24, -1.08);
  bodyPivot.add(sparkLeft, sparkRight);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.38, 0.11, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.56;
  auraRing.visible = false;
  bodyPivot.add(auraRing);

  return {
    root,
    bodyPivot,
    shadowMesh,
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    steeringWheel,
    flameLeft,
    flameRight,
    flameCoreLeft,
    flameCoreRight,
    sparkLeft,
    sparkRight,
    sparkMat,
    auraRing,
    juliaHead: sonicHeadPivot,
    houseGroup: null,
    heldItemAnchor,
    heldItemVisuals,
    updateDriverPose,
    disposeAsync: () => {
      disposed = true;
    },
  };
}

// ---------- JOHNNY JOESTAR'S RACING WHEELCHAIR + REAL .GLB MODELS ----------

function rigJohnnyJoestarToSkinnedMesh(
  root: THREE.Object3D
): BigSmokeSkeletonRig | null {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const sourceMeshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      sourceMeshes.push(obj);
    }
  });
  if (sourceMeshes.length === 0) return null;

  const smoothstep01 = (edge0: number, edge1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  const prepared = sourceMeshes.map((mesh) => {
    mesh.updateMatrixWorld(true);
    const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
    const normalMat = new THREE.Matrix3().getNormalMatrix(toRoot);
    const geom = mesh.geometry.clone();
    const posAttr = geom.attributes.position as THREE.BufferAttribute;
    const normAttr = geom.attributes.normal as THREE.BufferAttribute | undefined;
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();

    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(toRoot);
      posAttr.setXYZ(i, v.x, v.y, v.z);
      if (normAttr) {
        n.fromBufferAttribute(normAttr, i).applyMatrix3(normalMat).normalize();
        normAttr.setXYZ(i, n.x, n.y, n.z);
      }
    }
    posAttr.needsUpdate = true;
    if (normAttr) normAttr.needsUpdate = true;
    geom.computeBoundingBox();
    geom.computeBoundingSphere();

    return {
      material: mesh.material,
      geom,
      bbox: geom.boundingBox!,
    };
  });

  let overallMinY = Infinity;
  let overallMaxY = -Infinity;
  for (const item of prepared) {
    if (item.bbox.min.y < overallMinY) overallMinY = item.bbox.min.y;
    if (item.bbox.max.y > overallMaxY) overallMaxY = item.bbox.max.y;
  }
  const meshH = Math.max(1e-3, overallMaxY - overallMinY);
  // JoJo ASB Johnny T-pose proportions map cleanly onto 0..185.0
  const normS = meshH / 185.0;

  for (const item of prepared) {
    const { geom, bbox } = item;
    const posAttr = geom.attributes.position as THREE.BufferAttribute;
    const skinIndices = new Uint16Array(posAttr.count * 4);
    const skinWeights = new Float32Array(posAttr.count * 4);
    const partMinNy = (bbox.min.y - overallMinY) / normS;
    const isEyesSubmesh = partMinNy > 152 && posAttr.count < 300;

    for (let i = 0; i < posAttr.count; i++) {
      if (isEyesSubmesh) {
        const base = i * 4;
        skinIndices[base] = 3;
        skinWeights[base] = 1;
        continue;
      }

      const nx = posAttr.getX(i) / normS;
      const ny = (posAttr.getY(i) - overallMinY) / normS;
      const ax = Math.abs(nx);

      let b0 = 0;
      let b1 = 0;
      let w0 = 1;
      let w1 = 0;

      if (ny >= 132 && ax > 16.5) {
        // Horizontal T-pose arms -> chest (2), shoulder (4/7), elbow (5/8), hand (6/9)
        const isLeft = nx > 0;
        const sh = isLeft ? 4 : 7;
        const el = isLeft ? 5 : 8;
        const hd = isLeft ? 6 : 9;
        if (ax < 22.0) {
          const t = smoothstep01(16.5, 22.0, ax);
          b0 = 2;
          w0 = 1 - t;
          b1 = sh;
          w1 = t;
        } else if (ax < 50.0) {
          const t = smoothstep01(38.0, 50.0, ax);
          b0 = sh;
          w0 = 1 - t;
          b1 = el;
          w1 = t;
        } else {
          const t = smoothstep01(62.0, 74.0, ax);
          b0 = el;
          w0 = 1 - t;
          b1 = hd;
          w1 = t;
        }
      } else if (ny < 92) {
        // Legs & riding chaps -> hips (0), thighs (10/12), knees (11/13)
        const isLeft = nx >= 0;
        const thigh = isLeft ? 10 : 12;
        const knee = isLeft ? 11 : 13;
        if (ny >= 76) {
          const t = smoothstep01(76, 92, ny);
          b0 = thigh;
          w0 = 1 - t;
          b1 = 0;
          w1 = t;
        } else if (ny >= 40) {
          const t = smoothstep01(40, 56, ny);
          b0 = knee;
          w0 = 1 - t;
          b1 = thigh;
          w1 = t;
        } else {
          b0 = knee;
          w0 = 1;
        }
      } else if (ny < 112) {
        const t = smoothstep01(90, 112, ny);
        b0 = 0;
        w0 = 1 - t;
        b1 = 1;
        w1 = t;
      } else if (ny < 136) {
        const t = smoothstep01(114, 136, ny);
        b0 = 1;
        w0 = 1 - t;
        b1 = 2;
        w1 = t;
      } else if (ny < 156) {
        b0 = 2;
        w0 = 1;
      } else {
        const t = smoothstep01(156, 162, ny);
        b0 = 2;
        w0 = 1 - t;
        b1 = 3;
        w1 = t;
      }

      const base = i * 4;
      skinIndices[base] = b0;
      skinIndices[base + 1] = b1;
      skinWeights[base] = w0;
      skinWeights[base + 1] = w1;
    }

    geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  }

  // 14-bone skeleton matching Johnny's exact T-pose landmarks
  const hips = new THREE.Bone();
  hips.position.set(0, overallMinY + 92 * normS, 0);

  const spine = new THREE.Bone();
  spine.position.set(0, 18 * normS, 0);
  hips.add(spine);

  const chest = new THREE.Bone();
  chest.position.set(0, 24 * normS, 0);
  spine.add(chest);

  const head = new THREE.Bone();
  head.position.set(0, 24 * normS, 0);
  chest.add(head);

  const leftShoulder = new THREE.Bone();
  leftShoulder.position.set(18.5 * normS, 12 * normS, 1.0 * normS);
  chest.add(leftShoulder);

  const leftElbow = new THREE.Bone();
  leftElbow.position.set(28.5 * normS, 0, 0);
  leftShoulder.add(leftElbow);

  const leftHand = new THREE.Bone();
  leftHand.position.set(27.0 * normS, 0, 0);
  leftElbow.add(leftHand);

  const rightShoulder = new THREE.Bone();
  rightShoulder.position.set(-18.5 * normS, 12 * normS, 1.0 * normS);
  chest.add(rightShoulder);

  const rightElbow = new THREE.Bone();
  rightElbow.position.set(-28.5 * normS, 0, 0);
  rightShoulder.add(rightElbow);

  const rightHand = new THREE.Bone();
  rightHand.position.set(-27.0 * normS, 0, 0);
  rightElbow.add(rightHand);

  const leftThigh = new THREE.Bone();
  leftThigh.position.set(8.5 * normS, -4 * normS, 2.0 * normS);
  hips.add(leftThigh);

  const leftKnee = new THREE.Bone();
  leftKnee.position.set(0, -42 * normS, 0);
  leftThigh.add(leftKnee);

  const rightThigh = new THREE.Bone();
  rightThigh.position.set(-8.5 * normS, -4 * normS, 2.0 * normS);
  hips.add(rightThigh);

  const rightKnee = new THREE.Bone();
  rightKnee.position.set(0, -42 * normS, 0);
  rightThigh.add(rightKnee);

  const bones = [
    hips,
    spine,
    chest,
    head,
    leftShoulder,
    leftElbow,
    leftHand,
    rightShoulder,
    rightElbow,
    rightHand,
    leftThigh,
    leftKnee,
    rightThigh,
    rightKnee,
  ];

  root.clear();
  root.add(hips);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();

  for (const item of prepared) {
    const skinned = new THREE.SkinnedMesh(item.geom, item.material);
    skinned.castShadow = true;
    skinned.frustumCulled = false;
    skinned.normalizeSkinWeights();
    root.add(skinned);
    skinned.updateMatrixWorld(true);
    skinned.bind(skeleton);
  }

  const bindQuats = new Map<THREE.Bone, THREE.Quaternion>();
  for (const b of bones) {
    bindQuats.set(b, b.quaternion.clone());
  }

  return {
    hips,
    spine,
    chest,
    head,
    leftShoulder,
    leftElbow,
    leftHand,
    rightShoulder,
    rightElbow,
    rightHand,
    leftThigh,
    leftKnee,
    rightThigh,
    rightKnee,
    bindQuats,
  };
}

export function buildJohnnyWheelchairKart(
  _maxAnisotropy: number,
  standAccentHex: string
): HeroKartRig {
  const root = new THREE.Group();
  const shadowMesh = createContactShadowMesh(1.42, 2.38);
  shadowMesh.position.z = -0.38;
  root.add(shadowMesh);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.88,
  });
  const slingMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.1,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });
  const standAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(standAccentHex),
    emissive: new THREE.Color(standAccentHex),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.78,
  });

  // Instant stylized wheelchair fallback while wheel_chair.glb streams in
  const chairFallbackGroup = new THREE.Group();
  const fbSeat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.82), slingMat);
  fbSeat.position.set(0, 0.56, 0.02);
  const fbBack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.08), slingMat);
  fbBack.position.set(0, 1.0, -0.4);
  for (const sx of [-0.52, 0.52]) {
    const bigWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.045, 8, 22),
      tireMat
    );
    bigWheel.rotation.y = Math.PI / 2;
    bigWheel.position.set(sx, 0.44, -0.14);
    const armBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.78), chromeMat);
    armBar.position.set(sx * 0.88, 1.02, 0.0);
    chairFallbackGroup.add(bigWheel, armBar);
  }
  chairFallbackGroup.add(fbSeat, fbBack);
  bodyPivot.add(chairFallbackGroup);

  const makeDummyWheel = () => {
    const g = new THREE.Group();
    g.add(new THREE.Group());
    return g;
  };
  const frontLeftWheel = makeDummyWheel();
  const frontRightWheel = makeDummyWheel();
  const rearLeftWheel = makeDummyWheel();
  const rearRightWheel = makeDummyWheel();
  const steeringWheel = new THREE.Group();
  bodyPivot.add(
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    steeringWheel
  );

  // Wheelchair rear push-handle grip markers for Gyro's IK hands
  const lHandleMarker = new THREE.Object3D();
  lHandleMarker.position.set(0.36, 1.48, -0.64);
  const rHandleMarker = new THREE.Object3D();
  rHandleMarker.position.set(-0.36, 1.48, -0.64);
  bodyPivot.add(lHandleMarker, rHandleMarker);

  // Subtle boost flames tucked behind rear axle (for boost pads / mini-turbos)
  const outerFlameGeo = new THREE.ConeGeometry(0.16, 0.85, 10);
  outerFlameGeo.rotateX(-Math.PI / 2);
  const innerFlameGeo = new THREE.ConeGeometry(0.085, 0.58, 8);
  innerFlameGeo.rotateX(-Math.PI / 2);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  const flameLeft = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameRight = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  const flameCoreLeft = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  const flameCoreRight = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  flameLeft.visible = false;
  flameRight.visible = false;
  flameCoreLeft.visible = false;
  flameCoreRight.visible = false;
  flameLeft.position.set(-0.34, 0.34, -1.05);
  flameRight.position.set(0.34, 0.34, -1.05);
  flameCoreLeft.position.set(-0.34, 0.34, -0.95);
  flameCoreRight.position.set(0.34, 0.34, -0.95);
  bodyPivot.add(flameLeft, flameRight, flameCoreLeft, flameCoreRight);

  // Johnny seated hip anchor on wheelchair cushion
  const johnnyAnchor = new THREE.Group();
  johnnyAnchor.position.set(0, 0.7, -0.04);
  bodyPivot.add(johnnyAnchor);

  const johnnyHeadPivot = new THREE.Group();
  johnnyHeadPivot.position.set(0, 0.68, 0);
  johnnyAnchor.add(johnnyHeadPivot);

  const johnnyFallbackGroup = new THREE.Group();
  const jShirtMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.62 });
  const jSkinMat = new THREE.MeshStandardMaterial({ color: 0xfad2bc, roughness: 0.65 });
  const jBeanieMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7 });
  const fbTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.38, 4, 10), jShirtMat);
  fbTorso.position.set(0, 0.28, 0);
  const fbHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), jSkinMat);
  fbHead.position.set(0, 0.05, 0.02);
  const fbBeanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    jBeanieMat
  );
  fbBeanie.position.set(0, 0.08, 0.01);
  johnnyHeadPivot.add(fbHead, fbBeanie);
  johnnyFallbackGroup.add(fbTorso);
  johnnyAnchor.add(johnnyFallbackGroup);

  // Gyro Zeppeli running behind Johnny and pushing the wheelchair handles
  const gyroAnchor = new THREE.Group();
  gyroAnchor.position.set(0, 0, -1.04);
  bodyPivot.add(gyroAnchor);

  const gyroFallbackGroup = new THREE.Group();
  const gCoatMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.65 });
  const gGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.32,
    metalness: 0.45,
  });
  const gPantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const gFbTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.44, 4, 10), gCoatMat);
  gFbTorso.position.set(0, 1.15, 0.05);
  gFbTorso.rotation.x = 0.24;
  const gFbHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), jSkinMat);
  gFbHead.position.set(0, 1.62, 0.14);
  const gFbHat = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.09, 12), gPantMat);
  gFbHat.position.set(0, 1.74, 0.14);
  const gFbLegL = new THREE.Group();
  gFbLegL.position.set(0.14, 0.85, 0);
  const gFbShinL = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.54, 4, 8), gPantMat);
  gFbShinL.position.y = -0.35;
  gFbLegL.add(gFbShinL);
  const gFbLegR = new THREE.Group();
  gFbLegR.position.set(-0.14, 0.85, 0);
  const gFbShinR = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.54, 4, 8), gPantMat);
  gFbShinR.position.y = -0.35;
  gFbLegR.add(gFbShinR);
  const gFbArmR = new THREE.Group();
  gFbArmR.position.set(-0.26, 1.38, 0.08);
  const gFbArmMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 4, 8), gCoatMat);
  gFbArmMeshR.position.set(0, 0, 0.2);
  gFbArmMeshR.rotation.x = Math.PI / 2;
  const gFbBallR = createSteelBallFallbackGroup(0.24);
  gFbBallR.position.set(0, 0.02, 0.46);
  gFbBallR.visible = false;
  gFbArmR.add(gFbArmMeshR, gFbBallR);
  const gFbArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 4, 8), gGoldMat);
  gFbArmL.position.set(0.28, 1.38, 0.24);
  gFbArmL.rotation.x = Math.PI / 2;
  gyroFallbackGroup.add(
    gFbTorso,
    gFbHead,
    gFbHat,
    gFbLegL,
    gFbLegR,
    gFbArmL,
    gFbArmR
  );
  gyroAnchor.add(gyroFallbackGroup);

  const _carRightWorld = new THREE.Vector3();
  const _carUpWorld = new THREE.Vector3();
  const _carFwdWorld = new THREE.Vector3();
  const _carBasisMat = new THREE.Matrix4();
  const _gHandleLWorld = new THREE.Vector3();
  const _gHandleRWorld = new THREE.Vector3();
  const _gPoleLWorld = new THREE.Vector3();
  const _gPoleRWorld = new THREE.Vector3();
  const _gThrowTargetWorld = new THREE.Vector3();
  const _gThrowMidWorld = new THREE.Vector3();

  let johnnySkeleton: BigSmokeSkeletonRig | null = null;
  let gyroSkeleton: GyroSkeletonRig | null = null;
  let gyroRightHandBall: THREE.Group | null = null;
  let gyroRunPhase = 0;
  let disposed = false;

  // Tusk Spin Muzzle Aura anchored beside Johnny's right firing hand
  const johnnyTuskAura = createTuskNailsGroup(0.68);
  johnnyTuskAura.position.set(-0.34, 0.36, 0.62);
  johnnyTuskAura.visible = false;
  johnnyAnchor.add(johnnyTuskAura);

  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    const loader = createCompatGltfLoader();

    // Load wheelchair model (raw backrest is +Z, footrests -Z -> rotate Y by PI so it drives +Z)
    loader.load(
      resolveAssetUrl('models/wheel_chair.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const chairModel = gltf.scene;
        chairModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.45);
                m.metalness = Math.min(m.metalness, 0.35);
              }
            }
          }
        });

        chairModel.rotation.y = Math.PI;
        chairModel.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(chairModel);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);
        const targetChairH = 1.68;
        const scale = rawSize.y > 0.01 ? targetChairH / rawSize.y : 0.0367;
        chairModel.scale.setScalar(scale);

        chairModel.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(chairModel);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        chairModel.position.set(
          -scaledCenter.x,
          -scaledBox.min.y,
          -scaledCenter.z
        );

        bodyPivot.remove(chairFallbackGroup);
        bodyPivot.add(chairModel);
      },
      undefined,
      () => {
        // Keep stylized wheelchair fallback if offline
      }
    );

    // Load Johnny Joestar (.glb), procedurally skin, and seat cleanly onto wheelchair cushion!
    loader.load(
      resolveAssetUrl('models/johnny_joestar.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const johnnyModel = gltf.scene;
        johnnyModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.68);
                m.metalness = Math.min(m.metalness, 0.1);
              }
            }
          }
        });

        johnnyModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(johnnyModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetH = 2.15;
        const scale = size.y > 0.01 ? targetH / size.y : 0.0116;

        const rigged = rigJohnnyJoestarToSkinnedMesh(johnnyModel);
        johnnyModel.scale.setScalar(scale);
        // Align Johnny's hips bone directly with johnnyAnchor origin (on the wheelchair cushion)
        johnnyModel.position.set(0, -box.min.y * scale - targetH * (92 / 185), 0);

        johnnyAnchor.remove(johnnyFallbackGroup);
        johnnyHeadPivot.clear();
        johnnyAnchor.add(johnnyModel);
        johnnyModel.updateMatrixWorld(true);

        if (rigged) {
          // Natural relaxed wheelchair sitting pose: thighs over cushion, calves resting on footrests
          rigged.hips.rotation.x = -0.06;
          rigged.leftThigh.rotation.set(-1.38, 0, 0.09);
          rigged.rightThigh.rotation.set(-1.38, 0, -0.09);
          rigged.leftKnee.rotation.set(1.16, 0, 0);
          rigged.rightKnee.rotation.set(1.16, 0, 0);

          rigged.bindQuats.set(rigged.hips, rigged.hips.quaternion.clone());
          rigged.bindQuats.set(rigged.leftThigh, rigged.leftThigh.quaternion.clone());
          rigged.bindQuats.set(rigged.rightThigh, rigged.rightThigh.quaternion.clone());
          rigged.bindQuats.set(rigged.leftKnee, rigged.leftKnee.quaternion.clone());
          rigged.bindQuats.set(rigged.rightKnee, rigged.rightKnee.quaternion.clone());
          johnnySkeleton = rigged;
        }
      },
      undefined,
      () => {
        // Keep stylized Johnny fallback if offline
      }
    );

    // Load Gyro Zeppeli (.glb) sprinting behind the wheelchair and attach Steel Ball to right hand!
    loader.load(
      resolveAssetUrl('models/gyro_zeppeli.glb'),
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }
        const gyroModel = gltf.scene;
        gyroModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.62);
                m.metalness = Math.min(m.metalness, 0.14);
              }
            }
          }
        });

        gyroModel.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(gyroModel);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);
        const targetGyroH = 1.84;
        const scale = rawSize.y > 0.01 ? targetGyroH / rawSize.y : 8.2;
        gyroModel.scale.setScalar(scale);

        gyroModel.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(gyroModel);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        gyroModel.position.set(-center.x, -scaledBox.min.y, -center.z);

        const extracted = extractGyroSkeletonRig(gyroModel);
        gyroAnchor.remove(gyroFallbackGroup);
        gyroAnchor.add(gyroModel);
        gyroModel.updateMatrixWorld(true);

        if (extracted) {
          gyroSkeleton = extracted;
          const handBall = new THREE.Group();
          handBall.visible = false;
          // Compensate for gyroModel's scaled node hierarchy so hand-held ball measures ~0.24m world diameter
          const handWorldSize = 0.24 / Math.max(scale * 0.01, 0.05);
          loadGyroSteelBallInto(handBall, handWorldSize, () => disposed, false);
          handBall.position.set(0, -handWorldSize * 0.35, 0);
          extracted.rightWrist.add(handBall);
          gyroRightHandBall = handBall;
        }
      },
      undefined,
      () => {
        // Keep stylized Gyro running fallback if offline
      }
    );
  }

  const smoothstep01 = (t: number) => {
    const x = THREE.MathUtils.clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };

  const updateDriverPose = (
    racer: KartRacerState,
    timeSec: number,
    dt: number
  ) => {
    const steer = THREE.MathUtils.clamp(racer.steerAngle, -1, 1);
    const boosting = racer.boostTimer > 0 || racer.starAuraTimer > 0;
    const speedFactor = THREE.MathUtils.clamp(Math.abs(racer.speed) / 48, 0, 1.25);
    const idleBounce = Math.sin(timeSec * 14) * 0.02 * speedFactor;

    bodyPivot.updateMatrixWorld(true);
    _carBasisMat.extractRotation(bodyPivot.matrixWorld);
    _carRightWorld.setFromMatrixColumn(_carBasisMat, 0).normalize();
    _carUpWorld.setFromMatrixColumn(_carBasisMat, 1).normalize();
    _carFwdWorld.setFromMatrixColumn(_carBasisMat, 2).normalize();

    const isFiringTusk = racer.johnnyNailTimer > 0;
    johnnyTuskAura.visible = isFiringTusk;
    if (isFiringTusk) {
      johnnyTuskAura.rotation.z += dt * 24;
    }

    // Update Johnny Joestar seated pose (riding relaxed/braced while Gyro pushes!)
    if (!johnnySkeleton) {
      johnnyHeadPivot.rotation.y = -steer * 0.28;
    } else {
      for (const [bone, bindQ] of johnnySkeleton.bindQuats.entries()) {
        bone.quaternion.copy(bindQ);
      }

      const lateralLean = steer * 0.16 + (racer.drifting ? racer.driftDir * 0.12 : 0);
      const boostLean = boosting ? 0.12 : speedFactor * 0.05;
      const hopBounce = THREE.MathUtils.clamp(-racer.hopVel * 0.012, -0.1, 0.1);

      rotateBoneInWorldSpace(johnnySkeleton.spine, _carFwdWorld, lateralLean * 0.55);
      rotateBoneInWorldSpace(
        johnnySkeleton.spine,
        _carRightWorld,
        boostLean + hopBounce + idleBounce
      );
      rotateBoneInWorldSpace(johnnySkeleton.chest, _carUpWorld, -steer * 0.16);
      rotateBoneInWorldSpace(johnnySkeleton.chest, _carFwdWorld, lateralLean * 0.4);

      rotateBoneInWorldSpace(johnnySkeleton.head, _carUpWorld, -steer * 0.28);
      rotateBoneInWorldSpace(johnnySkeleton.head, _carFwdWorld, -steer * 0.08);
      rotateBoneInWorldSpace(
        johnnySkeleton.head,
        _carRightWorld,
        -0.04 + idleBounce * 0.5
      );

      // Johnny rests his hands on his lap normally, OR raises & aims his right hand forward when firing Tusk Nails!
      const swayL = Math.sin(timeSec * 4.2) * 0.025 * speedFactor;

      rotateBoneInWorldSpace(johnnySkeleton.leftShoulder, _carFwdWorld, -1.42);
      rotateBoneInWorldSpace(johnnySkeleton.leftShoulder, _carRightWorld, -0.32 + swayL);
      rotateBoneInWorldSpace(johnnySkeleton.leftShoulder, _carUpWorld, -0.14);
      rotateBoneInWorldSpace(johnnySkeleton.leftElbow, _carRightWorld, -0.82);
      rotateBoneInWorldSpace(johnnySkeleton.leftElbow, _carUpWorld, -0.48);

      if (isFiringTusk) {
        const tuskPulse = Math.sin(timeSec * 36) * 0.08;
        rotateBoneInWorldSpace(johnnySkeleton.chest, _carUpWorld, -0.16);
        rotateBoneInWorldSpace(johnnySkeleton.rightShoulder, _carFwdWorld, 1.32);
        rotateBoneInWorldSpace(johnnySkeleton.rightShoulder, _carRightWorld, -1.38 + tuskPulse);
        rotateBoneInWorldSpace(johnnySkeleton.rightElbow, _carRightWorld, -0.18);
      } else {
        rotateBoneInWorldSpace(johnnySkeleton.rightShoulder, _carFwdWorld, 1.42);
        rotateBoneInWorldSpace(johnnySkeleton.rightShoulder, _carRightWorld, -0.32 - swayL);
        rotateBoneInWorldSpace(johnnySkeleton.rightShoulder, _carUpWorld, 0.14);
        rotateBoneInWorldSpace(johnnySkeleton.rightElbow, _carRightWorld, -0.82);
        rotateBoneInWorldSpace(johnnySkeleton.rightElbow, _carUpWorld, 0.48);
      }
    }

    // Update Gyro Zeppeli sprinting & one-arm Steel Ball throw!
    const isMoving = speedFactor > 0.04;
    if (isMoving) {
      gyroRunPhase += dt * (5.2 + speedFactor * 9.8);
    }
    const runAmp = isMoving ? THREE.MathUtils.clamp(0.32 + speedFactor * 0.72, 0.32, 1.05) : 0;
    const strideSin = Math.sin(gyroRunPhase);
    const strideCos = Math.cos(gyroRunPhase);
    const runBounce = isMoving ? Math.abs(strideSin) * 0.085 * runAmp : 0;
    const isThrowing = racer.gyroThrowTimer > 0;
    const throwT = isThrowing
      ? THREE.MathUtils.clamp(1 - racer.gyroThrowTimer / 0.85, 0, 1)
      : 0;

    gyroAnchor.position.set(0, runBounce, -1.04);

    if (!gyroSkeleton) {
      gFbLegL.rotation.x = -strideSin * 0.65 * runAmp;
      gFbLegR.rotation.x = strideSin * 0.65 * runAmp;
      if (isThrowing) {
        const lift = throwT < 0.35 ? throwT / 0.35 : 1 - (throwT - 0.35) / 0.65;
        gFbArmR.rotation.x = -lift * 1.45;
        gFbBallR.visible = throwT < 0.42;
        gFbBallR.rotation.y += dt * 24;
      } else {
        gFbArmR.rotation.x = 0;
        gFbBallR.visible = false;
      }
      return;
    }

    for (const [bone, bindQ] of gyroSkeleton.bindQuats.entries()) {
      bone.quaternion.copy(bindQ);
    }

    // Athletic forward push lean + cornering tilt
    const forwardLean = 0.16 + 0.19 * runAmp;
    const lateralLeanG = steer * 0.12 + (racer.drifting ? racer.driftDir * 0.1 : 0);

    let throwTorsoTwist = 0;
    if (isThrowing) {
      if (throwT < 0.28) {
        throwTorsoTwist = -0.26 * smoothstep01(throwT / 0.28);
      } else if (throwT < 0.58) {
        throwTorsoTwist = THREE.MathUtils.lerp(
          -0.26,
          0.3,
          smoothstep01((throwT - 0.28) / 0.3)
        );
      } else {
        throwTorsoTwist = THREE.MathUtils.lerp(
          0.3,
          0,
          smoothstep01((throwT - 0.58) / 0.42)
        );
      }
    }

    rotateBoneInWorldSpace(gyroSkeleton.upperBody, _carRightWorld, forwardLean);
    rotateBoneInWorldSpace(gyroSkeleton.upperBody, _carFwdWorld, lateralLeanG * 0.5);
    rotateBoneInWorldSpace(gyroSkeleton.chest, _carUpWorld, -steer * 0.12 + throwTorsoTwist * 0.45);
    rotateBoneInWorldSpace(gyroSkeleton.upperChest, _carUpWorld, throwTorsoTwist * 0.55);

    // Counter-tilt Gyro's neck/head so he eyes the track ahead while leaning into sprint
    rotateBoneInWorldSpace(gyroSkeleton.neck, _carRightWorld, -forwardLean * 0.35);
    rotateBoneInWorldSpace(gyroSkeleton.head, _carRightWorld, -forwardLean * 0.45);
    rotateBoneInWorldSpace(gyroSkeleton.head, _carUpWorld, -steer * 0.26 - throwTorsoTwist * 0.35);

    // Running legs (negative = swing forward, positive knee = bend back)
    const lHipAngle = -strideSin * 0.68 * runAmp;
    const lKneeAngle =
      (0.16 + 0.58 * (0.5 + 0.5 * strideCos) + Math.max(0, -strideSin) * 0.55) * runAmp +
      0.08;
    const lAnkleAngle = (-lKneeAngle * 0.42 + strideSin * 0.22) * runAmp;

    const rHipAngle = strideSin * 0.68 * runAmp;
    const rKneeAngle =
      (0.16 + 0.58 * (0.5 - 0.5 * strideCos) + Math.max(0, strideSin) * 0.55) * runAmp +
      0.08;
    const rAnkleAngle = (-rKneeAngle * 0.42 - strideSin * 0.22) * runAmp;

    rotateBoneInWorldSpace(gyroSkeleton.leftHip, _carRightWorld, lHipAngle);
    rotateBoneInWorldSpace(gyroSkeleton.leftKnee, _carRightWorld, lKneeAngle);
    rotateBoneInWorldSpace(gyroSkeleton.leftAnkle, _carRightWorld, lAnkleAngle);

    rotateBoneInWorldSpace(gyroSkeleton.rightHip, _carRightWorld, rHipAngle);
    rotateBoneInWorldSpace(gyroSkeleton.rightKnee, _carRightWorld, rKneeAngle);
    rotateBoneInWorldSpace(gyroSkeleton.rightAnkle, _carRightWorld, rAnkleAngle);

    // Cape trails behind at speed with lively wave!
    const capeLift = 0.15 + speedFactor * 0.42;
    for (let i = 0; i < gyroSkeleton.capeRoots.length; i++) {
      const wave = Math.sin(timeSec * 12 + i * 0.9) * (0.06 + 0.08 * speedFactor);
      rotateBoneInWorldSpace(gyroSkeleton.capeRoots[i], _carRightWorld, capeLift + wave);
      if (gyroSkeleton.capeMids[i]) {
        rotateBoneInWorldSpace(
          gyroSkeleton.capeMids[i],
          _carRightWorld,
          0.12 + wave * 1.4
        );
      }
    }

    // Two-bone arm IK: Left hand keeps gripping/pushing the wheelchair handle;
    // Right hand pushes handle normally, OR lifts & whips one-handed Steel Ball throw then returns!
    gyroAnchor.updateMatrixWorld(true);
    lHandleMarker.getWorldPosition(_gHandleLWorld);
    rHandleMarker.getWorldPosition(_gHandleRWorld);

    _gPoleLWorld.set(0.75, 1.05, -1.25);
    bodyPivot.localToWorld(_gPoleLWorld);

    solveTwoBoneArmIK(
      gyroSkeleton.leftShoulder,
      gyroSkeleton.leftElbow,
      gyroSkeleton.leftWrist,
      _gHandleLWorld,
      _gPoleLWorld
    );

    if (isThrowing) {
      _gThrowMidWorld.set(-0.48, 1.96, -1.08);
      bodyPivot.localToWorld(_gThrowMidWorld);
      _gThrowTargetWorld.set(-0.34, 1.84, -0.44);
      bodyPivot.localToWorld(_gThrowTargetWorld);
      _gPoleRWorld.set(-0.92, 1.44, -1.35);
      bodyPivot.localToWorld(_gPoleRWorld);

      if (throwT < 0.28) {
        const k = smoothstep01(throwT / 0.28);
        _gHandleRWorld.lerp(_gThrowMidWorld, k);
      } else if (throwT < 0.58) {
        const k = smoothstep01((throwT - 0.28) / 0.3);
        _gHandleRWorld.copy(_gThrowMidWorld).lerp(_gThrowTargetWorld, k);
      } else {
        const k = smoothstep01((throwT - 0.58) / 0.42);
        _gHandleRWorld.copy(_gThrowTargetWorld).lerp(_gHandleRWorld, k);
      }

      if (gyroRightHandBall) {
        gyroRightHandBall.visible = throwT < 0.42;
        if (gyroRightHandBall.visible) {
          gyroRightHandBall.rotation.y += dt * 26;
          gyroRightHandBall.rotation.x += dt * 16;
        }
      }
    } else {
      _gPoleRWorld.set(-0.75, 1.05, -1.25);
      bodyPivot.localToWorld(_gPoleRWorld);
      if (gyroRightHandBall) {
        gyroRightHandBall.visible = false;
      }
    }

    solveTwoBoneArmIK(
      gyroSkeleton.rightShoulder,
      gyroSkeleton.rightElbow,
      gyroSkeleton.rightWrist,
      _gHandleRWorld,
      _gPoleRWorld
    );
  };

  // Held Item 3D Display Anchor hovering right above Gyro's shoulder/hand
  const heldItemAnchor = new THREE.Group();
  heldItemAnchor.position.set(-0.38, 1.98, -1.08);
  bodyPivot.add(heldItemAnchor);

  const heldSteelBallGroup = new THREE.Group();
  loadGyroSteelBallInto(heldSteelBallGroup, 0.56, () => disposed, true);

  const heldItemVisuals: Record<KartItemId, THREE.Group> = {
    red_capsule: new THREE.Group(),
    lupus_banana: new THREE.Group(),
    vicodin_turbo: new THREE.Group(),
    steel_ball_aura: new THREE.Group(),
    big_smoke_ak47: new THREE.Group(),
    big_smoke_molotov: new THREE.Group(),
    sonic_chaos_boost: new THREE.Group(),
    tails_power_volley: new THREE.Group(),
    gyro_steel_ball: heldSteelBallGroup,
    johnny_tusk_nails: createTuskNailsGroup(1.05),
  };

  (Object.values(heldItemVisuals) as THREE.Group[]).forEach((grp) => {
    grp.visible = false;
    heldItemAnchor.add(grp);
  });

  // Drift Spark Clusters at wheelchair rear tires
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const createSparkCluster = () => {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), sparkMat);
    const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), sparkMat);
    s2.position.set(0.16, 0.14, -0.1);
    g.add(s1, s2);
    g.visible = false;
    return g;
  };
  const sparkLeft = createSparkCluster();
  sparkLeft.position.set(-0.56, 0.18, -0.52);
  const sparkRight = createSparkCluster();
  sparkRight.position.set(0.56, 0.18, -0.52);
  bodyPivot.add(sparkLeft, sparkRight);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.08, 10, 32),
    standAccentMat
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.45;
  auraRing.visible = false;
  bodyPivot.add(auraRing);

  return {
    root,
    bodyPivot,
    shadowMesh,
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    steeringWheel,
    flameLeft,
    flameRight,
    flameCoreLeft,
    flameCoreRight,
    sparkLeft,
    sparkRight,
    sparkMat,
    auraRing,
    juliaHead: johnnyHeadPivot,
    houseGroup: null,
    heldItemAnchor,
    heldItemVisuals,
    updateDriverPose,
    disposeAsync: () => {
      disposed = true;
    },
  };
}

// ---------- RIVAL AMBULANCE (DR. BOWSER & KOOPA TROOPA) ----------

export function buildBowserAmbulanceKart(
  maxAnisotropy: number
): BowserAmbulanceRig {
  const root = new THREE.Group();
  root.add(createContactShadowMesh(2.15, 3.1));

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const decalTex = createAmbulanceDecalTexture(maxAnisotropy);

  const whiteVanMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.15,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  const sideDecalMat = new THREE.MeshStandardMaterial({
    map: decalTex,
    roughness: 0.3,
    metalness: 0.15,
  });
  const redStripeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    metalness: 0.35,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.82,
  });
  const spikeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.95,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.4,
    clearcoat: 1.0,
  });

  // Main Ambulance Cargo Box (crisp emergency decals + roof bevel trim)
  const cargoBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.56, 1.62, 3.45),
    [
      sideDecalMat,
      sideDecalMat,
      whiteVanMat,
      darkMetalMat,
      whiteVanMat,
      whiteVanMat,
    ]
  );
  cargoBox.position.set(0, 1.42, -0.58);
  cargoBox.castShadow = true;
  bodyPivot.add(cargoBox);

  // Roof bevel cap + dual exhaust chimneys
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 0.16, 3.18),
    redStripeMat
  );
  roofCap.position.set(0, 2.28, -0.58);
  bodyPivot.add(roofCap);

  for (const ex of [-1.18, 1.18]) {
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 1.35, 10),
      darkMetalMat
    );
    stack.position.set(ex, 1.95, 0.65);
    bodyPivot.add(stack);
  }

  // Front Open Cab + Sloped Grille + Armored Windshield Frame
  const frontCab = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.92, 1.56),
    whiteVanMat
  );
  frontCab.position.set(0, 1.02, 1.62);
  frontCab.castShadow = true;
  bodyPivot.add(frontCab);

  const hoodRed = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.12, 1.2),
    redStripeMat
  );
  hoodRed.position.set(0, 1.5, 1.72);
  bodyPivot.add(hoodRed);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(2.54, 0.48, 0.36),
    darkMetalMat
  );
  grille.position.set(0, 0.64, 2.42);
  bodyPivot.add(grille);

  // Bowser Spikes along front armored bumper!
  for (const sx of [-1.02, -0.34, 0.34, 1.02]) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.48, 10),
      spikeSteelMat
    );
    spike.rotation.x = Math.PI / 2;
    spike.position.set(sx, 0.66, 2.72);
    bodyPivot.add(spike);
  }

  // Menacing Dual Headlights on Front Cab
  for (const hx of [-0.95, 0.95]) {
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.2, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.6,
      })
    );
    lamp.position.set(hx, 1.08, 2.42);
    bodyPivot.add(lamp);
  }

  // Flashing Siren Lightbar + Glowing Volumetric Beacon Halos on Roof
  const lightbarBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.16, 0.48),
    darkMetalMat
  );
  lightbarBase.position.set(0, 2.42, 0.62);
  bodyPivot.add(lightbarBase);

  const sirenRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const sirenBlueMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });
  const sirenRed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.32, 12),
    sirenRedMat
  );
  sirenRed.position.set(-0.56, 2.6, 0.62);
  const sirenBlue = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.32, 12),
    sirenBlueMat
  );
  sirenBlue.position.set(0.56, 2.6, 0.62);
  bodyPivot.add(sirenRed, sirenBlue);

  // Subtle spinning strobe wing above sirens
  const sirenBeamGroup = new THREE.Group();
  sirenBeamGroup.position.set(0, 2.62, 0.62);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.22,
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.35), beamMat);
  sirenBeamGroup.add(beam);
  bodyPivot.add(sirenBeamGroup);

  // Rear Double Doors + Medical Red Cross + Safety Step Bumper
  const rearFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 1.25, 0.12),
    glassMat
  );
  rearFrame.position.set(0, 1.46, -2.31);
  bodyPivot.add(rearFrame);

  const rearCrossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.78, 0.14),
    redStripeMat
  );
  rearCrossV.position.set(0, 1.48, -2.34);
  const rearCrossH = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.24, 0.14),
    redStripeMat
  );
  rearCrossH.position.set(0, 1.48, -2.34);
  bodyPivot.add(rearCrossV, rearCrossH);

  const rearStep = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.24, 0.96),
    darkMetalMat
  );
  rearStep.position.set(0, 0.56, -2.6);
  bodyPivot.add(rearStep);

  // 4 Heavy Spiked Ambulance Wheels
  const wheels: THREE.Group[] = [];
  const wheelCoords: Array<[number, number]> = [
    [-1.4, 1.54],
    [1.4, 1.54],
    [-1.4, -1.24],
    [1.4, -1.24],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = buildDetailedWheel(0.58, 0.44, 0xe2e8f0, true);
    w.position.set(wx, 0.58, wz);
    bodyPivot.add(w);
    wheels.push(w);
  }

  // DR. BOWSER M.D. (in the open front cab!)
  const bowserShellMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.42,
    metalness: 0.18,
  });
  const bowserSkinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.5,
  });
  const bowserHornsMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.3,
  });
  const bowserGroup = new THREE.Group();
  bowserGroup.position.set(0, 1.54, 1.5);

  const bowserBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.64, 16, 14),
    whiteVanMat // Doctor's Coat
  );
  bowserBody.scale.set(1.18, 0.95, 1.0);
  bowserGroup.add(bowserBody);

  const bowserShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    bowserShellMat
  );
  bowserShell.rotation.x = -Math.PI * 0.5;
  bowserShell.position.set(0, 0.08, -0.24);
  bowserGroup.add(bowserShell);

  // Bowser's Spikes on his back shell!
  for (const [sx, sy] of [
    [0, 0.45],
    [-0.3, 0.2],
    [0.3, 0.2],
  ]) {
    const shSpike = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.3, 8),
      bowserHornsMat
    );
    shSpike.rotation.x = -Math.PI * 0.42;
    shSpike.position.set(sx, sy, -0.78);
    bowserGroup.add(shSpike);
  }

  const bowserHead = new THREE.Group();
  bowserHead.position.set(0, 0.64, 0.22);
  const bHeadSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 16, 14),
    bowserSkinMat
  );
  bowserHead.add(bHeadSphere);
  addAnimeEyes(bowserHead, 0xe11d48, 0.44, true);

  const bSnout = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    bowserHornsMat
  );
  bSnout.scale.set(1.25, 0.8, 1.1);
  bSnout.position.set(0, -0.06, 0.34);
  bowserHead.add(bSnout);

  const bowserMane = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.4, 8),
    redStripeMat
  );
  bowserMane.position.set(0, 0.46, -0.04);
  bowserHead.add(bowserMane);

  const docMirror = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.07, 14),
    spikeSteelMat
  );
  docMirror.rotation.x = Math.PI / 2;
  docMirror.position.set(0, 0.26, 0.4);
  bowserHead.add(docMirror);

  for (const hx of [-0.3, 0.3]) {
    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.34, 8),
      bowserHornsMat
    );
    horn.rotation.z = hx < 0 ? 0.55 : -0.55;
    horn.position.set(hx, 0.34, -0.02);
    bowserHead.add(horn);
  }
  bowserGroup.add(bowserHead);
  bodyPivot.add(bowserGroup);

  // KOOPA TROOPA standing on the rear bumper tossing Green Shells!
  const koopaGroup = new THREE.Group();
  koopaGroup.position.set(0, 0.72, -2.62);

  const koopaSkinMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.48,
  });
  const koopaShellMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.32,
    metalness: 0.18,
  });
  const koopaRimMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.55,
  });
  const koopaShoesMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.45,
  });

  // Boots firmly planted on the ambulance step!
  for (const fx of [-0.17, 0.17]) {
    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.14, 0.28),
      koopaShoesMat
    );
    boot.position.set(fx, 0.07, -0.04);
    koopaGroup.add(boot);
  }

  const koopaBelly = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.25, 0.32, 4, 12),
    koopaSkinMat
  );
  koopaBelly.position.y = 0.42;
  koopaGroup.add(koopaBelly);

  const koopaShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    koopaShellMat
  );
  koopaShell.rotation.x = Math.PI * 0.5;
  koopaShell.position.set(0, 0.44, 0.08);
  koopaGroup.add(koopaShell);

  const koopaShellRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.065, 8, 18),
    koopaRimMat
  );
  koopaShellRim.position.set(0, 0.44, 0.08);
  koopaGroup.add(koopaShellRim);

  // Koopa Head facing backward at Julia & House (notice rotation.y = Math.PI!)
  const koopaHead = new THREE.Group();
  koopaHead.position.set(0, 0.96, -0.05);
  koopaHead.rotation.y = Math.PI;
  const kSkull = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 14, 12),
    koopaSkinMat
  );
  koopaHead.add(kSkull);
  addAnimeEyes(koopaHead, 0x0f172a, 0.25, true);

  const koopaSnout = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    koopaSkinMat
  );
  koopaSnout.scale.set(1.12, 0.84, 1.35);
  koopaSnout.position.set(0, -0.05, 0.22);
  koopaHead.add(koopaSnout);
  koopaGroup.add(koopaHead);

  // Left arm holding ambulance grab-rail
  const koopaArmLeft = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.26, 4, 8),
    koopaSkinMat
  );
  koopaArmLeft.position.set(-0.32, 0.68, 0.16);
  koopaArmLeft.rotation.x = 0.7;
  koopaGroup.add(koopaArmLeft);

  // Right arm holding a Green Shell ready to throw backward!
  const koopaArmRight = new THREE.Group();
  koopaArmRight.position.set(0.36, 0.7, -0.08);
  const armMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.08, 0.28, 4, 8),
    koopaSkinMat
  );
  armMesh.position.y = 0.12;
  koopaArmRight.add(armMesh);

  const heldMiniShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    koopaShellMat
  );
  heldMiniShell.position.set(0, 0.3, -0.1);
  koopaArmRight.add(heldMiniShell);
  koopaGroup.add(koopaArmRight);

  bodyPivot.add(koopaGroup);

  return {
    root,
    bodyPivot,
    wheels,
    sirenRedMat,
    sirenBlueMat,
    sirenBeamGroup,
    bowserHead,
    koopaGroup,
    koopaArmRight,
  };
}

// ---------- PROJECTILES ----------

function createProjectileMesh(
  kind: KartProjectileState['kind'],
  steelBallTemplate?: THREE.Group | null,
  molotovTemplate?: THREE.Group | null
): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'koopa_green_shell') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.64, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        roughness: 0.22,
        metalness: 0.28,
      })
    );
    shell.position.y = 0.25;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.12, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.26;
    const hexRidge = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.055, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.4 })
    );
    hexRidge.rotation.x = Math.PI / 2;
    hexRidge.position.y = 0.65;
    g.add(shell, rim, hexRidge);
  } else if (kind === 'red_capsule') {
    const topHalf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.45, 0.45, 4, 12),
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0xe11d48,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      })
    );
    topHalf.rotation.x = Math.PI / 2;
    topHalf.position.y = 0.62;
    const botHalf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.45, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      })
    );
    botHalf.rotation.x = Math.PI / 2;
    botHalf.position.set(0, 0.62, -0.25);
    g.add(topHalf, botHalf);
  } else if (kind === 'ak47_bullet') {
    const tracerStreak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.14, 1.75, 8),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.88,
      })
    );
    tracerStreak.rotation.x = Math.PI / 2;
    tracerStreak.position.set(0, 0.72, -0.35);

    const slugTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.42, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    slugTip.rotation.x = Math.PI / 2;
    slugTip.position.set(0, 0.72, 0.68);
    g.add(tracerStreak, slugTip);
  } else if (kind === 'molotov_bottle') {
    const bottle = molotovTemplate
      ? molotovTemplate.clone()
      : createMolotovFallbackGroup(0.75);
    bottle.position.y = -0.24;
    g.add(bottle);
  } else if (kind === 'molotov_fire_blast') {
    return createMolotovBlastMesh();
  } else if (kind === 'tails_energy_orb') {
    const powerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.13, 10, 26),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.78,
        roughness: 0.14,
        metalness: 0.92,
      })
    );
    powerRing.position.y = 0.82;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.045, 8, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.85,
      })
    );
    innerRing.position.y = 0.82;
    const sparkCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.95,
        roughness: 0.12,
        metalness: 0.45,
      })
    );
    sparkCore.position.y = 0.82;
    g.add(powerRing, innerRing, sparkCore);
  } else if (kind === 'gyro_steel_ball') {
    const ball = steelBallTemplate
      ? steelBallTemplate.clone()
      : createSteelBallFallbackGroup(0.92);
    ball.position.y = 0.76;
    const spinAura = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.075, 8, 26),
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.82,
      })
    );
    spinAura.rotation.x = Math.PI / 3;
    spinAura.position.y = 0.76;
    g.add(ball, spinAura);
  } else if (kind === 'tusk_nail') {
    const nailSpinGroup = new THREE.Group();
    nailSpinGroup.position.y = 0.72;
    const nail = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1.08, 10),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xec4899,
        emissiveIntensity: 0.88,
        roughness: 0.15,
        metalness: 0.65,
      })
    );
    nail.rotation.x = Math.PI / 2;
    const spinRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.055, 8, 20),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
      })
    );
    spinRing.position.z = -0.18;
    const goldTrail = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.04, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    goldTrail.position.z = -0.4;
    nailSpinGroup.add(nail, spinRing, goldTrail);
    g.add(nailSpinGroup);
  } else {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 1.05, 10),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 0.5,
        roughness: 0.3,
      })
    );
    cone.position.y = 0.55;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.06, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    g.add(cone, ring);
  }
  return g;
}

// ---------- TRACK & WORLD GEOMETRY ----------

function buildTrackRibbonGeometry(
  samples: KartTrackPoint[],
  halfWidth: number,
  normalOffset: number,
  uvRepeatV = 44
): THREE.BufferGeometry {
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const pt = samples[i % n];
    const ox = pt.ux * normalOffset;
    const oy = pt.uy * normalOffset;
    const oz = pt.uz * normalOffset;
    const lx = pt.x - pt.rx * halfWidth + ox;
    const ly = pt.y - pt.ry * halfWidth + oy;
    const lz = pt.z - pt.rz * halfWidth + oz;
    const rx = pt.x + pt.rx * halfWidth + ox;
    const ry = pt.y + pt.ry * halfWidth + oy;
    const rz = pt.z + pt.rz * halfWidth + oz;

    positions.push(lx, ly, lz);
    positions.push(rx, ry, rz);

    const v = (i / n) * uvRepeatV;
    uvs.push(0, v);
    uvs.push(1, v);
  }

  for (let i = 0; i < n; i++) {
    const i0 = i * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    // Counter-clockwise winding viewed from +U above so normals point +U!
    indices.push(i0, i1, i2);
    indices.push(i1, i3, i2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGuardrailWallGeometry(
  samples: KartTrackPoint[],
  offsetLat: number,
  bottomN: number,
  topN: number,
  uvRepeatU = 60
): THREE.BufferGeometry {
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const pt = samples[i % n];
    const bx = pt.x + pt.rx * offsetLat + pt.ux * bottomN;
    const by = pt.y + pt.ry * offsetLat + pt.uy * bottomN;
    const bz = pt.z + pt.rz * offsetLat + pt.uz * bottomN;
    const tx = pt.x + pt.rx * offsetLat + pt.ux * topN;
    const ty = pt.y + pt.ry * offsetLat + pt.uy * topN;
    const tz = pt.z + pt.rz * offsetLat + pt.uz * topN;

    positions.push(bx, by, bz);
    positions.push(tx, ty, tz);

    const u = (i / n) * uvRepeatU;
    uvs.push(u, 0);
    uvs.push(u, 1);
  }

  for (let i = 0; i < n; i++) {
    const i0 = i * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    indices.push(i0, i2, i1);
    indices.push(i1, i2, i3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildKartWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  standAccentHex: string,
  hasSteelBall: boolean,
  itemBoxes: KartItemBoxState[],
  boostPads: KartBoostPadState[],
  racersConfig?: KartWorldRacersConfig
): KartWorldHandles {
  const playerDriver: KartDriverId = racersConfig?.playerDriver ?? 'julia_house';
  const extraRivalDrivers = racersConfig?.extraRivalDrivers ?? [];
  const trackId: KartTrackId = racersConfig?.trackId ?? 'mt_differential';
  const isGreenHill = trackId === 'green_hill_zone';

  const samples = getKartTrackSamples(trackId).samples;

  // Terrain & Coastal Sea Base
  const dummy = new THREE.Object3D();
  const bridgePillarMat = new THREE.MeshStandardMaterial(
    isGreenHill
      ? {
          map: createGreenHillCheckerCliffTexture(maxAnisotropy),
          roughness: 0.72,
          metalness: 0.08,
        }
      : {
          color: 0x334155,
          roughness: 0.72,
          metalness: 0.25,
        }
  );

  if (isGreenHill) {
    // Sparkling Azure Coastal Ocean surrounding the expanded Green Hill Zone
    const oceanGeo = new THREE.PlaneGeometry(1850, 1850);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMesh = new THREE.Mesh(
      oceanGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.16,
        roughness: 0.14,
        metalness: 0.38,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    );
    oceanMesh.position.set(10, -1.65, 0);
    scene.add(oceanMesh);

    // Emerald Grass Island Terrain with sculpted rolling hills & safe clearance beneath road corridors
    const ghTerrainGeo = new THREE.PlaneGeometry(1180, 1180, 84, 84);
    ghTerrainGeo.rotateX(-Math.PI / 2);
    const ghPosAttr = ghTerrainGeo.attributes.position as THREE.BufferAttribute;
    const offsetX = 0;
    const offsetZ = 0;
    for (let i = 0; i < ghPosAttr.count; i++) {
      const worldX = ghPosAttr.getX(i) + offsetX;
      const worldZ = ghPosAttr.getZ(i) + offsetZ;
      const hill =
        Math.sin(worldX * 0.022) * Math.cos(worldZ * 0.022) * 3.4 +
        Math.cos((worldX + worldZ) * 0.012) * 1.8 -
        1.25;

      let minTrackDistSq = Infinity;
      let nearestTrackY = 4;
      for (let sIdx = 0; sIdx < samples.length; sIdx += 2) {
        const sp = samples[sIdx];
        if (sp.isLoop && sp.uy < 0.72) continue;
        const dx = worldX - sp.x;
        const dz = worldZ - sp.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minTrackDistSq) {
          minTrackDistSq = d2;
          nearestTrackY = sp.y;
        }
      }
      // Keep emerald ground smoothly beneath coastal road corridors so grass never pokes through asphalt
      const safeY =
        minTrackDistSq < 32 * 32 ? Math.min(hill, nearestTrackY - 2.3) : hill;
      ghPosAttr.setY(i, safeY);
    }
    ghTerrainGeo.computeVertexNormals();

    const emeraldGround = new THREE.Mesh(
      ghTerrainGeo,
      new THREE.MeshStandardMaterial({
        map: createGreenHillGrassTexture(maxAnisotropy),
        roughness: 0.84,
        metalness: 0.04,
      })
    );
    emeraldGround.position.set(offsetX, 0, offsetZ);
    emeraldGround.receiveShadow = true;
    scene.add(emeraldGround);
  } else {
    // Textured Snowy Alpine Valley Terrain with subtle hills outside the road
    const groundGeo = new THREE.PlaneGeometry(960, 960, 36, 36);
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i) + 60;
      const vz = posAttr.getZ(i);
      const wave =
        Math.sin(vx * 0.03) * Math.cos(vz * 0.03) * 1.4 - 2.2;
      posAttr.setY(i, wave);
    }
    groundGeo.computeVertexNormals();

    const snowFloor = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({
        map: createSnowTerrainTexture(maxAnisotropy),
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    snowFloor.position.set(60, -0.8, 0);
    snowFloor.receiveShadow = true;
    scene.add(snowFloor);
  }

  // Highway Surface + Checkered Cliff / Crimson Steel Girder Sub-Deck
  const roadTex = isGreenHill
    ? createGreenHillRoadTexture(maxAnisotropy)
    : createAsphaltRoadTexture(maxAnisotropy);
  const uvRoadV = isGreenHill ? 88 : 44;
  const uvRailU = isGreenHill ? 120 : 60;
  const roadGeo = buildTrackRibbonGeometry(
    samples,
    TRACK_HALF_WIDTH + 1.35,
    0.02,
    uvRoadV
  );
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: isGreenHill ? 0.56 : 0.48,
    metalness: isGreenHill ? 0.08 : 0.12,
    side: THREE.DoubleSide,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  const deckGeo = buildTrackRibbonGeometry(
    samples,
    TRACK_HALF_WIDTH + (isGreenHill ? 2.05 : 1.85),
    -0.42,
    uvRoadV
  );
  const deckMat = isGreenHill
    ? new THREE.MeshStandardMaterial({
        map: createGreenHillCheckerCliffTexture(maxAnisotropy),
        roughness: 0.68,
        metalness: 0.06,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.42,
        metalness: 0.55,
        side: THREE.DoubleSide,
      });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  scene.add(deckMesh);

  // Guardrail Ribbons along Left & Right Edges
  const railMat = new THREE.MeshStandardMaterial({
    color: isGreenHill ? 0xfacc15 : 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.82,
    side: THREE.DoubleSide,
  });
  const neonRailMat = new THREE.MeshBasicMaterial({
    color: isGreenHill ? 0xef4444 : 0x38bdf8,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const lat = side * (TRACK_HALF_WIDTH + 1.32);
    const rail = new THREE.Mesh(
      buildGuardrailWallGeometry(samples, lat, 0.35, 0.82, uvRailU),
      railMat
    );
    scene.add(rail);

    const glowStrip = new THREE.Mesh(
      buildGuardrailWallGeometry(samples, lat - side * 0.05, 0.48, 0.58, uvRailU),
      neonRailMat
    );
    scene.add(glowStrip);
  }

  // Instanced Bridge Pillars (only on non-loop road spans so pillars never pierce inside 360° loops!)
  const pillarSpots: KartTrackPoint[] = [];
  const targetPillarSlots = isGreenHill ? 96 : 56;
  for (let i = 0; i < targetPillarSlots; i++) {
    const pt = sampleTrackAt((i / targetPillarSlots) % 1, samples);
    if (!pt.isLoop || pt.uy > 0.88) {
      pillarSpots.push(pt);
    }
  }
  const bridgePillarGeo = new THREE.CylinderGeometry(
    isGreenHill ? 1.35 : 1.1,
    isGreenHill ? 1.65 : 1.35,
    24,
    isGreenHill ? 8 : 10
  );
  const bridgePillars = new THREE.InstancedMesh(
    bridgePillarGeo,
    bridgePillarMat,
    pillarSpots.length
  );
  for (let i = 0; i < pillarSpots.length; i++) {
    const pt = pillarSpots[i];
    dummy.position.set(pt.x, pt.y - 12.35, pt.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bridgePillars.setMatrixAt(i, dummy.matrix);
  }
  bridgePillars.computeBoundingSphere();
  scene.add(bridgePillars);

  const ghSpinningRings: THREE.Mesh[] = [];
  let ghWaterfallMesh: THREE.Mesh | null = null;

  if (isGreenHill) {
    // 1. Trackside Sonic Star Posts along non-loop curves
    const postSpots: KartTrackPoint[] = [];
    for (let i = 0; i < 48; i++) {
      const pt = sampleTrackAt(((i + 0.5) / 48) % 1, samples);
      if (!pt.isLoop) postSpots.push(pt);
    }
    const postPole = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.18, 4.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.25 }),
      postSpots.length
    );
    const postOrb = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.48, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      }),
      postSpots.length
    );
    for (let i = 0; i < postSpots.length; i++) {
      const pt = postSpots[i];
      const side = i % 2 === 0 ? 1 : -1;
      const px = pt.x + pt.rx * side * (TRACK_HALF_WIDTH + 1.65);
      const pz = pt.z + pt.rz * side * (TRACK_HALF_WIDTH + 1.65);
      dummy.position.set(px, pt.y + 2.1, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postPole.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, pt.y + 4.45, pz);
      dummy.updateMatrix();
      postOrb.setMatrixAt(i, dummy.matrix);
    }
    postPole.computeBoundingSphere();
    postOrb.computeBoundingSphere();
    scene.add(postPole, postOrb);

    // 2. Functional 360° Loop Structural Ribs, Checkered Casing Spars & Glowing Overhead Rings!
    const loopSamples = samples.filter((sp) => sp.isLoop);
    const ribGeo = new THREE.BoxGeometry((TRACK_HALF_WIDTH + 2.4) * 2, 1.35, 1.85);
    const ribMat = new THREE.MeshStandardMaterial({
      map: createGreenHillCheckerCliffTexture(maxAnisotropy),
      roughness: 0.65,
      metalness: 0.12,
    });
    const ribStep = Math.max(1, Math.floor(loopSamples.length / 26));
    const chosenRibs = loopSamples.filter((_, idx) => idx % ribStep === 0);
    const loopRibMesh = new THREE.InstancedMesh(ribGeo, ribMat, chosenRibs.length);
    for (let i = 0; i < chosenRibs.length; i++) {
      const lp = chosenRibs[i];
      _loopVecX.set(-lp.rx, -lp.ry, -lp.rz).normalize();
      _loopVecY.set(lp.ux, lp.uy, lp.uz).normalize();
      _loopVecZ.set(lp.tx, lp.ty, lp.tz).normalize();
      _loopBasisMat.makeBasis(_loopVecX, _loopVecY, _loopVecZ);
      dummy.quaternion.setFromRotationMatrix(_loopBasisMat);
      dummy.position.set(
        lp.x - lp.ux * 1.1,
        lp.y - lp.uy * 1.1,
        lp.z - lp.uz * 1.1
      );
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      loopRibMesh.setMatrixAt(i, dummy.matrix);
    }
    loopRibMesh.computeBoundingSphere();
    scene.add(loopRibMesh);

    // Neon Sonic Speed Gates at both Loop Entrances + Golden Chaos Rings hovering inside both 360° loops!
    const ringGeo = new THREE.TorusGeometry(0.95, 0.19, 10, 22);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.55,
      metalness: 0.9,
      roughness: 0.15,
    });
    const loopGateMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.75,
    });
    let prevLoopFlag = false;
    for (let idx = 0; idx < samples.length; idx++) {
      const sp = samples[idx];
      if (sp.isLoop && !prevLoopFlag) {
        // Loop Entry Archway!
        const gate = new THREE.Mesh(
          new THREE.TorusGeometry(TRACK_HALF_WIDTH + 1.8, 0.58, 10, 24, Math.PI),
          loopGateMat
        );
        gate.position.set(sp.x, sp.y + 0.1, sp.z);
        gate.rotation.y = Math.atan2(sp.tx, sp.tz);
        scene.add(gate);
      }
      prevLoopFlag = Boolean(sp.isLoop);
    }

    const loopRingStep = Math.max(1, Math.floor(loopSamples.length / 18));
    for (let i = 0; i < loopSamples.length; i += loopRingStep) {
      const lp = loopSamples[i];
      const rMesh = new THREE.Mesh(ringGeo, ringMat);
      rMesh.position.set(
        lp.x + lp.ux * 1.9,
        lp.y + lp.uy * 1.9,
        lp.z + lp.uz * 1.9
      );
      rMesh.rotation.y = lp.s * Math.PI * 16;
      scene.add(rMesh);
      ghSpinningRings.push(rMesh);
    }

    // 3. Cascading Blue Waterfall Cliff beside the Western Coastal Bay (s ~ 0.30)
    const wfPt = sampleTrackAt(0.3, samples);
    const wfGroup = new THREE.Group();
    wfGroup.position.set(
      wfPt.x + wfPt.rx * (TRACK_HALF_WIDTH + 22),
      -1.5,
      wfPt.z + wfPt.rz * (TRACK_HALF_WIDTH + 22)
    );
    wfGroup.rotation.y = Math.atan2(-wfPt.rx, -wfPt.rz);

    const wfCliff = new THREE.Mesh(
      new THREE.BoxGeometry(19, 30, 12),
      bridgePillarMat
    );
    wfCliff.position.set(0, 15, -2);
    const wfGrassCap = new THREE.Mesh(
      new THREE.BoxGeometry(20.4, 2.4, 13.4),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 })
    );
    wfGrassCap.position.set(0, 30.4, -2);
    const wfWaterSheet = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 28.5),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      })
    );
    wfWaterSheet.position.set(0, 14.2, 4.25);
    ghWaterfallMesh = wfWaterSheet;

    const wfFoam = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 6.8, 18),
      new THREE.MeshBasicMaterial({
        color: 0xf0f9ff,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    wfFoam.rotation.x = -Math.PI / 2;
    wfFoam.position.set(0, 0.25, 4.6);
    wfGroup.add(wfCliff, wfGrassCap, wfWaterSheet, wfFoam);
    scene.add(wfGroup);

    // 4. Floating Golden Chaos Rings along Straights, Bridges & Spring Ramp!
    const ringPlacements: Array<{ s: number; lateral: number; yAdd: number }> = [
      { s: 0.02, lateral: -4.2, yAdd: 1.6 },
      { s: 0.03, lateral: -4.2, yAdd: 1.6 },
      { s: 0.04, lateral: -4.2, yAdd: 1.6 },
      { s: 0.21, lateral: 6.4, yAdd: 1.8 },
      { s: 0.22, lateral: 6.4, yAdd: 1.8 },
      { s: 0.38, lateral: -6.5, yAdd: 1.7 },
      { s: 0.39, lateral: -6.5, yAdd: 1.7 },
      { s: 0.49, lateral: 0, yAdd: 4.1 },
      { s: 0.59, lateral: 0, yAdd: 1.8 },
      { s: 0.6, lateral: 0, yAdd: 1.8 },
      { s: 0.81, lateral: 6.6, yAdd: 1.7 },
      { s: 0.82, lateral: 6.6, yAdd: 1.7 },
      { s: 0.92, lateral: 0, yAdd: 2.2 },
    ];
    for (const rp of ringPlacements) {
      const pt = sampleTrackAt(rp.s, samples);
      const rMesh = new THREE.Mesh(ringGeo, ringMat);
      rMesh.position.set(
        pt.x + pt.rx * rp.lateral,
        pt.y + rp.yAdd,
        pt.z + pt.rz * rp.lateral
      );
      rMesh.userData.baseY = pt.y + rp.yAdd;
      rMesh.rotation.y = rp.s * Math.PI * 10;
      scene.add(rMesh);
      ghSpinningRings.push(rMesh);
    }

    // 5. Classic Carved Green Hill Totem Pillars overlooking Curves
    const totemBodyMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.75,
    });
    const totemAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    });
    const totemEyeMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const totemSpots: Array<[number, number]> = [
      [0.18, 1],
      [0.27, -1],
      [0.42, 1],
      [0.54, -1],
      [0.8, 1],
      [0.91, -1],
    ];
    for (const [sPos, side] of totemSpots) {
      const pt = sampleTrackAt(sPos, samples);
      if (pt.isLoop) continue;
      const totem = new THREE.Group();
      totem.position.set(
        pt.x + pt.rx * side * (TRACK_HALF_WIDTH + 6.5),
        pt.y - 1.2,
        pt.z + pt.rz * side * (TRACK_HALF_WIDTH + 6.5)
      );
      totem.rotation.y = Math.atan2(-pt.rx * side, -pt.rz * side);

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.2, 2.2), totemBodyMat);
      base.position.y = 4.1;
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 2.35), totemAccentMat);
      band.position.y = 4.6;
      const wings = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.1, 0.7), totemAccentMat);
      wings.position.y = 6.2;
      const head = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.4, 2.5), totemBodyMat);
      head.position.y = 8.9;
      for (const ex of [-0.65, 0.65]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), totemEyeMat);
        eye.position.set(ex, 9.1, 1.25);
        totem.add(eye);
      }
      totem.add(base, band, wings, head);
      scene.add(totem);
    }
  } else {
    // Trackside Glowing Streetlamps (alternating left & right)
    const lampCount = 40;
    const lampPoleMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 }),
      lampCount
    );
    const lampHeadMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.45, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      lampCount
    );
    for (let i = 0; i < lampCount; i++) {
      const pt = sampleTrackAt(((i + 0.5) / lampCount) % 1, samples);
      const side = i % 2 === 0 ? 1 : -1;
      const px = pt.x + pt.rx * side * (TRACK_HALF_WIDTH + 1.55);
      const pz = pt.z + pt.rz * side * (TRACK_HALF_WIDTH + 1.55);
      dummy.position.set(px, pt.y + 3.0, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px - pt.rx * side * 0.45, pt.y + 6.1, pz - pt.rz * side * 0.45);
      dummy.updateMatrix();
      lampHeadMesh.setMatrixAt(i, dummy.matrix);
    }
    lampPoleMesh.computeBoundingSphere();
    lampHeadMesh.computeBoundingSphere();
    scene.add(lampPoleMesh, lampHeadMesh);

    // Neon Cyber-Alpine Speed Tunnel Arches on the fast return sweep (s: 0.80 .. 0.90)
    const tunnelArchGeo = new THREE.TorusGeometry(TRACK_HALF_WIDTH + 1.6, 0.52, 8, 22, Math.PI);
    const tunnelCyanMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.7,
    });
    const tunnelPinkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.7,
    });
    for (let i = 0; i < 10; i++) {
      const sPos = 0.8 + i * 0.011;
      const pt = sampleTrackAt(sPos, samples);
      const arch = new THREE.Mesh(
        tunnelArchGeo,
        i % 2 === 0 ? tunnelCyanMat : tunnelPinkMat
      );
      arch.position.set(pt.x, pt.y + 0.2, pt.z);
      arch.rotation.y = Math.atan2(pt.tx, pt.tz);
      scene.add(arch);
    }
  }

  // Corner Chevron Warning Signs along outer curves
  const signTex = createCurveSignTexture(maxAnisotropy);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xfacc15,
    emissiveMap: signTex,
    emissiveIntensity: 0.35,
  });
  for (const [sPos, side] of [
    [0.18, 1],
    [0.29, -1],
    [0.42, 1],
    [0.57, 1],
    [0.82, -1],
    [0.92, 1],
  ] as Array<[number, number]>) {
    const pt = sampleTrackAt(sPos, samples);
    if (pt.isLoop) continue;
    const signGroup = new THREE.Group();
    signGroup.position.set(
      pt.x + pt.rx * side * (TRACK_HALF_WIDTH + 2.2),
      pt.y + 1.9,
      pt.z + pt.rz * side * (TRACK_HALF_WIDTH + 2.2)
    );
    signGroup.rotation.y = Math.atan2(-pt.tx, -pt.tz);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 0.2), signMat);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8),
      bridgePillarMat
    );
    post.position.y = -1.3;
    signGroup.add(board, post);
    scene.add(signGroup);
  }

  // Grand Checkered Start / Finish Archway with Interactive 3-Light Starting Gantry
  const startPt = sampleTrackAt(0.0, samples);
  const startAngle = Math.atan2(startPt.tx, startPt.tz);
  const startGroup = new THREE.Group();
  startGroup.position.set(startPt.x, startPt.y, startPt.z);
  startGroup.rotation.y = startAngle;

  const checkerMat = new THREE.MeshStandardMaterial({
    map: createCheckerTexture(maxAnisotropy),
    roughness: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const startStrip = new THREE.Mesh(
    new THREE.PlaneGeometry((TRACK_HALF_WIDTH + 1.1) * 2, 3.6),
    checkerMat
  );
  startStrip.rotation.x = -Math.PI / 2;
  startStrip.position.y = 0.05;
  startGroup.add(startStrip);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.24,
    metalness: 0.82,
  });
  for (const px of [-(TRACK_HALF_WIDTH + 1.4), TRACK_HALF_WIDTH + 1.4]) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.65, 8.8, 12),
      pillarMat
    );
    pillar.position.set(px, 4.4, 0);
    pillar.castShadow = true;
    startGroup.add(pillar);

    // Checkered waving flag topper on each pillar
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.1, 0.12),
      checkerMat
    );
    flag.position.set(px, 9.2, 0);
    startGroup.add(flag);
  }

  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry((TRACK_HALF_WIDTH + 1.9) * 2, 3.0, 0.65),
    new THREE.MeshStandardMaterial({
      map: isGreenHill
        ? createGreenHillBannerTexture(maxAnisotropy)
        : createBannerTexture(maxAnisotropy),
      roughness: 0.35,
    })
  );
  archSign.position.set(0, 7.8, 0);
  startGroup.add(archSign);

  // Starting Traffic Lights (Red -> Amber -> Green) suspended under the arch!
  const gantryRedMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.1,
  });
  const gantryAmberMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    emissive: 0xfacc15,
    emissiveIntensity: 0.1,
  });
  const gantryGreenMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    emissive: 0x22c55e,
    emissiveIntensity: 0.1,
  });
  const lightHousing = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  lightHousing.position.set(0, 5.75, 0);
  startGroup.add(lightHousing);

  const lRed = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), gantryRedMat);
  lRed.position.set(-1.15, 5.75, -0.32);
  const lAmber = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), gantryAmberMat);
  lAmber.position.set(0, 5.75, -0.32);
  const lGreen = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), gantryGreenMat);
  lGreen.position.set(1.15, 5.75, -0.32);
  startGroup.add(lRed, lAmber, lGreen);
  scene.add(startGroup);

  // Boost Pads along track (oriented cleanly to track tangent & surface normal U)
  const boostTex = createBoostChevronTexture(maxAnisotropy);
  const boostMat = new THREE.MeshBasicMaterial({
    map: boostTex,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  for (const pad of boostPads) {
    const pt = sampleTrackAt(pad.s, samples);
    _loopVecX.set(-pt.rx, -pt.ry, -pt.rz).normalize();
    _loopVecY.set(pt.ux, pt.uy, pt.uz).normalize();
    _loopVecZ.set(pt.tx, pt.ty, pt.tz).normalize();
    _loopBasisMat.makeBasis(_loopVecX, _loopVecY, _loopVecZ);

    if (pad.isRamp) {
      // Raised 3D Jump Ramp with bright boost chevrons!
      const rampGroup = new THREE.Group();
      rampGroup.position.set(
        pt.x + pt.rx * pad.lateral + pt.ux * 0.35,
        pt.y + pt.ry * pad.lateral + pt.uy * 0.35,
        pt.z + pt.rz * pad.lateral + pt.uz * 0.35
      );
      rampGroup.quaternion.setFromRotationMatrix(_loopBasisMat);
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.36, 7.2),
        new THREE.MeshStandardMaterial({
          map: boostTex,
          emissive: 0x38bdf8,
          emissiveMap: boostTex,
          emissiveIntensity: 0.75,
        })
      );
      deck.rotation.x = -0.18;
      const rampSupport = new THREE.Mesh(
        new THREE.BoxGeometry(5.3, 0.96, 3.4),
        bridgePillarMat
      );
      rampSupport.position.set(0, 0.08, 1.75);
      rampGroup.add(deck, rampSupport);
      scene.add(rampGroup);
    } else {
      const padHolder = new THREE.Group();
      padHolder.position.set(
        pt.x + pt.rx * pad.lateral + pt.ux * 0.06,
        pt.y + pt.ry * pad.lateral + pt.uy * 0.06,
        pt.z + pt.rz * pad.lateral + pt.uz * 0.06
      );
      padHolder.quaternion.setFromRotationMatrix(_loopBasisMat);
      const padMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 5.8), boostMat);
      padMesh.rotation.x = -Math.PI / 2;
      padHolder.add(padMesh);
      scene.add(padHolder);
    }
  }

  // Iridescent Double-Layer '?' Item Boxes with Glowing Holo-Rings
  const boxTex = createItemBoxTexture(maxAnisotropy);
  const boxInnerMat = new THREE.MeshStandardMaterial({
    map: boxTex,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.25,
  });
  const boxShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.36,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  const boxInnerGeo = new THREE.BoxGeometry(1.38, 1.38, 1.38);
  const boxShellGeo = new THREE.BoxGeometry(1.86, 1.86, 1.86);
  const boxHaloGeo = new THREE.RingGeometry(0.85, 1.22, 20);
  const boxHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  const boxGroups = new Map<string, THREE.Group>();
  for (const box of itemBoxes) {
    const pt = sampleTrackAt(box.s, samples);
    const grp = new THREE.Group();
    grp.position.set(
      pt.x + pt.rx * box.lateral + pt.ux * 1.45,
      pt.y + pt.ry * box.lateral + pt.uy * 1.45,
      pt.z + pt.rz * box.lateral + pt.uz * 1.45
    );
    _loopVecX.set(-pt.rx, -pt.ry, -pt.rz).normalize();
    _loopVecY.set(pt.ux, pt.uy, pt.uz).normalize();
    _loopVecZ.set(pt.tx, pt.ty, pt.tz).normalize();
    _loopBasisMat.makeBasis(_loopVecX, _loopVecY, _loopVecZ);
    grp.quaternion.setFromRotationMatrix(_loopBasisMat);
    const inner = new THREE.Mesh(boxInnerGeo, boxInnerMat);
    const outer = new THREE.Mesh(boxShellGeo, boxShellMat);
    outer.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    const halo = new THREE.Mesh(boxHaloGeo, boxHaloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -1.36;
    grp.add(inner, outer, halo);
    scene.add(grp);
    boxGroups.set(box.id, grp);
  }

  // Green Hill Zone Palm Trees + Sunflowers + Checkered Mesa Hills OR Alpine Pine Trees + Snowy Peaks
  if (isGreenHill) {
    const palmPlacements: Array<{ x: number; y: number; z: number; side: number; sc: number; idx: number }> = [];
    const isClearOfAllTrack = (wx: number, wz: number, minDist: number): boolean => {
      const minD2 = minDist * minDist;
      for (let sIdx = 0; sIdx < samples.length; sIdx += 3) {
        const sp = samples[sIdx];
        const dx = wx - sp.x;
        const dz = wz - sp.z;
        if (dx * dx + dz * dz < minD2) return false;
      }
      return true;
    };

    for (let i = 0; i < 120; i++) {
      const pt = sampleTrackAt((i / 120 + 0.008) % 1, samples);
      if (pt.isLoop) continue;
      const side = i % 2 === 0 ? 1 : -1;
      const dist = TRACK_HALF_WIDTH + 9.8 + ((i * 11) % 28);
      const x = pt.x + pt.rx * side * dist;
      const z = pt.z + pt.rz * side * dist;
      if (!isClearOfAllTrack(x, z, TRACK_HALF_WIDTH + 6.5)) continue;
      const sc = 0.88 + ((i * 17) % 36) / 100;
      const baseY = Math.max(-1.4, pt.y - 2.4);
      palmPlacements.push({ x, y: baseY, z, side, sc, idx: i });
    }

    const palmTrunkGeo = new THREE.CylinderGeometry(0.32, 0.58, 8.6, 7);
    const palmTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.85,
    });
    const palmCrownGeo = new THREE.SphereGeometry(0.75, 8, 6);
    const palmCoconutMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.78,
    });
    const frondGeo = new THREE.ConeGeometry(1.15, 5.2, 5);
    frondGeo.translate(0, 2.3, 0);
    frondGeo.rotateX(Math.PI * 0.42);
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.65,
    });

    const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmPlacements.length);
    const palmCoconuts = new THREE.InstancedMesh(
      palmCrownGeo,
      palmCoconutMat,
      palmPlacements.length
    );
    const palmFronds = new THREE.InstancedMesh(frondGeo, frondMat, palmPlacements.length * 5);
    const frondTint = new THREE.Color();

    for (let i = 0; i < palmPlacements.length; i++) {
      const p = palmPlacements[i];
      dummy.position.set(p.x, p.y + 4.3 * p.sc, p.z);
      dummy.scale.set(p.sc, p.sc, p.sc);
      dummy.rotation.set(0.06 * p.side, (p.idx * 0.9) % (Math.PI * 2), -0.05 * p.side);
      dummy.updateMatrix();
      palmTrunks.setMatrixAt(i, dummy.matrix);

      const topY = p.y + 8.5 * p.sc;
      dummy.position.set(p.x, topY - 0.3 * p.sc, p.z);
      dummy.scale.set(p.sc, p.sc, p.sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      palmCoconuts.setMatrixAt(i, dummy.matrix);

      for (let f = 0; f < 5; f++) {
        dummy.position.set(p.x, topY, p.z);
        dummy.rotation.set(0, (p.idx * 0.6 + (f / 5) * Math.PI * 2) % (Math.PI * 2), 0);
        dummy.scale.set(p.sc, p.sc, p.sc);
        dummy.updateMatrix();
        const fIdx = i * 5 + f;
        palmFronds.setMatrixAt(fIdx, dummy.matrix);
        frondTint.setHSL(0.35 + ((f + p.idx) % 3) * 0.015, 0.76, 0.4 + (f % 2) * 0.07);
        palmFronds.setColorAt(fIdx, frondTint);
      }
    }
    palmTrunks.computeBoundingSphere();
    palmCoconuts.computeBoundingSphere();
    palmFronds.computeBoundingSphere();
    scene.add(palmTrunks, palmCoconuts, palmFronds);

    // Tall Cheerful Green Hill Sunflowers along non-loop road shoulders
    const sfPlacements: Array<{ pt: KartTrackPoint; side: number; x: number; z: number }> = [];
    for (let i = 0; i < 36; i++) {
      const pt = sampleTrackAt((i / 36 + 0.025) % 1, samples);
      if (pt.isLoop) continue;
      const side = i % 2 === 0 ? -1 : 1;
      const dist = TRACK_HALF_WIDTH + 4.4;
      const x = pt.x + pt.rx * side * dist;
      const z = pt.z + pt.rz * side * dist;
      if (!isClearOfAllTrack(x, z, TRACK_HALF_WIDTH + 2.6)) continue;
      sfPlacements.push({ pt, side, x, z });
    }
    const sfStalks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.18, 4.0, 6),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }),
      sfPlacements.length
    );
    const sfPetals = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.95, 0.34, 6, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.25,
        roughness: 0.45,
      }),
      sfPlacements.length
    );
    const sfCenters = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.66, 0.66, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
      sfPlacements.length
    );
    for (let i = 0; i < sfPlacements.length; i++) {
      const sf = sfPlacements[i];
      dummy.position.set(sf.x, sf.pt.y + 1.4, sf.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sfStalks.setMatrixAt(i, dummy.matrix);

      const faceYaw = Math.atan2(-sf.pt.rx * sf.side, -sf.pt.rz * sf.side);
      dummy.position.set(sf.x, sf.pt.y + 3.55, sf.z);
      dummy.rotation.set(0, faceYaw, 0);
      dummy.updateMatrix();
      sfPetals.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(Math.PI / 2, 0, -faceYaw);
      dummy.updateMatrix();
      sfCenters.setMatrixAt(i, dummy.matrix);
    }
    sfStalks.computeBoundingSphere();
    sfPetals.computeBoundingSphere();
    sfCenters.computeBoundingSphere();
    scene.add(sfStalks, sfPetals, sfCenters);

    // Flat-topped Emerald-Capped Checkered Mesa Cliffs framing the wider horizon
    const mesaSideMat = new THREE.MeshStandardMaterial({
      map: createGreenHillCheckerCliffTexture(maxAnisotropy),
      roughness: 0.72,
    });
    const mesaTopMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.76,
    });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const rad = 395 + (i % 3) * 48;
      const mx = Math.cos(angle) * rad;
      const mz = Math.sin(angle) * rad;
      const h = 44 + (i % 4) * 18;
      const rBot = 32 + (i % 3) * 12;
      const rTop = rBot * 0.72;

      const cliff = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, h, 8),
        mesaSideMat
      );
      cliff.position.set(mx, h * 0.5 - 3, mz);
      cliff.rotation.y = i * 0.45;
      scene.add(cliff);

      const turfCap = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop * 1.05, rTop * 1.02, 3.2, 8),
        mesaTopMat
      );
      turfCap.position.set(mx, h - 1.8, mz);
      turfCap.rotation.y = i * 0.45;
      scene.add(turfCap);
    }
  } else {
    // Layered Snow-Dusted Pine Trees (InstancedMesh with 2 foliage tiers per tree!)
    const treeCount = 86;
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.62, 2.8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.9,
    });
    const lowerCanopyGeo = new THREE.ConeGeometry(2.65, 5.2, 8);
    const upperCanopyGeo = new THREE.ConeGeometry(1.9, 4.4, 8);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.78,
    });
    const snowCrownMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.7,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const lowerCanopies = new THREE.InstancedMesh(
      lowerCanopyGeo,
      foliageMat,
      treeCount
    );
    const upperCanopies = new THREE.InstancedMesh(
      upperCanopyGeo,
      snowCrownMat,
      treeCount
    );
    const tint = new THREE.Color();

    for (let i = 0; i < treeCount; i++) {
      const pt = sampleTrackAt((i / treeCount + 0.013) % 1, samples);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = TRACK_HALF_WIDTH + 9.5 + ((i * 7) % 24);
      const x = pt.x + pt.rx * side * dist;
      const z = pt.z + pt.rz * side * dist;
      const scale = 0.95 + ((i * 19) % 35) / 100;

      dummy.position.set(x, -0.4, z);
      dummy.scale.set(scale, scale, scale);
      dummy.rotation.y = (i * 1.1) % (Math.PI * 2);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.1 * scale, z);
      dummy.updateMatrix();
      lowerCanopies.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.36 + ((i % 5) - 2) * 0.015, 0.56, 0.24 + (i % 4) * 0.035);
      lowerCanopies.setColorAt(i, tint);

      dummy.position.set(x, 5.6 * scale, z);
      dummy.updateMatrix();
      upperCanopies.setMatrixAt(i, dummy.matrix);
    }
    trunks.computeBoundingSphere();
    lowerCanopies.computeBoundingSphere();
    upperCanopies.computeBoundingSphere();
    scene.add(trunks, lowerCanopies, upperCanopies);

    // Towering Snow-Capped Alpine Peaks framing the horizon
    const peakMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.65,
    });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const rad = 235 + (i % 3) * 40;
      const px = 58 + Math.cos(angle) * rad;
      const pz = Math.sin(angle) * rad;
      const h = 68 + (i % 4) * 24;
      const r = 40 + (i % 3) * 12;

      const mountain = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), peakMat);
      mountain.position.set(px, h * 0.5 - 3, pz);
      mountain.rotation.y = i * 0.4;
      scene.add(mountain);

      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.44, h * 0.44, 8),
        capMat
      );
      snowCap.position.set(px, h * 0.79 - 3, pz);
      snowCap.rotation.y = i * 0.4;
      scene.add(snowCap);
    }
  }

  // Helper to instantiate any playable/NPC standard kart rig
  const createDriverRig = (driverId: KartDriverId): HeroKartRig =>
    driverId === 'cj_ps2'
      ? buildCjConvertibleKart(maxAnisotropy, standAccentHex)
      : driverId === 'sonic_md'
      ? buildSonicSpeedStarKart(maxAnisotropy, standAccentHex)
      : driverId === 'johnny_sbr'
      ? buildJohnnyWheelchairKart(maxAnisotropy, standAccentHex)
      : buildHeroDoubleKart(maxAnisotropy, standAccentHex, hasSteelBall);

  // Player Kart (Julia & House OR CJ in his Green Convertible!)
  const heroKart = createDriverRig(playerDriver);
  // Boss Rival Ambulance (Dr. Bowser & Koopa Troopa)
  const bowserKart = buildBowserAmbulanceKart(maxAnisotropy);
  scene.add(heroKart.root, bowserKart.root);

  // Any Extra Arcade NPC Karts (e.g. CJ NPC when playing Julia, or Julia & House NPC when playing CJ!)
  const extraRivalKarts = new Map<string, HeroKartRig>();
  for (const extraDriver of extraRivalDrivers) {
    if (extraDriver === playerDriver || extraDriver === 'bowser_koopa') continue;
    const npcId = `npc_${extraDriver}`;
    const rig = createDriverRig(extraDriver);
    extraRivalKarts.set(npcId, rig);
    scene.add(rig.root);
  }

  const projectileGroup = new THREE.Group();
  scene.add(projectileGroup);
  const projectileMeshes = new Map<number, THREE.Group>();
  let steelBallTemplate: THREE.Group | null = null;
  let molotovTemplate: THREE.Group | null = null;
  if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    const projLoader = createCompatGltfLoader();
    projLoader.load(
      resolveAssetUrl('models/gyro_steel_ball.glb'),
      (gltf) => {
        steelBallTemplate = normalizeAndStripLightsFromSteelBall(gltf.scene, 0.92);
      },
      undefined,
      () => {
        // Fallback procedural Steel Ball used if offline
      }
    );
    projLoader.load(
      resolveAssetUrl('models/chicken_gun_molotov.glb'),
      (gltf) => {
        molotovTemplate = normalizeAndStripLightsFromMolotov(gltf.scene, 0.75);
      },
      undefined,
      () => {
        // Fallback procedural Molotov used if offline
      }
    );
  }

  const updateStandardRig = (
    rig: HeroKartRig,
    racer: KartRacerState,
    timeSec: number,
    dt: number
  ) => {
    const pt = sampleTrackAt(racer.s, samples);
    rig.root.position.set(
      pt.x + pt.rx * racer.lateral,
      pt.y + pt.ry * racer.lateral,
      pt.z + pt.rz * racer.lateral
    );
    const relYaw = pt.isLoop
      ? racer.loopRelYaw
      : normalizeAngle(racer.yaw - Math.atan2(pt.tx, pt.tz));
    const driftVisualYaw = racer.drifting ? -racer.driftDir * 0.22 : 0;
    const spinYaw = racer.spinoutTimer > 0 ? racer.spinoutTimer * 12 : 0;
    const visYaw = relYaw + driftVisualYaw + spinYaw;
    const cosY = Math.cos(visYaw);
    const sinY = Math.sin(visYaw);
    _loopVecZ
      .set(
        pt.tx * cosY - pt.rx * sinY,
        pt.ty * cosY - pt.ry * sinY,
        pt.tz * cosY - pt.rz * sinY
      )
      .normalize();
    _loopVecY.set(pt.ux, pt.uy, pt.uz).normalize();
    _loopVecX.crossVectors(_loopVecY, _loopVecZ).normalize();
    _loopBasisMat.makeBasis(_loopVecX, _loopVecY, _loopVecZ);
    rig.root.quaternion.setFromRotationMatrix(_loopBasisMat);

    rig.bodyPivot.position.y = racer.hopY;
    rig.shadowMesh.scale.setScalar(Math.max(0.45, 1 - racer.hopY * 0.1));
    rig.bodyPivot.rotation.x =
      (pt.isLoop ? 0 : -Math.asin(Math.max(-0.5, Math.min(0.5, pt.ty)))) -
      Math.max(-0.22, Math.min(0.22, racer.hopVel * 0.018));
    rig.bodyPivot.rotation.z =
      -racer.steerAngle * 0.11 + (racer.drifting ? racer.driftDir * 0.1 : 0);

    const wheelSpin = (racer.speed * dt) / 0.45;
    rig.frontLeftWheel.rotation.y = -racer.steerAngle * 0.38;
    rig.frontRightWheel.rotation.y = -racer.steerAngle * 0.38;
    rig.steeringWheel.rotation.z = racer.steerAngle * 0.85;
    rig.frontLeftWheel.children[0].rotation.x += wheelSpin;
    rig.frontRightWheel.children[0].rotation.x += wheelSpin;
    rig.rearLeftWheel.children[0].rotation.x += wheelSpin;
    rig.rearRightWheel.children[0].rotation.x += wheelSpin;

    const boosting = racer.boostTimer > 0 || racer.starAuraTimer > 0;
    rig.flameLeft.visible = boosting;
    rig.flameRight.visible = boosting;
    rig.flameCoreLeft.visible = boosting;
    rig.flameCoreRight.visible = boosting;
    if (boosting) {
      const fScale = 0.9 + Math.sin(timeSec * 38) * 0.28;
      rig.flameLeft.scale.set(1, 1, fScale);
      rig.flameRight.scale.set(1, 1, fScale);
      rig.flameCoreLeft.scale.set(1, 1, fScale * 0.95);
      rig.flameCoreRight.scale.set(1, 1, fScale * 0.95);
    }

    const showSparks = racer.drifting && racer.driftTier > 0;
    rig.sparkLeft.visible = showSparks;
    rig.sparkRight.visible = showSparks;
    if (showSparks) {
      rig.sparkMat.color.setHex(
        racer.driftTier === 3
          ? 0xec4899
          : racer.driftTier === 2
          ? 0xf97316
          : 0x38bdf8
      );
      const spScale = 0.85 + racer.driftTier * 0.28;
      rig.sparkLeft.scale.setScalar(spScale);
      rig.sparkRight.scale.setScalar(spScale);
      rig.sparkLeft.rotation.y += dt * 16;
      rig.sparkRight.rotation.y -= dt * 16;
    }

    rig.auraRing.visible = racer.starAuraTimer > 0;
    if (rig.auraRing.visible) {
      rig.auraRing.rotation.z += dt * 8;
    }

    for (const [itemKey, itemGrp] of Object.entries(rig.heldItemVisuals) as Array<
      [KartItemId, THREE.Group]
    >) {
      itemGrp.visible = racer.heldItem === itemKey;
      if (itemGrp.visible) {
        itemGrp.rotation.y += dt * 3.5;
        itemGrp.position.y = Math.sin(timeSec * 5) * 0.14;
      }
    }

    if (rig.houseGroup) {
      rig.houseGroup.rotation.z = Math.sin(timeSec * 4.5) * 0.06;
    }
    rig.juliaHead.rotation.y = -racer.steerAngle * 0.22;
    rig.updateDriverPose?.(racer, timeSec, dt);
  };

  const updateVisuals = (
    timeSec: number,
    dt: number,
    player: KartRacerState,
    rivalsOrBowser: KartRacerState | KartRacerState[],
    boxes: KartItemBoxState[],
    projectiles: KartProjectileState[],
    koopaAnimTimer: number,
    racePhase: 'countdown' | 'racing' | 'finished',
    countdownTimer: number
  ) => {
    const rivalsList = Array.isArray(rivalsOrBowser)
      ? rivalsOrBowser
      : [rivalsOrBowser];
    const bowser =
      rivalsList.find((r) => r.driverId === 'bowser_koopa') ?? rivalsList[0];

    // Update Starting Gate Gantry Lights
    if (racePhase === 'countdown') {
      gantryRedMat.emissiveIntensity = countdownTimer > 2.0 ? 2.4 : 0.25;
      gantryAmberMat.emissiveIntensity =
        countdownTimer <= 2.0 && countdownTimer > 0.7 ? 2.4 : 0.25;
      gantryGreenMat.emissiveIntensity = countdownTimer <= 0.7 ? 2.6 : 0.15;
    } else {
      gantryRedMat.emissiveIntensity = 0.12;
      gantryAmberMat.emissiveIntensity = 0.12;
      gantryGreenMat.emissiveIntensity = 2.0;
    }

    // Place Player Kart
    updateStandardRig(heroKart, player, timeSec, dt);

    // Place Extra Arcade NPC Karts
    for (const r of rivalsList) {
      if (r.driverId === 'bowser_koopa') continue;
      const rig = extraRivalKarts.get(r.id);
      if (rig) {
        updateStandardRig(rig, r, timeSec, dt);
      }
    }

    // Place Bowser & Koopa Troopa Ambulance (follows full 3D loop basis too!)
    if (bowser) {
      const bPt = sampleTrackAt(bowser.s, samples);
      bowserKart.root.position.set(
        bPt.x + bPt.rx * bowser.lateral,
        bPt.y + bPt.ry * bowser.lateral,
        bPt.z + bPt.rz * bowser.lateral
      );
      _loopVecZ.set(bPt.tx, bPt.ty, bPt.tz).normalize();
      _loopVecY.set(bPt.ux, bPt.uy, bPt.uz).normalize();
      _loopVecX.crossVectors(_loopVecY, _loopVecZ).normalize();
      _loopBasisMat.makeBasis(_loopVecX, _loopVecY, _loopVecZ);
      bowserKart.root.quaternion.setFromRotationMatrix(_loopBasisMat);
      if (bowser.spinoutTimer > 0) {
        _spinQuat.setFromAxisAngle(_localYAxis, bowser.spinoutTimer * 10);
        bowserKart.root.quaternion.multiply(_spinQuat);
      }
      bowserKart.bodyPivot.rotation.x = bPt.isLoop
        ? 0
        : -Math.asin(Math.max(-0.5, Math.min(0.5, bPt.ty)));
      bowserKart.bodyPivot.rotation.z = -bowser.steerAngle * 0.06;

      const bWheelSpin = (bowser.speed * dt) / 0.58;
      for (const w of bowserKart.wheels) {
        w.children[0].rotation.x += bWheelSpin;
      }

      // Flashing red/blue ambulance sirens + rotating lightbar sweep
      const redPhase = Math.sin(timeSec * 14) > 0;
      bowserKart.sirenRedMat.emissiveIntensity = redPhase ? 2.6 : 0.15;
      bowserKart.sirenBlueMat.emissiveIntensity = redPhase ? 0.15 : 2.6;
      bowserKart.sirenBeamGroup.rotation.y = timeSec * 9;

      // Koopa Troopa bouncy taunt & throw windup on rear step!
      bowserKart.koopaGroup.position.y =
        0.72 + Math.abs(Math.sin(timeSec * 6.5)) * 0.07;
      bowserKart.koopaArmRight.rotation.x =
        koopaAnimTimer > 0 ? -2.0 + Math.sin(koopaAnimTimer * 18) * 1.1 : -0.5;
      bowserKart.bowserHead.rotation.y = Math.sin(timeSec * 2.2) * 0.16;
    }

    // Animate Green Hill Spinning Gold Rings & Shimmering Waterfall
    for (let i = 0; i < ghSpinningRings.length; i++) {
      const ring = ghSpinningRings[i];
      ring.rotation.y += dt * 3.6;
      if (typeof ring.userData.baseY === 'number') {
        ring.position.y =
          ring.userData.baseY + Math.sin(timeSec * 3.4 + i * 0.7) * 0.22;
      }
    }
    if (ghWaterfallMesh) {
      (ghWaterfallMesh.material as THREE.MeshBasicMaterial).opacity =
        0.78 + Math.sin(timeSec * 12) * 0.12;
    }

    // Animate Dual-Layer '?' Item Boxes
    for (const box of boxes) {
      const grp = boxGroups.get(box.id);
      if (!grp) continue;
      grp.visible = box.respawnTimer <= 0;
      if (grp.visible) {
        grp.children[0].rotation.y = timeSec * 2.1;
        grp.children[0].rotation.x = Math.sin(timeSec * 1.5) * 0.25;
        grp.children[1].rotation.y = -timeSec * 1.5;
        grp.children[1].rotation.z = timeSec * 1.1;
      }
    }

    // Sync Projectile Meshes along 3D surface coordinates
    const activeIds = new Set<number>();
    for (const proj of projectiles) {
      activeIds.add(proj.id);
      let mesh = projectileMeshes.get(proj.id);
      if (!mesh) {
        mesh = createProjectileMesh(proj.kind, steelBallTemplate, molotovTemplate);
        projectileGroup.add(mesh);
        projectileMeshes.set(proj.id, mesh);
      }
      const pt = sampleTrackAt(proj.s, samples);
      let arcOffsetY = 0.16;
      if (proj.kind === 'molotov_bottle') {
        const flightT = THREE.MathUtils.clamp(1 - proj.ttl / 0.46, 0, 1);
        arcOffsetY = 1.05 + Math.sin(flightT * Math.PI) * 2.55;
      } else if (proj.kind === 'molotov_fire_blast') {
        arcOffsetY = 0.08;
      }
      mesh.position.set(
        pt.x + pt.rx * proj.lateral + pt.ux * arcOffsetY,
        pt.y + pt.ry * proj.lateral + pt.uy * arcOffsetY,
        pt.z + pt.rz * proj.lateral + pt.uz * arcOffsetY
      );
      if (proj.kind === 'ak47_bullet') {
        _loopVecX.set(-pt.rx, -pt.ry, -pt.rz).normalize();
        _loopVecY.set(pt.ux, pt.uy, pt.uz).normalize();
        _loopVecZ.set(pt.tx, pt.ty, pt.tz).normalize();
        _loopBasisMat.makeBasis(_loopVecX, _loopVecY, _loopVecZ);
        mesh.quaternion.setFromRotationMatrix(_loopBasisMat);
      } else if (proj.kind === 'tusk_nail') {
        mesh.rotation.y =
          Math.atan2(pt.tx, pt.tz) + (proj.speedS < 0 ? Math.PI : 0);
        if (mesh.children[0]) {
          mesh.children[0].rotation.z += dt * 32;
        }
      } else if (proj.kind === 'molotov_bottle') {
        mesh.rotation.x += dt * 16;
        mesh.rotation.z += dt * 10;
      } else if (proj.kind === 'molotov_fire_blast') {
        const blastT = THREE.MathUtils.clamp(1 - proj.ttl / 0.95, 0, 1);
        const expand =
          blastT < 0.25
            ? THREE.MathUtils.lerp(0.45, 1.85, blastT / 0.25)
            : THREE.MathUtils.lerp(1.85, 0.25, (blastT - 0.25) / 0.75);
        mesh.scale.setScalar(expand);
        mesh.rotation.y += dt * 7;
      } else if (proj.kind === 'tails_energy_orb') {
        mesh.rotation.y += dt * 15;
        mesh.rotation.z += dt * 10;
      } else if (proj.kind === 'gyro_steel_ball') {
        mesh.rotation.y += dt * 24;
        mesh.rotation.x += dt * 15;
      } else {
        mesh.rotation.y += dt * 11;
      }
    }

    for (const [id, mesh] of projectileMeshes.entries()) {
      if (!activeIds.has(id)) {
        projectileGroup.remove(mesh);
        projectileMeshes.delete(id);
      }
    }
  };

  return {
    heroKart,
    bowserKart,
    extraRivalKarts,
    boxGroups,
    projectileGroup,
    projectileMeshes,
    updateVisuals,
  };
}

export function disposeSceneResources(scene: THREE.Scene): void {
  if (scene.background instanceof THREE.Texture) {
    scene.background.dispose();
  }
  if (scene.environment instanceof THREE.Texture) {
    scene.environment.dispose();
  }
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.emissiveMap?.dispose();
        std.alphaMap?.dispose();
        std.dispose();
      }
    }
  });
}
