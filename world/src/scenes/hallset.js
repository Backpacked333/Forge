import * as T from 'three';
import {surface,dress,room} from '../engine/surfaces.js';
import {model,picture} from '../engine/load.js';
import {tone} from './night-cell.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
// The great hall, shared by "Sell the part" and "A factory that makes factories".
// One unit is one metre, x runs down the hall, the loading door is in the -z wall.
//
// Its light is baked in three groups: daylight, the lamps by the door, and the
// lamps over the bays. The page mixes them, so every bay has its own switch, day
// can pass, and anything that moves stands in the light of the floor under it.
export const hall={x0:-20,x1:64,w:14,door:[-12.7,-8.1,4.6],eave:10.3},bayX=[12,26.6,41.2,55.8],bayZ=6.85;
// Bays 0 to 3 stand on the door side, 4 to 7 across the aisle, facing them.
export const bays=Array.from({length:8},(_,i)=>({x:bayX[i%4]+(i<4?0:-.8),z:i<4?-bayZ:bayZ,turn:i<4?0:Math.PI}));
const TOP=6,at=new URL('assets/',document.baseURI).href;
const U={wallDim:{value:1},dayTint:{value:new T.Color(1,1,1)},lampTint:{value:new T.Color(1,.9,.76)},bankA:{value:1},bayOn:{value:new Float32Array(8)},floorLight:{value:null},hallTile:{value:null},hallWear:{value:null},mirror:{value:null},mirrorOn:{value:0},mirrorAt:{value:new T.Matrix4()},screenSize:{value:new T.Vector2(1,1)},bayPaint:{value:null},pool:{value:new T.Vector4(0,0,3,0)},poolCol:{value:new T.Color(1,.72,.42)},shine:{value:0}};
const f2=n=>n.toFixed(2);
// How much a point owes to each bay's lamps. The shares always add up to one.
const mix=/* glsl */`
uniform vec3 dayTint,lampTint;uniform float bankA,wallDim,bayOn[8];
float bayLit(vec3 p){float a=0.,b=1e-6;for(int i=0;i<4;i++){float d=(p.x-(${f2(bayX[0])}+float(i)*${f2(bayX[1]-bayX[0])}))/9.,k=exp(-d*d),s=1./(1.+exp(-p.z*.55));a+=k*(bayOn[i]*(1.-s)+bayOn[i+4]*s);b+=k;}return a/b;}
vec3 mixLight(vec3 r,vec3 p){r*=r*${(TOP*Math.PI).toFixed(3)};return r.r*dayTint+(r.g*bankA+r.b*bayLit(p))*lampTint;}`;
const dirPart=T.ShaderChunk.lights_fragment_begin.replace(/\r/g,''),cutAt=dirPart.indexOf('NUM_DIR_LIGHTS > 0'),begin=dirPart.slice(0,cutAt)+dirPart.slice(cutAt).replace('RE_Direct( directLight','if(UNROLLED_LOOP_INDEX==0)HALL_ROOF else if(vSpot.x<-13.2||vSpot.x>-3.||vSpot.z>-1.5)directLight.color=vec3(0.);RE_Direct( directLight');
if(cutAt<0||!begin.includes('HALL_ROOF'))throw Error('Light code has moved in this version of three');
// Puts a surface in the hall's light. baked: it has a light map of its own.
export function lit(src,{baked=false,vertexHead='',vertex='',fragmentHead='',top='',key=''}={}){
 const m=src.clone(),was=src.onBeforeCompile,old=src.customProgramCacheKey;m.name=src.name;
 m.onBeforeCompile=(s,r)=>{was(s,r);Object.assign(s.uniforms,U);
  if(vertexHead)s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vertexHead);if(vertex)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex);
  let f=s.fragmentShader.replace('void main() {','void main() {\n'+top).replace('#include <common>','#include <common>\nuniform sampler2D floorLight;'+fragmentHead+mix+`
   #define HALL_ROOF {${baked?'roofShade=mix(.45,1.,directLight.color.r);directLight.color=vec3(0.);':'directLight.color*=under*.68;'}}`)
   .replace('#include <lights_fragment_begin>',`float roofShade=1.;vec3 under=mixLight(textureLod(floorLight,vec2((vSpot.x+20.)/84.,(vSpot.z+14.)/28.),2.).rgb,vSpot);\n`+begin);
  if(baked)f=f.replace('vec3 baked=texture2D(lightMap,vLightMapUv).rgb;baked*=baked*lightTop*lightMapIntensity;irradiance+=baked;','vec3 baked=mixLight(texture2D(lightMap,vLightMapUv).rgb,vSpot)*roofShade*lightMapIntensity'+(key==='floor'?'':'*wallDim')+';irradiance+=baked;').replace('float lit=clamp(dot(baked,vec3(.5)),0.,1.);','float lit=clamp(dot(baked,vec3(.4)),0.,1.);');
  else f=f.replace('float lit=1.;','vec3 toUp=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float upness=dot(geometryNormal,toUp)*.5+.5;vec3 soft=under*mix(.24,.46,upness);irradiance+=soft;float lit=clamp(dot(under,vec3(.4)),0.,1.);').replace('iblIrradiance+=getIBLIrradiance(geometryNormal);','');
  s.fragmentShader=f.replace('#include <opaque_fragment>','if(!(dot(outgoingLight,vec3(1.))<1e4))outgoingLight=vec3(0.);\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'hall'+baked+key+old.call(src);return m
}
// Paint, sheet and pipe that only a building has. [colour, metal, roughness, wear]
const own={steelwork:[0x7f878b,0,.5,{wear:.35,tint:.16,scale:.7}],zinc:[0x9a9fa1,.7,.46,{wear:.4,tint:.2,scale:1.4}],orange:[0xb9500f,0,.45,{wear:.35,tint:.15,scale:2}],bluebin:[0x1f4c92,0,.4,{wear:.25,scale:3}],pipeblue:[0x2c6ca6,0,.4,{wear:.3,tint:.1,scale:2}],pipered:[0x9c2016,0,.42,{wear:.3,tint:.12,scale:2}],cableblue:[0x23508a,0,.5,{scale:3}],hivis:[0xc9dc16,0,.8,{tint:.12,bump:.3,scale:8}],
 sheet:[0xb9bdbb,.12,.5,{wear:.3,tint:.1,scale:.35,key:'sheet',fragment:`{vec3 a=abs(vOwnN);float u=a.x>.7?vSpot.z:vSpot.x,q=u/.25,t=fract(q),w=fwidth(q);
   // Pressed ribs, 25 cm apart: a side that faces one way, a flat, a side that faces the other.
   float up=smoothstep(.08,.08+w+.001,t)*(1.-smoothstep(.2,.2+w,t)),dn=smoothstep(.52,.52+w+.001,t)*(1.-smoothstep(.64,.64+w,t)),low=1.-smoothstep(.08,.2,t)+smoothstep(.52,.64,t),see=1.-smoothstep(.2,.7,w);
   vec3 axis=(viewMatrix*vec4(a.x>.7?vec3(0.,0.,1.):vec3(1.,0.,0.),0.)).xyz;normal=normalize(normal+axis*(dn-up)*.9*see);
   diffuseColor.rgb*=1.-see*(low*.14+up*.2-dn*.08);
   // Sheets lap every metre and are fixed with screws.
   float lap=abs(fract(u+.03)-.5);diffuseColor.rgb*=1.-.25*see*(1.-smoothstep(.488,.5,1.-lap-.0));}`}],
 precast:[0x8d8a82,0,.86,{tint:.12,wear:.2,scale:.5,key:'precast',fragmentHead:'uniform sampler2D hallTile;',fragment:`{vec3 a=abs(vOwnN);vec2 q=a.y>.7?vSpot.xz:a.x>.7?vSpot.zy:vSpot.xy;vec3 t=texture2D(hallTile,q*.4).rgb;diffuseColor.rgb*=.72+.6*t.r;diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.5,vSpot.y+.12*t.g));}`}]};
