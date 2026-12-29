import { useEffect, useRef, useState, type ReactNode } from "react";

import { travel } from "./path";
export function FlightButton({
  onTravel,
  children,
  inspect,
  duration,
}: {
  onTravel: () => void;
  children: ReactNode;
  duration: number;
  inspect?: () => void;
}) {
  const timer = useRef<number | undefined>(undefined);
  const fired = useRef(false);
  const [holding, setHolding] = useState(false);

  const frame = useRef(0);
  function cancel() {
    if (timer.current === undefined) return;
    cancelAnimationFrame(frame.current);
    travel.charge = 0;
    window.dispatchEvent(new Event("releasecharge"));
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }
  function release() {
    cancel();
    window.clearTimeout(timer.current);
    setHolding(false);
  }

  useEffect(() => cancel, []);

  return (
    <button
      className={
        (inspect ? "hotspot" : "continue") + (holding ? " holding" : "")
      }
      style={{ "--hold": duration + "ms" } as React.CSSProperties}
      title={
        inspect
          ? "Tap to view project or hold to fly onward"
          : "Click or hold to fly to the next chapter"
      }
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        fired.current = false;
        travel.departure = -1;
        setHolding(true);
        travel.holdDuration = duration;
        window.dispatchEvent(new Event("charge"));
        const start = performance.now();
        function tick() {
          travel.charge = Math.min(1, (performance.now() - start) / duration);
          frame.current = requestAnimationFrame(tick);
        }
        tick();
        timer.current = window.setTimeout(() => {
          cancel();
          travel.departure = Math.round(travel.position);
          travel.departureTime = performance.now();
          fired.current = true;
          setHolding(false);
          onTravel();
        }, duration);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onClick={(event) => {
        if (event.detail === 0 || !fired.current) (inspect ?? onTravel)();
        fired.current = false;
      }}
    >
      {children}
    </button>
  );
}
