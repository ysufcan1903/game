import React from 'react';
import { Award, ChevronLeft, ChevronRight, Play, Settings, Volume2, VolumeX, Wrench } from 'lucide-react';
import { LANGUAGES, LanguageCode, getFrostcrestStrings } from '../game/i18n';
import { MAX_LEVEL, MODE_MAPS, ModeId, PlowHudSnapshot } from '../game/types';

interface TitleOverlayProps {
  hud: PlowHudSnapshot;
  onSelectLanguage: (lang: LanguageCode) => void;
  onSelectMode: (modeId: ModeId) => void;
  onSelectLevel: (level: number) => void;
  onStartShift: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hud,
  onSelectLanguage,
  onSelectMode,
  onSelectLevel,
  onStartShift,
  onOpenGarage,
  onOpenSettings,
  onToggleMute,
}) => {
  const s = getFrostcrestStrings(hud.language);
  const unlockedMax = hud.save.unlockedLevels?.[hud.modeId] ?? hud.unlockedLevel ?? 1;
  const selectedLevel = hud.save.selectedLevels?.[hud.modeId] ?? hud.level ?? 1;

  return (
    <div translate="no" className="notranslate absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-6">
      {/* Top Bar: Brand + Coins + Language Selector + Mute + Settings */}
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

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 sm:p-2.5 rounded-xl bg-[#09111d]/92 border border-white/12 text-slate-200 hover:bg-slate-800 transition-colors shadow-xl"
            title={s.soundLabel}
          >
            {hud.muted ? (
              <VolumeX key="title-muted" className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 key="title-unmuted" className="w-4 h-4 text-sky-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 sm:p-2.5 rounded-xl bg-[#09111d]/92 border border-white/12 text-slate-200 hover:bg-slate-800 transition-colors shadow-xl"
            title={s.settingsBtn}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Dock: 6 Clearing Modes, Level Selector (1..100) & Action Buttons */}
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
              const modeUnlocked = hud.save.unlockedLevels?.[mode.id] ?? 1;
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
                      {`${modeUnlocked}/${MAX_LEVEL}`}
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

          {/* Level Selector Row (1 .. unlockedMax) */}
          <div className="mt-2 sm:mt-2.5 bg-slate-900/85 border border-white/10 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] sm:text-xs font-semibold text-sky-300 uppercase tracking-wider">
                <span>{s.levelSelectHeading}</span>
              </span>
              <span className="font-mono-num text-[11px] sm:text-xs text-slate-400">
                <span>{s.unlockedMaxLabel(unlockedMax, MAX_LEVEL)}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedLevel <= 1}
                onClick={() => onSelectLevel(Math.max(1, selectedLevel - 1))}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-white border border-white/10 flex items-center justify-center transition-colors"
                aria-label="Previous Level"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="min-w-[104px] text-center font-mono-num text-xs sm:text-sm font-bold text-white bg-slate-950/90 border border-sky-400/35 rounded-lg px-2.5 py-1.5">
                <span>{s.levelShort(selectedLevel, MAX_LEVEL)}</span>
              </div>

              <button
                type="button"
                disabled={selectedLevel >= unlockedMax}
                onClick={() => onSelectLevel(Math.min(unlockedMax, selectedLevel + 1))}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-white border border-white/10 flex items-center justify-center transition-colors"
                aria-label="Next Level"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div key="jump-latest-slot">
                {selectedLevel < unlockedMax ? (
                  <button
                    type="button"
                    onClick={() => onSelectLevel(unlockedMax)}
                    className="px-2 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-[11px] font-bold text-sky-200 transition-colors"
                  >
                    <span>{`${unlockedMax}`}</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-2.5 sm:mt-3 flex flex-row items-center gap-2">
            <button
              type="button"
              onClick={onStartShift}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display font-bold text-sm sm:text-lg py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl shadow-lg transition-colors"
            >
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
              <span>{`${s.startShiftBtn} · ${s.levelShort(selectedLevel, MAX_LEVEL)}`}</span>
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
