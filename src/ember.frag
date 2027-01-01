precision highp float;
varying float vAlpha;
varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float alpha = smoothstep(0.5, 0.08, d) * vAlpha;
  vec3 outerCol = mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.52, 0.08), vSeed);
  vec3 col = mix(outerCol, vec3(1.0, 0.9, 0.55), smoothstep(0.24, 0.0, d));
  gl_FragColor = vec4(col, alpha);
}
