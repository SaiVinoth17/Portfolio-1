import * as T from "three";
import maskVert from "./glass.vert?raw";
import maskFrag from "./mask.frag?raw";
import glass from "./glass.frag?raw";
const face = [
  [0.02, 0.4],
  [-0.06, -0.08],
  [0.08, -0.15],
  [-0.04, -0.05],
  [0.05, 0.2],
  [-0.08, -0.4],
  [0.05, -0.18],
];
const spins = [
  [0.1, -0.05, 0.15, 0.25, 0.2, -0.4],
  [0.05, 0.12, -0.3, -0.15, -0.25, 0.5],
  [-0.08, -0.1, 0.45, 0.2, 0.15, -0.6],
  [0.12, 0.08, -0.2, -0.1, 0.3, 0.35],
  [-0.05, -0.15, 0.55, 0.18, -0.2, -0.45],
  [0.15, 0.05, -0.1, -0.2, 0.1, 0.65],
  [-0.1, 0.12, 0.35, 0.15, -0.15, -0.55],
];
const rear = [
  [-0.72, -0.28, -1.8],
  [0.64, -0.2, -2],
  [-0.95, -0.28, -2.2],
  [0.86, -0.42, -1.9],
  [-0.4, -0.04, -2.45],
  [0.36, -0.62, -2.3],
  [-0.6, -0.56, -1.7],
  [0.72, -0.06, -2.55],
  [0.06, -0.12, -2.65],
];
const angles = [
  [0.3, 0.4, 0.2],
  [-0.25, 0.5, -0.35],
  [0.45, -0.3, 0.6],
  [-0.2, 0.35, 0.35],
  [0.55, -0.2, -0.45],
  [-0.4, 0.1, 0.65],
  [0.35, -0.5, -0.55],
  [-0.3, 0.45, 0.25],
  [0.2, -0.35, -0.4],
];
const scale = [1.65, 1.4, 1.9, 1.5, 1.25, 1.75, 1.35, 1.2, 1.1];
const quat = (v: number[]) =>
  new T.Quaternion().setFromEuler(new T.Euler(v[0], v[1], v[2]));
