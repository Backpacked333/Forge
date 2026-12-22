import * as T from 'three';
import {addSun,castShadows} from '../../../src/look13.js';
import {hallLight} from '../../../src/look15.js';
import {canvas} from '../../../src/parts.js';
import {glowMap} from '../../../src/grounds13.js';
import {dress} from './surfaces.js';
import {mint,amber} from './brand.js';
// The FORGE stage: the dark floor with its fine grid, the hall's light on enamel and
// steel, and the few things every place is drawn with. What belongs to FORGE is in
// full white and mint. What belongs to somebody else is plain graphite.
const kept=new WeakMap(),{lerp}=T.MathUtils;let soft=null;
export const hall=rend=>{if(!kept.has(rend))kept.set(rend,hallLight(rend));return kept.get(rend)};
const glow=()=>soft??=glowMap();

// A scene with the light and the floor already in it. Call tick() last in update().
export function stage(ctx,{color=0x060e14,grid=1,fade=26,floor=0x18222a,fog=.018,env=1,sun=2.3,from=[-4,7,3],shadows=!ctx.small}={}){
 const scene=new T.Scene();scene.background=new T.Color(color);scene.environment=hall(ctx.rend);scene.environmentIntensity=env;if(fog)scene.fog=new T.FogExp2(color,fog);
 scene.add(new T.HemisphereLight(0xe6f5ff,0x8e9ba0,.22));addSun(scene,0xf4f8ff,sun,from);
 const rim=new T.DirectionalLight(0xcfe6f6,.95);rim.position.set(3,4,-5);scene.add(rim);
 const ground=grid?gridFloor({grid,fade,color:floor}):null;if(ground)scene.add(ground);
 return {scene,ground,rim,sun:scene.userData.sun.light,tick(){const c=ctx.eye.cam,at=ctx.eye.now.at;castShadows(scene,c,at,c.position.distanceTo(at),shadows)}}
}

// The CAD lab's floor. One square is `grid` metres; a stronger line every five.
export function gridFloor({grid=1,fade=26,color=0x18222a,size=400}={}){
 const m=new T.MeshStandardMaterial({color,roughness:.55,metalness:.1}),u={uGrid:{value:grid},uFade:{value:fade},uMid:{value:new T.Vector2()}};m.name='gridfloor';
 dress(m,{wear:.1,tint:.05,scale:.9/Math.max(1,grid),key:'gridfloor',flatOwn:true,uniforms:u,fragmentHead:'uniform float uGrid,uFade;uniform vec2 uMid;vec3 gGrid=vec3(0.);',lit:'totalEmissiveRadiance+=gGrid;',
  fragment:`{vec2 p=vSpot.xz/uGrid,a=abs(fract(p-.5)-.5)/fwidth(p),b=abs(fract(p*.2-.5)-.5)/fwidth(p*.2);float r=length(vSpot.xz-uMid)/uFade,fine=1.-min(min(a.x,a.y),1.),wide=1.-min(min(b.x,b.y),1.),fade=1.-smoothstep(.2,1.,r);
   fine*=1.-smoothstep(.25,.7,max(fwidth(p.x),fwidth(p.y)));wide*=1.-smoothstep(.25,.7,max(fwidth(p.x),fwidth(p.y))*.2);
   diffuseColor.rgb*=.2+.8*fade;roughnessFactor=mix(roughnessFactor,.96,smoothstep(.2,1.,r));gGrid=vec3(.05,.2,.21)*(fine*.18*(1.-smoothstep(.15,.6,r))+wide*.5*fade);}`});
 const o=new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),m);o.receiveShadow=true;o.userData.shadow=false;o.userData.uniforms=u;return o
}

// Whose is it? own(group,false) turns a machine into plain graphite; own(group,true) gives it back.
const theirs=new T.MeshStandardMaterial({color:0x33414a,metalness:.12,roughness:.62}),unlit=new T.MeshBasicMaterial({color:0x1c262c}),pane=new T.MeshStandardMaterial({color:0x33414a,transparent:true,opacity:.12,depthWrite:false});
export function own(root,ours=true){
 root.traverse(o=>{if(!o.isMesh)return;o.userData.mine??=o.material;const pick=m=>m.transparent?pane:m.isMeshBasicMaterial?unlit:theirs;o.material=ours?o.userData.mine:Array.isArray(o.userData.mine)?o.userData.mine.map(pick):pick(o.userData.mine)});return root
}

