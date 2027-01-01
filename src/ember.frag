precision highp float;
varying float vAlpha;
varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float alpha = (1.0 - smoothstep(0.08, 0.5, d)) * vAlpha;
  vec3 col = mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.52, 0.08), vSeed);
  gl_FragColor = vec4(mix(col, vec3(1.0, 0.9, 0.55), 1.0 - smoothstep(0.0, 0.24, d)), alpha);
}
