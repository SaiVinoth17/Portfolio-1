import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
export const travel = {
  position: 0,
  requested: 0,
  limit: 0,
  ready: false,
  charge: 0,
  pose: 0,
  departure: -1,
  departureTime: 0,
  tracing: false,
  holdDuration: 1500,
};
// Vertical distances from the captured desktop timeline. The glass exit uses a shorter acceleration ramp.
const beats = [
  [0, 0],
  [50, 0.59],
  [186.5, 1],
  [225, 1.34],
  [275, 1.66],
  // Glass occupies 250 units. The midpoint drives both the rig and shard field.
  [400, 2],
  [525, 2.4],
  // Glass and paper share a boundary, with no automatic flight between them.
  [525, 2.6],
  [707, 3],
  [833.1, 3.26],
  [850, 3.34],
  [900, 3.66],
  [1084, 4],
  [1210, 4.38],
  [1268, 4.8],
  [1318, 5],
  [1368, 5],
];
function position(u: number, chapter: number) {
  if (chapter === 3 && u === 525) return 2.6;
  for (let i = 1; i < beats.length; i++) {
    const [end, b] = beats[i],
      [start, a] = beats[i - 1];
    if (u <= end) return a + ((b - a) * (u - start)) / (end - start);
  }
  return 5;
}
// Control input in timeline units so a touch swipe, a key and a wheel
// notch all encounter the same two mandatory holds.
const chapters = [
  { start: 0, end: 0, duration: 3.5, hold: false },
  { start: 50, end: 225, duration: 3, hold: true },
  { start: 275, end: 525, duration: 0, hold: false },
  { start: 525, end: 850, duration: 3, hold: true },
  { start: 900, end: 1268, duration: 0, hold: false },
  { start: 1318, end: 1368, duration: 0, hold: false },
];
const total = 1368;
export function direct(
  update: (i: number) => void,
  modal: () => boolean,
  onCityStage?: (visible: boolean) => void,
) {
  let chapter = 0,
    crossing = false,
    prompt = false,
    current = 0,
    target = 0;
  const previousRestore = history.scrollRestoration;
  history.scrollRestoration = "manual";
  document.documentElement.classList.add("guided");
  window.scrollTo(0, 0);
  const lenis = new Lenis({
    lerp: 0.075,
    autoRaf: false,
    autoResize: false,
    virtualScroll({ event, deltaY }) {
      if (
        event.ctrlKey ||
        modal() ||
        (event.target instanceof Element &&
          event.target.closest("[data-lenis-prevent],dialog"))
      )
        return false;
      if (event.type === "wheel" || event.type === "touchmove") {
        if (event.cancelable) event.preventDefault();
        if ("touches" in event && event.touches.length !== 1) return false;
        const scale = event.type === "wheel" ? 35 : 80;
        advance(
          (gsap.utils.clamp(-500, 500, deltaY) * scale) /
            (innerHeight * (innerWidth < 768 ? 0.7 : 1)),
        );
      }
      return false;
    },
  });
  const px = (unit: number) => (unit * lenis.limit) / total;
  const units = () =>
    lenis.limit ? (window.scrollY * total) / lenis.limit : 0;
  function advance(delta: number) {
    if (!chapter || crossing || travel.charge > 0 || modal() || !delta) return;
    const { start, end } = chapters[chapter];
    const value = gsap.utils.clamp(start, end, target + delta);
    if (value === target) return;
    target = value;
    lenis.scrollTo(px(target), { programmatic: false, lerp: 0.075 });
  }
  function next() {
    if (prompt) {
      screens[chapter - 1]
        ?.querySelector("button")
        ?.focus({ preventScroll: true });
      return;
    }
    advance(total);
  }
  function key(e: KeyboardEvent) {
    if (modal() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented)
      return;
    if (
      e.key === " " &&
      e.target instanceof Element &&
      e.target.closest("button,a")
    )
      return;
    const delta: Record<string, number> = {
      ArrowDown: 22,
      ArrowRight: 22,
      ArrowUp: -22,
      ArrowLeft: -22,
      PageUp: -60,
      PageDown: 60,
      Home: -total,
      End: total,
      " ": e.shiftKey ? -45 : 45,
    };
    if (Object.hasOwn(delta, e.key)) {
      e.preventDefault();
      advance(delta[e.key]);
    }
  }
  window.addEventListener("keydown", key);
  // GSAP's global lag smoothing compresses long frames. Drive only these
  // camera moves from elapsed foreground time, leaving other animation alone.
  let flight: gsap.core.Tween | undefined;
  let elapsed = 0, lastTick = 0;
  function visibility() {
    if (flight && document.hidden) elapsed += performance.now() - lastTick;
    lastTick = performance.now();
  }
  document.addEventListener("visibilitychange", visibility);
  function startFlight(tween: gsap.core.Tween) {
    elapsed = 0;
    lastTick = performance.now();
    flight = tween.pause();
  }
  function cross() {
    if (crossing || chapter >= chapters.length - 1) return;
    const { duration } = chapters[chapter];
    const end = chapters[chapter + 1].start;
    crossing = true;
    prompt = false;
    if (chapter) screens[chapter - 1].style.visibility = "hidden";
    lenis.stop();
    const camera = { unit: current };
    const finish = () => {
      chapter++;
      current = target = end;
      crossing = false;
      lenis.start();
      resume();
    };
    if (!duration) {
      finish();
      return;
    }
    startFlight(gsap.to(camera, {
      paused: true,
      unit: end,
      duration,
      ease: (t: number) => t * t * (3 - 2 * t),
      onUpdate() {
        current = camera.unit;
        window.scrollTo(0, px(current));
      },
      onComplete: finish,
    }));
  }
  function restart() {
    flight?.kill();
    flight = undefined;
    window.dispatchEvent(new Event("cityreset"));
    lenis.stop();
    crossing = prompt = false;
    chapter = current = target = 0;
    travel.charge = travel.pose = 0;
    travel.departure = -1;
    window.scrollTo(0, 0);
    lenis.start();
    resume();
  }
  function goToChapter(targetChapter: number) {
    const destChapter = Math.max(0, Math.min(chapters.length - 1, Math.round(targetChapter)));
    if (destChapter === 0) {
      restart();
      return;
    }
    flight?.kill();
    lenis.stop();
    crossing = true;
    prompt = false;
    travel.charge = travel.pose = 0;
    travel.departure = -1;
    const end = destChapter === 5 ? total : chapters[destChapter].start;
    const camera = { unit: current };
    startFlight(gsap.to(camera, {
      paused: true,
      unit: end,
      duration: 1.15,
      ease: "power2.inOut",
      onUpdate() {
        current = camera.unit;
        window.scrollTo(0, px(current));
      },
      onComplete() {
        chapter = destChapter;
        current = target = end;
        crossing = false;
        lenis.start();
        resume();
      },
    }));
  }
  function resize() {
    lenis.resize();
    window.scrollTo(0, px(current));
    lenis.resize();
    if (!crossing)
      lenis.scrollTo(px(target), { programmatic: false, lerp: 0.075 });
    ScrollTrigger.refresh();
  }
  window.addEventListener("resize", resize);
  const screens = gsap.utils.toArray<HTMLElement>(".journey .screen");
  const indicator = document.querySelector<HTMLElement>(".progress")!;
  const hero = document.querySelector<HTMLElement>(".journey .hero")!;
  const buttons = hero.querySelectorAll("button");
  const tick = () => {
    const now = performance.now();
    lenis.raf(now);
    if (crossing) {
      if (!flight || document.hidden) return;
      // A pending stage must finish loading before the camera can outrun it.
      if (travel.requested <= travel.limit) elapsed += now - lastTick;
      lastTick = now;
      const progress = Math.min(1, elapsed / (1000 * flight.duration()));
      flight.progress(progress);
      if (progress === 1) flight = undefined;
      return;
    }
    const { start, end, hold } = chapters[chapter];
    const raw = units();
    current = gsap.utils.clamp(start, end, raw);
    // Restore boundaries after browser focus jumps or native scroll restoration.
    if (Math.abs(px(raw - current)) > 1) {
      target = current;
      window.scrollTo(0, px(current));
      lenis.resize();
    }
    const advanceAt = start + (end - start) * 0.99;
    if (
      chapter > 0 &&
      chapter < 5 &&
      !hold &&
      current >= advanceAt &&
      travel.limit >= position(end, chapter)
    )
      cross();
  };
  gsap.ticker.add(tick);
  lenis.on("scroll", ScrollTrigger.update);
  let prev = -1;
  let prevCity = false;
  const render = () => {
    const { start, end, hold } = chapters[chapter];
    const unit = crossing ? current : gsap.utils.clamp(start, end, units());
    travel.requested = position(unit, chapter);
    const p = Math.min(travel.limit, travel.requested);
    travel.position = p;
    const transit = p - Math.floor(p);
    document.documentElement.classList.toggle(
      "flying",
      transit > 0.24 && transit < 0.76,
    );
    const active = Math.round(p);
    if (active !== prev) {
      update(active);
      screens.forEach((el, i) => {
        el.inert = i + 1 !== active;
      });
      buttons.forEach((b) => (b.tabIndex = active === 0 ? 0 : -1));
      prev = active;
    }
    if (p >= 4.5) {
      const inset = gsap.utils.clamp(0, 1, (p - 4.8) / .2);
      hero.parentElement?.style.setProperty("--map-inset", 10 * inset + "px");
    }
    indicator.style.backgroundPositionX = -unit * 1.5 + "px";
    hero.style.visibility = p > 0.28 ? "hidden" : "visible";
    hero.style.pointerEvents = p > 0.16 ? "none" : "auto";
    hero.style.opacity = String(1 - Math.min(1, p * 5));
    document.documentElement.classList.toggle("entered", p > 0.3);
    const fraction = (unit - start) / (end - start || 1);
    prompt =
      hold &&
      !crossing &&
      p >= position(start, chapter) &&
      travel.limit >= position(end, chapter) &&
      fraction > (prompt ? 0.9 : 0.95);
    const inCity = chapter === 5 && p > 4.84;
    if (inCity !== prevCity) {
      prevCity = inCity;
      document.documentElement.classList.toggle("city-stage", inCity);
      onCityStage?.(inCity);
    }
    screens.forEach((el, index) => {
      const show =
        index === 4
          ? inCity
          : prompt && index + 1 === chapter;
      el.style.visibility = show ? "visible" : "hidden";
    });
  };
  const trigger = ScrollTrigger.create({
    trigger: ".journey",
    start: "top top",
    end: "bottom bottom",
    onUpdate: render,
    onRefresh: render,
  });
  const resume = () => render();
  window.addEventListener("sceneready", resume);
  render();
  return {
    begin: () => {
      if (!chapter && travel.ready) cross();
    },
    completeHold: (from: number) => {
      if (chapter === from && prompt) cross();
    },
    next,
    restart,
    goToChapter,
    stop: () => lenis.stop(),
    start: () => {
      if (!crossing) lenis.start();
    },
    dispose() {
      flight?.kill();
      document.removeEventListener("visibilitychange", visibility);
      history.scrollRestoration = previousRestore;
      document.documentElement.classList.remove("guided");
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
      document.documentElement.classList.remove("flying");
      window.removeEventListener("sceneready", resume);
      travel.requested = travel.limit = 0;
      document.documentElement.classList.remove("entered");
      document.documentElement.classList.remove("city-stage");
      trigger.kill();
      gsap.ticker.remove(tick);
      lenis.destroy();
      travel.position = 0;
    },
  };
}
