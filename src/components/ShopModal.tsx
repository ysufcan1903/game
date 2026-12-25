import React, { useState } from 'react';
import { X, Check, Truck, Wrench, Sparkles, Map as MapIcon, ShoppingBag, ShieldCheck, Globe } from 'lucide-react';
import { LANGUAGES, LanguageCode, getStrings } from '../game/i18n';
import {
  IAP_PACKS,
  IapPackDefinition,
  MAPS,
  MOD_OPTIONS,
  MapId,
  ModSlot,
  PersistentSave,
  TRUCK_PAINTS,
  UPGRADE_DEFINITIONS,
  UpgradeKey,
  VEHICLES,
  VehicleDefinition,
  VehicleId,
  getDriverRank,
  getUpgradeCost,
  modKey,
} from '../game/types';

export type ShopTab = 'vehicles' | 'upgrades' | 'mods' | 'maps' | 'store';

interface ShopModalProps {
  save: PersistentSave;
  initialTab?: ShopTab;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onSelectPaint: (paintId: string) => void;
  onSelectMod: (slot: ModSlot, id: string) => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectLanguage: (lang: LanguageCode) => void;
  onPurchaseIap: (packId: string) => void;
  onClose: () => void;
}

type VehicleFilter = 'All' | VehicleDefinition['category'];

