import * as T from 'three';
import {surface,dress,room} from '../engine/surfaces.js';
import {model,picture,light as baked} from '../engine/load.js';
import {wall,sunDir,light} from '../sim/weeks.js';
// The old machine shop, shared by Three weeks and Sell the thinking. One unit is
// ten centimetres. The sun is live: its light comes through the real windows,
// bar by bar and pane by pane, worked out for every pixel and every step through
// the dusty air. What bounces round the room is baked, three lights to a picture,
// and mixed here by the hour.
export const U=10,suns=[8.25,9.5,11,12.75,14.75],bench={x0:-17.5,x1:18.5,front:3.8,back:-3.7,top:9.2};
const f=n=>Number(n).toFixed(4),W=wall,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const col=()=>({value:new T.Vector3()});
// Which light is on, and how strong. Shared by every surface in the shop.
export const L={sunDir:{value:new T.Vector3(0,.3,-1).normalize()},sunCol:col(),skyCol:col(),roomCol:col(),cellCol:col(),deskCol:col(),wa:col(),wb:{value:new T.Vector2()},panes:{value:null},lmB:{value:null},lmC:{value:null},dust:{value:0},feet:{value:Array.from({length:7},()=>new T.Vector4(0,0,0,0))},lift:{value:1.7},airTex:{value:null},airPx:{value:new T.Vector4(1,1,1,1)}};
const R=(W.half**2+W.rise**2)/(2*W.rise);
export const sunCode=/* glsl */`
uniform vec3 sunDir;uniform highp sampler2D panes;
float sEdge(float d,float w){return clamp(d/w*.5+.5,0.,1.);}
float sBar(float x,float at,float b,float w){return 1.-max(0.,min(x+w,at+b)-max(x-w,at-b))/(2.*w);}
float sTop(float x){return ${f(W.spring+W.rise-R)}+sqrt(max(0.,${f(R*R)}-x*x));}
// How much of the sun reaches this point through the window wall. The edges
// spread with distance, because the sun is half a degree wide.
float throughWindow(vec3 p){
 if(sunDir.z>-.001||sunDir.y<=0.)return 0.;
 vec3 q=p*.1;float kg=(${f(-W.glass)}-q.z)/sunDir.z;if(kg<=0.)return 1.;
 vec2 a=q.xy+sunDir.xy*kg;float w=kg*.0047+.0015,b=floor(a.x/${f(W.pitch)}+.5);if(abs(b)>${f((W.bays-1)/2+.5)})return 0.;
 float l=a.x-b*${f(W.pitch)},m=sEdge(${f(W.half)}-abs(l),w)*sEdge(a.y-${f(W.sill)},w)*sEdge(sTop(l)-a.y,w);if(m<=0.)return 0.;
 float gx=l+${f(W.half)},gy=a.y-${f(W.sill)},cw=${f(2*W.half/W.cols)},rh=${f((W.spring-W.sill)/W.rows)},sx=.018*abs(sunDir.x/sunDir.z),sy=.016*abs(sunDir.y/sunDir.z);
 m*=sBar(gx,floor(gx/cw+.5)*cw,.012+sx,w)*sBar(gy,floor(gy/rh+.5)*rh,.012+sy,w)*sBar(gx,cw*2.,.023+sx,w)*sBar(gx,cw*4.,.023+sx,w)*sBar(gy,rh*3.,.023+sy,w)*sBar(gy,rh*5.,.023+sy,w);
 m*=texelFetch(panes,ivec2(int((b+${f((W.bays-1)/2)})*${f(W.cols)}+clamp(floor(gx/cw),0.,${f(W.cols-1)})),int(clamp(floor(gy/rh),0.,${f(W.rows)}))),0).r;
 float k=(${f(-W.face)}-q.z)/sunDir.z;if(k>0.){vec2 c=q.xy+sunDir.xy*k;float lc=c.x-b*${f(W.pitch)};m*=sEdge(${f(W.half)}-abs(lc),w)*sEdge(c.y-${f(W.sill)},w)*sEdge(sTop(lc)-c.y,w);}
 return m;
}`;
// The dusty light, laid over each surface by its own depth, so that edges stay
// smooth: a flat layer on top would cut every outline into steps.
const airCode=/* glsl */`uniform sampler2D airTex;uniform vec4 airPx;
vec3 airAt(float d){vec2 v=gl_FragCoord.xy*airPx.xy;vec3 s=vec3(0.);float w=1e-5;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))-.5;vec4 q=texture2D(airTex,v+o*airPx.zw);float k=exp(-abs(q.a-d)/d*30.)+1e-4;s+=q.rgb*k;w+=k;}return s/w;}
`;
const head=airCode+/* glsl */`
uniform vec3 sunCol,skyCol,roomCol,cellCol,deskCol,wa;uniform vec2 wb;uniform sampler2D lmB,lmC;uniform float dust;uniform vec4 feet[7];uniform float lift;
vec3 mixEnv(vec3 e){return skyCol*e.r+sunCol*e.g+(roomCol+cellCol)*e.b;}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`+sunCode;
const direct=(()=>{const c=T.ShaderChunk.lights_fragment_begin,a=c.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=c.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');if(a<0||b<0)throw Error('Light code has moved in this version of three');
 const shade=i=>`getShadow(directionalShadowMap[${i}],directionalLightShadows[${i}].shadowMapSize,directionalLightShadows[${i}].shadowIntensity,directionalLightShadows[${i}].shadowBias,directionalLightShadows[${i}].shadowRadius,vDirectionalShadowCoord[${i}])`;
 return c.slice(0,a)+/* glsl */`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 {getDirectionalLightInfo(directionalLights[0],directLight);float s=throughWindow(vSpot);
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  // A fine shadow close to the part, a coarse one for the room.
  if(s>.002&&receiveShadow){vec2 n=abs(vDirectionalShadowCoord[1].xy-.5);s*=max(n.x,n.y)<.485?${shade(1)}:${shade(0)};}
 #endif
 directLight.color*=s;if(s>0.)RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
#endif
`+c.slice(b)})();
// Dust lies on whatever faces up. It is grey, dull and thicker away from the hands.
const dustCode=(scale,where)=>/* glsl */`{float up=smoothstep(.75,.97,normalize(vOwnN).y);if(up>0.&&dust>0.){float d=dust*(.55+.9*g2.r)*up;${where}
 vec2 gr=floor(vSpot.xz*${f(scale)});float grain=hash2(gr);d=clamp(d*(.75+.5*grain),0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.34),d*.62);roughnessFactor=mix(roughnessFactor,.96,min(1.,d*1.15));metalnessFactor*=1.-d*.8;}}`;
