import React, { useState } from 'react';
import { ArrowLeft, Check, Eye, ShieldCheck, Sparkles, Truck, Wrench } from 'lucide-react';
import { getFrostcrestStrings } from '../game/i18n';
import {
  IAP_PACKS,
  IapPack,
  MOD_CATALOG,
  ModSlot,
  PAINT_CATALOG,
  PlowHudSnapshot,
  UPGRADE_SPECS,
  UpgradeKey,
  VEHICLE_CATALOG,
  VehicleId,
  getUpgradeCost,
} from '../game/types';

type ShopTab = 'vehicles' | 'paints' | 'upgrades' | 'mods' | 'store';

interface ShopModalProps {
  hud: PlowHudSnapshot;
  onClose: () => void;
  onPreviewVehicle: (id: VehicleId | null) => void;
  onBuyOrSelectVehicle: (id: VehicleId) => void;
  onBuyOrSelectPaint: (id: string) => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onBuyOrSelectMod: (id: string) => void;
  onPurchaseIap: (packId: string) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  hud,
  onClose,
  onPreviewVehicle,
  onBuyOrSelectVehicle,
  onBuyOrSelectPaint,
  onBuyUpgrade,
  onBuyOrSelectMod,
  onPurchaseIap,
}) => {
  const s = getFrostcrestStrings(hud.language);
  const [tab, setTab] = useState<ShopTab>('vehicles');
  const [pendingPack, setPendingPack] = useState<IapPack | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  const tabs: { id: ShopTab; label: string }[] = [
    { id: 'vehicles', label: s.tabVehicles },
    { id: 'paints', label: s.tabPaints },
    { id: 'upgrades', label: s.tabUpgrades },
    { id: 'mods', label: s.tabMods },
    { id: 'store', label: s.tabStore },
  ];

  const modSlots: ModSlot[] = ['blade', 'beacon', 'rimTrim', 'exhaust'];

  const handleConfirmPack = () => {
    if (!pendingPack) return;
    const packInfo = s.iapPacks[pendingPack.id];
    onPurchaseIap(pendingPack.id);
    setSuccessNote(s.packSuccessBanner(packInfo.name, pendingPack.coins.toLocaleString()));
    setPendingPack(null);
  };

  return (
    <div translate="no" className="notranslate absolute inset-0 z-30 pointer-events-none flex flex-col justify-between">
      {/* Top Bar leaving upper 3D turntable open */}
      <div className="pointer-events-auto p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 bg-[#09111d]/92 border border-white/15 rounded-xl px-3 py-2 shadow-xl">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-200 hover:text-white pr-2 border-r border-white/12"
          >
            <ArrowLeft className="w-4 h-4 text-sky-400" />
            <span>{s.backToWorldBtn}</span>
          </button>
          <span className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-sky-400" />
            <span>{s.garageTitle}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div key="preview-slot">
            {hud.previewVehicleId && hud.previewVehicleId !== hud.vehicleId ? (
              <div key="preview-active" className="bg-sky-950/92 border border-sky-400/50 rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs text-sky-200 shadow-lg">
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span>{`${s.previewingLabel}: `}<strong>{s.vehicles[hud.previewVehicleId].name}</strong></span>
                <button
                  type="button"
                  onClick={() => onPreviewVehicle(null)}
                  className="text-sky-300 underline font-semibold ml-1"
                >
                  <span>×</span>
                </button>
              </div>
            ) : null}
          </div>

          <div className="bg-[#09111d]/92 border border-amber-400/35 rounded-xl px-3.5 py-2 font-mono-num text-sm sm:text-base font-bold text-amber-300 shadow-xl">
            <span>{`$${hud.coins.toLocaleString()}`}</span>
          </div>
        </div>
      </div>

      {/* Bottom Half-Height Garage Drawer */}
      <div className="pointer-events-auto bg-[#09111d]/95 border-t border-white/15 rounded-t-2xl shadow-2xl h-[55vh] min-h-[320px] flex flex-col">
        <div className="flex items-center gap-1.5 px-3 sm:px-5 pt-3 pb-2 border-b border-white/10 overflow-x-auto shrink-0">
          {tabs.map((t) => (
            <button
              key={`tab-${t.id}`}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-display font-semibold whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          {tab === 'vehicles' && (
            <div key="panel-vehicles" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {VEHICLE_CATALOG.map((v) => {
                const owned = hud.save.unlockedVehicles.includes(v.id);
                const equipped = hud.vehicleId === v.id;
                const previewing = hud.previewVehicleId === v.id;
                const canAfford = hud.coins >= v.price;
                const info = s.vehicles[v.id];
                const speedPct = Math.round((v.baseSpeed / 23) * 100);
                const widthPct = Math.round((v.bladeWidth / 8.4) * 100);
                const powerPct = Math.round((v.clearPower / 6.5) * 100);

                const actionLabel = equipped
                  ? s.equipped
                  : owned
                    ? s.selectBtn
                    : s.buyBtn(`$${v.price.toLocaleString()}`);

                return (
                  <div
                    key={`veh-${v.id}`}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                      equipped
                        ? 'bg-sky-950/50 border-sky-400'
                        : previewing
                          ? 'bg-slate-900 border-amber-400/70'
                          : 'bg-slate-900/85 border-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-sm text-white">
                            <span>{info.name}</span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            <span>{info.desc}</span>
                          </div>
                        </div>
                        <span
                          className={
                            v.payoutBonusPct > 0
                              ? 'font-mono-num text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded shrink-0'
                              : 'hidden'
                          }
                        >
                          {s.statPayout(v.payoutBonusPct)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-3 text-[11px]">
                        <div>
                          <div className="text-slate-400 mb-1"><span>{s.statSpeed}</span></div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-sky-400" style={{ width: `${speedPct}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 mb-1"><span>{s.statBlade}</span></div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400" style={{ width: `${widthPct}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400 mb-1"><span>{s.statPower}</span></div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-400" style={{ width: `${powerPct}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!equipped ? (
                        <button
                          type="button"
                          onClick={() => onPreviewVehicle(previewing ? null : v.id)}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 transition-colors ${
                            previewing
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-800 border-white/15 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{s.previewBtn}</span>
                        </button>
                      ) : null}

                      <button
                        type="button"
                        disabled={equipped || (!owned && !canAfford)}
                        onClick={() => onBuyOrSelectVehicle(v.id)}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 cursor-default'
                            : owned
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              : canAfford
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span>{actionLabel}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'paints' && (
            <div key="panel-paints" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PAINT_CATALOG.map((p) => {
                const owned = hud.save.unlockedPaints.includes(p.id);
                const equipped = hud.save.selectedPaint === p.id;
                const canAfford = hud.coins >= p.price;
                const info = s.paints[p.id];
                const btnText = equipped
                  ? s.equipped
                  : owned
                    ? s.selectBtn
                    : s.buyBtn(`$${p.price.toLocaleString()}`);

                return (
                  <div
                    key={`paint-${p.id}`}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                      equipped ? 'bg-sky-950/45 border-sky-400' : 'bg-slate-900/85 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-lg border border-white/25 shrink-0 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${p.hex} 65%, ${p.trimHex} 65%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          <span>{`${s.tierLabel(p.tier)} · ${info.quality}`}</span>
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-white truncate">
                          <span>{info.name}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={equipped || (!owned && !canAfford)}
                      onClick={() => onBuyOrSelectPaint(p.id)}
                      className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : owned
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span>{btnText}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div key="panel-upgrades" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              {UPGRADE_SPECS.map((spec) => {
                const lvl = hud.save.upgrades[spec.key] ?? 1;
                const maxed = lvl >= spec.maxLevel;
                const cost = getUpgradeCost(spec, lvl);
                const canAfford = hud.coins >= cost;
                const info = s.upgrades[spec.key];

                return (
                  <div
                    key={`upg-${spec.key}`}
                    className="rounded-xl border border-white/10 bg-slate-900/85 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 text-[11px] mb-1">
                        <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                          <Wrench className="w-3 h-3" />
                          <span>{s.levelLabel(lvl, spec.maxLevel)}</span>
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        <span>{info.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        <span>{info.desc}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex gap-1">
                        {Array.from({ length: spec.maxLevel }).map((_, i) => (
                          <span
                            key={`bar-${spec.key}-${i}`}
                            className={`h-1.5 flex-1 rounded-full ${
                              i < lvl ? 'bg-sky-400' : 'bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={maxed || !canAfford}
                        onClick={() => onBuyUpgrade(spec.key)}
                        className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                          maxed
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span>{maxed ? s.maxed : s.upgradeBtn(`$${cost.toLocaleString()}`)}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'mods' && (
            <div key="panel-mods" className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {modSlots.map((slot) => {
                const items = MOD_CATALOG.filter((m) => m.slot === slot);
                return (
                  <div
                    key={`slot-${slot}`}
                    className="rounded-xl border border-white/10 bg-slate-900/85 p-3"
                  >
                    <div className="font-display text-xs font-bold uppercase tracking-wider text-sky-300 mb-2.5">
                      <span>{s.modSlots[slot]}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {items.map((item) => {
                        const owned = hud.save.unlockedMods.includes(item.id);
                        const equipped = hud.save.mods[slot] === item.id;
                        const canAfford = hud.coins >= item.price;
                        const priceText = equipped
                          ? s.equipped
                          : owned
                            ? s.selectBtn
                            : `$${item.price.toLocaleString()}`;

                        return (
                          <button
                            key={`mod-${item.id}`}
                            type="button"
                            disabled={equipped || (!owned && !canAfford)}
                            onClick={() => onBuyOrSelectMod(item.id)}
                            className={`p-2.5 rounded-lg border text-left flex flex-col gap-1.5 transition-colors ${
                              equipped
                                ? 'bg-sky-950/60 border-sky-400'
                                : owned
                                  ? 'bg-slate-800/90 border-white/15 hover:border-white/30'
                                  : canAfford
                                    ? 'bg-slate-800/70 border-amber-400/35 hover:border-amber-400'
                                    : 'bg-slate-950/60 border-white/5 opacity-55 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="w-4 h-4 rounded-sm border border-white/30"
                                style={{ backgroundColor: item.colorHex }}
                              />
                              <span className={equipped ? 'inline-flex' : 'hidden'}>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              </span>
                            </div>
                            <div className="text-xs font-bold text-white truncate">
                              <span>{s.mods[item.id]}</span>
                            </div>
                            <div className="text-[11px] font-mono-num text-amber-300">
                              <span>{priceText}</span>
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

          {tab === 'store' && (
            <div key="panel-store" className="space-y-3">
              <div key="vip-banner-slot">
                {hud.vipPass ? (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/45 px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{s.vipActiveBanner}</span>
                  </div>
                ) : null}
              </div>

              <div key="pack-success-slot">
                {successNote ? (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/45 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-200">
                    <span>{successNote}</span>
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {IAP_PACKS.map((pack) => {
                  const info = s.iapPacks[pack.id];
                  const ownedOneTime =
                    Boolean(pack.grantsVip && hud.vipPass) ||
                    (Boolean(pack.unlocksVehicle) && hud.save.purchasedIapIds.includes(pack.id));

                  return (
                    <div
                      key={`iap-${pack.id}`}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                        pack.featured
                          ? 'bg-amber-950/35 border-amber-400/50'
                          : 'bg-slate-900/85 border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-display font-bold text-white">
                          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>{info.name}</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          <span>{info.desc}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={ownedOneTime}
                        onClick={() => setPendingPack(pack)}
                        className={`w-full py-2.5 rounded-lg text-xs font-bold transition-colors ${
                          ownedOneTime
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : pack.featured
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        }`}
                      >
                        <span>{ownedOneTime ? s.ownedForever : s.getPackBtn(pack.priceLabel)}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Purchase Confirmation Modal */}
      {pendingPack ? (
        <div key="confirm-modal" className="pointer-events-auto fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0b1526] border border-white/15 rounded-2xl p-5 max-w-sm w-full shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">
              <span>{s.confirmTitle}</span>
            </h3>
            <p className="text-sm text-slate-300 mt-1.5">
              <span>{s.iapPacks[pendingPack.id].name}</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">
              <span>{s.confirmDesc}</span>
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingPack(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                <span>{s.cancelBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmPack}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
              >
                <span>{`${s.confirmBtn} (${pendingPack.priceLabel})`}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
