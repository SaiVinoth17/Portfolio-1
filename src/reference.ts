import { buildings } from "./companies";
import { citySigns } from "./citySigns";
import { coinOrbit } from "./coinOrbit";
import { lettering } from "./lettering";
import { mapLimited, uploadQueue } from "./stream";
import { banknotes } from "./banknotes";
import { skyTime, makeClouds } from "./clouds";
import { refraction } from "./refraction";
import { flowerField, paperField, gardenTime, paperTime } from "./fields";
import { travel } from "./path";
import { tunnelMaterial } from "./tunnel";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import hand from "./hand.frag?raw";
import garden from "./garden.frag?raw";
import frost from "./frost.frag?raw";

const base = "/reference/assets/";
const screenVertex = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.9999,1.);}`;
const skinVertex = `
#include <common>
#include <skinning_pars_vertex>
varying vec2 vUv;
void main(){
 vUv=uv;
 #include <skinbase_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 #include <project_vertex>
}`;
const layers = [
  [2382, 19, 1714, 1714, 0.5, 0.555, 2.01, 1],
  [0, 1354, 1751, 547, 0.5, 0.28, 1.75, 0.4],
  [1760, 0, 269, 538, 0.305, 0.54, 1.1, 0.34],
  [2048, 0, 325, 629, 0.685, 0.54, 1.03, 0.28],
  [0, 819, 1751, 531, 0.5, 0.23, 1.82, 0.2],
  [0, 2, 1751, 815, 0.5, 0, 1.94, 0],
];
const smooth = T.MathUtils.smoothstep;
const unit = (x: number) => T.MathUtils.clamp(x, 0, 1);
const vec = (x = 0, y = 0) => new T.Vector2(x, y);
function shader(
  fragmentShader: string,
  values: Record<string, unknown>,
  vertexShader = screenVertex,
) {
  const uniforms = Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, { value }]),
  );
  return new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
}
export function quad(scene: T.Scene, mat: T.ShaderMaterial) {
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  mat.depthWrite = false;
  mat.depthTest = false;
  scene.add(mesh);
  return mat.uniforms;
}
export const cityZoom = 1.0;
export function production(
  gl: T.WebGLRenderer,
  onProgress: (value: number) => void,
  anisotropy = gl.capabilities.getMaxAnisotropy(),
) {
  const draco = new DRACOLoader()
    .setDecoderPath({
      js: "/reference/vendor/draco/draco_wasm_wrapper.js",
      wasm: "/reference/vendor/draco/draco_decoder.wasm",
    })
    .setWorkerLimit(2);
  const ktx = new KTX2Loader()
    .setTranscoderPath("/reference/vendor/basis/")
    .setWorkerLimit(2)
    .detectSupport(gl);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const textures = new Set<T.Texture>(),
    materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>();
  const mixers: T.AnimationMixer[] = [];
  const scenes = Array.from({ length: 6 }, () => new T.Scene());
  const cameras = scenes.map(() => new T.PerspectiveCamera(41, 1, 0.001, 200));
  const updates: ((p: number, t: number, mouse: T.Vector2) => void)[][] =
    scenes.map(() => []);
  const uploads = uploadQueue(gl);
  const jobs = scenes.map(() => [] as (() => Promise<unknown>)[]);
  const loading: Promise<void>[] = [];
  const loaded = new Set<number>();

  let closed = false;
  async function decode(path: string): Promise<T.Texture> {
    const url = base + path;
    if (path.endsWith(".ktx2")) return ktx.loadAsync(url);
    if (typeof createImageBitmap !== "function")
      return new T.TextureLoader().loadAsync(url);
    const response = await fetch(url);
    if (!response.ok) throw Error("Failed to load " + path);
    const bitmap = await createImageBitmap(await response.blob(), {
      imageOrientation: path.endsWith("paper-light.png") ? "none" : "flipY",
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
    });
    const texture = new T.Texture(bitmap);
    texture.addEventListener("dispose", () => bitmap.close());
    texture.needsUpdate = true;
    return texture;
  }
  function texture(
    index: number,
    path: string,
    apply: (map: T.Texture) => void,
  ) {
    jobs[index].push(() =>
      decode(path).then((map) => {
        if (closed) {
          map.dispose();
          return;
        }
        textures.add(map);
        // Anisotropic filtering benefits oblique surfaces, not screen-space lookups.
        if (/world|board-certificates|leather-money|shards-petals|human_hands/.test(path))
          map.anisotropy = anisotropy;
        // The aerial view can already be drawing when the city finishes decoding.
        // Publish that sampler only after its scheduled transfer has completed.
        if (index === 5) {
          return uploads.add(map).then(() => {
            if (!closed) apply(map);
          });
        }
        apply(map);
        return uploads.add(map);
      }),
    );
  }
  function model(
    index: number,
    file: string,
    material: T.Material | null,
    setup: (group: T.Group, scrub: (v: number) => void) => void,
  ) {
    jobs[index].push(() =>
      loader.loadAsync(base + file + ".glb").then((gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (o instanceof T.Mesh) {
            if (closed) {
              o.geometry.dispose();
              o.material.dispose();
              return;
            }
            if (!o.geometry.attributes.normal)
              o.geometry.computeVertexNormals();
            if (material) {
              o.material.dispose();
              o.material = material;
            } else o.visible = false;
            o.frustumCulled = false;
          }
        });
        if (closed) return;
        scenes[index].add(root);
        const mixer = new T.AnimationMixer(root);
        mixers.push(mixer);
        const actions = gltf.animations.map((clip) => {
          const a = mixer.clipAction(clip);
          a.play();
          a.paused = true;
          return a;
        });
        setup(root, (v) => {
          for (const a of actions)
            a.time = T.MathUtils.clamp(v, 0, 1) * a.getClip().duration;
          mixer.update(0);
        });
      }),
    );
  }
  const pointer = vec();
  const gardenU = quad(
    scenes[1],
    shader(garden, {
      uParallaxOn: 1,
      uParallaxSlot: 0,
      uOpacity: 1,
      uProgress: 0,
      uParallax: pointer,
      uParallaxAmp: 0.025,
      uViewportAspect: 1,
      uGardenBright: 1,
      uGardenWhitewash: 0.05,
      uGardenBloom: 0.15,
      uAtlas: null,
      tDiffuse: null,
      uTextureA: null,
      uTextureB: null,
      uLayerRect: layers.map(
        ([x, y, w, h]) =>
          new T.Vector4(x / 4096, 1 - (y + h) / 2661, w / 4096, h / 2661),
      ),
      uLayerCenter: layers.map((a) => vec(a[4], a[5])),
      uLayerDepth: layers.map((a) => a[7]),
      uLayerHalfSize: layers.map((a) =>
        vec(a[2], a[3]).multiplyScalar(a[6] / 3502),
      ),
    }),
  );
  texture(
    1,
    "atlases/garden-godrays.ktx2",
    (map) => (gardenU.uAtlas.value = map),
  );
  const mint = new T.MeshMatcapMaterial({ side: T.DoubleSide });
  // Separate material so the garden reveal cannot dim the loader on replay.
  const reachingHand = new T.MeshMatcapMaterial({ transparent: true, side: T.FrontSide });
  const reach = (p: number) => smooth(gardenTime(p), .78, .97);
  // Sculpted jade-porcelain Fresnel rim + pond-reflected cyan bounce on lower knuckles.
  const applyJadeRim = (mat: T.MeshMatcapMaterial) => {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        `{
          vec3 nrm = normalize(vNormal);
          float rim = pow(1.0 - clamp(abs(nrm.z), 0.0, 1.0), 2.1);
          float low = smoothstep(0.2, -0.8, nrm.y);
          vec3 bounce = mix(vec3(0.12, 0.44, 0.28), vec3(0.18, 0.62, 0.60), low);
          gl_FragColor.rgb = mix(gl_FragColor.rgb * 0.94, gl_FragColor.rgb * 1.16 + bounce, rim * 0.48);
        }
        #include <dithering_fragment>`,
      );
    };
  };
  applyJadeRim(mint);
  applyJadeRim(reachingHand);
  texture(0, "textures/matcap-hand.webp", (map) => {
    map.colorSpace = T.SRGBColorSpace;
    reachingHand.matcap = map;
    reachingHand.needsUpdate = true;
    mint.matcap = map;
    mint.needsUpdate = true;
  });
  function skin() {
    const m = shader(
      hand,
      {
        uTextureA: null,
        uTextureB: null,
        uAlphaMap: null,
        uRippleTime: 0,
        uRippleIntensity: 0,
        uRippleResolution: vec(),
        uRippleHw: 0.085,
        uTexOffsetA: vec(),
        uTexOffsetB: vec(),
        uTexScaleA: vec(0.25, -0.25),
        uTexScaleB: vec(0.25, -0.25),
        uAlphaOffset: vec(0.75, 0.25),
        uAlphaScale: vec(0.25, -0.25),
        uProgress: 0,
        uOpacity: 1,
      },
      skinVertex,
    );
    m.defines = { USE_RIPPLE: 1 };
    m.transparent = true;
    m.premultipliedAlpha = true;
    m.side = T.DoubleSide;
    return m;
  }
  const skins = [skin(), skin()];
  texture(1, "atlases/human_hands.ktx2", (map) => {
    for (const m of skins)
      for (const name of ["uTextureA", "uTextureB", "uAlphaMap"])
        m.uniforms[name].value = map;
  });
  const handFrames = [
    [216, 340, 405, 435],
    [0, 20, 35, 110, 150, 180, 235, 310, 380, 395, 405],
  ];
  const phase = (i: number, p: number) => {
    if (i === 1) {
      const hold = travel.pose;
      const pressure = hold < 0.5 ? 4 * hold ** 3 : 1 - 4 * (1 - hold) ** 3;
      return (
        0.7 * T.MathUtils.clamp((gardenTime(p) - 0.01) / 0.99, 0, 1) +
        0.3 * Math.max(pressure, smooth(p, 1.34, 1.54))
      );
    }
    // Enter on the fingertip close-up and pull back as the shards rise.
    if (p < 1.66) return .03 * smooth(p, 1.49, 1.66);
    const glass = p < 2 ? Math.max(0, p - 1.69) / .62 : .5 + (p - 2) / .8;
    return T.MathUtils.lerp(.03, .903, unit(glass));
  };
  let lastRig = -1;
  const rigPhase = [0, 0, 0];
  for (const i of [1, 2]) {
    updates[i].push((p, t) => {
      const frame = phase(i, p);
      if (i === 1) {
        rigPhase[i] = frame;
        return;
      }
      const dt = t - lastRig;
      lastRig = t;
      rigPhase[i] =
        dt > 0.25 || p < 1.66
          ? frame
          : T.MathUtils.lerp(rigPhase[i], frame, 1 - Math.pow(0.85, dt * 60));
    });
    const m = skins[i - 1];
    model(i, "models/human_hand_" + i, m, (_, scrub) =>
      updates[i].push((p) => {
        const f = rigPhase[i];
        m.uniforms.uRippleTime.value = travel.pose * 3;
        m.uniforms.uRippleIntensity.value = i === 1 ? travel.pose : 0;
        m.uniforms.uOpacity.value = i === 2 ? 1 - smooth(p, 2.36, 2.4) : reach(p);
        m.uniforms.uRippleHw.value = 0.75 - 0.55 * travel.pose;
        scrub(i === 1 ? f : (f * 16.33333333) / 15.54166667);
        const frames = handFrames[i - 1],
          frame = f * (i === 1 ? 557 : 490);
        let tile = i === 1 ? 0 : 4;
        for (let j = 1; j < frames.length; j++)
          tile += T.MathUtils.clamp(
            (frame - frames[j - 1]) / (frames[j] - frames[j - 1]),
            0,
            1,
          );
        const a = Math.floor(tile),
          b = Math.min(i === 1 ? 3 : 14, a + 1);
        m.uniforms.uTexOffsetA.value.set(
          (a % 4) / 4,
          1 - Math.floor(a / 4) / 4,
        );
        m.uniforms.uTexOffsetB.value.set(
          (b % 4) / 4,
          1 - Math.floor(b / 4) / 4,
        );
        m.uniforms.uProgress.value = tile - a;
      }),
    );
    model(i, "models/camera_" + i, null, (root, scrub) => {
      const source = root.getObjectByProperty(
        "isPerspectiveCamera",
        true,
      ) as T.PerspectiveCamera;
      const pos = new T.Vector3(),
        rot = new T.Quaternion(),
        offset = new T.Vector3();
      let lastTime = -1;
      updates[i].push((_, time, mouse) => {
        scrub(rigPhase[i]);
        const c = cameras[i];
        source.getWorldPosition(pos);
        source.getWorldQuaternion(rot);
        const lag =
          time - lastTime > 0.25
            ? 1
            : 1 - Math.pow(0.92, (time - lastTime) * 60);
        lastTime = time;
        offset.set(mouse.x * 0.032, mouse.y * 0.032, 0).applyQuaternion(rot);

        c.position.lerp(pos.add(offset), lag);
        c.quaternion.slerp(rot, lag);
        c.rotateY(mouse.x * 0.032 * lag);
        c.rotateX(-mouse.y * 0.032 * lag);
        if (i === 1) c.translateZ(-travel.pose * 0.03 * lag);
        c.fov = innerWidth <= 768 ? 40 : 30;
        c.updateProjectionMatrix();
      });
    });
  }
  model(1, "models/fancy_hand_2", reachingHand, (root, scrub) =>
    updates[1].push((p) => {
      reachingHand.opacity = reach(p);
      root.visible = reachingHand.opacity > 0;
      scrub(rigPhase[1]);
    }),
  );
  const trail = document.createElement("canvas");
  trail.width = 768;
  trail.height = 512;
  const ink = trail.getContext("2d")!;
  const trace = new T.CanvasTexture(trail);
  textures.add(trace);
  // Put the studio mark behind the ice so it refracts with the hand.
  const mark = document.createElement("canvas");
  mark.width = 1024;
  mark.height = 256;
  const label = new T.CanvasTexture(mark);
  textures.add(label);
  const paintMark = () => {
    const ctx = mark.getContext("2d")!;
    ctx.clearRect(0, 0, mark.width, mark.height);
    ctx.font = "bold 254px Supply, sans-serif";
    ctx.fillStyle = "white";
    ctx.fillText("AEVION", 10, 220, 1000);
    label.needsUpdate = true;
  };
  paintMark();
  document.fonts.load("254px Supply").then(() => {
    if (!closed) paintMark();
  });
  const ice = new T.Scene();
  const frostU = quad(
    ice,
    shader(frost, {
      tDiffuse: null,
      uTrailTexture: trace,
      uMark: label,
      uFrostTexture: null,
      uIceNormalTxt: null,
      uFrostCoverScale: vec(1, 1),
      uFrostShift: vec(),
      uNormalBias: vec(),
      uAspect: 1,
      uHasFrostTexture: 1,
      uHasIceNormal: 1,
      uLoadProgress: 1,
      uDisplacement: 0.065,
      uOpacity: 1,
      uMelt: 0,
      uLightIntensity: 1,
      uCenterWhite: 0,
      uWhiteout: 0,
      uTrailWhite: 0,
    }),
  );
  texture(
    0,
    "textures/frost.webp",
    (map) => (frostU.uFrostTexture.value = map),
  );
  texture(
    0,
    "textures/frost_normal.webp",
    (map) => (frostU.uIceNormalTxt.value = map),
  );
  quad(
    scenes[0],
    shader(
      `varying vec2 vUv;void main(){gl_FragColor=vec4(mix(vec3(.075,.37,.28),vec3(.014,.11,.079),vUv.y)
        + vec3(.43,.54,.48)*exp(-4.3*dot(vUv-vec2(.5,-.13),vUv-vec2(.5,-.13))),1.);}`,
      {},
    ),
  );
  const cursor = new T.Vector3();
  let handEnter = -1;
  model(0, "models/loader_hand", mint, (root) =>
    updates[0].push((p, t, mouse) => {
      const c = cameras[0];
      cursor
        .set(mouse.x, mouse.y, 0.5)
        .unproject(c)
        .sub(c.position)
        .normalize()
        .multiplyScalar(2)
        .add(c.position);
      root.position.copy(cursor);
      root.position.y -=
        3 * (Math.max(0, 1 - Math.max(0, t - handEnter - 0.65) / 0.9) ** 3 + smooth(p, 0, 0.28));
      root.scale.setScalar(6);
    }),
  );
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = video.loop = video.playsInline = true;
  jobs[2].push(async () => {
    video.src = base + "videos/stage2_background_video-desktop.mp4";
    video.load();
  });
  const film = new T.VideoTexture(video);
  textures.add(film);
  const red = quad(
    scenes[2],
    shader(
      `varying vec2 vUv;uniform sampler2D film,velvet,poster;uniform float progress;
 uniform bool hasFrame;
 uniform vec2 cover;
 void main(){
   vec2 uv=vUv-.5;
   vec2 coord=uv*cover+.5;
   vec3 c=texture2D(velvet,coord).rgb;
   if(progress<1.) {
     vec3 frame=hasFrame ? texture2D(film,coord).rgb : texture2D(poster,coord).rgb;
     c=mix(frame,c,progress);
   }
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2))+.066*vec3(1.,.025,.009)*exp(-4.*length(uv)),1.);}`,
      { film, poster: null, velvet: null, progress: 0, cover: vec(1, 1), hasFrame: false },
    ),
  );
  texture(2, "textures/stage2-poster.webp", (m) => {
    m.generateMipmaps = false;
    m.minFilter = T.LinearFilter;
    red.poster.value = m;
  });
  texture(2, "textures/stage2_background2.webp", (m) => (red.velvet.value = m));
  // Procedural studio environment map (zero download bytes) gives Stage 2 glass shards
  // crisp warm-crimson + cool-sky specular reflections instead of flat metalness gray.
  const envCanvas = document.createElement("canvas");
  envCanvas.width = 128;
  envCanvas.height = 64;
  const ectx = envCanvas.getContext("2d")!;
  const eg = ectx.createLinearGradient(0, 0, 0, 64);
  eg.addColorStop(0, "#d8f0ff");
  eg.addColorStop(0.45, "#2b1012");
  eg.addColorStop(1, "#6b1210");
  ectx.fillStyle = eg;
  ectx.fillRect(0, 0, 128, 64);
  ectx.fillStyle = "rgba(255,245,235,0.95)";
  ectx.fillRect(14, 8, 22, 10);
  ectx.fillRect(88, 12, 18, 8);
  const envTex = new T.CanvasTexture(envCanvas);
  envTex.mapping = T.EquirectangularReflectionMapping;
  envTex.colorSpace = T.SRGBColorSpace;
  const pmrem = new T.PMREMGenerator(gl);
  const studioEnv = pmrem.fromEquirectangular(envTex);
  scenes[2].environment = studioEnv.texture;
  envTex.dispose();
  pmrem.dispose();
  textures.add(studioEnv.texture);

  const glass = new T.MeshPhysicalMaterial({
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.24,
    color: 0xe8f6ff,
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    reflectivity: 1,
    envMapIntensity: 1.5,
    depthWrite: false,
  });
  // Thin transparent fracture faces share a single double-sided draw.
  glass.forceSinglePass = true;
  scenes[2].add(new T.HemisphereLight(0xffffff, 0xff3022, 2.5));
  const lamp = new T.DirectionalLight(0xffbe89, 4);
  lamp.position.set(1, 3, 4);
  scenes[2].add(lamp);
  model(2, "models/stage2_glass-shatter", glass, (root, scrub) =>
    updates[2].push((p) => {
      root.visible = p < 1.78;
      scrub(smooth(p, 1.49, 1.76));
      red.progress.value = smooth(p, 2.34, 2.4);
    }),
  );

  const rtType =
    gl.extensions.has("EXT_color_buffer_float") ||
    gl.extensions.has("EXT_color_buffer_half_float")
      ? T.HalfFloatType
      : T.UnsignedByteType;
  const refractionPass = refraction(rtType);
  model(2, "models/glass_shards", refractionPass.material, (root) =>
    updates[2].push(refractionPass.bind(root)),
  );
  let certificate: T.Texture;
  const bore = tunnelMaterial();
  const foil = bore.material;
  texture(3, "textures/matcap-certificate.webp", (map) => {
    map.colorSpace = T.SRGBColorSpace;
    certificate = map;
  });
  model(3, "models/tunnel-draco", foil, (root) => {
    const chain = new T.Group();
    scenes[3].add(chain);
    chain.add(root);
    root.scale.setScalar(0.05);
    const bounds = new T.Box3().setFromObject(root),
      pitch = bounds.max.z - bounds.min.z;
    for (let i = 1; i < 8; i++) {
      const next = root.clone();
      next.position.z += i * pitch;
      chain.add(next);
    }
    const exit = new T.Mesh(
      new T.CircleGeometry(0.196, 64),
      new T.MeshBasicMaterial({
        color: 0xe4ffec,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    const light = new T.PointLight(0x9bc3ac, 0.1, 120, 1.5);
    scenes[3].add(light, exit);
    let pulse = 0,
      last = 0;
    updates[3].push((p, time) => {
      const c = cameras[3],
        u = bore.uniforms,
        t = paperTime(p),
        gate = T.MathUtils.clamp((p - 3.34) / 0.32, 0, 1);
      const cruise = T.MathUtils.clamp((t - 0.35) / 0.65, 0, 1),
        hold = smooth(travel.pose, 0, 1);
      c.fov = innerWidth <= 768 ? 40 : 30;
      c.updateProjectionMatrix();
      c.position.set(
        pointer.x * 0.016,
        pointer.y * 0.016,
        (t < 0.35
          ? 0.19 + (1.81 * (0.74 * t + (0.26 * t * t) / 0.35)) / 0.35
          : 2 + 90 * cruise) -
          0.34 * hold * unit((t - 0.9) / 0.1) * (1 - smooth(gate, 0, 0.5)) +
          gate * 10,
      );
      c.rotation.set(
        Math.PI * smooth(t, 0.35, 0.385),
        0,
        Math.PI * 0.5 * unit(t / 0.35),
      );
      chain.position.z =
        27 +
        67.5 * cruise +
        (0.65 - 34.6 * (1 - t)) *
          smooth(t, 0.88, 0.95) *
          (1 - smooth(gate, 0, 0.35));
      // Keep the distant vanishing point clear until the last caption recedes.
      foil.opacity = Math.max(smooth(t, .95, 1), smooth(hold, 0, .3));
      chain.visible = foil.opacity > 0;
      const aperture = innerWidth <= 768 ? .66 : .84;
      chain.scale.set(aperture, aperture, 1);
      exit.scale.setScalar(aperture * (.28 + .72 * foil.opacity));
      exit.visible = t >= 0.85;
      chain.rotation.z = -0.91 + gate * gate * 2.5;
      light.position.set(0, 0, c.position.z + 1.4);
      exit.position.set(0, 0, c.position.z + 5.6);
      const dt = Math.min(0.06, time - last);
      last = time;
      u.uPulseFreq.value = (1 + 0.3 * hold) / 10;
      pulse += dt * 6 * (1 + 2 * hold) * u.uPulseFreq.value;
      u.uPulseTime.value = pulse;
      u.uPulseGain.value = 6 * (1 + 1.5 * hold);
      u.uBandOrigin.value = chain.position.z;
      u.uPlaneGlowZ.value = c.position.z + 7;
      u.uPlaneGlowStrength.value = 0.72 + gate * 8;
      u.uPlaneGlowWidth.value = 1.7 + gate * 5.4;
    });
  });
  const tunnel = quad(
    scenes[3],
    shader(
      `varying vec2 vUv;uniform sampler2D mural,moneyHand;uniform float aspect,paper;
      void main(){
        vec2 q=(vUv-vec2(.5,1.))*vec2(aspect,1.);
        float r=min(1.,length(q));
        vec3 sky=mix(vec3(134,163,144),vec3(68,102,82),min(1.,r*2.));
        sky=mix(sky,vec3(34,52,42),max(0.,r*2.-1.));
        vec3 c=pow(texture2D(mural,vUv).rgb,vec3(2.2))*.3;
        vec2 handUV=(vUv-.5)*vec2(aspect,1.)*(1.05-paper)+vec2(.5,.53-paper*.65);
        vec4 hand=texture2D(moneyHand,clamp(handUV,0.,1.));
        float edge=1.-smoothstep(.43,.5,max(abs(handUV.x-.5),abs(handUV.y-.5)));
        c=mix(c,pow(hand.rgb,vec3(2.2)),edge*hand.a*smoothstep(.0,.063,paper)*(1.-smoothstep(.12,.23,paper)));
        c=mix(c,pow(sky/255.,vec3(2.2))*vec3(.026,.085,.047),smoothstep(.13,.35,paper));
        gl_FragColor=vec4(c*(1.-smoothstep(.55,.7,paper)),1.);
      }`,
      { mural: null, moneyHand: null, aspect: 1, paper: 0 },
    ),
  );
  texture(
    3,
    "textures/stage3_background1.webp",
    (m) => (tunnel.mural.value = m),
  );
  texture(3, "textures/stage3_money-hand.webp", (map) => {
    tunnel.moneyHand.value = map;
  });
  updates[3].push((p) => {
    tunnel.paper.value = paperTime(p);
    tunnel.aspect.value = cameras[3].aspect;
  });

  const titles = lettering();
  texture(1, "atlases/texts.ktx2", (map) => {
    map.colorSpace = T.NoColorSpace;
    titles.atlas.value = map;
  });
  texture(1, "atlases/shards-petals-coins.ktx2", (map) => {
    refractionPass.print.value = map;
    updates[1].push(coinOrbit(scenes[1], cameras[1], map));
    updates[1].push(flowerField(scenes[1], cameras[1], map));
  });
  const paperMaps: T.Texture[] = [];
  texture(3, "atlases/leather-money-shreds.ktx2", (map) => {
    updates[3].push(banknotes(scenes[3], map, gl));
    paperMaps[0] = map;
  });
  texture(3, "atlases/board-certificates.ktx2", (map) => {
    paperMaps[1] = map;
  });
  // Lazily construct the 1024x64 marquee banner and 3600x1800 (~26MB RGBA)
  // city sign decal sheet when Stage 4 loads, not during Stage 0 startup.
  let cityGraphicsReady = false;
  function ensureCityGraphics() {
    if (cityGraphicsReady || closed) return;
    cityGraphicsReady = true;
    const band = document.createElement("canvas");
    band.width = 1024;
    band.height = 64;
    const pen = band.getContext("2d")!;
    pen.font = "bold 48px monospace";
    pen.fillStyle = "white";
    pen.textAlign = "center";
    pen.fillText("Explore My Work    Explore My Work", 512, 49, 1010);
    const bannerTex = new T.CanvasTexture(band);
    bannerTex.wrapS = T.RepeatWrapping;
    bannerTex.anisotropy = Math.min(4, anisotropy);
    textures.add(bannerTex);
    const signsTex = citySigns();
    signsTex.anisotropy = anisotropy;
    textures.add(signsTex);
    aerial.banner.value = city.banner.value = bannerTex;
    aerial.signs.value = city.signs.value = signsTex;
    void uploads.add(bannerTex);
    void uploads.add(signsTex);
  }
  const plaza = `
    uniform sampler2D banner, signs;
    vec3 citySurface(sampler2D surface, vec2 uv) {
      vec4 decal = texture2D(signs, uv);
      return mix(texture2D(surface, uv).rgb, decal.rgb, decal.a);
    }
    uniform float clock;
    vec3 illuminate(vec3 c, vec2 uv, float reveal){
      vec2 q=(uv-.5)*vec2(2.,1.);
      float shaft = (1.-smoothstep(.10,.14,abs(q.x)))*smoothstep(-.025,.10,q.y)*(1.-smoothstep(.16,.32,q.y));
      float column=.55+.18*sin(q.x*434.+clock)+.07*cos(q.x*781.-clock);
      // Radiant emerald dome glow matching world.jpg while keeping dome louvers & signage sharp.
      vec3 glow=vec3(.28,.98,.34)*(.52*exp(-88.*dot(q,q))+shaft*column*.16)*reveal;
      float x=q.x/.118;
      float y=(q.y+.039*sqrt(max(0.,1.-x*x)))/.038+.5;
      float ink=texture2D(banner,vec2(asin(clamp(x,-1.,1.))*.15915+clock*.043,y)).a;
      ink*=(1.-smoothstep(.92,1.,abs(x)))*step(0.,y)*step(y,1.);
      return mix(c*mix(1.,.86,reveal)+glow,vec3(.008,.055,.018),ink*.82*reveal);
    }`;
  const aerial = quad(
    scenes[4],
    shader(
      `
   ${plaza} varying vec2 vUv;uniform sampler2D city;uniform float progress,aspect;
   void main(){
   vec2 uv=.5+(vUv-.5)*min(vec2(aspect*.5,2./aspect),1.)/(1.+1.52*smoothstep(0.,.61,progress));
   vec3 c=citySurface(city,uv);
   float d=length((vUv-.5)*vec2(aspect,1.));
   c=illuminate(c*(1.-.18*smoothstep(.28,.86,d)),uv,smoothstep(.994,1.,progress));
   gl_FragColor=vec4(mix(vec3(1.),c,smoothstep(.11,.45,progress)),1.);
   }`,
      { banner: null, signs: null, clock: 0, city: null, progress: 0, aspect: 1 },
    ),
  );
  texture(
    4,
    "atlases/" + (innerWidth < 700 ? "clouds-mobile" : "clouds") + ".ktx2",
    (map) => updates[4].push(makeClouds(scenes[4], cameras[4], map)),
  );
  updates[4].push((p) => {
    const cam = cameras[4];
    cam.position.set(0, 0, 0);
    cam.fov = innerWidth <= 768 ? 40 : 30;
    cam.updateProjectionMatrix();
    aerial.progress.value = skyTime(p);
    aerial.aspect.value = cam.aspect;
  });
  const city = quad(
    scenes[5],
    shader(
      `${plaza} varying vec2 vUv;uniform sampler2D city;uniform float aspect,zoom;uniform vec2 pan;
 void main(){vec2 size=min(vec2(aspect/2.,2./aspect),1.)/zoom;
 vec2 uv=.5+(vUv-.5)*size+pan*(1.-size)*.5;
 vec3 c=citySurface(city,uv);
 float d=length((uv-.5)*vec2(2.,1.))*zoom;
 gl_FragColor=vec4(illuminate(c*(1.-.18*smoothstep(.28,.86,d)),uv,1.),1.);}`,
      { banner: null, signs: null, clock: 0, city: null, aspect: 1, zoom: 1, pan: vec() },
    ),
  );
  texture(
    5,
    "atlases/world.ktx2",
    (map) => (aerial.city.value = city.city.value = map),
  );
  scenes[4].background = new T.Color(0xffffff);
  const occlusion = { value: null as T.Texture | null };
  const irradiance = { value: null as T.Texture | null };
  texture(4, "textures/paper-light.png", (map) => {
    map.flipY = false;
    map.generateMipmaps = false;
    map.minFilter = T.LinearFilter;
    irradiance.value = map;
  });
  const paper = ["angelfish", "goldfish", "wolf", "seal"];
  for (const [j, name] of paper.entries()) {
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        occlusion,
        irradiance,
        origin: {
          value: vec(j % 2, Math.floor(j / 2))
            .multiplyScalar(0.5)
            .addScalar(4 / 1024),
        },
        pigment: {
          value: new T.Color([0xff7856, 0xf5ad46, 0x286e67, 0xeccae8][j]),
        },
        key: { value: new T.Color(0xffe5c4) },
      },
      vertexShader: `
        #include <common>
        #include <skinning_pars_vertex>
        varying vec3 direction;
        varying vec2 surface;
        void main(){
          #include <beginnormal_vertex>
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <begin_vertex>
          #include <skinning_vertex>
          direction=mat3(modelMatrix)*objectNormal;
          surface=uv;
          #include <project_vertex>
        }`,
      fragmentShader: `
        uniform vec3 pigment,key;
        uniform vec2 origin;
        uniform sampler2D occlusion,irradiance;
        varying vec3 direction;
        varying vec2 surface;
        void main(){
          vec3 n=normalize(direction)*(gl_FrontFacing?1.:-1.);
          float facing=max(0.,dot(n,normalize(vec3(-3.,5.,2.))));
          vec2 lightUV=(vec2(facing,n.y*.5+.5)*127.+.5)/128.;
          vec4 light=texture2D(irradiance,lightUV);
          float ao=texture2D(occlusion,origin+clamp(surface,0.,1.)*(504./1024.)).r;
          // Tint the stock before lighting so even pale folds retain their shadows.
          vec3 stock=mix(vec3(1.),pigment,.46);
          // Cloud bounce fills recesses that the directional probe cannot see.
          vec3 bounce=vec3(.40,.47,.53)*(.9-.1*n.y);
          vec3 diffuse=mix(bounce,light.rgb,ao)+light.a*key*mix(.45,1.,ao);
          gl_FragColor=vec4(stock*diffuse,1.);
        }`,
    });
    model(4, "origami/" + name, mat, (root, scrub) => {
      const size = new T.Box3().setFromObject(root).getSize(new T.Vector3());
      root.scale.setScalar(0.96 / Math.max(size.x, size.y, size.z));
      updates[4].push((p, t) => {
        const angle =
          (j * Math.PI) / 2 + 0.4 + 0.06 * Math.sin(t * 0.35) + (p - 4) * 1.3;
        root.position.set(
          Math.cos(angle) * Math.min(2.3, cameras[4].aspect * 1.28),
          Math.sin(angle) * 1.08,
          -6 + Math.cos(angle) * 0.6 + (p - 4) * 13,
        );
        root.rotation.set(
          0.25 * Math.cos(angle),
          Math.sin(angle) * 0.8,
          0.24 * Math.sin(t + j),
        );
        root.scale.setScalar(
          (0.46 * smooth(p, 3.87, 3.99) * (1 - smooth(p, 4.08, 4.4))) /
            Math.max(size.x, size.y, size.z),
        );
        root.visible = p > 3.72 && p < 4.4;
        scrub(smooth(p, 3.7 + j * 0.04, 4.17 + j * 0.04));
      });
    });
  }
  texture(4, "atlases/folds.ktx2", (map) => {
    occlusion.value = map;
  });
  let last = 0;
  const previousPoint = vec();
  let hasPoint = false;
  const pins = Array.from(document.querySelectorAll<HTMLElement>(".city-pins > *"));
  const locations = [...buildings.map(({ roof }) => roof), [1210, 185]]
    .map(([x, y]) => [x / 1800, 1 - y / 900]);
  const mapState = { x: 0, y: 0, zoom: cityZoom };
  const panTarget = vec();
  let lastCityFrame = 0;
  const clearTrail = () => {
    hasPoint = false;
    ink.clearRect(0, 0, 768, 512);
    trace.needsUpdate = true;
  };
  function draw(
    index: number,
    p: number,
    time: number,
    mouse: T.Vector2,
    target: T.WebGLRenderTarget,
  ) {
    const c = cameras[index],
      aspect = gl.domElement.clientWidth / gl.domElement.clientHeight;
    c.aspect = aspect;
    if (index === 0) c.fov = innerWidth <= 768 ? 40 : 30;
    if (index !== 1 && index !== 2) c.position.set(0, 0, index === 0 ? 2 : 5);
    c.updateProjectionMatrix();
    pointer.copy(mouse);
    if (index === 0) {
      if (handEnter < 0) handEnter = time;
      frostU.uLoadProgress.value = p > 0 || tracing ? 1 : unit((time - handEnter) / 1.2);
      frostU.uAspect.value = aspect;
      frostU.uFrostCoverScale.value.set(
        Math.min(1, aspect),
        Math.min(1, 1 / aspect),
      );
      frostU.uMelt.value = smooth(p, 0.18, 0.55) * 1.4;
      frostU.uCenterWhite.value = smooth(p, 0, 0.49) * 1.9;
      if (time - last > 0.024) {
        const fade = 1 - Math.exp(-1.9 * (time - last));
        last = time;
        ink.globalCompositeOperation = "destination-out";
        ink.fillStyle = `rgba(0,0,0,${fade})`;
        ink.fillRect(0, 0, 768, 512);
        if (tracing) {
          // Connect samples in viewport units, including on slow frames.
          const x = (mouse.x + 1) * aspect * 256, y = (1 - mouse.y) * 256;
          if (!hasPoint) previousPoint.set(x, y);
          ink.save();
          ink.scale(1.5 / aspect, 1);
          ink.globalCompositeOperation = "source-over";
          ink.strokeStyle = "#ff0000";
          ink.lineCap = "round";
          ink.lineWidth = 30;
          ink.beginPath();
          ink.moveTo(previousPoint.x, previousPoint.y);
          ink.lineTo(x, y);
          ink.stroke();
          ink.fillStyle = "#ffff00";
          ink.beginPath();
          ink.arc(x, y, 13, 0, Math.PI * 2);
          ink.fill();
          ink.restore();
          previousPoint.set(x, y);
          hasPoint = true;
        }
        trace.needsUpdate = true;
      }
    }
    if (index === 1) {
      const g = gardenTime(p);
      const hold = travel.pose;
      gardenU.uViewportAspect.value = Math.min(2, aspect);
      gardenU.uProgress.value = smooth(g, 0.34, 0.66);
      gardenU.uGardenWhitewash.value =
        0.085 + 0.705 * (1 - smooth(g, 0.44, 0.8));
      gardenU.uGardenBright.value = 1 - 0.34 * hold;
      gardenU.uGardenBloom.value = 0.15 + 0.18 * hold;
    }
    if (index >= 4) (index === 4 ? aerial : city).clock.value = time;
    if (index === 5) {
      const frames = Math.min(0.1, Math.max(0.001, time - lastCityFrame)) * 60;
      lastCityFrame = time;
      city.aspect.value = aspect;
      city.zoom.value =
        p < 4.8
          ? 2.52
          : T.MathUtils.lerp(
              city.zoom.value,
              T.MathUtils.lerp(2.52, mapState.zoom, smooth(p, 4.8, 5)),
              1 - Math.pow(0.88, frames),
            );
      city.pan.value.lerp(
        panTarget.set(mapState.x, mapState.y),
        1 - Math.pow(0.85, frames),
      );
      const w = Math.min(1, aspect / 2) / city.zoom.value,
        h = Math.min(1, 2 / aspect) / city.zoom.value;
      pins.forEach((pin, j) => {
        const x =
          0.5 +
          ((locations[j][0] - 0.5) -
            city.pan.value.x * (1 - w) * 0.5) /
            w;
        const y =
          0.5 - (locations[j][1] - 0.5 - city.pan.value.y * (1 - h) * 0.5) / h;
        pin.style.left = x * 100 + "%";
        pin.style.top = y * 100 + "%";
        pin.style.setProperty("--shift", Math.max(0, 84 - x * innerWidth) -
          Math.max(0, 84 - (1 - x) * innerWidth) + "px");
        pin.style.visibility =
          x > 0.03 && x < 0.97 && y * innerHeight > 52 && y < 0.8 && p > 4.88
            ? "visible"
            : "hidden";
      });
    }
    if (index === 1 || index === 2)
      skins[index - 1].uniforms.uRippleResolution.value.set(target.width, target.height);
    if (index === 2) {
      red.cover.value.set(Math.min(1, aspect * 9 / 16), Math.min(1, 16 / (9 * aspect)));
      red.hasFrame.value = video.readyState >= video.HAVE_CURRENT_DATA;
    }
    for (const update of updates[index]) update(p, time, mouse);
    if (index === 2 && p >= 1.66)
      return refractionPass.render(
        gl,
        target,
        scenes[2],
        c,
        frostU.uIceNormalTxt.value,
      );
    gl.setRenderTarget(target);
    gl.render(scenes[index], c);
  }
  function load(index: number) {
    if (index >= 4) ensureCityGraphics();
    let remaining = jobs[index].length + 1;
    const work = mapLimited(jobs[index].map(start => async () => {
      await start();
      if (!closed && index === 0) {
        // Keep one step for shader compilation and the first frame.
        remaining--;
        onProgress(Math.round(99 * remaining / (jobs[0].length + 1)));
      }
    }), index === 0 ? 4 : 3).then(
      async () => {
        if (closed) return;
        if (index === 3)
          updates[3].push(
            paperField(scenes[3], paperMaps[0], certificate, true),
            paperField(scenes[3], paperMaps[1], certificate, false),
          );
        if (index === 2) await refractionPass.warm(gl);
        if (closed) return;
        uploads.drain();
        await gl.compileAsync(scenes[index], cameras[index]);
        if (closed) return;
        loaded.add(index);
        // A fast scroll may finish decoding the destination before its dependencies.
        const boundaries = [0, 1.34, 2.4, 3.34, 4.38, 5];
        let lastReady = 0;
        while (loaded.has(lastReady + 1)) lastReady++;
        travel.limit = boundaries[lastReady];
        window.dispatchEvent(new Event("sceneready"));
      },
    );
    loading[index] = work;
    return work;
  }
  const thresholds = [0, 0, 0.18, 1.05, 2.15, 3.05];
  let tracing = false;
  return {
    draw,
    ice,
    frostU,
    mapState,
    video,
    gardenU,
    moneyHand: tunnel.moneyHand,
    titles,
    ready: load(0),
    advance(position: number, onError: () => void) {
      if (travel.position > 2.6 || travel.position < 1.34) refractionPass.release();
      for (let stage = 1; stage < thresholds.length; stage++) {
        if (position >= thresholds[stage] && !loading[stage])
          load(stage).catch(() => {
            if (!closed) onError();
          });
      }
    },
    setTracing(value: boolean) {
      tracing = value;
      if (value) clearTrail();
    },
    dispose() {
      closed = true;
      uploads.dispose();
      titles.dispose();
      refractionPass.dispose();
      video.pause();
      video.removeAttribute("src");
      video.load();
      for (const mixer of mixers) {
        mixer.stopAllAction();
        mixer.uncacheRoot(mixer.getRoot());
      }
      for (const scene of [...scenes, ice])
        scene.traverse((o) => {
          if (o instanceof T.Mesh || o instanceof T.Points) {
            geometries.add(o.geometry);
            materials.add(o.material);
            if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
            if (o instanceof T.InstancedMesh) o.dispose();
          }
        });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      draco.dispose();
      ktx.dispose();
    },
  };
}
