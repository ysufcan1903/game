import React from 'react';
import { Volume2, VolumeX, Wrench, Pause } from 'lucide-react';
import { GameHudSnapshot } from '../game/types';

interface GameHudProps {
  hud: GameHudSnapshot;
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
  onToggleShop,
  onTogglePause,
  onToggleMute,
}) => {
  const targetMet = hud.clearedPercent >= hud.targetPercent;
  const showCombo = hud.comboMultiplier > 1.05 || hud.isDrifting;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Shift Objective & Town Clearing Progress */}
        <div className="bg-[#111a27]/90 border border-white/15 rounded-xl px-4 py-3 min-w-[230px] sm:min-w-[270px]">
          <div className="flex items-center justify-between gap-4 text-xs text-slate-300">
            <span className="font-semibold text-amber-300 whitespace-nowrap">
              Shift {hud.shiftNumber} · {hud.shiftTitle}
            </span>
          </div>

          <div className="mt-2 flex items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-num text-2xl font-bold text-white">
                {hud.clearedPercent}%
              </span>
              <span className="text-xs text-slate-400 font-mono-num">
                / {hud.targetPercent}% goal
              </span>
            </div>
            <span
              className={`font-mono-num text-lg font-bold ${
                hud.timeRemaining <= 15 ? 'text-rose-400' : 'text-slate-100'
              }`}
            >
              {formatClock(hud.timeRemaining)}
            </span>
          </div>

          {/* Progress Bar with Target Marker */}
          <div className="relative mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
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

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 font-mono-num">
            <span>Drifts cleared {hud.driftsSmashed}/{hud.totalDrifts}</span>
            <span>{targetMet ? 'Target reached' : 'Clearing roads'}</span>
          </div>
        </div>

        {/* Top-Right: Coins + Shop + Mute + Pause */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="bg-[#111a27]/90 border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Coins</span>
            <span className="font-mono-num text-lg font-bold text-amber-300">
              ${hud.coins.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleShop}
            title="Garage Shop (B)"
            className={`px-3.5 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              hud.nearGarage
                ? 'bg-amber-500 border-amber-300 text-slate-950 hover:bg-amber-400'
                : 'bg-[#111a27]/90 border-white/15 text-slate-100 hover:bg-[#1b283b]'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Shop</span>
            <span className="text-xs opacity-75 font-mono-num hidden sm:inline">B</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            title="Toggle Audio (M)"
            className="p-2.5 rounded-xl bg-[#111a27]/90 border border-white/15 text-slate-100 hover:bg-[#1b283b] transition-colors cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pause game"
            title="Pause (Esc)"
            className="p-2.5 rounded-xl bg-[#111a27]/90 border border-white/15 text-slate-100 hover:bg-[#1b283b] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Telemetry & Drift Combo Strip */}
      <div className="flex flex-col items-center gap-2.5">
        {hud.nearGarage && (
          <div className="bg-amber-500 text-slate-950 px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-tight">
            Parked at Plow Garage · Press B for Upgrades
          </div>
        )}

        {showCombo && (
          <div className="bg-[#111a27]/92 border border-amber-400/50 rounded-xl px-4 py-2 min-w-[210px] text-center">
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

        {/* Compact Speed + Boost Strip */}
        <div className="bg-[#111a27]/88 border border-white/15 rounded-xl px-4 py-2 flex items-center gap-4 text-xs">
          <div className="flex items-baseline gap-1 font-mono-num">
            <span className="text-sm font-bold text-white">{hud.speedKmh}</span>
            <span className="text-slate-400">km/h</span>
          </div>

          <div className="h-3.5 w-px bg-white/15" />

          <div className="flex items-center gap-2">
            <span className="text-slate-300 font-medium">Boost</span>
            <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${hud.isBoosting ? 'bg-amber-400' : 'bg-sky-400'}`}
                style={{ width: `${hud.boostCharge}%` }}
              />
            </div>
          </div>

          <span className="hidden md:inline text-slate-400 font-mono-num">
            Space Drift · Shift Boost · H Horn
          </span>
        </div>
      </div>
    </div>
  );
};
