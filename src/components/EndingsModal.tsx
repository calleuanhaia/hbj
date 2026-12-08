import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import {
  ALL_ENDING_IDS,
  ENDING_CATEGORIES,
  EndingCategory,
  ENDINGS,
  getEndingsByCategory,
} from '../game/endings';
import { EndingId } from '../game/types';
import { playUiTick } from '../game/audio';

interface EndingsModalProps {
  unlockedEndings: EndingId[];
  currentEndingId?: EndingId | null;
  onClose: () => void;
}

export function EndingsModal({
  unlockedEndings,
  currentEndingId = null,
  onClose,
}: EndingsModalProps) {
  const [filter, setFilter] = useState<'all' | EndingCategory>('all');

  const visibleGroups = useMemo(() => {
    const groups =
      filter === 'all'
        ? ENDING_CATEGORIES
        : ENDING_CATEGORIES.filter((cat) => cat.id === filter);

    return groups.map((cat) => {
      const items = getEndingsByCategory(cat.id);
      const unlockedCount = items.filter((item) =>
        unlockedEndings.includes(item.id)
      ).length;
      return {
        meta: cat,
        items,
        unlockedCount,
      };
    });
  }, [filter, unlockedEndings]);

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

  const completionPct = Math.round(
    (unlockedEndings.length / ALL_ENDING_IDS.length) * 100
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="endings-modal-title"
      data-testid="endings-modal"
      className="fixed inset-0 z-[55] bg-[#07080d]/92 flex justify-center p-4 overflow-y-auto"
    >
      <div className="relative my-auto w-full max-w-4xl bg-[#131722] border-2 border-[#38bdf8] shadow-[10px_10px_0px_#e11d48] p-5 sm:p-7 text-[#f8f6f0]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#38bdf8] border border-[#f8f6f0] flex items-center justify-center">
              <Award className="w-5 h-5 text-[#0e1016]" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#38bdf8]">
                Multiverse Diagnosis Archive · Separated Routes
              </p>
              <h2
                id="endings-modal-title"
                className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#f8f6f0]"
              >
                Endings Gallery
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playUiTick();
              onClose();
            }}
            aria-label="Close Endings Gallery"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1e2433] hover:bg-[#283044] border border-[#475569] font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Summary Progress Strip */}
        <div className="mb-5 p-4 bg-[#0d1018] border border-[#334155] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
            <div className="flex flex-wrap items-center gap-2 text-[#e2e8f0]">
              <span className="font-bold text-[#4ade80]">
                {unlockedEndings.length} / {ALL_ENDING_IDS.length} Endings Discovered
              </span>
              <span aria-hidden="true" className="text-[#475569]">
                ·
              </span>
              <span className="text-[#94a3b8]">
                {ENDING_CATEGORIES.length} Separated Branches
              </span>
            </div>
            <span className="font-bold text-[#38bdf8]">
              {completionPct}% Complete
            </span>
          </div>
          <div className="h-3 bg-[#05060a] border border-[#334155] overflow-hidden">
            <div
              className="h-full bg-[#38bdf8] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        {/* Interactive Branch Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 mb-5"
          role="tablist"
          aria-label="Filter endings by branch"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            data-testid="endings-filter-all"
            onClick={() => {
              playUiTick();
              setFilter('all');
            }}
            className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              filter === 'all'
                ? 'bg-[#e11d48] border-[#f8f6f0] text-[#f8f6f0] font-bold'
                : 'bg-[#0d1018] border-[#334155] text-[#cbd5e1] hover:border-[#38bdf8]'
            }`}
          >
            All ({ALL_ENDING_IDS.length})
          </button>
          {ENDING_CATEGORIES.map((cat) => {
            const active = filter === cat.id;
            const catItems = getEndingsByCategory(cat.id);
            const catUnlocked = catItems.filter((item) =>
              unlockedEndings.includes(item.id)
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`endings-filter-${cat.id}`}
                onClick={() => {
                  playUiTick();
                  setFilter(cat.id);
                }}
                className={`px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-[#e11d48] border-[#f8f6f0] text-[#f8f6f0] font-bold'
                    : 'bg-[#0d1018] border-[#334155] text-[#cbd5e1] hover:border-[#38bdf8]'
                }`}
              >
                {cat.label} ({catUnlocked}/{catItems.length})
              </button>
            );
          })}
        </div>

        {/* Separated Ending Sections */}
        <div className="space-y-6 max-h-[54vh] overflow-y-auto pr-1">
          {visibleGroups.map(({ meta, items, unlockedCount }) => (
            <section
              key={meta.id}
              data-testid={`endings-group-${meta.id}`}
              className="space-y-3"
            >
              <div
                className="flex flex-wrap items-baseline justify-between gap-2 border-l-4 pl-3 py-0.5"
                style={{ borderColor: meta.accentColor }}
              >
                <div>
                  <h3
                    className="font-display text-xl font-bold uppercase tracking-wider"
                    style={{ color: meta.accentColor }}
                  >
                    {meta.label}
                  </h3>
                  <p className="text-xs text-[#94a3b8]">{meta.description}</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#e2e8f0] tabular-nums">
                  {unlockedCount} / {items.length} Unlocked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map((def) => {
                  const item = ENDINGS[def.id];
                  const isUnlocked = unlockedEndings.includes(item.id);
                  const isCurrent = item.id === currentEndingId;
                  return (
                    <div
                      key={item.id}
                      data-testid={`ending-card-${item.id}`}
                      data-unlocked={isUnlocked ? 'true' : 'false'}
                      className={`p-4 border transition-colors ${
                        isCurrent
                          ? 'bg-[#1e2433] border-[#f59e0b]'
                          : isUnlocked
                          ? 'bg-[#171c2b] border-[#38bdf8]/70'
                          : 'bg-[#0b0d14] border-[#262e40] opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span
                          className="font-bold"
                          style={{
                            color: isUnlocked ? item.accentColor : '#94a3b8',
                          }}
                        >
                          {item.roman}
                        </span>
                        {isUnlocked ? (
                          <span className="inline-flex items-center gap-1 text-[#4ade80]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isCurrent ? 'THIS RUN' : 'UNLOCKED'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#64748b]">
                            <Lock className="w-3 h-3" />
                            <span>LOCKED</span>
                          </span>
                        )}
                      </div>

                      <h4 className="font-display text-xl font-bold uppercase tracking-wide text-[#f8f6f0] mt-1">
                        {isUnlocked ? item.title : '???'}
                      </h4>

                      {isUnlocked && (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#facc15] mt-0.5">
                          {item.subtitle}
                        </p>
                      )}

                      <p className="text-xs text-[#cbd5e1] mt-1.5 leading-relaxed">
                        {isUnlocked ? item.epilogueLead : item.hint}
                      </p>

                      {isUnlocked && (
                        <p className="text-[11px] font-mono text-[#94a3b8] mt-2 pt-2 border-t border-[#262e40]">
                          Route: {item.hint}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
