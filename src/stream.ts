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
