import { createRoot } from "react-dom/client";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  type MouseEvent,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/italianno";
import "@fontsource-variable/bodoni-moda";
import "./style.css";
import { Hero } from "./Hero";
import { direct, distance } from "./path";
import {
  email,
  sections as flatSections,
  projects,
  featured,
  studio,
  sourceDirectory,
  worldTitles,
} from "./data";
gsap.registerPlugin(ScrollTrigger);
const World = lazy(() => import("./World"));
const stops = worldTitles;
const webgl = !!document.createElement("canvas").getContext("webgl2");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const number = (i: number) => String(i + 1).padStart(2, "0");

function App() {
  const [paused, pause] = useState(reduce.matches);
  const [active, setActive] = useState(0);
  const [panel, open] = useState(-2);
  const [preview, show] = useState(0);
  const [toast, notify] = useState("");
  const [found, find] = useState<number[]>([]);
  const [award, setAward] = useState(false);
  const awardTimer = useRef<number>(0);
  function collect() {
    if (found.includes(active)) return;
    find((old) => [...old, active]);
    setAward(true);
    clearTimeout(awardTimer.current);
    awardTimer.current = window.setTimeout(() => setAward(false), 1450);
  }
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<Lenis | null>(null);
  const timer = useRef<number>(0);

  const [fallback, setFallback] = useState(!webgl);
  const immersive = !paused && !fallback;
  const sections = immersive ? stops : flatSections;
  const destination = useRef<number | null>(null);
  function toggle(next: boolean) {
    const current = immersive ? active : [0, 1, 4, 5][active];
    destination.current =
      next || fallback ? [0, 1, 1, 1, 2, 3][current] : current;
    pause(next);
  }

  const project = projects[panel];
  function jump(i: number) {
    open(-2);
    requestAnimationFrame(() => {
      if (immersive) {
        scroll.current?.scrollTo(i * distance(), {
          duration: Math.min(7.5, 1.25 + Math.abs(i - active) * 1.55),
          easing: (t) => t * t * (3 - 2 * t),
          force: true,
        });
      } else document.getElementById("s" + i)?.scrollIntoView();
    });
  }
  useEffect(() => {
    document
      .querySelectorAll<HTMLElement>("main section,footer")
      .forEach((el) => (el.tabIndex = -1));
    const change = () => {
      if (reduce.matches !== paused) toggle(reduce.matches);
    };
    reduce.addEventListener("change", change);
    return () => {
      reduce.removeEventListener("change", change);
    };
  }, [paused, active, immersive]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(awardTimer.current);
    },
    [],
  );
  useLayoutEffect(() => {
    const d = dialog.current!;
    if (panel !== -2) {
      d.showModal();
      d.scrollTop = 0;
      scroll.current?.stop();
      document.body.style.overflow = "hidden";
    } else d.close();
    return () => {
      document.body.style.overflow = "";
      scroll.current?.start();
    };
  }, [panel, paused]);
  useLayoutEffect(() => {
    const i = destination.current;
    destination.current = null;
    if (!immersive) {
      const update = () => {
        let active = 0;
        flatSections.forEach((_, j) => {
          if (
            document.getElementById("s" + j)!.getBoundingClientRect().top <
            innerHeight * 0.45
          )
            active = j;
        });
        setActive(active);
      };
      if (i !== null) document.getElementById("s" + i)?.scrollIntoView();
      window.addEventListener("scroll", update);
      update();
      return () => window.removeEventListener("scroll", update);
    }
    const lenis = new Lenis({
      duration: 1.15,
      wheelMultiplier: 0.82,
      autoRaf: false,
    });
    scroll.current = lenis;
    const dispose = direct(lenis, setActive);
    if (i !== null) lenis.scrollTo(i * distance(), { immediate: true });
    function key(e: KeyboardEvent) {
      if (dialog.current?.open || e.altKey || e.ctrlKey || e.metaKey) return;
      const dir = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)
        ? 1
        : ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)
          ? -1
          : 0;
      if (dir) {
        e.preventDefault();
        if (!e.repeat)
          lenis.scrollTo(
            Math.max(
              0,
              Math.min(
                5,
                (dir > 0
                  ? Math.floor(scrollY / distance() + 0.012)
                  : Math.ceil(scrollY / distance() - 0.012)) + dir,
              ),
            ) * distance(),
            { duration: 2.45, easing: (t) => t * t * (3 - 2 * t) },
          );
      }
    }
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      dispose();
      scroll.current = null;
      gsap.killTweensOf(".cta,.camera,.card");
    };
  }, [immersive]);
  function magnet(e: MouseEvent, reset = false) {
    if (paused || !matchMedia("(hover:hover)").matches) return;
    const el = e.currentTarget,
      b = el.getBoundingClientRect();
    const x = reset ? 0 : (e.clientX - b.left) / b.width - 0.5,
      y = reset ? 0 : (e.clientY - b.top) / b.height - 0.5;
    gsap.to(el, {
      x: x * 19,
      y: y * 20,
      rotateX: -y * 8,
      rotateY: x * 8,
      transformPerspective: 990,
      duration: 0.55,
      overwrite: "auto",
    });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      notify("Email copied");
    } catch {
      notify("Copy manually · " + email);
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(""), 3000);
  }
  return (
    <>
      <div className={immersive ? "interface realm-" + active : "classic"}>
        <header className="flex items-center justify-between">
          <button className="brand" onClick={() => jump(0)}>
            <img width="35" src={studio.mark} alt="" />
            {studio.name}
          </button>

          {immersive && (
            <button
              className="counter"
              aria-label={"Open chapter index, " + found.length * 100 + " XP"}
              onClick={() => open(-1)}
            >
              <span>✦</span>
              {found.length * 100} XP
            </button>
          )}
          <div
            className={immersive ? "dock" : "flex items-center gap-6 md:gap-10"}
          >
            <button
              hidden={fallback}
              className="motion micro"
              onClick={() => toggle(!paused)}
              aria-label={paused ? "Play motion" : "Pause motion"}
            >
              <i className={paused ? "play" : ""} />
              <span>{paused ? "Play" : "Pause"}</span>
            </button>

            {immersive && (
              <button
                className="continue"
                onClick={() => jump((active + 1) % 6)}
              >
                {active === 5
                  ? "Return to start"
                  : active === 0
                    ? "Enter world"
                    : stops[active + 1]}
                <span>{active === 5 ? "↑" : "↓"}</span>
              </button>
            )}
            <button
              aria-label="Menu"
              className="menu micro"
              aria-haspopup="dialog"
              onClick={() => open(-1)}
            >
              Menu
              <i />
            </button>
          </div>
        </header>
        <nav className="rail micro" aria-label="Chapters">
          {sections.map((s, i) => (
            <button
              key={s}
              aria-label={s}
              onClick={() => jump(i)}
              aria-current={active === i ? "step" : undefined}
            >
              <span>{number(i)}</span>
            </button>
          ))}
        </nav>
      </div>

      {immersive ? (
        <main className="journey">
          <Suspense fallback={<div className="world waiting" />}>
            <World fail={() => setFallback(true)} />
          </Suspense>
          <div className="haze" />
          {!found.includes(active) && (
            <button
              key={active}
              className={"spark spark-" + active}
              aria-label={"Collect star in " + stops[active]}
              onClick={collect}
            >
              <svg viewBox="0 0 48 48" aria-hidden>
                <path
                  d="M24 1Q27 21 47 24Q27 27 24 47Q21 27 1 24Q21 21 24 1Z"
                  fill="#ffca35"
                  stroke="#fff8c9"
                  strokeWidth="2"
                />
                <path
                  fill="white"
                  d="M24 13 27 21 35 24 27 27 24 35 21 27 13 24 21 21Z"
                />
              </svg>
            </button>
          )}
          {award && (
            <div className="award" role="status">
              {found.length === 6 ? "All six stars · 600 XP" : "+100 XP"}
            </div>
          )}
          <Hero paused={false} enter={() => jump(1)} />
          {featured.map((p, i) => (
            <section
              key={p.name}
              className={
                "screen exhibit exhibit-" + i + (i === 1 ? " right" : "")
              }
              aria-label={p.name}
            >
              <div className="legend">
                <div className="micro">Selected work　/　{number(i)}</div>
                <h2>{p.name}</h2>
                <p>{p.category}</p>
                <button className="micro study" onClick={() => open(i)}>
                  View case study <span>↗</span>
                </button>
              </div>
              <button
                className="hotspot"
                aria-label={"Inspect " + p.name}
                onClick={() => open(i)}
              />
            </section>
          ))}
          <section className="screen studio right">
            <div className="legend">
              <p className="micro">Studio　/　Capabilities</p>
              <h2>{studio.founder}</h2>
              <p>{studio.role}</p>
              <button className="cap" onClick={() => open(-3)}>
                Explore studio & capabilities <span>↗</span>
              </button>
              <button className="cap" onClick={() => open(3)}>
                House of Petalss <span>↗</span>
              </button>
            </div>
          </section>
          <footer className="screen finale">
            <p className="micro">Contact</p>
            <h2>
              Let’s <em>talk.</em>
            </h2>
            <button
              className="cta"
              onClick={copy}
              onMouseMove={(e) => magnet(e)}
              onMouseLeave={(e) => magnet(e, true)}
            >
              {email}
              <span className="micro">Copy ↗</span>
            </button>
            <div className="foot micro">
              {studio.links.map(([label, url]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {label} ↗
                </a>
              ))}
              <button onClick={() => jump(0)}>Back to top ↑</button>
            </div>
          </footer>
          <div className="track">
            <div className="progress" />
          </div>
        </main>
      ) : (
        <>
          <main>
            <Hero paused={true} enter={() => jump(1)} />
            <section id="s1" className="wrap">
              <div className="label micro">
                02 / Portfolio <span>Architecture case studies</span>
              </div>
              <h2 className="reveal">
                Selected <em>work</em>
              </h2>
              <div className="gallery">
                {projects.map((p, i) => (
                  <div key={p.name} className="reveal">
                    <button
                      className="card"
                      onMouseMove={(e) => magnet(e)}
                      onMouseLeave={(e) => magnet(e, true)}
                      onClick={() => open(i)}
                    >
                      <div className="picture">
                        <img
                          src={p.img}
                          alt={p.description}
                          width="1600"
                          height="900"
                          loading="lazy"
                        />
                        <span>↗</span>
                      </div>
                      <div className="caption">
                        <span>{p.name}</span>
                        <small className="micro">{p.category}</small>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </section>
            <section id="s2" className="wrap">
              <div className="label micro">
                03 / Studio<span>Capabilities</span>
              </div>
              <h2 className="statement">{studio.founder}</h2>
              <button className="cap" onClick={() => open(-3)}>
                Explore studio & capabilities ↗
              </button>
              <div className="skills reveal">
                <div className="sample">
                  {projects.map((p, i) => (
                    <img
                      key={i}
                      alt={p.description}
                      src={p.img}
                      loading="lazy"
                      className={preview === i ? "selected" : ""}
                    />
                  ))}
                </div>
                <div>
                  {projects.map((p, i) => (
                    <button
                      key={i}
                      onMouseEnter={() => show(i)}
                      onFocus={() => show(i)}
                      onClick={() => open(i)}
                    >
                      <small className="micro">{number(i)}</small>
                      {p.category}
                      <span>↗</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </main>
          <footer id="s3">
            <div className="sun" />
            <div className="micro">04 / Contact</div>
            <h2>
              Let’s <em>talk.</em>
            </h2>
            <button
              className="cta"
              onMouseMove={(e) => magnet(e)}
              onMouseLeave={(e) => magnet(e, true)}
              onClick={copy}
            >
              {email} <span className="micro">Copy ↗</span>
            </button>
            <div className="foot micro">
              {studio.links.map(([label, url]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {label} ↗
                </a>
              ))}
              <button onClick={() => jump(0)}>Back to top ↑</button>
            </div>
          </footer>
        </>
      )}
      <div role="status">{toast}</div>
      <dialog
        ref={dialog}
        aria-label={project?.name ?? (panel === -3 ? "Studio profile" : "Menu")}
        onCancel={() => open(-2)}
        data-lenis-prevent
        onClick={(e) => {
          if (
            e.target === dialog.current &&
            e.clientX < dialog.current!.getBoundingClientRect().left
          )
            open(-2);
        }}
      >
        <button className="close micro" onClick={() => open(-2)}>
          Close ×
        </button>
        {project ? (
          <article>
            <p className="micro">Architecture case study / {number(panel)}</p>
            <h2>{project.name}</h2>
            <figure>
              <img src={project.img} alt={project.description} />
              <figcaption className="micro">
                Illustrative case-study banner
              </figcaption>
            </figure>
            <p>{project.intro}</p>
            <div className="label">
              <small className="micro">Technology</small>
              {project.stack.join(" · ")}
            </div>
            <div className="case-links">
              <a href={project.source} target="_blank" rel="noreferrer">
                Full architecture case study ↗
              </a>
              {project.live && (
                <a href={project.live} target="_blank" rel="noreferrer">
                  Visit project ↗
                </a>
              )}
            </div>
            <button
              className="next"
              onClick={() => open((panel + 1) % projects.length)}
            >
              Next project ↗
            </button>
          </article>
        ) : panel === -3 ? (
          <article className="studio-profile">
            <p className="micro">{studio.location}</p>
            <h2>{studio.founder}</h2>
            <strong>{studio.role}</strong>
            <p>{studio.bio}</p>
            <h3>Capabilities</h3>
            {studio.capabilities.map(([name, detail]) => (
              <details key={name}>
                <summary>{name}</summary>
                <p>{detail}</p>
              </details>
            ))}
            <h3>Development milestones</h3>
            <ol>
              {studio.milestones.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            <h3>Engineering process</h3>
            <p>{studio.process}</p>
            <h3>Studio directory</h3>
            <ul>
              {sourceDirectory.map((item) => (
                <li key={item.url}>
                  <a href={item.url} target="_blank" rel="noreferrer">
                    {item.title} ↗
                  </a>
                </li>
              ))}
            </ul>
          </article>
        ) : (
          <div className="links">
            <button onClick={() => open(-3)}>Studio index</button>
            <button onClick={() => open(3)}>House of Petalss</button>
            {immersive && (
              <p className="micro">
                Find a star in each world　·　{found.length} / 6
              </p>
            )}
            {sections.map((s, i) => (
              <button key={s} onClick={() => jump(i)}>
                <small className="micro">{number(i)}</small>
                {s}
                {immersive && found.includes(i) && (
                  <span className="earned">✦</span>
                )}
              </button>
            ))}
          </div>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
import "./journey.css";
import "./experience.css";
import "./depth.css";
