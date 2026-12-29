import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
export const travel = {
  position: 0,
  ready: false,
  charge: 0,
  pose: 0,
  departure: -1,
  departureTime: 0,
  tracing: false,
  holdDuration: 1500,
};
// Vertical distances from the captured desktop timeline. Each gate spans 50 units.
const beats = [
  [0, 0],
  [50, 0.59],
  [186.5, 1],
  [225, 1.34],
  [275, 1.66],
  [400, 2],
  [525, 2.4],
  [575, 2.6],
  [757, 3],
  [883, 3.26],
  [900, 3.34],
  [950, 3.66],
  [1134, 4],
  [1260, 4.38],
  [1318, 4.8],
  [1368, 5],
];
export const anchors = [0, 186.5, 400, 757, 1134, 1368];
export function distance(i: number) {
  return (
    (anchors[i] / 1368) * (document.documentElement.scrollHeight - innerHeight)
  );
}
function position(progress: number) {
  const u = progress * 1368;
  for (let i = 1; i < beats.length; i++) {
    const [end, b] = beats[i],
      [start, a] = beats[i - 1];
    if (u <= end) return a + ((b - a) * (u - start)) / (end - start);
  }
  return 5;
}
export function wheelScale(touch: boolean) {
  return (
    ((touch ? 80 : 35) *
      (document.documentElement.scrollHeight - innerHeight)) /
    (1368 * innerHeight * (innerWidth < 768 ? 0.7 : 1))
  );
}
export function direct(lenis: Lenis, update: (i: number) => void) {
  const screens = gsap.utils.toArray<HTMLElement>(".journey .screen");
  const indicator = document.querySelector<HTMLElement>(".progress")!;
  const hero = document.querySelector<HTMLElement>(".journey .hero")!;
  const buttons = hero.querySelectorAll("button");
  const sky = Array.from(
    document.querySelectorAll<HTMLElement>(".sky-title span"),
  );
  const tick = () => lenis.raf(performance.now());
  gsap.ticker.add(tick);
  lenis.on("scroll", ScrollTrigger.update);
  let prev = -1;
  const render = (s: ScrollTrigger) => {
    const p = position(s.progress);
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
    indicator.style.transform = "scaleX(" + s.progress + ")";
    hero.style.visibility = p > 0.28 ? "hidden" : "visible";
    hero.style.pointerEvents = p > 0.16 ? "none" : "auto";
    gsap.set(".journey .title,.journey .controls,.journey .portal", {
      opacity: Math.max(0, 1 - p * 5),
    });
    sky.forEach((el, j) => {
      const d = (p - (j ? 4.39 : 3.68)) / (j ? 0.19 : 0.135);
      el.style.opacity = String(Math.max(0, 1 - d * d));
      el.style.transform = "perspective(800px) translateZ(" + d * 210 + "px)";
      el.style.visibility = Math.abs(d) > 1 ? "hidden" : "visible";
    });
    screens.forEach((el, i) => {
      const offset = p - i - 1;
      const d =
        Math.abs(offset) *
        (i === 4 ? 1.26 : i === 3 ? 1.42 : i === 1 ? 0.72 : 1);
      const hint =
        (i === 0 || i === 2) &&
        offset > (i === 0 ? 0.19 : 0.245) &&
        offset < 0.345;
      el.classList.toggle("hold-hint", hint);
      const hotspot = el.querySelector<HTMLElement>(".hotspot");
      if (hotspot)
        hotspot.style.pointerEvents = hint || d < 0.19 ? "auto" : "none";
      el.style.visibility = d >= 0.36 ? "hidden" : "visible";
      if (d >= 0.36) return;
      const amt = gsap.utils.clamp(0, 1, (d - 0.08) / 0.26);
      el.style.opacity = String(hint ? 1 : 1 - amt);
      const legend = el.querySelector<HTMLElement>(".legend");
      if (legend) legend.style.opacity = hint ? "0" : "1";
      el.style.setProperty("--shift", String(p - i - 1));
      el.style.transform =
        hint || i === 1 || i === 4
          ? "none"
          : "perspective(900px) translate3d(0," +
            (p - i - 1) * [9, -14, 0, 17, 0][i] +
            "vh," +
            (p - i - 1) * 1050 +
            "px) rotateX(" +
            (p - i - 1) * [0, 24, -8, 0, 0][i] +
            "deg)";
      el.style.filter =
        !hint && i !== 1 && amt > 0.01 ? "blur(" + amt * 8 + "px)" : "none";
    });
  };
  const trigger = ScrollTrigger.create({
    trigger: ".journey",
    start: "top top",
    end: "bottom bottom",
    onUpdate: render,
    onRefresh: render,
  });
  render(trigger);
  return () => {
    document.documentElement.classList.remove("flying");
    trigger.kill();
    gsap.ticker.remove(tick);
    lenis.destroy();
    travel.position = 0;
  };
}
