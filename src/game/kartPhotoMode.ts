import {
  formatKartOrdinal,
  getKartDriverDisplayName,
  getKartTrackDefinition,
  KartDriverId,
  KartRacerState,
  KartTrackId,
  sampleTrackAt,
} from './kartRaceEngine';

export type KartPhotoFilterId =
  | 'none'
  | 'san_andreas'
  | 'cyber_drift'
  | 'noir_gp'
  | 'retro_film';

export type KartPhotoFrameId =
  | 'none'
  | 'arcade_gp'
  | 'polaroid'
  | 'grove_street';

export type KartPhotoAngleId =
  | 'action_rear'
  | 'hero_front'
  | 'trackside'
  | 'helicopter';

export interface KartPhotoFilterDef {
  id: KartPhotoFilterId;
  label: string;
  cssFilter: string;
}

export interface KartPhotoFrameDef {
  id: KartPhotoFrameId;
  label: string;
}

export interface KartPhotoAngleDef {
  id: KartPhotoAngleId;
  label: string;
}

export const KART_PHOTO_FILTERS: KartPhotoFilterDef[] = [
  { id: 'none', label: 'Original', cssFilter: 'none' },
  {
    id: 'san_andreas',
    label: 'San Andreas',
    cssFilter: 'sepia(0.32) saturate(1.45) contrast(1.12) brightness(1.03)',
  },
  {
    id: 'cyber_drift',
    label: 'Cyber Drift',
    cssFilter: 'contrast(1.24) saturate(1.55) hue-rotate(-14deg)',
  },
  {
    id: 'noir_gp',
    label: 'Noir GP',
    cssFilter: 'grayscale(1) contrast(1.32) brightness(1.04)',
  },
  {
    id: 'retro_film',
    label: 'Retro 90s',
    cssFilter: 'sepia(0.24) contrast(0.94) saturate(0.88) brightness(1.06)',
  },
];

export const KART_PHOTO_FRAMES: KartPhotoFrameDef[] = [
  { id: 'arcade_gp', label: 'Arcade GP' },
  { id: 'polaroid', label: 'Polaroid 20th' },
  { id: 'grove_street', label: 'Grove Street' },
  { id: 'none', label: 'Clean Full' },
];

export const KART_PHOTO_ANGLES: KartPhotoAngleDef[] = [
  { id: 'action_rear', label: 'Action Rear' },
  { id: 'hero_front', label: 'Hero Front' },
  { id: 'trackside', label: 'Trackside' },
  { id: 'helicopter', label: 'Helicopter' },
];

export function getKartPhotoFilter(id: KartPhotoFilterId): KartPhotoFilterDef {
  return KART_PHOTO_FILTERS.find((f) => f.id === id) ?? KART_PHOTO_FILTERS[0];
}

export interface PhotoCameraPlacement {
  position: [number, number, number];
  target: [number, number, number];
}

export function computePhotoCameraPlacement(
  racer: KartRacerState,
  angleId: KartPhotoAngleId,
  trackId: KartTrackId = 'mt_differential'
): PhotoCameraPlacement {
  const pt = sampleTrackAt(racer.s, trackId);
  const hop = racer.hopY * 0.45;
  const rx = pt.x + pt.rx * racer.lateral + pt.ux * hop;
  const ry = pt.y + pt.ry * racer.lateral + pt.uy * hop;
  const rz = pt.z + pt.rz * racer.lateral + pt.uz * hop;
  const fwdX = pt.tx;
  const fwdY = pt.ty;
  const fwdZ = pt.tz;
  const rightX = pt.rx;
  const rightY = pt.ry;
  const rightZ = pt.rz;
  const upX = pt.ux;
  const upY = pt.uy;
  const upZ = pt.uz;

  const target: [number, number, number] = [
    rx + upX * 1.15,
    ry + upY * 1.15,
    rz + upZ * 1.15,
  ];

  if (angleId === 'hero_front') {
    return {
      position: [
        rx + fwdX * 5.8 + rightX * 2.2 + upX * 1.75,
        ry + fwdY * 5.8 + rightY * 2.2 + upY * 1.75,
        rz + fwdZ * 5.8 + rightZ * 2.2 + upZ * 1.75,
      ],
      target,
    };
  }

  if (angleId === 'trackside') {
    return {
      position: [
        rx + rightX * 8.4 + fwdX * 2.6 + upX * 2.35,
        ry + rightY * 8.4 + fwdY * 2.6 + upY * 2.35,
        rz + rightZ * 8.4 + fwdZ * 2.6 + upZ * 2.35,
      ],
      target,
    };
  }

  if (angleId === 'helicopter') {
    return {
      position: [
        rx - fwdX * 7.5 + rightX * 5.5 + upX * 11.5,
        ry - fwdY * 7.5 + rightY * 5.5 + upY * 11.5,
        rz - fwdZ * 7.5 + rightZ * 5.5 + upZ * 11.5,
      ],
      target: [
        rx + fwdX * 2.0 + upX * 0.8,
        ry + fwdY * 2.0 + upY * 0.8,
        rz + fwdZ * 2.0 + upZ * 0.8,
      ],
    };
  }

  // Default: dramatic low rear 3/4 action angle
  return {
    position: [
      rx - fwdX * 5.6 - rightX * 1.85 + upX * 2.15,
      ry - fwdY * 5.6 - rightY * 1.85 + upY * 2.15,
      rz - fwdZ * 5.6 - rightZ * 1.85 + upZ * 2.15,
    ],
    target: [
      rx + fwdX * 1.5 + upX * 1.1,
      ry + fwdY * 1.5 + upY * 1.1,
      rz + fwdZ * 1.5 + upZ * 1.1,
    ],
  };
}

