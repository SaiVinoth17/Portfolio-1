varying vec2 vUv;
uniform sampler2D fromScene,toScene,blurred,rays;
uniform float progress,aspect,tick,stage,positionOnTrack;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.54);}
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
 if(soft>0.){
 float frame=mod(tick*.55,3.);
 vec3 sun=mix(shaft(floor(frame)),shaft(mod(floor(frame)+1.,3.)),smoothstep(0.,1.,fract(frame)));
 color+=sun*soft*12.*smoothstep(.71,1.34,z);
 }
 if(z>3.17&&z<3.63){
   float light=smoothstep(3.17,3.3,z)*(1.-smoothstep(3.46,3.63,z));
   color+=light*vec3(.79,1.,.93)*(.21*exp(-24.*d)+.65*exp(-1750.*d*d));
 }
 color=mix(color,vec3(1.),flash);
 color=pow(max(color,vec3(0.)),vec3(.45455));
 color*=1.-.17*dot(q,q);
 color+=(hash(gl_FragCoord.xy+floor(tick*18.))-.5)*.04;
 gl_FragColor=vec4(color,1.);
}
