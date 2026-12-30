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
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      if (idle) cancelIdleCallback(idle);
      for (const task of queue.splice(0)) task.resolve();
    },
  };
}

// Ignore hidden tabs and require sustained pressure before reallocating targets.
export function frameBudget(change: () => void) {
  const scales = [0.66, 0.82, 1];
  let tier = 2,
    samples = 0,
    total = 0,
    slow = 0,
    fast = 0;
  return {
    get scale() {
      return scales[tier];
    },
    get blur() {
      return tier;
    },
    sample(ms: number) {
      if (document.hidden || ms <= 0 || ms > 150) return;
      total += ms;
      if (++samples < 60) return;
      const average = total / samples;
      samples = total = 0;
      slow = average > 22 ? slow + 1 : 0;
      fast = average < 17.3 ? fast + 1 : 0;
      if (tier > 0 && slow >= 2) tier--;
      else if (tier < 2 && fast >= 6) tier++;
      else return;
      slow = fast = 0;
      change();
    },
  };
}
