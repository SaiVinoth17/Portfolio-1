precision highp float;
varying vec2 vUv;
uniform sampler2D fromScene,toScene,blurred,rays,portrait;
uniform float progress,aspect,tick,stage,positionOnTrack;

float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}

vec3 shaft(float slot){
  vec2 coord=(vUv-.5)*min(vec2(aspect/1.777,1.777/aspect),1.)+.5;
  return texture2D(rays,(coord*vec2(1320.,743.)+vec2(slot*1320.+step(1.5,slot)*2.,0.))/vec2(4096.,2661.)).rgb;
}

// Gentle highlight-preserving shoulder rolloff keeps midtones faithful while
// preventing bright godrays, clouds, and glass Fresnel from hard-clipping.
vec3 softShoulder(vec3 x){
  vec3 over=max(x-vec3(.90),vec3(0.));
  return min(x,vec3(.90))+over/(vec3(1.)+over*.75);
}

void main(){
  vec2 q=vUv-.5,p=q*vec2(aspect,1.);
  float d=length(p),t=progress,flash=0.,blend=t;
  vec3 localGlow=vec3(0.);
  float z=positionOnTrack;
  float soft=smoothstep(.45,.8,z)*(1.-smoothstep(1.36,1.63,z));
  // Match reference radial depth-of-field: crisp center subject/typography, silky peripheral bokeh.
  float blur=smoothstep(.28,.64,d)*smoothstep(.49,.66,z)*(1.-smoothstep(3.13,3.18,z));
  vec2 a=vUv,b=vUv;

  if(stage==0.){
    // Soft radial expansion out of the frost instead of an abrupt flat whiteout.
    float pulse=smoothstep(.64,.88,t)*(1.-smoothstep(.88,1.,t));
    flash=pulse*(0.45+0.55*exp(-d*d*2.4));
    blend=smoothstep(.72,.94,t);
  }else if(stage==1.){
    float wave=sin(d*43.-t*26.)*sin(t*3.14159);
    a=.5+q*(1.-.48*t+.045*wave);
    b=.5+q*(1.-.17*(1.-t));
    blend=smoothstep(.23,.71,t+.06*wave-.22*d);
    flash=.32*exp(-abs(d-t*1.9+.7)*18.)*sin(t*3.14159);
  }else if(stage==2.){
    a=.5+q*(1.-t*.76);
    b=.5+q*(.52+.48*t);
    blend=smoothstep(.1,.87,t);
    blur+=.007*sin(3.14159*t);
  }else if(stage==3.){
    // Localized expanding tunnel exit illumination replaces flat full-screen white flash.
    float openAmt=smoothstep(.38,.92,t);
    float fadeOut=1.-smoothstep(.88,1.,t);
    float radius=mix(26.,1.35,openAmt);
    float core=exp(-d*d*radius)*smoothstep(.22,.68,t)*fadeOut;
    float halo=exp(-d*d*mix(9.,0.7,openAmt))*smoothstep(.35,.82,t)*fadeOut;
    localGlow=vec3(.86,1.,.93)*core*1.35+vec3(.78,.97,.90)*halo*0.52;
    blend=smoothstep(.72,.99,t);
  }

  vec3 color=mix(texture2D(fromScene,clamp(a,.001,.999)).rgb,texture2D(blurred,clamp(a,.001,.999)).rgb,clamp(blur,0.,1.));
  if(t>0.)color=mix(color,texture2D(toScene,clamp(b,.001,.999)).rgb,blend);

  // The engraved oval opens onto the reaching hand before the notes ignite.
  if(z>2.45 && z<2.69){
    float reveal=smoothstep(2.45,2.59,z)*(1.-smoothstep(2.604,2.69,z));
    vec2 uv=p*(.79+1.9*(z-2.6))+.5;
    vec3 engraving=pow(texture2D(portrait,clamp(uv,0.,1.)).rgb,vec3(2.2));
    float oval=length(p*vec2(.98,.83));
    color=mix(color,texture2D(blurred,clamp(a,.001,.999)).rgb,reveal*.86);
    engraving+=vec3(.63,.36,.12)*exp(-260.*dot(p,p));
    color=mix(color,engraving,reveal*(1.-smoothstep(.47,.56,oval)));
  }

  if(soft>0.){
    float frame=mod(tick*.55,3.);
    vec3 sun=mix(shaft(floor(frame)),shaft(mod(floor(frame)+1.,3.)),smoothstep(0.,1.,fract(frame)));
    color+=sun*soft*11.5*smoothstep(.71,1.34,z);
    // Warm golden horizon backlight between the two pillars (verified in reference Stage 1).
    float horizon=exp(-dot(p*vec2(1.4,2.8),p*vec2(1.4,2.8))*2.4)*smoothstep(.78,1.18,z)*(1.-smoothstep(1.34,1.52,z));
    color+=vec3(1.,.90,.66)*horizon*.15;
  }

  if(z>3.17&&z<3.63){
    float light=smoothstep(3.11,3.28,z)*(1.-smoothstep(3.46,3.63,z));
    color+=light*vec3(.79,1.,.93)*(.20*exp(-22.*d)+1.15*exp(-820.*d*d));
  }

  color+=localGlow;

  // Hold the introductory white field smoothly until the first reach.
  if(z>.48 && z<.73) flash=max(flash,smoothstep(.48,.56,z)*(1.-smoothstep(.60,.72,z)));
  color=mix(softShoulder(max(color,vec3(0.))),vec3(1.),clamp(flash,0.,1.));
  color=pow(max(color,vec3(0.)),vec3(.45455));

  if(z>3.66 && z<4.38){
    float clouds=smoothstep(3.66,3.76,z)*(1.-smoothstep(4.04,4.38,z));
    color=mix(color,vec3(1.),clouds*.78*(1.-smoothstep(.16,.74,d)));
  }

  float crimson=smoothstep(1.45,1.66,z)*(1.-smoothstep(2.4,2.6,z));
  color*=1.-(.11+.46*crimson)*dot(q,q)*(1.-flash);
  color*=1.-vec3(.035,.22,.20)*crimson;
  color+=vec3(.038,.007,.003)*crimson*exp(-8.5*d*d);

  // Subtle sage-mint edge mist during Stage 1 garden softens the left arm & outer corners into depth.
  float gardenMist=smoothstep(.72,1.08,z)*(1.-smoothstep(1.34,1.56,z));
  color=mix(color,mix(color,vec3(.78,.87,.84),.42),smoothstep(.46,.92,d)*gardenMist*.52);

  // Fine analog 35mm grain unites 3D geometry & photographic layers without snowy static.
  float luma=dot(color,vec3(.2126,.7152,.0722));
  float grainMask=mix(.45,1.,smoothstep(.02,.22,luma))*(1.-smoothstep(.74,1.,luma)*.58);
  color+=(hash(gl_FragCoord.xy+floor(tick*24.))-.5)*(.034+.030*crimson)*grainMask;
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
