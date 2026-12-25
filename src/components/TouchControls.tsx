import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Zap, Sparkles } from 'lucide-react';
import { LanguageCode, getStrings } from '../game/i18n';

export interface TouchInputPayload {
  throttle?: number;
  steer?: number;
  handbrake?: boolean;
  boost?: boolean;
}

interface TouchControlsProps {
  onTouchChange: (input: TouchInputPayload) => void;
  boostCharge: number;
  overdriveActive?: boolean;
  language: LanguageCode;
}

type BtnKey = 'left' | 'right' | 'gas' | 'rev' | 'drift' | 'boost';

export const TouchControls: React.FC<TouchControlsProps> = ({
  onTouchChange,
  boostCharge,
  overdriveActive = false,
  language,
}) => {
  const s = getStrings(language);
  const activeMap = useRef<Map<BtnKey, Set<number>>>(new Map([
    ['left', new Set()],
    ['right', new Set()],
    ['gas', new Set()],
    ['rev', new Set()],
    ['drift', new Set()],
    ['boost', new Set()],
  ]));

  const [pressed, setPressed] = useState({
    left: false,
    right: false,
    gas: false,
    rev: false,
    drift: false,
    boost: false,
  });

  const syncInputs = () => {
    const m = activeMap.current;
    const left = (m.get('left')?.size ?? 0) > 0;
    const right = (m.get('right')?.size ?? 0) > 0;
    const gas = (m.get('gas')?.size ?? 0) > 0;
    const rev = (m.get('rev')?.size ?? 0) > 0;
    const drift = (m.get('drift')?.size ?? 0) > 0;
    const boost = (m.get('boost')?.size ?? 0) > 0;

    setPressed({ left, right, gas, rev, drift, boost });
    onTouchChange({
      steer: (left ? 1 : 0) - (right ? 1 : 0),
      throttle: (gas ? 1 : 0) - (rev ? 1 : 0),
      handbrake: drift,
      boost,
    });
  };

  useEffect(() => {
    const releasePointer = (e: PointerEvent) => {
      let changed = false;
      activeMap.current.forEach((set) => {
        if (set.delete(e.pointerId)) changed = true;
      });
      if (changed) syncInputs();
    };
    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', releasePointer);
    return () => {
      window.removeEventListener('pointerup', releasePointer);
      window.removeEventListener('pointercancel', releasePointer);
    };
  });

  const bindBtn = (key: BtnKey) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      activeMap.current.get(key)?.add(e.pointerId);
      syncInputs();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore on browsers/WebViews where pointer capture is unsupported
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      activeMap.current.get(key)?.delete(e.pointerId);
      syncInputs();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      activeMap.current.get(key)?.delete(e.pointerId);
      syncInputs();
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      activeMap.current.get(key)?.delete(e.pointerId);
      syncInputs();
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between px-4 sm:px-7 pb-5 sm:pb-7"
      style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
    >
      {/* Left Thumb: Steering Pad */}
      <div className="flex items-center gap-3 pointer-events-auto touch-none select-none">
        <button
          type="button"
          aria-label="Steer Left"
          {...bindBtn('left')}
          className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl border flex items-center justify-center transition-transform duration-75 touch-none select-none ${
            pressed.left
              ? 'bg-amber-500 border-amber-300 text-slate-950 scale-95'
              : 'bg-[#111a27]/88 border-white/20 text-white'
          }`}
        >
          <ChevronLeft className="w-8 h-8" />
        </button>

        <button
          type="button"
          aria-label="Steer Right"
          {...bindBtn('right')}
          className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl border flex items-center justify-center transition-transform duration-75 touch-none select-none ${
            pressed.right
              ? 'bg-amber-500 border-amber-300 text-slate-950 scale-95'
              : 'bg-[#111a27]/88 border-white/20 text-white'
          }`}
        >
          <ChevronRight className="w-8 h-8" />
        </button>
      </div>

      {/* Right Thumb: Drift, Boost, Reverse & Gas */}
      <div className="flex items-end gap-2.5 pointer-events-auto touch-none select-none">
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            aria-label="Turbo Boost"
            {...bindBtn('boost')}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-transform duration-75 touch-none select-none ${
              pressed.boost || overdriveActive
                ? 'bg-sky-400 border-sky-200 text-slate-950 scale-95'
                : boostCharge > 10
                ? 'bg-[#111a27]/88 border-sky-400/50 text-sky-300'
                : 'bg-[#111a27]/70 border-white/10 text-slate-500'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span>{s.boostBtn}</span>
          </button>

          <button
            type="button"
            aria-label="Reverse or Brake"
            {...bindBtn('rev')}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex flex-col items-center justify-center text-[10px] font-semibold transition-transform duration-75 touch-none select-none ${
              pressed.rev
                ? 'bg-rose-500 border-rose-300 text-white scale-95'
                : 'bg-[#111a27]/88 border-white/20 text-slate-200'
            }`}
          >
            <ChevronDown className="w-6 h-6" />
            <span>{s.revBtn}</span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            aria-label="Handbrake Drift"
            {...bindBtn('drift')}
            className={`w-16 h-14 sm:w-[70px] sm:h-16 rounded-2xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-transform duration-75 touch-none select-none ${
              pressed.drift
                ? 'bg-amber-400 border-amber-200 text-slate-950 scale-95'
                : 'bg-[#111a27]/88 border-amber-400/50 text-amber-300'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{s.driftBtn}</span>
          </button>

          <button
            type="button"
            aria-label="Accelerate"
            {...bindBtn('gas')}
            className={`w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-2xl border flex flex-col items-center justify-center text-xs font-bold transition-transform duration-75 touch-none select-none ${
              pressed.gas
                ? 'bg-emerald-400 border-emerald-200 text-slate-950 scale-95'
                : 'bg-amber-500 border-amber-300 text-slate-950'
            }`}
          >
            <ChevronUp className="w-7 h-7" />
            <span>{s.gasBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
