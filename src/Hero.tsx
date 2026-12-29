import { useEffect, useRef, useState, type PointerEvent } from "react";
import { studio } from "./data";
import gsap from "gsap";
import { travel } from "./path";

export function Hero({
  enter,
  paused,
}: {
  enter: () => void;
  paused: boolean;
}) {
  const film = useRef<HTMLVideoElement>(null);
  const loader = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const [ready, setReady] = useState(false);
  const gesture = useRef<number[][]>([]);
  useEffect(() => {
    const video = film.current!,
      screen = loader.current!,
      count = screen.querySelector("span")!;
    const poster = new Image();
    poster.src = video.poster;
    let ended = false;
    const counter = { n: 0 };
    const update = () => {
      count.textContent = String(Math.floor(counter.n)).padStart(3, "0");
    };
    const finish = () => {
      if (ended) return;
      ended = true;
      gsap.to(counter, {
        n: 100,
        duration: paused ? 0 : 0.38,
        overwrite: true,
        onUpdate: update,
        onComplete: () => {
          setReady(true);
          gsap.to(screen, {
            yPercent: -101,
            duration: paused ? 0 : 0.78,
            ease: "power3.inOut",
          });
        },
      });
    };
    gsap.to(counter, { n: 95, duration: 1.9, onUpdate: update });
    if (paused) {
      poster.onload = finish;
      video.addEventListener("loadedmetadata", finish);
      if (poster.complete || video.readyState) finish();
    } else if (travel.ready) finish();
    else window.addEventListener("worldready", finish);
    const timer = setTimeout(finish, 6500);
    return () => {
      ended = true;
      clearTimeout(timer);
      gsap.killTweensOf([counter, screen]);
      video.removeEventListener("loadedmetadata", finish);
      window.removeEventListener("worldready", finish);
    };
  }, []);
  useEffect(() => {
    const video = film.current!;
    if (!paused) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || paused) video.pause();
      else video.play().catch(() => {});
    });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [paused]);
  function move(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget,
      b = svg.getBoundingClientRect();
    const x = e.clientX - b.left,
      y = e.clientY - b.top;
    if (!paused)
      gsap.to(".camera", {
        x: (x / b.width - 0.5) * -26,
        y: (y / b.height - 0.5) * -20,
        duration: 0.9,
        overwrite: "auto",
      });
    if (!svg.hasPointerCapture(e.pointerId)) return;
    const p = gesture.current;
    p.push([x, y]);
    trail.current!.setAttribute("d", "M" + p.join(" L"));
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    const p = gesture.current;
    if (!p.length) return;
    const b = e.currentTarget.getBoundingClientRect();
    const angles = new Set(
      p.map(([x, y]) =>
        Math.floor(
          (6 * Math.atan2(y - b.height / 2, x - b.width / 2)) / Math.PI,
        ),
      ),
    );
    gsap.to(trail.current, { opacity: 0, duration: 0.35 });
    const swipe =
      e.pointerType === "touch" && p[0][1] - p[p.length - 1][1] > 66;
    if (swipe || (angles.size >= 10 && p.length > 10)) enter();
    gesture.current = [];
  }
  return (
    <section id="s0" className="hero">
      <div className="stage">
        <div className="zoom">
          <div className="camera">
            <video
              ref={film}
              src="/media/hero-loop.mp4"
              poster="/media/hero-poster.webp"
              muted
              playsInline
              loop
              preload="metadata"
              aria-hidden
            />
          </div>
        </div>
        <div className="shade" />
        <div className="portal" aria-hidden>
          {!paused && <span className="orbit-prompt">Draw an orbit</span>}
          <div className="orbit">
            <i />
          </div>
          <svg
            onPointerDown={(e) => {
              gesture.current = [];
              e.currentTarget.setPointerCapture(e.pointerId);
              gsap.set(trail.current, { opacity: 1 });
              move(e);
            }}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={() => {
              gesture.current = [];
              trail.current?.removeAttribute("d");
            }}
          >
            <path ref={trail} stroke="white" strokeWidth="2" fill="none" />
          </svg>
        </div>
        <div className="title">
          <h1>
            <span>
              <b>A</b>evion
            </span>{" "}
            <em>Studio</em>
          </h1>
          <p className="micro">Technology & AI studio</p>
        </div>
        <div className="controls micro">
          <button onClick={enter}>
            <span className="arrow">↓</span> Scroll to explore
          </button>
          <button onClick={enter}>
            <span className="trace">◌</span> Draw an orbit
          </button>
        </div>
      </div>
      <div className="loader" ref={loader} aria-hidden={ready}>
        <span>000</span>
        <img src={studio.mark} alt="" />
      </div>
    </section>
  );
}
