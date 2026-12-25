import { useEffect, useRef, useState, useCallback } from 'react';
import { Check } from 'lucide-react';
import { SnowPlowEngine } from './game/SnowPlowEngine';
import { LanguageCode, detectDefaultLanguage, getStrings } from './game/i18n';
import {
  GameHudSnapshot,
  GameScreen,
  MapId,
  ModSlot,
  PersistentSave,
  UpgradeKey,
  VehicleId,
  createDefaultSave,
  loadSave,
} from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { ShopModal, ShopTab } from './components/ShopModal';
import { TouchControls, TouchInputPayload } from './components/TouchControls';

const INITIAL_HUD: GameHudSnapshot = {
  screen: 'title',
  language: detectDefaultLanguage(),
  mapId: 'alpine',
  mapName: 'Snowy Village',
  debrisName: 'Powder Snow',
  shiftNumber: 1,
  shiftTitle: 'Morning Shift',
  timeRemaining: 95,
  clearedPercent: 0,
  targetPercent: 72,
  coins: 0,
  totalCoinsEarned: 0,
  comboMultiplier: 1,
  comboPoints: 0,
  comboTimerRatio: 0,
  isDrifting: false,
  boostCharge: 100,
  isBoosting: false,
  overdriveRemaining: 0,
  speedKmh: 0,
  nearGarage: false,
  driftsSmashed: 0,
  totalDrifts: 12,
  lastShiftBonus: 0,
  lastShiftPerfection: false,
  muted: false,
  missions: [],
  eventBanner: null,
  activeVehicleName: 'Frostcrest 4x4',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SnowPlowEngine | null>(null);
  const shopOriginRef = useRef<GameScreen>('playing');

  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [saveSnapshot, setSaveSnapshot] = useState<PersistentSave>(() => loadSave() ?? createDefaultSave());
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('vehicles');
  const [contextLost, setContextLost] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 1024
    );
  });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new SnowPlowEngine(
      el,
      (snapshot) => {
        setHud(snapshot);
      },
      (lost) => {
        setContextLost(lost);
      },
    );
    engineRef.current = engine;
    setSaveSnapshot(engine.getSaveSnapshot());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const refreshSave = useCallback(() => {
    if (engineRef.current) {
      setSaveSnapshot(engineRef.current.getSaveSnapshot());
    }
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewShift();
    refreshSave();
  }, [refreshSave]);

  const handleOpenShopFrom = useCallback(
    (origin: GameScreen, tab: ShopTab = 'vehicles') => {
      shopOriginRef.current = origin;
      setShopInitialTab(tab);
      refreshSave();
      engineRef.current?.setScreen('shop');
    },
    [refreshSave],
  );

  const handleToggleShop = useCallback(() => {
    refreshSave();
    setShopInitialTab('vehicles');
    if (hud.screen !== 'shop') {
      shopOriginRef.current = hud.screen === 'paused' ? 'playing' : hud.screen;
    }
    engineRef.current?.toggleShop();
  }, [hud.screen, refreshSave]);

  const handleCloseShop = useCallback(() => {
    if (!engineRef.current) return;
    const target = shopOriginRef.current === 'shop' ? 'playing' : shopOriginRef.current;
    engineRef.current.setScreen(target);
  }, []);

  const handleBuyUpgrade = useCallback(
    (key: UpgradeKey) => {
      engineRef.current?.buyUpgrade(key);
      refreshSave();
    },
    [refreshSave],
  );

  const handleSelectPaint = useCallback(
    (paintId: string) => {
      engineRef.current?.selectOrBuyPaint(paintId);
      refreshSave();
    },
    [refreshSave],
  );

  const handleSelectVehicle = useCallback(
    (vehicleId: VehicleId) => {
      engineRef.current?.selectOrBuyVehicle(vehicleId);
      refreshSave();
    },
    [refreshSave],
  );

  const handleSelectMod = useCallback(
    (slot: ModSlot, id: string) => {
      engineRef.current?.selectOrBuyMod(slot, id);
      refreshSave();
    },
    [refreshSave],
  );

  const handleSelectMap = useCallback(
    (mapId: MapId) => {
      engineRef.current?.selectOrBuyMap(mapId);
      refreshSave();
    },
    [refreshSave],
  );

  const handleSelectLanguage = useCallback(
    (lang: LanguageCode) => {
      engineRef.current?.setLanguage(lang);
      refreshSave();
    },
    [refreshSave],
  );

  const handlePurchaseIap = useCallback(
    (packId: string) => {
      engineRef.current?.purchaseIapPack(packId);
      refreshSave();
    },
    [refreshSave],
  );

  const handleTouchChange = useCallback((input: TouchInputPayload) => {
    engineRef.current?.setTouchInput(input);
  }, []);

  const handleDrawRadar = useCallback((ctx: CanvasRenderingContext2D, size: number) => {
    engineRef.current?.drawMiniMap(ctx, size);
  }, []);

  const handleHonk = useCallback(() => {
    engineRef.current?.honkHorn();
  }, []);

  const s = getStrings(hud.language);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#121c2b]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 z-50 bg-[#0e1726] flex items-center justify-center p-6 text-center">
          <div className="max-w-sm">
            <h2 className="font-display text-xl font-bold text-white">Graphics Context Paused</h2>
            <p className="text-sm text-slate-300 mt-2">
              Your browser temporarily paused 3D rendering. Restoring automatically or reload to continue.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {hud.screen === 'title' && (
        <TitleOverlay
          highestShift={saveSnapshot.highestShift}
          coins={hud.coins}
          selectedMap={saveSnapshot.selectedMap}
          language={saveSnapshot.language}
          stats={saveSnapshot.stats}
          onStart={handleStart}
          onOpenShop={() => handleOpenShopFrom('title', 'vehicles')}
          onSelectMap={handleSelectMap}
          onSelectLanguage={handleSelectLanguage}
        />
      )}

      {/* Active Gameplay HUD & Touch Controls */}
      {hud.screen === 'playing' && (
        <>
          <GameHud
            hud={hud}
            showTouchControls={showTouchControls}
            onToggleTouchControls={() => setShowTouchControls((prev) => !prev)}
            onToggleShop={handleToggleShop}
            onOpenStore={() => handleOpenShopFrom('playing', 'store')}
            onTogglePause={() => engineRef.current?.togglePause()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onHonk={handleHonk}
            onDrawRadar={handleDrawRadar}
          />
          {showTouchControls && (
            <TouchControls
              onTouchChange={handleTouchChange}
              boostCharge={hud.boostCharge}
              overdriveActive={hud.overdriveRemaining > 0}
              language={hud.language}
            />
          )}
        </>
      )}

      {/* Garage Shop Modal */}
      {hud.screen === 'shop' && (
        <ShopModal
          save={saveSnapshot}
          initialTab={shopInitialTab}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectVehicle={handleSelectVehicle}
          onSelectPaint={handleSelectPaint}
          onSelectMod={handleSelectMod}
          onSelectMap={handleSelectMap}
          onSelectLanguage={handleSelectLanguage}
          onPurchaseIap={handlePurchaseIap}
          onClose={handleCloseShop}
        />
      )}

      {/* Pause Modal */}
      {hud.screen === 'paused' && (
        <div className="absolute inset-0 z-30 bg-[#0b121d]/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#152030] border border-white/15 rounded-2xl p-6 text-center">
            <h2 className="font-display text-2xl font-bold text-white">{s.pausedTitle}</h2>
            <p className="text-sm text-slate-300 mt-1">
              {hud.mapName} · {hud.clearedPercent}% {s.clearedWord} · {hud.activeVehicleName}
            </p>

            {hud.missions.length > 0 && (
              <div className="mt-4 bg-[#101926] border border-white/10 rounded-xl p-3 text-left space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-400">{s.contractsLabel}</div>
                {hud.missions.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between text-xs ${
                      m.completed ? 'text-emerald-300' : 'text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {m.completed && <Check className="w-3.5 h-3.5" />}
                      {m.label}
                    </span>
                    <span className="font-mono-num text-amber-300">
                      {m.completed ? `+$${m.rewardCoins}` : `${m.current}/${m.target}`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setScreen('playing')}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                {s.resumeShift}
              </button>
              <button
                type="button"
                onClick={() => handleOpenShopFrom('paused', 'vehicles')}
                className="w-full py-3 rounded-xl bg-[#1f2e44] hover:bg-[#283b57] text-white font-semibold text-sm cursor-pointer"
              >
                {s.garageAndMods}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startNewShift(hud.shiftNumber)}
                className="w-full py-3 rounded-xl bg-[#1f2e44] hover:bg-[#283b57] text-slate-200 font-semibold text-sm cursor-pointer"
              >
                {s.restartShift}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetCareerProgress()}
                className="w-full py-2.5 rounded-xl text-xs text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition-colors cursor-pointer mt-1"
              >
                {s.resetCareer}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shift Complete Modal */}
      {hud.screen === 'shiftComplete' && (
        <div className="absolute inset-0 z-30 bg-[#0b121d]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#152030] border border-amber-400/35 rounded-2xl p-6 sm:p-7 text-center">
            <p className="text-xs font-semibold text-emerald-300 tracking-wide">
              {hud.lastShiftPerfection ? s.perfectionTitle : s.shiftComplete}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {s.modeCleared(hud.mapName)}
            </h2>

            <div className="mt-5 grid grid-cols-3 gap-2.5 bg-[#101926] border border-white/10 rounded-xl p-4">
              <div>
                <span className="text-[11px] text-slate-400 block">{s.clearedStat}</span>
                <span className="font-mono-num text-lg font-bold text-white">{hud.clearedPercent}%</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">{s.shiftBonusStat}</span>
                <span className="font-mono-num text-lg font-bold text-amber-300">+${hud.lastShiftBonus}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">{s.totalCoinsStat}</span>
                <span className="font-mono-num text-lg font-bold text-emerald-300">${hud.coins.toLocaleString()}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenShopFrom('shiftComplete', 'vehicles')}
                className="flex-1 py-3 rounded-xl bg-[#1f2e44] hover:bg-[#283b57] text-white font-semibold text-sm cursor-pointer"
              >
                {s.garageAndMods}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startNewShift(hud.shiftNumber + 1)}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                {s.nextShift(hud.shiftNumber + 1)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shift Failed Modal */}
      {hud.screen === 'shiftFailed' && (
        <div className="absolute inset-0 z-30 bg-[#0b121d]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#152030] border border-rose-400/35 rounded-2xl p-6 sm:p-7 text-center">
            <p className="text-xs font-semibold text-rose-300 tracking-wide">
              {s.shiftFailedTitle}
            </p>
            <h2 className="font-display text-2xl font-extrabold text-white mt-1">
              {s.roadsBlocked}
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              {s.failedDesc(hud.clearedPercent, hud.mapName, hud.targetPercent, hud.coins)}
            </p>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleOpenShopFrom('shiftFailed', 'vehicles')}
                className="flex-1 py-3 rounded-xl bg-[#1f2e44] hover:bg-[#283b57] text-white font-semibold text-sm cursor-pointer"
              >
                {s.garageAndMods}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startNewShift(hud.shiftNumber)}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                {s.retryShift(hud.shiftNumber)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
