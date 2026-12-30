import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

export async function compareGeometry(renderer) {
  const decoder = new DRACOLoader().setDecoderPath({
    js: "/reference/vendor/draco/draco_wasm_wrapper.js",
    wasm: "/reference/vendor/draco/draco_decoder.wasm",
  });
  const loader = new GLTFLoader().setDRACOLoader(decoder);
  const camera = new T.PerspectiveCamera(36, 1, 0.01, 100);
  camera.position.z = 3.6;
  const angle = document.querySelector("#angle");
  const normal = new T.MeshNormalMaterial({ side: T.DoubleSide });
  const views = [];
  try {
    for (const [i, url] of [
      "./sources/tunnel_new_new.glb",
      "./review/tunnel.glb",
    ].entries()) {
      const { scene } = await loader.loadAsync(url);
      const buffers = new Set();
      scene.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.material.dispose();
        mesh.material = normal;
        const geometry = mesh.geometry;
        for (const attribute of Object.values(geometry.attributes))
          buffers.add(attribute.array.buffer);
        if (geometry.index) buffers.add(geometry.index.array.buffer);
      });
      const bytes = Array.from(buffers).reduce((n, b) => n + b.byteLength, 0);
      const panel = document.querySelectorAll(".model")[i];
      panel.querySelector("span").textContent =
        bytes.toLocaleString() + " bytes in mesh buffers";
      const sphere = new T.Box3()
        .setFromObject(scene)
        .getBoundingSphere(new T.Sphere());
      const turntable = new T.Scene();
      const pivot = new T.Group();
      turntable.add(pivot);
      scene.position.sub(sphere.center);
      pivot.add(scene);
      pivot.scale.setScalar(1 / sphere.radius);
      views.push({
        turntable,
        pivot,
        ctx: panel.querySelector("canvas").getContext("2d"),
      });
    }
  } finally {
    decoder.dispose();
  }
  function draw() {
    for (const { turntable, pivot, ctx } of views) {
      pivot.rotation.y = T.MathUtils.degToRad(Number(angle.value));
      renderer.render(turntable, camera);
      ctx.drawImage(renderer.domElement, 0, 0, 512, 512);
    }
  }
  angle.oninput = draw;
  draw();
}
