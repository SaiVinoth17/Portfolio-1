import { useEffect, useRef, type ReactNode } from "react";
import { travel } from "./path";

export function FlightButton({
  onTravel,
  children,
  duration,
}: {
  onTravel: () => void;
  children: ReactNode;
  duration: number;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<number | string | null>(null);
  const frame = useRef(0);
  function cancel() {
    if (input.current === null) return;
    input.current = null;
    window.dispatchEvent(new Event("releasecharge"));
    cancelAnimationFrame(frame.current);
    travel.charge = 0;
    button.current?.style.setProperty("--charge", "0");
  }
  useEffect(() => {
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      cancel();
    };
  }, []);
  function start(id: number | string) {
    if (input.current !== null) return;
    input.current = id;
    const since = performance.now();
    travel.holdDuration = duration;
    window.dispatchEvent(new Event("charge"));
    const tick = () => {
      if (input.current === null) return;
      if (
        !button.current ||
        getComputedStyle(button.current).visibility !== "visible"
      ) {
        cancel();
        return;
      }
      const progress = Math.min(
        1,
        Math.max(0.0001, (performance.now() - since) / duration),
      );
      travel.charge = progress;
      button.current.style.setProperty("--charge", String(progress));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
      else {
        cancel();
        travel.departure = Math.round(travel.position);
        travel.departureTime = performance.now();
        onTravel();
      }
    };
    tick();
  }
  return (
    <button
      ref={button}
      className="hotspot"
      aria-label={
        "Hold for " +
        duration / 1000 +
        " seconds to continue. Use pointer, Space or Enter."
      }
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || input.current !== null) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        start(e.pointerId);
      }}
      onPointerUp={(e) => {
        if (input.current === e.pointerId) cancel();
      }}
      onPointerCancel={(e) => {
        if (input.current === e.pointerId) cancel();
      }}
      onLostPointerCapture={(e) => {
        if (input.current === e.pointerId) cancel();
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) start(e.key);
      }}
      onKeyUp={(e) => {
        if (input.current === e.key) cancel();
      }}
      onBlur={cancel}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" pathLength="1" />
      </svg>
      {children}
    </button>
  );
}
