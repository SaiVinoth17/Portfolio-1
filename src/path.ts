import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
export const travel = { position: 0, ready: false };
export function distance() {
  return (document.documentElement.scrollHeight - innerHeight) / 5;
}
export function direct(lenis: Lenis, update: (i: number) => void) {
  const screens = gsap.utils.toArray<HTMLElement>(".journey .screen");
  const indicator = document.querySelector<HTMLElement>(".progress")!;
  const hero = document.querySelector<HTMLElement>(".journey .hero")!;
  const buttons = hero.querySelectorAll("button");
  const tick = () => lenis.raf(performance.now());
  gsap.ticker.add(tick);
  lenis.on("scroll", ScrollTrigger.update);
  let prev = -1;
  const render = (s: ScrollTrigger) => {
    // Slow through each readable chapter without taking control of the scroll.
    const raw = s.progress * 5;
    const p = raw - 0.095 * Math.sin(Math.PI * 2 * raw);
    travel.position = p;
    const transit = p - Math.floor(p);
    document.documentElement.classList.toggle(
      "flying",
      transit > 0.17 && transit < 0.82,
    );
    const active = Math.floor(p + 0.365);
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
    screens.forEach((el, i) => {
      const d = Math.abs(p - i - 1);
      el.style.visibility = d >= 0.23 ? "hidden" : "visible";
      if (d >= 0.23) return;
      const amt = gsap.utils.clamp(0, 1, (d - 0.04) / 0.19);
      el.style.opacity = String(1 - amt);
      el.style.transform =
        "perspective(900px) translate3d(0," +
        (p - i - 1) * 35 +
        "vh," +
        (p - i - 1) * 1050 +
        "px) rotateX(" +
        (p - i - 1) * 35 +
        "deg)";
      el.style.filter = amt > 0.01 ? "blur(" + amt * 8 + "px)" : "none";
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
