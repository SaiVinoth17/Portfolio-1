import { labels, readMode, storageKey, type Mode } from "./quality";
import { FlightButton } from "./FlightButton";
import { createRoot } from "react-dom/client";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import "lenis/dist/lenis.css";
import { direct } from "./path";
import { useSound } from "./sound";
import { buildings, projects, labs, contact } from "./companies";
import "./zero.css";
gsap.registerPlugin(ScrollTrigger);
const World = lazy(() => import("./World"));
const AevionAI = lazy(() => import("./AevionAI"));
function ProjectDetails({ project }: { project: (typeof buildings)[number] }) {
  if ("concept" in project) {
    return (
      <div className="lab-detail">
        <p className="lab-status">AEVION LABS · Proposed concept</p>
        <h2>{project.name}</h2>
        <p>{project.concept}</p>
        <p className="lab-question">{project.question}</p>
        <h3>Planned capabilities</h3>
        <ul>
          {project.plans.map((plan) => <li key={plan}>{plan}</li>)}
        </ul>
      </div>
    );
  }
  const { name, screenshot, description, tools, live, source } = project;
  return (
    <>
      {screenshot && (
        <img
          className="project-shot"
          src={`/projects/${screenshot}.webp`}
          alt={name + " interface"}
          loading="lazy"
        />
      )}
      <div>
        <h2>{name}</h2>
        {description && <p>{description}</p>}
        {tools && <p className="stack">{tools.join(" · ")}</p>}
        {live && <a href={live} target="_blank" rel="noopener noreferrer">Visit live site ↗</a>}
        {source && <a href={source} target="_blank" rel="noopener noreferrer">View source ↗</a>}
        <a href={contact + "?subject=" + encodeURIComponent(name)}>Let's Collaborate</a>
      </div>
    </>
  );
}
const webgl = !!document.createElement("canvas").getContext("webgl2");
const captions = [
  "Draw an orbit",
  "You believed good design would make websites successful.",
  "That's superficial.",
  "You see the design. You expect the experience. But someone must use it.",
  "Introducing... Aevion.",
  "AEVION WORLD",
];
// Start the two largest opening textures alongside the lazy renderer chunk.
if (webgl && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (const file of ["frost.webp", "frost_normal.webp"]) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.crossOrigin = "anonymous";
    link.href = "/reference/assets/textures/" + file;
    document.head.append(link);
  }
}
function App() {
  const [immersive, enable] = useState(
    webgl && !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [active, setActive] = useState(0);
  const { muted, mute } = useSound(immersive);
  const [panel, open] = useState(-2);
  const [graphics, setGraphics] = useState(readMode);
  const [remaining, setRemaining] = useState(99);
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const [cityVisible, setCityVisible] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMounted, setAiMounted] = useState(false);
  const [found, find] = useState<number[]>([]);
  const scroll = useRef<ReturnType<typeof direct> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const aiButtonRef = useRef<HTMLButtonElement>(null);
  const aiOpenRef = useRef(false);
  const project = buildings[panel];
  const points = useRef<number[][]>([]);
  aiOpenRef.current = aiOpen;
  useEffect(() => {
    const loaded = () => setReady(true);
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        if (aiOpenRef.current) {
          setAiOpen(false);
          aiButtonRef.current?.focus({ preventScroll: true });
        }
      }
    };
    window.addEventListener("worldready", loaded);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("worldready", loaded);
      window.removeEventListener("keydown", close);
    };
  }, []);
  useEffect(() => {
    if (project) {
      setAiOpen(false);
      if (!dialog.current?.open) dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
      scroll.current?.stop();
    } else {
      dialog.current?.close();
      scroll.current?.start();
    }
  }, [project]);
  useLayoutEffect(() => {
    if (!immersive) return;
    const controls = direct(
      setActive,
      () => !!dialog.current?.open || aiOpenRef.current,
      (visible) => {
        setCityVisible(visible);
        if (!visible) {
          setMenu(false);
          setAiOpen(false);
          const focused = document.activeElement;
          if (focused instanceof HTMLElement && focused.closest(".join")) {
            focused.blur();
          }
        }
      },
    );
    scroll.current = controls;
    return () => {
      controls.dispose();
      scroll.current = null;
    };
  }, [immersive]);

  function begin() {
    if (ready) scroll.current?.begin();
  }
  function finishStroke() {
    const stroke = points.current;
    if (stroke.length < 10) return;
    const x = stroke.reduce((a, b) => a + b[0], 0) / stroke.length;
    const y = stroke.reduce((a, b) => a + b[1], 0) / stroke.length;
    let angle = 0;
    const radii = stroke.map(([a, b], i) => {
      if (i) {
        const [c, d] = stroke[i - 1];
        angle += Math.atan2(
          (c - x) * (b - y) - (d - y) * (a - x),
          (c - x) * (a - x) + (d - y) * (b - y),
        );
      }
      return Math.hypot(a - x, b - y);
    });
    const radius = radii.reduce((a, b) => a + b) / stroke.length;
    const spread = Math.sqrt(
      radii.reduce((a, b) => a + (b - radius) ** 2, 0) / stroke.length,
    );
    const last = stroke[stroke.length - 1];
    if (
      Math.abs(angle) > 5.76 &&
      spread < radius * 0.35 &&
      Math.hypot(last[0] - stroke[0][0], last[1] - stroke[0][1]) < radius
    )
      begin();
    points.current = [];
  }
  if (!immersive)
    return (
      <main className="reader">
        <h1>AEVION WORLD</h1>
        {webgl && (
          <button
            onClick={() => {
              window.scrollTo(0, 0);
              enable(true);
            }}
          >
            Play
          </button>
        )}
        {captions.slice(1).map((t) => (
          <h2 key={t}>{t}</h2>
        ))}
        {projects.map((item) => (
          <article key={item.name}>
            <ProjectDetails project={item} />
          </article>
        ))}
        <h2>AEVION LABS</h2>
        {labs.map((item) => (
          <article key={item.name}>
            <ProjectDetails project={item} />
          </article>
        ))}
      </main>
    );
  return (
    <main
      className={"journey era-" + active + (ready ? " ready" : "")}
      onClick={() => {
        setMenu(false);
        setAiOpen(false);
      }}
    >
      <Suspense fallback={null}>
        <World fail={() => {
          setReady(false);
          setRemaining(99);
          setCityVisible(false);
          setMenu(false);
          setAiOpen(false);
          open(-2);
          enable(false);
        }} onProgress={setRemaining} />
      </Suspense>
      <section className="hero" aria-label="Draw an orbit">
        <div
          className="portal"
          onPointerDown={(e) => {
            points.current = [[e.clientX, e.clientY]];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              points.current.push([e.clientX, e.clientY]);
          }}
          onPointerUp={finishStroke}
          onPointerCancel={() => (points.current = [])}
        >
          <button
            disabled={!ready}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={begin}
          >
            {ready ? "DRAW AN ORBIT" : <span aria-label="Loading">{remaining}</span>}
          </button>
        </div>
      </section>
      {captions.slice(1, 5).map((title, i) => (
        <section key={title} aria-label={title} className="screen">
          {(i === 0 || i === 2) && (
            <FlightButton
              duration={i === 0 ? 3000 : 1500}
              onTravel={() => scroll.current?.completeHold(i + 1)}
            >
              TAP
              <br />
              HOLD
            </FlightButton>
          )}
        </section>
      ))}
      <footer className="screen finale">
        <button
          aria-label="Pan city map. Drag to move or click to recenter"
          className="stick"
          data-lenis-prevent
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            const el = e.currentTarget;
            if (!el.hasPointerCapture(e.pointerId)) return;
            const b = el.getBoundingClientRect(),
              x = e.clientX - b.left - b.width / 2,
              y = e.clientY - b.top - b.height / 2;
            const k = Math.max(22, Math.hypot(x, y));
            el.style.setProperty("--x", (x / k) * 22 + "px");
            el.style.setProperty("--y", (y / k) * 22 + "px");
            window.dispatchEvent(
              new CustomEvent("citystick", { detail: [x / k, -y / k] }),
            );
          }}
          onLostPointerCapture={(e) => {
            e.currentTarget.style.removeProperty("--x");
            e.currentTarget.style.removeProperty("--y");
            window.dispatchEvent(
              new CustomEvent("citystick", { detail: [0, 0] }),
            );
          }}
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            if (
              !e.detail ||
              Math.hypot(
                e.clientX - b.left - b.width / 2,
                e.clientY - b.top - b.height / 2,
              ) < 7
            )
              window.dispatchEvent(new Event("cityreset"));
          }}
        />
        <div className="city-pins">
          {buildings.map((project, i) => (
            <button
              key={project.name}
              className={"concept" in project ? "map-point lab-point" : "map-point"}
              aria-label={"concept" in project
                ? "Aevion Labs · Proposed concept · " + project.name
                : "Explore " + project.name}
              onClick={() => open(i)}
            >
              <span>
                {project.name}
                {"concept" in project && <small>Proposed concept</small>}
              </span>
            </button>
          ))}
          <div className="lab-district">AEVION LABS <small>Upcoming concepts</small></div>
        </div>
        <div className="city-tools">
          {[1, -1].map((dir) => (
            <button
              key={dir}
              aria-label={dir > 0 ? "Zoom in" : "Zoom out"}
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("cityzoom", { detail: dir * 0.28 }),
                )
              }
            >
              {dir > 0 ? "+" : "−"}
            </button>
          ))}
        </div>
      </footer>
      <label className="graphics" onClick={event => event.stopPropagation()}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M3 7h5m4 0h9M3 17h10m4 0h4" />
          <circle cx="10" cy="7" r="2.6" /><circle cx="15" cy="17" r="2.6" />
        </svg>
        <select aria-label="Graphics quality" value={graphics}
          onKeyDown={event => event.stopPropagation()}
          onChange={event => {
            const mode = event.currentTarget.value as Mode;
            setGraphics(mode);
            try { localStorage.setItem(storageKey, mode); } catch { /* Session only. */ }
            window.dispatchEvent(new CustomEvent("graphicschange", { detail: mode }));
          }}>
          {Object.entries(labels).map(([key, label]) =>
            <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <header>
        <button className="sound" aria-pressed={!muted} aria-label={muted ? "Unmute audio" : "Mute audio"} onClick={() => mute(!muted)}>
          <svg aria-hidden="true" width="20" height="12" viewBox="0 0 20 12">
            <path d="M1 6 Q5 0 10 6 T19 6" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          </svg>
        </button>
        <button
          className="status"
          onClick={() => scroll.current?.next()}
          aria-label="Advance within scene"
        >
          <span className="progress" aria-hidden="true" />
          {active === 5 ? "AEVION WORLD" : "SCROLL"}
        </button>
        <div className="counter">
          <img src="/reference/assets/ui/xp.webp" alt="" />
          {(active + found.length) * 100} XP
        </div>
      </header>
      {active > 0 && !found.includes(active) && (
        <button
          key={active}
          className="spark"
          aria-label="Collect XP"
          onClick={() => find([...found, active])}
        >
          ✦
        </button>
      )}
      <aside
        className="join"
        aria-hidden={!cityVisible}
        inert={!cityVisible}
      >
        <div className="announcement">
          Aevion Studio{" "}
          <button
            aria-expanded={menu}
            onClick={(e) => {
              e.stopPropagation();
              setMenu(!menu);
            }}
          >
            Explore My Work
          </button>
        </div>
        <div className="bar">
          <button
            ref={aiButtonRef}
            type="button"
            aria-label={aiOpen ? "Close Aevion AI" : "Ask Aevion AI"}
            aria-expanded={aiOpen}
            aria-controls="aevion-ai-panel"
            data-tooltip="Ask Aevion AI"
            className="reset"
            onClick={(e) => {
              e.stopPropagation();
              setMenu(false);
              if (!aiOpen) setAiMounted(true);
              setAiOpen((v) => !v);
            }}
          >
            <img src="/projects/mark.png" alt="Aevion AI" />
          </button>
          <a className="beta" href={contact}>
            Let's Collaborate
          </a>
          <button
            aria-label="Menu"
            aria-expanded={menu}
            className="menu"
            onClick={(e) => {
              e.stopPropagation();
              setAiOpen(false);
              setMenu(!menu);
            }}
          >
            <span aria-hidden="true">═</span>
          </button>
        </div>
        {aiMounted && (
          <Suspense fallback={null}>
            <AevionAI
              open={aiOpen}
              sceneIndex={active}
              projectIndex={panel >= 0 ? panel : null}
              onClose={() => {
                setAiOpen(false);
                aiButtonRef.current?.focus({ preventScroll: true });
              }}
              onOpenProject={(idx) => {
                setAiOpen(false);
                open(idx);
              }}
              onNavigateScene={(sceneId) => {
                setAiOpen(false);
                scroll.current?.goToChapter(sceneId);
              }}
              onRestart={() => {
                setAiOpen(false);
                scroll.current?.restart();
              }}
              onExited={() => {
                if (!aiOpenRef.current) setAiMounted(false);
              }}
            />
          </Suspense>
        )}
        {menu && (
          <nav aria-label="Projects" data-lenis-prevent>
            <button onClick={() => scroll.current?.restart()}>Return to start</button>
            {projects.map((item, i) => (
              <button key={item.name} onClick={() => open(i)}>{item.name}</button>
            ))}
            <strong>AEVION LABS · Concepts</strong>
            {labs.map((item, i) => (
              <button key={item.name} onClick={() => open(projects.length + i)}>{item.name}</button>
            ))}
          </nav>
        )}
      </aside>
      <dialog
        ref={dialog}
        aria-label={project?.name}
        onClose={() => open(-2)}
        onClick={(e) => {
          if (e.target === dialog.current) open(-2);
        }}
      >
        {project && (
          <article>
            <button aria-label="Close" onClick={() => open(-2)}>
              ×
            </button>
            <ProjectDetails project={project} />
            <div className="project-steps" data-lenis-prevent>
              <button onClick={() => open((panel + buildings.length - 1) % buildings.length)}>
                Previous project
              </button>
              <button onClick={() => open((panel + 1) % buildings.length)}>
                Next project
              </button>
            </div>
          </article>
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
