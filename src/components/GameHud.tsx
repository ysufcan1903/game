import React from 'react';
import { Volume2, VolumeX, Wrench, Pause, Gamepad2 } from 'lucide-react';
import { GameHudSnapshot } from '../game/types';

interface GameHudProps {
  hud: GameHudSnapshot;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onToggleShop: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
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
  onTogglePause,
  onToggleMute,
}) => {
  const targetMet = hud.clearedPercent >= hud.targetPercent;
  const showCombo = hud.comboMultiplier > 1.05 || hud.isDrifting;

  return (
    <div
      className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Shift Objective & Town Clearing Progress */}
        <div className="bg-[#111a27]/90 border border-white/15 rounded-xl px-3 py-2 sm:px-4 sm:py-3 min-w-[155px] max-w-[190px] sm:min-w-[270px] sm:max-w-none">
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-300">
            <span className="font-semibold text-amber-300 truncate">
              Shift {hud.shiftNumber} <span className="hidden sm:inline">· {hud.shiftTitle}</span>
            </span>
          </div>

          <div className="mt-1 sm:mt-2 flex items-baseline justify-between gap-2 sm:gap-4">
            <div className="flex items-baseline gap-1">
              <span className="font-mono-num text-xl sm:text-2xl font-bold text-white">
                {hud.clearedPercent}%
              </span>
              <span className="text-[11px] sm:text-xs text-slate-400 font-mono-num">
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

          {/* Progress Bar with Target Marker */}
          <div className="relative mt-1.5 sm:mt-2 h-1.5 sm:h-2 w-full rounded-full bg-slate-800 overflow-hidden">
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

          <div className="mt-1 hidden sm:flex items-center justify-between text-[11px] text-slate-400 font-mono-num">
            <span>Drifts cleared {hud.driftsSmashed}/{hud.totalDrifts}</span>
            <span>{targetMet ? 'Target reached' : 'Clearing roads'}</span>
          </div>
        </div>

        {/* Top-Right: Coins + Shop + Touch Toggle + Mute + Pause */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="bg-[#111a27]/90 border border-white/15 rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-1.5 sm:gap-2">
            <span className="hidden sm:inline text-xs font-medium text-slate-400">Coins</span>
            <span className="font-mono-num text-sm sm:text-lg font-bold text-amber-300">
              ${hud.coins.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleShop}
            title="Garage Shop (B)"
            className={`px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              hud.nearGarage
                ? 'bg-amber-500 border-amber-300 text-slate-950 hover:bg-amber-400'
                : 'bg-[#111a27]/90 border-white/15 text-slate-100 hover:bg-[#1b283b]'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Shop</span>
            <span className="text-xs opacity-75 font-mono-num hidden md:inline">B</span>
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

          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pause game"
            title="Pause (Esc)"
            className="p-2.5 rounded-xl bg-[#111a27]/90 border border-white/15 text-slate-100 hover:bg-[#1b283b] transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Telemetry & Drift Combo Strip */}
      <div
        className={`flex flex-col items-center gap-2 ${
          showTouchControls ? 'mb-36 sm:mb-4' : ''
        }`}
      >
        {hud.nearGarage && (
          <div className="bg-amber-500 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold tracking-tight">
            At Plow Garage · Tap Shop for Upgrades
          </div>
        )}

        {showCombo && (
          <div className="bg-[#111a27]/92 border border-amber-400/50 rounded-xl px-4 py-2 min-w-[190px] sm:min-w-[210px] text-center">
            <div className="flex items-baseline justify-center gap-2.5">
              <span className="font-display font-extrabold text-xl text-amber-300 font-mono-num">
                x{hud.comboMultiplier.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-white">
                {hud.isDrifting ? 'DRIFT PLOW' : 'COMBO'}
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

        {/* Compact Speed + Boost Strip (hidden on small mobile portrait when touch pads are active to keep center clear) */}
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
            <span className="text-slate-300 font-medium">Boost</span>
            <div className="w-20 sm:w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${hud.isBoosting ? 'bg-amber-400' : 'bg-sky-400'}`}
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
