import React from 'react';
import { ArrowUp, Bell, Flame, Pause, Settings, Volume2, VolumeX, Wrench } from 'lucide-react';
import { getFrostcrestStrings } from '../game/i18n';
import { PlowHudSnapshot } from '../game/types';

interface GameHudProps {
  hud: PlowHudSnapshot;
  onPause: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onToggleBeacon: () => void;
  onToggleMute: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onPause,
  onOpenGarage,
  onOpenSettings,
  onToggleBeacon,
  onToggleMute,
}) => {
  const s = getFrostcrestStrings(hud.language);

  const bannerToneStyle =
    hud.bannerTone === 'emerald'
      ? 'bg-emerald-950/92 border-emerald-400/50 text-emerald-200'
      : hud.bannerTone === 'cyan'
        ? 'bg-sky-950/92 border-sky-400/50 text-sky-200'
        : hud.bannerTone === 'rose'
          ? 'bg-rose-950/92 border-rose-400/50 text-rose-200'
          : 'bg-amber-950/92 border-amber-400/50 text-amber-200';

  const clearedBarPct = Math.min(100, Math.round((hud.clearedPct / hud.targetPct) * 100));
  const arrowDeg =
    hud.nearestTargetAngle !== null ? Math.round((hud.nearestTargetAngle * 180) / Math.PI) : 0;

  return (
    <div translate="no" className="notranslate absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Hyper-Turbo Peripheral Speed Lines Overlay */}
      <div
        key="hyper-speedlines"
        className={
          hud.hyperTurboActive
            ? 'pointer-events-none fixed inset-0 z-10 overflow-hidden opacity-100 transition-opacity duration-150'
            : 'hidden'
        }
        style={{
          background:
            'repeating-conic-gradient(from 0deg at 50% 50%, rgba(250, 204, 21, 0.14) 0deg 2deg, transparent 2deg 14deg)',
          maskImage: 'radial-gradient(circle at center, transparent 42%, black 88%)',
          WebkitMaskImage: 'radial-gradient(circle at center, transparent 42%, black 88%)',
        }}
      />

      {/* Top Edge Compact Map/Level Header, Stats & Utility Buttons */}
      <div className="relative z-20 flex items-start justify-between gap-1.5 sm:gap-2">
        <div className="pointer-events-auto flex flex-col gap-1 min-w-0">
          <div className="bg-[#09111d]/92 border border-sky-400/30 rounded-lg px-2.5 py-1 shadow-lg self-start max-w-full">
            <span className="font-display text-[11px] sm:text-xs font-bold tracking-wide text-sky-200 truncate block">
              {s.levelHudTitle(s.modes[hud.modeId].name, hud.level, hud.maxLevel)}
            </span>
          </div>

          <div className="bg-[#09111d]/92 border border-white/12 rounded-xl px-2 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-2 sm:gap-4 shadow-xl min-w-0">
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                <span>{s.clearedLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-xs sm:text-base font-bold text-sky-300">
                  {`${hud.clearedPct}%`}
                </span>
                <div className="w-8 sm:w-20 h-1.5 sm:h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-150"
                    style={{ width: `${clearedBarPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="w-px h-6 sm:h-7 bg-white/10 shrink-0" />

            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                <span>{s.moundsLabel}</span>
              </div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-emerald-300">
                <span>{`${hud.moundsCleared}/${hud.moundsTotal}`}</span>
              </div>
            </div>

            <div className="w-px h-6 sm:h-7 bg-white/10 shrink-0" />

            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                <span>{s.timeLabel}</span>
              </div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-white">
                <span>{`${hud.timeRemaining}s`}</span>
              </div>
            </div>

            <div className="w-px h-6 sm:h-7 bg-white/10 shrink-0" />

            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                <span>{s.coinsLabel}</span>
              </div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-amber-300">
                <span>{`$${hud.coins.toLocaleString()}`}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Utility Buttons (compact on narrow phone screens) */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleBeacon}
            className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border transition-colors shadow-lg ${
              hud.beaconActive
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                : 'bg-[#09111d]/92 border-white/12 text-slate-300 hover:bg-slate-800'
            }`}
            title={s.beaconBtn}
          >
            <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-[#09111d]/92 border border-white/12 text-slate-200 hover:bg-slate-800 transition-colors shadow-lg"
            title={s.soundLabel}
          >
            {hud.muted ? (
              <VolumeX key="muted" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
            ) : (
              <Volume2 key="unmuted" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="p-1.5 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl bg-[#09111d]/92 border border-white/12 text-slate-100 hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-lg"
            title={s.shopBtn}
          >
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">{s.shopBtn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-[#09111d]/92 border border-white/12 text-slate-200 hover:bg-slate-800 transition-colors shadow-lg"
            title={s.settingsBtn}
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={onPause}
            className="p-1.5 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl bg-[#09111d]/92 border border-white/12 text-slate-100 hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-lg"
            title={s.pauseBtn}
          >
            <Pause className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{s.pauseBtn}</span>
          </button>
        </div>
      </div>

      {/* Top-Center Contextual Indicators: Hyper-Turbo Countdown & >=85% Nearest Dirt Finder Arrow */}
      <div className="relative z-20 flex flex-col items-center gap-1.5 my-auto pointer-events-none">
        <div key="hyper-badge-slot">
          {hud.hyperTurboActive ? (
            <div className="bg-amber-950/92 border border-amber-400/70 rounded-xl px-3.5 py-1.5 shadow-2xl flex items-center gap-2 text-amber-200">
              <Flame className="w-4 h-4 text-amber-400" />
              <span className="font-display font-bold text-xs sm:text-sm tracking-wide">
                {`${s.hyperTurboTag} · ${hud.hyperTurboTimeLeft.toFixed(1)}s`}
              </span>
            </div>
          ) : null}
        </div>

        <div key="nearest-arrow-slot">
          {hud.clearedPct >= 85 && hud.nearestTargetAngle !== null ? (
            <div className="bg-[#09111d]/90 border border-sky-400/50 rounded-xl px-3 py-1.5 shadow-xl flex items-center gap-2 text-sky-200">
              <div
                className="w-6 h-6 rounded-lg bg-sky-500/20 border border-sky-400/50 flex items-center justify-center transition-transform duration-75"
                style={{ transform: `rotate(${arrowDeg}deg)` }}
              >
                <ArrowUp className="w-4 h-4 text-sky-300 stroke-[2.75]" />
              </div>
              <span className="text-xs font-bold">
                {`${s.nearestArrowLabel} · ${hud.nearestTargetDist ?? 0}m`}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom Row: Speed + Combo + Banner on Left (raised above touch buttons on mobile), Missions on Right */}
      <div className="relative z-20 flex items-end justify-between gap-3 mb-32 lg:mb-0 [@media(pointer:coarse)]:mb-32">
        <div className="flex flex-col items-start gap-1.5 sm:gap-2">
          <div key="banner-slot">
            {hud.bannerText ? (
              <div key="banner-active" className={`border rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-sm font-bold shadow-xl ${bannerToneStyle}`}>
                <span>{hud.bannerText}</span>
              </div>
            ) : null}
          </div>

          <div className="bg-[#09111d]/92 border border-white/12 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 flex items-center gap-2.5 sm:gap-3.5 shadow-xl">
            <div>
              <div className="font-mono-num text-base sm:text-2xl font-bold text-white leading-none">
                <span>{hud.speedKmh}</span>
              </div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
                <span>{s.speedUnit}</span>
              </div>
            </div>

            <div className="w-px h-6 sm:h-8 bg-white/10" />

            <div className="min-w-[64px] sm:min-w-[80px]">
              <div className="flex items-center justify-between text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                <span>{s.nitroLabel}</span>
                <span className="font-mono-num text-sky-300">{`${hud.nitroCharge}%`}</span>
              </div>
              <div className="w-16 sm:w-24 h-1.5 sm:h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.hyperTurboActive || hud.nitroActive ? 'bg-amber-400' : 'bg-sky-400'
                  }`}
                  style={{ width: `${hud.nitroCharge}%` }}
                />
              </div>
            </div>

            <div key="combo-slot" className={hud.combo > 1 || hud.drifting ? 'flex items-center gap-2 sm:gap-3.5' : 'hidden'}>
              <div className="w-px h-6 sm:h-8 bg-white/10" />
              <div>
                <div className="font-display text-xs sm:text-sm font-bold text-amber-300 leading-none">
                  <span>{`COMBO x${hud.combo}${hud.drifting ? ` · ${s.driftTag}` : ''}`}</span>
                </div>
                <div className="w-14 sm:w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Shift Missions Card */}
        <div className="hidden lg:block bg-[#09111d]/92 border border-white/12 rounded-xl p-3 w-64 shadow-xl">
          <div className="text-[11px] font-display font-bold uppercase tracking-wider text-sky-300 mb-2">
            <span>{s.missionsTitle}</span>
          </div>
          <div className="flex flex-col gap-2">
            {hud.activeMissions.map((m) => (
              <div key={`mission-${m.id}`} className="text-xs">
                <div className="flex items-center justify-between gap-2 text-slate-200">
                  <span className={m.completed ? 'line-through text-emerald-400' : 'truncate'}>
                    {m.label}
                  </span>
                  <span className="font-mono-num text-[11px] text-amber-300 shrink-0">
                    {`${Math.min(m.progress, m.target)}/${m.target}`}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full ${m.completed ? 'bg-emerald-400' : 'bg-sky-400'}`}
                    style={{ width: `${Math.min(100, (m.progress / m.target) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
