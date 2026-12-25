import React from 'react';
import { CareerStats, getDriverRank } from '../game/types';

interface TitleOverlayProps {
  highestShift: number;
  coins: number;
  stats: CareerStats;
  onStart: () => void;
  onOpenShop: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  highestShift,
  coins,
  stats,
  onStart,
  onOpenShop,
}) => {
  const rank = getDriverRank(stats);

  return (
    <div className="absolute inset-0 z-20 flex items-center pointer-events-none">
      {/* Calm left-side atmospheric scrim so 3D village remains alive on the right */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0e1726]/90 via-[#0e1726]/55 to-transparent" />

      <div className="relative z-10 max-w-xl px-6 sm:px-14 py-8 flex flex-col items-start gap-5 sm:gap-6 pointer-events-auto">
        {/* Bespoke inline SVG Title Lockup */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          <svg
            width="54"
            height="54"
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
            <p className="text-xs font-medium tracking-wider text-amber-300/90">
              Frostcrest Mountain Village · {rank.title}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-none mt-1">
              Frostcrest Plow
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-lg text-slate-200/90 leading-relaxed max-w-md">
          Carve fresh morning powder across alpine streets, chain sideways drift combos, grab Cryo Overdrive crates, and unlock 14 snowplow rigs.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="px-7 py-3.5 min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 text-slate-950 font-display font-bold text-base tracking-tight transition-transform duration-150 cursor-pointer whitespace-nowrap"
          >
            {highestShift > 1 ? `Start Shift ${highestShift}` : 'Start Morning Shift'}
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="px-5 py-3.5 min-h-[48px] rounded-xl bg-[#1a2638] hover:bg-[#233249] border border-white/15 text-slate-100 font-semibold text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            Garage Shop · ${coins.toLocaleString()}
          </button>
        </div>

        {/* Single flat control-hint line */}
        <p className="text-xs sm:text-sm text-slate-300/80 font-mono-num pt-1 hidden sm:block">
          WASD / Arrows Drive · Space Drift · Shift Boost · H Horn · B Shop · Esc Pause
        </p>
        <p className="text-xs text-slate-300/80 pt-1 sm:hidden">
          Hold Gas + Steer to drive · Tap Pause or Shop at top-right anytime
        </p>
      </div>
    </div>
  );
};
