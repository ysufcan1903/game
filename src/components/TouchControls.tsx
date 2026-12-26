import React, { useRef, useState } from 'react';
import { Flame, RotateCcw, Wind } from 'lucide-react';
import { TouchInputState } from '../game/FrostcrestEngine';
import { LanguageCode, getFrostcrestStrings } from '../game/i18n';

interface TouchControlsProps {
  language: LanguageCode;
  onTouchInput: (input: Partial<TouchInputState>) => void;
}

const MAX_STICK_RADIUS = 38;

export const TouchControls: React.FC<TouchControlsProps> = ({ language, onTouchInput }) => {
  const s = getFrostcrestStrings(language);
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickThrottleRef = useRef(0);
  const stickReverseRef = useRef(0);
  const pedalThrottleRef = useRef(0);
  const pedalReverseRef = useRef(0);

  const syncThrottleReverse = () => {
    onTouchInput({
      throttle: Math.max(stickThrottleRef.current, pedalThrottleRef.current),
      reverse: Math.max(stickReverseRef.current, pedalReverseRef.current),
    });
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joystickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_STICK_RADIUS) {
      const scale = MAX_STICK_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset({ x: dx, y: dy });

    const normX = dx / MAX_STICK_RADIUS;
    const normY = dy / MAX_STICK_RADIUS;
    const steer = Math.abs(normX) < 0.08 ? 0 : Math.max(-1, Math.min(1, normX));

    // Pushing joystick up/down also applies smooth throttle/reverse if desired
    stickThrottleRef.current = normY < -0.25 ? Math.min(1, (-normY - 0.25) / 0.65) : 0;
    stickReverseRef.current = normY > 0.35 ? Math.min(1, (normY - 0.35) / 0.55) : 0;

    onTouchInput({ steer });
    syncThrottleReverse();
  };

  const resetJoystick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    stickThrottleRef.current = 0;
    stickReverseRef.current = 0;
    onTouchInput({ steer: 0 });
    syncThrottleReverse();
  };

  return (
    <div
      translate="no"
      className="notranslate flex lg:hidden [@media(pointer:coarse)]:flex absolute inset-x-0 bottom-0 z-20 pointer-events-none items-end justify-between px-3 pb-3 gap-2"
    >
      {/* Bottom-Left: Virtual Analog Driving Joystick */}
      <div
        ref={joystickRef}
        onPointerDown={(e) => {
          e.preventDefault();
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current === e.pointerId) {
            updateJoystick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activePointerId.current === e.pointerId) resetJoystick();
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current === e.pointerId) resetJoystick();
        }}
        className="pointer-events-auto select-none touch-none relative w-28 h-28 rounded-full bg-[#09111d]/88 border-2 border-white/20 shadow-2xl flex items-center justify-center"
      >
        {/* Directional guide ticks */}
        <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-sky-400/50 pointer-events-none" />
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-slate-400/40 pointer-events-none" />
        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-sky-400/50 pointer-events-none" />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-sky-400/50 pointer-events-none" />

        {/* Movable analog thumb stick */}
        <div
          className="w-12 h-12 rounded-full bg-sky-500/90 border-2 border-white/75 shadow-lg pointer-events-none flex items-center justify-center"
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        >
          <div className="w-4 h-4 rounded-full bg-white/80" />
        </div>
      </div>

      {/* Bottom-Right: Drift, Turbo, Reverse & Gas Pedals */}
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
          onPointerDown={() => {
            pedalReverseRef.current = 1;
            syncThrottleReverse();
          }}
          onPointerUp={() => {
            pedalReverseRef.current = 0;
            syncThrottleReverse();
          }}
          onPointerCancel={() => {
            pedalReverseRef.current = 0;
            syncThrottleReverse();
          }}
          className="h-12 px-3 rounded-xl bg-[#09111d]/92 border border-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 active:bg-white/20"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{s.reverseBtn}</span>
        </button>

        <button
          type="button"
          onPointerDown={() => {
            pedalThrottleRef.current = 1;
            syncThrottleReverse();
          }}
          onPointerUp={() => {
            pedalThrottleRef.current = 0;
            syncThrottleReverse();
          }}
          onPointerCancel={() => {
            pedalThrottleRef.current = 0;
            syncThrottleReverse();
          }}
          className="h-12 px-4 rounded-xl bg-sky-500 text-slate-950 text-xs font-extrabold flex items-center justify-center active:bg-sky-400 shadow-lg"
        >
          <span>{s.gasBtn}</span>
        </button>
      </div>
    </div>
  );
};
