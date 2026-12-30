varying vec2 vUv;
uniform sampler2D fromScene,toScene,blurred,rays,portrait;
uniform float progress,aspect,tick,stage,positionOnTrack;
float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973)); v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
vec3 shaft(float slot){
 vec2 coord=(vUv-.5)*min(vec2(aspect/1.777,1.777/aspect),1.)+.5;
 return texture2D(rays,(coord*vec2(1320.,743.)+vec2(slot*1320.+step(1.5,slot)*2.,0.))/vec2(4096.,2661.)).rgb;
}
void main(){
 vec2 q=vUv-.5,p=q*vec2(aspect,1.);
 float d=length(p),t=progress,flash=0.,blend=t;
 float z=positionOnTrack;
 float soft=smoothstep(.45,.8,z)*(1.-smoothstep(1.36,1.63,z));
 float blur=smoothstep(.3,.6,d)*smoothstep(.49,.66,z)*(1.-smoothstep(3.13,3.18,z));
 vec2 a=vUv,b=vUv;
 if(stage==0.){
   flash=smoothstep(.67,.86,t)*(1.-smoothstep(.86,1.,t));
   blend=smoothstep(.76,.94,t);
 }else if(stage==1.){
   float wave=sin(d*43.-t*26.)*sin(t*3.14159);
   a=.5+q*(1.-.48*t+.045*wave);
   b=.5+q*(1.-.17*(1.-t));
   blend=smoothstep(.23,.71,t+.06*wave-.22*d);
   flash=.36*exp(-abs(d-t*1.9+.7)*18.)*sin(t*3.14159);
 }else if(stage==2.){
   a=.5+q*(1.-t*.76);
   b=.5+q*(.52+.48*t);
   blend=smoothstep(.1,.87,t);
   blur+=.009*sin(3.14159*t);
 }else if(stage==3.){
   flash=smoothstep(.45,.85,t)*(1.-smoothstep(.86,1.,t));
   blend=smoothstep(.78,.99,t);
 }
 vec3 color=mix(texture2D(fromScene,a).rgb,texture2D(blurred,a).rgb,blur);
 if(t>0.)color=mix(color,texture2D(toScene,b).rgb,blend);
 // The engraved oval opens onto the reaching hand before the notes ignite.
 if(z>2.45 && z<2.69){
   float reveal=smoothstep(2.45,2.59,z)*(1.-smoothstep(2.604,2.69,z));
   vec2 uv=p*(.79+1.9*(z-2.6))+.5;
   vec3 engraving=pow(texture2D(portrait,clamp(uv,0.,1.)).rgb,vec3(2.2));
   float oval=length(p*vec2(.98,.83));
   color=mix(color,texture2D(blurred,a).rgb,reveal*.88);
   engraving+=vec3(.63,.36,.12)*exp(-260.*dot(p,p));
   color=mix(color,engraving,reveal*(1.-smoothstep(.48,.57,oval)));
 }
 if(soft>0.){
 float frame=mod(tick*.55,3.);
 vec3 sun=mix(shaft(floor(frame)),shaft(mod(floor(frame)+1.,3.)),smoothstep(0.,1.,fract(frame)));
 color+=sun*soft*12.*smoothstep(.71,1.34,z);
 }
 if(z>3.17&&z<3.63){
   float light=smoothstep(3.11,3.28,z)*(1.-smoothstep(3.46,3.63,z));
   color+=light*vec3(.79,1.,.93)*(.21*exp(-24.*d)+1.4*exp(-900.*d*d));
 }
 // Hold the introductory white field until the first reach.
 if(z>.48 && z<.73) flash=max(flash,smoothstep(.48,.56,z)*(1.-smoothstep(.60,.72,z)));
 color=mix(color,vec3(1.),flash);
 color=pow(max(color,vec3(0.)),vec3(.45455));
 if(z>3.66 && z<4.38){
   float clouds=smoothstep(3.66,3.76,z)*(1.-smoothstep(4.04,4.38,z));
   color=mix(color,vec3(1.),clouds*.81*(1.-smoothstep(.14,.72,d)));
 }
 float crimson=smoothstep(1.45,1.66,z)*(1.-smoothstep(2.4,2.6,z));
 color*=1.-(.12+.49*crimson)*dot(q,q)*(1.-flash);
 color*=1.-vec3(.04,.24,.22)*crimson;
 color+=vec3(.038,.006,.003)*crimson*exp(-9.*d*d);
 // Subtle luminance-aware 35mm cinema grain — preserves fine texture, silhouettes, and readability.
 float luma=dot(color,vec3(.2126,.7152,.0722));
 float grainMask=1.-smoothstep(.65,1.,luma)*.6;
 color+=(hash(gl_FragCoord.xy+floor(tick*24.))-.5)*(.018+.016*crimson)*grainMask;
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}
