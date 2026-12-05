import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Ban,
  Delete,
  KeyRound,
  Lock,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import {
  HospitalLockerSpec,
  LockerRuntimeState,
} from '../game/hospitalLockers';
import { RE_ITEM_CATALOG, ReInventoryItem } from '../game/inventory';
import { playUiTick } from '../game/audio';
import { ReItemIcon } from './ReInventoryModal';

interface HospitalLockerModalProps {
  spec: HospitalLockerSpec;
  lockerState: LockerRuntimeState;
  inventory: Array<ReInventoryItem | null>;
  onAttemptKeyUnlock: (lockerId: string) => { unlocked: boolean; message: string };
  onAttemptPinUnlock: (
    lockerId: string,
    pin: string
  ) => { unlocked: boolean; message: string };
  onTransferToInventory: (
    lockerId: string,
    lockerSlotIdx: number,
    targetInventoryIdx?: number
  ) => { transferred: boolean; message: string };
  onStoreInLocker: (
    lockerId: string,
    inventorySlotIdx: number,
    lockerSlotIdx?: number
  ) => { message: string };
  onMoveInventorySlot: (fromIdx: number, toIdx: number) => string;
  onClose: () => void;
}

type DragOrigin =
  | { source: 'locker'; slotIdx: number }
  | { source: 'inventory'; slotIdx: number }
  | null;

