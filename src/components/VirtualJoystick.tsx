import { useRef, useState } from 'react';
import { Hand } from 'lucide-react';

interface VirtualJoystickProps {
  onVectorChange: (x: number, y: number) => void;
  onAction: () => void;
  actionLabel: string;
}

export function VirtualJoystick({
  onVectorChange,
  onAction,
  actionLabel,
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onVectorChange(dx / maxR, dy / maxR);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onVectorChange(0, 0);
  };

  return (
    <>
      {/* Left Thumbstick */}
      <div
        ref={baseRef}
        className="fixed left-5 bottom-24 z-20 w-28 h-28 rounded-full bg-walnut-900/80 border-2 border-parchment-300/30 touch-none select-none flex items-center justify-center pointer-events-auto"
        aria-label="Touch movement pad"
        role="application"
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateFromPointer(e.clientX, e.clientY);
          }
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
      >
        <div
          className="w-12 h-12 rounded-full bg-amber-glow/90 border-2 border-parchment-50 shadow-md"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Action Button */}
      <button
        type="button"
        onClick={onAction}
        aria-label={actionLabel}
        className="fixed right-5 bottom-24 z-20 min-h-[68px] min-w-[68px] px-4 rounded-full bg-amber-glow text-walnut-950 font-bold text-sm border-2 border-parchment-50 shadow-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform pointer-events-auto"
      >
        <Hand className="w-5 h-5" />
        <span className="text-[11px] leading-none">Act</span>
      </button>
    </>
  );
}
