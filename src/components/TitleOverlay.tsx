import React from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGES, LanguageCode, getStrings } from '../game/i18n';
import { CareerStats, MAPS, MapId, getDriverRank } from '../game/types';

interface TitleOverlayProps {
  highestShift: number;
  coins: number;
  selectedMap: MapId;
  language: LanguageCode;
  stats: CareerStats;
  onStart: () => void;
  onOpenShop: () => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectLanguage: (lang: LanguageCode) => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  highestShift,
  coins,
  selectedMap,
  language,
  stats,
  onStart,
  onOpenShop,
  onSelectMap,
  onSelectLanguage,
}) => {
  const s = getStrings(language);
  const rank = getDriverRank(stats);
  const activeModeText = s.modes[selectedMap];

  return (
    <div className="absolute inset-0 z-20 flex items-center pointer-events-none overflow-y-auto">
      <div className="absolute inset-0 bg-gradient-to-r from-[#0e1726]/92 via-[#0e1726]/65 to-[#0e1726]/20" />

      <div className="relative z-10 w-full max-w-2xl px-4 sm:px-12 py-5 sm:py-8 flex flex-col items-start gap-3.5 sm:gap-5 pointer-events-auto my-auto">
        {/* Top bar: Language Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#0d1624]/85 border border-white/15 rounded-xl px-2.5 py-1.5">
          <Globe className="w-3.5 h-3.5 text-sky-300 mr-0.5" />
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => onSelectLanguage(lang.code)}
              title={lang.label}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                language === lang.code
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {lang.short}
            </button>
          ))}
        </div>

        {/* Title Header */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          <svg
            width="50"
            height="50"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="64" height="64" rx="14" fill="#1b2a40" stroke="#f59e0b" strokeWidth="2.5" />
            <path d="M12 42L24 22L33 34L43 19L54 42H12Z" fill="#dce9f7" fillOpacity="0.24" />
            <path d="M17 44H42V32H25L17 44Z" fill="#d6342c" />
            <path d="M26 32H40V25H29L26 32Z" fill="#f1f6fc" />
            <path d="M10 46L17 34H22L15 48H10V46Z" fill="#f59e0b" />
            <circle cx="24" cy="47" r="4.5" fill="#161d26" stroke="#cbd5e1" strokeWidth="2" />
            <circle cx="38" cy="47" r="4.5" fill="#161d26" stroke="#cbd5e1" strokeWidth="2" />
          </svg>
          <div>
            <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-amber-300/95">
              {activeModeText?.name} · {activeModeText?.debris} · {rank.title}
            </p>
            <h1 className="font-display text-2xl sm:text-5xl font-extrabold tracking-tight text-white leading-none mt-1">
              {s.gameTitle}
            </h1>
          </div>
        </div>

        <p className="text-xs sm:text-base text-slate-200/90 leading-relaxed max-w-xl">
          {s.titleSubtitle}
        </p>

        {/* 6-Mode Direct Selector Grid */}
        <div className="w-full">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
            {s.selectMode}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MAPS.map((m) => {
              const modeCopy = s.modes[m.id];
              const isActive = selectedMap === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMap(m.id)}
                  className={`rounded-xl px-3 py-2 text-left border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#20334d] border-amber-400 text-white'
                      : 'bg-[#121e2e]/90 border-white/12 text-slate-200 hover:bg-[#1a2b40]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className="inline-block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: m.badgeColor }}
                    />
                    <span className="text-[10px] font-mono-num font-bold text-emerald-300 ml-auto">
                      {s.payMultLabel(m.payoutBonusMult.toFixed(2))}
                    </span>
                  </div>
                  <div className="font-display font-bold text-xs sm:text-sm text-white truncate mt-1">
                    {modeCopy?.name ?? m.name}
                  </div>
                  <div className="text-[10px] text-sky-300 truncate">
                    {modeCopy?.debris ?? m.debrisName}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="px-6 py-3.5 min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 text-slate-950 font-display font-bold text-sm sm:text-base tracking-tight transition-transform duration-150 cursor-pointer whitespace-nowrap"
          >
            {highestShift > 1 ? s.startShift(highestShift) : s.startFirstShift}
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="px-4 py-3.5 min-h-[48px] rounded-xl bg-[#1a2638] hover:bg-[#233249] border border-white/15 text-slate-100 font-semibold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            {s.garageAndMods} · ${coins.toLocaleString()}
          </button>
        </div>

        <p className="text-xs text-slate-300/80 font-mono-num hidden sm:block">
          {s.pcHint}
        </p>
        <p className="text-[11px] text-slate-300/80 sm:hidden">
          {s.mobileHint}
        </p>
      </div>
    </div>
  );
};
