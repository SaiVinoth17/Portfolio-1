import * as T from "three";
import billVert from "./bill.vert?raw";
import billFrag from "./bill.frag?raw";
import dustVert from "./dust.vert?raw";
import dustFrag from "./dust.frag?raw";
import emberVert from "./ember.vert?raw";
import emberFrag from "./ember.frag?raw";
import { paperTime } from "./fields";
const notes = [
  {
    position: [0.022, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
    burnStart: 0.3,
    burnEnd: 1.5,
  },
  {
    position: [0.2, 0.05, -0.3],
    rotation: [15, -25, 35],
    scale: 0.8,
    burnStart: 0.15,
    burnEnd: 0.9,
  },
  {
    position: [-0.2, -0.15, -0.15],
    rotation: [-20, 45, -60],
    scale: 0.9,
    burnStart: 0.25,
    burnEnd: 1.25,
  },
  {
    position: [0.1, 0.1, 0.15],
    rotation: [25, -45, -40],
    scale: 1,
    burnStart: 0.1,
    burnEnd: 1.3,
  },
  {
    position: [0.05, -0.07, 0.6],
    rotation: [-15, 20, 30],
    scale: 0.85,
    burnStart: 0.2,
    burnEnd: 1.5,
  },
  {
    position: [-0.05, 0.3, -0.3],
    rotation: [-15, 20, 30],
    scale: 0.85,
    burnStart: 0.2,
    burnEnd: 1.5,
  },
  {
    position: [0.4, -0.2, -0.1],
    rotation: [30, -40, 20],
    scale: 0.75,
    burnStart: 0.35,
    burnEnd: 1.2,
  },
  {
    position: [-0.35, 0.25, -0.15],
    rotation: [-25, 35, -45],
    scale: 0.7,
    burnStart: 0.4,
    burnEnd: 1.3,
  },
  {
    position: [0.15, -0.3, -0.2],
    rotation: [40, -20, 55],
    scale: 0.65,
    burnStart: 0.45,
    burnEnd: 1.4,
  },
  {
    position: [-0.25, 0.15, -0.25],
    rotation: [-35, 50, -30],
    scale: 0.72,
    burnStart: 0.38,
    burnEnd: 1.25,
  },
];
const unit = (t: number) => T.MathUtils.clamp(t, 0, 1);
function air(scene: T.Scene, embers: boolean) {
  const geo = new T.BufferGeometry(),
    xyz = [],
    size = [],
    seed = [];
  let state = 919;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < (embers ? 215 : 340); i++) {
    if (embers)
      xyz.push(
        (rand() - 0.5) * 0.8,
        (rand() - 0.5) * 0.6,
        (rand() - 0.5) * 0.9,
      );
    else xyz.push((rand() - 0.5) * 3, (rand() - 0.5) * 3, 10 + rand() * 15);
    size.push(embers ? 5 + rand() * 7 : 15 + rand() * 20);
    seed.push(rand());
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("aSize", new T.Float32BufferAttribute(size, 1));
  geo.setAttribute("aSeed", new T.Float32BufferAttribute(seed, 1));
  const u = {
    uTime: { value: 0 },
    uZOffset: { value: 0 },
    uPixelRatio: { value: 1 },
    uOpacity: { value: 0 },
  };
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      vertexShader: embers ? emberVert : dustVert,
      fragmentShader: embers ? emberFrag : dustFrag,
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  scene.add(points);
  return (t: number, time: number, dpr: number) => {
    u.uTime.value = time;
    u.uPixelRatio.value = dpr;
    u.uZOffset.value = 67.5 * unit((t - 0.35) / 0.65);
    u.uOpacity.value = embers
      ? Math.min(unit((t-.055) / 0.075), unit((0.35 - t) / 0.15))
      : unit((t - 0.385) / 0.07) * (0.12 + 0.55 * unit((t - 0.8) / 0.15));
    points.visible = u.uOpacity.value > 0;
  };
}
export function banknotes(
  scene: T.Scene,
  atlas: T.Texture,
  gl: T.WebGLRenderer,
) {
  const geo = new T.PlaneGeometry(0.345, 0.15, 16, 8);
  const embers = air(scene, true),
    dust = air(scene, false);
  const planes = notes.map(
    ({ position, rotation, scale, burnStart, burnEnd }, i) => {
      const u = {
        uTexture: { value: atlas },
        uBurnProgress: { value: 0 },
        uBurnScale: { value: 4 },
        uEmberWidth: { value: 0.025 },
        uCharWidth: { value: 0.18 },
        uBurnDirection: { value: 1 },
        uAspect: { value: 2.3 },
        uEmberColor: { value: new T.Vector3(4, 0.75, 0.05) },
        uEmberTip: { value: new T.Vector3(6, 1.5, 0.25) },
        uCharColor: { value: new T.Vector3(0.02, 0.01, 0.01) },
        uSeed: { value: i * 0.33 },
        uBurnDelay: { value: 0 },
        uBurnSpeed: { value: 1 },
        uTime: { value: 0 },
        uWaveAmp: { value: 0.015 },
        uWaveFreq: { value: 8 },
        uTexOffset: { value: new T.Vector2(1474 / 2048, 1 - 1284 / 2048) },
        uTexScale: { value: new T.Vector2(574 / 2048, 1284 / 2048) },
        uTexRotate: { value: 1 },
      };
      const mesh = new T.Mesh(
        geo,
        new T.ShaderMaterial({
          uniforms: u,
          vertexShader: billVert,
          fragmentShader: billFrag,
          transparent: true,
          side: T.DoubleSide,
        }),
      );
      scene.add(mesh);
      mesh.position.fromArray(position);
      mesh.scale.setScalar(scale);
      const seed = (i * 0.618 + 0.46) % 1,
        [x, y, z] = rotation.map(T.MathUtils.degToRad);
      return (r: number, time: number) => {
        mesh.visible = r < 1;
        if (!mesh.visible) return;
        u.uTime.value = time;
        u.uBurnProgress.value = unit((r - burnStart) / (burnEnd - burnStart));
        if (!i) u.uWaveAmp.value = 0.015 * unit((r - 0.2) / 0.2);
        mesh.position.z = position[2] + r * (0.3 + seed * 0.7);
        const w = 1.5 * r;
        mesh.rotation.set(
          x + Math.sin(seed * 6.283 + r * 3) * w,
          y + Math.cos(seed * 4.1 + r * 2.5) * w,
          z + Math.sin(seed * 3.7 + r * 4) * w * 0.5,
        );
      };
    },
  );
  return (p: number, time: number) => {
    const t = paperTime(p);
    embers(t, time, gl.getPixelRatio());
    dust(t, time, gl.getPixelRatio());
    for (const update of planes) update(unit(t / 0.35), time);
  };
}