export function refraction(
  targetType: T.TextureDataType = T.HalfFloatType,
  msaaSamples = 0,
) {
  // `raw` holds only the backdrop sampled through normal-map refraction + dispersion,
  // so skipping MSAA on `raw` cuts Stage 2 bandwidth & VRAM sharply with no silhouette loss.
  // Outer shard edges/captions still render cleanly into the MSAA destination `target`.
  const raw = new T.WebGLRenderTarget(1, 1, {
      type: targetType,
      samples: 0,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    }),
    mask = new T.WebGLRenderTarget(1, 1, {
      type: T.UnsignedByteType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
  void msaaSamples;
  const camera = new T.PerspectiveCamera(30, 1, 0.01, 10);
  const foreground = new T.Scene(),
    background = new T.Scene(),
    post = new T.Scene();
  const material = new T.ShaderMaterial({
    vertexShader: maskVert,
    fragmentShader: maskFrag,
    side: T.DoubleSide,
  });
  const depth = new T.MeshBasicMaterial({ colorWrite: false });
  const u = {
    tDiffuse: { value: raw.texture },
    uNormalMask: { value: mask.texture },
    uRefractionMap: { value: null as T.Texture | null },
    uRefraction: { value: 0.25 },
    uDispersion: { value: 0.15 },
    uMapStrength: { value: 2 },
    uMapScale: { value: new T.Vector2(1, 1) },
    uTintColor: { value: new T.Vector3(1, 1, 1) },
    uFresnelPower: { value: 10 },
    uPixelSize: { value: new T.Vector2() },
    uEdgeHighlight: { value: 0.15 },
  };
  const shader = new T.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    depthTest: false,
    vertexShader:
      "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: glass,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  quad.frustumCulled = false;
  post.add(quad);
  const wobble = new T.Euler(),
    rot = new T.Quaternion();
  const print = { value: null as T.Texture | null };
  const captions = new T.Scene();
  function bind(root: T.Object3D) {
    root.removeFromParent();
    const regions = [
      [0, 0, 856, 381, 0.036, 30, -0.05],
      [881, 0, 860, 518, 0.072, 0, 0],
      [1765, 0, 735, 283, 0.0675, 0, -0.1],
      [0, 699, 1024, 363, 0.08, 20, 0],
      [1042, 737, 952, 502, 0.054, 0, 0],
      [563, 1073, 975, 370, 0.096, 0, 0],
    ];
    const pieces = [...root.children].map((o, k) => {
      const bg = o.name.startsWith("BG_"),
        i = Number(o.name.slice(-2)) - 1;
      const a = bg ? angles[i] : spins[i],
        turn = i % 2 ? 0.25 : -0.25;
      const start = quat(a),
        end = quat(bg ? [a[0] + turn, a[1] - 0.15, a[2] + turn] : a.slice(3));
      const [x, y, z] = bg
        ? rear[i]
        : [face[i][0], -0.66 - i * 0.22, -0.8 + face[i][1]];
      o.scale.setScalar(bg ? scale[i] : 1.275);
      (bg ? background : foreground).add(o);
      let label: T.Mesh | undefined;
      if (!bg && regions[i]) {
        const [u, v, w, h, size, spin, offset] = regions[i];
        const turn = i === 2 || i === 5;
        const sw = turn ? h : w,
          sh = turn ? w : h;
        const mat = new T.ShaderMaterial({
          uniforms: {
            print,
            rect: {
              value: new T.Vector4(u, 2048 - v - sh, sw, sh).divideScalar(2048),
            },
            turn: { value: turn },
          },
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: T.DoubleSide,
          vertexShader: `varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `uniform sampler2D print;uniform vec4 rect;uniform bool turn;varying vec2 coord;
          void main(){vec4 c=texture2D(print,rect.xy+rect.zw*(turn?vec2(coord.y,1.-coord.x):coord));
          gl_FragColor=vec4(pow(c.rgb,vec3(2.2)),c.a);}`,
        });
        const geometry = new T.PlaneGeometry((size * w) / h, size);
        geometry.rotateZ(T.MathUtils.degToRad(spin));
        geometry.translate(((size * w) / h) * offset, 0, 0.02);
        label = new T.Mesh(geometry, mat);
        label.scale.copy(o.scale);
        captions.add(label);
      }
      return { o, start, end, x, y, z, bg, k, label };
    });
    return (p: number, t: number, m: T.Vector2) => {
      const s = T.MathUtils.clamp(
        p < 2 ? (p - 1.66) / 0.68 : 0.5 + (p - 2) / 0.8,
        0,
        1,
      );
      for (const { o, start, end, x, y, z, bg, k, label } of pieces) {
        o.position.set(
          x + m.x * z * 0.027,
          y + (bg ? (s - 0.5) * 1.584 : s * 2.64) + m.y * z * 0.027,
          z,
        );
        wobble.set(
          0.1 * Math.sin(t * 0.33 + k),
          0.11 * Math.sin(t * 0.24 + k * 3),
          0.14 * Math.sin(t * 0.37 + k * 2),
        );
        o.quaternion
          .slerpQuaternions(start, end, s)
          .multiply(rot.setFromEuler(wobble));
        if (label) {
          label.position.copy(o.position);
          label.quaternion.copy(o.quaternion);
        }
      }
    };
  }
  function render(
    gl: T.WebGLRenderer,
    target: T.WebGLRenderTarget,
    scene: T.Scene,
    view: T.PerspectiveCamera,
    normal: T.Texture,
  ) {
    const { width: w, height: h } = target;
    if (raw.width !== w || raw.height !== h) raw.setSize(w, h);
    if (mask.width !== w || mask.height !== h) mask.setSize(w, h);
    u.uPixelSize.value.set(1 / w, 1 / h);
    u.uRefractionMap.value = normal;
    camera.aspect = view.aspect;
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    gl.setRenderTarget(raw);
    gl.render(scene, view);
    gl.setRenderTarget(mask);
    gl.render(foreground, camera);
    gl.autoClear = false;
    const backgroundPlane = scene.children.find((o) => o.renderOrder === -100);
    if (backgroundPlane) backgroundPlane.visible = false;
    scene.overrideMaterial = depth;
    gl.render(scene, view);
    scene.overrideMaterial = null;
    if (backgroundPlane) backgroundPlane.visible = true;
    gl.render(background, camera);
    gl.autoClear = true;
    gl.setRenderTarget(target);
    gl.render(post, camera);
    gl.autoClear = false;
    gl.render(captions, camera);
    gl.autoClear = true;
  }
  function dispose() {
    for (const s of [foreground, background, post])
      s.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
    captions.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    shader.dispose();
    material.dispose();
    depth.dispose();
    raw.dispose();
    mask.dispose();
  }
  async function warm(renderer: T.WebGLRenderer) {
    await Promise.all(
      [foreground, background, post].map((scene) =>
        renderer.compileAsync(scene, camera),
      ),
    );
  }
  function release() {
    raw.setSize(1, 1);
    mask.setSize(1, 1);
  }
  return { bind, material, render, dispose, warm, release, print };
}