// A place marked out on the floor: a lit outline, and a little of its light on the ground.
const rounded=(w,d,r)=>{const s=new T.Shape(),x=w/2,y=d/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,1.5*Math.PI);return s};
export function pad(w,d,{r=.25,line=.05,y=.012,color=mint,fill=.1,base=0}={}){
 const g=new T.Group(),out=rounded(w,d,r);
 if(base){const b=new T.Mesh(new T.ExtrudeGeometry(out,{depth:base,bevelEnabled:false,curveSegments:8}).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x1b262d,metalness:.2,roughness:.5}));b.receiveShadow=true;g.add(b)}
 const edge=rounded(w,d,r);edge.holes.push(rounded(w-2*line,d-2*line,Math.max(.01,r-line)));
 const lm=new T.MeshBasicMaterial({color,toneMapped:true}),fm=new T.MeshBasicMaterial({map:glow(),color,transparent:true,opacity:fill,blending:T.AdditiveBlending,depthWrite:false});
 const l=new T.Mesh(new T.ShapeGeometry(edge,8).rotateX(-Math.PI/2),lm),f=new T.Mesh(new T.PlaneGeometry(w*1.5,d*1.5).rotateX(-Math.PI/2),fm);l.position.y=base+y;f.position.y=base+y*.6;l.userData.shadow=f.userData.shadow=false;g.add(l,f);
 // strength 0 is a quiet graphite outline, 1 is lit.
 const quiet=new T.Color(0x3b4a53),lit=new T.Color();g.set=(c,k=1)=>{lit.setHex(c).multiplyScalar(1.35);lm.color.lerpColors(quiet,lit,k);fm.color.setHex(c);fm.opacity=fill*k;return g};return g.set(color,1)
}

// A line that fills up as something moves along it. at(u) is the place a share u of the way.
export function track(points,{width=.08,color=mint,rest=0x33424b,flat=true,curve=null,steps=160,bright=1.5}={}){
 const c=curve||new T.CatmullRomCurve3(points,false,'catmullrom',.02),u={uDone:{value:0},uLit:{value:new T.Color(color).multiplyScalar(bright)},uRest:{value:new T.Color(rest)},uHide:{value:0}};let g;
 if(flat){const p=[],uv=[],ix=[],a=new T.Vector3(),b=new T.Vector3();for(let i=0;i<=steps;i++){const t=i/steps;c.getPointAt(t,a);c.getTangentAt(t,b);const n=Math.hypot(b.x,b.z)||1;for(const s of [-1,1]){p.push(a.x-b.z/n*s*width/2,a.y,a.z+b.x/n*s*width/2);uv.push(t,s)}if(i<steps){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}}g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)}
 else g=new T.TubeGeometry(c,steps,width/2,8);
 const m=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uDone,uHide;uniform vec3 uLit,uRest;void main(){if(uHide>.5&&v.x>uDone)discard;gl_FragColor=vec4(v.x<=uDone?uLit:uRest,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const o=new T.Mesh(g,m);o.userData.shadow=false;return Object.assign(o,{at:(k,out=new T.Vector3())=>c.getPointAt(T.MathUtils.clamp(k,0,1),out),done(k){u.uDone.value=k;return o},tint(x){u.uLit.value.setHex(x).multiplyScalar(bright);return o},trim(on=true){u.uHide.value=on?1:0;return o}})
}

// Words lying on the floor or standing on a machine, `h` metres tall.
export function words(text,{h=.3,color='#dfeaee',weight=600,flat=true,glow:k=1}={}){
 const W=1024,H=128;let wide=1;const map=canvas(W,H,g=>{g.font=`${weight} 92px Manrope,Arial`;wide=Math.min(W,g.measureText(text).width+12);g.fillStyle=color;g.textBaseline='middle';g.fillText(text,6,H*.54,W-12)});
 map.repeat.x=wide/W;map.userData.once=true;const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});m.color.setScalar(k);const o=new T.Mesh(new T.PlaneGeometry(h*wide/H,h),m);if(flat)o.rotation.x=-Math.PI/2;o.userData.shadow=false;o.userData.wide=h*wide/H;return o
}

// Soft light on the floor under something that is working.
export function pool(w,d,color=mint,k=.2){const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glow(),color,transparent:true,opacity:k,blending:T.AdditiveBlending,depthWrite:false}));o.position.y=.01;o.userData.shadow=false;return o}
export const bulb=(color,k=2)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(k)});
export {mint,amber};