const MOD_SLOTS: ModSlot[] = ['rimStyle', 'underglow', 'bladeSkin', 'roofMod', 'exhaustMod'];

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
          <path d="M31 26H43L46 23" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 23L53 13H55L49 24H44V23Z" fill="#f59e0b" />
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
  initialTab = 'vehicles',
  onBuyUpgrade,
  onSelectVehicle,
  onSelectPaint,
  onSelectMod,
  onSelectMap,
  onSelectLanguage,
  onPurchaseIap,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [filter, setFilter] = useState<VehicleFilter>('All');
  const [pendingPack, setPendingPack] = useState<IapPackDefinition | null>(null);
  const [iapMessage, setIapMessage] = useState<string | null>(null);

  const s = getStrings(save.language);
  const activePaintHex =
    TRUCK_PAINTS.find((p) => p.id === save.selectedPaint)?.hex ?? TRUCK_PAINTS[0].hex;
  const rank = getDriverRank(save.stats);

  const filteredVehicles =
    filter === 'All' ? VEHICLES : VEHICLES.filter((v) => v.category === filter);

  const confirmPackPurchase = () => {
    if (!pendingPack) return;
    onPurchaseIap(pendingPack.id);
    setIapMessage(s.packActivated(pendingPack.name, pendingPack.coinsGrant.toLocaleString()));
    setPendingPack(null);
  };

  return (
    <div className="absolute inset-0 z-30 bg-[#0b121d]/82 flex items-center justify-center p-2.5 sm:p-4">
      <div className="relative w-full max-w-4xl max-h-[94vh] flex flex-col bg-[#152030] border border-white/15 rounded-2xl p-3.5 sm:p-6 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 pb-3 sm:pb-4 border-b border-white/10 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base sm:text-2xl font-bold text-white truncate">
                {s.garageTitle}
              </h2>
              {save.vipPass && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold shrink-0">
                  VIP 2x
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-sm text-slate-300 mt-0.5 truncate">
              {rank.title} · {s.rigsOwned(save.unlockedVehicles.length, VEHICLES.length)}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1 bg-[#0e1724] border border-white/10 rounded-xl px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-sky-300 mr-0.5" />
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onSelectLanguage(lang.code)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    save.language === lang.code ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {lang.short}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setTab('store')}
              className="bg-[#0e1724] hover:bg-[#19283e] border border-amber-400/35 rounded-xl px-2.5 py-1.5 sm:px-4 sm:py-2 text-right cursor-pointer transition-colors"
            >
              <span className="text-[10px] sm:text-xs text-slate-400 block">{s.coinsTopUp}</span>
              <span className="font-mono-num text-sm sm:text-xl font-bold text-amber-300">
                ${save.coins.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={s.backToRoad}
              className="p-2.5 rounded-xl bg-[#1e2c42] hover:bg-[#273954] text-slate-200 transition-colors cursor-pointer min-w-[42px] min-h-[42px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-3 flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 shrink-0">
          <button
            type="button"
            onClick={() => setTab('vehicles')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'vehicles'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>{s.tabVehicles(VEHICLES.length)}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'upgrades'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>{s.tabUpgrades(UPGRADE_DEFINITIONS.length)}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('mods')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'mods'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{s.tabMods}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('maps')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'maps'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1b293d] text-slate-200 hover:bg-[#24364f]'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>{s.tabModes}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('store')}
            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'store'
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-[#16302b] border border-emerald-400/35 text-emerald-200 hover:bg-[#1e423b]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{s.tabStore}</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="mt-3 overflow-y-auto pr-1 flex-1">
          {tab === 'vehicles' && (
            <div>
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
                    {cat === 'All' ? s.filterAll : cat}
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
                          {selected ? s.equipped : unlocked ? s.drive : s.buy(v.cost.toLocaleString())}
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
                          {isMax ? s.maxed : s.upgrade(cost.toLocaleString())}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'mods' && (
            <div className="space-y-5">
              {MOD_SLOTS.map((slot) => {
                const options = MOD_OPTIONS.filter((m) => m.slot === slot);
                const equippedId = save.mods[slot];

                return (
                  <div key={slot}>
                    <h3 className="font-display font-bold text-sm text-slate-200 mb-2.5">
                      {s.modSlots[slot] ?? slot}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {options.map((opt) => {
                        const key = modKey(slot, opt.id);
                        const unlocked = save.unlockedMods.includes(key);
                        const equipped = equippedId === opt.id;
                        const canBuy = !unlocked && save.coins >= opt.cost;

                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={!unlocked && !canBuy}
                            onClick={() => onSelectMod(slot, opt.id)}
                            className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2 cursor-pointer ${
                              equipped
                                ? 'bg-[#22334c] border-amber-400'
                                : unlocked || canBuy
                                ? 'bg-[#1b293d] border-white/10 hover:border-white/25'
                                : 'bg-[#141e2d] border-white/5 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {opt.name}
                                </div>
                                <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                                  {opt.description}
                                </div>
                              </div>
                              {opt.swatchHex && (
                                <span
                                  className="w-4 h-4 rounded-md shrink-0 border border-white/25 mt-0.5"
                                  style={{ backgroundColor: opt.swatchHex }}
                                />
                              )}
                            </div>

                            <div className="text-[11px] font-mono-num font-bold">
                              {equipped ? (
                                <span className="text-emerald-300">{s.equipped}</span>
                              ) : unlocked ? (
                                <span className="text-sky-300">{s.ownedEquip}</span>
                              ) : (
                                <span className={canBuy ? 'text-amber-300' : 'text-slate-500'}>
                                  {s.buy(opt.cost.toLocaleString())}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'maps' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
                  {s.modesHeading}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {MAPS.map((m) => {
                    const unlocked = save.unlockedMaps.includes(m.id);
                    const selected = save.selectedMap === m.id;
                    const canBuy = !unlocked && save.coins >= m.cost;
                    const modeCopy = s.modes[m.id];

                    return (
                      <div
                        key={m.id}
                        className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                          selected
                            ? 'bg-[#203047] border-amber-400'
                            : 'bg-[#1b293d] border-white/10'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#0e1724] text-slate-200"
                              style={{ borderLeft: `3px solid ${m.badgeColor}` }}
                            >
                              {modeCopy?.debris ?? m.debrisName}
                            </span>
                            <span className="font-mono-num text-xs font-bold text-emerald-300">
                              {s.payMultLabel(m.payoutBonusMult.toFixed(2))}
                            </span>
                          </div>
                          <h4 className="font-display font-bold text-base text-white mt-2">
                            {modeCopy?.name ?? m.name}
                          </h4>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            {modeCopy?.tagline ?? m.tagline}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={selected || (!unlocked && !canBuy)}
                          onClick={() => onSelectMap(m.id)}
                          className={`w-full py-2.5 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                            selected
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : unlocked
                              ? 'bg-[#2a3f5c] hover:bg-[#354f73] text-white cursor-pointer'
                              : canBuy
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {selected ? s.activeMode : unlocked ? s.playMode : s.buy(m.cost.toLocaleString())}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
                  {s.paintsHeading}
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
                            {selected ? s.equipped : unlocked ? s.owned : `$${paint.cost.toLocaleString()}`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <h3 className="font-display font-bold text-sm text-slate-200 mb-3">
                  {s.careerHeading} · {rank.title}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">{s.shiftsCleared}</span>
                    <span className="font-mono-num text-lg font-bold text-white">
                      {save.stats.shiftsCompleted}
                    </span>
                  </div>
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">{s.pilesSmashed}</span>
                    <span className="font-mono-num text-lg font-bold text-sky-300">
                      {save.stats.driftsSmashed}
                    </span>
                  </div>
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">{s.bestCombo}</span>
                    <span className="font-mono-num text-lg font-bold text-amber-300">
                      x{save.stats.bestCombo.toFixed(1)}
                    </span>
                  </div>
                  <div className="bg-[#1b293d] border border-white/10 rounded-xl p-3">
                    <span className="text-xs text-slate-400 block">{s.cratesGrabbed}</span>
                    <span className="font-mono-num text-lg font-bold text-emerald-300">
                      {save.stats.cratesCollected}
                    </span>
                  </div>
                </div>
              </div>

              {/* Mobile Language Picker */}
              <div className="md:hidden pt-4 border-t border-white/10">
                <h3 className="font-display font-bold text-sm text-slate-200 mb-2">
                  {s.languageLabel}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onSelectLanguage(lang.code)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        save.language === lang.code ? 'bg-amber-500 text-slate-950' : 'bg-[#1b293d] text-slate-200'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'store' && (
            <div className="space-y-4">
              <div className="bg-[#101926] border border-emerald-400/25 rounded-xl p-3.5 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 leading-relaxed">
                  <span className="font-bold text-white">{s.iapNoticeTitle}</span>{' '}
                  {s.iapNoticeBody}
                </div>
              </div>

              {iapMessage && (
                <div className="bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between">
                  <span>{iapMessage}</span>
                  <button
                    type="button"
                    onClick={() => setIapMessage(null)}
                    className="text-emerald-100 hover:underline cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {IAP_PACKS.map((pack) => {
                  const alreadyVip = Boolean(pack.grantsVip && save.vipPass);

                  return (
                    <div
                      key={pack.id}
                      className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                        pack.grantsVip
                          ? 'bg-[#212b3f] border-amber-400/50'
                          : 'bg-[#1b293d] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display font-bold text-base text-white">
                            {pack.name}
                          </h4>
                          {pack.highlight && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                              {pack.highlight}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                          {pack.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-mono-num text-xs text-amber-300 font-bold">
                          +{pack.coinsGrant.toLocaleString()} {s.coinsLabel}
                        </span>

                        <button
                          type="button"
                          disabled={alreadyVip}
                          onClick={() => setPendingPack(pack)}
                          className={`px-4 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors whitespace-nowrap min-h-[38px] ${
                            alreadyVip
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          }`}
                        >
                          {alreadyVip ? s.activeForever : s.getPack(pack.priceLabel)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-white/10 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            {s.backToRoad}
          </button>
        </div>

        {/* In-App Sandbox / Play Store Purchase Confirmation Modal */}
        {pendingPack && (
          <div className="absolute inset-0 z-40 bg-[#070d16]/85 rounded-2xl flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-[#162234] border border-emerald-400/45 rounded-2xl p-5 text-left">
              <div className="text-[11px] font-mono-num text-emerald-300">
                {s.sandboxHeader}
              </div>
              <h3 className="font-display text-lg font-bold text-white mt-1">
                {pendingPack.name}
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                {pendingPack.description}
              </p>
              <div className="mt-3 bg-[#0e1724] border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs font-mono-num">
                <span className="text-slate-400">{pendingPack.sku}</span>
                <span className="text-emerald-300 font-bold">{pendingPack.priceLabel}</span>
              </div>

              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingPack(null)}
                  className="flex-1 py-2.5 rounded-xl bg-[#1f2e44] hover:bg-[#2a3e5b] text-slate-200 font-semibold text-xs cursor-pointer"
                >
                  {s.cancel}
                </button>
                <button
                  type="button"
                  onClick={confirmPackPurchase}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  {s.confirmTest}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
