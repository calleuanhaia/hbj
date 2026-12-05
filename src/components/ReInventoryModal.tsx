import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AssetImage, getHouseAsset } from './AssetImage';
import {
  canCombineItems,
  getEcgCondition,
  ReIconType,
  ReInventoryItem,
} from '../game/inventory';
import { getStandDefinition } from '../game/combatEngine';
import { StandId } from '../game/types';

export interface UseSlotOutcome {
  message: string;
  houseRejectionQuote?: string;
  evolvedToRequiem?: boolean;
}

interface ReInventoryModalProps {
  items: Array<ReInventoryItem | null>;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  activeStandId: StandId | null;
  requiemOverdrive: boolean;
  hasSteelBall?: boolean;
  inBattle: boolean;
  onUseSlot: (slotIdx: number) => UseSlotOutcome;
  onCombineSlots: (sourceIdx: number, targetIdx: number) => string;
  onMoveSlot: (fromIdx: number, toIdx: number) => string;
  onClose: () => void;
}

export function ReItemIcon({
  icon,
  active,
}: {
  icon: ReIconType;
  active: boolean;
}) {
  const animClass = active
    ? 'scale-110 -translate-y-0.5 animate-[personaFloat_2s_ease-in-out_infinite]'
    : 'group-hover:scale-105';
  return (
    <div className={`transition-transform duration-150 ${animClass}`}>
      {icon === 'arrow' || icon === 'requiem_arrow' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            d="M24 4 L36 20 L29 19 L29 25 L26 26 L26 44 L22 44 L22 26 L19 25 L19 19 L12 20 Z"
            fill={icon === 'requiem_arrow' ? '#f59e0b' : '#eab308'}
            stroke="#0e1016"
            strokeWidth="2"
          />
          <circle
            cx="24"
            cy="15"
            r="3"
            fill={icon === 'requiem_arrow' ? '#e11d48' : '#1e293b'}
          />
        </svg>
      ) : icon === 'herb_green' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            d="M24 40 C16 32 10 24 14 14 C20 18 24 26 24 40 Z"
            fill="#22c55e"
            stroke="#052e16"
            strokeWidth="2"
          />
          <path
            d="M24 40 C32 32 38 24 34 14 C28 18 24 26 24 40 Z"
            fill="#16a34a"
            stroke="#052e16"
            strokeWidth="2"
          />
          <path
            d="M24 40 C21 26 21 15 24 7 C27 15 27 26 24 40 Z"
            fill="#4ade80"
            stroke="#052e16"
            strokeWidth="2"
          />
        </svg>
      ) : icon === 'herb_red' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            d="M24 40 C15 32 10 22 14 13 C20 17 24 26 24 40 Z"
            fill="#ef4444"
            stroke="#450a0a"
            strokeWidth="2"
          />
          <path
            d="M24 40 C33 32 38 22 34 13 C28 17 24 26 24 40 Z"
            fill="#dc2626"
            stroke="#450a0a"
            strokeWidth="2"
          />
          <path
            d="M24 40 C21 26 21 14 24 7 C27 14 27 26 24 40 Z"
            fill="#f87171"
            stroke="#450a0a"
            strokeWidth="2"
          />
        </svg>
      ) : icon === 'herb_mixed' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect
            x="13"
            y="10"
            width="22"
            height="30"
            rx="3"
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth="2"
          />
          <rect x="16" y="6" width="16" height="6" fill="#e2e8f0" />
          <path d="M16 24 L24 16 L32 24 L24 32 Z" fill="#22c55e" />
          <circle cx="24" cy="24" r="4" fill="#ef4444" />
        </svg>
      ) : icon === 'mints' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect
            x="14"
            y="14"
            width="20"
            height="26"
            rx="3"
            fill="#ea580c"
            stroke="#431407"
            strokeWidth="2"
          />
          <rect x="13" y="8" width="22" height="7" rx="1" fill="#f8fafc" />
          <rect x="17" y="21" width="14" height="12" fill="#f8fafc" />
          <path d="M24 23 V31 M20 27 H28" stroke="#ea580c" strokeWidth="2.5" />
        </svg>
      ) : icon === 'spray' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect
            x="16"
            y="15"
            width="16"
            height="26"
            rx="2"
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <rect x="19" y="8" width="10" height="7" fill="#16a34a" />
          <rect x="16" y="22" width="16" height="9" fill="#16a34a" />
          <path d="M24 24 V29 M21.5 26.5 H26.5" stroke="#f8fafc" strokeWidth="2" />
        </svg>
      ) : icon === 'feather' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            d="M36 8 C24 10 14 20 12 36 C24 34 34 24 36 8 Z"
            fill="#facc15"
            stroke="#713f12"
            strokeWidth="2"
          />
          <line x1="10" y1="40" x2="32" y2="12" stroke="#fef08a" strokeWidth="2" />
        </svg>
      ) : icon === 'steel_ball' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="#16a34a" stroke="#052e16" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="10" fill="none" stroke="#fde047" strokeWidth="2" />
          <rect x="11" y="21" width="26" height="6" rx="2" fill="#4ade80" stroke="#052e16" strokeWidth="1.5" />
          <circle cx="18" cy="15" r="3" fill="#dcfce7" />
        </svg>
      ) : icon === 'note' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect x="11" y="8" width="26" height="32" rx="2" fill="#fef3c7" stroke="#0f172a" strokeWidth="2" />
          <line x1="15" y1="16" x2="33" y2="16" stroke="#e11d48" strokeWidth="3" />
          <line x1="15" y1="23" x2="33" y2="23" stroke="#e11d48" strokeWidth="2.5" />
          <line x1="15" y1="30" x2="27" y2="30" stroke="#334155" strokeWidth="2" />
        </svg>
      ) : icon === 'bio_report' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect x="12" y="8" width="24" height="32" rx="2" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2" />
          <circle cx="24" cy="20" r="6" fill="none" stroke="#16a34a" strokeWidth="2.5" />
          <path d="M21 20 L23 22 L28 17" stroke="#16a34a" strokeWidth="2.5" fill="none" />
          <line x1="16" y1="31" x2="32" y2="31" stroke="#0369a1" strokeWidth="2" />
        </svg>
      ) : icon === 'stand_scan' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect x="10" y="9" width="28" height="30" rx="2" fill="#1e1b4b" stroke="#a855f7" strokeWidth="2" />
          <path d="M24 13 L28 21 L36 24 L28 27 L24 35 L20 27 L12 24 L20 21 Z" fill="#facc15" />
        </svg>
      ) : icon === 'ocarina' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <path
            d="M11 25 C11 16 20 11 32 13 C38 14 40 20 35 26 C30 32 23 35 17 34 L12 39 L9 36 L14 31 C12 29 11 27 11 25 Z"
            fill="#2563eb"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <rect x="12" y="31" width="6" height="4" rx="1" transform="rotate(-45 15 33)" fill="#facc15" />
          <circle cx="23" cy="21" r="2" fill="#e0f2fe" />
          <circle cx="28" cy="19" r="2" fill="#e0f2fe" />
          <circle cx="32" cy="21" r="1.8" fill="#e0f2fe" />
          <circle cx="25" cy="26" r="1.8" fill="#facc15" />
        </svg>
      ) : icon === 'key_brass' || icon === 'key_silver' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <circle
            cx="15"
            cy="24"
            r="8"
            fill={icon === 'key_brass' ? '#f59e0b' : '#cbd5e1'}
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <circle cx="15" cy="24" r="3" fill="#0f172a" />
          <rect
            x="22"
            y="21.5"
            width="18"
            height="5"
            rx="1"
            fill={icon === 'key_brass' ? '#fbbf24' : '#e2e8f0'}
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <rect
            x="31"
            y="26.5"
            width="3.5"
            height="5"
            fill={icon === 'key_brass' ? '#f59e0b' : '#cbd5e1'}
          />
          <rect
            x="36"
            y="26.5"
            width="3.5"
            height="7"
            fill={icon === 'key_brass' ? '#f59e0b' : '#cbd5e1'}
          />
        </svg>
      ) : icon === 'pin_note' ? (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect
            x="10"
            y="9"
            width="28"
            height="30"
            rx="2"
            fill="#fef08a"
            stroke="#713f12"
            strokeWidth="2"
          />
          <rect x="14" y="6" width="20" height="5" rx="1" fill="#ef4444" />
          <text
            x="24"
            y="29"
            textAnchor="middle"
            fontSize="10"
            fontWeight="bold"
            fontFamily="monospace"
            fill="#0f172a"
          >
            0421
          </text>
        </svg>
      ) : (
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <rect
            x="12"
            y="9"
            width="24"
            height="32"
            rx="2"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="2"
          />
          <rect x="18" y="6" width="12" height="5" rx="1" fill="#64748b" />
          <line x1="17" y1="18" x2="31" y2="18" stroke="#e11d48" strokeWidth="2.5" />
          <line x1="17" y1="25" x2="31" y2="25" stroke="#334155" strokeWidth="2" />
          <line x1="17" y1="31" x2="26" y2="31" stroke="#334155" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}