const made=new Map();
export function hallSurface(name,baked=false){
 const n=name.split('.')[0],k=n+baked;if(made.has(k))return made.get(k);let s;
 if(own[n]){const [color,metalness,roughness,o]=own[n];s=new T.MeshStandardMaterial({color,metalness,roughness});s.name=n;if(o.fragmentHead)o.uniforms={hallTile:U.hallTile};dress(s,o)}
 else s=surface(name);
 const m=lit(s,{baked});m.name=n;made.set(k,m);return m
}
export const hallDress=(root,cast=true)=>{root.traverse(o=>{if(!o.isMesh)return;const one=m=>/^(lamp|day|screen|glass)/.test(m.name)?glowOf(m.name.split('.')[0]):hallSurface(m.name);o.material=Array.isArray(o.material)?o.material.map(one):one(o.material);o.castShadow=cast&&!o.material.isShaderMaterial;o.receiveShadow=true});return root};
// Things that shine. The strength is set by the scene.
const spotV='varying vec3 vSpot;varying vec2 vUv2;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;vSpot=p.xyz;vUv2=uv;gl_Position=projectionMatrix*viewMatrix*p;}';
const glow=(fragment,u={})=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,grime:room.grime,...u},vertexShader:spotV,fragmentShader:'varying vec3 vSpot;varying vec2 vUv2;uniform sampler2D grime,hallTile;'+mix+fragment});
const glows=new Map();
export function glowOf(n){if(glows.has(n))return glows.get(n);
 const m=n==='skylight'?glow('void main(){vec3 t=texture2D(hallTile,vSpot.xz*.23).rgb;float d=.7+.5*t.g-.12*smoothstep(.35,.7,texture2D(grime,vSpot.xz*vec2(.9,.06)).g);gl_FragColor=vec4(dayTint*2.7*d,1.);}')
  :n==='lampA'?glow('void main(){gl_FragColor=vec4(lampTint*(.03+bankA*26.),1.);}')
  :n==='lampB'?glow('void main(){float s=step(0.,vSpot.z),k=floor(clamp((vSpot.x-4.7)/14.6,0.,3.99));float on=bayOn[int(k+s*4.)];gl_FragColor=vec4(lampTint*(.03+on*26.),1.);}')
  :n==='exit'?glow('void main(){gl_FragColor=vec4(.05,1.6,.35,1.);}')
  :n==='glass'?surface('screen'):n==='screen'?surface('screen'):surface(n);
 glows.set(n,m);return m}

