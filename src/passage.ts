import * as T from "three";

const smooth = T.MathUtils.smoothstep;
const widths = [1.95, 0.56, 2.25, 0.392, 2.05];
export const crossing = 0.635;
export const gateZ = -1.36;

// The far end of each passage is a window into a second, live camera.
// Depth testing keeps petals, metalwork and the passage walls in front of it.
export function passage(index: number, subject: T.Group, view: T.Texture) {
  const group = new T.Group();
  const radius = widths[index];
  const tint = ["#d2ff65", "#c5fdff", "#fff2c8", "#3eefff", "#ffd993"][index];
  const center = new T.Vector3(
    index === 3 ? 0.93 : 0,
    index === 3 ? 0.41 : 0,
    0,
  );
  const machined = index === 1 || index === 3;
  const windowMat = new T.ShaderMaterial({
    defines: { STYLE: index },
    uniforms: { view: { value: view } },
    vertexShader: `
   varying vec4 clip;varying vec2 local;
   void main(){local=position.xy;clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
    fragmentShader: `
   varying vec4 clip;uniform sampler2D view;varying vec2 local;
   void main(){
    vec2 q=clip.xy/clip.w*.5+.5;
    float a=atan(local.y,local.x),r=length(local);
    #if STYLE==0
     r+=.075*cos(11.*a+3.*r)+.06;
    #elif STYLE==2
     r+=.135*sin(3.*a+2.*r)+.14;
    #elif STYLE==4
     r=abs(local.y)*1.9+.19*abs(local.x);
    #endif
    #if STYLE==0 || STYLE==2 || STYLE==4
     if(r>1.)discard;
     float rim=smoothstep(.72,1.,r);
     q+=rim*.025*local;
     gl_FragColor=vec4(texture2D(view,q).rgb+vec3(.78,.73,.58)*rim*rim,1.);
    #else
     gl_FragColor=texture2D(view,q);
    #endif
   }`,
  });
  const end = new T.Mesh(
    index === 4 ? new T.PlaneGeometry(4.9, 2) : new T.CircleGeometry(1.025, 96),
    windowMat,
  );
  end.position.z = gateZ;
  group.add(end);
  if (machined) {
    const mouth = index === 1 ? 0.055 : 0.62;
    const length = mouth - gateZ;
    const liner = new T.Mesh(
      new T.CylinderGeometry(1, 1, length, 96, 1, true),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: {
          tint: { value: new T.Color(tint) },
          kind: { value: index },
        },
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
    varying vec2 v;uniform vec3 tint;uniform float kind;
    void main(){
     float angle=v.x*6.283185;
     float helix=angle+v.y*(kind==3.?0.:1.3);
     float rib=pow(.5+.5*cos(helix*(kind==3.?64.:24.)),6.);
     float glint=pow(.5+.5*cos(helix*3.+v.y*3.),5.);
     float ring=smoothstep(.94,1.,cos(v.y*6.283185*(kind==1.?13.:6.)));
     float edge=pow(abs(2.*v.y-1.),9.);
     vec3 color=tint*(.036+.18*glint+.16*rib+ring*.28+edge*.6);
     color+=vec3(.36*glint*rib+ring*.14);
     gl_FragColor=vec4(color,1.);
    }`,
      }),
    );
    liner.rotation.x = Math.PI / 2;
    liner.position.z = gateZ + length * 0.5;
    group.add(liner);
    const metal = new T.MeshStandardMaterial({
      color: tint,
      metalness: 0.88,
      roughness: 0.17,
    });
    const filament = new T.MeshBasicMaterial({ color: tint });
    for (let j = 0; j < 6; j++) {
      const lip = new T.Mesh(
        new T.TorusGeometry(1, j === 0 ? 0.055 : 0.015, 8, 96),
        j % 2 ? filament : metal,
      );
      lip.position.z = mouth - (j * length) / 6;
      group.add(lip);
    }
  }
  const bore = { value: 0 },
    axis = new T.Vector2();
  // Punch an actual sightline through the central glass panel and dial housing.
  if (index === 1 || index === 3) {
    const root = index === 1 ? subject.children[1] : subject;
    const patched = new Set<T.Material>();
    root.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const mat = obj.material as T.Material;
      if (patched.has(mat)) return;
      patched.add(mat);
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.bore = bore;
        shader.uniforms.axis = { value: axis };
        shader.vertexShader =
          "varying vec2 tubePos;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            "#include <project_vertex>\n tubePos=(modelMatrix*vec4(transformed,1.)).xy;",
          );
        shader.fragmentShader =
          "uniform float bore; uniform vec2 axis; varying vec2 tubePos;\n" +
          shader.fragmentShader.replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\n if(length(tubePos-axis)<bore) discard;",
          );
      };
    });
  }
  if (index === 2) {
    const knot = subject.children[0] as T.Mesh;
    const pos = knot.geometry.attributes.position;
    const open = pos.clone();
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        y = pos.getY(j),
        r = Math.hypot(x, y);
      const stretch = 1 + 0.24 / Math.max(0.001, r);
      open.setXYZ(j, x * stretch, y * stretch, pos.getZ(j));
    }
    knot.geometry.morphAttributes.position = [open];
    knot.updateMorphTargets();
  }
  const aim = new T.Vector3();
  function align(f: number) {
    const open = smooth(f, 0.135, 0.35);
    const scale = subject.scale.x;
    aim
      .copy(center)
      .multiplyScalar(scale)
      .applyQuaternion(subject.quaternion)
      .add(subject.position);
    axis.set(aim.x, aim.y);
    group.position.copy(aim);
    group.position.z = 0;
    group.visible = open > 0.0001;
    const width = radius * open * scale;
    group.scale.set(width, width, 1);
    bore.value = width * 1.014;
    if (index === 2)
      (subject.children[0] as T.Mesh).morphTargetInfluences![0] = open;
    return aim;
  }
  return { group, align };
}

// Foreground landmarks continue past the viewer after the threshold.
export function approach(index: number) {
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({
    color: ["#ffffff", "#f2e9ff", "#f19b48", "#75ecff", "#eace98", "#ffbb7a"][
      index
    ],
    roughness: 0.23,
    metalness: 0.55,
  });
  const geo = [
    new T.OctahedronGeometry(),
    new T.SphereGeometry(1, 16, 12),
    new T.BoxGeometry(),
    new T.BoxGeometry(),
    new T.PlaneGeometry(1, 1.5),
    new T.IcosahedronGeometry(1, 0),
  ][index];
  const count = index === 5 ? 240 : 64;
  mat.side = T.DoubleSide;
  const mesh = new T.InstancedMesh(geo, mat, count);
  const o = new T.Object3D();
  for (let j = 0; j < count; j++) {
    const t = j / count,
      a = j * 2.39996,
      r = 1.9 + 1.12 * Math.sin(j * 1.79) ** 2 + 2.1 * t;
    o.position.set(r * Math.cos(a), r * Math.sin(a), 8.4 - t * 8);
    o.rotation.set(0.32 * Math.sin(a), 0.46 * Math.cos(a), a);
    const s = 0.1 + 0.31 * Math.abs(Math.cos(j * 0.53));
    o.scale.setScalar(s);
    if (index === 2) o.scale.set(0.54, 2.1, 0.19);
    if (index === 3) o.scale.set(0.07, 0.05, 1.8);
    if (index === 4) o.scale.set(0.78, 0.93, 0.12);
    if (index === 5) o.scale.multiplyScalar(0.44);
    o.updateMatrix();
    mesh.setMatrixAt(j, o.matrix);
  }
  root.add(mesh);
  return root;
}
