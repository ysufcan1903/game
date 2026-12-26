import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Flame, RotateCcw, Wind } from 'lucide-react';
import { TouchInputState } from '../game/FrostcrestEngine';
import { LanguageCode, getFrostcrestStrings } from '../game/i18n';

interface TouchControlsProps {
  language: LanguageCode;
  onTouchInput: (input: Partial<TouchInputState>) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ language, onTouchInput }) => {
  const s = getFrostcrestStrings(language);
  const steerTrackRef = useRef<HTMLDivElement | null>(null);

  const handleSteerPointer = (clientX: number) => {
    const el = steerTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    onTouchInput({ steer: Math.max(-1, Math.min(1, norm)) });
  };

  return (
    <div translate="no" className="notranslate md:hidden absolute inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between px-3 pb-3 gap-2">
      {/* Left: Smooth Steering Pad */}
      <div
        ref={steerTrackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handleSteerPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) handleSteerPointer(e.clientX);
        }}
        onPointerUp={() => onTouchInput({ steer: 0 })}
        onPointerCancel={() => onTouchInput({ steer: 0 })}
        className="pointer-events-auto select-none touch-none w-40 h-16 bg-[#09111d]/92 border border-white/15 rounded-2xl flex items-center justify-between px-4 text-slate-200 shadow-xl active:border-sky-400"
      >
        <ArrowLeft className="w-6 h-6 text-sky-300" />
        <div className="w-2 h-8 rounded-full bg-white/20" />
        <ArrowRight className="w-6 h-6 text-sky-300" />
      </div>

      {/* Right: Gas, Reverse, Drift, Turbo */}
      <div className="pointer-events-auto select-none touch-none grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onPointerDown={() => onTouchInput({ drift: true })}
          onPointerUp={() => onTouchInput({ drift: false })}
          onPointerCancel={() => onTouchInput({ drift: false })}
          className="h-11 px-3 rounded-xl bg-[#09111d]/92 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1 active:bg-amber-500/30"
        >
          <Wind className="w-3.5 h-3.5" />
          <span>{s.driftBtn}</span>
        </button>

        <button
          type="button"
          onPointerDown={() => onTouchInput({ nitro: true })}
          onPointerUp={() => onTouchInput({ nitro: false })}
          onPointerCancel={() => onTouchInput({ nitro: false })}
          className="h-11 px-3 rounded-xl bg-[#09111d]/92 border border-sky-400/45 text-sky-300 text-xs font-bold flex items-center justify-center gap-1 active:bg-sky-500/30"
        >
          <Flame className="w-3.5 h-3.5" />
          <span>{s.nitroBtn}</span>
        </button>

        <button
          type="button"
          onPointerDown={() => onTouchInput({ reverse: 1 })}
          onPointerUp={() => onTouchInput({ reverse: 0 })}
          onPointerCancel={() => onTouchInput({ reverse: 0 })}
          className="h-12 px-3 rounded-xl bg-[#09111d]/92 border border-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 active:bg-white/20"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{s.reverseBtn}</span>
        </button>

        <button
          type="button"
          onPointerDown={() => onTouchInput({ throttle: 1 })}
          onPointerUp={() => onTouchInput({ throttle: 0 })}
          onPointerCancel={() => onTouchInput({ throttle: 0 })}
          className="h-12 px-4 rounded-xl bg-sky-500 text-slate-950 text-xs font-extrabold flex items-center justify-center active:bg-sky-400 shadow-lg"
        >
          <span>{s.gasBtn}</span>
        </button>
      </div>
    </div>
  );
};
