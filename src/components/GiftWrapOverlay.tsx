import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Scissors, Sparkles } from 'lucide-react';
import { playGiftUnwrapRevealSfx, playPaperTearTickSfx } from '../game/audio';
import {
  buildJaggedHolePolygon,
  computeUnwrapDisplayPercent,
  createTearGrid,
  markTearBlobOnGrid,
  markTearSegmentOnGrid,
  Point2D,
} from '../game/giftWrap';

interface GiftWrapOverlayProps {
  onUnwrapped: () => void;
}

interface TearEventNorm {
  x0Norm: number;
  y0Norm: number;
  x1Norm: number;
  y1Norm: number;
  rxNorm: number;
  ryNorm: number;
  angleRad: number;
  seed: number;
}

interface ScrapParticle {
  id: number;
  xPct: number;
  yPct: number;
  tx: number;
  ty: number;
  rot: number;
  color: string;
  w: number;
  h: number;
}

const SCRAP_PALETTE = ['#9f1239', '#f4ece0', '#f59e0b', '#be123c', '#fde047'];

function tracePolygon(ctx: CanvasRenderingContext2D, pts: Point2D[]) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

function drawPaperSource(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  ctx.clearRect(0, 0, w, h);

  // 1. Luxury Crimson Damask Foil Wrapping Paper Pattern
  const tileSize = Math.max(72, Math.min(110, Math.round(Math.min(w, h) * 0.11)));
  const tile = document.createElement('canvas');
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext('2d');
  if (tctx) {
    tctx.fillStyle = '#9f1239';
    tctx.fillRect(0, 0, tileSize, tileSize);

    // Subtle diamond weave
    tctx.fillStyle = 'rgba(136, 19, 55, 0.58)';
    tctx.beginPath();
    tctx.moveTo(0, tileSize * 0.5);
    tctx.lineTo(tileSize * 0.5, 0);
    tctx.lineTo(tileSize, tileSize * 0.5);
    tctx.lineTo(tileSize * 0.5, tileSize);
    tctx.closePath();
    tctx.fill();

    // 4-point Tarot-Star Gold Foil Emblem
    const c = tileSize * 0.5;
    const outer = tileSize * 0.34;
    const inner = tileSize * 0.08;
    tctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
    tctx.beginPath();
    tctx.moveTo(c, c - outer);
    tctx.lineTo(c + inner, c - inner);
    tctx.lineTo(c + outer, c);
    tctx.lineTo(c + inner, c + inner);
    tctx.lineTo(c, c + outer);
    tctx.lineTo(c - inner, c + inner);
    tctx.lineTo(c - outer, c);
    tctx.lineTo(c - inner, c - inner);
    tctx.closePath();
    tctx.fill();

    // Gold foil dots
    tctx.fillStyle = 'rgba(253, 224, 71, 0.36)';
    tctx.beginPath();
    tctx.arc(c, c, tileSize * 0.045, 0, Math.PI * 2);
    tctx.fill();

    for (const [dx, dy] of [
      [0, 0],
      [tileSize, 0],
      [0, tileSize],
      [tileSize, tileSize],
    ]) {
      tctx.beginPath();
      tctx.arc(dx, dy, tileSize * 0.032, 0, Math.PI * 2);
      tctx.fill();
    }

    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    ctx.fillStyle = '#9f1239';
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Physical Paper Lighting & Fold Vignette
  const knotX = w * 0.5;
  const knotY = h * 0.42;
  const vignette = ctx.createRadialGradient(
    knotX,
    knotY,
    Math.min(w, h) * 0.08,
    knotX,
    knotY,
    Math.max(w, h) * 0.78
  );
  vignette.addColorStop(0, 'rgba(253, 224, 71, 0.13)');
  vignette.addColorStop(0.55, 'rgba(0, 0, 0, 0.06)');
  vignette.addColorStop(1, 'rgba(14, 10, 16, 0.48)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  // Subtle folded wrapping creases
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.06)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.18);
  ctx.lineTo(w, h * 0.18);
  ctx.moveTo(w * 0.22, 0);
  ctx.lineTo(w * 0.22, h);
  ctx.moveTo(w * 0.78, 0);
  ctx.lineTo(w * 0.78, h);
  ctx.stroke();

  // 3. Satin Gold Cross Ribbons
  const ribbonThickness = Math.max(36, Math.min(54, Math.round(Math.min(w, h) * 0.068)));

  // Horizontal ribbon shadow + body
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const hGrad = ctx.createLinearGradient(
    0,
    knotY - ribbonThickness * 0.5,
    0,
    knotY + ribbonThickness * 0.5
  );
  hGrad.addColorStop(0, '#b45309');
  hGrad.addColorStop(0.25, '#fde047');
  hGrad.addColorStop(0.5, '#f59e0b');
  hGrad.addColorStop(0.8, '#fde047');
  hGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, knotY - ribbonThickness * 0.5, w, ribbonThickness);
  ctx.restore();

  // Horizontal ribbon stitched trim
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, knotY - ribbonThickness * 0.5 + 4);
  ctx.lineTo(w, knotY - ribbonThickness * 0.5 + 4);
  ctx.moveTo(0, knotY + ribbonThickness * 0.5 - 4);
  ctx.lineTo(w, knotY + ribbonThickness * 0.5 - 4);
  ctx.stroke();

  // Vertical ribbon shadow + body
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 6;
  const vGrad = ctx.createLinearGradient(
    knotX - ribbonThickness * 0.5,
    0,
    knotX + ribbonThickness * 0.5,
    0
  );
  vGrad.addColorStop(0, '#b45309');
  vGrad.addColorStop(0.25, '#fde047');
  vGrad.addColorStop(0.5, '#f59e0b');
  vGrad.addColorStop(0.8, '#fde047');
  vGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = vGrad;
  ctx.fillRect(knotX - ribbonThickness * 0.5, 0, ribbonThickness, h);
  ctx.restore();

  // Vertical ribbon stitched trim
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(knotX - ribbonThickness * 0.5 + 4, 0);
  ctx.lineTo(knotX - ribbonThickness * 0.5 + 4, h);
  ctx.moveTo(knotX + ribbonThickness * 0.5 - 4, 0);
  ctx.lineTo(knotX + ribbonThickness * 0.5 - 4, h);
  ctx.stroke();

  // 4. Handcrafted Layered Gold Satin Bow at Center Cross
  const bowScale = Math.max(0.85, Math.min(1.35, Math.min(w, h) / 680));
  ctx.save();
  ctx.translate(knotX, knotY);
  ctx.scale(bowScale, bowScale);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  // Ribbon tails
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 8, 8);
    ctx.lineTo(dir * 66, 86);
    ctx.lineTo(dir * 38, 76);
    ctx.lineTo(dir * 30, 96);
    ctx.lineTo(dir * 2, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Outer bow loops
  const drawLoop = (dir: number) => {
    ctx.beginPath();
    ctx.moveTo(dir * 8, -4);
    ctx.bezierCurveTo(dir * 52, -62, dir * 124, -44, dir * 112, 6);
    ctx.bezierCurveTo(dir * 102, 42, dir * 44, 34, dir * 8, 10);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner bright loop sheen
    ctx.beginPath();
    ctx.moveTo(dir * 14, -2);
    ctx.bezierCurveTo(dir * 48, -40, dir * 96, -28, dir * 90, 4);
    ctx.bezierCurveTo(dir * 84, 24, dir * 42, 20, dir * 14, 6);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
  };
  drawLoop(-1);
  drawLoop(1);

  // Center knot + crimson star emblem
  ctx.beginPath();
  ctx.roundRect(-22, -22, 44, 42, 8);
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = '#9f1239';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(3.5, -3.5);
  ctx.lineTo(11, 0);
  ctx.lineTo(3.5, 3.5);
  ctx.lineTo(0, 11);
  ctx.lineTo(-3.5, 3.5);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-3.5, -3.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function GiftWrapOverlay({ onUnwrapped }: GiftWrapOverlayProps) {
  const [tearPercent, setTearPercent] = useState(0);
  const [scraps, setScraps] = useState<ScrapParticle[]>([]);
  const [phase, setPhase] = useState<'wrapped' | 'ripping'>('wrapped');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paperSourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fiberMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holeMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const tearGridRef = useRef<Uint8Array>(createTearGrid());
  const tearEventsRef = useRef<TearEventNorm[]>([]);
  const viewportSizeRef = useRef<{ w: number; h: number }>({ w: 1280, h: 720 });
  const seedCounterRef = useRef(1);
  const lastSoundTimeRef = useRef(0);
  const hasTriggeredFinishRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastY: number;
    lastNormX: number;
    lastNormY: number;
    movedDist: number;
    stampAccumDist: number;
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    lastNormX: 0,
    lastNormY: 0,
    movedDist: 0,
    stampAccumDist: 0,
  });

  const spawnScraps = useCallback(
    (xPct: number, yPct: number, count: number) => {
      const created: ScrapParticle[] = [];
      for (let i = 0; i < count; i++) {
        const seed = seedCounterRef.current++;
        const angle = ((seed * 137.5) % 360) * (Math.PI / 180);
        const speed = 50 + (seed % 7) * 18;
        created.push({
          id: seed,
          xPct: Math.max(3, Math.min(97, xPct)),
          yPct: Math.max(4, Math.min(96, yPct)),
          tx: Math.round(Math.cos(angle) * speed),
          ty: Math.round(Math.sin(angle) * speed + 34),
          rot: (seed % 2 === 0 ? 1 : -1) * (120 + (seed % 5) * 48),
          color: SCRAP_PALETTE[seed % SCRAP_PALETTE.length],
          w: 11 + (seed % 4) * 3,
          h: 7 + (seed % 3) * 3,
        });
      }
      setScraps((prev) => [...prev.slice(-28), ...created]);
    },
    []
  );

  const stampTearEventOnMasks = useCallback(
    (evt: TearEventNorm, w: number, h: number) => {
      const fiberCanvas = fiberMaskCanvasRef.current;
      const holeCanvas = holeMaskCanvasRef.current;
      if (!fiberCanvas || !holeCanvas) return;
      const fctx = fiberCanvas.getContext('2d');
      const hctx = holeCanvas.getContext('2d');
      if (!fctx || !hctx) return;

      const x0 = evt.x0Norm * w;
      const y0 = evt.y0Norm * h;
      const x1 = evt.x1Norm * w;
      const y1 = evt.y1Norm * h;
      const rx = evt.rxNorm * w;
      const ry = evt.ryNorm * h;
      const rimPad = Math.max(6, Math.min(13, Math.min(w, h) * 0.014));

      const dist = Math.hypot(x1 - x0, y1 - y0);
      const stepPx = Math.max(10, Math.min(rx, ry) * 0.48);
      const steps = Math.max(1, Math.ceil(dist / stepPx));

      for (let i = 0; i <= steps; i++) {
        const t = steps === 0 ? 0 : i / steps;
        const cx = x0 + (x1 - x0) * t;
        const cy = y0 + (y1 - y0) * t;
        const stepSeed = evt.seed + i * 13;

        // 1. Irregular cream paper fiber backing lip
        const fiberPts = buildJaggedHolePolygon(
          cx,
          cy,
          rx + rimPad,
          ry + rimPad,
          evt.angleRad,
          stepSeed + 71,
          26
        );
        tracePolygon(fctx, fiberPts);
        fctx.fillStyle = '#f4ece0';
        fctx.fill();
        fctx.strokeStyle = 'rgba(130, 98, 72, 0.32)';
        fctx.lineWidth = 1.5;
        fctx.stroke();

        // 2. Inner torn-out transparent hole
        const holePts = buildJaggedHolePolygon(
          cx,
          cy,
          rx,
          ry,
          evt.angleRad,
          stepSeed,
          24
        );
        tracePolygon(hctx, holePts);
        hctx.fillStyle = '#000000';
        hctx.fill();
      }
    },
    []
  );

  const composeDisplayCanvas = useCallback(() => {
    const display = displayCanvasRef.current;
    const source = paperSourceCanvasRef.current;
    const fiber = fiberMaskCanvasRef.current;
    const hole = holeMaskCanvasRef.current;
    if (!display || !source || !fiber || !hole) return;

    const ctx = display.getContext('2d');
    if (!ctx) return;

    const w = display.width;
    const h = display.height;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Draw wrapping paper + ribbons + bow
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(source, 0, 0, w, h);

    // Draw exposed cream paper fibers along every rip edge
    ctx.drawImage(fiber, 0, 0, w, h);

    // Punch transparent holes exclusively where torn
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(hole, 0, 0, w, h);

    ctx.restore();
  }, []);

  const syncCanvasDimensions = useCallback(() => {
    const container = containerRef.current;
    const display = displayCanvasRef.current;
    if (!container || !display) return;

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || window.innerWidth));
    const cssH = Math.max(320, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);

    viewportSizeRef.current = { w: cssW, h: cssH };

    if (!paperSourceCanvasRef.current) {
      paperSourceCanvasRef.current = document.createElement('canvas');
    }
    if (!fiberMaskCanvasRef.current) {
      fiberMaskCanvasRef.current = document.createElement('canvas');
    }
    if (!holeMaskCanvasRef.current) {
      holeMaskCanvasRef.current = document.createElement('canvas');
    }

    for (const c of [
      display,
      paperSourceCanvasRef.current,
      fiberMaskCanvasRef.current,
      holeMaskCanvasRef.current,
    ]) {
      c.width = pxW;
      c.height = pxH;
    }

    const sctx = paperSourceCanvasRef.current.getContext('2d');
    if (sctx) {
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPaperSource(sctx, cssW, cssH);
    }

    const fctx = fiberMaskCanvasRef.current.getContext('2d');
    const hctx = holeMaskCanvasRef.current.getContext('2d');
    fctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    hctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (const evt of tearEventsRef.current) {
      stampTearEventOnMasks(evt, cssW, cssH);
    }

    composeDisplayCanvas();
  }, [composeDisplayCanvas, stampTearEventOnMasks]);

  useEffect(() => {
    syncCanvasDimensions();
    window.addEventListener('resize', syncCanvasDimensions);
    return () => window.removeEventListener('resize', syncCanvasDimensions);
  }, [syncCanvasDimensions]);

  const completeUnwrap = useCallback(() => {
    if (hasTriggeredFinishRef.current) return;
    hasTriggeredFinishRef.current = true;
    setTearPercent(100);
    setPhase('ripping');
    playGiftUnwrapRevealSfx();
    spawnScraps(50, 44, 18);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delayMs = reducedMotion ? 90 : 660;

    finishTimerRef.current = window.setTimeout(() => {
      onUnwrapped();
    }, delayMs);
  }, [onUnwrapped, spawnScraps]);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'wrapped') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        completeUnwrap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [completeUnwrap, phase]);

  const applyLocalizedTear = useCallback(
    (
      x0Norm: number,
      y0Norm: number,
      x1Norm: number,
      y1Norm: number,
      isClickBurst: boolean
    ) => {
      if (hasTriggeredFinishRef.current) return;

      const { w, h } = viewportSizeRef.current;
      const minDim = Math.max(320, Math.min(w, h));
      const baseRadiusPx = isClickBurst
        ? Math.max(46, Math.min(72, minDim * 0.085))
        : Math.max(34, Math.min(54, minDim * 0.062));

      const angleRad = isClickBurst
        ? ((seedCounterRef.current * 47) % 180) * (Math.PI / 180)
        : Math.atan2((y1Norm - y0Norm) * h, (x1Norm - x0Norm) * w);

      const evt: TearEventNorm = {
        x0Norm,
        y0Norm,
        x1Norm,
        y1Norm,
        rxNorm: (baseRadiusPx * (isClickBurst ? 1.18 : 1.05)) / w,
        ryNorm: (baseRadiusPx * (isClickBurst ? 0.92 : 0.85)) / h,
        angleRad,
        seed: seedCounterRef.current++,
      };

      tearEventsRef.current.push(evt);
      stampTearEventOnMasks(evt, w, h);
      composeDisplayCanvas();

      const radiusNorm = baseRadiusPx / minDim;
      const addedCells = isClickBurst
        ? markTearBlobOnGrid(tearGridRef.current, x1Norm, y1Norm, radiusNorm * 1.15)
        : markTearSegmentOnGrid(
            tearGridRef.current,
            x0Norm,
            y0Norm,
            x1Norm,
            y1Norm,
            radiusNorm
          );

      const now = performance.now();
      if (now - lastSoundTimeRef.current >= 85) {
        lastSoundTimeRef.current = now;
        playPaperTearTickSfx(isClickBurst ? 0.85 : 0.65);
      }

      spawnScraps(x1Norm * 100, y1Norm * 100, isClickBurst ? 6 : 3);

      if (addedCells > 0) {
        const nextPct = computeUnwrapDisplayPercent(tearGridRef.current);
        setTearPercent(nextPct);
        if (nextPct >= 100) {
          queueMicrotask(() => completeUnwrap());
        }
      }
    },
    [completeUnwrap, composeDisplayCanvas, spawnScraps, stampTearEventOnMasks]
  );

  const getNormCoords = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { xNorm: 0.5, yNorm: 0.5 };
    }
    return {
      xNorm: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      yNorm: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'wrapped') return;
    if ((e.target as HTMLElement).closest('button')) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    const { xNorm, yNorm } = getNormCoords(e.clientX, e.clientY);
    pointerStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      lastNormX: xNorm,
      lastNormY: yNorm,
      movedDist: 0,
      stampAccumDist: 0,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pointerStateRef.current;
    if (!p.active || p.pointerId !== e.pointerId || phase !== 'wrapped') return;

    const dx = e.clientX - p.lastX;
    const dy = e.clientY - p.lastY;
    const stepDist = Math.hypot(dx, dy);
    if (stepDist < 4) return;

    p.movedDist += stepDist;
    p.stampAccumDist += stepDist;
    p.lastX = e.clientX;
    p.lastY = e.clientY;

    if (p.stampAccumDist >= 16) {
      const { xNorm, yNorm } = getNormCoords(e.clientX, e.clientY);
      p.stampAccumDist = 0;
      applyLocalizedTear(p.lastNormX, p.lastNormY, xNorm, yNorm, false);
      p.lastNormX = xNorm;
      p.lastNormY = yNorm;
    }
  };

  const handlePointerUpOrCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pointerStateRef.current;
    if (!p.active || p.pointerId !== e.pointerId) return;
    p.active = false;
    p.pointerId = null;

    if (phase !== 'wrapped') return;

    const { xNorm, yNorm } = getNormCoords(e.clientX, e.clientY);
    if (p.movedDist < 16) {
      // Single click/tap rips out ONLY that torn paper chunk right where clicked
      applyLocalizedTear(xNorm, yNorm, xNorm, yNorm, true);
    } else if (p.stampAccumDist > 4) {
      applyLocalizedTear(p.lastNormX, p.lastNormY, xNorm, yNorm, false);
    }
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-wrap-heading"
      data-testid="gift-wrap-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      className={`fixed inset-0 z-[70] overflow-hidden select-none touch-none ${
        phase === 'ripping'
          ? 'pointer-events-none'
          : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Interactive Tearable Gift Wrapping Paper Canvas (reveals TitleScreen underneath!) */}
      <canvas
        ref={displayCanvasRef}
        data-testid="gift-wrap-canvas"
        className={`gift-canvas-layer block h-full w-full transition-all duration-700 ease-out ${
          phase === 'ripping' ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
        }`}
        style={{
          filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))',
        }}
      />

      {/* Flying Torn Paper Scraps */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {scraps.map((s) => (
          <span
            key={s.id}
            className="animate-gift-scrap absolute block shadow-md"
            style={
              {
                left: `${s.xPct}%`,
                top: `${s.yPct}%`,
                width: `${s.w}px`,
                height: `${s.h}px`,
                backgroundColor: s.color,
                clipPath: 'polygon(4% 18%, 74% 0%, 100% 78%, 18% 100%)',
                '--scrap-tx': `${s.tx}px`,
                '--scrap-ty': `${s.ty}px`,
                '--scrap-rot': `${s.rot}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Bottom-Anchored Birthday Gift Tag Plaque (leaves full gift paper open to tear anywhere!) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-7 z-10 flex justify-center px-4 transition-all duration-500 ${
          phase === 'ripping'
            ? 'translate-y-8 opacity-0 scale-95'
            : 'translate-y-0 opacity-100 scale-100'
        }`}
      >
        <div className="relative w-full max-w-md bg-[#f8f6f0] text-[#0e1016] border-[3px] border-[#0e1016] shadow-[6px_6px_0px_#0e1016] px-5 py-4 sm:px-6 sm:py-5">
          {/* Crimson Corner Stamp */}
          <div
            className="pointer-events-none absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center border-2 border-[#0e1016] bg-[#e11d48] text-[#f8f6f0] font-display text-lg font-black shadow-[2px_2px_0px_#0e1016] -rotate-6"
            aria-hidden="true"
          >
            20
          </div>

          <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#9f1239] pr-12">
            To: Julia · Happy 20th Birthday
          </p>

          <h1
            id="gift-wrap-heading"
            className="mt-1 font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[#0e1016] leading-none"
          >
            Birthday Gift
          </h1>

          <p className="mt-2 font-sans text-xs sm:text-sm font-medium text-[#334155] leading-snug">
            Drag or click anywhere on the wrapping paper to rip open that spot and reveal the game underneath.
          </p>

          <div className="mt-3">
            <div className="flex items-center justify-between text-xs font-mono font-bold uppercase tracking-wider text-[#9f1239] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
                Paper torn
              </span>
              <span data-testid="gift-wrap-progress">
                {Math.round(tearPercent)}%
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full bg-[#e2d6c3] border border-[#0e1016]/35 overflow-hidden">
              <div
                className="h-full bg-[#e11d48] transition-[width] duration-100 ease-out"
                style={{ width: `${Math.round(tearPercent)}%` }}
              />
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="unwrap-gift-btn"
              onClick={() => completeUnwrap()}
              className="pointer-events-auto inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-2.5 bg-[#e11d48] hover:bg-[#be123c] active:translate-y-0.5 text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider border-2 border-[#0e1016] shadow-[4px_4px_0px_#0e1016] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
            >
              <Sparkles className="w-4 h-4 text-[#fde047]" aria-hidden="true" />
              <span>Rip Open All</span>
            </button>
            <span className="text-xs font-mono text-[#475569]">
              or press Enter / Space
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
