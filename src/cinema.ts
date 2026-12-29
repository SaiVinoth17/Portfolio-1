import * as T from "three";
const vertexShader = `
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}
`;
const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fb(vec2 p){
 float a=.55,s=0.;
 for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;a*=.49;}
 return s;
}`;
export function backdrop(index: number) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      surface: { value: null as T.Texture | null },
      relief: { value: null as T.Texture | null },
      surfaceAmount: { value: 0 },
      reliefAmount: { value: 0 },
      aspect: { value: 1 },
      offset: { value: new T.Vector2() },
    },
    defines: { WORLD: index },
    vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
 varying vec2 v;
 uniform float t,aspect,surfaceAmount,reliefAmount;
 uniform sampler2D surface,relief;
 uniform vec2 offset;
 ${noise}
 void main(){
 vec2 p=(v-.5)*vec2(aspect,1.)+offset;
 float l=length(p);
 vec3 c;
 #if WORLD==0
 vec2 q=p*3.4;
 float f=fb(q+vec2(.05*t,0.));
 q+=vec2(f,fb(q*1.3-.036*t))*.91;
 float a=fb(q*2.3+t*.024);
 float caustic=abs(a-.51);
 vec2 surfaceUV=fract(p*.42+.5+vec2(.014*t,-.008*t));
 vec2 normal=texture2D(relief,surfaceUV).rg-.5;
 float ice=texture2D(surface,fract(surfaceUV+normal*.045*reliefAmount)).r;
 c=mix(vec3(.024,.43,.39),vec3(.91,1.,.83),clamp(.24+f*.87+p.y*.46+.16*sin(q.x*3.+q.y),0.,1.));
 c+=vec3(.76,1.,.94)*(.19*exp(-caustic*29.)+.082*sin(a*25.));
 c+=.17*pow(max(.0,sin(q.x*5.+q.y*3.)),4.);
 c=mix(c,c*.66+vec3(.39,.55,.50)*ice,surfaceAmount*.63);
 #elif WORLD==1
 vec2 q=p*2.8+vec2(t*.033,0.);
 float f=fb(q+fb(q*1.6));
 c=mix(vec3(1.,.66,.68),vec3(.16,.39,.88),smoothstep(-.35,.46,p.y));
 c=mix(c,vec3(1.,.96,.9),smoothstep(.35,.71,f-.27*p.y));
 vec3 skyFilm=texture2D(surface, vec2(v.x,1.-v.y)).rgb;
 c=mix(c,skyFilm, surfaceAmount*.2*smoothstep(.24,.88,v.y));
 #elif WORLD==2
 c=mix(vec3(.31,.018,.05),vec3(1.,.49,.18),exp(-2.4*l));c+=.27*fb(p*6.+t*.02);
 #elif WORLD==3
 float a=fb(p*5.+t*.012);
 c=mix(vec3(.016,.025,.085),vec3(.31,.28,.75),exp(-3.*l)*a*1.68);
 c+=vec3(.16,.38,.61)*pow(fb(vec2(p.x*9.,p.y*1.7)+t*.052),3.); c+=vec3(.06,.25,.34)*pow(1.-abs(v.y-.4),9.);
 #elif WORLD==4
 c=mix(vec3(.86,.74,.56),vec3(1.,.98,.89),smoothstep(.98,.0+1.1,1.55-l))+.18*(fb(p*9.)-.55)+.042*sin(70.*p.y+15.*fb(p*3.+t*.04));
 #else
 float f=fb(vec2(p.x*3.,p.y*7.)+fb(p*5.-t*.04)+t*.014);
 float r=length(p-vec2(0.,.025));
 vec3 gas=mix(vec3(.29,.11,.49),vec3(1.,.33,.12),f);
 c=vec3(.026,.014,.085)+gas*(pow(f,3.)+.92*exp(-4.*r));
 c+=vec3(1.,.58,.29)*exp(-abs(r-.32)*12.)*f;
 float ray=texture2D(surface,fract(v*.76+vec2(.037*sin(t*.08),.12))).r;
 c+=vec3(.48,.19,.043)*ray*surfaceAmount*(1.-smoothstep(.0,.78,r))*.28;
 #endif
 gl_FragColor=vec4(pow(max(vec3(0.),c),vec3(2.2)),1.);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}
export function compositor() {
  const scene = new T.Scene(),
    camera = new T.Camera();
  const uniforms = {
    a: { value: null as T.Texture | null },
    aspect: { value: 1 },
    time: { value: 0 },
    flight: { value: 0 },
  };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
 varying vec2 v;

 uniform sampler2D a;
 uniform float time,flight;
 ${noise}
 void main(){
 vec2 p=v-.5;
 float radial=dot(p,p);
 vec2 q=v-p*radial*flight*.18;
 vec2 fringe=p*(.001+.018*flight)*radial;
 vec3 col=vec3(texture2D(a,q+fringe).r,texture2D(a,q).g,texture2D(a,q-fringe).b);
 col+=flight*.14*(texture2D(a,q-p*.022).rgb+texture2D(a,q-p*.038).rgb-2.*col);
 
 col=pow(max(col,vec3(0.)),vec3(.45455));col*=1.-.13*pow(length(p)*1.44,3.);
 col+=(hash(gl_FragCoord.xy+floor(time*15.))-.5)*.064;
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { scene, camera, uniforms, mesh };
}
