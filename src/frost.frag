precision highp float;
uniform sampler2D tDiffuse;
uniform sampler2D uMark;
uniform sampler2D uTrailTexture;
uniform sampler2D uFrostTexture;
uniform sampler2D uIceNormalTxt;
uniform float     uOpacity;
uniform float     uWhiteout;
uniform float     uTrailWhite;
uniform float     uMelt;
uniform float     uCenterWhite;
uniform float     uLightIntensity;
uniform vec2      uFrostCoverScale;
uniform float     uHasFrostTexture;
uniform float     uHasIceNormal;
uniform float     uLoadProgress;
uniform float     uDisplacement;
uniform float     uAspect;
uniform vec2      uNormalBias;
uniform vec2      uFrostShift;
varying vec2 vUv;

float hash(vec2 n) {
  vec3 p = fract(vec3(n.xyx) * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Octagonal SDF for faceted crystalline melt propagation.
float octagonalDist(vec2 d) {
  vec2 a = abs(d);
  float oct = max(max(a.x, a.y), (a.x + a.y) * 0.70710678);
  return mix(length(d), oct, 0.72);
}

void main() {
  vec2 trailData = texture2D(uTrailTexture, clamp(vUv + uFrostShift, 0.0, 1.0)).rg;
  float cleared  = trailData.r;
  float headRaw  = trailData.g;
  vec2 ratioUv = (vUv - 0.5) * uFrostCoverScale + 0.5 + uFrostShift;
  vec4 frostTex = uHasFrostTexture > 0.5
    ? texture2D(uFrostTexture, clamp(ratioUv, 0.0, 1.0))
    : vec4(1.0);
  float iceDensity = frostTex.r;
  float iceLuma    = iceDensity;
  float crystal    = vnoise(vUv * 18.0) * 0.65 + vnoise(vUv * 42.0 + 7.3) * 0.35;

  float freezeVal  = (1.0 - vUv.y) * 0.58 + iceLuma * 0.34 + crystal * 0.08;
  float prog       = uLoadProgress * 1.5;
  float freezeMask = 1.0 - smoothstep(prog - 0.38, prog + 0.04, freezeVal);

  vec2 meltDelta = vUv - 0.5;
  meltDelta.x *= uAspect;
  float meltDist = octagonalDist(meltDelta);
  float meltEdge = uMelt - 0.2 + (iceLuma - 0.5) * 0.18 + (crystal - 0.5) * 0.06;
  float meltMask = smoothstep(meltEdge - 0.07, meltEdge + 0.07, meltDist);

  float clearMask = clamp(1.0 - cleared, 0.0, 1.0);
  vec2 iceNorm = uHasIceNormal > 0.5
    ? texture2D(uIceNormalTxt, clamp(ratioUv, 0.0, 1.0)).rg * 2.0 - 1.0 - uNormalBias
    : vec2(0.0);
  float rimBoost = 1.0 + 0.45 * (4.0 * meltMask * (1.0 - meltMask));
  vec2 disp = iceNorm * vec2(1.0 / uAspect, 1.0) * uDisplacement * rimBoost * iceDensity * clearMask * freezeMask * meltMask;
  vec4 scene = texture2D(tDiffuse, clamp(vUv + disp, 0.002, 0.998));

  // Preserve remote uMark wordmark reveal inside the frosted surface.
  float markWidth = min(0.69, 0.65 / uAspect);
  vec2 markUV = (vUv + disp * min(0.85, markWidth * uAspect * 1.31) - vec2(0.022, 0.034)) / vec2(markWidth, markWidth * uAspect * 0.25);
  float mark = texture2D(uMark, clamp(markUV, 0.0, 1.0)).a * smoothstep(0.75, 1.0, uLoadProgress);
  scene.rgb = mix(scene.rgb, vec3(1.0), mark);

  float centerWhite = 1.0 - smoothstep(uCenterWhite - 0.72, uCenterWhite + 0.04, meltDist);
  scene.rgb = mix(scene.rgb, vec3(1.0), centerWhite);

  // Light the same microfacets responsible for bending the image (from fac0305).
  vec3 normal = normalize(vec3(iceNorm, 1.0));
  vec3 key = normalize(vec3(0.55, 0.76, 0.62));
  float diffuse = max(dot(normal, key), 0.0);
  float roughness = clamp(length(fwidth(normal)), 0.0, 1.0);
  float glint = pow(max(dot(normal, normalize(key + vec3(0.0, 0.0, 1.0))), 0.0),
                    mix(32.0, 12.0, roughness)) / (1.0 + 1.6 * roughness);
  vec3 frostBase = frostTex.rgb * uLightIntensity * (0.64 + 0.62 * diffuse);
  frostBase += vec3(0.75, 0.93, 1.0) * glint * iceDensity * 0.36;

  vec3 frostColor = mix(scene.rgb, frostBase, 0.32);
  float frostAlpha = uOpacity * (1.0 - cleared);
  float edgeZone  = smoothstep(0.42, 0.72, cleared) * (1.0 - smoothstep(0.72, 0.96, cleared));
  float roughEdge = clamp(0.5 + (iceLuma - 0.5) * 2.1 + (crystal - 0.5) * 0.5, 0.0, 1.0);
  frostAlpha = mix(frostAlpha, frostAlpha * roughEdge, edgeZone);
  frostAlpha *= (0.86 + 0.14 * crystal);
  frostAlpha  = clamp(frostAlpha, 0.0, 1.0);

  float freezeEdge = smoothstep(0.0, 0.45, freezeMask) * (1.0 - smoothstep(0.45, 1.0, freezeMask));
  freezeEdge = clamp(freezeEdge + (crystal - 0.5) * 0.05, 0.0, 1.0);
  frostColor = mix(frostColor, vec3(0.773, 1.0, 0.796), freezeEdge * 0.9);
  frostAlpha *= freezeMask;
  frostAlpha = max(frostAlpha, freezeEdge * 0.92);

  float cappedCleared = min(cleared, 2.0);
  float trailGlow = smoothstep(0.04, 0.42, cappedCleared)
                  * (1.0 - smoothstep(0.48, 1.15, cappedCleared));
  float trailHead = smoothstep(0.12, 0.52, headRaw);
  float combinedGlow = max(trailGlow * 0.92, trailHead);
  frostColor = mix(frostColor, vec3(0.95, 1.0, 0.97), combinedGlow);
  frostAlpha = max(frostAlpha, combinedGlow * uOpacity);

  frostColor = mix(frostColor, vec3(1.0), uWhiteout);
  frostAlpha = mix(frostAlpha, 1.0, uWhiteout);

  float trailWhite = cleared * uTrailWhite;
  frostColor = mix(frostColor, vec3(1.0), trailWhite);
  frostAlpha = max(frostAlpha, trailWhite * uOpacity);

  frostAlpha *= meltMask;
  float meltRim = pow(4.0 * meltMask * (1.0 - meltMask), 1.35);
  frostColor = mix(frostColor, vec3(0.94, 1.0, 0.96), meltRim * 0.85);
  frostAlpha = max(frostAlpha, meltRim * uOpacity * 0.88);

  vec3 finalRGB = scene.rgb * (1.0 - frostAlpha) + frostColor * frostAlpha;
  float edgeVig = smoothstep(0.36, 0.86, length(vUv - 0.5)) * 0.24 * frostAlpha;
  finalRGB = mix(finalRGB, finalRGB * vec3(0.76, 0.88, 0.86), edgeVig);
  gl_FragColor  = vec4(finalRGB, scene.a);
}
