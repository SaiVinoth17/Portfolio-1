import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

function solid(color: string, metalness = 0.76, roughness = 0.24) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
function light(color: string) {
  return new T.MeshBasicMaterial({ color });
}
function part(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(
  p: T.Object3D,
  w: number,
  h: number,
  d: number,
  r: number,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  return part(p, new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
}
function ring(
  g: T.Group,
  r: number,
  w: number,
  m: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  return part(g, new T.TorusGeometry(r, w, 8, 128), m, x, y, z);
}
function label(i: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#e8ffff";
  c.font = "22px monospace";
  c.fillText(["01   SPECTRUM", "02   AEVION", "03   SIGNAL"][i], 40, 70);
  c.strokeStyle = "#d5ffff";
  c.lineWidth = 1.6;
  for (let j = 0; j < 60; j++) {
    c.beginPath();
    if (i === 1) c.ellipse(256, 355, 204, 73, j * 0.052, 0, 7);
    else
      for (let k = 0; k < 430; k++) {
        const t = k / 430;
        c.lineTo(
          k + 41,
          269 +
            j * 3 +
            Math.sin(t * Math.PI) *
              Math.sin(k * 0.026 + j * 0.052) *
              143 *
              (i === 2 ? Math.sin(j * 0.06) : 1),
        );
      }
    c.stroke();
  }
  for (let k = 0; k <= 48; k++)
    c.fillRect(40 + k * 9, 640, 2, k % 6 === 0 ? 24 : 10);
  c.fillRect(40, 700, 428, 2);
  c.fillRect(40, 698, 116 + i * 85, 6);
  c.shadowBlur = 20;
  c.shadowColor = "#7cffff";
  c.fillRect(152 + i * 85, 690, 9, 22);
  return new T.CanvasTexture(canvas);
}
export function aether() {
  const g = new T.Group();
  for (let j = -1; j <= 1; j++) {
    const pane = new T.Group();
    g.add(pane);
    pane.position.set(j * 1.48, 0, -Math.abs(j) * 0.55);
    pane.rotation.y = -j * 0.46;
    const glass = solid("#7cbfc9", 0.48, 0.14);
    glass.transparent = true;
    glass.opacity = 0.59;
    box(pane, 1.48, 2.22, 0.115, 0.055, glass);
    const border = new T.Shape();
    border.moveTo(-0.61, -1.1);
    border.lineTo(0.61, -1.1);
    border.quadraticCurveTo(0.73, -1.1, 0.73, -0.98);
    border.lineTo(0.73, 0.98);
    border.quadraticCurveTo(0.73, 1.1, 0.61, 1.1);
    border.lineTo(-0.61, 1.1);
    border.quadraticCurveTo(-0.73, 1.1, -0.73, 0.98);
    border.lineTo(-0.73, -0.98);
    border.quadraticCurveTo(-0.73, -1.1, -0.61, -1.1);
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints(border.getPoints(20)),
      new T.LineBasicMaterial({ color: "#dcffff" }),
    );
    line.position.z = 0.06;
    pane.add(line);
    part(
      pane,
      new T.PlaneGeometry(1.45, 2.16),
      new T.MeshBasicMaterial({
        map: label(j + 1),
        transparent: true,
        depthWrite: false,
      }),
      0,
      0,
      0.067,
    );
  }
  return g;
}
export function flux() {
  const g = new T.Group();
  const geo = new T.TorusKnotGeometry(1.16, 0.325, 380, 40, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i),
      y = pos.getY(i);
    pos.setZ(i, z + 0.24 * Math.sin(y * 2.2));
  }
  geo.computeVertexNormals();
  part(g, geo, solid("#fcf8f3", 1, 0.095));
  return g;
}
export function nexus() {
  const g = new T.Group(),
    dark = solid("#181b23", 0.74, 0.35),
    alloy = solid("#9195a1"),
    black = solid("#04050a"),
    led = light("#a4fcff");
  box(g, 3.72, 2.44, 0.48, 0.16, dark);
  box(g, 3.69, 2.41, 0.035, 0.016, alloy, 0, 0, 0.232);
  box(g, 3.72, 2.44, 0.14, 0.064, dark, 0, 0, 0.313);
  for (let j = 0; j < 29; j++)
    box(g, 0.034, 0.83, 0.024, 0.011, black, -1.45 + j * 0.057, 0.41, 0.384);
  for (let j = 0; j < 30; j++)
    box(
      g,
      0.038,
      0.147,
      0.02,
      0.009,
      j < 19 ? led : black,
      -1.44 + j * 0.099,
      -0.44,
      0.39,
    );
  for (const x of [-1.63, 1.63])
    for (const y of [-0.99, 0.99]) {
      part(g, new T.CircleGeometry(0.062, 28), alloy, x, y, 0.385);
      box(g, 0.08, 0.012, 0.005, 0, black, x, y, 0.389).rotation.z = x;
    }
  const dial = part(
    g,
    new T.CylinderGeometry(0.46, 0.47, 0.24, 96),
    dark,
    0.93,
    0.41,
    0.485,
  );
  dial.rotation.x = Math.PI / 2;
  for (let i = 1; i < 23; i++)
    ring(g, i * 0.02, 0.006, alloy, 0.93, 0.41, 0.61);
  box(g, 0.025, 0.1, 0.02, 0.01, light("#ffab58"), 0.93, 0.78, 0.626);
  for (let i = 0; i < 3; i++)
    box(
      g,
      0.031,
      0.13,
      0.015,
      0.007,
      alloy,
      -1.39 + i * 0.06,
      -0.83,
      0.39,
    ).rotation.z = -0.42;
  return g;
}
export function studio() {
  const g = new T.Group(),
    shell = solid("#cebfa5", 0.95, 0.18),
    edge = light("#ffd29a");
  for (let i = 0; i < 25; i++) {
    const y = (i - 12) * 0.145,
      r = Math.sqrt(3.34 - y * y);
    const band = part(
      g,
      new T.CylinderGeometry(r, r, 0.086, 96),
      i === 12 ? edge : shell,
      0,
      y,
      0,
    );
    band.userData.y = y;
  }
  return g;
}
export function eclipse() {
  const g = new T.Group();
  part(g, new T.SphereGeometry(2.03, 80, 52), light("#0c0a0f"));
  ring(g, 2.04, 0.019, light("#fff1bf"));
  for (let j = 0; j < 4; j++)
    ring(g, 2.21 + j * 0.15, 0.004, light("#ffbe80")).rotation.x = 0.2 * j;
  return g;
}
// Broad light strips and a warm horizon produce reflections on brushed and polished surfaces.
export function lightStudio() {
  const el = document.createElement("canvas");
  el.width = 1024;
  el.height = 512;
  const c = el.getContext("2d")!,
    grad = c.createLinearGradient(0, 0, 0, 512);
  [
    "#2d303e",
    "#09111a",
    "#71879e",
    "#fff4df",
    "#1f1614",
    "#050509",
    "#9c7760",
  ].forEach((col, i) => grad.addColorStop(i / 6, col));
  c.fillStyle = grad;
  c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 15; i++) {
    c.fillStyle = ["#fff5da", "#090912", "#bedaff"][i % 3];
    c.fillRect(i * 67, 85 + (i % 4) * 31, 14 + (i % 4) * 8, 116);
  }
  const t = new T.CanvasTexture(el);
  t.mapping = T.EquirectangularReflectionMapping;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

