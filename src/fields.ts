import * as T from "three";
import petalVert from "./petal.vert?raw";
import petalFrag from "./petal.frag?raw";
import sheetVert from "./sheet.vert?raw";
import sheetFrag from "./sheet.frag?raw";
import stripVert from "./strip.vert?raw";
import stripFrag from "./strip.frag?raw";

// Seed the captured particle distributions so scroll reversals and reloads are repeatable.
const unit = (n: number) => T.MathUtils.clamp(n, 0, 1);
const rect = ([x, y, w, h]: number[]) => [
  x / 2048,
  1 - (y + h) / 2048,
  w / 2048,
  h / 2048,
];
const petals = [
  [0, 1249, 256, 234],
  [256, 1249, 256, 311],
  [0, 1483, 256, 311],
  [256, 1560, 256, 311],
  ...Array.from({ length: 8 }, (_, i) => [
    986 + (i % 4) * 256,
    i < 4 ? 1243 : 1560,
    256,
    311,
  ]),
].map(rect);
export function flowerField(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  atlas: T.Texture,
) {
  const count = 490,
    base = new T.PlaneGeometry(1, 1, 6, 3),
    pos = base.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, 0.6 * (pos.getX(i) ** 2 + pos.getY(i) ** 2));
  const geo = new T.InstancedBufferGeometry();
  geo.setIndex(base.index);
  geo.setAttribute("position", pos);
  geo.setAttribute("uv", base.attributes.uv);
  geo.instanceCount = count;
  let seed = 5963;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const offsets = [],
    velocity = [],
    phase = [],
    uv = [],
    sizes = [],
    rot = [];
  for (let i = 0; i < count; i++) {
    offsets.push(
      3.4 * random() - 2.2,
      1.4 * random() - 0.7,
      2.2 * random() - 1.1,
    );
    const speed = 0.07 + 0.11 * random();
    velocity.push(
      -speed * 1.732 + (random() - 0.5) * 0.08,
      -speed,
      (random() - 0.5) * 0.08,
    );
    phase.push(random() * Math.PI * 2);
    uv.push(...petals[Math.floor(random() * 12)]);
    sizes.push(0.008 + 0.038 * random());
    rot.push(0.3 + 0.9 * random(), 0.3 + 0.9 * random());
  }
  for (const [name, values] of Object.entries({
    aOffset: offsets,
    aVelocity: velocity,
    aPhase: phase,
    aPetalRect: uv,
    aScale: sizes,
    aRotSpeed: rot,
  }))
    geo.setAttribute(
      name,
      new T.InstancedBufferAttribute(
        new Float32Array(values),
        values.length / count,
      ),
    );
  const u = {
    uTime: { value: 0 },
    uSwirlTime: { value: 0 },
    uAtlas: { value: atlas },
    uBounds: { value: new T.Vector3(1.7, 0.7, 1.1) },
    uBoundsCenter: { value: new T.Vector3(-0.5, 0, 0) },
    uEntry: { value: 0 },
    uOpacity: { value: 1 },
  };
  const obj = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: petalVert,
      fragmentShader: petalFrag,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  obj.frustumCulled = false;
  scene.add(obj);
  let last = 0;
  return (p: number, time: number) => {
    const dt = Math.min(0.06, time - last);
    last = time;
    const entry = unit((gardenTime(p) - 0.23) / 0.58);
    obj.visible = entry > 0;
    obj.position
      .set(0, 0, -0.7)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    u.uTime.value += dt;
    u.uSwirlTime.value +=
      dt *
      entry *
      entry *
      (3 - 2 * entry) *
      (1 + 1.7 * T.MathUtils.smoothstep(p, 1.14, 1.4));
    u.uEntry.value = entry;
  };
}
export const gardenTime = (p: number) =>
  unit(p < 1 ? ((p - 0.59) / 0.41) * 0.78 : 0.78 + ((p - 1) * 0.22) / 0.34);
export const paperTime = (p: number) =>
  unit(
    p < 3
      ? (p - 2.6) * 1.4
      : p < 3.26
        ? 0.56 + ((p - 3) * 0.388) / 0.26
        : 0.948 + (p - 3.26) * 0.65,
  );
