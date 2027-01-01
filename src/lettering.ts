import * as T from "three";
import { gardenTime, paperTime } from "./fields";

// Atlas coordinates are in 2048-unit artwork space. The supplied sheet has 1.5x resolution.
type Cue = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number?,
  number?,
  boolean?,
];
const garden: Cue[] = [
  [0, 0, 775, 372, -0.06, 0.22, 0.59],
  [1703, 0, 557, 342, 0.2, 0.6, 0.36, -0.23, 0.21, true],
  [0, 558, 257, 186, 0.31, 0.6, 0.245, 0.23, -0.21],
  [1389, 0, 557, 314, 0.6, 0.96, 0.25, 0, 0, true],
];
const paper: Cue[] = [
  [0, 372, 365, 186, 0.04, 0.3, 0.25, -0.22, -0.2],
  [506, 604, 594, 355, 0.3, 0.42, 0.4],
  [364, 372, 337, 186, 0.42, 0.6, 0.25, -0.23, 0.21],
  [0, 1023, 483, 169, 0.5, 0.6, 0.25, 0.23, -0.21],
  [0, 744, 473, 279, 0.6, 0.665, 0.25],
  [775, 0, 522, 326, 0.665, 0.805, 0.38],
  [771, 1542, 667, 221, 0.805, 0.87, 0.38],
  [700, 372, 332, 232, 0.87, 0.99, 0.25, -0.23, 0.21],
  [1031, 326, 335, 232, 0.93, 0.99, 0.25, 0.23, -0.21],
];
const sky: Cue[] = [
  [484, 960, 622, 176, -0.04, 0.1, 0.35],
  [1084, 1769, 963, 279, 0.1, 0.3, 0.54],
  [0, 1193, 580, 362, 0.3, 0.35, 0.48],
  [1314, 1282, 734, 337, 0.35, 0.5, 0.54],
  [581, 1136, 732, 336, 0.5, 0.55, 0.54],
  [1241, 930, 803, 352, 0.55, 0.67, 0.54],
  [0, 1848, 750, 200, 0.67, 0.74, 0.54],
  [0, 1555, 770, 293, 0.74, 0.90, 0.54],
];
export function lettering() {
  const scene = new T.Scene(),
    camera = new T.Camera();
  const atlas = { value: null as T.Texture | null };
  const groups = [
    { clock: gardenTime, items: garden },
    {
      clock: (p: number) => p,
      items: [
        [258, 558, 247, 166, 1.47, 1.705, 0.19],
        [1093, 558, 945, 372, 1.705, 1.774, 0.58],
      ] as Cue[],
    },
    { clock: paperTime, items: paper },
    {
      clock: (p: number) =>
        p < 3.6
          ? -1
          : p < 4
            ? ((p - 3.66) * 0.45) / 0.34
            : p < 4.38
              ? 0.45 + (p - 4) * 0.82
              : 0.7616 + (p - 4.38) * 0.65,
      items: sky,
    },
  ];
  const plane = new T.PlaneGeometry(1, 1);
  const captions = groups.flatMap(({ clock, items }) =>
    items.map(
      ([x, y, w, h, start, end, size, cx = 0, cy = 0, rotated = false]) => {
        const width = rotated ? h : w,
          height = rotated ? w : h;
        const uniforms = {
          atlas,
          region: {
            value: new T.Vector4(
              x,
              2048 - y - height,
              width,
              height,
            ).divideScalar(2048),
          },
          turn: { value: rotated },
          opacity: { value: 1 },
          radius: { value: 0 },
        };
        const material = new T.ShaderMaterial({
          uniforms,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          vertexShader: `varying vec2 coord;
 void main(){coord=uv;gl_Position=modelMatrix*vec4(position,1.);}`,
          fragmentShader: `uniform vec4 region;
 uniform sampler2D atlas;
 uniform bool turn;
 uniform float opacity,radius;
 varying vec2 coord;
 vec4 sampleInk(vec2 p){
 vec2 q=clamp(p,region.xy+.0005,region.xy+region.zw-.0005);
 vec4 c=texture2D(atlas,q);
 return vec4(c.rgb*c.a,c.a);
 }
 void main(){
 vec2 uv=region.xy+region.zw*(turn?vec2(coord.y,1.-coord.x):coord);
 vec4 ink=sampleInk(uv)*1.35;
 float wSum=1.35;
 if(radius>.00001){
   // 12-tap dual-ring Vogel/golden-angle bokeh disk removes 6-copy hexagonal ringing ghosting.
   for(int i=0;i<12;i++){
     float fi=float(i);
     float ring=fi<5. ? .48 : 1.;
     float a=fi*2.39996323;
     float w=fi<5. ? .85 : .55;
     ink+=sampleInk(uv+vec2(cos(a),sin(a))*radius*ring)*w;
     wSum+=w;
   }
 }
 ink/=wSum;
 gl_FragColor=vec4(ink.rgb/max(ink.a,.001),ink.a*opacity);
 }`,
        });
        const mesh = new T.Mesh(plane, material);
        mesh.frustumCulled = false;
        scene.add(mesh);
        return {
          material,
          update(p: number, aspect: number) {
            const local = clock(p);
            const fade = Math.min(0.03, (end - start) * 0.16);
            const phase = Math.min(local - start, end - local) / fade;
            mesh.visible = phase > 0;
            if (!mesh.visible) return false;
            const focus = T.MathUtils.smoothstep(phase, 0, 1);
            const travel = (local - start) / (end - start);
            const span = Math.min(
              size *
                (clock === paperTime ? 1.42 : 1) *
                Math.max(1, 1.36 / aspect),
              0.87,
              (0.65 * w) / h / aspect,
            );
            const scale =
              span *
              (0.95 +
                0.1 * travel +
                (1 - focus) * (travel > 0.5 ? 0.24 : -0.15));
            mesh.scale.set(2 * scale, ((2 * scale * h) / w) * aspect, 1);
            mesh.position.set(cx * (aspect < 1 ? 0.85 : 2), cy * 2, 0);
            uniforms.opacity.value = focus;
            uniforms.radius.value = (1 - focus) * 0.0038;
            return true;
          },
        };
      },
    ),
  );
  return {
    atlas,
    draw(gl: T.WebGLRenderer, p: number) {
      if (!atlas.value || p < 0.52 || p > 4.7) return;
      let visible = false;
      for (const cue of captions)
        visible =
          cue.update(p, gl.domElement.width / gl.domElement.height) || visible;
      if (!visible) return;
      gl.autoClear = false;
      gl.render(scene, camera);
      gl.autoClear = true;
    },
    dispose() {
      plane.dispose();
      captions.forEach((item) => item.material.dispose());
    },
  };
}
