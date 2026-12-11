import { useEffect, useState } from 'react';
import {
  Banknote,
  Check,
  Cpu,
  Flag,
  Lock,
  Music,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  playLevelUp,
  playTycoonSaleSfx,
  playUiTick,
} from '../game/audio';
import {
  ElectronicsTycoonState,
  formatBigCash,
} from '../game/electronicsTycoonEngine';
import {
  isShopItemPurchased,
  TYCOON_SHOP_CATALOG,
  TycoonShopItemDef,
  TycoonShopItemId,
  TycoonShopState,
} from '../game/tycoonShopEngine';

interface TycoonShopModalProps {
  tycoonState: ElectronicsTycoonState;
  shopState: TycoonShopState;
  canOpenTycoon?: boolean;
  onBuyItem: (itemId: TycoonShopItemId) => { ok: boolean; message: string };
  onOpenTycoon?: () => void;
  onPlayItsGoingDown?: () => void;
  onClose: () => void;
}

function getItemIcon(itemId: TycoonShopItemId) {
  switch (itemId) {
    case 'track_its_going_down':
      return Music;
    case 'kart_retro_vip':
    case 'kart_johnny_pass':
      return Flag;
    case 'tycoon_chip_pack':
      return Cpu;
  }
}

export function TycoonShopModal({
  tycoonState,
  shopState,
  canOpenTycoon = false,
  onBuyItem,
  onOpenTycoon,
  onPlayItsGoingDown,
  onClose,
}: TycoonShopModalProps) {
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'success' | 'error';
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePurchase = (item: TycoonShopItemDef) => {
    const res = onBuyItem(item.id);
    if (res.ok) {
      playTycoonSaleSfx();
      playLevelUp();
      setFeedback({ text: res.message, tone: 'success' });
    } else {
      playUiTick();
      setFeedback({ text: res.message, tone: 'error' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tycoon-shop-title"
      data-testid="tycoon-shop-modal"
      className="fixed inset-0 z-50 bg-[#07080d]/92 flex justify-center p-4 overflow-y-auto"
    >
      <div className="relative my-auto w-full max-w-4xl bg-[#131722] border-2 border-[#facc15] shadow-[10px_10px_0px_#10b981] p-5 sm:p-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-[#0d2118] border-2 border-[#facc15] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6 text-[#fde047]" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#4ade80]">
                Electronics Tycoon Exchange · Permanent Unlocks
              </p>
              <h2
                id="tycoon-shop-title"
                className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]"
              >
                Tycoon Vault Shop
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-shop-btn"
            onClick={() => {
              playUiTick();
              onClose();
            }}
            aria-label="Close Tycoon Shop"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e2433] hover:bg-[#283044] border border-[#475569] font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Balance Strip */}
        <div className="bg-[#0d1018] border border-[#334155] p-4 mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8] block">
                Tycoon Cash Balance
              </span>
              <span
                data-testid="shop-cash-balance"
                className="font-display text-3xl font-extrabold text-[#4ade80] tabular-nums"
              >
                {formatBigCash(tycoonState.cash)}
              </span>
            </div>

            <div className="h-9 w-px bg-[#334155] hidden sm:block" />

            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8] block">
                Robotics Chips
              </span>
              <span
                data-testid="shop-chips-balance"
                className="font-display text-2xl font-bold text-[#38bdf8] tabular-nums"
              >
                {tycoonState.chips} Chips
              </span>
            </div>

            <div className="h-9 w-px bg-[#334155] hidden sm:block" />

            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#94a3b8] block">
                Unlocks Owned
              </span>
              <span className="font-display text-2xl font-bold text-[#facc15] tabular-nums">
                {shopState.purchasedItemIds.length} / 3
              </span>
            </div>
          </div>

          {canOpenTycoon && onOpenTycoon ? (
            <button
              type="button"
              data-testid="shop-open-tycoon-btn"
              onClick={() => {
                playUiTick();
                onOpenTycoon();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0d2118] hover:bg-[#133224] border-2 border-[#4ade80] text-[#4ade80] font-display text-lg font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
            >
              <Banknote className="w-4 h-4 text-[#fde047]" />
              <span>Earn Cash in Tycoon</span>
            </button>
          ) : (
            <span className="font-mono text-xs text-[#94a3b8]">
              Clear Story Mode once to open Electronics Tycoon &amp; earn cash.
            </span>
          )}
        </div>

        {/* Status Feedback */}
        {feedback && (
          <div
            data-testid="shop-feedback"
            className={`mb-5 px-4 py-3 border font-mono text-xs flex items-center gap-2 ${
              feedback.tone === 'success'
                ? 'bg-[#0d2118] border-[#4ade80] text-[#bbf7d0]'
                : 'bg-[#25121a] border-[#fb7185] text-[#fecdd3]'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Item Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TYCOON_SHOP_CATALOG.map((item) => {
            const Icon = getItemIcon(item.id);
            const owned = !item.repeatable && isShopItemPurchased(shopState, item.id);
            const canAfford = tycoonState.cash >= item.cost;
            const shortfall = Math.max(0, item.cost - tycoonState.cash);

            return (
              <div
                key={item.id}
                data-testid={`shop-card-${item.id}`}
                className={`p-4 sm:p-5 bg-[#0d1018] border flex flex-col justify-between gap-4 ${
                  owned
                    ? 'border-[#4ade80]/80'
                    : item.featured
                      ? 'border-[#e11d48] shadow-[4px_4px_0px_#f59e0b]'
                      : 'border-[#334155]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: item.accentColor }}
                    >
                      {item.categoryLabel}
                    </span>
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: item.accentColor }}
                    />
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-2xl font-bold uppercase text-[#f8f6f0] leading-tight">
                      {item.name}
                    </h3>
                    <span className="font-mono text-base font-bold text-[#fde047] tabular-nums shrink-0">
                      {formatBigCash(item.cost)}
                    </span>
                  </div>

                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    {item.description}
                  </p>

                  {item.id === 'tycoon_chip_pack' && shopState.chipPacksBought > 0 && (
                    <p className="font-mono text-[11px] text-[#4ade80] tabular-nums">
                      Purchased {shopState.chipPacksBought}x ({shopState.chipPacksBought * 15} bonus chips claimed)
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e2433]">
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase ${
                      owned
                        ? 'text-[#4ade80]'
                        : canAfford
                          ? 'text-[#fde047]'
                          : 'text-[#94a3b8]'
                    }`}
                  >
                    {owned ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>UNLOCKED</span>
                      </>
                    ) : canAfford ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>READY TO BUY</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span className="tabular-nums">
                          NEED {formatBigCash(shortfall)} MORE
                        </span>
                      </>
                    )}
                  </span>

                  {owned ? (
                    item.id === 'track_its_going_down' && onPlayItsGoingDown ? (
                      <button
                        type="button"
                        data-testid="shop-play-its-going-down-btn"
                        onClick={() => {
                          playUiTick();
                          onPlayItsGoingDown();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e11d48] hover:bg-[#be123c] border border-[#f8f6f0] font-display text-base font-bold uppercase tracking-wider text-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Music className="w-4 h-4 text-[#fde047]" />
                        <span>Play Track Now</span>
                      </button>
                    ) : (
                      <span
                        data-testid={`shop-owned-${item.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0d2118] border border-[#4ade80]/60 font-mono text-xs font-bold uppercase text-[#4ade80] whitespace-nowrap shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Owned</span>
                      </span>
                    )
                  ) : (
                    <button
                      type="button"
                      data-testid={`shop-buy-${item.id}`}
                      disabled={!canAfford}
                      onClick={() => handlePurchase(item)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 border font-display text-base font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 ${
                        canAfford
                          ? 'bg-[#e11d48] hover:bg-[#be123c] border-[#f8f6f0] text-[#f8f6f0] cursor-pointer'
                          : 'bg-[#181c28] border-[#334155] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span className="tabular-nums">
                        Buy · {formatBigCash(item.cost)}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
