import * as T from 'three';

// Every surface in the world comes from this list, by the name it was given in
// Blender. Wear, smudges and brushing come from one small tiling texture laid
// over each object in its own space, so nothing looks freshly rendered.
// [colour, metal, roughness, {wear, tint, bump, brush, scale}]
const list={
 paint:[0xc4c9c9,0,.36,{wear:.22,tint:.025,scale:3}],dark:[0x15181a,0,.5,{wear:.35,tint:.25,bump:.12,scale:4}],charcoal:[0x2b3033,0,.46,{wear:.4,tint:.1,scale:2}],
 teal:[0x0a8f78,0,.38,{wear:.25,tint:.1,scale:4}],steel:[0x9a9ea2,1,.34,{wear:.35,tint:.07,brush:.4,scale:3}],bright:[0xc6c9cc,1,.16,{wear:.3,tint:.08,scale:6}],
 ground:[0x9fa3a7,1,.4,{wear:.4,tint:.12,brush:.35,scale:7}],oxide:[0x17181a,.75,.4,{wear:.4,tint:.3,scale:9}],alu:[0xcfd2d4,1,.34,{wear:.4,tint:.1,brush:.5,scale:6}],
 cast:[0x55595c,.4,.62,{wear:.4,tint:.35,bump:.6,scale:9}],rubber:[0x0c0d0e,0,.78,{wear:.3,tint:.3,bump:.1,scale:8}],carbide:[0x4b4d52,1,.2,{wear:.2,scale:20}],
 gold:[0xc89a45,1,.24,{scale:20}],brass:[0xc79a52,1,.27,{wear:.4,tint:.2,scale:10}],copper:[0xc9774d,1,.3,{wear:.4,tint:.2,scale:10}],
 ruby:[0xb0081c,0,.05,{coat:1}],ceramic:[0xece9e0,0,.2,{}],lens:[0x24100f,0,.08,{coat:1}],swarf:[0xd6d9db,1,.24,{two:1}],machined:[0xc9ccce,1,.24,{marks:1,wear:.25,tint:.05,scale:9}],
 fracture:[0x9a9c9d,.85,.62,{bump:.9,scale:30}],concrete:[0x77746e,0,.78,{wear:.4,tint:.5,bump:.4,scale:.6}],wall:[0xa7a59d,0,.88,{tint:.3,bump:.3,scale:.8}],
 card:[0xa67a4a,0,.86,{tint:.2,bump:.2,scale:4}],yellow:[0xd8931a,0,.45,{wear:.4,tint:.25,scale:4}],red:[0xa11a12,0,.4,{wear:.3,tint:.2,scale:5}],blue:[0x173f80,0,.42,{wear:.3,tint:.2,scale:4}],
 white:[0xe2e2de,0,.5,{tint:.08,scale:3}],plastic:[0x1b1e20,0,.42,{wear:.3,scale:8}],wood:[0x7a5233,0,.66,{tint:.4,brush:.8,scale:2}],fabric:[0x27313d,0,.95,{tint:.3,bump:.8,scale:14}],skin:[0xb07c5c,0,.55,{tint:.1,scale:6}],
 lamp:[0xffffff,0,1,{glow:9}],lampLow:[0xffffff,0,1,{glow:1.6}],day:[0xffffff,0,1,{glow:1.5,glowColor:0xffa865}],screen:[0x050607,0,.12,{coat:1}]
};

// Shared by every material: only one place is drawn at a time.
export const room={grime:{value:null},boxLo:{value:new T.Vector3()},boxHi:{value:new T.Vector3()},probe:{value:new T.Vector3()},boxed:{value:0},lightTop:{value:4},clock:{value:0},wet:{value:0}};

