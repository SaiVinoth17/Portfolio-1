import { lettering } from "./lettering";
import { surfaces } from "./surfaces";
import { passage, approach, crossing, gateZ } from "./passage";
import { useEffect, useRef } from "react";
import * as T from "three";
import { realm } from "./realms";
import { compositor } from "./cinema";
import { lightStudio } from "./objects";
import { travel } from "./path";

function build(el: HTMLDivElement) {
  const gl = new T.WebGLRenderer({
    alpha: false,
    powerPreference: "high-performance",
  });
  el.appendChild(gl.domElement);
  const lens = new T.PerspectiveCamera(46, 1, 0.04, 90);
  const env = lightStudio();
  const places = Array.from({ length: 6 }, (_, i) => realm(i, env));
  const type = places.map(({ scene }, i) => lettering(scene, i));
  const wind = places.map(({ scene, land, subject }, i) =>
    surfaces(scene, land, subject, i),
  );
  const post = compositor();
  const targets = [0, 1].map(
    () => new T.WebGLRenderTarget(1, 1, { samples: 2 }),
  );

  const gates = places.slice(0, -1).map(({ scene, subject }, i) => {
    const gate = passage(i, subject, targets[1].texture);
    scene.add(gate.group);
    return gate;
  });
  const arrivals = places.map(({ scene }, i) => {
    const obj = approach(i);
    scene.add(obj);
    return obj;
  });
  const pointer = new T.Vector2(),
    mouse = new T.Vector2();
  const smooth = T.MathUtils.smoothstep;
  const look = new T.Vector3();
  lens.near = 0.008;
  function move(e: PointerEvent) {
    pointer.set(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    );
  }
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    gl.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(1620000 / (w * h))),
    );
    gl.setSize(w, h);
    for (const target of targets)
      target.setSize(gl.domElement.width, gl.domElement.height);
    lens.aspect = w / h;
    post.uniforms.aspect.value = w / h;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  window.addEventListener("pointermove", move);
  const { sin, cos } = Math;
  function render(i: number, delta: number, time: number, slot: number) {
    const { scene, subject: g, land, sky } = places[i];

    const wide = lens.aspect >= 0.95;
    const rest = wide ? 6.85 : Math.max(7, 6.15 / lens.aspect);
    type[i](delta, lens.aspect, rest, time);
    wind[i](time, delta);
    const departure = Math.max(delta, 0);
    const k = smooth(departure, 0.025, 0.27);
    const u = sky.material.uniforms;
    u.t.value = time;
    u.aspect.value = lens.aspect;
    g.position.x = 0;
    const scale = wide ? Math.min(1.19, lens.aspect * 0.74) : 1.08;
    g.scale.setScalar(scale);
    g.position.y = 0.075 * sin(time * 0.87 + i);
    g.rotation.set(
      0.14 * sin(time * 0.43) + mouse.y * 0.17,
      0.18 * sin(time * 0.37) + mouse.x * 0.2,
      0.09 * cos(time * 0.49),
    );
    if (i === 0) {
      g.rotation.set(
        -0.42 + mouse.y * 0.32 + 0.16 * cos(time * 0.43),
        -0.33 + mouse.x * 0.36,
        time * 0.082,
      );
      g.scale.multiplyScalar(wide ? 1.11 : 1.06);
      g.children.forEach((leaf, j) => {
        if (j >= 27) return;
        leaf.rotation.z =
          leaf.userData.base + sin(time * 0.61 + leaf.userData.layer) * 0.11;
        leaf.rotation.x = 0.08 * sin(j + time * 0.8) + k * 0.18;
      });
      land.rotation.z = time * 0.026;
      land.position.y = 0.28 * sin(time * 0.43);
    }
    if (i === 1) {
      g.rotation.z = 0.12;
      g.scale.multiplyScalar(wide ? 1.24 : 1);
      g.children.forEach((obj, j) => {
        obj.position.y = 0.18 * sin(time + j * 1.8);
        obj.rotation.y = (1 - j) * (0.4 + 0.21 * cos(time * 0.82));
        obj.position.x = (j - 1) * (1.48 + k * 2);
      });
      land.position.y = sin(time * 0.43) * 0.35;
    }
    if (i === 2) {
      g.rotation.x = 1.28 * sin(time * 0.22) + mouse.y * 0.33;
      g.rotation.z = time * 0.26;
      land.rotation.z = -0.11 + 0.07 * cos(time * 0.4);
    }
    if (i === 3) {
      g.rotation.x -= 0.46;
      g.rotation.z = 0.34;
      g.children.forEach((o, j) => {
        if (j >= 32 && j < 62) o.visible = j < 51 || sin(j - time * 2) > 0.18;
      });
    }
    if (i === 4) {
      land.rotation.z = time * 0.055 + delta * 1.8;
      g.rotation.z = 0.48 + time * 0.17;
      g.children.forEach((o, j) => {
        o.rotation.z = 0.41 * sin(j * 0.25 + time);
        o.position.y = o.userData.y * (1 + k * 2);
        o.position.x = cos(time + j * 0.32) * (0.12 + k * 2);
      });
    }
    if (i === 5) {
      land.rotation.z = 0.33 + 0.18 * sin(time * 0.15);
      land.rotation.y = time * 0.048;
      g.rotation.z = time * 0.1;
      g.scale.setScalar(wide ? 1.06 : 1.04);
    }

    // Pivot each model to present a clear line of flight. The view never
    // backs away from the object as the scroll advances.
    g.rotation.x *= 1 - k;
    g.rotation.y *= 1 - k;
    if (i === 3) g.rotation.z *= 1 - k;
    g.position.y *= 1 - k;
    if (i === 0) {
      g.children.forEach((part, j) => {
        if (j < 27) {
          const a = part.rotation.z;
          const spread = k * (0.42 + part.userData.layer * 0.06);
          part.position.x = spread * cos(a);
          part.position.y = spread * sin(a);
          part.position.z =
            part.userData.layer * 0.23 -
            k * (0.48 + part.userData.layer * 0.28);
        } else {
          const close = smooth(departure, 0.055, 0.235);
          part.scale.setScalar(1 - close);
          part.visible = close < 1;
        }
      });
    }
    if (i === 1) g.children[1].position.y *= 1 - k;
    if (i === 4) {
      g.children.forEach((band, j) => {
        const sign = j < 12 ? -1 : 1;
        band.position.x = band.position.x * (1 - k) + k * 0.21 * sin(j);
        band.position.y =
          band.userData.y * (1 - k) +
          k * sign * (0.57 + 0.17 * Math.abs(12 - j));
        band.position.z = k * (0.12 * Math.abs(12 - j) - 0.42);
        band.rotation.z = band.rotation.z * (1 - k);
        band.rotation.x = k * 0.06 * sign;
      });
      g.rotation.z = (1 - k) * (0.45 + 0.6 * sin(time * 0.33));
    }
    const target = gates[i]?.align(departure) ?? g.position;
    const fog = scene.fog as T.Fog;
    const arriving = delta < 0;
    const ahead = arriving ? Math.max(0, -delta) : 0;
    const remaining = ahead / (1 - crossing);
    const focus = smooth(Math.abs(delta), 0, arriving ? 0.34 : 0.265);
    const locked = smooth(departure, 0.04, 0.33);
    const bank = [-0.56, 0.41, -0.83, 0.36, -0.62, 0.52][i];
    // Hermite depth curves meet at the threshold. The outgoing lens travels
    // through z=0 and reaches the far plane of the bore, not just its face.
    const s = departure / crossing;

    const dive = Math.min(1, departure / 0.29);
    const tunnel = Math.max(0, (departure - 0.29) / (crossing - 0.29));
    const nearDepth =
      departure <= 0.29
        ? rest +
          (1.74 - rest) * dive * dive * (3 - 2 * dive) +
          3.42 * dive * dive * (1 - dive)
        : 1.74 +
          (gateZ - 1.74) * tunnel -
          1.02 * tunnel * (1 - tunnel) * (1 - 2 * tunnel);
    const extra =
      remaining <= 1
        ? 8.4 * remaining * remaining * (2.48 - 1.48 * remaining)
        : 8.4 + 4.368 * (remaining - 1);
    const depth = arriving ? rest + extra : Math.max(nearDepth, gateZ + 0.012);
    const sweep = arriving
      ? sin(Math.PI * Math.min(1, remaining)) ** 2
      : sin(Math.PI * s) ** 2 * (1 - locked);
    const yaw = (1 - focus) * mouse.x * 0.105;
    const pitch = (1 - focus) * (mouse.y * 0.047 + (i === 3 ? 0.14 : 0));
    const dx = [-1.32, 1.1, -1.42, 1.55, -0.74, 0.88][i];
    const dy = [0.76, -1.24, 0.68, 1.35, -1.33, 0.91][i];
    const align = smooth(departure, 0.02, 0.27);
    lens.position.set(
      depth * sin(yaw) + target.x * align + dx * sweep,
      depth * sin(pitch) + target.y * align + dy * sweep,
      depth * cos(pitch) * cos(yaw),
    );
    look.set(target.x * align, target.y * align, Math.min(0, depth - 1.5));
    lens.lookAt(look);
    const twist = arriving
      ? bank * sin(Math.min(remaining, 1) * Math.PI) ** 2
      : bank * sin(s * Math.PI) ** 2;
    lens.rotateZ(twist + (i === 3 ? -0.055 : 0) * (1 - focus));
    lens.fov = 46 + focus * 16;
    lens.updateProjectionMatrix();
    lens.projectionMatrix.elements[8] = 0;
    lens.projectionMatrix.elements[9] = -(wide ? 0.04 : 0.21) * (1 - focus);
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    u.offset.value.set(yaw * 0.21 + sweep * 0.08, -pitch * 0.23 + sweep * 0.06);
    fog.near = rest + extra - 1;
    fog.far = rest + extra + [12, 16, 23, 31, 13, 26][i];
    arrivals[i].position.z = rest;
    arrivals[i].visible = arriving && extra > 0.01;
    arrivals[i].rotation.z = remaining * 0.72;

    gl.setRenderTarget(targets[slot]);
    gl.render(scene, lens);
  }
  let frame = 0,
    previous = 0,
    slow = 0;
  function draw(ms: number) {
    frame = requestAnimationFrame(draw);
    if (ms - previous > 42 && ms - previous < 420) slow++;
    else slow = Math.max(0, slow - 1);
    previous = ms;
    if (slow === 14) {
      for (const target of targets)
        target.setSize(
          Math.ceil(gl.domElement.width * 0.72),
          Math.ceil(gl.domElement.height * 0.72),
        );
      slow = 15;
    }
    const t = ms * 0.001,
      p = travel.position,
      index = Math.min(4, Math.floor(p)),
      f = p - index;
    mouse.lerp(pointer, 0.065);

    // Render the destination first. Its only visible pixels before crossing
    // belong to the depth-tested opening in the departing model.
    if (f > 0.134) render(index + 1, f - 1, t, 1);
    if (f < crossing) render(index, f, t, 0);
    const u = post.uniforms;
    u.a.value = targets[f < crossing ? 0 : 1].texture;
    u.time.value = t;
    u.flight.value = Math.sin(Math.PI * f) ** 2;
    gl.setRenderTarget(null);
    gl.render(post.scene, post.camera);
  }
  draw(0);
  travel.ready = true;
  window.dispatchEvent(new Event("worldready"));
  return () => {
    travel.ready = false;
    window.removeEventListener("pointermove", move);
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const root of [...places.map((p) => p.scene), post.scene])
      root.traverse((o) => {
        if ("geometry" in o) {
          const m = o as T.Mesh;
          m.geometry.dispose();
          for (const mat of [m.material].flat()) {
            if ("map" in mat && mat.map instanceof T.Texture) mat.map.dispose();
            mat.dispose();
          }
          if (m instanceof T.InstancedMesh) m.dispose();
        }
      });
    targets.forEach((t) => t.dispose());
    env.dispose();
    gl.dispose();
    gl.domElement.remove();
  };
}
export default function World({ fail }: { fail: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    try {
      const clean = build(el);
      el.addEventListener("webglcontextlost", fail);
      return () => {
        el.removeEventListener("webglcontextlost", fail);
        clean();
      };
    } catch {
      fail();
    }
  }, []);
  return <div aria-hidden className="world" ref={root} />;
}
