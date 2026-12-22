import * as T from 'three';
import {dress} from '../engine/surfaces.js';
import {mint,amber} from '../engine/forge.js';
import {stretches,open,runs,end,cutMinutes} from '../sim/weeks.js';
// Two things only this place draws: the lane of hours, and the ordinary shop's machines.
// The time itself, laid on the floor: one tile for every hour, a wider joint every
// midnight. A tile lights up when its hour has passed: mint if somebody worked on
// the order in it, amber if nobody did. Hours nobody is at work are a little dimmer.
export const U=.2,W=1.7;                       // metres for an hour, metres across
const STEP=12;                                 // samples an hour, so every 5 minutes
function hours(run,n){
 const a=new Uint8Array(n*4),l=stretches(run),cut=runs[run].find(s=>s.key==='cut'),long=cutMinutes/60/(run==='faster'?2:1);let k=0;
 for(let i=0;i<n;i++){const h=(i+.5)/STEP;while(k<l.length-1&&h>=l[k].to)k++;a[i*4]=run==='forge'||open(h)?255:0;a[i*4+1]=l[k].on&&h<end[run]?255:0;a[i*4+2]=h>=cut.start&&h<cut.start+long?255:0;a[i*4+3]=h<end[run]?255:0}
 const t=new T.DataTexture(a,n,1,T.RGBAFormat,T.UnsignedByteType);t.magFilter=t.minFilter=T.NearestFilter;t.needsUpdate=true;return t
}
export function lane(run,other=null){
 const H=Math.ceil(end[run]),n=H*STEP,L=H*U,u={uA:{value:hours(run,n)},uB:{value:hours(other||run,n)},uMix:{value:0},uNow:{value:0},uHours:{value:H},uMint:{value:new T.Color(mint)},uAmber:{value:new T.Color(amber)},uGlow:{value:1}};
 const m=new T.MeshStandardMaterial({color:0x1d2a31,metalness:.25,roughness:.5});m.name='hours';
 dress(m,{wear:.15,tint:.1,scale:1.4,key:'hours',flatOwn:true,uniforms:u,
  fragmentHead:`uniform sampler2D uA,uB;uniform float uMix,uNow,uHours,uGlow;uniform vec3 uMint,uAmber;vec3 gLane=vec3(0.);
   // One tile, seen from close by with its joints, from far away as an even strip.
   vec4 hourAt(float h){vec2 q=vec2(h/uHours,.5);return mix(texture2D(uA,q),texture2D(uB,q),uMix);}`,
  lit:'totalEmissiveRadiance+=gLane*uGlow;',
  fragment:`{float h=vOwn.x/${U.toFixed(3)},w=max(fwidth(h),1e-4),z=abs(vOwn.z)/${(W/2).toFixed(3)};if(h>uHours)discard;
   vec4 c=vec4(0.);float on=0.;for(int i=0;i<8;i++){float s=clamp(h+w*((float(i)+.5)/8.-.5),0.,uHours-.01);vec4 k=hourAt(s);c+=k;on+=step(s,uNow);}c/=8.;on/=8.;
   float a=abs(fract(h-.5)-.5),day=(h+8.)/24.,b=abs(fract(day-.5)-.5)*24.,far=smoothstep(.25,.8,w);
   float joint=1.-smoothstep(.05-w*.5,.05+w*.5,a)*1.,night=1.-smoothstep(.16-w*.6,.16+w*.6,b);
   float tile=(1.-mix(joint,.1,far))*(1.-night*(1.-smoothstep(1.5,5.,w)))*(1.-smoothstep(.95,1.,z));
   vec3 lit=mix(uAmber*mix(.62,.95,c.r),uMint*1.15,c.g);lit*=.6+.55*(1.-z*z);
   diffuseColor.rgb*=(1.-.75*on)*(.35+.65*tile)*mix(.75,1.15,c.r)*mix(.25,1.,c.a);if(c.a<.02)discard;
   gLane=mix(vec3(.012,.03,.034)*c.r,lit,on)*tile*c.a+vec3(.9)*exp(-abs(h-uNow)*3.)*step(h,uNow)*.25*c.a;}`});
 const o=new T.Mesh(new T.PlaneGeometry(L,W).rotateX(-Math.PI/2).translate(L/2,0,0),m);o.receiveShadow=true;o.userData.shadow=false;o.position.y=.014;o.userData.uniforms=u;
 // The cut: a hairline, as wide as 46 minutes really are.
 const cut=runs[run].find(s=>s.key==='cut'),wide=cutMinutes/60*U,line=new T.Mesh(new T.BoxGeometry(wide,.02,W+.9),new T.MeshBasicMaterial({color:new T.Color(0xffffff).multiplyScalar(2.2)}));line.position.set((cut.start*U)+wide/2,.012,0);line.userData.shadow=false;line.visible=false;o.add(line);
 return Object.assign(o,{at:(h,out=new T.Vector3())=>out.set(h*U,0,o.position.z),line,now(h){u.uNow.value=h;line.visible=h>cut.start+cutMinutes/60;return o},other(k){u.uMix.value=k;line.scale.x=1-.5*k;return o}})
}

// A machine that belongs to somebody else: the same machine, its light and dark parts kept, painted in plain graphite.
const two=(M,o)=>{const m=new M({vertexColors:true,...o.set});m.onBeforeCompile=s=>{s.uniforms.uDark={value:new T.Color(o.dark)};s.uniforms.uLight={value:new T.Color(o.light)};s.fragmentShader='uniform vec3 uDark,uLight;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=mix(uDark,uLight,smoothstep(.004,.5,dot(vColor.rgb,vec3(.2126,.7152,.0722))));')};m.customProgramCacheKey=()=>'somebody else';return m};
export const paint=(more={})=>two(T.MeshStandardMaterial,{dark:0x202b32,light:0x586a76,set:{roughness:.5,metalness:.12,...more}});
const body=paint(),lit=two(T.MeshBasicMaterial,{dark:0x0d1418,light:0x8a9ba5,set:{}}),plate=new T.MeshStandardMaterial({color:0x2c3941,roughness:.5,metalness:.12}),blank=new T.MeshBasicMaterial({color:0x10191e}),pane=new T.MeshStandardMaterial({color:0x596b77,transparent:true,opacity:.1,depthWrite:false});
export function theirs(root){root.traverse(o=>{if(!o.isMesh)return;const m=o.material,vc=!!o.geometry.attributes.color;o.material=m.transparent?pane:m.isMeshBasicMaterial?(vc&&!m.map?lit:blank):vc&&!m.map?body:plate});return root}
