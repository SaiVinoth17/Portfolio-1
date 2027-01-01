precision highp float;
uniform sampler2D tDiffuse;
uniform sampler2D uNormalMask;
uniform sampler2D uRefractionMap;
uniform float uRefraction;
uniform float uDispersion;
uniform float uMapStrength;
uniform vec2  uMapScale;
uniform vec3  uTintColor;
uniform float uFresnelPower;
uniform vec2  uPixelSize;
uniform float uEdgeHighlight;
varying vec2 vUv;

vec2 clampRefr(vec2 uv) {
  return clamp(uv, vec2(0.002), vec2(0.998));
}

void main() {
  vec4 m = texture2D(uNormalMask, vUv);
  vec4 live = texture2D(tDiffuse, vUv);
  if (m.r + m.g < 0.01) {
    gl_FragColor = vec4(live.rgb, 0.0);
    return;
  }
  vec2 nxy = m.rg * 2.0 - 1.0;
  float nz = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
  // Preserve remote rear-shard alpha packing contract matching mask.frag/refraction.ts.
  float rear = step(0.5, m.a);
  vec2 uv = vec2(m.b, (m.a - 0.51 * rear) / 0.49);
  float rm = texture2D(uRefractionMap, clamp(uv * uMapScale, 0.0, 1.0)).r;
  vec2 metric = vec2(uPixelSize.x / uPixelSize.y, 1.0);
  float bend = uRefraction + (rm - 0.5) * uMapStrength * 0.42;
  vec2 offset = nxy * metric * bend / (1.0 + abs(bend));
  float dispAmt = uDispersion * mix(0.45, 1.15, 1.0 - nz);
  vec3 glass;
  if (dispAmt < 0.001) {
    glass = texture2D(tDiffuse, clampRefr(vUv + offset)).rgb;
  } else {
    glass = vec3(
      texture2D(tDiffuse, clampRefr(vUv + offset * (1.0 - dispAmt))).r,
      texture2D(tDiffuse, clampRefr(vUv + offset)).g,
      texture2D(tDiffuse, clampRefr(vUv + offset * (1.0 + dispAmt))).b
    );
  }
  glass *= uTintColor;
  float fresnel = 0.04 + 0.96 * pow(1.0 - nz, uFresnelPower);
  vec3 reflected = reflect(vec3(0.0, 0.0, -1.0), normalize(vec3(nxy, nz)));
  float strip = dot(reflected, normalize(vec3(-0.42, 0.8, 0.43)));
  vec3 environment = mix(vec3(0.10, 0.018, 0.012), vec3(0.88, 0.54, 0.39), reflected.y * 0.5 + 0.5);
  environment += vec3(1.0, 0.91, 0.79) * pow(max(strip, 0.0), 20.0) * 3.0;
  glass = mix(glass, environment, fresnel);
  glass += vec3(0.075, 0.052, 0.057) * (1.0 + rear);
  if (uEdgeHighlight > 0.001) {
    vec2 nL = texture2D(uNormalMask, clampRefr(vUv + vec2(-uPixelSize.x, 0.0))).rg;
    vec2 nR = texture2D(uNormalMask, clampRefr(vUv + vec2( uPixelSize.x, 0.0))).rg;
    vec2 nT = texture2D(uNormalMask, clampRefr(vUv + vec2(0.0,  uPixelSize.y))).rg;
    vec2 nB = texture2D(uNormalMask, clampRefr(vUv + vec2(0.0, -uPixelSize.y))).rg;
    float dN = length(nR - nL) + length(nT - nB);
    glass += vec3(1.0) * smoothstep(0.02, 0.15, dN) * uEdgeHighlight;
  }
  gl_FragColor = vec4(glass, 1.0 - rear);
}
