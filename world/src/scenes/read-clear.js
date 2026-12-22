import * as T from 'three';
import {dress} from '../engine/surfaces.js';
// Clear acrylic, traced inside the shader. The raw block is a box with the finished
// part engraved in it; the finished part is a solid of its own. A ray bends as it
// goes in, lights up each cut surface it crosses, bounces where the plastic would
// make it bounce, and bends again on the way out to whatever stands behind.
// Everything in here is in millimetres, y up, the part's base at y = 0.
export const features={plate:0,bolts:1,pockets:2,pins:3,boss:4,groove:5,bore:6,seat:7};
export const shape=/* glsl */`
uniform vec2 wall;uniform vec4 gA,gB;uniform vec3 lampAt,lampCol;
float near,which,pix;
float mx(float a,float b){near=min(near,max(abs(a),abs(b)));return max(a,b);}
float mn(float a,float b){near=min(near,max(abs(a),abs(b)));return min(a,b);}
float box2(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
#define CUT(s,w) c=-(s);if(c>d)which=w;d=mx(d,c);
// Distance to the finished mount. near says how close the next surface is: an edge.
float mount(vec3 p){
 vec2 q=abs(p.xz);float rho=length(p.xz),y=p.y,c;near=9.;which=0.;
 float d=mx(box2(q,vec2(55.,43.),13.),abs(y-7.)-7.);
 c=mx(rho-30.,max(y-18.,2.-y));if(c<d)which=4.;d=mn(d,c);
 c=mx(rho-27.,max(y-28.,2.-y));if(c<d)which=4.;d=mn(d,c);
 float sr=21.+mix(wall.x,wall.y,clamp((y-16.)/12.,0.,1.));
 CUT(rho-17.,6.)CUT(mx(rho-sr,16.-y),7.)CUT(mx(abs(rho-24.)-.7,26.9-y),5.)
 if(rho>30.){float b=length(q-vec2(41.,29.));CUT(min(b-4.2,mx(b-7.2,6.-y)),1.)
  CUT(length(q-vec2(49.,0.))-2.5,3.)
  CUT(mx(length(vec2(max(q.x-19.,0.),q.y-36.))-4.,4.-y),2.)
  CUT(mx(max(box2(q-vec2(38.4,0.),vec2(6.1,17.5),4.9),36.-rho),4.-y),2.)}
 return d;}
float glowOf(float w){return w<.5?gA.x:w<1.5?gA.y:w<2.5?gA.z:w<3.5?gA.w:w<4.5?gB.x:w<5.5?gB.y:w<6.5?gB.z:gB.w;}
// Light from the lamp on something white at p.
vec3 lampOn(vec3 p){vec3 l=(lampAt-p)*.01;return lampCol/(dot(l,l)+.15);}
`;
const trace=/* glsl */`
uniform float solid,front,top,bottom,floorAt,stress,haze;uniform vec3 ringAt;
vec3 behind(vec3 e,vec3 r,float blur){
 float t=r.y<-.002?(floorAt-e.y)/r.y:1400.;t=clamp(t,0.,1400.);
 if(solid>.5&&ringAt.y>0.){vec2 a=e.xz,b=r.xz;float A=dot(b,b),B=dot(a,b),C=dot(a,a)-441.,D=B*B-A*C;if(D>0.&&C>0.){float k=(-B-sqrt(D))/A,h=e.y+r.y*k-ringAt.x;if(k>0.&&h>0.&&h<12.)t=min(t,k);}}
 vec4 c=projectionMatrix*viewMatrix*(modelMatrix*vec4((e+r*t)*.01,1.));vec2 uv=c.xy/c.w*.5+.5;
 vec3 far=textureCubeUV(envMap,envMapRotation*r,.12).rgb*envMapIntensity;far=dot(far,vec3(.2126,.7152,.0722))*vec3(.94,1.,1.05);if(c.w<=0.)return far;
 vec2 m=smoothstep(vec2(0.),vec2(.04),uv)*smoothstep(vec2(0.),vec2(.04),1.-uv);
 return mix(far,textureLod(transmissionSamplerMap,uv,blur).rgb,m.x*m.y);}
const vec3 green=vec3(.0046,.0011,.0027);
// Saw marks on the four sawn sides: slanted, uneven, white where the plastic tore.
float sawn(vec3 p,vec3 n){float u=abs(n.x)>.5?p.z:p.x,g=texture2D(grime,vec2(u*.011,p.y*.013)).r,k=p.y+u*.035+g*1.5,w=fwidth(k)*.6;
 float l=abs(fract(k/1.35)-.5)*1.35,b=abs(fract(k/7.3+.2)-.5)*7.3;return clamp(.26+.5*(1.-smoothstep(.1,.42+w,l))*g+.5*(1.-smoothstep(.2,1.4+w,b)),0.,1.);}
vec3 rainbow(float n){vec3 s=sin(3.14159*n*vec3(1.,1.19,1.47));return s*s;}
vec3 insideBlock(vec3 p,vec3 d){
 vec3 sum=vec3(0.),tr=vec3(1.);float any=dot(gA+gB,vec4(1.));
 for(int seg=0;seg<3;seg++){
  vec3 a=(vec3(min(58.,front),top,46.)-p)/d,b=(vec3(-58.,bottom,-46.)-p)/d,f=max(a,b);float far=min(f.x,min(f.y,f.z));
  if(any>.001&&seg<2){float t=.05,s0=mount(p+d*t),h=abs(s0);
   for(int i=0;i<52;i++){float st=max(h*.97,.34);t+=st;if(t>far)break;float s1=mount(p+d*t);
    if(s0*s1<0.){float back=st*abs(s1)/(abs(s0)+abs(s1)),c=abs(s1-s0)/st;vec3 q=p+d*(t-back);mount(q);
     float g=glowOf(which),line=1.-smoothstep(.08,.34+pix*.9,near),grain=.4+1.2*texture2D(grime,q.xz*.031+q.y*.027).r;
     // Engraved dots: a thin skin, so it looks brighter where the eye runs along it.
     float skin=min(.2/(c+.12),1.5)*grain;vec3 l=lampOn(q);
     sum+=tr*l*g*vec3(.34,1.08,.88)*(skin*.3+line*1.05);tr*=1.-min(.7,g*(skin*.3+line*.35));}
    s0=s1;h=abs(s1);}}
  vec3 e=p+d*far;tr*=exp(-far*green);vec3 n=f.x==far?vec3(sign(d.x),0.,0.):f.y==far?vec3(0.,sign(d.y),0.):vec3(0.,0.,sign(d.z));
  if(n.x>.5&&front<57.9){sum+=tr*lampOn(e)*.05;break;}
  if(abs(n.y)<.5){float w=sawn(e,n)*.62;sum+=tr*w*lampOn(e)*.16;tr*=1.-w;}
  // The rim of each face carries the light that ran along inside it.
  vec3 k=min(abs(e-vec3(58.,top,46.)),min(abs(e+vec3(58.,0.,46.)),abs(e.y-bottom)+vec3(99.,0.,99.)));float rim=n.x!=0.?min(k.y,k.z):n.y!=0.?min(k.x,k.z):min(k.x,k.y);
  sum+=tr*lampOn(e)*.36*(1.-smoothstep(.12,.5+pix,rim));
  vec3 r=refract(d,-n,1.49);
  if(dot(r,r)<.01){d=reflect(d,n);p=e+d*.01;if(seg==2)sum+=tr*.02*lampOn(e);}
  else{sum+=tr*behind(e,r,.4)*(1.-.04);break;}
 }
 return sum;}
vec3 slope(vec3 p){const vec2 e=vec2(.05,-.05);return normalize(e.xyy*mount(p+e.xyy)+e.yyx*mount(p+e.yyx)+e.yxy*mount(p+e.yxy)+e.xxx*mount(p+e.xxx));}
vec3 insidePart(vec3 p,vec3 d){
 vec3 sum=vec3(0.),tr=vec3(1.);float ring=0.;
 for(int seg=0;seg<2;seg++){
  float t=.25;for(int i=0;i<34;i++){float s=-mount(p+d*t);if(s<.03&&t>.5)break;float st=max(s,.16);t+=st;
   vec3 q=p+d*t;float rho=length(q.xz);if(rho>20.5)ring+=st*441./(rho*rho);}
  vec3 e=p+d*t;tr*=exp(-t*green);vec3 n=slope(e);mount(e);float line=1.-smoothstep(.15,.6,near),g=glowOf(which);
  // Every cut face is a little frosted, and its edges leak the most light.
  vec3 l=lampOn(e);float w=haze*(.7+.3*texture2D(grime,e.xz*.03+e.y*.02).r);sum+=tr*l*vec3(.5,1.05,.92)*(w*.13+line*.34)*g;tr*=1.-w*.55;
  vec3 r=refract(d,-n,1.49);
  if(dot(r,r)<.01){d=reflect(d,n);p=e+d*.05;if(seg==1)sum+=tr*l*.03;}
  else{ // Out through the wall. It may run into another wall of the same part.
   float u=.6;bool hit=false;for(int i=0;i<18;i++){float s=mount(e+r*u);if(s<.04){hit=true;break;}u+=max(s,.3);if(u>95.)break;}
   if(hit){vec3 q=e+r*u;mount(q);float k=1.-smoothstep(.15,.6,near),gg=glowOf(which);sum+=tr*lampOn(q)*(haze*.09+k*.3)*gg;tr*=.72;}
   sum+=tr*behind(e,r,1.1);break;}
 }
 // Squeezed plastic shows its stress as colour in polarised light. More rings, more squeeze.
 if(stress>.001){vec3 c=rainbow(ring*stress*.34);sum=mix(sum,sum*(.2+1.7*c)+c*lampOn(p)*.1,min(1.,stress*1.6));}
 return sum;}
`;
export function makeClear(isPart){
 const uni={solid:{value:isPart?1:0},front:{value:58},top:{value:29},bottom:{value:-7.9},floorAt:{value:-8},stress:{value:0},haze:{value:.15},ringAt:{value:new T.Vector3()},wall:{value:new T.Vector2()},gA:{value:new T.Vector4()},gB:{value:new T.Vector4()},lampAt:{value:new T.Vector3(0,200,0)},lampCol:{value:new T.Vector3(1,1,1)},cutAt:{value:-99}};
 const m=new T.MeshPhysicalMaterial({color:0xf2f6f3,metalness:0,roughness:isPart?.3:.07,ior:1.49,transmission:1,thickness:1});
 dress(m,{wear:isPart?.1:.3,scale:isPart?8:3,key:'clear'+isPart,uniforms:uni,flatOwn:false,
  vertexHead:'uniform float top,bottom;uniform vec2 wall;',
  vertex:isPart?`vec3 transformed=position;{float r=length(position.xz);if(r>.2085&&r<.2185&&position.y>.155){float k=clamp((position.y-.16)/.12,0.,1.);transformed.xz*=(r+mix(wall.x,wall.y,k)*.01)/r;}}`
   :`vec3 transformed=vec3(position.x,position.y>0.?top*.01:bottom*.01,position.z);`,
  fragmentHead:'uniform float cutAt;',
  fragment:isPart?`if(vOwn.y*100.<cutAt)discard;{float rr=roughnessFactor,rho=length(vOwn.xz)*100.,ph=abs(vOwnN.y)>.9?(rho>30.?(vOwn.x*100.-sqrt(max(0.,40.-mod(vOwn.z*100.,8.)))*2.)/.7:rho/.42):(rho<31.?atan(-vOwn.z,vOwn.x)*rho/.5:(vOwn.x+vOwn.z)*100./.5);normal=ripple(normal,ph,.000007,rr,faceDirection);roughnessFactor=rr;}`
   :`if(vOwn.x*100.>front)discard;`});
 const base=m.onBeforeCompile;
 m.onBeforeCompile=s=>{base(s);
  s.fragmentShader=s.fragmentShader.replace('#include <transmission_pars_fragment>','#include <transmission_pars_fragment>\n'+shape+trace)
   .replace('#include <transmission_fragment>',`
   {vec3 P=vOwn*100.,V=normalize(vSpot-cameraPosition);V=normalize((vec4(V,0.)*modelMatrix).xyz);
    vec3 N=normalize((vec4(inverseTransformDirection(normal,viewMatrix),0.)*modelMatrix).xyz),G=normalize(vOwnN);if(dot(N,V)>-.02)N=G;
    vec3 D=refract(V,N,1./1.49);pix=length(fwidth(P));vec3 inner;float w;
    if(solid>.5){mount(P);float line=1.-smoothstep(.12,.5,near);inner=insidePart(P,D);w=haze*(.6+.25*texture2D(grime,P.xz*.03+P.y*.02).r);totalDiffuse=mix(inner,totalDiffuse,w)+lampOn(P)*line*.3;}
    else{inner=insideBlock(P-N*.02,D);w=abs(G.y)<.5?sawn(P,G)*.8:.02+.05*texture2D(grime,P.xz*.02).g;
     vec3 k=min(abs(P-vec3(58.,top,46.)),min(abs(P+vec3(58.,0.,46.)),abs(P.y-bottom)+vec3(99.,0.,99.)));float rim=G.x*G.x>.5?min(k.y,k.z):G.y*G.y>.5?min(k.x,k.z):min(k.x,k.y);
     totalDiffuse=mix(inner,totalDiffuse+.35*inner,w)+lampOn(P)*.45*(1.-smoothstep(.12,.42+pix*.8,rim));}
   }`)};
 return {material:m,uniforms:uni}
}
// What the plastic does to the lamp's light on the bench: a pale shadow with dark and
// bright lines in it. Goes into the bench's own surface. on: 0 none, 1 block, 2 part.
export const shade=/* glsl */`
uniform float shadeOn,shadeTop,shadeFloor;
vec3 throughClear(vec3 w){
 if(shadeOn<.01)return vec3(1.);vec3 p=w*100.-vec3(0.,shadeFloor,0.),d=normalize(lampAt-p),a=(vec3(58.,shadeTop,46.)-p)/d,b=(vec3(-58.,-8.,-46.)-p)/d,hi=max(a,b),lo=min(a,b);
 float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(hi.x,min(hi.y,hi.z));if(t1<=t0)return vec3(1.);
 float len=t1-t0,k=1.,mark=0.,t=t0,s0=mount(p+d*(t+.01)),h=abs(s0),in_=0.;
 for(int i=0;i<26;i++){float st=max(h,.8);t+=st;if(t>t1)break;float s1=mount(p+d*t);if(s0<0.)in_+=st;if(s0*s1<0.){mark+=glowOf(which)*.13+(1.-smoothstep(.2,1.,near))*.35;}s0=s1;h=abs(s1);}
 if(shadeOn<1.5){k=mix(1.55,.34,smoothstep(0.,5.,len));k=mix(k,.62,smoothstep(8.,34.,len));k*=1.-min(.5,mark);return mix(vec3(1.),k*exp(-len*vec3(.0046,.0011,.0027)),min(1.,shadeOn));}
 k=1.-.42*smoothstep(0.,2.,in_)+.2*smoothstep(9.,20.,in_);k*=1.-min(.6,mark*.6);k+=.35*smoothstep(.1,1.2,in_)*(1.-smoothstep(1.2,4.,in_));return k*exp(-in_*vec3(.0046,.0011,.0027));}
`;
