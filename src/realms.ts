import * as T from "three";
import { aether, flux, nexus, studio, eclipse } from "./objects";
import { backdrop } from "./cinema";
const { sin, cos, PI } = Math;
const TAU = PI * 2;
function rnd(i: number) {
  return Math.abs(Math.sin(i * 74.718 + 4.89) * 42871) % 1;
}
function add(
  p: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const o = new T.Mesh(geo, mat);
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
const basic = (color: string) => new T.MeshBasicMaterial({ color });
function pool(
  parent: T.Group,
  geo: T.BufferGeometry,
  mat: T.Material,
  count: number,
  place: (obj: T.Object3D, i: number) => void,
) {
  const mesh = new T.InstancedMesh(geo, mat, count);
  const obj = new T.Object3D();
  for (let i = 0; i < count; i++) {
    place(obj, i);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
  }
  parent.add(mesh);
  return mesh;
}
function pearl() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
 varying vec3 N,V;
 void main(){vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);N=normalMatrix*normal;V=-pos.xyz;gl_Position=projectionMatrix*pos;}`,
    fragmentShader: `varying vec3 N,V;
 void main(){
 vec3 n=normalize(N);float f=pow(1.-abs(dot(n,normalize(V))),1.75);
 float spec=pow(max(0.,dot(n,normalize(vec3(-.52,.63,.62)))),44.);
 float b=pow(max(0.,dot(n,normalize(vec3(.4,-.65,.61)))),12.);
 vec3 c=mix(vec3(.13,.48,.46),vec3(.98,1.,.99),smoothstep(.15,.75,f)+b+spec);
 c+=vec3(.11,.04,.1)*sin(17.*n.y+3.*n.x);
 gl_FragColor=vec4(c,clamp(.12+.76*f+spec*3.+b,0.,1.));}`,
  });
}
function bloom() {
  const g = new T.Group();
  // Spiralling, pleated glass leaves. Each section is curved along and across the blade.
  for (let layer = 0; layer < 3; layer++) {
    const length = [2.28, 1.7, 1.05][layer];
    const geo = new T.PlaneGeometry(1, 1, 44, 74),
      p = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2,
        v = p.getY(i) + 0.5;
      const w =
        Math.pow(Math.max(0, sin(PI * v)), 0.46) * (0.31 + v * 0.27) * length;
      const theta = 1.08 * v - 0.33 * u + 0.17 * layer;
      const x = 0.09 + v * length,
        y = w * u * 0.68;
      const z =
        0.11 * sin(18 * v + u) * v * v +
        0.43 * sin(v * 4.7) +
        v * (0.13 + layer * 0.41) +
        u * u * w * 0.32 +
        0.027 * cos(27 * u) * w +
        0.42 * u * v;
      p.setXYZ(
        i,
        cos(theta) * x - sin(theta) * y,
        sin(theta) * x + cos(theta) * y,
        z,
      );
      const col = new T.Color(["#003933", "#00523c", "#238e45"][layer]).lerp(
        new T.Color(["#63eecc", "#aff95a", "#efff76"][layer]),
        v ** 1.35,
      );
      col.lerp(new T.Color("#eaffd1"), Math.pow(Math.abs(u), 12) * 0.62);
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const m = new T.MeshPhysicalMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.21,
      metalness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.095,
      iridescence: 0.74,
      iridescenceIOR: 1.42,
    });
    const n = [11, 9, 7][layer];
    for (let j = 0; j < n; j++) {
      const petal = add(g, geo, m, 0, 0, layer * 0.23);
      petal.rotation.z = (j * TAU) / n + layer * 0.28;
      petal.userData.base = petal.rotation.z;
      petal.userData.layer = layer;
    }
  }
  add(
    g,
    new T.SphereGeometry(0.35, 48, 36),
    new T.MeshPhysicalMaterial({
      color: "#f5ff86",
      metalness: 0.57,
      roughness: 0.17,
      clearcoat: 1,
    }),
    0,
    0,
    0.85,
  );
  pool(
    g,
    new T.SphereGeometry(1, 12, 10),
    new T.MeshStandardMaterial({
      color: "#fcffa7",
      metalness: 0.58,
      roughness: 0.17,
    }),
    120,
    (o, i) => {
      const a = i * 2.4,
        r = 0.46 * Math.sqrt(i / 120);
      o.position.set(
        r * cos(a),
        r * sin(a),
        0.89 + Math.sqrt(0.24 - r * r) * 0.7,
      );
      o.scale.setScalar(0.03 + 0.032 * rnd(i));
    },
  );
  return g;
}
function flotilla(g: T.Group) {
  pool(g, new T.SphereGeometry(1, 28, 22), pearl(), 112, (o, i) => {
    const a = TAU * rnd(i),
      r = 2.4 + 6 * rnd(i + 11);
    o.position.set(r * cos(a) - 1, r * sin(a), rnd(i + 23) * 9 - 5);
    o.scale.setScalar(0.023 + 0.33 * rnd(i + 32) ** 5);
  });
}
function aerial(g: T.Group) {
  const chalk = new T.MeshStandardMaterial({
    color: "#fff9e9",
    roughness: 0.73,
  });
  const stone = new T.MeshStandardMaterial({
    color: "#946cb7",
    flatShading: true,
  });
  for (let i = 0; i < 9; i++) {
    const x = (i % 2 ? 1 : -1) * (3 + rnd(i) * 9),
      y = -3.7 + rnd(i + 4) * 5,
      z = -3 - i * 1.54;
    const island = new T.Group();
    island.position.set(x, y, z);
    island.scale.setScalar(0.58 + 1.2 * rnd(i + 22));
    g.add(island);
    add(island, new T.ConeGeometry(2, 2.7, 9, 2), stone, 0, -1.35).rotation.z =
      PI;
    add(island, new T.CylinderGeometry(2.02, 2.03, 0.15, 48), chalk);
    const arch = new T.Mesh(new T.TorusGeometry(1.05, 0.185, 8, 42, PI), chalk);
    arch.position.y = 1.75;
    island.add(arch);
    for (const d of [-1, 1])
      add(
        island,
        new T.CylinderGeometry(0.185, 0.185, 1.75, 16),
        chalk,
        d * 1.05,
        0.875,
      );
  }
  pool(
    g,
    new T.SphereGeometry(1, 16, 12),
    new T.MeshStandardMaterial({ color: "#ffdee6", roughness: 1 }),
    190,
    (o, i) => {
      const j = Math.floor(i / 12);
      o.position.set(
        18 * rnd(j) - 10 + rnd(i + 4) * 4,
        -3.8 + rnd(j + 87) * 2.6 + rnd(i) * 0.65,
        -2 - j + 2 * rnd(i),
      );
      o.scale.setScalar(0.4 + 1.1 * rnd(i + 11));
    },
  );
  pool(g, new T.BoxGeometry(1, 0.17, 1.5), chalk, 55, (o, i) => {
    o.position.set(
      -2 + cos(i * 0.162) * 5,
      -3.5 + i * 0.18,
      -2 - i * 0.28 + sin(i * 0.162) * 3,
    );
    o.rotation.y = i * 0.162;
  });
}
function gallery(g: T.Group) {
  const terracotta = new T.MeshStandardMaterial({
    color: "#af2917",
    roughness: 0.56,
  });
  const brass = new T.MeshStandardMaterial({
    color: "#ffad5e",
    roughness: 0.25,
    metalness: 0.67,
  });
  const sun = basic("#ffefac");
  add(g, new T.CircleGeometry(4.8, 96), sun, 2, 2, -19);
  for (let i = 0; i < 12; i++) {
    const arch = new T.Group();
    g.add(arch);
    arch.position.z = 2 - i * 1.78;
    arch.rotation.z = 0.13 * i;
    const tor = new T.TorusGeometry(4.3, 0.58, 6, 80, PI);
    add(arch, tor, terracotta, 0, 0.3);
    for (const d of [-1, 1]) {
      add(
        arch,
        new T.CylinderGeometry(0.56, 0.58, 7, 10),
        terracotta,
        d * 4.3,
        -3.2,
      );
      add(
        arch,
        new T.CylinderGeometry(0.58, 0.61, 0.1, 18),
        brass,
        d * 4.3,
        0.12,
      );
    }
  }
  const tile = new T.BoxGeometry(1.59, 0.12, 1.59);
  for (let j = 0; j < 2; j++)
    pool(
      g,
      tile,
      j ? new T.MeshStandardMaterial({ color: "#430813" }) : terracotta,
      224,
      (o, i) => {
        const row = Math.floor(i / 8);
        o.position.set(
          ((i % 8) * 2 + ((row + j) % 2) - 8) * 1.6,
          -2.58,
          18 - row * 1.6,
        );
      },
    );
}
function metropolis(g: T.Group) {
  const map = document.createElement("canvas");
  map.width = 128;
  map.height = 512;
  const c = map.getContext("2d")!;
  c.fillStyle = "#0a1021";
  c.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 336; i++) {
    c.fillStyle = [
      "#191c3f",
      "#3668b9",
      "#7fffff",
      "#151836",
      "#111531",
      "#f28c52",
      "#172448",
    ][Math.floor(rnd(i) * 7)];
    c.fillRect(4 + (i % 8) * 16, 4 + Math.floor(i / 8) * 12, 10, 4);
  }
  const texture = new T.CanvasTexture(map);
  texture.colorSpace = T.SRGBColorSpace;
  const cube = new T.BoxGeometry();
  pool(g, cube, new T.MeshBasicMaterial({ map: texture }), 340, (o, i) => {
    const h = 3 + 17 * rnd(i + 63),
      x = (i % 2 ? 1 : -1) * (3.6 + 19 * rnd(i)),
      z = 5 - rnd(i + 88) * 36;
    o.position.set(x, -14 + h / 2, z);
    o.scale.set(0.55 + 1.3 * rnd(i + 45), h, 0.8 + 1.35 * rnd(i + 56));
  });
  for (let i = 0; i < 22; i++) {
    const curve = new T.CatmullRomCurve3(
      Array.from(
        { length: 22 },
        (_, j) =>
          new T.Vector3(
            Math.sin(j * 0.35) * 2.3 + i * 0.145 - 1.6,
            -3.65 + i * 0.038 + Math.sin(j * 0.18),
            4 - j * 1.8,
          ),
      ),
    );
    add(
      g,
      new T.TubeGeometry(curve, 96, 0.016, 4, false),
      basic(i % 3 ? "#6dcdff" : "#ff685a"),
    );
  }
}
function library(g: T.Group) {
  for (let i = 0; i < 5; i++) {
    const paper = document.createElement("canvas");
    paper.width = 384;
    paper.height = 512;
    const c = paper.getContext("2d")!;
    c.fillStyle = ["#fff6ea", "#ff451a", "#213f30", "#f5d461", "#fdfae8"][i];
    c.fillRect(0, 0, 384, 512);
    c.fillStyle = i === 2 ? "#fff9dc" : "#231f18";
    c.font = "italic 92px Georgia";
    c.fillText(["AI", "Code", "Web", "Studio", "Index"][i], 22, 100);
    c.font = "20px monospace";
    c.fillText("AEVION    /    0" + (i + 1), 24, 476);
    for (let j = 0; j < 26; j++) {
      c.beginPath();
      c.strokeStyle = c.fillStyle;
      c.lineWidth = 2;
      c.ellipse(192, 271, 145, 52, j * 0.065 + i, 0, TAU);
      c.stroke();
    }
    const texture = new T.CanvasTexture(paper);
    texture.colorSpace = T.SRGBColorSpace;
    const geo = new T.PlaneGeometry(1.46, 2, 12, 12),
      p = geo.attributes.position;
    for (let k = 0; k < p.count; k++)
      p.setZ(k, 0.22 * sin(p.getY(k) * 3 + p.getX(k) * 2));
    geo.computeVertexNormals();
    pool(
      g,
      geo,
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
      17,
      (o, j) => {
        const a = j * 0.42 + i * 1.26,
          r = 3.2 + 3 * rnd(j + i);
        o.position.set(cos(a) * r, sin(a) * r, 1.7 - j * 0.86);
        o.rotation.set(j * 0.32, i + j * 0.53, j * 0.4);
      },
    );
  }
}
function space(g: T.Group) {
  const arr = [];
  for (let j = 0; j < 21000; j++) {
    const a = j * 2.4,
      r = 2.53 + 10 * rnd(j) ** 2;
    arr.push(cos(a) * r, (rnd(j + 55) - 0.5) * r * 0.09, sin(a) * r);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
  const ring = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.025,
      color: "#ffd89a",
      transparent: true,
      opacity: 0.8,
      blending: T.AdditiveBlending,
    }),
  );
  ring.rotation.x = 0.24;
  g.add(ring);
  pool(
    g,
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ color: "#474456", flatShading: true }),
    230,
    (o, i) => {
      const r = 3.8 + rnd(i) * 8;
      o.position.set(r * cos(i), sin(i) * r, -rnd(i + 23) * 14);
      o.scale.setScalar(0.07 + 0.36 * rnd(i + 71) ** 5);
    },
  );
}
export function realm(i: number, env: T.Texture) {
  const scene = new T.Scene(),
    land = new T.Group();
  const subject = [bloom, aether, flux, nexus, studio, eclipse][i]();
  const sky = backdrop(i);
  const fog = [
    "#bcefe4",
    "#ffc5de",
    "#ae3517",
    "#252263",
    "#f4ebd9",
    "#221032",
  ][i];
  scene.fog = new T.Fog(
    fog,
    [6, 6, 5, 6, 6, 8][i],
    [17, 21, 30, 37, 16, 32][i],
  );
  scene.environment = env;
  scene.environmentIntensity = [0.8, 1.24, 1.7, 1, 1.6, 0.73][i];
  const light = new T.DirectionalLight(
    ["#fffacf", "#ffe7de", "#ffb558", "#78aaff", "#fff6db", "#ffab52"][i],
    2.15,
  );
  light.position.set(-5, 6, 3);
  const point = new T.PointLight(
    ["#99ffbc", "#9dfbff", "#ff3c00", "#19ffff", "#ffd1a3", "#ff7035"][i],
    65,
    18,
  );
  point.position.set(3, 1, -2);
  scene.add(
    sky,
    subject,
    land,
    light,
    point,
    new T.HemisphereLight("#ffffff", "#786082", 1.08),
  );
  [flotilla, aerial, gallery, metropolis, library, space][i](land);
  return { scene, subject, land, sky };
}

