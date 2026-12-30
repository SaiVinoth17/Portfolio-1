import type { WebGLRenderer, Texture } from "three";

// One transfer per animation frame, with an idle deadline for background work.
export function uploadQueue(renderer: WebGLRenderer) {
  const queue: {
    map: Texture;
    resolve: () => void;
    reject: (e: unknown) => void;
  }[] = [];
  let frame = 0,
    idle = 0,
    closed = false;
  function run() {
    idle = 0;
    const task = queue.shift();
    if (!task) return;
    try {
      renderer.initTexture(task.map);
      task.resolve();
    } catch (error) {
      task.reject(error);
    }
    schedule();
  }
  function schedule() {
    if (frame || idle || !queue.length || closed) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (typeof window.requestIdleCallback === "function")
        idle = requestIdleCallback(run, { timeout: 48 });
      else run();
    });
  }
  return {
    add(map: Texture) {
      return new Promise<void>((resolve, reject) => {
        if (closed) return resolve();
        queue.push({ map, resolve, reject });
        schedule();
      });
    },
    drain() {
      // Flush remaining queued uploads synchronously before a stage opens
      // so no texture uploads for the first time mid-scroll.
      if (closed || !queue.length) return;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (idle) {
        cancelIdleCallback(idle);
        idle = 0;
      }
      while (queue.length) {
        const task = queue.shift()!;
        try {
          renderer.initTexture(task.map);
          task.resolve();
        } catch (error) {
          task.reject(error);
        }
      }
    },
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      if (idle) cancelIdleCallback(idle);
      for (const task of queue.splice(0)) task.resolve();
    },
  };
}

// Bounded concurrency runner for progressive stage loading groups so background
// downloads never starve the active stage or spike WASM decoder memory.
export async function mapLimited(
  tasks: (() => Promise<unknown>)[],
  limit = 3,
): Promise<void> {
  if (!tasks.length) return;
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, tasks.length) },
    async () => {
      while (next < tasks.length) {
        const idx = next++;
        await tasks[idx]();
      }
    },
  );
  await Promise.all(workers);
}

export type QualityPresetName = "ultra" | "high" | "balanced";

export interface QualityPreset {
  name: QualityPresetName;
  maxDpr: number;
  maxPixels: number;
  msaaSamples: number;
  maxAnisotropy: number;
  blurLevels: number;
  scales: [number, number, number];
}

export const QUALITY_PRESETS: Record<QualityPresetName, QualityPreset> = {
  ultra: {
    name: "ultra",
    maxDpr: 2.0,
    maxPixels: 8_300_000, // Full 4K UHD (3840x2160) capable
    msaaSamples: 4,
    maxAnisotropy: 16,
    blurLevels: 3,
    scales: [0.88, 0.94, 1],
  },
  high: {
    name: "high",
    maxDpr: 1.75,
    maxPixels: 4_600_000, // Beyond 1440p (2560x1440+)
    msaaSamples: 2,
    maxAnisotropy: 16,
    blurLevels: 3,
    scales: [0.85, 0.92, 1],
  },
  balanced: {
    name: "balanced",
    maxDpr: 1.5,
    maxPixels: 2_600_000, // Crisp mobile / integrated
    msaaSamples: 0,
    maxAnisotropy: 4,
    blurLevels: 2,
    scales: [0.8, 0.9, 1],
  },
};

export function detectQualityPreset(renderer: WebGLRenderer): {
  preset: QualityPreset;
  gpuName: string;
} {
  let gpuName = "unknown";
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
  } catch {
    // Ignore restricted debug extension.
  }

  // Allow explicit URL override for testing: ?quality=ultra|high|balanced
  try {
    const param = new URLSearchParams(window.location.search)
      .get("quality")
      ?.toLowerCase();
    if (param === "ultra" || param === "high" || param === "balanced") {
      return { preset: QUALITY_PRESETS[param], gpuName };
    }
  } catch {
    // Ignore SSR / restricted search params.
  }

  const coarse = matchMedia("(pointer:coarse)").matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory ?? 8;
  const gpuLower = gpuName.toLowerCase();

  const isDiscreteOrProGpu =
    /\b(rtx|gtx|radeon rx|radeon pro|apple m[1-9]|intel arc|nvidia|quadro|adreno\s*(7|8)\d\d)\b/.test(
      gpuLower,
    );
  const isIntegratedDesktopGpu =
    /\b(amd radeon\(tm\) graphics|radeon vega|radeon\s*[678]\d0m|intel\(r\)\s*(uhd|hd|iris))\b/.test(
      gpuLower,
    );
  const isWeakGpu = /\b(swiftshader|llvmpipe|software|mali-4|mali-t|powervr)\b/.test(
    gpuLower,
  );

  if (isWeakGpu || (coarse && memory < 4)) {
    return { preset: QUALITY_PRESETS.balanced, gpuName };
  }
  // Never blindly auto-select expensive 4K 4x MSAA solely from GPU name (e.g. RTX/RX/M-series);
  // start on crisp native/2.8K High preset and let users opt into ?quality=ultra for 4K.
  if (!coarse || isDiscreteOrProGpu || (!isIntegratedDesktopGpu && memory >= 6)) {
    return { preset: QUALITY_PRESETS.high, gpuName };
  }
  return { preset: QUALITY_PRESETS.balanced, gpuName };
}

// Gentle adaptive quality with cooldown hysteresis: never collapses to blurry low resolutions,
// never oscillates or reallocates framebuffers during brief spikes or scroll transitions.
export function frameBudget(preset: QualityPreset, change: () => void) {
  let tier = 2,
    samples = 0,
    total = 0,
    slow = 0,
    fast = 0,
    lastChange = 0;
  const COOLDOWN_MS = 2500;
  return {
    preset,
    get tier() {
      return tier;
    },
    get scale() {
      return preset.scales[tier];
    },
    get blur() {
      return Math.min(preset.blurLevels, tier === 0 ? Math.max(1, preset.blurLevels - 1) : preset.blurLevels);
    },
    sample(ms: number) {
      if (document.hidden || ms <= 0 || ms > 150) return;
      total += ms;
      if (++samples < 60) return;
      const average = total / samples;
      samples = total = 0;
      const now = performance.now();
      if (now - lastChange < COOLDOWN_MS) return;
      slow = average > 33 ? slow + 1 : 0;
      fast = average < 19 ? fast + 1 : 0;
      if (tier > 0 && slow >= 3) tier--;
      else if (tier < 2 && fast >= 4) tier++;
      else return;
      slow = fast = 0;
      lastChange = now;
      change();
    },
  };
}
