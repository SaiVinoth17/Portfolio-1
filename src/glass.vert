varying vec3 vViewNormal;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vViewNormal = normalize(normalMatrix * normal);
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vDepth = gl_Position.w;
  }