const vary=`varying vec3 vSpot;varying vec3 vOwn;varying vec3 vOwnN;`;
const readEnv=/* glsl */`
#ifdef USE_ENVMAP
 // Reflections come from one point in the room, so bend them to fit its walls.
 vec3 fitRoom(vec3 d){
  if(boxed<.5)return d;
  vec3 a=(boxHi-vSpot)/d,b=(boxLo-vSpot)/d,far=max(a,b);float k=min(min(far.x,far.y),far.z);
  return vSpot+d*max(k,.001)-probe;
 }
 vec3 getIBLIrradiance(const in vec3 normal){
  #ifdef ENVMAP_TYPE_CUBE_UV
   vec3 n=inverseTransformDirection(normal,viewMatrix);return PI*textureCubeUV(envMap,envMapRotation*n,1.).rgb*envMapIntensity;
  #else
   return vec3(0.);
  #endif
 }
 vec3 getIBLRadiance(const in vec3 viewDir,const in vec3 normal,const in float roughness){
  #ifdef ENVMAP_TYPE_CUBE_UV
   vec3 r=reflect(-viewDir,normal);r=normalize(mix(r,normal,roughness*roughness));r=inverseTransformDirection(r,viewMatrix);
   return textureCubeUV(envMap,envMapRotation*fitRoom(r),roughness).rgb*envMapIntensity;
  #else
   return vec3(0.);
  #endif
 }
#endif`;
const helpers=/* glsl */`
uniform sampler2D grime;uniform vec3 boxLo,boxHi,probe;uniform float boxed,lightTop,wet;
${vary}
vec3 gWeight;vec3 gAt;
vec3 grimeAt(float s){vec3 p=gAt*s;return texture2D(grime,p.yz).rgb*gWeight.x+texture2D(grime,p.xz).rgb*gWeight.y+texture2D(grime,p.xy).rgb*gWeight.z;}
// Bend a normal by a height whose screen derivatives are known.
vec3 bend(vec3 n,vec2 dh,float facing){
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*facing;
 return normalize(abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2));
}
// A ripple of height amp and phase p. When it gets finer than a pixel it stops
// being a shape and becomes roughness, as it does on real metal.
vec3 ripple(vec3 n,float p,float amp,inout float rough,float facing){
 vec2 d=vec2(dFdx(p),dFdy(p));float w=length(d);if(w>3.)return n;
 float seen=1.-smoothstep(.16,.5,w),px=length(dFdx(vViewPosition))+1e-9,slope=6.2832*amp*w/px;
 rough=min(1.,sqrt(rough*rough+(1.-seen)*min(.09,slope*slope*.5)));
 return seen>.001?bend(n,6.2832*amp*cos(6.2832*p)*d*seen,facing):n;
}`;
// Marks a cutter leaves on the finished part, in its own millimetres.
const marks=/* glsl */`
 {vec3 q=vOwn*1000.;float up=vOwnN.y,rho=length(q.xz),ang=atan(-q.z,q.x),ph=0.,amp=0.;
  if(up>.96){
   if(q.y>27.5){float s=mod(q.z+27.+13.5,27.)-13.5;ph=(q.x-sqrt(max(0.,600.-s*s)))/.62;amp=.0011;}
   else if(q.y>13.&&rho>30.){float k=floor((rho-30.)/3.2),R=35.+3.2*k,s=rho-R;ph=(ang*R-sqrt(max(0.,25.-s*s)))/.5;amp=.0013;}
   else if(q.y>13.){float s=rho-(q.y>17.?32.:16.);ph=(ang*24.-sqrt(max(0.,25.-s*s)))/.42;amp=.0009;}
   else{ph=(abs(q.x)>30.?q.z:q.x)/.34;amp=.0011;}
  }else if(abs(up)<.2){ph=(rho<31.?ang*rho:q.x+q.z)/.3;amp=.0005;float l=abs(fract(q.y/7.)-.5);roughnessFactor*=1.+.25*smoothstep(.48,.5,l);}
  else if(up<-.96){ph=(q.x-sqrt(max(0.,600.-pow(mod(q.z+40.,30.)-15.,2.))))/.62;amp=.001;}
  float rr=roughnessFactor;if(amp>0.)normal=ripple(normal,ph,amp*.01*MARK,rr,faceDirection);roughnessFactor=rr;}`;

