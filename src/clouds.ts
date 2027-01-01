import * as T from "three";
const slices = [
  [0, 0, 1019, 570],
  [1028, 0, 1020, 569],
  [0, 584, 973, 377],
  [928, 1076, 1120, 411],
  [0, 1487, 973, 515],
  [1053, 1497, 995, 505],
];
const layers = [
  [1.5, 1, 1.5, 2.6],
  [3, 3, 2.2, 3.8],
  [5, 5, 2.8, 5],
  [7, 8, 3.6, 6.2],
  [9.5, 12, 4.4, 7.4],
  [12, 24, 5.2, 8.6],
  [15, 26, 6, 9.8],
  [18, 27, 7, 11],
  [21, 27, 8, 12.5],
  [24, 25, 9, 14],
  [27.5, 22, 10, 15.5],
  [31, 18, 11, 17],
  [34, 15, 12, 18.5],
  [37, 12, 13, 20],
  [40, 10, 14, 21.5],
  [43, 8, 15, 23],
  [46, 6, 16, 24.5],
];
const clamp = (x: number) => T.MathUtils.clamp(x, 0, 1);
export const skyTime = (p: number) =>
  clamp(
    p < 4
      ? ((p - 3.66) * 0.5) / 0.34
      : p < 4.38
        ? 0.5 + ((p - 4) * 126) / (368 * 0.38)
        : 310 / 368 + ((p - 4.38) * 58) / (368 * 0.42),
  );

export function makeClouds(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  map: T.Texture,
) {
  let seed = 2048;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const data = layers.flatMap(([depth, count, lo, hi]) =>
    Array.from({ length: count }, () => {
      const slot = Math.floor(rand() * 6),
        z = -depth + rand() - 0.5,
        dist = Math.abs(z);
      return {
        slot,
        z,
        dist,
        x: (rand() * 2 - 1) * dist * 0.55,
        y: (rand() * 2 - 1) * dist * 0.42,
        w: lo + (hi - lo) * rand(),
        rot: (rand() - 0.5) * 0.5,
        phase: rand() * 6.283,
        rate: 0.25 + rand() * 0.45,
        amp: 0.2 + rand() * 0.4,
      };
    }),
  );
  const groups = slices.map(([x, y, w, h], i) => {
    const batch = data.filter((o) => o.slot === i);
    const geo = new T.PlaneGeometry(),
      opacity = new T.InstancedBufferAttribute(
        new Float32Array(batch.length),
        1,
      );
    geo.setAttribute("aOpacity", opacity.setUsage(T.DynamicDrawUsage));
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        atlas: { value: map },
        rect: {
          value: new T.Vector4(
            x / 2048,
            1 - (y + h) / 2048,
            w / 2048,
            h / 2048,
          ),
        },
      },
      vertexShader:
        "attribute float aOpacity;varying float alpha;varying vec2 vUv;void main(){alpha=aOpacity;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);if(alpha<.001)gl_Position=vec4(2.,2.,2.,1.);}",
      fragmentShader:
        `uniform sampler2D atlas;
         uniform vec4 rect;
         varying float alpha;
         varying vec2 vUv;
         void main(){
           vec4 c=texture2D(atlas,rect.xy+vUv*rect.zw);
           vec3 light=mix(vec3(.90,.94,.98),vec3(1.),smoothstep(.15,.94,vUv.y));
           gl_FragColor=vec4(mix(pow(c.rgb,vec3(2.2))*light,vec3(1.),.34),c.a*alpha);
         }`,
    });
    const mesh = new T.InstancedMesh(geo, mat, batch.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4 + i;
    scene.add(mesh);
    return { batch, mesh, opacity, ratio: h / w };
  });
  const tmp = new T.Object3D();
  let last = 0,
    vel = 0,
    prev = 0,
    drift = 6;
  return (p: number, time: number) => {
    const u = skyTime(p),
      dt = Math.min(0.07, time - last);
    last = time;
    vel +=
      ((u - prev) / Math.max(dt, 0.001) - vel) * (1 - Math.pow(0.92, 60 * dt));
    prev = u;
    drift += dt * (1.2 + vel * 3);
    const flight = u * u * (3 - 2 * u) * 30,
      fade = clamp((1 - u) * 10) ** 2;
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    for (const { batch, mesh, opacity, ratio } of groups) {
      batch.forEach((o, j) => {
        const z = o.z - 6 + flight + o.amp * Math.sin(time * o.rate + o.phase);
        const half = o.dist + 6,
          x =
            T.MathUtils.euclideanModulo(
              o.x + drift / (o.dist * 0.08 + 1) + half,
              2 * half,
            ) - half;
        const v = tangent * Math.max(0.5, -z),
          h = v * camera.aspect;
        const alpha =
          (1 - 0.70 * clamp((u - 0.18) / 0.49)) *
          fade *
          clamp((-z - 0.3) / 1.7) *
          clamp((z + 62) / 52) *
          clamp((1.35 - Math.abs(x) / h) / 0.35) *
          clamp((1.35 - Math.abs(o.y) / v) / 0.35);
        tmp.position.set(x, o.y, z);
        tmp.rotation.z = o.rot;
        tmp.scale.set(o.w, o.w * ratio, 1);
        tmp.updateMatrix();
        mesh.setMatrixAt(j, tmp.matrix);
        opacity.setX(j, alpha);
      });
      mesh.instanceMatrix.needsUpdate = opacity.needsUpdate = true;
    }
  };
}
