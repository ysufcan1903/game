import React from 'react';
import { X, Check } from 'lucide-react';
import {
  PersistentSave,
  TRUCK_PAINTS,
  UPGRADE_DEFINITIONS,
  UpgradeKey,
  getUpgradeCost,
} from '../game/types';

interface ShopModalProps {
  save: PersistentSave;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectPaint: (paintId: string) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onBuyUpgrade,
  onSelectPaint,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 z-30 bg-[#0b121d]/80 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#152030] border border-white/15 rounded-2xl p-6 sm:p-7 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Frostcrest Plow Garage
            </h2>
            <p className="text-sm text-slate-300 mt-0.5">
              Upgrade your snowplow hardware and customize your cab finish.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-[#0e1724] border border-white/10 rounded-xl px-4 py-2 text-right">
              <span className="text-xs text-slate-400 block">Available Coins</span>
              <span className="font-mono-num text-xl font-bold text-amber-300">
                ${save.coins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close garage shop"
              className="p-2.5 rounded-xl bg-[#1e2c42] hover:bg-[#273954] text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mechanical Upgrades Grid */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {UPGRADE_DEFINITIONS.map((def) => {
            const level = save.upgrades[def.key];
            const isMax = level >= def.maxLevel;
            const cost = getUpgradeCost(def, level);
            const canAfford = !isMax && save.coins >= cost;

            return (
              <div
                key={def.key}
                className="bg-[#1b293d] border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-bold text-base text-white">
                      {def.name}
                    </h3>
                    <span className="font-mono-num text-xs text-amber-300 whitespace-nowrap">
                      Lv {level}/{def.maxLevel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {def.description}
                  </p>
                </div>

                <div>
                  {/* Level Bar */}
                  <div className="flex items-center gap-1.5 mb-3">
                    {Array.from({ length: def.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i < level ? 'bg-amber-400' : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs text-sky-300">
                      {def.statLabel(level)}
                    </span>

                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onBuyUpgrade(def.key)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors whitespace-nowrap ${
                        isMax
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'Maxed' : `Upgrade · $${cost}`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Paint Finishes */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
            Cab Paint Finish
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {TRUCK_PAINTS.map((paint) => {
              const unlocked = save.unlockedPaints.includes(paint.id);
              const selected = save.selectedPaint === paint.id;
              const canBuy = !unlocked && save.coins >= paint.cost;

              return (
                <button
                  key={paint.id}
                  type="button"
                  disabled={!unlocked && !canBuy}
                  onClick={() => onSelectPaint(paint.id)}
                  className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-2.5 cursor-pointer ${
                    selected
                      ? 'bg-[#22334c] border-amber-400'
                      : unlocked || canBuy
                      ? 'bg-[#1b293d] border-white/10 hover:border-white/25'
                      : 'bg-[#141e2d] border-white/5 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-lg shrink-0 border border-white/20 flex items-center justify-center"
                    style={{ backgroundColor: paint.hex }}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-white" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {paint.name}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-400">
                      {selected ? 'Equipped' : unlocked ? 'Owned' : `$${paint.cost}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            Back to Road
          </button>
        </div>
      </div>
    </div>
  );
};
