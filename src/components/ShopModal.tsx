import React from 'react';
import { X, Check } from 'lucide-react';
import {
  PersistentSave,
  TRUCK_PAINTS,
  UPGRADE_DEFINITIONS,
  UpgradeKey,
  VEHICLES,
  VehicleId,
  getUpgradeCost,
} from '../game/types';

interface ShopModalProps {
  save: PersistentSave;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onSelectPaint: (paintId: string) => void;
  onClose: () => void;
}

const VehiclePreviewIcon: React.FC<{ id: VehicleId; paintHex: string }> = ({ id, paintHex }) => {
  if (id === 'rally-coupe') {
    return (
      <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M10 22H44L41 15L32 10H19L12 16L10 22Z" fill={paintHex} />
        <path d="M8 14L12 14L14 17H9L8 14Z" fill="#f59e0b" />
        <path d="M44 23L51 16H53L48 24H44V23Z" fill="#f59e0b" />
        <circle cx="17" cy="24" r="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
        <circle cx="38" cy="24" r="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
      </svg>
    );
  }
  if (id === 'summit-unimog') {
    return (
      <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
        <rect x="8" y="13" width="18" height="8" rx="2" fill="#f59e0b" />
        <path d="M27 21H44V9H31L27 14V21Z" fill={paintHex} />
        <path d="M44 23L52 13H54L49 24H44V23Z" fill="#f59e0b" />
        <circle cx="15" cy="24" r="5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
        <circle cx="38" cy="24" r="5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
      </svg>
    );
  }
  if (id === 'glacier-titan') {
    return (
      <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
        <path d="M6 21H45V12H35L32 7H21L18 14H6V21Z" fill={paintHex} />
        <path d="M7 14H18V19H7V14Z" fill="#f59e0b" />
        <path d="M45 23L54 12H55.5L50 25H45V23Z" fill="#f59e0b" />
        <circle cx="11" cy="24.5" r="3.8" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        <circle cx="21" cy="24.5" r="3.8" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        <circle cx="39" cy="24.5" r="3.8" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
      <path d="M9 21H43V13H34L30 8H20L17 14H9V21Z" fill={paintHex} />
      <path d="M43 23L51 14H53L48 24H43V23Z" fill="#f59e0b" />
      <circle cx="16" cy="24" r="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
      <circle cx="37" cy="24" r="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
    </svg>
  );
};

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onBuyUpgrade,
  onSelectVehicle,
  onSelectPaint,
  onClose,
}) => {
  const activePaintHex =
    TRUCK_PAINTS.find((p) => p.id === save.selectedPaint)?.hex ?? TRUCK_PAINTS[0].hex;

  return (
    <div className="absolute inset-0 z-30 bg-[#0b121d]/80 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#152030] border border-white/15 rounded-2xl p-6 sm:p-7 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Frostcrest Plow Garage
            </h2>
            <p className="text-sm text-slate-300 mt-0.5">
              Unlock new snowplow vehicles, upgrade hardware, and customize cab finishes.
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

        {/* Purchasable Vehicles Fleet */}
        <div className="mt-5">
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="font-display font-bold text-sm text-slate-200">
              Snowplow Vehicles
            </h3>
            <span className="text-xs text-slate-400">
              {save.unlockedVehicles.length}/{VEHICLES.length} owned
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {VEHICLES.map((v) => {
              const unlocked = save.unlockedVehicles.includes(v.id);
              const selected = save.selectedVehicle === v.id;
              const canBuy = !unlocked && save.coins >= v.cost;

              return (
                <div
                  key={v.id}
                  className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition-colors ${
                    selected
                      ? 'bg-[#203047] border-amber-400'
                      : 'bg-[#1b293d] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display font-bold text-base text-white">
                        {v.name}
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        {v.tagline}
                      </p>
                    </div>
                    <VehiclePreviewIcon id={v.id} paintHex={activePaintHex} />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono-num text-xs text-sky-300">
                      {v.statsSummary}
                    </span>

                    <button
                      type="button"
                      disabled={selected || (!unlocked && !canBuy)}
                      onClick={() => onSelectVehicle(v.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                          : unlocked
                          ? 'bg-[#2a3f5c] hover:bg-[#354f73] text-white cursor-pointer'
                          : canBuy
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {selected ? 'Equipped' : unlocked ? 'Drive' : `Buy · $${v.cost}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mechanical Upgrades Grid */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
            Hardware Upgrades
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                      <h4 className="font-display font-bold text-base text-white">
                        {def.name}
                      </h4>
                      <span className="font-mono-num text-xs text-amber-300 whitespace-nowrap">
                        Lv {level}/{def.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {def.description}
                    </p>
                  </div>

                  <div>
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