export function HospitalLockerModal({
  spec,
  lockerState,
  inventory,
  onAttemptKeyUnlock,
  onAttemptPinUnlock,
  onTransferToInventory,
  onStoreInLocker,
  onMoveInventorySlot,
  onClose,
}: HospitalLockerModalProps) {
  const [pinEntry, setPinEntry] = useState('');
  const [dragOrigin, setDragOrigin] = useState<DragOrigin>(null);
  const [selectedLockerSlot, setSelectedLockerSlot] = useState<number | null>(null);
  const [selectedInvSlot, setSelectedInvSlot] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(() => {
    if (lockerState.jammed) {
      return spec.jammedMessage ?? 'This locker is completely jammed shut.';
    }
    if (!lockerState.unlocked) {
      return spec.lockedHint;
    }
    const hasLoot = lockerState.slots.some(Boolean);
    return hasLoot
      ? 'Drag any item from the locker on the left into your Attache Case on the right!'
      : `${spec.title} is empty. You can store items here or drag Case items around.`;
  });

  const requiredKeySpec =
    spec.requiredKeyId ? RE_ITEM_CATALOG[spec.requiredKeyId] : null;
  const hasRequiredKey = Boolean(
    spec.requiredKeyId && inventory.some((it) => it?.id === spec.requiredKeyId)
  );
  const hasPinMemo = inventory.some((it) => it?.id === 'pin_note_0421');

  const submitPin = useCallback(
    (code: string) => {
      const res = onAttemptPinUnlock(spec.id, code);
      setStatusMessage(res.message);
      if (!res.unlocked) {
        setPinEntry('');
      }
    },
    [onAttemptPinUnlock, spec.id]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        playUiTick();
        onClose();
        return;
      }

      if (!lockerState.unlocked && !lockerState.jammed && spec.initialLockKind === 'pin') {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          playUiTick();
          setPinEntry((prev) => {
            const next = prev.length < 4 ? prev + e.key : prev;
            if (next.length === 4) {
              window.setTimeout(() => submitPin(next), 90);
            }
            return next;
          });
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          setPinEntry((prev) => prev.slice(0, -1));
        } else if (e.key === 'Enter' && pinEntry.length === 4) {
          e.preventDefault();
          submitPin(pinEntry);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    lockerState.jammed,
    lockerState.unlocked,
    onClose,
    pinEntry,
    spec.initialLockKind,
    submitPin,
  ]);

  const handleDropOnInventorySlot = (targetInvIdx: number) => {
    if (!dragOrigin) return;
    if (dragOrigin.source === 'locker') {
      const res = onTransferToInventory(spec.id, dragOrigin.slotIdx, targetInvIdx);
      setStatusMessage(res.message);
      setSelectedLockerSlot(null);
      setSelectedInvSlot(targetInvIdx);
    } else if (
      dragOrigin.source === 'inventory' &&
      dragOrigin.slotIdx !== targetInvIdx
    ) {
      const msg = onMoveInventorySlot(dragOrigin.slotIdx, targetInvIdx);
      setStatusMessage(msg);
      setSelectedInvSlot(targetInvIdx);
    }
    setDragOrigin(null);
  };

  const handleDropOnLockerSlot = (targetLockerIdx: number) => {
    if (!dragOrigin || !lockerState.unlocked || lockerState.jammed) return;
    if (dragOrigin.source === 'inventory') {
      const res = onStoreInLocker(spec.id, dragOrigin.slotIdx, targetLockerIdx);
      setStatusMessage(res.message);
      setSelectedInvSlot(null);
      setSelectedLockerSlot(targetLockerIdx);
    }
    setDragOrigin(null);
  };

  const handleDropOnKeyLock = () => {
    if (
      dragOrigin?.source === 'inventory' &&
      !lockerState.unlocked &&
      !lockerState.jammed &&
      spec.initialLockKind === 'key'
    ) {
      const draggedItem = inventory[dragOrigin.slotIdx];
      if (draggedItem?.id === spec.requiredKeyId) {
        const res = onAttemptKeyUnlock(spec.id);
        setStatusMessage(res.message);
      } else {
        setStatusMessage(
          `That's not the right key! Needs ${requiredKeySpec?.name ?? 'the matching key'}.`
        );
      }
    }
    setDragOrigin(null);
  };

  const handleLockerSlotClick = (idx: number) => {
    const item = lockerState.slots[idx];
    if (selectedInvSlot !== null) {
      const res = onStoreInLocker(spec.id, selectedInvSlot, idx);
      setStatusMessage(res.message);
      setSelectedInvSlot(null);
      return;
    }
    if (!item) {
      setSelectedLockerSlot(null);
      setStatusMessage('Empty locker shelf.');
      return;
    }
    setSelectedLockerSlot(idx);
    setStatusMessage(
      `${item.name} selected — drag it to any slot in Julia's Attache Case (or click a Case slot).`
    );
  };

  const handleInventorySlotClick = (idx: number) => {
    if (selectedLockerSlot !== null && lockerState.unlocked && !lockerState.jammed) {
      const res = onTransferToInventory(spec.id, selectedLockerSlot, idx);
      setStatusMessage(res.message);
      setSelectedLockerSlot(null);
      setSelectedInvSlot(idx);
      return;
    }
    setSelectedInvSlot((prev) => (prev === idx ? null : idx));
    const clicked = inventory[idx];
    if (clicked) {
      setStatusMessage(`${clicked.name}: ${clicked.examineText}`);
    } else {
      setStatusMessage('Empty Attache Case slot.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="locker-modal-title"
      className="fixed inset-0 z-50 bg-[#050807]/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl bg-[#0c1412] border-2 border-[#4d7c6f] shadow-[0_0_0_2px_#050807,10px_10px_0px_#14532d] text-[#e2f1ec] p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#29443d] pb-3 mb-4">
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#f59e0b]">
              {spec.roomLabel} · Hospital Storage
            </p>
            <h2
              id="locker-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wider text-[#f8fafc] truncate"
            >
              {spec.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onClose();
            }}
            aria-label="Close locker"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#162622] hover:bg-[#1f3530] border border-[#4d7c6f] font-mono text-xs uppercase tracking-wider text-[#f8fafc] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Split Dual Panel: Left = Locker | Right = Attache Case Inventory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
          {/* LEFT PANEL: LOCKER */}
          <div className="lg:col-span-5 bg-[#070b0a] border-2 border-[#334155] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#1e293b] pb-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#cbd5e1]">
                {lockerState.jammed ? (
                  <>
                    <Ban className="w-4 h-4 text-[#ef4444]" />
                    <span className="text-[#fca5a5]">Jammed Shut</span>
                  </>
                ) : !lockerState.unlocked ? (
                  <>
                    <Lock className="w-4 h-4 text-[#f59e0b]" />
                    <span className="text-[#fde047]">
                      {spec.initialLockKind === 'pin' ? 'PIN Pad Lock' : 'Key Lock'}
                    </span>
                  </>
                ) : (
                  <>
                    <Archive className="w-4 h-4 text-[#4ade80]" />
                    <span className="text-[#4ade80]">Locker Open · Drag Items</span>
                  </>
                )}
              </div>
              <span className="font-mono text-[10px] text-[#64748b] uppercase">
                {lockerState.unlocked ? '4 Shelves' : 'Sealed'}
              </span>
            </div>

            {/* Jammed State */}
            {lockerState.jammed && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 bg-[#170b0d] border border-[#7f1d1d]">
                <ShieldAlert className="w-12 h-12 text-[#ef4444] mb-3" />
                <p className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#fca5a5] mb-1">
                  WON’T BUDGE!
                </p>
                <p className="font-mono text-xs text-[#fecaca]/90 leading-relaxed max-w-xs">
                  {spec.jammedMessage ?? 'This locker is rusted shut and cannot be opened.'}
                </p>
              </div>
            )}

            {/* Key-Locked State */}
            {!lockerState.jammed &&
              !lockerState.unlocked &&
              spec.initialLockKind === 'key' && (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDropOnKeyLock}
                  className="flex-1 flex flex-col items-center justify-center text-center py-6 px-4 bg-[#11151d] border-2 border-dashed border-[#f59e0b]/70"
                >
                  <KeyRound className="w-12 h-12 text-[#f59e0b] mb-3" />
                  <p className="font-display text-2xl font-bold uppercase tracking-wide text-[#fde047] mb-1">
                    Padlock Sealed
                  </p>
                  <p className="font-mono text-xs text-[#cbd5e1] mb-4 max-w-xs leading-relaxed">
                    {spec.lockedHint}
                  </p>

                  {requiredKeySpec && (
                    <div className="w-full max-w-xs space-y-2.5">
                      <div className="px-3 py-2 bg-[#090d14] border border-[#334155] font-mono text-xs flex items-center justify-between">
                        <span className="text-[#94a3b8]">Needs:</span>
                        <span className="text-[#fbbf24] font-bold">
                          {requiredKeySpec.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!hasRequiredKey}
                        onClick={() => {
                          const res = onAttemptKeyUnlock(spec.id);
                          setStatusMessage(res.message);
                        }}
                        className="w-full py-2.5 px-4 bg-[#f59e0b] hover:bg-[#d97706] disabled:bg-[#1e293b] disabled:text-[#64748b] disabled:cursor-not-allowed text-[#0e1016] font-display text-lg font-extrabold uppercase tracking-wider border border-[#f8fafc] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Unlock className="w-4 h-4" />
                        <span>
                          {hasRequiredKey
                            ? `Unlock with ${requiredKeySpec.shortLabel}`
                            : `Missing ${requiredKeySpec.shortLabel}`}
                        </span>
                      </button>
                      {hasRequiredKey && (
                        <p className="font-mono text-[10px] text-[#4ade80]">
                          Or drag {requiredKeySpec.shortLabel} from your Case onto this lock!
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

            {/* PIN-Locked State */}
            {!lockerState.jammed &&
              !lockerState.unlocked &&
              spec.initialLockKind === 'pin' && (
                <div className="flex-1 flex flex-col items-center justify-center py-4 px-3 bg-[#090d16] border border-[#334155]">
                  <p className="font-mono text-[11px] text-[#cbd5e1] text-center mb-2">
                    Enter 4-Digit Security PIN
                  </p>

                  {hasPinMemo && (
                    <div className="mb-2.5 px-2.5 py-1 bg-[#422006] border border-[#facc15] text-[#fef08a] font-mono text-[11px] font-bold">
                      Memo from Case: PIN 0421
                    </div>
                  )}

                  {/* LED Readout */}
                  <div
                    data-testid="locker-pin-display"
                    className="w-44 py-2 mb-3 bg-[#020617] border-2 border-[#38bdf8] text-center font-mono text-2xl font-black tracking-[0.45em] text-[#4ade80]"
                  >
                    {pinEntry.padEnd(4, '•')}
                  </div>

                  {/* Numeric Keypad */}
                  <div className="grid grid-cols-3 gap-1.5 w-48">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        data-pin-digit={digit}
                        onClick={() => {
                          playUiTick();
                          setPinEntry((prev) =>
                            prev.length < 4 ? prev + digit : prev
                          );
                        }}
                        className="py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono text-sm font-bold text-[#f8fafc] cursor-pointer"
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        playUiTick();
                        setPinEntry('');
                      }}
                      aria-label="Clear PIN"
                      className="py-2 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444]/60 font-mono text-xs font-bold text-[#fecaca] flex items-center justify-center cursor-pointer"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      data-pin-digit="0"
                      onClick={() => {
                        playUiTick();
                        setPinEntry((prev) => (prev.length < 4 ? prev + '0' : prev));
                      }}
                      className="py-2 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] font-mono text-sm font-bold text-[#f8fafc] cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      disabled={pinEntry.length < 4}
                      onClick={() => submitPin(pinEntry)}
                      className="py-2 bg-[#15803d] hover:bg-[#16a34a] disabled:opacity-40 disabled:cursor-not-allowed border border-[#4ade80] font-mono text-xs font-bold text-[#f8fafc] cursor-pointer"
                    >
                      OK
                    </button>
                  </div>
                </div>
              )}

            {/* Open Locker Compartments (Draggable into Attache Case!) */}
            {!lockerState.jammed && lockerState.unlocked && (
              <div className="grid grid-cols-2 gap-2.5 flex-1">
                {lockerState.slots.map((item, idx) => {
                  const isSelected = selectedLockerSlot === idx;
                  const canDropStore =
                    dragOrigin?.source === 'inventory' || selectedInvSlot !== null;

                  return (
                    <div
                      key={`locker-slot-${idx}`}
                      draggable={Boolean(item)}
                      data-locker-slot={idx}
                      data-locker-item={item?.id ?? ''}
                      onDragStart={() => {
                        if (item) {
                          setDragOrigin({ source: 'locker', slotIdx: idx });
                          setSelectedLockerSlot(idx);
                        }
                      }}
                      onDragEnd={() => setDragOrigin(null)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDropOnLockerSlot(idx)}
                      onClick={() => handleLockerSlotClick(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleLockerSlotClick(idx);
                        }
                      }}
                      className={`group relative min-h-[104px] p-2.5 border-2 flex flex-col items-center justify-center gap-1 transition-all cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'bg-[#1f2c12] border-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.35)]'
                          : canDropStore && !item
                            ? 'bg-[#0e1f2c] border-[#38bdf8]'
                            : item
                              ? 'bg-[#111923] hover:bg-[#192634] border-[#475569]'
                              : 'bg-[#090e14] border-[#1e293b]'
                      }`}
                    >
                      {item ? (
                        <>
                          <ReItemIcon icon={item.icon} active={isSelected} />
                          <span className="font-mono text-xs font-bold text-center text-[#f8fafc] leading-tight">
                            {item.shortLabel}
                          </span>
                          <span className="font-mono text-[9px] uppercase tracking-wider text-[#facc15]">
                            Drag to Case →
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">
                          {canDropStore ? 'Drop to Store' : 'Empty Shelf'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <p className="font-mono text-[10px] text-[#94a3b8]">
              Tip: Grab any item inside an open locker and drag it directly into an empty Attache Case slot.
            </p>
          </div>

          {/* RIGHT PANEL: JULIA'S 4x4 ATTACHE CASE */}
          <div className="lg:col-span-7 bg-[#070b0a] border-2 border-[#29443d] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#1e332e] pb-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#4ade80]">
                Julia’s Attache Case ({inventory.filter(Boolean).length}/{inventory.length})
              </span>
              <span className="font-mono text-[10px] text-[#94a3b8] uppercase">
                Drop Locker Loot Here
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {inventory.map((item, idx) => {
                const isDraggingFromLocker = dragOrigin?.source === 'locker';
                const isSelected = selectedInvSlot === idx;
                const highlightDrop =
                  (isDraggingFromLocker || selectedLockerSlot !== null) && !item;

                return (
                  <button
                    key={`case-slot-${idx}`}
                    type="button"
                    draggable={Boolean(item)}
                    data-case-slot={idx}
                    data-case-item={item?.id ?? ''}
                    onDragStart={() => {
                      if (item) {
                        setDragOrigin({ source: 'inventory', slotIdx: idx });
                      }
                    }}
                    onDragEnd={() => setDragOrigin(null)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnInventorySlot(idx)}
                    onClick={() => handleInventorySlotClick(idx)}
                    className={`group relative h-20 p-1.5 border-2 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                      highlightDrop
                        ? 'bg-[#0b2e1b] border-[#4ade80] ring-2 ring-[#4ade80]/50 animate-pulse'
                        : isSelected
                          ? 'bg-[#142923] border-[#22c55e]'
                          : item
                            ? 'bg-[#0d1614] hover:bg-[#13221e] border-[#243b35]'
                            : 'bg-[#080d0b] hover:bg-[#0e1714] border-[#1b2b27]'
                    }`}
                  >
                    {item ? (
                      <>
                        <ReItemIcon icon={item.icon} active={isSelected} />
                        <span className="font-mono text-[10px] leading-tight text-center text-[#f8fafc] truncate w-full">
                          {item.shortLabel}
                        </span>
                      </>
                    ) : (
                      <span
                        className={`font-mono text-[10px] uppercase tracking-wider ${
                          highlightDrop ? 'text-[#4ade80] font-bold' : 'text-[#475569]'
                        }`}
                      >
                        {highlightDrop ? 'Drop Here' : 'Empty'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Status Message Strip */}
        <div
          aria-live="polite"
          className="bg-[#070b0a] border border-[#29443d] px-4 py-3 font-mono text-xs sm:text-sm leading-relaxed text-[#d1fae5] min-h-[3.25rem] flex items-center"
        >
          {statusMessage}
        </div>
      </div>
    </div>
  );
}
