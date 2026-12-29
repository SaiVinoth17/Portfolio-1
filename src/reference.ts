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
export function production(gl: T.WebGLRenderer) {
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
  const pending: Promise<unknown>[] = [];
  let closed = false;
  function texture(path: string, apply: (map: T.Texture) => void) {
    const promise = (path.endsWith("ktx2") ? ktx : new T.TextureLoader())
      .loadAsync(base + path)
      .then((map) => {
        if (closed) {
          map.dispose();
          return;
        }
        textures.add(map);
        apply(map);
      });
    pending.push(promise);
  }
  function model(
    index: number,
    file: string,
    material: T.Material | null,
    setup: (group: T.Group, scrub: (v: number) => void) => void,
  ) {
    pending.push(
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
  texture("atlases/garden-godrays.ktx2", (map) => (gardenU.uAtlas.value = map));
  const mint = new T.MeshMatcapMaterial({ side: T.DoubleSide });
  texture("textures/matcap-hand.webp", (map) => {
    map.colorSpace = T.SRGBColorSpace;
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
  texture("atlases/human_hands.ktx2", (map) => {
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
    const gate = T.MathUtils.clamp((p - 1.49) / 0.17, 0, 1);
    const handStart = 4.73333333 / 16.33333333;
    if (p < 1.66)
      return (gate < 0.3 ? gate : 1 - (1 - gate) ** 2 / 0.7) * handStart;
    return (
      handStart +
      0.9 *
        (1 - handStart) *
        T.MathUtils.clamp(p < 2 ? (p - 1.66) / 0.68 : 0.5 + (p - 2) / 0.8, 0, 1)
    );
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
        m.uniforms.uRippleResolution.value.set(
          gl.domElement.width,
          gl.domElement.height,
        );
        m.uniforms.uOpacity.value = i === 2 ? 1 - smooth(p, 2.28, 2.4) : 1;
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
  model(1, "models/fancy_hand_2", mint, (_, scrub) =>
    updates[1].push(() => scrub(rigPhase[1])),
  );
  const trail = document.createElement("canvas");
  trail.width = 768;
  trail.height = 512;
  const ink = trail.getContext("2d")!;
  const trace = new T.CanvasTexture(trail);
  textures.add(trace);
  const ice = new T.Scene();
  const frostU = quad(
    ice,
    shader(frost, {
      tDiffuse: null,
      uTrailTexture: trace,
      uFrostTexture: null,
      uIceNormalTxt: null,
      uFrostCoverScale: vec(1, 1),
      uFrostShift: vec(),
      uNormalBias: vec(),
      uAspect: 1,
      uHasFrostTexture: 1,
      uHasIceNormal: 1,
      uLoadProgress: 1,
      uDisplacement: 0.05,
      uOpacity: 1,
      uMelt: 0,
      uLightIntensity: 1,
      uCenterWhite: 0,
      uWhiteout: 0,
      uTrailWhite: 0,
    }),
  );
  texture("textures/frost.webp", (map) => (frostU.uFrostTexture.value = map));
  texture(
    "textures/frost_normal.webp",
    (map) => (frostU.uIceNormalTxt.value = map),
  );
  quad(
    scenes[0],
    shader(
      `varying vec2 vUv;void main(){gl_FragColor=vec4(mix(vec3(.27,.68,.53),vec3(.006,.052,.03),vUv.y),1.);}`,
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
      if (handEnter < 0) handEnter = t;
      root.position.y -=
        3 * (Math.max(0, 1 - (t - handEnter) / 0.9) ** 3 + smooth(p, 0, 0.28));
      root.scale.setScalar(6);
    }),
  );
  const video = document.createElement("video");
  video.muted = video.loop = video.playsInline = true;
  video.src = base + "videos/stage2_background_video-desktop.mp4";
  const film = new T.VideoTexture(video);
  textures.add(film);
  const red = quad(
    scenes[2],
    shader(
      `varying vec2 vUv;uniform sampler2D film,velvet;uniform float progress;
 void main(){vec2 uv=vUv-.5;vec3 c=mix(texture2D(film,vUv).rgb,texture2D(velvet,vUv).rgb,progress);
 gl_FragColor=vec4(pow(c,vec3(2.2))+.14*vec3(1.,.035,.012)*exp(-3.*length(uv)),1.);}`,
      { film, velvet: null, progress: 0 },
    ),
  );
  texture("textures/stage2_background2.webp", (m) => (red.velvet.value = m));
  const glass = new T.MeshPhysicalMaterial({
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.3,
    color: 0xc8e9ff,
    metalness: 0.45,
    roughness: 0.12,
    depthWrite: false,
  });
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

  const refractionPass = refraction();
  model(2, "models/glass_shards", refractionPass.material, (root) =>
    updates[2].push(refractionPass.bind(root)),
  );
  let certificate: T.Texture;
  const bore = tunnelMaterial();
  const foil = bore.material;
  texture("textures/matcap-certificate.webp", (map) => {
    map.colorSpace = T.SRGBColorSpace;
    certificate = map;
  });
  model(3, "models/tunnel_new_new", foil, (root) => {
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
        (t < 0.35 ? 0.19 + (1.81 * t) / 0.35 : 2 + 90 * cruise) -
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
      chain.visible = exit.visible = t >= 0.85;
      chain.rotation.z = gate * gate * 2.5;
      light.position.set(0, 0, c.position.z + 1.4);
      exit.position.set(0, 0, c.position.z + 7);
      const dt = Math.min(0.06, time - last);
      last = time;
      u.uPulseFreq.value = (1 + 0.3 * hold) / 10;
      pulse += dt * 6 * (1 + 2 * hold) * u.uPulseFreq.value;
      u.uPulseTime.value = pulse;
      u.uPulseGain.value = 6 * (1 + 1.5 * hold);
      u.uBandOrigin.value = chain.position.z;
      u.uPlaneGlowZ.value = c.position.z + 7;
      u.uPlaneGlowStrength.value = 0.9 + gate * 9;
      u.uPlaneGlowWidth.value = 2 + gate * 6;
    });
  });
  const tunnel = quad(
    scenes[3],
    shader(
      `varying vec2 vUv;uniform sampler2D mural;uniform float aspect,paper;
      void main(){
        vec2 q=(vUv-vec2(.5,1.))*vec2(aspect,1.);
        float r=min(1.,length(q));
        vec3 sky=mix(vec3(134,163,144),vec3(68,102,82),min(1.,r*2.));
        sky=mix(sky,vec3(34,52,42),max(0.,r*2.-1.));
        vec3 c=pow(texture2D(mural,vUv).rgb,vec3(2.2))*.3;
        c=mix(c,pow(sky/255.,vec3(2.2))*vec3(.026,.085,.047),smoothstep(.13,.35,paper));
        gl_FragColor=vec4(c*(1.-smoothstep(.55,.7,paper)),1.);
      }`,
      { mural: null, aspect: 1, paper: 0 },
    ),
  );
  texture("textures/stage3_background1.webp", (m) => (tunnel.mural.value = m));
  updates[3].push((p) => {
    tunnel.paper.value = paperTime(p);
    tunnel.aspect.value = cameras[3].aspect;
  });

  texture("atlases/shards-petals-coins.ktx2", (map) =>
    updates[1].push(flowerField(scenes[1], cameras[1], map)),
  );
  const paperMaps: T.Texture[] = [];
  texture("atlases/leather-money-shreds.ktx2", (map) => {
    updates[3].push(banknotes(scenes[3], map, gl));
    paperMaps[0] = map;
  });
  texture("atlases/board-certificates.ktx2", (map) => {
    paperMaps[1] = map;
  });
  const aerial = quad(
    scenes[4],
    shader(
      `
   varying vec2 vUv;uniform sampler2D city;uniform float progress,aspect;
   void main(){
   vec2 uv=.5+(vUv-.5)*min(vec2(aspect*.5,2./aspect),1.)/(1.+1.52*smoothstep(0.,1.,progress));
   vec3 c=texture2D(city,uv).rgb;
   float d=length((vUv-.5)*vec2(aspect,1.));
   c=c*(1.-.22*smoothstep(.25,.82,d))+vec3(.17,.94,.22)*exp(-40.*d*d);
   gl_FragColor=vec4(mix(vec3(1.),c,smoothstep(.48,.82,progress)),1.);
   }`,
      { city: null, progress: 0, aspect: 1 },
    ),
  );
  texture(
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
      `varying vec2 vUv;uniform sampler2D city;uniform float aspect,zoom;uniform vec2 pan;
 void main(){vec2 size=min(vec2(aspect/2.,2./aspect),1.)/zoom;
 vec2 uv=.5+(vUv-.5)*size+pan*(1.-size)*.5;
 vec3 c=texture2D(city,uv).rgb;
 float d=length((uv-.5)*vec2(2.,1.))*zoom;
 gl_FragColor=vec4(c*(1.-.22*smoothstep(.25,.82,d))+vec3(.17,.94,.22)*exp(-40.*d*d)*(.52+.48*smoothstep(1.,2.,zoom)),1.);}`,
      { city: null, aspect: 1, zoom: 1, pan: vec() },
    ),
  );
  texture(
    "atlases/world.ktx2",
    (map) => (aerial.city.value = city.city.value = map),
  );
  scenes[4].background = new T.Color(0xffffff);
  const paper = ["angelfish", "goldfish", "wolf", "seal"];
  for (const [j, name] of paper.entries()) {
    const mat = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      color: [0xff7856, 0xf5ad46, 0x286e67, 0xeccae8][j],
      roughness: 0.73,
    });
    texture("origami/ao/" + name + ".webp", (map) => {
      map.flipY = false;
      mat.aoMap = map;
      mat.needsUpdate = true;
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
          (0.6 * smooth(p, 3.72, 3.97) * (1 - smooth(p, 4.08, 4.4))) /
            Math.max(size.x, size.y, size.z),
        );
        root.visible = p > 3.72 && p < 4.4;
        scrub(smooth(p, 3.7 + j * 0.04, 4.17 + j * 0.04));
      });
    });
  }
  scenes[4].add(new T.HemisphereLight(0xffffff, 0xaccde2, 2.6));
  const sun = new T.DirectionalLight(0xffe5c4, 2.1);
  sun.position.set(-3, 5, 2);
  scenes[4].add(sun);
  let last = 0;
  const pins = Array.from(document.querySelectorAll<HTMLElement>(".map-point"));
  const locations = [
    [0.34, 0.62],
    [0.62, 0.67],
    [0.38, 0.32],
    [0.65, 0.315],
  ];
  const mapState = { x: 0, y: 0, zoom: 1.02 };
  const panTarget = vec();
  const clearTrail = () => {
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
      frostU.uAspect.value = aspect;
      frostU.uFrostCoverScale.value.set(
        Math.min(1, aspect),
        Math.min(1, 1 / aspect),
      );
      frostU.uMelt.value = smooth(p, 0.18, 0.55) * 1.4;
      frostU.uCenterWhite.value = smooth(p, 0, 0.49) * 1.9;
      if (time - last > 0.024) {
        last = time;
        ink.globalCompositeOperation = "destination-out";
        ink.fillStyle = "rgba(0,0,0,.045)";
        ink.fillRect(0, 0, 768, 512);
        if (tracing) {
          ink.globalCompositeOperation = "source-over";
          ink.fillStyle = "#ff0000";
          ink.beginPath();
          ink.ellipse(
            (mouse.x + 1) * 384,
            (1 - mouse.y) * 256,
            23 / aspect,
            15,
            0,
            0,
            Math.PI * 2,
          );
          ink.fill();
        }
        trace.needsUpdate = true;
      }
    }
    if (index === 1) gardenU.uViewportAspect.value = Math.min(2, aspect);
    if (index === 5) {
      city.aspect.value = aspect;
      city.zoom.value =
        p < 4.8
          ? 2.52
          : T.MathUtils.lerp(
              city.zoom.value,
              mapState.zoom + 1.52 * (1 - smooth(p, 4.8, 5)),
              0.12,
            );
      city.pan.value.lerp(panTarget.set(mapState.x, mapState.y), 0.15);
      const w = Math.min(1, aspect / 2) / city.zoom.value,
        h = Math.min(1, 2 / aspect) / city.zoom.value;
      pins.forEach((pin, j) => {
        const x =
          0.5 +
          ((locations[j][0] - 0.5) * Math.min(1, aspect * 0.95) -
            city.pan.value.x * (1 - w) * 0.5) /
            w;
        const y =
          0.5 - (locations[j][1] - 0.5 - city.pan.value.y * (1 - h) * 0.5) / h;
        pin.style.left = x * 100 + "%";
        pin.style.top = y * 100 + "%";
        pin.style.visibility =
          x > 0.03 && x < 0.97 && y > 0.12 && y < 0.8 && p > 4.88
            ? "visible"
            : "hidden";
      });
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
  let tracing = false;
  return {
    draw,
    ice,
    frostU,
    mapState,
    video,
    gardenU,
    ready: Promise.all(pending).then(() => {
      if (closed) return;
      updates[3].push(
        paperField(scenes[3], paperMaps[0], certificate, true),
        paperField(scenes[3], paperMaps[1], certificate, false),
      );
    }),
    setTracing(value: boolean) {
      tracing = value;
      if (value) clearTrail();
    },
    dispose() {
      closed = true;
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