const quad=(()=>{const c=new T.OrthographicCamera(-1,1,1,-1,0,1),s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;s.add(q);return (r,m,t)=>{const was=r.getRenderTarget(),am=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;q.material=m;r.setRenderTarget(t);r.render(s,c);r.setRenderTarget(was);r.shadowMap.autoUpdate=am}})();
const flat='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

// Three grey pictures become the three channels of one, once for the walls and once
// for the floor. Both scenes read the same two, so the last one out clears them.
let kept=null,users=0;
const lights=R=>{users++;return kept||=(async()=>{const one=n=>new T.TextureLoader().loadAsync(at+n).then(t=>{t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.colorSpace=T.NoColorSpace;return t}),[l0,l1,l2,hdr]=await Promise.all([one('hall-light-0.webp'),one('hall-light-1.webp'),one('hall-light-2.webp'),new RGBELoader().loadAsync(at+'hall.hdr')]);
 const pack=(w,h,u1,y0,y1)=>{const t=new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});t.texture.anisotropy=8;const m=new T.ShaderMaterial({uniforms:{a:{value:l0},b:{value:l1},c:{value:l2},y:{value:new T.Vector3(u1,y0,y1)}},vertexShader:flat,fragmentShader:'varying vec2 v;uniform sampler2D a,b,c;uniform vec3 y;void main(){vec2 q=vec2(v.x*y.x,mix(y.y,y.z,v.y));gl_FragColor=vec4(texture2D(a,q).r,texture2D(b,q).r,texture2D(c,q).r,1.);}',depthTest:false});quad(R,m,t);m.dispose();return t};
 const H=l0.image.height,S=l0.image.width,wallL=pack(S,H,1,0,1),floorL=pack(S*.75,H-S,.75-.5/S,(S+.5)/H,(H-.5)/H);for(const t of [l0,l1,l2])t.dispose();wallL.texture.channel=1;U.floorLight.value=floorL.texture;return {wallL,floorL,hdr}})()};
