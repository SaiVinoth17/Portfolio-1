import { compareGeometry } from "./geometry";
import * as T from "three";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
const report = await fetch("./review/metrics.json").then((r) => r.json());
const gl = new T.WebGLRenderer({ preserveDrawingBuffer: true });
const loader = new KTX2Loader()
  .setTranscoderPath("/reference/vendor/basis/")
  .detectSupport(gl);
const scene = new T.Scene(),
  camera = new T.Camera();
const mat = new T.ShaderMaterial({
  uniforms: { atlas: { value: null }, tile: { value: new T.Vector4() } },
  vertexShader:
    "varying vec2 uv0;void main(){uv0=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader:
    "varying vec2 uv0;uniform sampler2D atlas;uniform vec4 tile;void main(){gl_FragColor=texture2D(atlas,tile.xy+uv0*tile.zw);}",
});
scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
gl.setSize(1024, 1024);
const [left, right] = Array.from(
  document.querySelectorAll("main:first-of-type canvas"),
  (c) => c.getContext("2d", { willReadFrequently: true }),
);
const select = document.querySelector("select"),
  error = document.querySelector("input");
const originals = await Promise.all(
  report.maps.map(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    left.drawImage(img, 0, 0, 1024, 1024);
    return left.getImageData(0, 0, 1024, 1024);
  }),
);
const rows = document.querySelector("tbody");
function row(label, item, score) {
  const tr = rows.insertRow();
  for (const value of [
    label,
    item.bytes.toLocaleString(),
    (item.vram / 1048576).toFixed(2) + " MiB",
    score,
  ])
    tr.insertCell().textContent = value;
  return tr;
}
row("4 × WebP", report, "Original");
const tunnel = report.tunnel;
document.querySelector("#geometry").textContent =
  "Tunnel geometry · " +
  tunnel.before +
  " → " +
  tunnel.after +
  " bytes with Draco. " +
  tunnel.decoded[0][1] +
  " decoded vertices.";
let active;
function render() {
  const i = select.selectedIndex;
  left.putImageData(originals[i], 0, 0);
  if (!active) return;
  const { map, size, quality } = active;
  mat.uniforms.atlas.value = map;
  const inset = 4 / (size * 2);
  mat.uniforms.tile.value.set(
    (i % 2) * 0.5 + inset,
    Math.floor(i / 2) * 0.5 + inset,
    0.5 - 2 * inset,
    0.5 - 2 * inset,
  );
  gl.render(scene, camera);
  right.drawImage(gl.domElement, 0, 0);
  document.querySelector("output").textContent = error.checked
    ? "Absolute error × 5"
    : size + " px · Q" + quality;
  const diff = right.getImageData(0, 0, 1024, 1024);
  let sum = 0;
  for (let j = 0; j < diff.data.length; j += 4) {
    const delta = Math.abs(diff.data[j] - originals[i].data[j]);
    sum += delta * delta;
    diff.data[j] = diff.data[j + 1] = diff.data[j + 2] = delta * 5;
  }
  if (error.checked) right.putImageData(diff, 0, 0);
  return sum / 1024 ** 2;
}
function choose(item) {
  active = item;
  for (const tr of rows.rows) tr.classList.toggle("active", tr === item.row);
  render();
}
for (const item of report.candidates) {
  item.map = await loader.loadAsync("./review/" + item.file);
  active = item;
  let mse = 0;
  for (let i = 0; i < 4; i++) {
    select.selectedIndex = i;
    mse += render() / 4;
  }
  const score = 10 * Math.log10(255 ** 2 / mse);
  item.row = row("", item, score.toFixed(2) + " dB");
  const button = document.createElement("button");
  button.textContent = item.size + " px · Q" + item.quality;
  button.onclick = () => choose(item);
  item.row.cells[0].append(button);
}
select.selectedIndex = 0;
select.onchange = error.onchange = render;
choose(report.candidates[0]);
loader.dispose();

await compareGeometry(gl);
