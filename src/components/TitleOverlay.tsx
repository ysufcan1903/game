import React from 'react';
import { Award, Play, Wrench } from 'lucide-react';
import { LANGUAGES, LanguageCode, getFrostcrestStrings } from '../game/i18n';
import { MODE_MAPS, ModeId, PlowHudSnapshot } from '../game/types';

interface TitleOverlayProps {
  hud: PlowHudSnapshot;
  onSelectLanguage: (lang: LanguageCode) => void;
  onSelectMode: (modeId: ModeId) => void;
  onStartShift: () => void;
  onOpenGarage: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hud,
  onSelectLanguage,
  onSelectMode,
  onStartShift,
  onOpenGarage,
}) => {
  const s = getFrostcrestStrings(hud.language);

  return (
    <div translate="no" className="notranslate absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-6">
      {/* Top Bar: Brand + Coins + Language Selector */}
      <div className="flex flex-wrap items-start justify-between gap-2 pointer-events-auto">
        <div className="bg-[#09111d]/92 border border-white/12 rounded-xl px-3 py-2 sm:px-4 sm:py-3 shadow-2xl max-w-xl">
          <h1 className="font-display text-lg sm:text-3xl font-bold tracking-wider text-white">
            <span>{s.gameTitle}</span>
          </h1>
          <p className="text-[11px] sm:text-sm text-slate-300 mt-0.5 line-clamp-2">
            <span>{s.subtitle}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="bg-[#09111d]/92 border border-amber-400/30 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-2.5 sm:gap-3 shadow-xl">
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400">
                <span>{s.coinsLabel}</span>
              </div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-amber-300">
                <span>{`$${hud.coins.toLocaleString()}`}</span>
              </div>
            </div>
            <div className="w-px h-6 bg-white/10" />
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Award className="w-3 h-3 text-sky-400" />
                <span>{s.bestClearedStat}</span>
              </div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-sky-300">
                <span>{`${hud.save.bestClearedPct}%`}</span>
              </div>
            </div>
          </div>

          <div className="bg-[#09111d]/92 border border-white/12 rounded-xl p-1 flex items-center gap-0.5 sm:gap-1 shadow-xl">
            {LANGUAGES.map((lang) => {
              const active = hud.language === lang.code;
              return (
                <button
                  key={`lang-${lang.code}`}
                  type="button"
                  onClick={() => onSelectLanguage(lang.code)}
                  className={`px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                  title={lang.label}
                >
                  <span>{lang.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Dock: 6 Clearing Modes & Action Buttons */}
      <div className="pointer-events-auto flex flex-col gap-2 sm:gap-3 max-w-5xl w-full mx-auto">
        <div className="bg-[#09111d]/92 border border-white/12 rounded-2xl p-2.5 sm:p-4 shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="font-display text-[11px] sm:text-sm font-semibold uppercase tracking-wider text-sky-300">
              <span>{s.selectModeHeading}</span>
            </h2>
            <span className="text-[11px] text-slate-400 hidden sm:inline">{s.controlsDesktop}</span>
            <span className="text-[10px] text-slate-400 sm:hidden">{s.controlsMobile}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2">
            {MODE_MAPS.map((mode) => {
              const active = hud.modeId === mode.id;
              const info = s.modes[mode.id];
              return (
                <button
                  key={`mode-${mode.id}`}
                  type="button"
                  onClick={() => onSelectMode(mode.id)}
                  className={`text-left rounded-xl p-2 sm:p-2.5 border transition-all ${
                    active
                      ? 'bg-sky-500/20 border-sky-400 shadow-lg'
                      : 'bg-slate-900/80 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-0.5 sm:mb-1">
                    <span
                      className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-sm border border-white/30 shrink-0"
                      style={{ backgroundColor: mode.surfaceHex }}
                    />
                    <span className="font-mono-num text-[10px] sm:text-[11px] font-bold text-amber-300">
                      {`${mode.payoutMult.toFixed(2).replace(/\.00$/, '')}x`}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold text-white truncate">
                    <span>{info.surface}</span>
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                    <span>{info.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 sm:mt-3.5 flex flex-row items-center gap-2">
            <button
              type="button"
              onClick={onStartShift}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display font-bold text-sm sm:text-lg py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl shadow-lg transition-colors"
            >
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              <span>{s.startShiftBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-white/15 font-display font-semibold text-xs sm:text-base py-2.5 sm:py-3 px-3.5 sm:px-5 rounded-xl transition-colors"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>{s.garageBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
