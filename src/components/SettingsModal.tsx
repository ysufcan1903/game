import React from 'react';
import { Camera, Flame, Gauge, Monitor, Volume2, VolumeX, X } from 'lucide-react';
import { getFrostcrestStrings } from '../game/i18n';
import { CameraMode, GameSettings, GraphicsQuality, PlowHudSnapshot } from '../game/types';

interface SettingsModalProps {
  hud: PlowHudSnapshot;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  hud,
  onUpdateSettings,
  onToggleMute,
  onClose,
}) => {
  const s = getFrostcrestStrings(hud.language);
  const { graphicsQuality, cameraMode, autoGas } = hud.settings;

  const qualityOptions: { id: GraphicsQuality; label: string }[] = [
    { id: 'low', label: s.graphicsLow },
    { id: 'medium', label: s.graphicsMed },
    { id: 'high', label: s.graphicsHigh },
  ];

  const cameraOptions: { id: CameraMode; label: string }[] = [
    { id: 'normal', label: s.cameraNormal },
    { id: 'close', label: s.cameraClose },
    { id: 'wide', label: s.cameraWide },
  ];

  return (
    <div
      translate="no"
      className="notranslate fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-[#09111d] border border-white/15 rounded-2xl p-4 sm:p-5 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-lg sm:text-xl font-bold text-white">
            <span>{s.settingsTitle}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            aria-label={s.closeBtn}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Graphics Quality */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Monitor className="w-3.5 h-3.5 text-sky-400" />
            <span>{s.graphicsLabel}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {qualityOptions.map((opt) => {
              const active = graphicsQuality === opt.id;
              return (
                <button
                  key={`gfx-${opt.id}`}
                  type="button"
                  onClick={() => onUpdateSettings({ graphicsQuality: opt.id })}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-sky-500 border-sky-400 text-slate-950'
                      : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Camera Angle */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Camera className="w-3.5 h-3.5 text-amber-400" />
            <span>{s.cameraLabel}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {cameraOptions.map((opt) => {
              const active = cameraMode === opt.id;
              return (
                <button
                  key={`cam-${opt.id}`}
                  type="button"
                  onClick={() => onUpdateSettings({ cameraMode: opt.id })}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto Gas (Mobile) & Sound Toggle */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onUpdateSettings({ autoGas: !autoGas })}
            className={`p-3 rounded-xl border text-left transition-colors ${
              autoGas
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-0.5">
              <Gauge className="w-3.5 h-3.5 text-emerald-400" />
              <span>{s.autoGasLabel}</span>
            </div>
            <div className="text-xs font-bold">
              <span>{autoGas ? s.autoGasOn : s.autoGasOff}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`p-3 rounded-xl border text-left transition-colors ${
              !hud.muted
                ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-0.5">
              {hud.muted ? (
                <VolumeX key="set-muted" className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 key="set-unmuted" className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span>{s.soundLabel}</span>
            </div>
            <div className="text-xs font-bold">
              <span>{hud.muted ? s.soundOff : s.soundOn}</span>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <Flame className="w-4 h-4 hidden" />
          <span>{s.closeBtn}</span>
        </button>
      </div>
    </div>
  );
};
