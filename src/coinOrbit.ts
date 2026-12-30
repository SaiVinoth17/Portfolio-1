import * as T from "three";
import { gardenTime } from "./fields";

export function coinOrbit(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  atlas: T.Texture,
) {
  const geometry = new T.CylinderGeometry(1, 1, 0.17, 24);
  geometry.setAttribute(
    "tileX",
    new T.InstancedBufferAttribute(
      new Float32Array([0, 171, 986, 1157, 1327, 1498, 1669, 1840]),
      1,
    ),
  );
  const material = new T.ShaderMaterial({
    uniforms: { atlas: { value: atlas } },
    transparent: true,
    vertexShader: `
    attribute float tileX;
    varying vec2 point;
    varying float rim;
    void main(){
      point=(vec2(tileX,0.)+1.+uv*169.)/2048.;
      rim=abs(normal.y);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform sampler2D atlas;
    varying vec2 point;
    varying float rim;
    void main(){
      vec4 logo=texture2D(atlas,point);
      gl_FragColor=vec4(mix(vec3(.83,.85,.82),logo.rgb,logo.a*rim),1.);
    }`,
  });
  const orbit = new T.InstancedMesh(geometry, material, 8);
  orbit.frustumCulled = false;
  scene.add(orbit);
  const coin = new T.Object3D();
  return (position: number, time: number) => {
    const p = gardenTime(position);
    orbit.visible = p > 0.09 && p < 0.5;
    if (!orbit.visible) return;
    const height = 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    orbit.quaternion.copy(camera.quaternion);
    orbit.position.copy(camera.position);
    orbit.translateZ(-1);
    orbit.translateX((p - 0.38) * height * 0.36);
    orbit.translateY(
      height * (-0.22 + 0.24 * T.MathUtils.smoothstep(p, 0.26, 0.42)),
    );
    const size = height * Math.min(1, camera.aspect);
    for (let i = 0; i < orbit.count; i++) {
      const phase = p - i * 0.006;
      const amount =
        T.MathUtils.smoothstep(phase, 0.09, 0.18) *
        (1 - T.MathUtils.smoothstep(phase, 0.36, 0.45));
      const a = (i * Math.PI) / 4 + time * 0.53;
      const r = amount * size * 0.25;
      coin.position.set(
        Math.cos(a) * r,
        Math.sin(a) * r,
        Math.sin(a + 0.8) * r * 0.42,
      );
      coin.rotation.set(
        Math.PI / 2 + Math.cos(a) * 0.45,
        Math.sin(time * 2 + i) * 1.58,
        a * 0.3,
      );
      coin.scale.setScalar(0.053 * amount * size);
      coin.updateMatrix();
      orbit.setMatrixAt(i, coin.matrix);
    }
    orbit.instanceMatrix.needsUpdate = true;
  };
}
