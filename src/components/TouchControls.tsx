import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, RotateCcw, Wind } from 'lucide-react';
import { TouchInputState } from '../game/FrostcrestEngine';
import { LanguageCode, getFrostcrestStrings } from '../game/i18n';

interface TouchControlsProps {
  language: LanguageCode;
  nitroCharge: number;
  nitroActive: boolean;
  hyperTurboActive: boolean;
  autoGas: boolean;
  onTouchInput: (input: Partial<TouchInputState>) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  language,
  nitroCharge,
  nitroActive,
  hyperTurboActive,
  autoGas,
  onTouchInput,
}) => {
  const s = getFrostcrestStrings(language);
  const leftHeld = useRef(false);
  const rightHeld = useRef(false);
  const [activeBtn, setActiveBtn] = useState<{
    left: boolean;
    right: boolean;
    gas: boolean;
    rev: boolean;
    drift: boolean;
    turbo: boolean;
  }>({ left: false, right: false, gas: false, rev: false, drift: false, turbo: false });

  const syncSteer = () => {
    const steer = (rightHeld.current ? 1 : 0) - (leftHeld.current ? 1 : 0);
    onTouchInput({ steer });
  };

  return (
    <div
      translate="no"
      className="notranslate flex lg:hidden [@media(pointer:coarse)]:flex absolute inset-x-0 bottom-0 z-20 pointer-events-none items-end justify-between px-3 pb-3 gap-2"
    >
      {/* Bottom-Left: Large Left (◀) & Right (▶) Steering Buttons */}
      <div className="pointer-events-auto select-none touch-none flex items-center gap-2.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            leftHeld.current = true;
            setActiveBtn((prev) => ({ ...prev, left: true }));
            syncSteer();
          }}
          onPointerUp={() => {
            leftHeld.current = false;
            setActiveBtn((prev) => ({ ...prev, left: false }));
            syncSteer();
          }}
          onPointerCancel={() => {
            leftHeld.current = false;
            setActiveBtn((prev) => ({ ...prev, left: false }));
            syncSteer();
          }}
          className={`w-[74px] h-[74px] sm:w-20 sm:h-20 rounded-2xl border-2 flex items-center justify-center shadow-xl transition-colors ${
            activeBtn.left
              ? 'bg-sky-500 border-sky-300 text-slate-950'
              : 'bg-[#09111d]/90 border-white/20 text-sky-300'
          }`}
          aria-label="Left"
        >
          <ChevronLeft className="w-9 h-9 stroke-[2.75]" />
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            rightHeld.current = true;
            setActiveBtn((prev) => ({ ...prev, right: true }));
            syncSteer();
          }}
          onPointerUp={() => {
            rightHeld.current = false;
            setActiveBtn((prev) => ({ ...prev, right: false }));
            syncSteer();
          }}
          onPointerCancel={() => {
            rightHeld.current = false;
            setActiveBtn((prev) => ({ ...prev, right: false }));
            syncSteer();
          }}
          className={`w-[74px] h-[74px] sm:w-20 sm:h-20 rounded-2xl border-2 flex items-center justify-center shadow-xl transition-colors ${
            activeBtn.right
              ? 'bg-sky-500 border-sky-300 text-slate-950'
              : 'bg-[#09111d]/90 border-white/20 text-sky-300'
          }`}
          aria-label="Right"
        >
          <ChevronRight className="w-9 h-9 stroke-[2.75]" />
        </button>
      </div>

      {/* Bottom-Right: Drift + Turbo (with live fill bar) & Reverse + Large Gas */}
      <div className="pointer-events-auto select-none touch-none flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setActiveBtn((prev) => ({ ...prev, drift: true }));
              onTouchInput({ drift: true });
            }}
            onPointerUp={() => {
              setActiveBtn((prev) => ({ ...prev, drift: false }));
              onTouchInput({ drift: false });
            }}
            onPointerCancel={() => {
              setActiveBtn((prev) => ({ ...prev, drift: false }));
              onTouchInput({ drift: false });
            }}
            className={`h-11 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 shadow-lg ${
              activeBtn.drift
                ? 'bg-amber-500 border-amber-300 text-slate-950'
                : 'bg-[#09111d]/90 border-amber-400/45 text-amber-300'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>{s.driftBtn}</span>
          </button>

          {/* TURBO Button with Live Charge Bar */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setActiveBtn((prev) => ({ ...prev, turbo: true }));
              onTouchInput({ nitro: true });
            }}
            onPointerUp={() => {
              setActiveBtn((prev) => ({ ...prev, turbo: false }));
              onTouchInput({ nitro: false });
            }}
            onPointerCancel={() => {
              setActiveBtn((prev) => ({ ...prev, turbo: false }));
              onTouchInput({ nitro: false });
            }}
            className={`relative overflow-hidden h-11 min-w-[104px] px-3.5 rounded-xl border-2 text-xs font-extrabold flex flex-col items-center justify-center shadow-lg ${
              hyperTurboActive
                ? 'bg-amber-500/35 border-amber-300 text-amber-100'
                : nitroActive || activeBtn.turbo
                  ? 'bg-sky-500/35 border-sky-300 text-white'
                  : 'bg-[#09111d]/92 border-sky-400/50 text-sky-200'
            }`}
          >
            <div
              className={`absolute inset-y-0 left-0 transition-all duration-75 ${
                hyperTurboActive ? 'bg-amber-400/45' : 'bg-sky-400/35'
              }`}
              style={{ width: `${nitroCharge}%` }}
            />
            <div className="relative z-10 flex items-center gap-1 leading-none">
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>{s.nitroBtn}</span>
              <span className="font-mono-num text-[10px] opacity-90">{`${nitroCharge}%`}</span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setActiveBtn((prev) => ({ ...prev, rev: true }));
              onTouchInput({ reverse: 1 });
            }}
            onPointerUp={() => {
              setActiveBtn((prev) => ({ ...prev, rev: false }));
              onTouchInput({ reverse: 0 });
            }}
            onPointerCancel={() => {
              setActiveBtn((prev) => ({ ...prev, rev: false }));
              onTouchInput({ reverse: 0 });
            }}
            className={`h-14 w-16 sm:w-20 rounded-2xl border-2 text-xs font-bold flex flex-col items-center justify-center gap-0.5 shadow-xl ${
              activeBtn.rev
                ? 'bg-rose-500 border-rose-300 text-white'
                : 'bg-[#09111d]/90 border-white/20 text-slate-200'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{s.reverseBtn}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setActiveBtn((prev) => ({ ...prev, gas: true }));
              onTouchInput({ throttle: 1 });
            }}
            onPointerUp={() => {
              setActiveBtn((prev) => ({ ...prev, gas: false }));
              onTouchInput({ throttle: 0 });
            }}
            onPointerCancel={() => {
              setActiveBtn((prev) => ({ ...prev, gas: false }));
              onTouchInput({ throttle: 0 });
            }}
            className={`h-16 w-24 sm:w-28 rounded-2xl border-2 text-sm font-display font-extrabold flex items-center justify-center shadow-xl ${
              activeBtn.gas || autoGas
                ? 'bg-sky-400 border-white text-slate-950'
                : 'bg-sky-500 border-sky-300 text-slate-950'
            }`}
          >
            <span>{s.gasBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
