import * as T from "three";
import { featured, studio } from "./data";

const phrases = [
  studio.name,
  ...featured.map((p) => p.name),
  studio.founder,
  "Let’s talk.",
];

// A bent sheet of type at each of two depths. Transparent margins leave the
// depth buffer free for the sculpture, particles and the next camera.
export function lettering(scene: T.Scene, index: number) {
  const name = phrases[index];
  const split = name.indexOf(" ");
  const words = [name.slice(0, split), name.slice(split + 1)];
  const inks = [
    "#073d32",
    "#142956",
    "#fff7db",
    "#eefcff",
    "#2e2015",
    "#fff0d8",
  ];
  const accents = [
    "#efffc2",
    "#fffbe6",
    "#fff5bd",
    "#8dffef",
    "#ff5028",
    "#ffd490",
  ];
  const layers = words.map((word, j) => {
    const canvas = document.createElement("canvas");
    const c = canvas.getContext("2d")!;
    const font = j ? "400 300px Italianno" : '500 212px "Bodoni Moda Variable"';
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    function paint() {
      c.font = font;
      c.letterSpacing = j ? "-7px" : "-14px";
      const metrics = c.measureText(word);
      const left = metrics.actualBoundingBoxLeft,
        right = metrics.actualBoundingBoxRight;
      const top = metrics.actualBoundingBoxAscent,
        bottom = metrics.actualBoundingBoxDescent;
      canvas.width = Math.ceil(left + right + 120);
      canvas.height = Math.ceil(top + bottom + 120);
      c.font = font;
      c.letterSpacing = j ? "-7px" : "-14px";
      c.fillStyle = j ? accents[index] : inks[index];
      c.shadowBlur = 28;
      c.shadowColor =
        !j && [0, 1, 4].includes(index)
          ? "rgba(255,255,234,.95)"
          : "rgba(10,6,23,.85)";
      c.shadowOffsetY = 5;
      c.fillText(word, left + 60, top + 60);
      c.shadowBlur = 11;
      c.fillText(word, left + 60, top + 60);
      texture.needsUpdate = true;
    }
    paint();
    void document.fonts.load(font, word).then(paint);
    const geometry = new T.PlaneGeometry(1, 1, 48, 1);
    const pos = geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k);
      pos.setZ(k, -0.24 * x * x);
    }
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    mesh.renderOrder = 4 + j;
    scene.add(mesh);
    return mesh;
  });
  return (delta: number, aspect: number, rest: number, time: number) => {
    const wide = aspect >= 0.95;
    const d = Math.abs(delta);
    layers.forEach((mesh, j) => {
      const sign = j ? 1 : -1;
      const exit = T.MathUtils.smoothstep(delta, 0.025, j ? 0.215 : 0.32);
      const enter = T.MathUtils.smoothstep(-delta, 0.015, j ? 0.36 : 0.47);
      mesh.material.depthTest = d > 0.09;
      mesh.visible = exit < 1 && enter < 1;
      if (!mesh.visible) return;
      const z = j ? 3.58 : 2.99;
      const h = 2 * (rest - z) * Math.tan((23 * Math.PI) / 180);
      const w = h * aspect;
      const image = mesh.material.map!.image as HTMLCanvasElement;
      const ratio = image.width / image.height;
      const width = Math.min(
        w * (wide ? (index === 4 ? 0.345 : 0.49) : 0.91),
        h * ratio * (wide ? 0.36 : 0.19),
      );
      mesh.scale.set(width, width / ratio, width);

      const x = wide ? sign * (index === 4 ? 0.238 : 0.232) : sign * 0.022;
      const y = wide ? (j ? -0.096 : 0.135) : j ? -0.136 : 0.178;
      mesh.position.set(
        w * (x + sign * (exit * 0.31 - enter * 0.16)),
        h *
          (y +
            sign * (enter * 0.34 - exit * 0.16) +
            0.009 * Math.sin(time * 0.71 + j)),
        z + exit * 1.15 - enter * 6.8,
      );
      mesh.rotation.set(
        enter * sign * 0.55,
        sign * (exit * 0.86 - enter * 0.78),
        sign * (0.035 * Math.sin(time * 0.37) + exit * 0.33 - enter * 0.41) +
          (j ? 0.065 : 0),
      );
      mesh.material.opacity =
        1 -
        T.MathUtils.smoothstep(
          d,
          delta > 0 ? 0.115 : 0.21,
          delta > 0 ? (j ? 0.215 : 0.32) : j ? 0.36 : 0.47,
        );
    });
  };
}
