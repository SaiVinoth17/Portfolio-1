precision highp float;
varying vec2 vUv;
uniform sampler2D fromScene,toScene,blurred,rays,portrait;
uniform vec2 texel;
uniform bool filterEdges;
// Sample across the local luminance gradient only at high-contrast edges.
// At fractional resolution sharpen low-contrast detail within the local range.
vec3 resolveScene(vec2 uv, vec3 center){
  vec3 l=texture2D(fromScene,uv-vec2(texel.x,0.)).rgb;
  vec3 r=texture2D(fromScene,uv+vec2(texel.x,0.)).rgb;
  vec3 b=texture2D(fromScene,uv-vec2(0.,texel.y)).rgb;
  vec3 t=texture2D(fromScene,uv+vec2(0.,texel.y)).rgb;
  vec3 lo=min(center,min(min(l,r),min(b,t)));
  vec3 hi=max(center,max(max(l,r),max(b,t)));
  const vec3 Y=vec3(.2126,.7152,.0722);
  vec2 slope=abs(vec2(dot(l-r,Y),dot(t-b,Y)));
  float range=dot(hi-lo,Y);
  float edge=smoothstep(.08,.28,range/(.16+dot(hi,Y)));
  vec3 pair=mix(b+t,l+r,slope.x/(slope.x+slope.y+.0001))*.5;
  vec3 detail=center-(l+r+b+t)*.25;
  return mix(clamp(center+.14*detail,lo,hi),mix(center,pair,.28),edge);
}
uniform float progress,aspect,tick,stage,positionOnTrack,gardenHold;
float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973)); v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
vec3 shaft(float slot){
  vec2 coord=(vUv-.5)*min(vec2(aspect/1.777,1.777/aspect),1.)+.5;
  return texture2D(rays,(coord*vec2(1320.,743.)+vec2(slot*1320.+step(1.5,slot)*2.,0.))/vec2(4096.,2661.)).rgb;
}
void main(){
  vec2 q=vUv-.5,p=q*vec2(aspect,1.);
  float d=length(p),t=progress,flash=0.,blend=t;
  vec3 localGlow=vec3(0.);
  float z=positionOnTrack;
  float soft=smoothstep(.45,.8,z)*(1.-smoothstep(1.36,1.63,z));
  // Match reference radial depth-of-field: crisp subject/typography, silky peripheral bokeh.
  float blur=mix(.54,.80,soft)*smoothstep(.32-.10*soft,.82-.16*soft,d)*smoothstep(.49,.66,z)*(1.-smoothstep(3.13,3.18,z));
  vec2 a=vUv,b=vUv;
  if(stage==0.){
    float pulse=smoothstep(.64,.88,t)*(1.-smoothstep(.88,1.,t));
    flash=pulse*(0.48+0.52*exp(-d*d*2.4));
    blend=smoothstep(.72,.94,t);
  }else if(stage==1.){
    float wave=sin(d*43.-t*26.)*sin(t*3.14159);
    a=.5+q*(1.-.48*t+.045*wave);
    b=.5+q*(1.-.17*(1.-t));
    blend=smoothstep(.23,.71,t+.06*wave-.22*min(d,1.25));
    flash=.32*exp(-abs(d-t*1.9+.7)*18.)*sin(t*3.14159);
  }else if(stage==2.){
    a=.5+q*(1.-t*.76);
    b=.5+q*(.52+.48*t);
    blend=smoothstep(.1,.87,t);
    blur+=.28*smoothstep(.05,.58,d)*sin(3.14159*t);
  }else if(stage==3.){
    // Localized expanding tunnel exit light front from vanishing point to corners.
    float radius=d/(.5*length(vec2(aspect,1.)));
    float front=1.48*smoothstep(.36,1.,t)-radius;
    float core=1.-smoothstep(.03,.32,front);
    float openAmt=smoothstep(.38,.92,t);
    float fadeOut=1.-smoothstep(.88,1.,t);
    flash=smoothstep(.36,.55,t)*smoothstep(-.18,.04,front)*core;
    localGlow=vec3(.84,1.,.92)*exp(-d*d*mix(24.,1.5,openAmt))*smoothstep(.22,.68,t)*fadeOut*.85;
    blend=smoothstep(.01,.29,front);
  }
  vec2 ca=clamp(a,.001,.999),cb=clamp(b,.001,.999);
  vec4 source=texture2D(fromScene,ca);
  vec3 color=source.rgb;
  if(filterEdges && z>.49 && t==0.) color=resolveScene(ca,color);
  // The refraction pass leaves near shards and their print in focus.
  if(z>=1.66 && z<2.4){
    float glassFocus=smoothstep(1.66,1.76,z)*(1.-smoothstep(2.32,2.4,z));
    float defocus=mix(smoothstep(.18,.63,d),.03,source.a);
    blur=mix(blur,defocus,glassFocus);
  }
  if(t>0.)color=mix(color,texture2D(toScene,cb).rgb,blend);
  float focus=1.;
  if(stage==1.) focus=1.-smoothstep(1.34,1.59,z)+smoothstep(1.66,1.82,z);
  if(stage==2. && z<2.6) focus=1.-smoothstep(2.4,2.6,z);
  float paperFocus=smoothstep(2.60,2.67,z)*(1.-smoothstep(3.13,3.18,z));
  blur=mix(blur,smoothstep(.28,.69,d),paperFocus);
  color=mix(color,texture2D(blurred,ca).rgb,clamp(blur*focus,0.,1.));
  // The engraved oval opens onto the reaching hand before the notes ignite.
  if(z>2.45 && z<2.69){
    float reveal=smoothstep(2.45,2.59,z)*(1.-smoothstep(2.604,2.69,z));
    vec2 uv=p*(.79+1.9*(z-2.6))+.5;
    vec3 engraving=pow(texture2D(portrait,clamp(uv,0.,1.)).rgb,vec3(2.2));
    float oval=length(p*vec2(.98,.83));
    float surround=1.-smoothstep(2.52,2.6,z)+smoothstep(2.6,2.69,z);
    color=mix(color,texture2D(blurred,ca).rgb,reveal*.88*surround);
    float edge=smoothstep(.16,.42,oval);
    vec3 border=vec3(0.);
    for(int i=0;i<8;i++){
      float angle=float(i)*2.39996;
      vec2 tap=vec2(cos(angle),sin(angle))*sqrt(float(i)+.5)*.012;
      border+=texture2D(portrait,clamp(uv+tap,0.,1.)).rgb;
    }
    engraving=mix(engraving,pow(border*.125,vec3(2.2)),edge);
    color=mix(color,engraving,reveal*(1.-smoothstep(.48,.57,oval)));
  }
  if(soft>0.){
    float frame=mod(tick*.55,3.);
    vec3 sun=mix(shaft(floor(frame)),shaft(mod(floor(frame)+1.,3.)),smoothstep(0.,1.,fract(frame)));
    color+=sun*soft*12.5*smoothstep(.73,1.2,z);
    // Warm golden horizon backlight between the two pillars (verified in reference Stage 1).
    float horizon=exp(-dot(p*vec2(1.4,2.8),p*vec2(1.4,2.8))*2.4)*smoothstep(.78,1.18,z)*(1.-smoothstep(1.34,1.52,z));
    color+=vec3(1.,.90,.66)*horizon*.15;
  }
  if(z>3.11&&z<3.63){
    float light=smoothstep(3.24,3.34,z)*(1.-smoothstep(3.46,3.63,z));
    color+=light*vec3(.79,1.,.93)*(.21*exp(-24.*d)+1.3*exp(-860.*d*d));
  }
  color+=localGlow;
  // Let the paper silhouettes fall into shadow as the tunnel approaches.
  float shadow=smoothstep(2.94,3.1,z)*(1.-smoothstep(3.26,3.41,z));
  float sheets=smoothstep(2.96,3.07,z)*(1.-smoothstep(3.20,3.30,z));
  color*=1.-(.62-.19*sheets)*shadow;
  if(z>.48 && z<.94){
    float veil=1.-smoothstep(.635,.83,z);
    flash=max(flash,smoothstep(.48,.56,z)*veil);
  }
  // Highlight-preserving soft shoulder prevents channel clipping on shafts & embers.
  float peak=max(color.r,max(color.g,color.b));
  if(peak>.82){
    float shoulder=.82+.18*(1.-exp(-2.8*(peak-.82)));
    color=mix(color*(shoulder/peak),vec3(shoulder),smoothstep(1.2,3.2,peak));
  }
  color=mix(max(color,vec3(0.)),vec3(1.),clamp(flash,0.,1.));
  color=pow(max(color,vec3(0.)),vec3(.45455));
  if(z>3.66 && z<4.38){
    float clouds=smoothstep(3.66,3.76,z)*(1.-smoothstep(3.98,4.29,z));
    color=mix(color,vec3(1.),clouds*.36*(1.-smoothstep(.14,.72,d)));
  }
  // Sage-mint atmospheric edge mist feathers the left arm & outer corners in Stage 1.
  float gardenMist=soft*smoothstep(.24,.78,d)*smoothstep(.73,.95,z);
  color=mix(color,vec3(.80,.90,.87),.36*gardenMist);
  // Keep center readable while the garden darkens under hold pressure.
  float pressure=smoothstep(0.,1.,gardenHold)*smoothstep(.94,1.12,z)*(1.-smoothstep(1.38,1.59,z));
  color*=1.-pressure*mix(.23,.53,smoothstep(.05,.76,d));
  float crimson=smoothstep(1.45,1.66,z)*(1.-smoothstep(2.4,2.6,z));
  color*=1.-(.12+.49*crimson)*dot(q,q)*(1.-flash);
  color*=1.-vec3(.04,.16,.12)*crimson;
  color+=vec3(.038,.006,.003)*crimson*exp(-9.*d*d);
  // Fine midtone-weighted 35mm cinema grain uniting 3D hands & photographic plates.
  float luma=clamp(dot(color,vec3(.2126,.7152,.0722)),0.,1.);
  float grainMask=mix(.45,1.,smoothstep(.02,.22,luma))*(1.-smoothstep(.74,1.,luma)*.58);
  color+=(hash(gl_FragCoord.xy+floor(tick*24.))-.5)*(.034+.030*crimson)*grainMask*(1.-flash);
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
