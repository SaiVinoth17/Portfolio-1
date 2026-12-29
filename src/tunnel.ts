import * as T from "three";
// Shader chunks from the supplied tunnel material.
export function tunnelMaterial() {
  const uniforms = {
    uPulseTime: { value: 0 },
    uPulseFreq: { value: 0.1 },
    uPulseWidth: { value: 0.05 },
    uPulseGain: { value: 3 },
    uPlaneGlowZ: { value: 0 },
    uPlaneGlowStrength: { value: 0.9 },
    uPlaneGlowWidth: { value: 2 },
    uPlaneGlowColor: { value: new T.Color("#95ffbd") },
    uBandFreq: { value: 1 / 0.67 },
    uBandWidth: { value: 0.445 },
    uBandStrength: { value: 1 },
    uBandPhase: { value: 0 },
    uBandTransparent: { value: 0 },
    uBandOrigin: { value: 0 },
  };
  const material = new T.MeshStandardMaterial({
    color: 0x42ffb7,
    emissive: 0x004216,
    emissiveIntensity: 0.5,
    metalness: 0.29,
    roughness: 0.34,
    side: T.DoubleSide,
    transparent: true,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
varying float vTunnelZ;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
vTunnelZ = (modelMatrix * vec4(transformed, 1.0)).z;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
varying float vTunnelZ;
uniform float uPulseTime;
uniform float uPulseFreq;
uniform float uPulseWidth;
uniform float uPulseGain;
uniform float uPlaneGlowZ;
uniform float uPlaneGlowStrength;
uniform float uPlaneGlowWidth;
uniform vec3 uPlaneGlowColor;
uniform float uBandFreq;
uniform float uBandWidth;
uniform float uBandStrength;
uniform float uBandPhase;
uniform float uBandTransparent;
uniform float uBandOrigin;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
    {
      // Band centre at fract()==0, travelling toward -Z (out of the tunnel,
      // toward the viewer) as time grows; min(q, 1-q) is the wrap-seamless
      // distance to the centre.
      float q = fract(vTunnelZ * uPulseFreq + uPulseTime);
      float bd = min(q, 1.0 - q);
      float band = 1.0 - smoothstep(0.0, uPulseWidth, bd);
      totalEmissiveRadiance *= 1.0 + uPulseGain * band;
    }
    {
      // Glow ring at the exit plane's world Z — ADDS uPlaneGlowColor emissive
      // in a band around uPlaneGlowZ, brightening as the plane fades in.
      float gd = abs(vTunnelZ - uPlaneGlowZ);
      float gband = 1.0 - smoothstep(0.0, uPlaneGlowWidth, gd);
      totalEmissiveRadiance += uPlaneGlowColor * (uPlaneGlowStrength * gband);
    }`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
    {
      // Group-local Z: the tunnel group rides the camera during the cruise,
      // so raw world Z would make the bands slide with scroll.
      float bq = fract((vTunnelZ - uBandOrigin) * uBandFreq + uBandPhase);
      float bdist = min(bq, 1.0 - bq);
      float bmask = (1.0 - step(uBandWidth, bdist)) * uBandStrength;
      // Transparent mode at FULL strength must DISCARD (an alpha-0 fragment
      // still writes depth and would occlude the far wall); while fading it
      // alpha-blends instead — imperceptible against the gate whiteout.
      if (uBandTransparent > 0.5 && bmask > 0.995) discard;
      gl_FragColor.rgb *= 1.0 - bmask * (1.0 - uBandTransparent);
      gl_FragColor.a   *= 1.0 - bmask * uBandTransparent;
    }`,
    );
  };
  return { material, uniforms };
}
