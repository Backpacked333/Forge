import * as T from 'three';
import {json,picture} from '../engine/load.js';
// The Moon as one lamp and no air show it. The Sun stands still, so where its
// light lands and where shadows end was worked out in moon_ground.py; only the
// things that move throw a live shadow on top. Metres, y up.
const at=new URL('assets/',document.baseURI).href;
export const toSun=new T.Vector3(-.784,.1994,.588).normalize(),toEarth=new T.Vector3(-.125,.178,-.976).normalize();
// Dust sends light back the way it came, so it glows round your own shadow and
// darkens towards the Sun. Everything grey here goes through this.
const dust=/* glsl */`
uniform vec3 toSun,warmAt,lensAt;uniform float sun,reach,edge,warm,bounce,rim,beam;uniform vec3 beamTo;
vec3 lunar(float mu,float lit,vec3 V,float up,float open,vec3 at){
 float g=acos(clamp(dot(toSun,V),-1.,1.)),muv=max(V.y,.02),r=length(at.xz);
 float pool=1.-smoothstep(reach*(1.-edge),reach*(1.+edge),r);
 float s=mu/(mu+muv*.55+.09)*(.42+1.15*exp(-g*1.55))*lit*pool*sun;
 vec3 c=vec3(1.,.972,.925)*s+vec3(.92,.95,1.)*bounce*open*pool*(.6+.4*up);
 return c;}
vec3 glowOn(vec3 at,vec3 n){
 vec3 d=warmAt-at;float l=length(d);d/=l;float a=max(0.,-d.z);return vec3(1.,.52,.2)*warm*max(0.,dot(n,d))*pow(a,1.5)/(.25+l*l);}
vec3 beamOn(vec3 at,vec3 n){vec3 d=lensAt-at;float l=length(d);d/=l;float k=dot(-d,beamTo);return vec3(1.,.97,.9)*beam*smoothstep(.86,.97,k)*max(0.,dot(n,d)+.05)/(.3+l*l);}`;
export async function makeLand(ctx,lights){
 const names=['moon-near-sun','moon-near-edge','moon-near-open','moon-far-sun','moon-far-edge','moon-grit-sun','moon-grit-edge'];
 const [I,bin,...t]=await Promise.all([json('moon-ground.json'),fetch(at+'moon-ground.bin').then(r=>r.arrayBuffer()),...names.map(n=>picture(n+'.webp',false))]),H=Float32Array.from(new Uint16Array(bin),T.DataUtils.fromHalfFloat);
 t.forEach((x,i)=>{x.anisotropy=16;if(i<5)x.wrapS=x.wrapT=T.ClampToEdgeWrapping});
 const U={sun:{value:1},reach:{value:2e4},edge:{value:.12},warm:{value:.5},bounce:{value:.013},rim:{value:0},beam:{value:0},toSun:{value:toSun},warmAt:{value:new T.Vector3()},lensAt:{value:new T.Vector3()},beamTo:{value:new T.Vector3(0,0,1)},rolled:{value:new T.Vector4()},lane:{value:new T.Vector4()},lean:{value:0}};
 const ground=(sunMap,edgeMap,openMap,far)=>new T.ShaderMaterial({lights:true,defines:far?{FAR:1}:{},uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),receiveShadow:{value:true},...U,sunMap:{value:sunMap},edgeMap:{value:edgeMap},openMap:{value:openMap},gritSun:{value:t[5]},gritEdge:{value:t[6]}},
  vertexShader:/* glsl */`#include <common>
#include <shadowmap_pars_vertex>
varying vec2 vU;varying vec3 vAt;
void main(){vU=uv;vec3 transformedNormal=normalize(normalMatrix*vec3(0.,1.,0.));vec4 worldPosition=modelMatrix*vec4(position,1.);vAt=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
}`,
  fragmentShader:/* glsl */`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${dust}
uniform sampler2D sunMap,edgeMap,openMap,gritSun,gritEdge;uniform vec4 rolled,lane;varying vec2 vU;varying vec3 vAt;
float lvl(float s){return s*s*.8;}
// One size of grain: how the light lands on it, and its own small shadows.
vec2 grain(vec2 p){float m=lvl(texture2D(gritSun,p).r),e=texture2D(gritEdge,p).r,w=clamp(fwidth(e)*.8,.03,.5);return vec2(m/.2,smoothstep(.5-w,.5+w,e)*1.62);}
void main(){
 vec3 V=normalize(cameraPosition-vAt);float d=length(cameraPosition-vAt);
 float e=texture2D(edgeMap,vU).r,w=clamp(fwidth(e)*.7,.012,.4),lit=smoothstep(.5-w,.5+w,e),mu=lvl(texture2D(sunMap,vU).r);
 vec2 p=vec2(vAt.x,-vAt.z);
 vec2 a=grain(p/1.43+.13),b=grain(p/.37+.41);
 float k1=.7*(1.-.8*smoothstep(8.,34.,d)),k2=.62*(1.-smoothstep(3.,11.,d));
#ifdef FAR
 vec2 c=grain(p/9.7),f=grain(p/61.);float open=1.;k1*=1.-smoothstep(30.,120.,d);
 float k3=.4*(1.-smoothstep(120.,700.,d)),k4=.12*(1.-smoothstep(700.,3000.,d));mu*=mix(1.,c.x,k3)*mix(1.,f.x,k4);lit*=mix(1.,c.y,k3)*mix(1.,f.y,k4);
#else
 float open=texture2D(openMap,vU).r*1.5;
 // Fresh wheel marks, pressed while you watch.
 vec2 q=p-lane.xy;float s=dot(q,lane.zw),o=abs(dot(q,vec2(-lane.w,lane.z)));
 float in1=(1.-smoothstep(.085,.105,abs(o-.62)))*step(rolled.x,s)*step(s,rolled.y);
 if(in1>0.){float bar=s/.052+abs(o-.62)*7.*sign(dot(q,vec2(-lane.w,lane.z)));float wave=sin(bar*6.2832),aw=clamp(1.-fwidth(bar)*1.4,0.,1.);float side=(o-.62)*sign(dot(q,vec2(-lane.w,lane.z)));
  mu=mix(mu,.2*(1.+.95*wave*aw),in1);lit=mix(lit,mix(.72,smoothstep(-.55,-.2,wave),aw)*smoothstep(-.1,-.07,side),in1);open*=1.-.35*in1;}
#endif
 mu*=mix(1.,a.x,k1)*mix(1.,b.x,k2);lit*=mix(1.,a.y,k1)*mix(1.,b.y,k2);
 float shade=1.;
#if NUM_SPOT_LIGHT_SHADOWS > 0
 SpotLightShadow z=spotLightShadows[0];shade=getShadow(spotShadowMap[0],z.shadowMapSize,z.shadowIntensity,z.shadowBias,z.shadowRadius,vSpotLightCoord[0]);
#endif
 float tone=.93+.14*texture2D(gritSun,p/23.).r;vec3 n=vec3(0.,1.,0.);
 vec3 col=lunar(mu,lit*shade,V,1.,open,vAt)*tone;
#ifndef FAR
 float bump=mix(1.,a.x,.35)*mix(1.,b.x,.3);col+=(glowOn(vAt,n)+beamOn(vAt,n))*.12*bump*open;
#endif
 gl_FragColor=vec4(col,1.);
}`});
 // Near: rings round the middle. Far: rows out to the hills, only where we look.
 const near=new T.BufferGeometry();
 {const {rings,spokes,R0,half}=I,P=[],Q=[],X=[];for(let i=0;i<rings;i++)for(let j=0;j<=spokes;j++){const a=j/spokes*2*Math.PI,r=R0*i/(rings-1),x=r*Math.sin(a),z=-r*Math.cos(a);P.push(x,H[i*spokes+j%spokes],z);Q.push(x/2/half+.5,.5-z/2/half)}
  for(let i=0;i<rings-1;i++)for(let j=0;j<spokes;j++){const a=i*(spokes+1)+j,b=a+spokes+1;if(i)X.push(a,a+1,b);X.push(a+1,b+1,b)}
  near.setAttribute('position',new T.Float32BufferAttribute(P,3));near.setAttribute('uv',new T.Float32BufferAttribute(Q,2));near.setIndex(X)}
 const slices=[];{const {rows,cols,R0,R1,span,rings,spokes}=I,o=rings*spokes,n=12,w=Math.ceil((cols-1)/n);for(let q=0;q<n;q++){const j0=q*w,j1=Math.min(cols-1,j0+w),c=j1-j0+1,P=[],Q=[],X=[],g=new T.BufferGeometry();
  for(let i=0;i<rows;i++)for(let j=j0;j<=j1;j++){const a=-span+2*span*j/(cols-1),r=R0*Math.exp(i/(rows-1)*Math.log(R1/R0));P.push(r*Math.sin(a),H[o+i*cols+j],-r*Math.cos(a));Q.push(j/(cols-1),1-i/(rows-1))}
  for(let i=0;i<rows-1;i++)for(let j=0;j<c-1;j++){const a=i*c+j,b=a+c;X.push(a,a+1,b,a+1,b+1,b)}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setIndex(X);slices.push(g)}}
 const nearMat=ground(t[0],t[1],t[2],false),farMat=ground(t[3],t[4],t[2],true);for(const m of [nearMat,farMat]){m.side=T.DoubleSide;for(const k in U)m.uniforms[k]=U[k]}
 const disc=new T.Mesh(near,nearMat),land=new T.Group();for(const g of slices){const m=new T.Mesh(g,farMat);m.receiveShadow=true;land.add(m)}disc.receiveShadow=true;disc.frustumCulled=false;
 // Stones ------------------------------------------------------------------
 const stoneMat=new T.ShaderMaterial({uniforms:{...U,grit:{value:t[5]}},vertexShader:/* glsl */`varying vec3 vN,vAt,vOwn;void main(){vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);vAt=q.xyz;vOwn=position;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader:/* glsl */`${dust}uniform sampler2D grit;varying vec3 vN,vAt,vOwn;
  void main(){vec3 V=normalize(cameraPosition-vAt),w=pow(abs(normalize(vN)),vec3(4.));w/=w.x+w.y+w.z;float h=dot(w,vec3(texture2D(grit,vOwn.zy*1.7).r,texture2D(grit,vOwn.xz*1.7).r,texture2D(grit,vOwn.xy*1.7).r));
   vec3 n=normalize(vN);float mu=dot(n,toSun)+(h-.45)*.34;gl_FragColor=vec4(lunar(max(mu,0.),smoothstep(-.01,.05,mu),V,n.y*.5+.5,1.1,vAt)*1.12+(glowOn(vAt,n)+beamOn(vAt,n))*.13,1.);}`});
 const rocks=new T.Group();
 return {U,disc,land,rocks,info:I,
  addRocks(fine,rough){for(let k=0;k<4;k++)for(const [shape,want] of [[fine[k],r=>r[3]/Math.hypot(r[1],r[2]-7)>.022],[rough[k],r=>r[3]/Math.hypot(r[1],r[2]-7)<=.022]]){const L=I.rocks.filter(r=>r[0]===k&&want(r)),m=new T.InstancedMesh(shape,stoneMat,L.length),o=new T.Object3D();L.forEach(([,x,z,s,turn,sink,y],i)=>{o.position.set(x,y-sink*s,z);o.rotation.y=turn;o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;rocks.add(m)}},
  // Height of the ground, from the same rings the mesh uses.
  height(x,z){const {rings,spokes,R0}=I,r=Math.hypot(x,z)/R0*(rings-1),a=((Math.atan2(x,-z)/2/Math.PI+1)%1)*spokes,i=Math.min(rings-2,Math.floor(r)),j=Math.floor(a),f=Math.min(1,r-i),g=a-j,q=(i,j)=>H[i*spokes+j%spokes];return (q(i,j)*(1-g)+q(i,j+1)*g)*(1-f)+(q(i+1,j)*(1-g)+q(i+1,j+1)*g)*f}}
}
// The Earth, true to size: 1.9 degrees across, most of it in daylight.
export async function makeEarth(far=8000){
 const map=await picture('moon-earth.webp'),r=far*Math.tan(.95*Math.PI/180),U={map:{value:map},toSun:{value:toSun},on:{value:1},turn:{value:.36}};
 const m=new T.Mesh(new T.SphereGeometry(1,64,32),new T.ShaderMaterial({uniforms:U,transparent:true,vertexShader:`varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader:/* glsl */`uniform sampler2D map;uniform vec3 toSun;uniform float on,turn;varying vec2 vU;varying vec3 vN,vP;
  void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);float mu=dot(n,toSun),day=smoothstep(-.06,.3,mu),v=max(dot(n,V),0.);vec4 c=texture2D(map,vec2(vU.x+turn,vU.y));
   vec3 col=pow(c.rgb,vec3(1.1))*vec3(1.35,1.3,1.2)*day;col+=vec3(.16,.38,.95)*pow(1.-v,2.6)*1.3*day+vec3(.03,.08,.19)*day*.6;gl_FragColor=vec4(col*on,1.);}`}));
 m.scale.setScalar(r);m.position.copy(toEarth).multiplyScalar(far);m.rotation.set(Math.PI*.93,0,.2);return {mesh:m,U}
}
// What a shiny thing sees out there: lit dust below, nothing above.
export function moonAround(rend){
 const w=256,h=128,d=new Float32Array(w*h*4),v=new T.Vector3();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const th=(j+.5)/h*Math.PI,ph=(i+.5)/w*2*Math.PI;v.set(-Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th));let L=.0015;if(v.y<.01){const g=Math.acos(Math.min(1,Math.max(-1,-(v.x*toSun.x+v.y*toSun.y+v.z*toSun.z))));L=.5*(.2/(.2-v.y*.55+.09))*(.42+1.15*Math.exp(-g*1.55))*(v.y<-.5?.55:1)}
  const k=((h-1-j)*w+i)*4;d[k]=L;d[k+1]=L*.972;d[k+2]=L*.925;d[k+3]=1}
 const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const g=new T.PMREMGenerator(rend),e=g.fromEquirectangular(t).texture;g.dispose();t.dispose();return e
}
