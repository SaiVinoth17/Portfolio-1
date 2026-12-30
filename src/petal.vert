attribute vec3 aOffset;
  attribute vec3 aVelocity;
  attribute float aPhase;
  attribute vec4 aPetalRect;
  attribute float aScale;
  attribute vec2 aRotSpeed;
  uniform float uTime;
  uniform float uSwirlTime;
  uniform vec3 uBounds;
  uniform vec3 uBoundsCenter;
  uniform float uEntry;
  varying vec2 vUv;
  varying vec4 vPetalRect;
  varying float vOpacity;
  varying float vBrightness;
  varying float vSaturation;
  varying float vFresnel;
  vec3 wrapPos(vec3 p, vec3 b) {
    return mod(p + b, 2.0 * b) - b;
  }
  void main() {
    vec3 cp = wrapPos(aOffset + aVelocity * uTime - uBoundsCenter, uBounds);
    float entryStagger = aPhase / 6.283;
    float entryT = clamp((uEntry - entryStagger * 0.3) / 0.7, 0.0, 1.0);
    float entryEase = entryT * entryT * (3.0 - 2.0 * entryT);
    cp.x += (1.0 - entryEase) * uBounds.x * 3.0;
    float swirlAngle = uSwirlTime * (0.2 + aPhase * 0.1);
    float cs = cos(swirlAngle), ss = sin(swirlAngle);
    cp.xz = mat2(cs, -ss, ss, cs) * cp.xz;
    cp.x += sin(cp.y * 8.0 + uTime * 1.3 + aPhase) * 0.02 * entryEase;
    cp.z += sin(cp.y * 6.0 + uTime * 1.3 * 0.9 + aPhase * 1.7) * 0.02 * entryEase;
    cp.y += sin(cp.x * 7.0 + uTime * 1.3 * 0.7 + aPhase * 0.5) * 0.02 * 0.5 * entryEase;
    float fadeX = smoothstep(0.0, 0.3, (uBounds.x - abs(cp.x)) / uBounds.x);
    float fadeY = smoothstep(0.0, 0.3, (uBounds.y - abs(cp.y)) / uBounds.y);
    float fadeZ = smoothstep(0.0, 0.3, (uBounds.z - abs(cp.z)) / uBounds.z);
    float depth = -(modelViewMatrix * vec4(cp+uBoundsCenter,1.)).z;
    vOpacity = fadeX * fadeY * fadeZ * smoothstep(.11,.36,depth);
    vec3 worldOffset = cp + uBoundsCenter;
    if (vOpacity < 0.001) {
      gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
      return;
    }
    vec3 pos = position * aScale;
    float waveArg = position.x * 6.0 + uTime * 3.0 + aPhase;
    pos.z += sin(waveArg) * 0.12 * aScale;
    float ax = aPhase + uTime * aRotSpeed.x;
    float ay = aPhase * 1.3 + uTime * aRotSpeed.y;
    float cx = cos(ax), sx = sin(ax);
    float cy = cos(ay), sy = sin(ay);
    mat3 rot = mat3(
       cy,     sy * sx,  sy * cx,
       0.0,    cx,      -sx,
      -sy,     cy * sx,  cy * cx
    );
    pos = rot * pos;
    float dzdx = cos(waveArg) * 6.0 * 0.12 * aScale;
    vec3 worldNormal = normalize(rot * vec3(-dzdx, 0.0, 1.0));
    vec3 worldPos = (modelMatrix * vec4(pos + worldOffset, 1.0)).xyz;
    vec3 viewDir = normalize(cameraPosition - worldPos);
    float f = 1.0 - abs(dot(worldNormal, viewDir));
    vFresnel = f * f;
    pos += worldOffset;
    vUv = uv;
    vPetalRect = aPetalRect;
    vBrightness = 0.7 + fract(aPhase * 3.17) * 0.6;
    vSaturation = 0.6 + fract(aPhase * 5.43) * 0.8;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
