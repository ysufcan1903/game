import React, { useEffect, useRef } from 'react';
import { Volume2, VolumeX, Wrench, Pause, Gamepad2, Megaphone, Check, Zap, Plus } from 'lucide-react';
import { getStrings } from '../game/i18n';
import { GameHudSnapshot } from '../game/types';

interface GameHudProps {
  hud: GameHudSnapshot;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onToggleShop: () => void;
  onOpenStore: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onHonk: () => void;
  onDrawRadar: (ctx: CanvasRenderingContext2D, size: number) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  showTouchControls,
  onToggleTouchControls,
  onToggleShop,
  onOpenStore,
  onTogglePause,
  onToggleMute,
  onHonk,
  onDrawRadar,
}) => {
  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const s = getStrings(hud.language);
  const targetMet = hud.clearedPercent >= hud.targetPercent;
  const showCombo = hud.comboMultiplier > 1.05 || hud.isDrifting;
  const completedMissions = hud.missions.filter((m) => m.completed).length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const canvas = radarRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      onDrawRadar(ctx, canvas.width);
    }, 110);
    return () => window.clearInterval(timer);
  }, [onDrawRadar]);

  return (
    <div
      className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-5"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Shift Objective + Mini Radar + Contracts */}
        <div className="flex flex-col items-start gap-2">
          <div className="bg-[#111a27]/90 border border-white/15 rounded-xl px-3 py-2 sm:px-4 sm:py-3 min-w-[132px] max-w-[166px] sm:min-w-[265px] sm:max-w-none">
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs text-slate-300">
              <span className="font-semibold text-amber-300 truncate">
                {s.shiftLabel(hud.shiftNumber)} · <span className="text-sky-300">{hud.debrisName}</span>
              </span>
            </div>

            <div className="mt-1 sm:mt-1.5 flex items-baseline justify-between gap-2 sm:gap-4">
              <div className="flex items-baseline gap-1">
                <span className="font-mono-num text-lg sm:text-2xl font-bold text-white">
                  {hud.clearedPercent}%
                </span>
                <span className="text-[10px] sm:text-xs text-slate-400 font-mono-num">
                  /{hud.targetPercent}%
                </span>
              </div>
              <span
                className={`font-mono-num text-sm sm:text-lg font-bold ${
                  hud.timeRemaining <= 15 ? 'text-rose-400' : 'text-slate-100'
                }`}
              >
                {formatClock(hud.timeRemaining)}
              </span>
            </div>

            <div className="relative mt-1.5 h-1.5 sm:h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-transform duration-150 origin-left ${
                  targetMet ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
                style={{ width: `${Math.min(100, hud.clearedPercent)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
                style={{ left: `${hud.targetPercent}%` }}
              />
            </div>

            <div className="mt-1 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400 font-mono-num">
              <span>{s.pilesLabel} {hud.driftsSmashed}/{hud.totalDrifts}</span>
              <span className="hidden sm:inline">
                {s.contractsLabel} {completedMissions}/{hud.missions.length}
              </span>
            </div>
          </div>

          {/* Compact Town Radar + Contracts */}
          <div className="flex items-start gap-2">
            <div className="bg-[#111a27]/90 border border-white/15 rounded-xl p-1 overflow-hidden">
              <canvas
                ref={radarRef}
                width={84}
                height={84}
                className="w-[62px] h-[62px] sm:w-[84px] sm:h-[84px] rounded-lg block"
              />
            </div>

            {hud.missions.length > 0 && (
              <div className="hidden md:flex flex-col gap-1 bg-[#111a27]/88 border border-white/12 rounded-xl px-3 py-2 text-[11px]">
                {hud.missions.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-3 font-mono-num ${
                      m.completed ? 'text-emerald-300 line-through opacity-75' : 'text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-sans">
                      {m.completed && <Check className="w-3 h-3 shrink-0" />}
                      {m.label}
                    </span>
                    <span className="text-amber-300 shrink-0">
                      {m.completed ? s.doneWord : `${m.current}/${m.target}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Two-row cluster on phones so Pause NEVER clips */}
        <div className="flex flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenStore}
              title="Open Coin Store"
              className="bg-[#111a27]/90 hover:bg-[#19283b] border border-white/15 rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-1.5 min-h-[40px] cursor-pointer transition-colors"
            >
              <span className="font-mono-num text-sm sm:text-lg font-bold text-amber-300">
                ${hud.coins.toLocaleString()}
              </span>
              <Plus className="w-3.5 h-3.5 text-emerald-300" />
            </button>

            <button
              type="button"
              onClick={onToggleShop}
              title="Garage Shop (B)"
              className={`px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
                hud.nearGarage
                  ? 'bg-amber-500 border-amber-300 text-slate-950 hover:bg-amber-400'
                  : 'bg-[#111a27]/90 border-white/15 text-slate-100 hover:bg-[#1b283b]'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>{s.shopBtn}</span>
              <span className="text-xs opacity-75 font-mono-num hidden md:inline">B</span>
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              aria-label={s.pauseBtn}
              title={`${s.pauseBtn} (Esc)`}
              className="px-2.5 py-2 sm:p-2.5 rounded-xl bg-[#111a27]/92 border border-amber-400/35 sm:border-white/15 text-white hover:bg-[#1b283b] transition-colors cursor-pointer min-w-[42px] min-h-[42px] flex items-center justify-center gap-1.5"
            >
              <Pause className="w-4 h-4" />
              <span className="text-xs font-semibold sm:hidden">{s.pauseBtn}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onHonk}
              aria-label="Honk horn"
              title="Horn (H)"
              className="p-2.5 rounded-xl bg-[#111a27]/90 border border-white/15 text-amber-300 hover:bg-[#1b283b] transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <Megaphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTouchControls}
              aria-label={showTouchControls ? 'Hide touch controls' : 'Show touch controls'}
              title="Touch Controls"
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center ${
                showTouchControls
                  ? 'bg-[#1e3148] border-sky-400/50 text-sky-300'
                  : 'bg-[#111a27]/90 border-white/15 text-slate-300 hover:bg-[#1b283b]'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title="Toggle Audio (M)"
              className="p-2.5 rounded-xl bg-[#111a27]/90 border border-white/15 text-slate-100 hover:bg-[#1b283b] transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Event Toast & Overdrive Banner */}
      {(hud.eventBanner || hud.overdriveRemaining > 0) && (
        <div className="absolute top-28 sm:top-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none w-[90%] max-w-sm">
          {hud.overdriveRemaining > 0 && (
            <div className="bg-sky-500 text-slate-950 px-3.5 py-1 rounded-xl text-xs font-extrabold flex items-center gap-1.5 font-mono-num">
              <Zap className="w-3.5 h-3.5" />
              <span>{s.overdriveBanner(hud.overdriveRemaining.toFixed(1))}</span>
            </div>
          )}
          {hud.eventBanner && (
            <div className="bg-[#111a27]/95 border border-amber-400/60 text-amber-200 px-3.5 py-1.5 rounded-xl text-xs font-bold text-center">
              {hud.eventBanner}
            </div>
          )}
        </div>
      )}

      {/* Bottom Telemetry & Drift Combo Strip */}
      <div
        className={`flex flex-col items-center gap-2 ${
          showTouchControls ? 'mb-36 sm:mb-4' : ''
        }`}
      >
        {hud.nearGarage && (
          <div className="bg-amber-500 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold tracking-tight">
            {s.atGarageHint}
          </div>
        )}

        {showCombo && (
          <div className="bg-[#111a27]/92 border border-amber-400/50 rounded-xl px-4 py-2 min-w-[190px] sm:min-w-[210px] text-center">
            <div className="flex items-baseline justify-center gap-2.5">
              <span className="font-display font-extrabold text-xl text-amber-300 font-mono-num">
                x{hud.comboMultiplier.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-white">
                {hud.isDrifting ? s.driftLabel : s.comboLabel}
              </span>
              {hud.comboPoints > 0 && (
                <span className="font-mono-num text-xs font-bold text-emerald-300">
                  +${hud.comboPoints}
                </span>
              )}
            </div>
            <div className="mt-1.5 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-transform duration-75 origin-left"
                style={{ width: `${Math.max(0, Math.min(100, hud.comboTimerRatio * 100))}%` }}
              />
            </div>
          </div>
        )}

        <div
          className={`bg-[#111a27]/88 border border-white/15 rounded-xl px-3.5 py-2 items-center gap-3.5 text-xs ${
            showTouchControls ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="flex items-baseline gap-1 font-mono-num">
            <span className="text-sm font-bold text-white">{hud.speedKmh}</span>
            <span className="text-slate-400">km/h</span>
          </div>

          <div className="h-3.5 w-px bg-white/15" />

          <div className="flex items-center gap-2">
            <span className="text-slate-300 font-medium">{s.boostLabel}</span>
            <div className="w-20 sm:w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${hud.isBoosting || hud.overdriveRemaining > 0 ? 'bg-amber-400' : 'bg-sky-400'}`}
                style={{ width: `${hud.boostCharge}%` }}
              />
            </div>
          </div>

          <span className="hidden lg:inline text-slate-400 font-mono-num">
            Space Drift · Shift Boost · H Horn
          </span>
        </div>
      </div>
    </div>
  );
};
