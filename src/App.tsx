import React, { useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw, Trophy, Wrench } from 'lucide-react';
import { FrostcrestEngine } from './game/FrostcrestEngine';
import { getFrostcrestStrings } from './game/i18n';
import { PlowHudSnapshot } from './game/types';
import { GameHud } from './components/GameHud';
import { ShopModal } from './components/ShopModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FrostcrestEngine | null>(null);
  const [hud, setHud] = useState<PlowHudSnapshot | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new FrostcrestEngine(
      container,
      (snapshot) => setHud(snapshot),
      (lost) => setContextLost(lost)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;
  const s = hud ? getFrostcrestStrings(hud.language) : null;

  return (
    <div translate="no" className="notranslate relative w-full h-full bg-[#09111d] select-none overflow-hidden">
      {/* Live 3D Frostcrest Viewport */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      <div key="overlay-title">
        {hud && s && hud.gameState === 'title' ? (
          <TitleOverlay
            hud={hud}
            onSelectLanguage={(lang) => engine?.setLanguage(lang)}
            onSelectMode={(modeId) => engine?.selectMode(modeId)}
            onStartShift={() => engine?.startShift()}
            onOpenGarage={() => engine?.openGarage('title')}
          />
        ) : null}
      </div>

      <div key="overlay-playing">
        {hud && s && hud.gameState === 'playing' ? (
          <div key="playing-hud-wrap">
            <GameHud
              hud={hud}
              onPause={() => engine?.pauseGame()}
              onOpenGarage={() => engine?.openGarage('paused')}
              onToggleBeacon={() => engine?.triggerHornBeacon()}
              onToggleMute={() => engine?.toggleMute()}
            />
            <TouchControls
              language={hud.language}
              onTouchInput={(input) => engine?.setTouchInput(input)}
            />
          </div>
        ) : null}
      </div>

      <div key="overlay-garage">
        {hud && s && hud.gameState === 'garage' ? (
          <ShopModal
            hud={hud}
            onClose={() => engine?.closeGarage()}
            onPreviewVehicle={(id) => engine?.setPreviewVehicle(id)}
            onBuyOrSelectVehicle={(id) => engine?.buyOrSelectVehicle(id)}
            onBuyOrSelectPaint={(id) => engine?.buyOrSelectPaint(id)}
            onBuyUpgrade={(key) => engine?.buyUpgrade(key)}
            onBuyOrSelectMod={(id) => engine?.buyOrSelectMod(id)}
            onPurchaseIap={(packId) => engine?.purchaseIapPack(packId)}
          />
        ) : null}
      </div>

      <div key="overlay-paused">
        {hud && s && hud.gameState === 'paused' ? (
          <div className="absolute inset-0 z-30 bg-black/65 flex items-center justify-center p-4">
            <div className="bg-[#09111d] border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
              <h2 className="font-display text-2xl font-bold text-white text-center">
                <span>{s.pausedTitle}</span>
              </h2>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engine?.resumeGame()}
                  className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{s.resumeBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine?.openGarage('paused')}
                  className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-white/10 font-display font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Wrench className="w-4 h-4 text-amber-400" />
                  <span>{s.garageBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine?.startShift()}
                  className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-white/10 font-display font-semibold inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4 text-sky-400" />
                  <span>{s.restartBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine?.backToTitle()}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 font-display font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Home className="w-4 h-4" />
                  <span>{s.backToLobbyBtn}</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div key="overlay-roundComplete">
        {hud && s && hud.gameState === 'roundComplete' ? (
          <div className="absolute inset-0 z-30 bg-black/70 flex items-center justify-center p-4">
            <div className="bg-[#09111d] border border-amber-400/35 rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mb-3">
                  <Trophy className="w-6 h-6 text-amber-300" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  <span>{s.shiftDoneTitle}</span>
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mt-5">
                <div className="bg-slate-900 border border-white/10 rounded-xl p-3 text-center">
                  <div className="text-[11px] text-slate-400"><span>{s.clearedStat}</span></div>
                  <div className="font-mono-num text-lg font-bold text-sky-300 mt-0.5">
                    <span>{`${hud.clearedPct}%`}</span>
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-xl p-3 text-center">
                  <div className="text-[11px] text-slate-400"><span>{s.earnedStat}</span></div>
                  <div className="font-mono-num text-lg font-bold text-amber-300 mt-0.5">
                    <span>{`+$${hud.runCoins.toLocaleString()}`}</span>
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-xl p-3 text-center">
                  <div className="text-[11px] text-slate-400"><span>{s.bestClearedStat}</span></div>
                  <div className="font-mono-num text-lg font-bold text-emerald-300 mt-0.5">
                    <span>{`${hud.save.bestClearedPct}%`}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => engine?.startShift()}
                  className="flex-1 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{s.nextShiftBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine?.openGarage('title')}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-white/15 font-display font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Wrench className="w-4 h-4 text-amber-400" />
                  <span>{s.garageBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engine?.backToTitle()}
                  className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/10 font-display font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Home className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div key="overlay-contextLost">
        {contextLost ? (
          <div className="absolute inset-0 z-50 bg-[#09111d]/95 flex items-center justify-center p-6 text-center">
            <div className="bg-slate-900 border border-rose-400/40 rounded-2xl p-6 max-w-sm">
              <h3 className="font-display text-lg font-bold text-white"><span>3D Render Paused</span></h3>
              <p className="text-xs text-slate-300 mt-2">
                <span>Graphics context interrupted. Reloading or restoring automatically.</span>
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default App;