const lightsOut=()=>{if(--users>0||!kept)return;const k=kept;kept=null;k.then(o=>{o.wallL.dispose();o.floorL.dispose();o.hdr.dispose()})};
export async function makeHall(ctx,{lineOn=true}={}){
 const R=ctx.rend,{wallL,floorL,hdr}=await lights(R),[g,tile,wear,yard]=await Promise.all([model('hall.glb'),picture('hall-tile.webp',false),picture('hall-wear.webp',false),picture('hall-yard.webp')]);
 U.hallTile.value=tile;U.hallWear.value=wear;wear.wrapS=wear.wrapT=T.ClampToEdgeWrapping;wear.flipY=true;
 // Surroundings: the same three groups, mixed again whenever a switch changes.
 const ring=new T.WebGLRenderTarget(1024,512,{type:T.HalfFloatType,depthBuffer:false});ring.texture.mapping=T.EquirectangularReflectionMapping;
 const ringM=new T.ShaderMaterial({uniforms:{...U,src:{value:hdr},lo:room.boxLo,hi:room.boxHi,probe:room.probe},vertexShader:flat,depthTest:false,fragmentShader:'varying vec2 v;uniform sampler2D src;uniform vec3 lo,hi,probe;'+mix+'void main(){float t=(v.x-.5)*6.2831853,p=(v.y-.5)*3.14159265;vec3 d=vec3(cos(t)*cos(p),sin(p),sin(t)*cos(p)),a=(hi-probe)/d,b=(lo-probe)/d,f=max(a,b);vec3 at=probe+d*min(min(f.x,f.y),f.z);vec3 r=texture2D(src,v).rgb;gl_FragColor=vec4(r.r*dayTint+(r.g*bankA+r.b*bayLit(at))*lampTint,1.);}'});
 const pm=new T.PMREMGenerator(R);let env=null;
 const scene=new T.Scene();scene.background=new T.Color(0x020304);
 function reflect(){room.boxLo.value.set(hall.x0,0,-hall.w);room.boxHi.value.set(hall.x1,hall.eave,hall.w);room.probe.value.set(8,2.6,0);quad(R,ringM,ring);env=pm.fromEquirectangular(ring.texture,env);scene.environment=env.texture}
 // Walls, roof and steel ----------------------------------------------------
 const shell=new T.Group();for(const n of ['hall','station']){const o=g.parts[n].clone(true);g.parts[n].updateWorldMatrix(true,false);o.applyMatrix4(new T.Matrix4());shell.add(o)}scene.add(shell);const glowing=/^(skylight|lampA|lampB|exit)/;
 shell.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(glowing.test(n))o.material=glowOf(n.split('.')[0]);else{o.material=hallSurface(n,true);o.material.lightMap=wallL.texture;o.material.lightMapIntensity=1}o.castShadow=false;o.receiveShadow=true});
 // Floor: ground concrete, sawn joints, worn paint, tyre marks, and a soft mirror.
 const fm=new T.MeshStandardMaterial({color:0x8a8780,roughness:.5,metalness:0});fm.lightMap=floorL.texture;
 dress(fm,{key:'hallfloor',tint:.05,wear:.1,scale:.4,uniforms:{hallTile:U.hallTile,hallWear:U.hallWear,mirror:U.mirror,mirrorOn:U.mirrorOn,mirrorAt:U.mirrorAt,screenSize:U.screenSize,bayPaint:U.bayPaint,pool:U.pool,poolCol:U.poolCol,shine:U.shine},fragmentHead:'uniform sampler2D hallTile,hallWear,mirror,bayPaint;uniform vec4 pool;uniform vec3 poolCol;uniform float shine;uniform float mirrorOn;uniform mat4 mirrorAt;uniform vec2 screenSize;float gloss=0.;',
  fragment:`{vec2 q=vSpot.xz;vec3 a=texture2D(hallTile,q*.31).rgb,b=texture2D(hallTile,q.yx*.083+.37).rgb,c=texture2D(hallTile,q*1.7).rgb,w=texture2D(hallWear,vec2((q.x+20.)/84.,(14.-q.y)/28.)).rgb;
   float n=a.r*.6+b.r*.4,scr=a.g;diffuseColor.rgb*=.62+.5*n+.28*(b.g-.5)+.12*(c.r-.5);
   vec3 tone=mix(vec3(1.),vec3(.95,.985,1.03),b.b);diffuseColor.rgb*=tone;
   roughnessFactor=mix(.52,.3,w.b)+.26*(.5-scr)+.16*(a.b-.5)+.12*(c.b-.5);
   // Joints are sawn every six metres and filled.
   vec2 j=abs(fract((q-vec2(-20.,-2.))/6.+.5)-.5)*6.,fw=fwidth(q)+1e-5;float jt=max(1.-smoothstep(.004,.004+fw.x*1.2,j.x),1.-smoothstep(.004,.004+fw.y*1.2,j.y));jt*=min(1.,.012/max(fw.x,fw.y)+.25);
   float chip=max(1.-smoothstep(.0,.03+.05*scr,j.x),1.-smoothstep(.0,.03+.05*scr,j.y))*smoothstep(.62,.8,b.r);diffuseColor.rgb*=1.-.75*jt-.3*chip;
   // Paint: a walkway each side of the aisle, a box round each bay, worn where wheels cross.
   vec4 pt=texture2D(bayPaint,vec2((q.x+20.)/84.,(14.-q.y)/28.));float worn=smoothstep(.26,.5,a.r*.5+b.g*.35+.2-.35*w.b-.3*w.r+.1*c.g);float on=pt.a*worn;diffuseColor.rgb=mix(diffuseColor.rgb,pt.rgb/max(pt.a,.01)*(.8+.3*a.r),on*.92);roughnessFactor=mix(roughnessFactor,.42,on);
   float tyre=w.r*(.55+.9*(1.-a.g))*(.7+.6*c.g);diffuseColor.rgb*=1.-.72*clamp(tyre,0.,1.);roughnessFactor+=.12*tyre;
   float wet=smoothstep(.3,.8,w.g*(.6+.7*b.g));diffuseColor.rgb*=1.-.4*wet;roughnessFactor=clamp(roughnessFactor-.1*wet,.16,.95);
   gloss=1.-smoothstep(.2,.75,roughnessFactor);}`});
 const floorM=lit(fm,{baked:true,key:'floor'}),wasF=floorM.onBeforeCompile;floorM.lightMap=floorL.texture;
 floorM.onBeforeCompile=(s,r)=>{wasF(s,r);
  // What stands on the floor is drawn a second time, upside down and small, and laid into the shine.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`if(pool.w>0.){vec2 q=vSpot.xz-pool.xy;outgoingLight+=diffuseColor.rgb*poolCol*pool.w*exp(-dot(q,q)/(pool.z*pool.z))*smoothstep(.45,1.,roofShade);}
   if(mirrorOn>0.){vec4 mp=mirrorAt*vec4(vSpot,1.);vec2 mu=mp.xy/mp.w*.5+.5;vec3 tw=texture2D(hallTile,vSpot.xz*.9).rgb-.5;mu+=tw.xy*.012;float dist=length(cameraPosition-vSpot),lod=mix(3.6,1.2,gloss);vec4 mc=textureLod(mirror,mu,lod)*.6+textureLod(mirror,mu+vec2(0.,.012),lod+1.)*.4;
   float fr=.04+.96*pow(1.-clamp(dot(normalize(cameraPosition-vSpot),vec3(0.,1.,0.)),0.,1.),5.);float k=clamp(fr*(.35+1.1*gloss)*1.6*(1.+shine),0.,.8);outgoingLight=mix(outgoingLight,outgoingLight*(1.-mc.a*min(1.,k*2.2))+mc.rgb*k,mirrorOn);}
   #include <opaque_fragment>`).replace('uniform vec2 screenSize;','uniform vec2 screenSize;')};
 const floor=new T.Mesh(new T.PlaneGeometry(84,28).rotateX(-Math.PI/2),floorM);{const p=floor.geometry.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)+42)/84;uv[i*2+1]=(p.getZ(i)+14)/28}floor.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));floorL.texture.channel=0}
 floor.position.x=22;floor.receiveShadow=true;scene.add(floor);
 // Lines on the floor, drawn once.
 {const c=document.createElement('canvas');c.width=4096;c.height=1366;const k=4096/84,X=x=>(x+20)*k,Y=z=>(z+14)*k,q=c.getContext('2d');q.strokeStyle='#d99a1c';q.lineWidth=.1*k;
  for(const z of [-3.9,3.9]){q.beginPath();q.moveTo(X(-16),Y(z));q.lineTo(X(63),Y(z));q.stroke()}
  bays.forEach((b,i)=>{q.strokeStyle='#e8e6dd';q.lineWidth=.1*k;const s=i<4?1:-1,x=b.x+(i<4?-.4:.4);q.strokeRect(X(x-7.2),Y(b.z+(i<4?-4.1:-2.6)),14.4*k,6.7*k);q.save();q.translate(X(x-5.9*1),Y(b.z+s*3.35));if(i>3)q.rotate(Math.PI);q.fillStyle='#e8e6dd';q.font=`700 ${1.1*k}px Manrope,Arial`;q.textAlign=i<4?'left':'right';q.textBaseline='middle';q.restore()});
  q.fillStyle='#d99a1c';for(let i=0;i<9;i++){q.beginPath();const x=-12.9+i*.6;q.moveTo(X(x),Y(-13.4));q.lineTo(X(x+.3),Y(-13.4));q.lineTo(X(x),Y(-12.6));q.lineTo(X(x-.3),Y(-12.6));q.fill()}
  q.strokeStyle='#d99a1c';q.strokeRect(X(-3.3),Y(-12.2),6,5.2*0+.01);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.premultiplyAlpha=true;U.bayPaint.value=t}
 // The yard, seen through the open door: a photograph, washed out by the sun.
 const yardM=new T.ShaderMaterial({uniforms:{...U,map:{value:yard}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D map;uniform vec3 dayTint;void main(){gl_FragColor=vec4(pow(texture2D(map,v).rgb,vec3(1.1))*dayTint*5.2,1.);}'}),yardP=new T.Mesh(new T.PlaneGeometry(26,16),yardM);yardP.position.set(-5.5,5.4,-32);scene.add(yardP);
 const apron=new T.Mesh(new T.PlaneGeometry(40,18).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{...U},vertexShader:spotV,fragmentShader:'varying vec3 vSpot;varying vec2 vUv2;uniform vec3 dayTint;uniform sampler2D hallTile;void main(){vec3 t=texture2D(hallTile,vSpot.xz*.3).rgb;gl_FragColor=vec4(vec3(1.5,1.42,1.28)*dayTint*(.6+.7*t.r),1.);}'}));apron.position.set(-8,-.05,-23.1);scene.add(apron);
 // Light that throws shadows: straight down from the roof, and the low sun through the door.
 const roof=new T.DirectionalLight(0xffffff,1);roof.castShadow=true;roof.shadow.mapSize.setScalar(ctx.small?1024:2048);roof.shadow.radius=7;roof.shadow.bias=-.0012;roof.shadow.normalBias=.03;
 function cover(x,z,w,d){roof.target.position.set(x,0,z);roof.position.set(x+1.6,16,z+2.4);const c=roof.shadow.camera;c.left=-w/2;c.right=w/2;c.top=d/2;c.bottom=-d/2;c.near=5;c.far=19;c.updateProjectionMatrix()}cover(4,0,44,24);scene.add(roof,roof.target);
 const sun=new T.DirectionalLight(0xffd9ae,0);sun.castShadow=true;sun.shadow.mapSize.setScalar(ctx.small?1024:2048);sun.shadow.radius=2.4;sun.shadow.bias=-.0008;sun.shadow.normalBias=.025;{const d=new T.Vector3(.34,-.42,1).normalize();sun.target.position.set(-8,1.5,-6);sun.position.copy(sun.target.position).addScaledVector(d,-24);const c=sun.shadow.camera;c.left=-9;c.right=9;c.top=7;c.bottom=-6;c.near=4;c.far=44}scene.add(sun,sun.target);
 // The wall the sun can't get through, drawn only into the sun's shadow.
 {const s=new T.Shape();s.moveTo(-40,-1);s.lineTo(40,-1);s.lineTo(40,24);s.lineTo(-40,24);const [a,b,h]=hall.door,k=new T.Path();k.moveTo(a,0);k.lineTo(a,h);k.lineTo(b,h);k.lineTo(b,0);s.holes.push(k);const w=new T.Mesh(new T.ShapeGeometry(s),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}));w.position.z=-14.05;w.castShadow=true;w.layers.set(0);w.renderOrder=-1;scene.add(w)}
 // Mirror ---------------------------------------------------------------------
 const mir=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),mcam=new T.PerspectiveCamera(),seen=[],clear=new T.Color(0);U.mirror.value=mir.texture;const flip=new T.Matrix4().makeScale(1,-1,1);
 // What is worth a reflection: call reflects(object) for things that stand on the floor.
 const reflects=(...o)=>{for(const x of o)x.traverse(k=>k.layers.enable(2))};
 mcam.layers.set(2);mcam.userData.light=true;let tick=0;
 function mirror(cam){
  if(ctx.small||!seen)return;if(tick++%2)return;
  const w=Math.round(Math.min(720,innerWidth*.5)),h=Math.round(w*innerHeight/innerWidth);if(mir.width!==w||mir.height!==h)mir.setSize(w,h);
  // Same lens, standing under the floor. Turning the picture over keeps the faces the right way round.
  mcam.matrixAutoUpdate=false;mcam.matrixWorldAutoUpdate=false;const m=new T.Matrix4().multiplyMatrices(flip,cam.matrixWorld).multiply(flip);mcam.matrixWorld.copy(m);mcam.matrixWorldInverse.copy(m).invert();mcam.projectionMatrix.copy(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,flip));mcam.projectionMatrix.copy(cam.projectionMatrix);
  // The camera's own up is turned over by flip twice, so only the lens shift changes sign.
  mcam.projectionMatrix.elements[9]*=-1;mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
  U.mirrorAt.value.multiplyMatrices(mcam.projectionMatrix,mcam.matrixWorldInverse);
  const bg=scene.background,auto=R.shadowMap.autoUpdate,was=R.getRenderTarget(),a=R.getClearAlpha(),on=U.mirrorOn.value;scene.background=null;R.getClearColor(clear);R.setClearColor(0,0);R.shadowMap.autoUpdate=false;U.mirrorOn.value=0;R.setRenderTarget(mir);R.clear();R.render(scene,mcam);R.setRenderTarget(was);R.setClearColor(clear,a);R.shadowMap.autoUpdate=auto;scene.background=bg;U.mirrorOn.value=on
 }
 // Switches --------------------------------------------------------------------
 const want={day:1,A:1,bay:new Float32Array(8),tint:new T.Color(.9,.97,1.08)},now={day:-1,A:-1,bay:new Float32Array(8).fill(-1),seen:-9};
 const S0={want,U,reflect};
 function update(dt,cam){
  let moved=0;const go=(o,k,to,rate)=>{const d=to-o[k];if(Math.abs(d)<.002){if(d)o[k]=to;return}o[k]+=Math.sign(d)*Math.min(Math.abs(d),dt*rate);moved=1};
  go(now,'day',want.day,.8);go(now,'A',want.A,3.4);for(let i=0;i<8;i++)go(now.bay,i,want.bay[i],3.4);
  const sum=now.day*3+now.A*5+now.bay.reduce((a,b,i)=>a+b*(7+i),0);
  U.dayTint.value.copy(want.tint).multiplyScalar(Math.max(0,now.day));U.bankA.value=Math.max(0,now.A);for(let i=0;i<8;i++)U.bayOn.value[i]=Math.max(0,now.bay[i]);sun.intensity=Math.max(0,now.day-.12)*S0.sunPower;
  if(Math.abs(sum-now.seen)>.4||!moved&&sum!==now.seen){now.seen=sum;reflect()}
  if(cam)mirror(cam)
 }
 S0.sunPower=26;
 return Object.assign(S0,{scene,shell,floor,roof,sun,cover,reflects,update,now,g,
  snap(){now.day=want.day;now.A=want.A;now.bay.set(want.bay);now.seen=-9;update(0)},
  enter(){room.boxed.value=1;reflect();U.mirrorOn.value=ctx.small?0:1},
  dispose(){lightsOut();ring.dispose();mir.dispose();env?.dispose();pm.dispose()}})
}
// Keep only the triangles inside a box, and set the box's own middle at the origin.
function trim(g,[x0,x1,z0,z1,ox,oz]){const p=g.attributes.position,ix=g.index,out=[];for(let i=0;i<ix.count;i+=3){let ok=true;for(let k=0;k<3;k++){const j=ix.getX(i+k),x=p.getX(j),z=p.getZ(j);if(x<x0||x>x1||z<z0||z>z1)ok=false}if(ok)out.push(ix.getX(i),ix.getX(i+1),ix.getX(i+2))}if(!out.length)return false;g.setIndex(out);g.translate(-ox,0,-oz);return true}
export const oneMill=[-.12,2.06,-4.4,-.55,1,-1.55];
// Melt a whole tree into one mesh: colour, metal and roughness move onto its points.
const extra={cardtape:[0x8d6c43,0,.55],pine:[0xdcb984,0,.72],keymetal:[0xc79a52,1,.27],steelwork:[0x7f878b,0,.5],zinc:[0x9a9fa1,.7,.46],white:[0xd9d9d4,0,.6]};
export function toneOf(n){n=n.split('.')[0];if(extra[n]){const [c,m,r]=extra[n];return {c:new T.Color(c),m,r}}return tone(n)}
export function fuse(root,keep=()=>true){root.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),pos=[],nor=[],col=[],mr=[],ix=[],v=new T.Vector3(),M=new T.Matrix4(),N=new T.Matrix3();let n=0;
 root.traverse(o=>{if(!o.isMesh||!keep(o.material.name))return;const g=o.geometry,P=g.attributes.position,Q=g.attributes.normal,t=toneOf(o.material.name);M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(Q,i).applyMatrix3(N).normalize();nor.push(v.x,v.y,v.z);col.push(t.c.r,t.c.g,t.c.b);mr.push(t.m,t.r)}for(let i=0;i<g.index.count;i++)ix.push(g.index.getX(i)+n);n+=P.count});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('mr',new T.Float32BufferAttribute(mr,2));g.setIndex(ix);return g}