function cutSheet() {
  const geo = new T.BufferGeometry(),
    verts = [],
    tex = [],
    strips = [],
    indices = [];
  for (let j = 0; j < 10; j++)
    for (let i = 0; i <= 32; i++) {
      const k = verts.length / 3;
      for (let b = 0; b < 2; b++) {
        verts.push(1.4 * (i / 32 - 0.5), (j + b) / 10 - 0.5, 0);
        tex.push(i / 32, (j + b) / 10);
        strips.push(j);
      }
      if (i < 32) indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  geo.setAttribute("aStripIndex", new T.Float32BufferAttribute(strips, 1));
  return geo;
}
const sheets = [
  { position: [0.6, -0.4, 6], rotation: [3.44, -0.2, 0.1], scale: 0.85 },
  { position: [0.7, 0.85, 9.5], rotation: [2.64, 0.4, -0.3], scale: 0.8 },
  { position: [-0.6, -0.7, 13.5], rotation: [3.74, -0.7, 0.5], scale: 0.82 },
  { position: [1, -0.35, 8], rotation: [2.84, 0.8, -0.6], scale: 0.88 },
  { position: [-0.85, 0.55, 15.5], rotation: [3.84, -0.5, 0.4], scale: 0.78 },
  { position: [0.4, -1.05, 11], rotation: [2.34, 0.3, -0.2], scale: 0.83 },
  { position: [-0.35, 0.75, 18], rotation: [3.54, 0.6, -0.5], scale: 0.8 },
  { position: [0.75, 0.3, 12.5], rotation: [2.54, -0.4, 0.7], scale: 0.86 },
  { position: [-1.05, -0.3, 7.5], rotation: [3.2, 0.6, -0.4], scale: 0.76 },
  { position: [0.3, 1.1, 14.5], rotation: [2.9, -0.8, 0.3], scale: 0.84 },
  { position: [-0.4, -1.2, 9], rotation: [3.6, 0.3, 0.6], scale: 0.79 },
  { position: [1.1, 0.6, 17], rotation: [2.5, -0.6, -0.5], scale: 0.87 },
  { position: [0.07, -0.55, 20], rotation: [3.3, 0.9, 0.2], scale: 0.81 },
  { position: [-1.2, 0.2, 10.5], rotation: [2.7, -0.3, 0.8], scale: 0.75 },
  { position: [0.55, 0.7, 21.5], rotation: [3.5, -0.4, -0.7], scale: 0.83 },
  { position: [-0.75, -0.9, 18.5], rotation: [2.8, 0.7, 0.4], scale: 0.77 },
];
const strips = [
  { position: [0.25, -0.15, 12], rotation: [3.3, 0.1, 3.19], scale: 0.3 },
  { position: [-0.2, 0.25, 13.5], rotation: [3, -0.3, 3.34], scale: 0.28 },
  { position: [0.3, -0.2, 15], rotation: [3.5, 0.4, 2.99], scale: 0.25 },
  { position: [-0.3, 0.35, 16.5], rotation: [2.9, -0.2, 3.44], scale: 0.3 },
  { position: [0.2, -0.25, 18], rotation: [3.4, 0.3, 3.04], scale: 0.26 },
  { position: [-0.2, 0.1, 19.5], rotation: [3.1, -0.5, 3.39], scale: 0.28 },
];
const sheetUV = [
  [0, 0],
  [658, 0],
  [1316, 0],
  [0, 512],
  [0, 1024],
  [0, 1536],
  [658, 1536],
  [1316, 1536],
].map((x) => [...x, 658, 512]);
const stripUV = [
  [0, 0, 492, 912],
  [492, 0, 492, 912],
  [982, 0, 492, 912],
  [0, 911, 491, 1137],
  [492, 913, 490, 1135],
  [983, 912, 491, 911],
];
export function paperField(
  scene: T.Scene,
  atlas: T.Texture,
  matcap: T.Texture,
  torn: boolean,
) {
  const geo = torn ? new T.PlaneGeometry(1, 1.8, 16, 16) : cutSheet();
  const frames = torn ? stripUV : sheetUV;
  const pieces = (torn ? strips : sheets).map(
    ({ position, rotation, scale }, i) => {
      const seed = (i * 0.618034 + 0.223) % 1;
      const [x, y, w, h] = rect(frames[i % frames.length]);
      const uniforms = {
        uTexture: { value: atlas },
        uMatcap: { value: matcap },
        uOpacity: { value: 0 },
        uSeed: { value: seed },
        uWaviness: { value: torn ? 0.012 + 0.008 * seed : 0.015 + 0.01 * seed },
        uMatcapStrength: { value: 1 },
        uBrightness: { value: torn ? 1.15 : 1.35 },
        uTime: { value: 0 },
        uTexOffset: { value: new T.Vector2(x, y) },
        uTexScale: { value: new T.Vector2(w, h) },
        uShredProgress: { value: 0 },
        uNumStrips: { value: 10 },
      };
      const mesh = new T.Mesh(
        geo,
        new T.ShaderMaterial({
          uniforms,
          vertexShader: torn ? stripVert : sheetVert,
          fragmentShader: torn ? stripFrag : sheetFrag,
          transparent: true,
          side: T.DoubleSide,
        }),
      );
      mesh.scale.set(scale, torn ? (scale * h) / (w * 1.8) : scale, scale);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, uniforms, position, rotation, seed };
    },
  );
  return (p: number, time: number) => {
    const t = paperTime(p),
      drift = 67.5 * unit((t - 0.35) / 0.65),
      fold = T.MathUtils.smootherstep(t, 0.2, 0.95);
    for (const {
      mesh,
      uniforms,
      position: [x, y, z],
      rotation: [a, b, c],
      seed,
    } of pieces) {
      const spread = torn ? 1 : 0.95 - 0.1 * fold,
        spin = torn ? 0 : 2 * fold;
      mesh.position.set(x * spread, y * spread, z + drift);
      mesh.rotation.set(
        a +
          Math.sin(time * 0.3 + seed * 6.283) * 0.12 +
          Math.sin(seed * 6.283 + fold * 4) * spin,
        b +
          Math.sin(time * 0.25 + seed * 4.1) * 0.15 +
          Math.cos(seed * 4.1 + fold * 3.5) * spin,
        c +
          Math.sin(time * 0.2 + seed * 3.7) * 0.08 +
          Math.sin(seed * 3.7 + fold * 5) * spin * 0.6,
      );
      uniforms.uTime.value = time;
      uniforms.uShredProgress.value = unit((t - 0.45) / 0.45) * 2.5;
      uniforms.uOpacity.value = T.MathUtils.smoothstep(t, 0.39, 0.485) *
        (1 - T.MathUtils.smoothstep(t, torn ? 0.82 : 0.49, torn ? 0.95 : 0.61));
      mesh.visible = t > 0.43 && t < 0.95;
    }
  };
}