const cache=new Map();
export function surface(name,extra={}){
 const base=name.split('.')[0],key=base+JSON.stringify(extra);if(cache.has(key))return cache.get(key);
 const [color,metal,rough,o0={}]=list[base]||[0x888888,0,.6,{}],o={...o0,...extra};
 const M=o.coat?T.MeshPhysicalMaterial:T.MeshStandardMaterial,m=new M({color:o.color??color,metalness:o.metal??metal,roughness:o.rough??rough});
 if(o.coat){m.clearcoat=1;m.clearcoatRoughness=.04}
 if(o.two)m.side=T.DoubleSide;
 if(o.glow){m.color.setHex(0);m.emissive.setHex(o.glowColor??0xf3f8ff);m.emissiveIntensity=o.glow}
 m.name=base;dress(m,o);cache.set(key,m);return m
}
export function dress(m,o={}){
 const wear=o.wear||0,tint=o.tint||0,bump=o.bump||0,brush=o.brush||0,scale=o.scale||4,f=n=>Number(n).toFixed(5);
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,room,o.uniforms);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vary+(o.vertexHead||''))
   .replace('#include <begin_vertex>',(o.vertex||'#include <begin_vertex>'))
   .replace('#include <project_vertex>',`#include <project_vertex>
    {vec4 p=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     p=instanceMatrix*p;
    #endif
    vSpot=(modelMatrix*p).xyz;vOwn=${o.world?'vSpot':'transformed'};vOwnN=${o.flatOwn?'vec3(0.,1.,0.)':'objectNormal'};}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n#define MARK '+f(o.markScale||1)+'\n'+helpers.replace(vary,vary+(o.fragmentHead||'')))
   .replace('#include <envmap_physical_pars_fragment>',readEnv)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    gAt=vOwn;gWeight=pow(abs(normalize(vOwnN+1e-5)),vec3(6.));gWeight/=dot(gWeight,vec3(1.));
    vec3 g1=grimeAt(${f(scale)}),g2=grimeAt(${f(scale*.23)});
    roughnessFactor=clamp(roughnessFactor*(1.+${f(wear)}*(g1.r+g2.r-1.)*1.6)+${f(wear*.22)}*g1.g+${f(brush*.12)}*(g1.b-.5),.05,1.);
    diffuseColor.rgb*=1.+${f(tint)}*(g2.r*1.3+g1.r*.7-1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    ${bump||brush?`{float h=(g1.r*${f(bump)}+g1.b*${f(brush*.35)})*${f(.0011/scale*8)};normal=bend(normal,vec2(dFdx(h),dFdy(h)),faceDirection);}`:''}
    ${o.marks?marks:''}${o.fragment||''}`)
   .replace('#include <lights_fragment_maps>',lightChunk);
 };
 m.customProgramCacheKey=()=>JSON.stringify([wear,tint,bump,brush,scale,o.marks,o.markScale,o.world,o.key||'']);
 return m
}
// Baked light replaces the diffuse half of the surroundings. Where little light
// lands, little is reflected, which stops corners from glowing.
const lightChunk=/* glsl */`
#if defined(RE_IndirectDiffuse)
 #ifdef USE_LIGHTMAP
  vec3 baked=texture2D(lightMap,vLightMapUv).rgb;baked*=baked*lightTop*lightMapIntensity;irradiance+=baked;
  float lit=clamp(dot(baked,vec3(.5)),0.,1.);
 #else
  float lit=1.;
  #if defined(USE_ENVMAP)&&defined(STANDARD)&&defined(ENVMAP_TYPE_CUBE_UV)
   iblIrradiance+=getIBLIrradiance(geometryNormal);
  #endif
 #endif
#endif
#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
 radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*mix(.25,1.,lit);
 #ifdef USE_CLEARCOAT
  clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);
 #endif
#endif`;

// Shadows whose edges spread with distance from what casts them.
const pars=T.ShaderChunk.shadowmap_pars_fragment,a=pars.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=pars.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
if(a<0||b<0)throw Error('Shadow code has moved in this version of three');
T.ShaderChunk.shadowmap_pars_fragment=pars.slice(0,a)+/* glsl */`#if defined( SHADOWMAP_TYPE_PCF )
 {float turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),near=0.,hits=0.;vec2 px=1./shadowMapSize;
 for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)/10.),t=float(i)*2.39996+turn;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*px*shadowRadius*2.2));if(d<shadowCoord.z){near+=d;hits+=1.;}}
 if(hits<.5)shadow=1.;else{
  near/=hits;float wide=clamp((shadowCoord.z-near)*shadowRadius*46.,.9,shadowRadius*2.2);shadow=0.;
  for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.),t=float(i)*2.39996+turn;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*px*wide,shadowCoord.z);}
  shadow/=18.;}}
`+pars.slice(b);

export const dressAll=(root,over={})=>root.traverse(o=>{if(!o.isMesh)return;const list=Array.isArray(o.material)?o.material:[o.material],out=list.map(m=>over[m.name.split('.')[0]]||surface(m.name));o.material=Array.isArray(o.material)?out:out[0];o.castShadow=!out[0].emissiveIntensity||!out[0].emissive.getHex();o.receiveShadow=true});
