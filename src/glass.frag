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
  void main() {
    vec4 m = texture2D(uNormalMask, vUv);
    vec4 live = texture2D(tDiffuse, vUv);
    if (m.r + m.g < 0.01) {
      gl_FragColor = vec4(live.rgb, 0.);
      return;
    }
    vec2 nxy = m.rg * 2.0 - 1.0;
    float nz  = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
    float rear = step(.5,m.a);
    vec2 uv = vec2(m.b, (m.a - .51 * rear) / .49);
    float rm = texture2D(uRefractionMap, uv * uMapScale).r;
    // Bend in screen-height units, limiting displacement at grazing angles.
    vec2 metric = vec2(uPixelSize.x / uPixelSize.y, 1.);
    float bend = uRefraction + (rm - .5) * uMapStrength * .42;
    vec2 offset = nxy * metric * bend / (1. + abs(bend));
    vec3 glass;
    if (uDispersion < 0.001) {
      glass = texture2D(tDiffuse, vUv + offset).rgb;
    } else {
      glass = vec3(
        texture2D(tDiffuse, vUv + offset * (1.0 - uDispersion)).r,
        texture2D(tDiffuse, vUv + offset).g,
        texture2D(tDiffuse, vUv + offset * (1.0 + uDispersion)).b
      );
    }
    glass *= uTintColor;
    float fresnel = 0.04 + 0.96 * pow(1.0 - nz, uFresnelPower);
    vec3 reflected = reflect(vec3(0.,0.,-1.), normalize(vec3(nxy,nz)));
    float strip = dot(reflected, normalize(vec3(-.42,.8,.43)));
    vec3 environment = mix(vec3(.10,.018,.012), vec3(.88,.54,.39), reflected.y*.5+.5);
    environment += vec3(1.,.91,.79)*pow(max(strip,0.),20.)*3.;
    glass = mix(glass, environment, fresnel);
    glass += vec3(.075,.052,.057) * (1. + rear);
    if (uEdgeHighlight > 0.001) {
      vec2 nL = texture2D(uNormalMask, vUv + vec2(-uPixelSize.x, 0.0)).rg;
      vec2 nR = texture2D(uNormalMask, vUv + vec2( uPixelSize.x, 0.0)).rg;
      vec2 nT = texture2D(uNormalMask, vUv + vec2(0.0,  uPixelSize.y)).rg;
      vec2 nB = texture2D(uNormalMask, vUv + vec2(0.0, -uPixelSize.y)).rg;
      float dN = length(nR - nL) + length(nT - nB);
      glass += vec3(1.0) * smoothstep(0.02, 0.15, dN) * uEdgeHighlight;
    }
    gl_FragColor = vec4(glass, 1. - rear);
  }
