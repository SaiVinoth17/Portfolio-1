import { chromium } from "playwright-core";
import { preview } from "vite";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";

const [folder = "dist", label = "after"] = process.argv.slice(2);
const root = path.resolve(folder);
const files = fs
  .readdirSync(root, { recursive: true })
  .filter((f) => fs.statSync(path.join(root, f)).isFile());
const sum = (pattern, gzip = false) =>
  files
    .filter((f) => pattern.test(f))
    .reduce((n, f) => {
      const bytes = fs.readFileSync(path.join(root, f));
      return n + (gzip ? gzipSync(bytes).length : bytes.length);
    }, 0);
const report = {
  bytes: {
    all: sum(/./),
    js: sum(/\.js$/),
    jsGzip: sum(/\.js$/, true),
    css: sum(/\.css$/),
    models: sum(/\.glb$/),
    textures: sum(/\.(ktx2|webp|png)$/),
  },
  runs: [],
};
const server = await preview({
  configFile: false,
  build: { outDir: root },
  preview: { host: "127.0.0.1", port: 4213 },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const cdp = await browser.newBrowserCDPSession();
  const gpu = (await cdp.send("SystemInfo.getProcessInfo")).processInfo.find(
    (p) => p.type === "GPU",
  );
  function gpuBytes() {
    if (!gpu || process.platform !== "win32") return null;
    try {
      return (
        Number(
          execFileSync(
            "powershell.exe",
            [
              "-NoProfile",
              "-Command",
              "(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory -Filter \"Name LIKE 'pid_" +
                gpu.id +
                "_live%' OR Name LIKE 'pid_" +
                gpu.id +
                "_luid%'\" | Measure-Object TotalCommitted -Sum).Sum",
            ],
            { encoding: "utf8" },
          ),
        ) || null
      );
    } catch {
      return null;
    }
  }
  for (let iteration = 0; iteration < 3; iteration++) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.addInitScript({
      path: "tools/node_modules/webgl-memory/webgl-memory.js",
    });
    await page.addInitScript(() => {
      performance.setResourceTimingBufferSize(500);
      window.framesMs = [];
      window.addEventListener("worldready", () => {
        window.readyTime = performance.now();
      });
      let last = 0;
      function tick(now) {
        if (last) window.framesMs.push(now - last);
        last = now;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    await page.goto(server.resolvedUrls.local[0], {
      waitUntil: "domcontentloaded",
    });
    await page.waitForFunction(() => window.readyTime, undefined, {
      timeout: 30000,
    });
    const snapshot = () =>
      page.evaluate(() => {
        const g = document.querySelector(".world canvas").getContext("webgl2");
        const resources = performance.getEntriesByType("resource");
        return {
          ready: window.readyTime,
          renderer: g.getParameter(
            g.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
          ),
          memory: g.getExtension("GMAN_webgl_memory")?.getMemoryInfo().memory,
          transfer: [
            ...resources,
            ...performance.getEntriesByType("navigation"),
          ].reduce((n, r) => n + r.transferSize, 0),
          city: resources.some((r) => r.name.endsWith("world.ktx2")),
          width: g.drawingBufferWidth,
        };
      });
    const opening = await snapshot();
    await page.waitForTimeout(1500);
    const settled = await snapshot();
    if (!iteration) opening.gpuCommitted = gpuBytes();
    await page.evaluate(() => (window.framesMs = []));
    const chapters = [];
    for (const step of [186.5, 400, 757, 1134, 1368]) {
      await page.evaluate(
        (step) =>
          window.scrollTo(
            0,
            (step / 1368) *
              (document.documentElement.scrollHeight - innerHeight),
          ),
        step,
      );
      await page.waitForTimeout(1600);
      chapters.push(
        await page.locator("nav [aria-current]").getAttribute("aria-label"),
      );
    }
    const frames = await page.evaluate(() =>
      window.framesMs.slice().sort((a, b) => a - b),
    );
    const end = await snapshot();
    if (!iteration) end.gpuCommitted = gpuBytes();
    const result = {
      opening,
      settled,
      end,
      chapters,
      errors,
      frames: frames.length,
      p50: frames[Math.floor(frames.length * 0.5)],
      p95: frames[Math.floor(frames.length * 0.95)],
      mean: frames.reduce((a, b) => a + b, 0) / frames.length,
    };
    report.runs.push(result);
    console.log(JSON.stringify(result).slice(0, 1200));
    fs.writeFileSync(
      "tools/" + label + ".json",
      JSON.stringify(report, null, 2),
    );
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
