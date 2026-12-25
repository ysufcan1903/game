import React, { useState } from 'react';
import { X, Check, Truck, Wrench, Palette } from 'lucide-react';
import {
  PersistentSave,
  TRUCK_PAINTS,
  UPGRADE_DEFINITIONS,
  UpgradeKey,
  VEHICLES,
  VehicleDefinition,
  VehicleId,
  getDriverRank,
  getUpgradeCost,
} from '../game/types';

interface ShopModalProps {
  save: PersistentSave;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onSelectPaint: (paintId: string) => void;
  onClose: () => void;
}

type ShopTab = 'vehicles' | 'upgrades' | 'paints';
type VehicleFilter = 'All' | VehicleDefinition['category'];

const VehiclePreviewIcon: React.FC<{ id: VehicleId; paintHex: string }> = ({ id, paintHex }) => {
  switch (id) {
    case 'mini-keivan':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <rect x="11" y="15" width="14" height="6" rx="1.5" fill="#f59e0b" />
          <path d="M25 21H42V10H30L25 14V21Z" fill={paintHex} />
          <path d="M42 23L49 15H51L47 24H42V23Z" fill="#f59e0b" />
          <circle cx="17" cy="24" r="3.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx="37" cy="24" r="3.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
        </svg>
      );
    case 'snow-buggy':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M10 19H43L39 14H28L22 9L14 14L10 19Z" fill={paintHex} />
          <path d="M14 15L22 9L32 14" stroke="#f59e0b" strokeWidth="2" />
          <path d="M7 11H13L11 15H8L7 11Z" fill="#f59e0b" />
          <path d="M43 23L51 15H53L48 24H43V23Z" fill="#f59e0b" />
          <circle cx="16" cy="23.5" r="4.8" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="37" cy="24" r="4.2" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.6" />
        </svg>
      );
    case 'rally-coupe':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M10 22H44L41 15L32 10H19L12 16L10 22Z" fill={paintHex} />
          <path d="M8 14L12 14L14 17H9L8 14Z" fill="#f59e0b" />
          <path d="M44 23L51 16H53L48 24H44V23Z" fill="#f59e0b" />
          <circle cx="17" cy="24" r="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
          <circle cx="38" cy="24" r="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
        </svg>
      );
    case 'ranger-suv':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M9 21H44V13H36L32 8H12L9 14V21Z" fill={paintHex} />
          <rect x="14" y="6" width="16" height="2" fill="#94a3b8" />
          <path d="M44 23L52 14H54L49 24H44V23Z" fill="#f59e0b" />
          <circle cx="16" cy="24" r="4.3" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
          <circle cx="38" cy="24" r="4.3" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      );
    case 'vintage-tractor':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M13 20H41V13H26V7H15L13 20Z" fill={paintHex} />
          <rect x="33" y="7" width="2.5" height="6" fill="#94a3b8" />
          <path d="M41 23L50 14H52L46 24H41V23Z" fill="#f59e0b" />
          <circle cx="17" cy="22.5" r="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.8" />
          <circle cx="37" cy="24.5" r="3.4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
        </svg>
      );
    case 'summit-unimog':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <rect x="8" y="13" width="18" height="8" rx="2" fill="#f59e0b" />
          <path d="M27 21H44V9H31L27 14V21Z" fill={paintHex} />
          <path d="M44 23L52 13H54L49 24H44V23Z" fill="#f59e0b" />
          <circle cx="15" cy="24" r="5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="38" cy="24" r="5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
        </svg>
      );
    case 'arctic-van':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M8 21H44V12L39 8H10L8 21Z" fill={paintHex} />
          <rect x="10" y="15" width="28" height="2" fill="#f59e0b" />
          <path d="M44 23L52 14H54L49 24H44V23Z" fill="#f59e0b" />
          <circle cx="16" cy="24" r="4.2" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
          <circle cx="38" cy="24" r="4.2" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      );
    case 'half-track':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M8 20H44V13H35L32 8H20L18 14H8V20Z" fill={paintHex} />
          <rect x="9" y="20" width="16" height="6.5" rx="3" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M44 23L53 13H55L49 24H44V23Z" fill="#f59e0b" />
          <circle cx="38" cy="24" r="4.2" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      );
    case 'glacier-titan':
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
    case 'snowcat-groomer':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M16 19H43V10L37 7H22L16 13V19Z" fill={paintHex} />
          <rect x="9" y="19.5" width="32" height="7" rx="3.5" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.6" />
          <path d="M44 23L54 11H55.5L50 25H44V23Z" fill="#f59e0b" />
        </svg>
      );
    case 'aurora-supercar':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M7 22H45L42 16L30 12H18L9 17L7 22Z" fill={paintHex} />
          <path d="M6 13H12L10 17H7L6 13Z" fill="#f59e0b" />
          <path d="M45 23L53 17H55L49 24H45V23Z" fill="#f59e0b" />
          <circle cx="15" cy="24" r="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
          <circle cx="38" cy="24" r="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
        </svg>
      );
    case 'mammoth-dump':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <rect x="6" y="10" width="23" height="10" rx="1.5" fill="#f59e0b" />
          <path d="M29 20H45V10H32L29 14V20Z" fill={paintHex} />
          <path d="M45 23L54 11H55.5L50 25H45V23Z" fill="#f59e0b" />
          <circle cx="14" cy="23.5" r="5.2" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="39" cy="23.5" r="5.2" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.8" />
        </svg>
      );
    case 'cryo-hover':
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M8 21H45L42 15L28 11H15L8 16V21Z" fill={paintHex} />
          <rect x="7" y="21.5" width="38" height="3.5" rx="1.75" fill="#38bdf8" />
          <path d="M45 23L54 14H55.5L49 25H45V23Z" fill="#f59e0b" />
        </svg>
      );
    default:
      return (
        <svg width="56" height="32" viewBox="0 0 56 32" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M9 21H43V13H34L30 8H20L17 14H9V21Z" fill={paintHex} />
          <path d="M43 23L51 14H53L48 24H43V23Z" fill="#f59e0b" />
          <circle cx="16" cy="24" r="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
          <circle cx="37" cy="24" r="4" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.6" />
        </svg>
      );
  }
};

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onBuyUpgrade,
  onSelectVehicle,
  onSelectPaint,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>('vehicles');
  const [filter, setFilter] = useState<VehicleFilter>('All');

  const activePaintHex =
    TRUCK_PAINTS.find((p) => p.id === save.selectedPaint)?.hex ?? TRUCK_PAINTS[0].hex;
  const rank = getDriverRank(save.stats);

  const filteredVehicles =
    filter === 'All' ? VEHICLES : VEHICLES.filter((v) => v.category === filter);

  return (
    <div className="absolute inset-0 z-30 bg-[#0b121d]/82 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#152030] border border-white/15 rounded-2xl p-4 sm:p-6 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Frostcrest Plow Garage
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {rank.title} · {save.unlockedVehicles.length}/{VEHICLES.length} vehicles owned
            </p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="bg-[#0e1724] border border-white/10 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 text-right">
              <span className="text-[10px] sm:text-xs text-slate-400 block">Coins</span>
              <span className="font-mono-num text-base sm:text-xl font-bold text-amber-300">
                ${save.coins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close garage shop"
              className="p-2.5 rounded-xl bg-[#1e2c42] hover:bg-[#273954] text-slate-200 transition-colors cursor-pointer min-w-[42px] min-h-[42px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-4 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('vehicles')}
            className={`flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'vehicles'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Vehicles ({VEHICLES.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'upgrades'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Upgrades ({UPGRADE_DEFINITIONS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('paints')}
            className={`flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'paints'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>Paints &amp; Career</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="mt-4 overflow-y-auto pr-1 flex-1">
          {tab === 'vehicles' && (
            <div>
              {/* Category Filters */}
              <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
                {(['All', 'Utility', 'Drift', 'Crawler', 'Heavy', 'Exotic'] as VehicleFilter[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      filter === cat
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-[#1b293d] text-slate-300 hover:bg-[#24364f]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredVehicles.map((v) => {
                  const unlocked = save.unlockedVehicles.includes(v.id);
                  const selected = save.selectedVehicle === v.id;
                  const canBuy = !unlocked && save.coins >= v.cost;

                  return (
                    <div
                      key={v.id}
                      className={`rounded-xl p-3.5 sm:p-4 border flex flex-col justify-between gap-3 transition-colors ${
                        selected
                          ? 'bg-[#203047] border-amber-400'
                          : 'bg-[#1b293d] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-slate-400">
                            {v.category}
                          </div>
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
                        <span className="font-mono-num text-xs text-sky-300 truncate">
                          {v.statsSummary}
                        </span>

                        <button
                          type="button"
                          disabled={selected || (!unlocked && !canBuy)}
                          onClick={() => onSelectVehicle(v.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors whitespace-nowrap min-h-[38px] ${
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
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors whitespace-nowrap min-h-[38px] ${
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
          )}

          {tab === 'paints' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
                  Cab Paint Finishes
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

              {/* Career Record */}
              <div className="pt-4 border-t border-white/10">
                <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
                  Career Record · {rank.title}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">Shifts Cleared</span>
                    <span className="font-mono-num text-lg font-bold text-white">
                      {save.stats.shiftsCompleted}
                    </span>
                  </div>
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">Drifts Smashed</span>
                    <span className="font-mono-num text-lg font-bold text-sky-300">
                      {save.stats.driftsSmashed}
                    </span>
                  </div>
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">Best Combo</span>
                    <span className="font-mono-num text-lg font-bold text-amber-300">
                      x{save.stats.bestCombo.toFixed(1)}
                    </span>
                  </div>
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">Overdrive Crates</span>
                    <span className="font-mono-num text-lg font-bold text-emerald-300">
                      {save.stats.cratesCollected}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end shrink-0">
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