export interface ComposeKartSnapshotOptions {
  filterId: KartPhotoFilterId;
  frameId: KartPhotoFrameId;
  driverId: KartDriverId;
  hasSteelBall: boolean;
  speedKmh: number;
  position: number;
  totalRacers: number;
  lap: number;
  totalLaps: number;
  trackId?: KartTrackId;
}

export function composeKartSnapshotDataUrl(
  sourceCanvas: HTMLCanvasElement,
  options: ComposeKartSnapshotOptions
): string | null {
  const srcW = sourceCanvas.width || 1280;
  const srcH = sourceCanvas.height || 720;

  const isPolaroid = options.frameId === 'polaroid';
  const padSide = isPolaroid ? Math.round(srcW * 0.04) : 0;
  const padTop = isPolaroid ? Math.round(srcW * 0.04) : 0;
  const padBottom = isPolaroid ? Math.round(srcH * 0.16) : 0;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = srcW + padSide * 2;
  outCanvas.height = srcH + padTop + padBottom;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return null;

  if (isPolaroid) {
    ctx.fillStyle = '#f8f6f0';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
  } else {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
  }

  const filterDef = getKartPhotoFilter(options.filterId);
  ctx.save();
  ctx.filter = filterDef.cssFilter;
  ctx.drawImage(sourceCanvas, padSide, padTop, srcW, srcH);
  ctx.restore();

  const driverName = getKartDriverDisplayName(
    options.driverId,
    options.hasSteelBall
  );
  const posTag = formatKartOrdinal(options.position);

  if (isPolaroid) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(padSide, padTop, srcW, srcH);

    const trackTitle = getKartTrackDefinition(options.trackId ?? 'mt_differential').name.toUpperCase();
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${Math.max(18, Math.round(srcH * 0.042))}px "Barlow Condensed", sans-serif`;
    ctx.fillText(
      `${trackTitle} · ${driverName.toUpperCase()}`,
      padSide + 8,
      padTop + srcH + Math.round(padBottom * 0.45)
    );

    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.max(13, Math.round(srcH * 0.025))}px "JetBrains Mono", monospace`;
    ctx.fillText(
      `${posTag}/${options.totalRacers} · LAP ${options.lap}/${options.totalLaps} · ${options.speedKmh} KM/H`,
      padSide + 8,
      padTop + srcH + Math.round(padBottom * 0.78)
    );
  } else if (options.frameId === 'arcade_gp') {
    const borderW = Math.max(6, Math.round(srcW * 0.006));
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = borderW;
    ctx.strokeRect(
      borderW / 2,
      borderW / 2,
      outCanvas.width - borderW,
      outCanvas.height - borderW
    );

    const barH = Math.max(46, Math.round(srcH * 0.09));
    ctx.fillStyle = 'rgba(14, 16, 22, 0.84)';
    ctx.fillRect(0, outCanvas.height - barH, outCanvas.width, barH);

    ctx.fillStyle = '#facc15';
    ctx.font = `800 ${Math.max(18, Math.round(barH * 0.45))}px "Barlow Condensed", sans-serif`;
    ctx.fillText(
      `ARCADE PHOTO · ${driverName.toUpperCase()}`,
      24,
      outCanvas.height - Math.round(barH * 0.34)
    );

    const rightText = `${posTag} · LAP ${options.lap}/${options.totalLaps} · ${options.speedKmh} KM/H`;
    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 ${Math.max(13, Math.round(barH * 0.3))}px "JetBrains Mono", monospace`;
    const metrics = ctx.measureText(rightText);
    ctx.fillText(
      rightText,
      outCanvas.width - metrics.width - 24,
      outCanvas.height - Math.round(barH * 0.36)
    );
  } else if (options.frameId === 'grove_street') {
    const borderW = Math.max(8, Math.round(srcW * 0.008));
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = borderW;
    ctx.strokeRect(
      borderW / 2,
      borderW / 2,
      outCanvas.width - borderW,
      outCanvas.height - borderW
    );

    const pillH = Math.max(40, Math.round(srcH * 0.075));
    ctx.fillStyle = 'rgba(6, 24, 16, 0.86)';
    ctx.fillRect(20, outCanvas.height - pillH - 20, Math.min(srcW - 40, 520), pillH);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, outCanvas.height - pillH - 20, Math.min(srcW - 40, 520), pillH);

    ctx.fillStyle = '#4ade80';
    ctx.font = `800 ${Math.max(16, Math.round(pillH * 0.48))}px "Barlow Condensed", sans-serif`;
    ctx.fillText(
      `GROVE STREET CAM · ${driverName.toUpperCase()} · ${options.speedKmh} KM/H`,
      36,
      outCanvas.height - 20 - Math.round(pillH * 0.32)
    );
  }

  return outCanvas.toDataURL('image/png');
}
