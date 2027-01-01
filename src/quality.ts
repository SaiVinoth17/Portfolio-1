export const labels = { auto: "Auto", hd: "HD", high: "High", ultra: "Ultra 4K", ssaa: "4K SSAA" };
export type Mode = keyof typeof labels;
const presets = {
  hd: { pixels: 1920 * 1080, dpr: 2, blur: 2 },
  high: { pixels: 2560 * 1440, dpr: 2.5, blur: 3 },
  ultra: { pixels: 3840 * 2160, dpr: 3, blur: 3 },
};
export const storageKey = "aevion.graphics";
export function readMode(): Mode {
  const query = new URLSearchParams(location.search).get("quality")?.toLowerCase();
  if (query === "balanced") return "hd";
  if (query && Object.hasOwn(labels, query)) return query as Mode;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved && Object.hasOwn(labels, saved)) return saved as Mode;
  } catch { /* Storage may be disabled. */ }
  return "auto";
}

export function hardware(gl: WebGL2RenderingContext) {
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "unknown";
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const compact = matchMedia("(pointer: coarse)").matches;
  const limited = memory < 4 || /swiftshader|llvmpipe|software|mali-[4t]|powervr/i.test(gpu);
  const powerful = /RTX|Radeon (RX|Pro)|Apple M[1-9]|Intel.*Arc|Quadro/i.test(gpu);
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), viewport[0], viewport[1]);
  return {
    gpu, limit, limited, compact,
    auto: limited || (compact && memory <= 4) ? "hd" as const
      : powerful && memory >= 8 && !compact ? "ultra" as const : "high" as const,
  };
}

export function dimensions(mode: Mode, device: ReturnType<typeof hardware>,
  width: number, height: number, dpr: number) {
  const name = mode === "auto" ? device.auto : mode === "ssaa" ? "ultra" : mode;
  const preset = presets[name];
  // Explicit supersampling only. Keep native resolution caps on phones and software GL.
  const supersample = mode === "ssaa" && !device.compact && !device.limited;
  const requested = supersample ? Math.max(dpr, 2) : dpr;
  const ratio = Math.min(requested, preset.dpr, Math.sqrt(preset.pixels / (width * height)),
    device.limit / Math.max(width, height));
  return { name, ratio, blur: preset.blur };
}

// Use consecutive windows and a longer recovery period to avoid reallocating on
// transient shader compiles or bouncing between tiers on a 60 Hz display.
export function frameBudget() {
  const steps = [0.62, 0.74, 0.84, 0.92, 1];
  let tier = steps.length - 1, count = 0, total = 0, slow = 0, fast = 0;
  function clear() { count = total = slow = fast = 0; }
  return {
    get tier() { return tier; },
    get scale() { return steps[tier]; },
    reset() { tier = steps.length - 1; clear(); },
    clear,
    sample(ms: number, gpu: boolean) {
      if (!Number.isFinite(ms) || ms <= 0) return false;
      total += Math.min(ms, 60);
      if (++count < 30) return false;
      const mean = total / count;
      total = count = 0;
      slow = mean > (gpu ? 16 : 19) ? slow + 1 : 0;
      fast = mean < (gpu ? 12 : 17.2) ? fast + 1 : 0;
      if (slow >= 2 && tier > 0) tier--;
      else if (fast >= 6 && tier < steps.length - 1) tier++;
      else return false;
      clear();
      return true;
    },
  };
}

// Read only completed GPU timers. Never stall the render thread with gl.finish().
export function gpuClock(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!ext) return null;
  const pending: WebGLQuery[] = [];
  let active: WebGLQuery | null = null;
  function clear() {
    for (const query of pending) gl.deleteQuery(query);
    pending.length = 0;
  }
  return {
    clear,
    begin() {
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) clear();
      let ms = 0;
      if (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        const query = pending.shift()!;
        ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(query);
      }
      if (pending.length < 6 && (active = gl.createQuery())) {
        gl.beginQuery(ext.TIME_ELAPSED_EXT, active);
      }
      return ms;
    },
    end() {
      if (!active) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(active);
      active = null;
    },
  };
}
