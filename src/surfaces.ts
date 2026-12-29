import * as T from "three";
const { sin, cos, PI } = Math;

// Tileable pigment and relief, shared by all materials in one environment.
export function surfaces(
  scene: T.Scene,
  land: T.Group,
  subject: T.Group,
  i: number,
) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 781 + i;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const field = Float32Array.from({ length: size * size }, random);
  function noise(x: number, y: number, n: number) {
    const a = Math.floor(x),
      b = Math.floor(y);
    const at = (u: number, v: number) => field[(u & n) + size * (v & n)];
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(a, b), at(a + 1, b), x - a),
      T.MathUtils.lerp(at(a, b + 1), at(a + 1, b + 1), x - a),
      y - b,
    );
  }
  for (let k = 0; k < field.length; k++) {
    const u = (k % size) / size,
      v = Math.floor(k / size) / size;
    let f = 0;
    for (let n = 4; n <= 128; n *= 2)
      f += noise(u * n, v * n, n - 1) / Math.sqrt(n);
    const vein =
      0.5 +
      0.5 *
        cos(
          PI *
            2 *
            ([16, 3, 6, 28, 60, 9][i] * (i === 4 ? v : u) +
              f * (i === 0 ? 0.6 : 3)),
        );
    const pigment = Math.min(255, 115 + 74 * f + 54 * random() + 42 * vein);
    pixels.set([pigment, pigment, pigment, 255], k * 4);
  }
  const map = new T.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 2);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  for (const root of [subject, land])
    root.traverse((o) => {
      if (
        !(o instanceof T.Mesh) ||
        !(o.material instanceof T.MeshStandardMaterial)
      )
        return;
      const m = o.material;
      if (!m.map) m.map = map;
      m.bumpMap = map;
      m.bumpScale =
        [0.016, 0.045, 0.037, 0.009, 0.019, 0.083][i] *
        (root === subject ? 0.45 : 1);
      m.roughnessMap = map;
    });
  // Windblown pollen, snow, embers, rain, paper dust and starlight.
  const particles = new T.BufferGeometry();
  const coords = [];
  for (let k = 0; k < 1800; k++) {
    const a = random() * PI * 2,
      r = 1.6 + random() * 12;
    coords.push(r * cos(a), r * sin(a), random() * 19 - 12);
  }
  particles.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const dust = new T.Points(
    particles,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        clock: { value: 0 },
        tint: {
          value: new T.Color(
            ["#faffce", "#ffffff", "#ffbd55", "#49eaff", "#fffbdb", "#ffdbac"][
              i
            ],
          ),
        },
      },
      vertexShader: `uniform float clock;
 void main(){
 vec3 p=position;
 p.x+=.32*sin(clock*.6+p.y);
 p.y+=.43*sin(clock*.43+p.x);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(19./max(.01,-mv.z),1.,16.);
 }`,
      fragmentShader: `uniform vec3 tint;
 void main(){float s=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,.77*(1.-smoothstep(.04,.49,s)));}`,
    }),
  );
  scene.add(dust);
  return (t: number, d: number) => {
    dust.material.uniforms.clock.value = t;
    dust.rotation.z = t * 0.018 + d * 0.67;
  };
}
