precision mediump float;
  varying vec3 vViewNormal;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vec3 n = normalize(vViewNormal);
    // Share the last channel between the normal-map UV and the two focal planes.
    float rear = step(1.45, vDepth);
    gl_FragColor = vec4(n.xy * 0.5 + 0.5, fract(vUv.x), .49 * fract(vUv.y) + .51 * rear);
  }