// Live sweeping Classic Resident Evil ECG waveform monitor
function AnimatedEcgCanvas({
  color,
  label,
}: {
  color: string;
  label: 'FINE' | 'CAUTION' | 'DANGER';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef({ color, label });

  useEffect(() => {
    configRef.current = { color, label };
  }, [color, label]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let phase = 0;
    let rafId = 0;
    let last = performance.now();

    const sampleWave = (t: number, mode: 'FINE' | 'CAUTION' | 'DANGER'): number => {
      const m = ((t % 1) + 1) % 1;
      const amp = mode === 'DANGER' ? 1.15 : mode === 'CAUTION' ? 0.95 : 0.85;
      if (m > 0.18 && m < 0.24) return -0.25 * amp;
      if (m >= 0.24 && m < 0.28) return 0.25 * amp;
      if (m >= 0.28 && m < 0.33) return -0.95 * amp;
      if (m >= 0.33 && m < 0.38) return 0.6 * amp;
      if (m >= 0.38 && m < 0.44) return -0.15 * amp;
      if (m >= 0.55 && m < 0.65) return -0.2 * amp;
      return 0;
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const { color: strokeColor, label: condLabel } = configRef.current;
      const speed =
        condLabel === 'DANGER' ? 1.45 : condLabel === 'CAUTION' ? 1.05 : 0.72;
      if (!prefersReduced) {
        phase = (phase + dt * speed) % 1;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#040807';
      ctx.fillRect(0, 0, w, h);

      // Subtle CRT grid
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 18) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 12) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Waveform sweep
      const midY = h * 0.54;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const u = x / w;
        const sample = sampleWave(u * 2 - phase * 2, condLabel);
        const y = midY + sample * (h * 0.38);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Bright CRT sweeper dot
      const sweepX = phase * w;
      const dotY = midY + sampleWave(0, condLabel) * (h * 0.38);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sweepX, dotY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={200}
      height={48}
      className="w-full h-12 bg-[#040807] border border-[#1e332e]"
      aria-label={`Animated ECG Monitor: ${label}`}
    />
  );
}

export function ReInventoryModal({
  items,
  hp,
  maxHp,
  sp,
  maxSp,
  activeStandId,
  requiemOverdrive,
  hasSteelBall = false,
  inBattle,
  onUseSlot,
  onCombineSlots,
  onMoveSlot,
  onClose,
}: ReInventoryModalProps) {
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [mode, setMode] = useState<'idle' | 'combine' | 'move'>('idle');
  const [sourceSlot, setSourceSlot] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [housePopup, setHousePopup] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Select a slot to USE, COMBINE, MOVE (or drag & drop), or EXAMINE.'
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'i') {
        e.preventDefault();
        e.stopPropagation();
        if (housePopup && e.key === 'Escape') {
          setHousePopup(null);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, housePopup]);

  const selectedItem = items[selectedSlot] ?? null;
  const ecg = getEcgCondition(hp, maxHp);
  const activeStand = activeStandId ? getStandDefinition(activeStandId) : null;

  const handleSlotClick = (idx: number) => {
    if (mode === 'combine' && sourceSlot !== null) {
      if (sourceSlot === idx) {
        setMode('idle');
        setSourceSlot(null);
        setStatusMessage('Combine canceled.');
        return;
      }
      const msg = onCombineSlots(sourceSlot, idx);
      setStatusMessage(msg);
      setMode('idle');
      setSourceSlot(null);
      setSelectedSlot(sourceSlot);
      return;
    }

    if (mode === 'move' && sourceSlot !== null) {
      if (sourceSlot === idx) {
        setMode('idle');
        setSourceSlot(null);
        setStatusMessage('Move canceled.');
        return;
      }
      const msg = onMoveSlot(sourceSlot, idx);
      setStatusMessage(msg);
      setMode('idle');
      setSourceSlot(null);
      setSelectedSlot(idx);
      return;
    }

    setSelectedSlot(idx);
    const clicked = items[idx];
    if (clicked) {
      setStatusMessage(
        `${clicked.name} selected. Choose USE, COMBINE, MOVE, or EXAMINE.`
      );
    } else {
      setStatusMessage('Empty attache case slot.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="re-inventory-title"
      className="fixed inset-0 z-50 bg-[#050807]/90 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="relative w-full max-w-4xl bg-[#0c1412] border-2 border-[#4d7c6f] shadow-[0_0_0_2px_#050807,8px_8px_0px_#14532d] text-[#e2f1ec] p-4 sm:p-6">
        {/* Classic RE Top Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#29443d] pb-3 mb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#4ade80]">
              S.T.A.R.S. / Princeton-Plainsboro Supply Case
            </p>
            <h2
              id="re-inventory-title"
              className="font-display text-3xl font-bold uppercase tracking-wider text-[#f8fafc]"
            >
              Attache Case · Inventory
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#162622] hover:bg-[#1f3530] border border-[#4d7c6f] font-mono text-xs uppercase tracking-wider text-[#f8fafc] cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Top Row: Live Animated ECG Monitor + Equipped Stand */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-5">
          <div className="md:col-span-5 bg-[#070b0a] border border-[#29443d] p-3.5 flex items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-[#94a3b8]">CONDITION</span>
                <span
                  className="inline-flex items-center gap-1.5 font-bold tracking-widest"
                  style={{ color: ecg.color }}
                >
                  <span
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ backgroundColor: ecg.color }}
                  />
                  {ecg.label}
                </span>
              </div>
              <AnimatedEcgCanvas color={ecg.color} label={ecg.label} />
            </div>
            <div className="font-mono tabular-nums text-right text-xs space-y-1">
              <div>
                <span className="text-[#94a3b8]">HP </span>
                <span className="text-[#4ade80] font-bold">
                  {hp}/{maxHp}
                </span>
              </div>
              <div>
                <span className="text-[#94a3b8]">SP </span>
                <span className="text-[#38bdf8] font-bold">
                  {sp}/{maxSp}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 bg-[#070b0a] border border-[#29443d] p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <span className="text-[#94a3b8]">DESTINED STAND (1 ONLY)</span>
              <span className="text-[#f59e0b]">
                {activeStand
                  ? requiemOverdrive
                    ? 'OVERDRIVE ACTIVE'
                    : 'STAND ARROW DRAWN'
                  : 'TALK TO DR. HOUSE'}
              </span>
            </div>
            {activeStand ? (
              <div className="flex flex-wrap items-baseline justify-between gap-2 mt-1">
                <span
                  className="font-display text-2xl font-bold uppercase tracking-wide"
                  style={{ color: activeStand.accentColor }}
                >
                  {activeStand.name}
                </span>
                <span className="text-xs font-mono text-[#cbd5e1]">
                  {activeStand.arcana} · {activeStand.specialty}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-baseline justify-between gap-2 mt-1">
                <span className="font-display text-xl font-bold uppercase tracking-wide text-[#64748b]">
                  Not Awakened Yet
                </span>
                <span className="text-xs font-mono text-[#94a3b8]">
                  See Dr. House for the Stand Arrow Draw
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Middle Row: Draggable 8-Slot RE Grid + Command Actions */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#070b0a] border border-[#29443d] p-3">
            {items.map((item, idx) => {
              const isSelected = selectedSlot === idx;
              const isOrigin = sourceSlot === idx;
              const isCombineTarget =
                mode === 'combine' &&
                sourceSlot !== null &&
                sourceSlot !== idx &&
                canCombineItems(items[sourceSlot], item);
              const isMoveTarget =
                mode === 'move' && sourceSlot !== null && sourceSlot !== idx;

              return (
                <button
                  key={`slot-${idx}`}
                  type="button"
                  draggable={Boolean(item)}
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      const msg = onMoveSlot(dragIndex, idx);
                      setStatusMessage(msg);
                      setSelectedSlot(idx);
                    }
                    setDragIndex(null);
                  }}
                  data-slot-index={idx}
                  onClick={() => handleSlotClick(idx)}
                  className={`relative h-20 p-1.5 flex flex-col items-center justify-center gap-0.5 border-2 transition-colors cursor-pointer ${
                    isOrigin
                      ? 'bg-[#2b220a] border-[#f59e0b]'
                      : isCombineTarget
                      ? 'bg-[#102c1c] border-[#4ade80]'
                      : isMoveTarget
                      ? 'bg-[#0e1f2c] border-[#38bdf8]'
                      : isSelected
                      ? 'bg-[#142923] border-[#22c55e]'
                      : 'bg-[#0d1614] hover:bg-[#13221e] border-[#243b35]'
                  }`}
                >
                  {item ? (
                    <>
                      <ReItemIcon icon={item.icon} active={isSelected} />
                      <span className="font-mono text-[11px] leading-tight text-center text-[#f8fafc] truncate w-full">
                        {item.shortLabel}
                      </span>
                      {isCombineTarget && (
                        <span className="absolute top-1 right-1 text-[10px] font-mono text-[#4ade80] font-bold">
                          +COMBINE
                        </span>
                      )}
                      {isMoveTarget && (
                        <span className="absolute top-1 right-1 text-[10px] font-mono text-[#38bdf8] font-bold">
                          PLACE
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#475569]">
                      {isMoveTarget ? 'Move Here' : 'Empty'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Classic RE Command Menu */}
          <div className="md:col-span-4 bg-[#070b0a] border border-[#29443d] p-3.5 flex flex-col justify-between gap-2.5">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#94a3b8]">
                {selectedItem ? selectedItem.category : 'Empty Slot'}
              </div>
              <div className="font-display text-2xl font-bold uppercase text-[#f8fafc] truncate">
                {selectedItem ? selectedItem.name : '—'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!selectedItem || mode !== 'idle'}
                onClick={() => {
                  const outcome = onUseSlot(selectedSlot);
                  setStatusMessage(outcome.message);
                  if (outcome.houseRejectionQuote) {
                    setHousePopup(outcome.houseRejectionQuote);
                  }
                }}
                className="py-2 px-3 bg-[#15803d] hover:bg-[#16a34a] disabled:opacity-40 disabled:cursor-not-allowed text-[#f8fafc] font-mono text-xs font-bold uppercase tracking-widest border border-[#4ade80] cursor-pointer"
              >
                Use {inBattle ? '!' : ''}
              </button>

              <button
                type="button"
                disabled={!selectedItem?.combinableWith || mode === 'move'}
                onClick={() => {
                  if (mode === 'combine') {
                    setMode('idle');
                    setSourceSlot(null);
                    setStatusMessage('Combine canceled.');
                  } else {
                    setMode('combine');
                    setSourceSlot(selectedSlot);
                    setStatusMessage(
                      `Select another slot to combine with ${selectedItem?.name}.`
                    );
                  }
                }}
                className="py-2 px-3 bg-[#1e293b] hover:bg-[#334155] disabled:opacity-40 disabled:cursor-not-allowed text-[#f8fafc] font-mono text-xs font-bold uppercase tracking-widest border border-[#64748b] cursor-pointer"
              >
                {mode === 'combine' ? 'Cancel' : 'Combine'}
              </button>

              <button
                type="button"
                disabled={!selectedItem || mode === 'combine'}
                onClick={() => {
                  if (mode === 'move') {
                    setMode('idle');
                    setSourceSlot(null);
                    setStatusMessage('Move canceled.');
                  } else {
                    setMode('move');
                    setSourceSlot(selectedSlot);
                    setStatusMessage(
                      `Select destination slot to move ${selectedItem?.name} (or drag & drop).`
                    );
                  }
                }}
                className="py-2 px-3 bg-[#0f172a] hover:bg-[#1e293b] disabled:opacity-40 disabled:cursor-not-allowed text-[#38bdf8] font-mono text-xs font-bold uppercase tracking-widest border border-[#38bdf8]/60 cursor-pointer"
              >
                {mode === 'move' ? 'Cancel' : 'Move'}
              </button>

              <button
                type="button"
                disabled={!selectedItem || mode !== 'idle'}
                onClick={() => {
                  if (selectedItem) {
                    setStatusMessage(selectedItem.examineText);
                  }
                }}
                className="py-2 px-3 bg-[#0c1412] hover:bg-[#162622] disabled:opacity-40 disabled:cursor-not-allowed text-[#cbd5e1] font-mono text-xs font-bold uppercase tracking-widest border border-[#29443d] cursor-pointer"
              >
                Examine
              </button>
            </div>
          </div>
        </div>

        {/* Classic RE Bottom Inspection Box */}
        <div
          aria-live="polite"
          className="bg-[#070b0a] border border-[#29443d] px-4 py-3 font-mono text-xs sm:text-sm leading-relaxed text-[#d1fae5] min-h-[3.5rem] flex items-center"
        >
          {statusMessage}
        </div>

        {/* Dr. House Requiem Rejection Cameo Popup */}
        {housePopup && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="house-requiem-roast-title"
            className="absolute inset-0 z-20 bg-[#050807]/90 flex items-center justify-center p-4"
          >
            <div className="max-w-lg w-full bg-[#141720] border-2 border-[#f59e0b] shadow-[6px_6px_0px_#e11d48] p-5 text-[#f8f6f0] flex flex-col sm:flex-row gap-4 items-center sm:items-start">
              <div className="w-28 h-36 shrink-0 border-2 border-[#f8f6f0] bg-[#0e1016] overflow-hidden">
                <AssetImage
                  src={getHouseAsset('house', hasSteelBall)}
                  alt="Dr. Gregory House cameo"
                  className="w-full h-full object-cover object-center"
                  fallbackLabel="Dr. House"
                />
              </div>
              <div className="flex-1 text-left">
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#e11d48] font-bold">
                  DR. GREGORY HOUSE · REQUIEM DENIED
                </p>
                <h3
                  id="house-requiem-roast-title"
                  className="font-display text-2xl font-bold uppercase tracking-wide text-[#f59e0b] mt-0.5 mb-2"
                >
                  Wrong Stand, Genius!
                </h3>
                <p className="text-sm text-[#e2e8f0] leading-relaxed mb-4">
                  “{housePopup}”
                </p>
                <button
                  type="button"
                  onClick={() => setHousePopup(null)}
                  className="px-5 py-2 bg-[#e11d48] hover:bg-[#be123c] text-[#f8f6f0] font-display text-lg font-bold uppercase tracking-wider border border-[#f8f6f0] cursor-pointer"
                >
                  Okay, House...
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
