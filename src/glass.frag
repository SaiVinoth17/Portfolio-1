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
    gl_FragColor = live;
    return;
  }
  vec2 nxy = m.rg * 2.0 - 1.0;
  float nz = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
  float rm = texture2D(uRefractionMap, clamp(m.ba * uMapScale, 0.0, 1.0)).r;
  vec2 offset = nxy * uRefraction + (rm - 0.5) * uMapStrength * nxy;

  vec3 glass;
  if (uDispersion < 0.001) {
    glass = texture2D(tDiffuse, clampRefr(vUv + offset)).rgb;
  } else {
    // 5-tap spectral dispersion avoids discrete RGB ghosting on thick glass shards.
    vec3 cR  = texture2D(tDiffuse, clampRefr(vUv + offset * (1.0 - uDispersion * 1.15))).rgb;
    vec3 cY  = texture2D(tDiffuse, clampRefr(vUv + offset * (1.0 - uDispersion * 0.55))).rgb;
    vec3 cG  = texture2D(tDiffuse, clampRefr(vUv + offset)).rgb;
    vec3 cCy = texture2D(tDiffuse, clampRefr(vUv + offset * (1.0 + uDispersion * 0.55))).rgb;
    vec3 cB  = texture2D(tDiffuse, clampRefr(vUv + offset * (1.0 + uDispersion * 1.15))).rgb;
    glass = vec3(
      cR.r * 0.65 + cY.r * 0.35,
      cY.g * 0.25 + cG.g * 0.50 + cCy.g * 0.25,
      cCy.b * 0.35 + cB.b * 0.65
    );
  }

  // Slight internal absorption tint deepens glass body compared to a flat overlay.
  glass *= mix(uTintColor, uTintColor * vec3(0.92, 0.96, 1.02), 1.0 - nz);

  // Schlick Fresnel with subtle cool sky / warm crimson environment split reflection.
  float ndv = clamp(nz, 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, max(2.5, uFresnelPower * 0.72));
  vec3 envRefl = mix(vec3(0.98, 0.74, 0.68), vec3(0.90, 0.95, 1.0), smoothstep(-0.35, 0.65, nxy.y));
  glass += envRefl * fresnel * 0.88;

  // Bevel specular highlight from normal discontinuity across shard facets.
  if (uEdgeHighlight > 0.001) {
    vec2 nL = texture2D(uNormalMask, clampRefr(vUv + vec2(-uPixelSize.x, 0.0))).rg;
    vec2 nR = texture2D(uNormalMask, clampRefr(vUv + vec2( uPixelSize.x, 0.0))).rg;
    vec2 nT = texture2D(uNormalMask, clampRefr(vUv + vec2(0.0,  uPixelSize.y))).rg;
    vec2 nB = texture2D(uNormalMask, clampRefr(vUv + vec2(0.0, -uPixelSize.y))).rg;
    float dN = length(nR - nL) + length(nT - nB);
    float bevel = smoothstep(0.025, 0.16, dN);
    glass += vec3(0.96, 0.98, 1.0) * bevel * (uEdgeHighlight * 1.15);
  }
  gl_FragColor = vec4(glass, live.a);
}