export const feetCode='for(int i=0;i<7;i++){vec4 q=feet[i];vec2 k=vSpot.xz-q.xy;float cs=cos(q.w),sn=sin(q.w);vec2 e=abs(vec2(k.x*cs-k.y*sn,k.x*sn+k.y*cs))-vec2(.58,.46);d*=1.-q.z*(1.-smoothstep(-.02,.035,max(e.x,e.y)));}';
// Give a surface this room's light. Works on anything dress() has touched.
export function lit(m){
 if(m.userData.lit)return m;m.userData.lit=true;const old=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
 m.onBeforeCompile=(s,r)=>{old.call(m,s,r);Object.assign(s.uniforms,L);
  s.fragmentShader=s.fragmentShader.replace('uniform sampler2D grime;',head+'uniform sampler2D grime;').replace('#include <lights_fragment_begin>',direct).replace('#include <tonemapping_fragment>','gl_FragColor.rgb+=airAt(vViewPosition.z);')
   .replace(/textureCubeUV\(envMap,([^;]*?)\)\.rgb\*envMapIntensity/g,'mixEnv(textureCubeUV(envMap,$1).rgb)*envMapIntensity')
   .replace(/vec3 baked=texture2D\(lightMap,vLightMapUv\)\.rgb;[\s\S]*?0\.,1\.\);/,`vec3 b1=texture2D(lightMap,vLightMapUv).rgb,b2=texture2D(lmB,vLightMapUv).rgb,b3=texture2D(lmC,vLightMapUv).rgb;b1*=b1;b2*=b2;b3*=b3;
    vec3 baked=1.5*PI*lift*(skyCol*b1.r+roomCol*b1.g+cellCol*b1.b+sunCol*(dot(b2,wa)+dot(b3.rg,wb))+deskCol*b3.b);irradiance+=baked;float lit=clamp(b1.r*14.,0.,1.);`)};
 m.customProgramCacheKey=()=>'shop'+key();return m
}
// A photographed surface laid on by position, since the walls and boards are flat.
function photo(name,{size,color=0xffffff,plane,rough=[0,1],bump=1,metal=0,extra='',late='',key=''}){
 const m=new T.MeshStandardMaterial({color,roughness:1,metalness:metal}),u={pic:{value:name[0]},pin:{value:name[1]}};
 dress(m,{key:'photo'+key,uniforms:u,fragmentHead:'uniform sampler2D pic,pin;',fragment:late});const old=m.onBeforeCompile;
 m.onBeforeCompile=s=>{old(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec2 pu=${plane};pu*=${f(1/(size*U))};vec3 pd=texture2D(pic,pu).rgb,pn=texture2D(pin,pu).rgb;diffuseColor.rgb*=pd;`)
  .replace('roughnessFactor=clamp(roughnessFactor*(1.+',`roughnessFactor=mix(${f(rough[0])},${f(rough[1])},pn.b);${extra}
    roughnessFactor=clamp(roughnessFactor*(1.+`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec2 g=(pn.rg-.5)*2.*${f(bump)};vec3 t=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 ux=dFdx(pu),uy=dFdy(pu);float det=ux.x*uy.y-ux.y*uy.x;if(abs(det)>1e-12){vec3 S=normalize((t*uy.y-b*ux.y)*sign(det)),B=normalize((-t*uy.x+b*ux.x)*sign(det));normal=normalize(normal*sqrt(max(.05,1.-dot(g,g)))+S*g.x+B*g.y);}}`)};
 return m
}
// The glass, and what is outside: a hazy sky, the ridge with its turbines, the town.
const glassShader={vertexShader:'varying vec3 w;varying float far0;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;p=viewMatrix*p;far0=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:airCode+/* glsl */`
 varying vec3 w;varying float far0;uniform sampler2D grime;uniform vec3 sunCol,skyCol,roomCol,cellCol,zenith,rim;uniform float time,glowOn;
 ${sunCode}
 float h1(float x){return fract(sin(x*91.17)*47453.5);}
 float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
 float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 q=p-a,s=b-a;float t=clamp(dot(q,s)/dot(s,s),0.,1.);return length(q-s*t)-mix(r0,r1,t);}
 void main(){
  vec3 q=w*.1;float b=floor(q.x/${f(W.pitch)}+.5),l=q.x-b*${f(W.pitch)};vec2 g=vec2(l+${f(W.half)},q.y-${f(W.sill)}),cell=vec2(${f(2*W.half/W.cols)},${f((W.spring-W.sill)/W.rows)}),id=floor(g/cell),in01=fract(g/cell);
  float seed=h1(id.x+id.y*7.+b*61.+3.),clear=texelFetch(panes,ivec2(int((b+${f((W.bays-1)/2)})*${f(W.cols)}+clamp(id.x,0.,${f(W.cols-1)})),int(clamp(id.y,0.,${f(W.rows)}))),0).r;
  // Old drawn glass is not quite flat, so the hills bend a little in every pane.
  vec3 gr=texture2D(grime,q.xy*.16+seed*3.).rgb,g2=texture2D(grime,q.xy*1.1+seed).rgb;vec2 bendy=(vec2(gr.r,gr.g)-.5)*.03+(vec2(seed,h1(seed*77.))-.5)*.016;
  vec3 d=normalize(w-cameraPosition);d.xy+=bendy;d=normalize(d);
  float up=max(0.,d.y),az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),to=max(0.,dot(d,sunDir));
  vec3 c=mix(rim,zenith,1.-exp(-up*4.2));c+=sunCol*(.05*pow(to,6.)+.5*pow(to,90.)+3.*pow(to,1400.));
  // The ridge, three layers of haze deep, and six turbines. One of them stands still.
  float far=.05+.035*n1(az*2.1+4.)+.012*n1(az*9.),px=fwidth(el)*1.2;vec3 hill=mix(zenith*.25+rim*.18,rim,.45);
  float blades=1.;for(int i=0;i<6;i++){float a=-.62+float(i)*.235+.05*h1(float(i)),x=az-a,base=.05+.035*n1(a*2.1+4.)+.012*n1(a*9.),s=.022+.004*h1(float(i)+9.);vec2 p=vec2(x,el-base)/s;if(abs(p.x)<2.2&&p.y<4.8&&p.y>-1.){float dd=cap(p,vec2(0.,-.4),vec2(0.,2.6),.055,.035);float sp=i==3?.35:time*(.9+.1*h1(float(i)))+float(i);for(int k=0;k<3;k++){float t=sp+float(k)*2.0944;dd=min(dd,cap(p,vec2(0.,2.6),vec2(0.,2.6)+vec2(sin(t),cos(t))*1.5,.05,.012));}blades*=smoothstep(-px/s,px/s,dd);}}
  c=mix(mix(hill,rim,.25),c,blades);c=mix(hill,c,smoothstep(far-px,far+px,el));
  float mid=.012+.03*n1(az*3.3+40.)+.006*n1(az*31.);c=mix(hill*.62,c,smoothstep(mid-px,mid+px,el));
  // Roofs across the road.
  float block=floor(az*9.+.3),r=fract(az*9.+.3),roof=-.035+.05*h1(block)+.03*(h1(block+3.)>.5?1.-abs(r-.5)*2.:step(.72,r)*step(r,.8)*1.6);c=mix(hill*.16+zenith*.01,c,smoothstep(roof-px,roof+px,el));
  float lamp=step(.93,h1(floor(az*70.)+floor(el*70.)*17.))*step(el,roof-.006)*glowOn;c+=vec3(1.,.62,.28)*lamp*.35;
  // Dirt holds the light. It is thickest along the putty, and glows against the sun.
  float edge=min(min(in01.x,1.-in01.x)*cell.x,min(in01.y,1.-in01.y)*cell.y),dirt=clamp(1.-clear+.1+.35*smoothstep(.05,0.,edge)+.4*(g2.r-.45)+.18*(gr.r-.5),0.,.97);
  float facing=max(0.,dot(normalize(w-cameraPosition),sunDir)),through=1.-step(sunDir.y,.0);
  vec3 film=(zenith*.55+rim*.3)*(.55+.5*seed)+sunCol*through*(.03+.15*pow(facing,5.)+.6*pow(facing,40.));
  c=mix(c,film*(.8+.4*g2.g),dirt)*mix(1.,.86,seed);
  // Indoors shows in the glass at night.
  c+=(roomCol*.02+cellCol*.004)*(.5+gr.r);
  if(clear<.05)c=vec3(.05,.045,.04)*(skyCol*.2+roomCol*.1);
  gl_FragColor=vec4(c+airAt(far0),1.);}`};
// Light in dusty air: walk from the lens to whatever is there, and add up the sun.
const quadV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export async function makeShop(ctx){
 const [glb,loose,la,lb,lc,ga,gb,gc,ba,bb,bc,brick,brickN,floor,floorN,oak,oakN,plank,plankN,props,propsN,env,coarse]=await Promise.all([model('weeks-shop.glb'),model('weeks-loose.glb'),...['shell','gear','bench'].flatMap(n=>['a','b','c'].map(k=>baked(`weeks-${n}-${k}.webp`).catch(()=>null))),...['brick','floor','bench','planks'].flatMap(n=>[picture(`weeks-${n}.webp`),picture(`weeks-${n}-n.webp`,false)]),picture('weeks-props.webp'),picture('weeks-props-n.webp',false),surround(ctx.rend,'weeks-env.webp'),model('weeks-cast.glb')]);
 props.flipY=propsN.flipY=false;for(const t of [props,propsN]){t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true}
 const sc=new T.Scene();sc.environment=env;sc.environmentIntensity=1;sc.background=new T.Color(0x000000);
 // Every pane is a little different: some clean, most not, a few painted over.
 const pn=W.bays*W.cols,pm=W.rows+1,pd=new Uint8Array(pn*pm*4);let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<pn*pm;i++){const r=rnd(),row=Math.floor(i/pn);let t=.52+.3*rnd()+(r>.9?.18:0)-(row<1?.12:0);if(r<.028)t=0;pd[i*4]=t*255;pd[i*4+3]=255}
 const panes=new T.DataTexture(pd,pn,pm);panes.needsUpdate=true;L.panes.value=panes;

 // Surfaces -----------------------------------------------------------------
 const own={
  brickwall:()=>photo([brick,brickN],{size:1.9,color:0xe9dfca,plane:'(abs(vOwnN.x)>.5?vSpot.zy:abs(vOwnN.y)>.5?vSpot.xz:vSpot.xy)',rough:[.45,1],bump:1.1,key:'brick',extra:`
   {float y=vSpot.y*.1,l=smoothstep(1.32,1.325,y+.004*g1.r);vec3 low=vec3(.075,.13,.105)*(.75+.6*pd.r);float chip=smoothstep(.63,.7,g1.r*.6+g2.r*.5);low=mix(low,diffuseColor.rgb*.55,chip);diffuseColor.rgb=mix(low,diffuseColor.rgb,l);roughnessFactor=mix(.34+.3*g1.r,roughnessFactor,l);
    float line=smoothstep(.012,.008,abs(y-1.335));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),line*.8);
    // Soot above the pipes, damp near the floor.
    diffuseColor.rgb*=1.-.42*smoothstep(3.6,5.3,y)*(.6+.6*g2.r);diffuseColor.rgb*=.72+.28*smoothstep(0.,.35,y+.1*g1.r);}`}),
  floor:()=>photo([floor,floorN],{size:2.6,color:0x8a857c,plane:'vSpot.xz',rough:[.2,.72],bump:.55,key:'floor',extra:`
   {float worn=smoothstep(.35,.75,g2.r),oil=smoothstep(.56,.72,texture2D(grime,vSpot.xz*.013+.37).r+.25*(g1.r-.5));diffuseColor.rgb*=mix(.62,1.08,worn);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.3,.27,.25),oil);roughnessFactor=mix(roughnessFactor,.17+.2*g1.r,oil*.8);roughnessFactor*=mix(.62,1.1,g2.g);
    vec2 j=abs(fract(vSpot.xz/32.+vec2(.5,.27))-.5)*32.;float cut=smoothstep(.09,.05,min(j.x,j.y));diffuseColor.rgb*=1.-.65*cut;roughnessFactor=mix(roughnessFactor,.95,cut);
    // The painted walkway, worn through where people turn.
    float w=max(smoothstep(.45,.4,abs(vSpot.z+13.5)),smoothstep(.45,.4,abs(vSpot.z+24.5)))*smoothstep(.72,.5,g1.r*.62+g2.r*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.36,.05)*(.5+.6*g1.g),w*.75);}`}),
  benchtop:()=>photo([oak,oakN],{size:1.5,color:0xe2d9cb,plane:'(abs(vOwnN.y)>.5?vSpot.zx:vSpot.yx)',rough:[.3,.9],bump:.7,key:'bench',extra:`
   {float oil=smoothstep(.52,.75,texture2D(grime,vSpot.xz*.045+.11).r);diffuseColor.rgb*=mix(1.,.62,oil);roughnessFactor=mix(roughnessFactor,.38,oil*.7);float worn=smoothstep(.5,.8,g2.r+.25*g1.r);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.55+vec3(.02,.015,.01),worn*.6);}`,late:dustCode(38,feetCode)}),
  planks:()=>photo([plank,plankN],{size:2.2,color:0x9a7d63,plane:'(abs(vOwnN.y)>.5?vSpot.zx:abs(vOwnN.x)>.5?vSpot.yz:vSpot.yx)',rough:[.5,1],bump:.8,key:'planks'}),
  props:()=>{const m=new T.MeshStandardMaterial({map:props,normalMap:propsN,roughnessMap:propsN,roughness:1,metalness:1});dress(m,{wear:.12,scale:4,key:'props'});const old=m.onBeforeCompile;m.onBeforeCompile=s=>{old(s);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','vec4 pk=texture2D(roughnessMap,vRoughnessMapUv);float roughnessFactor=clamp(pk.b,.12,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=smoothstep(.5,1.,pk.a)*.9;')
    .replace('#include <normal_fragment_maps>','{vec3 k;k.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;k.z=sqrt(max(.05,1.-dot(k.xy,k.xy)));normal=normalize(tbn*k);}')};return m},
  enamel:()=>surface('enamel',{color:0x1d3a33,rough:.34,wear:.45,tint:.2,scale:1.4}),putty:()=>surface('putty',{color:0xa9ac9c,rough:.42,wear:.45,tint:.16,scale:1.2}),grey:()=>surface('grey',{color:0x5d6a63,rough:.4,wear:.5,tint:.25,scale:1.5}),iron:()=>surface('iron',{color:0x35373a,metal:.35,rough:.55,wear:.4,tint:.3,bump:.2,scale:2}),
  bulb:()=>new T.MeshBasicMaterial({color:0}),bulbWarm:()=>new T.MeshBasicMaterial({color:0}),glow:()=>new T.MeshBasicMaterial({color:0}),exit:()=>exitSign(),towerG:()=>surface('towerG',{color:0x0c5a30,rough:.3,shop:1}),
  denim:()=>surface('denim',{color:0x1d2737,rough:.92,bump:.5,tint:.3,scale:9}),shirt:()=>surface('shirt',{color:0x45535a,rough:.9,bump:.4,tint:.2,scale:9}),coat:()=>surface('coat',{color:0x22303f,rough:.9,bump:.5,tint:.3,scale:9}),canvas:()=>surface('canvas',{color:0x6a5336,rough:.9,bump:.5,tint:.3,scale:9}),sleeve:()=>surface('sleeve',{color:0x4c6078,rough:.92,bump:.7,tint:.35,scale:16}),
  hair:()=>surface('hair',{color:0x120d0a,rough:.6,shop:1}),boots:()=>surface('boots',{color:0x15110e,rough:.55,tint:.4,scale:6}),skin:()=>surface('skin',{color:0xa87258,rough:.5,tint:.35,bump:.25,scale:14})
 },made=new Map();
 const mats=name=>{const n=name.split('.')[0];if(!made.has(n)){const m=own[n]?own[n]():surface(n,{shop:1});m.name=n;made.set(n,m.isMeshBasicMaterial?m:lit(m))}return made.get(n)};
 function copy(m){const k=m.clone();k.onBeforeCompile=(a,b)=>m.onBeforeCompile(a,b);k.customProgramCacheKey=()=>m.customProgramCacheKey();k.userData={lit:true};return k}
 function dressed(root,maps){const cache=new Map();root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;let m=mats(n);if(maps?.[0]&&!m.isMeshBasicMaterial){if(!cache.has(n)){const base=m,k=m.clone();k.onBeforeCompile=(s,r)=>{base.onBeforeCompile(s,r);s.uniforms.lmB={value:maps[1]};s.uniforms.lmC={value:maps[2]}};k.customProgramCacheKey=()=>'lm'+base.customProgramCacheKey();k.lightMap=maps[0];k.userData.lit=true;cache.set(n,k)}m=cache.get(n)}o.material=m;o.castShadow=o.receiveShadow=true;if(m.isMeshBasicMaterial)o.castShadow=false})}
 const P=glb.parts,shop=glb.scene;shop.scale.setScalar(U);
 const sheets={shell:[la,lb,lc],gear:[ga,gb,gc],bench:[ba,bb,bc]};for(const k in sheets){dressed(P[k],sheets[k]);if(k==='shell')P[k].traverse(o=>{o.castShadow=false})}sc.add(shop);dressed(loose.scene);
 // The room once more, coarse: three plain shapes that throw its shadows and stop the
 // air. They are only there while depth is drawn, so the fine room is drawn once.
 const rough=new T.Group(),plainM=new T.MeshBasicMaterial();for(const n of ['shell','gear','bench']){const o=coarse.parts['cast_'+n],m=new T.Mesh(o.geometry,plainM);m.applyMatrix4(o.matrixWorld);m.castShadow=n!=='shell';m.name=n;rough.add(m)}{const w=new T.Mesh(new T.PlaneGeometry(16.4,6),plainM);w.position.set(0,3,-W.glass-.005);w.name='panes';rough.add(w)}rough.scale.setScalar(U);rough.visible=false;sc.add(rough);
 const piece=n=>{const o=loose.parts[n].clone(true);o.position.set(0,0,0);o.scale.setScalar(U);return o};
 // Glass --------------------------------------------------------------------
 const gu={grime:room.grime,zenith:col(),rim:col(),time:{value:0},glowOn:{value:0},sunDir:L.sunDir,sunCol:L.sunCol,skyCol:L.skyCol,roomCol:L.roomCol,cellCol:L.cellCol,panes:L.panes,airTex:L.airTex,airPx:L.airPx};
 const glassM=new T.ShaderMaterial({...glassShader,uniforms:gu}),glass=new T.Group();for(let b=0;b<W.bays;b++){const g=new T.Mesh(new T.PlaneGeometry(2*W.half*U,(W.spring+W.rise-W.sill)*U),glassM);g.position.set((b-(W.bays-1)/2)*W.pitch*U,(W.sill+(W.spring+W.rise-W.sill)/2)*U,-W.glass*U-.05);glass.add(g)}sc.add(glass);
 // The sun, twice: once for the whole room and once close up, for its shadows.
 const mk=(half,size,radius)=>{const s=new T.DirectionalLight(0xffffff,1);s.castShadow=true;s.shadow.mapSize.setScalar(size);const c=s.shadow.camera;c.left=c.bottom=-half;c.right=c.top=half;c.near=1;c.far=230;s.shadow.bias=-.00035;s.shadow.normalBias=half>30?.12:.02;s.shadow.radius=radius;s.shadow.autoUpdate=false;s.shadow.needsUpdate=true;sc.add(s,s.target);return s};
 const sun=mk(66,ctx.small?1536:3072,1.7),near=mk(11,ctx.small?1024:2048,3.2);near.color.setHex(0);sun.target.position.set(0,12,-20);
 const focus=new T.Vector3(0,9.6,0);
 // The lamp FORGE thinks with ------------------------------------------------
 const post=piece('lampPost'),arm=piece('lampArm'),headG=new T.Group(),bulb=piece('lampBulb');headG.add(piece('lampHead'),bulb);sc.add(post,arm,headG);
 const lamp=new T.SpotLight(0xffb978,0,0,.52,.6,2);lamp.castShadow=true;lamp.shadow.mapSize.setScalar(ctx.small?1024:2048);lamp.shadow.camera.near=.6;lamp.shadow.camera.far=60;lamp.shadow.bias=-.0012;lamp.shadow.normalBias=.012;lamp.shadow.radius=3;lamp.shadow.autoUpdate=false;sc.add(lamp,lamp.target);
 const D={on:0,now:0,at:new T.Vector3(3,9.4,.5),aim:new T.Vector3(3,9.4,.5),head:new T.Vector3(),power:900,cone:.52},yAxis=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion();
 let lampX=6.4;function setLamp(x,z,hx,hy,hz,over){lampX=x;if(over!=null){hx=over+.9;hy=15.2;hz=-1.5}post.position.set(x,bench.top,z);const e=v.set(x,bench.top+5.75,z);arm.position.copy(e);D.head.set(hx,hy,hz);const d=D.head.clone().sub(e);arm.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.clone().normalize());arm.scale.set(d.length()/.46,U,U)}
 setLamp(6.4,-3.1,3.6,15.4,-1.6);
 // The enclosed mill's own light, seen through its door and thrown on the floor.
 const inside=new T.PointLight(0xe8f4ff,0,26,2);inside.position.set(42.5,19,-29.5);sc.add(inside);
 // Air ----------------------------------------------------------------------
 const small2=ctx.small?.42:.5,depthRT=new T.WebGLRenderTarget(4,4,{depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),type:T.UnsignedByteType}),half={type:T.HalfFloatType,depthBuffer:false},airA=new T.WebGLRenderTarget(4,4,half),airB=new T.WebGLRenderTarget(4,4,half);
 const cu={dep:{value:depthRT.depthTexture},inv:{value:new T.Matrix4()},eye:{value:new T.Vector3()},clip:{value:new T.Vector2()},res:{value:new T.Vector2()},sunMap:{value:null},sunMat:{value:new T.Matrix4()},sunCol:L.sunCol,skyCol:L.skyCol,sunDir:L.sunDir,panes:L.panes,grime:room.grime,time:room.clock,thick:{value:.0011},haze:{value:1},cone:1,lampAt:{value:D.head},lampTo:{value:new T.Vector3()},lampCol:col()};
 const flat=(uniforms,fragmentShader,more={})=>new T.ShaderMaterial({uniforms,vertexShader:quadV,fragmentShader,depthTest:false,depthWrite:false,...more});
 const steps=ctx.small?18:28;
 const march=flat(Object.fromEntries(Object.entries(cu).filter(e=>e[1]?.value!==undefined)),/* glsl */`#include <packing>
  varying vec2 v;uniform sampler2D dep,sunMap,grime;uniform mat4 inv,sunMat;uniform vec3 eye,sunCol,skyCol,lampAt,lampTo,lampCol;uniform vec2 clip;uniform float time,thick,haze;${sunCode}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){float z=texture2D(dep,v).r;vec4 h=inv*vec4(v*2.-1.,z*2.-1.,1.);vec3 to=h.xyz/h.w-eye;float len=length(to);vec3 d=to/len;float far=min(len,150.),lin=clip.x*clip.y/(clip.y-z*(clip.y-clip.x)),sum=0.,ds=far/${steps}.;
   if(sunCol.r>.001)for(int i=0;i<${steps};i++){float t=(float(i)+ign(gl_FragCoord.xy+float(i)*0.))*ds;vec3 p=eye+d*t;float m=throughWindow(p);
    if(m>.004){vec4 s=sunMat*vec4(p,1.);if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)m*=step(s.z-.0015,unpackRGBAToDepth(texture2D(sunMap,s.xy)));
     // Dust drifts in slow sheets, so a beam is never even.
     m*=.45+1.1*texture2D(grime,p.xy*.011+vec2(time*.0016,p.z*.006-time*.001)).r;sum+=m;}}
   float c=dot(d,sunDir),g=.62,ph=.3+.13*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);
   vec3 col=sunCol*sum*ds*thick*ph;
   // The cone under the lamp.
   if(lampCol.r>.001){vec3 ax=normalize(lampTo-lampAt),o=eye-lampAt;float tc=clamp(dot(lampAt+ax*5.-eye,d),0.,far),lo=max(0.,tc-9.),hi=min(far,tc+9.),a=0.;for(int i=0;i<12;i++){float t=mix(lo,hi,(float(i)+ign(gl_FragCoord.xy+7.))/12.);vec3 p=eye+d*t-lampAt;float r=length(p),k=dot(p,ax)/r;a+=smoothstep(.86,.94,k)/(1.+r*r*.35)*smoothstep(0.,.6,r);}col+=lampCol*a*max(0.,hi-lo)/12.;}
   // A thin haze lifts the far end of the room.
   col+=skyCol*haze*.0003*far*(.4+.6*smoothstep(-52.,20.,-eye.z));
   gl_FragColor=vec4(col,lin);}`);
 const blur=flat({image:{value:null},way:{value:new T.Vector2()}},`varying vec2 v;uniform sampler2D image;uniform vec2 way;void main(){vec4 c=texture2D(image,v);vec3 s=c.rgb;float w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec4 q=texture2D(image,v+way*float(i));float k=exp(-float(i*i)*.11)*exp(-abs(q.a-c.a)/c.a*14.);s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/w,c.a);}`);
 const stage=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1),full=new T.Mesh(new T.PlaneGeometry(2,2),march);full.frustumCulled=false;stage.add(full);
 L.airTex.value=airA.texture;
 // Specks close to the lens and across the room. Out of focus they turn to discs.
 const count=ctx.small?500:1500,sp=new Float32Array(count*3),sr=new Float32Array(count);for(let i=0;i<count;i++){sp.set([rnd(),rnd(),rnd()],i*3);sr[i]=rnd()}const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(sp,3));dg.setAttribute('r',new T.BufferAttribute(sr,1));
 const du={time:room.clock,sunDir:L.sunDir,sunCol:L.sunCol,panes:L.panes,focus:{value:14},high:{value:720},centre:{value:new T.Vector3(3,17,-12)},span:{value:new T.Vector3(56,26,44)},stir:{value:0}};
 const motes=new T.Points(dg,new T.ShaderMaterial({uniforms:du,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  vertexShader:/* glsl */`attribute float r;uniform float time,focus,high,stir;uniform vec3 centre,span,sunCol;varying vec3 c;${sunCode}
   void main(){vec3 p=position;float t=time*(.05+.05*r);p+=vec3(sin(t+r*40.)*.02+t*.02*(r-.5),-t*.012*(.4+r),cos(t*.8+r*70.)*.02+t*.011);p.x+=stir*.03*sin(time*3.+r*50.);p=fract(p);vec3 w=centre+(p-.5)*span;
   vec4 mv=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;vec3 dir=normalize(w-cameraPosition);
   float m=throughWindow(w),ph=.25+3.2*pow(max(0.,dot(dir,sunDir)),6.),edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y))*12.;
   float coc=min(.012,abs(d-focus)/d*.03)*high,px=(.012+.02*r*r)*high/d*1.6,s=max(1.3,px+coc);gl_PointSize=s;c=sunCol*m*ph*(px*px+.5)/(s*s)*.42*clamp(edge,0.,1.)*smoothstep(1.5,4.,d);if(m<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(1.-smoothstep(.72,1.,d)),0.);}'}));motes.frustumCulled=false;motes.renderOrder=91;sc.add(motes);
 // Before the picture itself: depth, then the air at half size.
 const plain=new T.MeshBasicMaterial({colorWrite:false}),size=new T.Vector2();let nested=false;const skip=[motes];
 sc.onBeforeRender=(rend,s,cam)=>{
  if(nested)return;nested=true;const back=rend.getRenderTarget();if(back)size.set(back.width,back.height);else rend.getDrawingBufferSize(size);const w=size.x,h=size.y;
  if(depthRT.width!==w||depthRT.height!==h){depthRT.setSize(w,h);const a=Math.max(2,Math.round(w*small2)),b=Math.max(2,Math.round(h*small2));airA.setSize(a,b);airB.setSize(a,b);L.airPx.value.set(1/w,1/h,1/a,1/b)}
  const seen=skip.map(o=>o.visible);skip.forEach(o=>o.visible=false);shop.visible=glass.visible=false;rough.visible=true;for(const m of rough.children)m.visible=P[m.name]?P[m.name].visible:true;sc.overrideMaterial=plain;rend.setRenderTarget(depthRT);rend.render(sc,cam);sc.overrideMaterial=null;skip.forEach((o,i)=>o.visible=seen[i]);shop.visible=glass.visible=true;rough.visible=false;
  cu.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);cu.eye.value.setFromMatrixPosition(cam.matrixWorld);cu.clip.value.set(cam.near,cam.far);cu.sunMap.value=sun.shadow.map?.texture;cu.sunMat.value.copy(sun.shadow.matrix);cu.lampTo.value.copy(D.at);
  full.material=march;rend.setRenderTarget(airA);rend.render(stage,flatCam);full.material=blur;for(let i=0;i<(ctx.small?1:2);i++){blur.uniforms.image.value=airA.texture;blur.uniforms.way.value.set((i?1:2)/airA.width,0);rend.setRenderTarget(airB);rend.render(stage,flatCam);blur.uniforms.image.value=airB.texture;blur.uniforms.way.value.set(0,(i?1:2)/airA.height);rend.setRenderTarget(airA);rend.render(stage,flatCam)}
  du.high.value=h;rend.shadowMap.autoUpdate=false;rend.setRenderTarget(back);nested=false
 };
 sc.onAfterRender=rend=>{if(!nested)rend.shadowMap.autoUpdate=true};

 // The hour -----------------------------------------------------------------
 const S={exposure:1,hour:8,sun:0,night:0,cell:0,lampsOn:0};
 function hour(c,{lamps=0,cell=0,boost=1,warm=0}={}){
  // After dark the moon takes the sun's place: the same path, cold and weak.
  const h=light(c),night=clamp((-2-h.el)/4,0,1),moon=night>0?9.1+((c+12)%24-6)/12*4.6:0,cc=night>0?moon:c,d=sunDir(cc);S.hour=c;S.night=night;L.sunDir.value.set(...d);S.sun=h.sun;
  const red=Math.max(h.red,warm);L.sunCol.value.set(1,lerp(.88,.42,red),lerp(.72,.12,red)).multiplyScalar(17*h.sun*boost);if(night)L.sunCol.value.set(.4,.62,1).multiplyScalar(.75*night);
  const blue=clamp(h.dusk*1.5+night,0,1),up=Math.min(1,h.sky);L.skyCol.value.set(lerp(.86,.26,blue),lerp(.95,.44,blue),lerp(1.08,1,blue)).multiplyScalar(lerp(.12,1.9,up)+.3*h.dusk*(1-h.sun));
  gu.zenith.value.set(lerp(.5,.13,blue),lerp(.72,.27,blue),lerp(1.05,.72,blue)).multiplyScalar(lerp(.045,.75,up));gu.rim.value.set(lerp(1.35,1.5,blue*red*(1-night)),lerp(1.3,.72,blue*red*(1-night)),lerp(1.22,.42,blue*red*(1-night))).multiplyScalar(lerp(.05,.95,up));if(night)gu.rim.value.lerp(v.set(.03,.05,.1),night);gu.glowOn.value=1-clamp(h.sky*3,0,1);
  // Which of the five baked suns is nearest, and how to share between two.
  const w=[0,0,0,0,0];if(cc<=suns[0])w[0]=1;else if(cc>=suns[4])w[4]=1;else{let i=0;while(cc>suns[i+1])i++;const k=(cc-suns[i])/(suns[i+1]-suns[i]);w[i]=1-k;w[i+1]=k}L.wa.value.set(w[0],w[1],w[2]);L.wb.value.set(w[3],w[4]);
  S.lampsOn+=(lamps-S.lampsOn)*1;L.roomCol.value.set(1,.86,.66).multiplyScalar(.8*S.lampsOn);S.cell=cell;L.cellCol.value.set(.86,.97,1).multiplyScalar(3.4*cell);
  mats('bulb').color.setRGB(9*S.lampsOn+.02,7.2*S.lampsOn+.02,4.6*S.lampsOn+.02);mats('glow').color.setRGB(9*cell+.01,10*cell+.01,10.5*cell+.01);inside.intensity=260*cell;
  const v2=v.set(...d);for(const s of [sun,near]){const at=s===near?focus:s.target.position;if(s===near)s.target.position.copy(at);s.position.copy(at).addScaledVector(v2.y<.02?v.set(d[0],.02,d[2]).normalize():v2,110);s.updateMatrixWorld();s.target.updateMatrixWorld()}
  sun.color.setRGB(L.sunCol.value.x,L.sunCol.value.y,L.sunCol.value.z);sun.castShadow=near.castShadow=true;
  // The eye opens at night. Not all the way: night should look like night.
  const seen=clamp(.1+.9*Math.max(h.sky*.6,h.sun),0,1);S.exposure=lerp(2.3,.95,Math.pow(seen,.6))*(1-.4*h.red*h.sun)
 }
 // Shadows cost a second look at the whole room, so the coarse one is only
 // drawn again when the sun has moved or every few frames.
 const every={room:3,near:1,lamp:1},was=new T.Vector3();let frame=0;
 function update(dt,time){
  frame++;const moved=was.distanceToSquared(L.sunDir.value)>1e-7;if(moved)was.copy(L.sunDir.value);if(frame<4||moved&&frame%2===0||frame%every.room===0)sun.shadow.needsUpdate=true;if(frame<4||(moved||frame%every.near===0)&&L.sunCol.value.x>.002)near.shadow.needsUpdate=true;if(frame<4||frame%every.lamp===0&&D.now>.004)lamp.shadow.needsUpdate=true;
  gu.time.value=time;D.now+=((D.on?1:0)-D.now)*Math.min(1,dt*(D.on?5:7));D.aim.lerp(D.at,Math.min(1,dt*3.2));headG.position.copy(D.head);v.copy(D.aim).sub(D.head).normalize();q.setFromUnitVectors(yAxis,v.negate());headG.quaternion.copy(q);
  lamp.position.copy(D.head);lamp.target.position.copy(D.aim);lamp.angle=D.cone;lamp.intensity=D.power*D.now;lamp.visible=D.now>.004;cu.lampTo.value.copy(D.aim);cu.lampCol.value.set(1,.62,.3).multiplyScalar(.1*D.now*cu.cone);L.deskCol.value.set(1,.7,.4).multiplyScalar(D.now*D.power*.0016);
  mats('bulbWarm').color.setRGB(26*D.now+.12,15*D.now+.1,6.5*D.now+.07);du.focus.value=ctx.eye.now.focus||14
 }
 function enter(){room.boxed.value=1;room.boxLo.value.set(-80,0,-54);room.boxHi.value.set(80,53,44);room.probe.value.set(2,11.2,0)}
 return {scene:sc,shop,glass,rough,copy,skip,inside,parts:P,loose:loose.parts,mats,lit,piece,dressed,hour,update,enter,S,D,L,every,focus,headG,setLamp,get lampX(){return lampX},sun,near,lamp,du,cu,bench,env}
}
function exitSign(){const c=document.createElement('canvas');c.width=300;c.height=130;const g=c.getContext('2d');g.fillStyle='#0a7a44';g.fillRect(0,0,300,130);g.fillStyle='#eafff2';g.font='800 84px Manrope,Arial';g.textAlign='center';g.fillText('EXIT',150,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({color:0xffffff});m.userData.sign=t;m.color.setRGB(.05,.62,.27);return m}
// What a shiny thing on the bench sees, with one light in each colour channel.
const around=new Map();
function surround(rend,name){if(!around.has(name))around.set(name,(async()=>{const im=(await picture(name,false)).image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data,n=c.width*c.height,o=new Float32Array(n*4);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const a=(y*c.width+x)*4,b=((c.height-1-y)*c.width+x)*4;for(let k=0;k<3;k++){const q=d[a+k]/255;o[b+k]=q*q*4}o[b+3]=1}
  const t=new T.DataTexture(o,c.width,c.height,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const p=new T.PMREMGenerator(rend),e=p.fromEquirectangular(t).texture;p.dispose();t.dispose();return e})());return around.get(name)}
