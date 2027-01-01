import { detectQualityPreset, frameBudget } from "./stream";
import * as T from "three";
import { useEffect, useRef } from "react";
import { cityZoom, production, quad } from "./reference";
import { travel } from "./path";

import downsample from "./down.frag?raw";
import upsample from "./up.frag?raw";
import lens from "./composite.frag?raw";
const cuts = [
  [0, 0.59],
  [0.34, 0.66],
  [0.4, 0.6],
  [0.34, 0.66],
  [0.78, 0.8],
  [0, 1],
];
type WorldProps = {
  fail: () => void;
  onProgress: (remaining: number) => void;
};
function build(el: HTMLDivElement, { fail, onProgress }: WorldProps) {
  const gl = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  const { preset, gpuName } = detectQualityPreset(gl);
  const maxAnisotropy = Math.min(
    gl.capabilities.getMaxAnisotropy(),
    preset.maxAnisotropy,
  );
  const rawGl = gl.getContext();
  const maxSamples = gl.capabilities.isWebGL2
    ? (rawGl as WebGL2RenderingContext).getParameter(
        (rawGl as WebGL2RenderingContext).MAX_SAMPLES,
      ) || 0
    : 0;
  const msaaSamples = Math.min(preset.msaaSamples, maxSamples);
  el.append(gl.domElement);
  const reel = production(gl, onProgress, maxAnisotropy, msaaSamples);
  const post = new T.Scene(),
    cam = new T.Camera();
  const supportsFloatRT =
    gl.extensions.has("EXT_color_buffer_float") ||
    gl.extensions.has("EXT_color_buffer_half_float");
  const type = supportsFloatRT ? T.HalfFloatType : T.UnsignedByteType;
  const targets = [0, 1, 2].map(
    (index) =>
      new T.WebGLRenderTarget(1, 1, {
        type,
        depthBuffer: index !== 2,
        samples: index === 2 ? 0 : msaaSamples,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      }),
  );
  const pyramid = Array.from(
    { length: preset.blurLevels },
    () =>
      new T.WebGLRenderTarget(1, 1, {
        depthBuffer: false,
        type,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      }),
  );
  const filter = (fragmentShader: string) => {
    const scene = new T.Scene();
    const uniforms = quad(
      scene,
      new T.ShaderMaterial({
        fragmentShader,
        vertexShader:
          "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
        uniforms: {
          tDiffuse: { value: null },
          uHalfPixel: { value: new T.Vector2() },
        },
      }),
    );
    return {
      scene,
      run: (src: T.WebGLRenderTarget, dst: T.WebGLRenderTarget) => {
        uniforms.tDiffuse.value = src.texture;
        uniforms.uHalfPixel.value.set(0.5 / src.width, 0.5 / src.height);
        gl.setRenderTarget(dst);
        gl.render(scene, cam);
      },
    };
  };
  const shrink = filter(downsample),
    expand = filter(upsample);
  const u = quad(
    post,
    new T.ShaderMaterial({
      uniforms: {
        fromScene: { value: null },
        blurred: { value: null },
        rays: { value: null },
        portrait: reel.moneyHand,
        toScene: { value: null },
        progress: { value: 0 },
        aspect: { value: 1 },
        tick: { value: 0 },
        stage: { value: 0 },
        positionOnTrack: { value: 0 },
      },
      vertexShader:
        "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: lens,
    }),
  );
  const goal = new T.Vector2(0, 0),
    mouse = goal.clone();
  let drag = false,
    x = 0,
    y = 0,
    frame = 0,
    disposed = false,
    started = false,
    playing = false;
  const quality = frameBudget(preset, resize);
  function resize() {
    const w = Math.max(1, el.clientWidth),
      h = Math.max(1, el.clientHeight);
    const budgetDpr = Math.sqrt(preset.maxPixels / (w * h));
    const targetDpr =
      Math.min(devicePixelRatio || 1, preset.maxDpr, budgetDpr) * quality.scale;
    gl.setPixelRatio(Math.max(0.75, targetDpr));
    gl.setSize(w, h);
    u.aspect.value = w / h;
    pyramid.forEach((t, i) =>
      t.setSize(
        Math.max(1, gl.domElement.width >> (i + 1)),
        Math.max(1, gl.domElement.height >> (i + 1)),
      ),
    );
    targets.forEach((t) =>
      t.setSize(gl.domElement.width, gl.domElement.height),
    );
    (window as unknown as Record<string, unknown>).__AEVION_QUALITY__ = {
      preset: preset.name,
      tier: quality.tier,
      scale: quality.scale,
      gpu: gpuName,
      devicePixelRatio: window.devicePixelRatio || 1,
      effectiveDpr: +gl.getPixelRatio().toFixed(3),
      css: `${w}x${h}`,
      buffer: `${gl.domElement.width}x${gl.domElement.height}`,
      msaaSamples,
      anisotropy: maxAnisotropy,
      renderTargetType: type === T.HalfFloatType ? "HalfFloat" : "UnsignedByte",
      blurLevels: quality.blur,
    };
  }
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  function move(e: PointerEvent) {
    goal.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    if (drag && travel.position > 4.85) {
      reel.mapState.x = T.MathUtils.clamp(
        reel.mapState.x + (x - e.clientX) * 0.004,
        -1,
        1,
      );
      reel.mapState.y = T.MathUtils.clamp(
        reel.mapState.y + (e.clientY - y) * 0.005,
        -1,
        1,
      );
    }
    x = e.clientX;
    y = e.clientY;
  }
  function down(e: PointerEvent) {
    if ((e.target as Element).closest("button,a,dialog")) return;
    move(e);
    drag = true;
    travel.tracing = true;
    reel.setTracing(true);
  }
  function up() {
    drag = false;
    travel.tracing = false;
    reel.setTracing(false);
  }
  function zoom(e: Event) {
    const step = (e as CustomEvent<number>).detail;
    reel.mapState.zoom = T.MathUtils.clamp(reel.mapState.zoom + step, 1, 2.8);
  }
  const events = new AbortController(),
    options = { signal: events.signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", down, options);
  window.addEventListener("pointerup", up, options);
  window.addEventListener("pointercancel", up, options);
  window.addEventListener("cityzoom", zoom, options);
  el.addEventListener("webglcontextlost", fail, options);
  const stick = new T.Vector2();
  window.addEventListener(
    "citystick",
    (e) => stick.fromArray((e as CustomEvent<number[]>).detail),
    options,
  );
  window.addEventListener(
    "cityreset",
    () => Object.assign(reel.mapState, { x: 0, y: 0, zoom: cityZoom }),
    options,
  );
  let previous = 0;
  function draw(ms: number) {
    if (disposed) return;
    const time = ms / 1000,
      p = travel.position,
      i = Math.floor(p),
      d = p - i;
    const dt = Math.min(0.1, time - previous);
    if (previous) quality.sample(ms - previous * 1000);
    previous = time;
    if (started) reel.advance(travel.requested, fail);
    // Carry the final pose into the next shot and ease out interrupted holds.
    const leaving = travel.departure;
    if (
      leaving >= 0 &&
      (p > leaving + 0.6 ||
        p < leaving - 0.4 ||
        performance.now() - travel.departureTime > 3000)
    )
      travel.departure = -1;
    const target = travel.departure >= 0 ? 1 : travel.charge;
    travel.pose =
      target > travel.pose
        ? target
        : T.MathUtils.lerp(travel.pose, target, 1 - Math.exp(-dt * 13));
    if (travel.pose < 0.0001) travel.pose = 0;

    if (p > 4.85 && stick.lengthSq()) {
      const state = reel.mapState;
      state.x = T.MathUtils.clamp(state.x + stick.x * dt * 1.2, -1, 1);
      state.y = T.MathUtils.clamp(state.y + stick.y * dt * 1.2, -1, 1);
    }
    mouse.lerp(
      goal,
      p < 0.5 ? 1 - Math.pow(0.8, dt * 60) : 1 - Math.exp(-dt / 0.12),
    );
    u.positionOnTrack.value = p;
    const transition = T.MathUtils.clamp(
      (d - cuts[i][0]) / (cuts[i][1] - cuts[i][0]),
      0,
      1,
    );
    const shouldPlay = p > 1.28 && p < 2.72;
    if (playing !== shouldPlay) {
      playing = shouldPlay;
      if (playing) void reel.video.play().catch(() => {});
      else reel.video.pause();
    }
    if (transition < 1) {
      reel.draw(i, p, time, mouse, targets[0]);
      if (i === 0) {
        reel.frostU.tDiffuse.value = targets[0].texture;
        gl.setRenderTarget(targets[2]);
        gl.render(reel.ice, cam);
      }
    }
    if (transition > 0) reel.draw(i + 1, p, time, mouse, targets[1]);
    const primary = targets[transition === 1 ? 1 : i === 0 ? 2 : 0];
    u.fromScene.value = primary.texture;
    u.rays.value = p > 0.45 && p < 1.63 ? reel.gardenU.uAtlas.value : null;
    if (quality.blur && p > 0.49 && p < 3.18) {
      const activeLevels = Math.min(quality.blur, pyramid.length);
      for (let j = 0; j < activeLevels; j++) {
        shrink.run(j ? pyramid[j - 1] : primary, pyramid[j]);
      }
      for (let j = activeLevels - 1; j > 0; j--) {
        expand.run(pyramid[j], pyramid[j - 1]);
      }
      u.blurred.value = pyramid[0].texture;
    } else u.blurred.value = primary.texture;
    u.toScene.value = targets[1].texture;
    u.progress.value = transition === 1 ? 0 : transition;
    u.tick.value = time;
    u.stage.value = i;
    gl.setRenderTarget(null);
    gl.render(post, cam);
    reel.titles.draw(gl, p);
    if (!started) {
      started = true;
      travel.ready = true;
      void gl.compileAsync(shrink.scene, cam);
      void gl.compileAsync(expand.scene, cam);
      window.dispatchEvent(new Event("worldready"));
    }
    frame = requestAnimationFrame(draw);
  }
  Promise.all([
    reel.ready,
    gl.compileAsync(post, cam),
    gl.compileAsync(reel.ice, cam),
  ])
    .then(() => {
      if (!disposed) frame = requestAnimationFrame(draw);
    })
    .catch((error) => {
      if (!disposed) {
        console.error(error);
        fail();
      }
    });
  return () => {
    disposed = true;
    travel.ready = travel.tracing = false;
    travel.departure = -1;
    travel.pose = 0;
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    reel.dispose();
    targets.forEach((t) => t.dispose());
    pyramid.forEach((t) => t.dispose());
    for (const pass of [post, shrink.scene, expand.scene])
      pass.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    gl.dispose();
    gl.domElement.remove();
  };
}
export default function World({ fail, onProgress }: WorldProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      return build(root.current!, { fail, onProgress });
    } catch {
      fail();
    }
  }, []);
  return <div className="world" ref={root} aria-hidden />;
}