export function fused({key='',wear=.3,scale=3,tint=.14,vertexHead='',vertex='',fragmentHead='',fragment='',uniforms={}}={}){const m=new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.4,vertexColors:true});m.name='fused';dress(m,{wear,tint,scale,key:'fused'+key,uniforms,vertexHead:'attribute vec2 mr;varying vec2 vMr;'+vertexHead,vertex:'#include <begin_vertex>\nvMr=mr;'+vertex,fragmentHead:'varying vec2 vMr;'+fragmentHead,fragment:`roughnessFactor=clamp(roughnessFactor*vMr.y*2.5,.05,1.);metalnessFactor=vMr.x;${fragment}`});return lit(m,{key:'fused'+key})}
// A cell in the distance, many at once. The arm and its carriage slide along the
// rail in the vertex shader: nothing else in the light model stands in that space.
export async function makeCrowd(most=8,{only=null}={}){
 const g=await model('cell-far.glb'),root=new T.Group(),built=new T.InstancedBufferAttribute(new Float32Array(most).fill(1),1),slide=new T.InstancedBufferAttribute(new Float32Array(most*2),2),live=new T.InstancedBufferAttribute(new Float32Array(most),1),meshes=[];slide.setUsage(T.DynamicDrawUsage);live.setUsage(T.DynamicDrawUsage);
 const vertex='if(position.x>1.38&&position.x<2.42&&position.z>-.9&&position.z<.62&&position.y>.29){transformed.x+=slide.x;transformed.y-=.0;}';
 const win=new T.ShaderMaterial({vertexShader:'attribute float live,built;varying float on;varying vec2 v;varying vec3 p;void main(){on=live;v=uv;p=position;if(built<.99)p.y=-50.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);}',
  // A lit window: brighter at the lamps each side, coolant running down it.
  fragmentShader:'varying float on;varying vec3 p;uniform float clock;void main(){float m=floor((p.x+6.8)/3.1),x=fract((p.x+6.8)/3.1)*3.1-1.6,e=smoothstep(.1,.5,abs(x)),run=.5+.5*sin(p.x*61.+sin(p.y*9.+clock*7.+m*2.)*1.4);float k=.55+.75*e+.12*run*step(.9,p.y);gl_FragColor=vec4(mix(vec3(.012,.014,.016),vec3(.86,.95,1.)*k*2.1,on),1.);}',uniforms:{clock:room.clock}});
 g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;const n=o.material.name.split('.')[0],geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);let m;if(only&&!trim(geo,only))return;
  if(/^lampLow/.test(n))m=win;else{m=lit(own[n]?hallSurface(n):surface(n),{vertexHead:'attribute vec2 slide;attribute float built;varying vec2 vRise;',vertex:vertex+'vRise=vec2(position.y+.35*sin(position.x*3.1)*sin(position.z*2.3),built);',fragmentHead:'varying vec2 vRise;',top:'if(vRise.x>vRise.y*4.1-.4)discard;',key:'crowd'});if(n==='oxide'){m.transparent=true;m.depthWrite=false;m.color.set(0x85898b);const b=m.onBeforeCompile,k=m.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{b(s,r);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=clamp(5./length(vViewPosition),.1,1.);\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'wire'+k.call(m)}m.name=n}
  geo.setAttribute('slide',slide);geo.setAttribute('live',live);geo.setAttribute('built',built);const i=new T.InstancedMesh(geo,m,most);i.count=0;i.frustumCulled=false;i.castShadow=m!==win&&!/oxide/.test(n);i.receiveShadow=true;
  if(i.castShadow){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 slide;attribute float built;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex+'if(built<.5)transformed.y=-50.;')};i.customDepthMaterial=d}
  meshes.push(i);root.add(i)});
 const M=new T.Matrix4(),Q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1),P=new T.Vector3();
 return {root,meshes,slide,live,rise(i,k){built.array[i]=k;built.needsUpdate=true},count(n){for(const m of meshes)m.count=n},
  put(i,x,z,turn=0,y=0,s=1){Q.setFromAxisAngle(up,turn);M.compose(P.set(x,y,z),Q,one.set(s,s,s));for(const m of meshes){m.setMatrixAt(i,M);m.instanceMatrix.needsUpdate=true}},
  // on: 0 dark to 1 cutting. at: how far along the rail the arm stands.
  run(i,on,at){live.array[i]=on;live.needsUpdate=true;slide.array[i*2]=at;slide.needsUpdate=true}}
}
