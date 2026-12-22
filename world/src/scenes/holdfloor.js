import * as T from 'three';
import {stage,words,pool,pad,mint,amber} from '../engine/forge.js';
import {everyGrip,oily} from '../sim/grip.js';
import {makeTumble,floorOf400,spot,field,leave} from '../sim/tumble.js';

// Four hundred vises on the FORGE floor, one in every square: a deeper bite to the
// right, a harder squeeze to the back. One cut pushes on all of them at once.
// sim/grip.js says how each one ends, sim/tumble.js throws the blocks. One unit is 10 cm.
const N=400,m4=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S1=new T.Vector3(1,1,1),tint=new T.Color(),ease=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t)};
const luck=(n,k)=>{const s=Math.sin(n*41.13+k*17.77)*24634.6345;return s-Math.floor(s)};
export const lift=.72;                 // the floor is this far below the part's own zero
export const at=g=>{const [x,z]=spot(g.i,g.j);return new T.Vector3(x,lift,z)};
export const skins={
 enamel:new T.MeshStandardMaterial({name:'white',color:0xd3dce0,roughness:.36,metalness:.06}),
 steel:new T.MeshStandardMaterial({name:'steel',color:0x73828b,roughness:.36,metalness:.7}),
 graphite:new T.MeshStandardMaterial({name:'graphite',color:0x2b363e,roughness:.46,metalness:.4}),
 alu:new T.MeshStandardMaterial({name:'alu',color:0xc3ccd0,roughness:.38,metalness:.55})};
// White where the model is cast, graphite and steel everywhere else.
const wear={cast:'enamel',ground:'steel',steel:'steel',bright:'steel',alu:'alu',paint:'enamel',carbide:'steel'};
export const skinOf=name=>skins[wear[name.split('.')[0]]||'graphite'];
// One InstancedMesh for each material in a model.
function many(node,count,{cast=true,scale=10,tinted=false}={}){const g=new T.Group();node.updateMatrixWorld(true);node.traverse(o=>{if(!o.isMesh)return;const k=new T.InstancedMesh(o.geometry.clone().scale(scale,scale,scale),skinOf(o.material.name).clone(),count);k.frustumCulled=false;k.userData.shadow=cast;if(tinted)for(let i=0;i<count;i++)k.setColorAt(i,tint.setScalar(1));g.add(k)});
 g.put=(i,m)=>{for(const k of g.children)k.setMatrixAt(i,m)};g.color=(i,c)=>{for(const k of g.children){k.setColorAt(i,c);k.instanceColor.needsUpdate=true}};g.sent=()=>{for(const k of g.children)k.instanceMatrix.needsUpdate=true};return g}
// Sparks where a cutter meets a jaw. The graphics card works out the path.
export function makeSparks(count,size=.05){
 const geo=new T.BoxGeometry(1,.03,.03),from=new T.InstancedBufferAttribute(new Float32Array(count*4),4),speed=new T.InstancedBufferAttribute(new Float32Array(count*4),4);for(let i=0;i<count;i++)from.array[i*4+3]=1e6;
 const all=new T.InstancedBufferGeometry();all.setIndex(geo.index);for(const k of ['position','normal'])all.setAttribute(k,geo.attributes[k]);all.setAttribute('from',from);all.setAttribute('speed',speed);all.instanceCount=count;const now={value:0},mat=new T.MeshBasicMaterial({color:0xffffff});
 mat.onBeforeCompile=s=>{s.uniforms.now=now;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 from,speed;uniform float now;varying float vAge;').replace('#include <begin_vertex>',`float age=now-from.w,gone=step(age,0.),t=clamp(age,0.,speed.w);vAge=age;vec3 v=speed.xyz-vec3(0.,60.*t,0.),d=normalize(v+1e-4),a=normalize(cross(d,vec3(.3,.9,.2))),b=cross(d,a);float live=(1.-gone)*step(age,speed.w)*(1.-age/speed.w);vec3 transformed=from.xyz+speed.xyz*t-vec3(0.,30.*t*t,0.)+(d*(position.x-.5)*length(v)*${(size*.4).toFixed(4)}+(a*position.y+b*position.z)*${(size*20).toFixed(3)})*live;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAge;').replace('#include <color_fragment>','diffuseColor.rgb=mix(vec3(12.,8.,3.6),vec3(8.,2.,.3),clamp(vAge*3.2,0.,1.));')};
 const mesh=new T.Mesh(all,mat);mesh.frustumCulled=false;mesh.userData.shadow=false;let next=0;
 return {mesh,now,clear(){for(let i=0;i<count;i++)from.array[i*4+3]=1e6;from.needsUpdate=true},send(x,y,z,vx,vy,vz,when,life){const k=next++%count;from.array.set([x,y,z,when],k*4);speed.array.set([vx,vy,vz,life],k*4);from.needsUpdate=speed.needsUpdate=true}}
}
// What went wrong, as a sign lying over the vise.
const box=(w,h,x=0,y=0,a=0)=>{const c=Math.cos(a),s=Math.sin(a);return new T.Shape([[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>new T.Vector2(x+(u*c-v*s)/2,y+(u*s+v*c)/2)))},hoop=(a,b,t)=>{const s=new T.Shape().absellipse(0,0,a,b,0,7),h=new T.Path().absellipse(0,0,a-t,b-t,0,7);s.holes.push(h);return s};
const signs={slides:[box(1.3,.2,-.15),new T.Shape([new T.Vector2(.3,-.5),new T.Vector2(.95,0),new T.Vector2(.3,.5)])],tips:[box(1.7,.16,0,-.62),box(1.15,.62,.05,.12,.5)],hits:[box(1.7,.24,0,0,Math.PI/4),box(1.7,.24,0,0,-Math.PI/4)],springs:[hoop(.9,.48,.17)]};

export function makeFloor(ctx,kit){
 const S=stage(ctx,{grid:field.dx,fade:62,fog:.0042,from:[-5,9,4],sun:2.7,env:1.3,floor:0x22303a}),sc=S.scene,grips=everyGrip(),tum=makeTumble(N,[.58,.19,.46],floorOf400),holds=grips.filter(g=>g.ends==='holds'),pick=grips.reduce((a,g)=>g.margin>a.margin?g:a),edge=field.dz*10;
 const A=many(kit.viseA,N,{tinted:true}),B=many(kit.viseB,N,{tinted:true}),raw=many(kit.raw,N,{tinted:true}),done=many(kit.done,N,{tinted:true}),rails=many(kit.rail,20),heads=many(kit.head,N),tool=many(kit.stub,N,{cast:false}),sparks=makeSparks(1500);sc.add(A,B,raw,done,rails,heads,tool,sparks.mesh);
 // A lit square under the ones that hold, and an amber sign over the ones that do not.
 const line=pad(2.86,2.86,{r:.3,line:.13}).children[0].geometry,flat=(geo,n,mat)=>{const o=new T.InstancedMesh(geo,mat,n);o.frustumCulled=false;o.userData.shadow=false;for(let i=0;i<n;i++)o.setMatrixAt(i,m4.makeScale(0,0,0));sc.add(o);return o};
 const lit=flat(line,N,new T.MeshBasicMaterial({color:new T.Color(mint).multiplyScalar(1.5)})),halo=flat(new T.PlaneGeometry(5,5).rotateX(-Math.PI/2),N,new T.MeshBasicMaterial({map:pool(1,1).material.map,color:mint,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}));
 const warn=new T.MeshBasicMaterial({color:new T.Color(amber).multiplyScalar(.8)}),sign=Object.fromEntries(Object.entries(signs).map(([k,s])=>[k,flat(new T.ShapeGeometry(s,24).rotateX(-Math.PI/2),grips.filter(g=>g.ends===k).length,warn)])),count={};for(const g of grips){count[g.ends]=(count[g.ends]||0)+1;g.d=count[g.ends]-1}
 const put=(o,i,x,y,z,k=1)=>{o.setMatrixAt(i,m4.makeScale(k,k,k).setPosition(x,y,z));o.instanceMatrix.needsUpdate=true};
 // The floor is the chart: its two directions are written along the edges.
 const arrow=(l,x,z,turn)=>{const o=new T.Mesh(new T.ShapeGeometry([box(l,.22,l/2),new T.Shape([new T.Vector2(l-.1,-.75),new T.Vector2(l+1.3,0),new T.Vector2(l-.1,.75)])]).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x8fa5ad}));o.position.set(x,.02,z);o.rotation.y=turn;o.userData.shadow=false;sc.add(o)};
 {const a=words('Bite deeper',{h:3,color:'#b9c8ce'}),b=words('Squeeze harder',{h:3,color:'#b9c8ce'});a.position.set(-edge+a.userData.wide/2,.02,edge+2.6);sc.add(a);arrow(15,-edge+a.userData.wide+1.5,edge+2.7,0);const g=new T.Group();g.add(b);g.rotation.y=Math.PI/2;g.position.set(-edge-2.6,.02,edge-b.userData.wide/2);sc.add(g);arrow(10,-edge-2.5,edge-b.userData.wide-1.5,Math.PI/2)}
 for(const g of grips){const [x,z]=spot(g.i,g.j);m4.makeTranslation(x,lift,z);A.put(g.n,m4);B.put(g.n,m4)}A.sent();B.sent();
 const off=new T.Matrix4().makeScale(0,0,0),show=(set,i,x,y,z)=>set.put(i,m4.makeTranslation(x,y,z)),dull=new T.Color(.17,.2,.23),plain=new T.Color(1,1,1);
 // Each rail sits to the side of its spindles that leaves the blocks in plain view from above.
 const side=i=>{const x=(i-9.5)*field.dx;return Math.abs(x)<16?(x<0?-1:1):(x<0?1:-1)},half=new T.Quaternion(),yAxis=new T.Vector3(0,1,0),mid=new T.Matrix4().makeTranslation(0,-.1,0);
 // When each block gives way, in seconds after the cutters touch.
 const when=grips.map(g=>g.ends==='slides'?.12+luck(g.n,1)*.7:g.ends==='tips'?.35+luck(g.n,2)*1.25:g.ends==='hits'?1.1+luck(g.n,3)*.9:1.5+luck(g.n,4)*.7);
 const wave=grips.map(g=>Math.hypot(g.i-pick.i,g.j-pick.j)*.11),stays=g=>g.ends==='holds'||g.ends==='springs';
 const F={S,warn,scene:sc,grips,holds,pick,count,t:-1,oil:0,events:[],oiled:holds.filter(oily).length,
  reset(){F.t=-1;F.cut=false;F.open=F.lit=-1;F.railY=46;F.oil=0;F.away=false;sparks.clear();for(const g of grips){const [x,z]=spot(g.i,g.j);tum.set(g.n,x,field.base+.19,z);show(raw,g.n,x,lift,z);done.put(g.n,off);g.state=0;g.rest=g.out=g.broken=false;g.k=0;for(const s of [A,B,raw,done])s.color(g.n,plain);put(lit,g.n,0,-9,0,0);put(halo,g.n,0,-9,0,0);if(sign[g.ends])put(sign[g.ends],g.d,0,-9,0,0)}raw.sent();done.sent();F.pose(0)},
  start(){F.t=0;F.cut=true},
  // The best one leaves its square, and the detailed vise takes its place.
  solo(on){F.away=on;const g=pick,[x,z]=spot(g.i,g.j);for(const s of [A,B,done]){if(on)s.put(g.n,off);else show(s,g.n,x,lift,z);s.sent()}},
  fail(g){if(g.out)return;g.out=true;for(const s of [A,B,raw,done])s.color(g.n,dull)},
  pose(clock){
   const y=F.railY,up=y<44;rails.visible=heads.visible=tool.visible=up;if(!up)return;half.setFromAxisAngle(yAxis,Math.PI/2);S1.set(1,1,.48);for(let i=0;i<20;i++){P.set((i-9.5)*field.dx+side(i)*.76,y+3,0);rails.put(i,m4.compose(P,half,S1))}rails.sent();S1.set(1,1,1);
   for(const g of grips){const [x,z]=spot(g.i,g.j),run=F.cut&&F.t<2.4?.34:0,a=clock*9+g.n;P.set(x+Math.cos(a)*run,y+1,z+Math.sin(a)*run*.7);if(g.broken)tool.put(g.n,off);else show(tool,g.n,P.x,P.y,P.z);half.setFromAxisAngle(yAxis,-side(g.i)*Math.PI/2);heads.put(g.n,m4.compose(P,half,S1))}heads.sent();tool.sent()},
  update(dt,clock){
   sparks.now.value=clock;F.events.length=0;
   if(F.t>=0){F.t+=dt;let moved=false;
    for(const g of grips){const [x,z]=spot(g.i,g.j);
     if(!g.state&&F.t>=when[g.n]){moved=true;
      if(stays(g)){g.state=2;raw.put(g.n,off);if(!(F.away&&g===pick))show(done,g.n,x,lift,z)}
      else{g.state=1;const [v,s]=leave(g);tum.throw(g.n,v,s);F.events.push(g);F.fail(g);g.broken=g.ends==='hits';if(g.broken)for(let k=0;k<(ctx.small?6:12);k++){const a=Math.random()*6.28,s=14+Math.random()*34;sparks.send(x+.1,field.top+.05,z+.46,Math.cos(a)*s,4+Math.random()*26,Math.abs(Math.sin(a))*s,clock+Math.random()*.09,.22+Math.random()*.4)}}}
     // The jaws open, and the ones squeezed too hard spring out of round.
     if(g.ends==='springs'&&F.open>=0&&F.open>luck(g.n,8)*.9)F.fail(g);
     if(g.out&&g.k<1){g.k=Math.min(1,g.k+dt*3);const k=ease(g.k);put(sign[g.ends],g.d,x,1.2,z,k*(1+.5*Math.sin(k*3.14)))}
     if(g.ends==='holds'&&F.lit>=0){const on=F.lit>wave[g.n]&&!(F.oil&&!oily(g))?1:0;if(Math.abs(g.k-on)>.001){g.k+=Math.sign(on-g.k)*Math.min(Math.abs(on-g.k),dt*3.5);const k=g.k;put(lit,g.n,x,.03,z,k);put(halo,g.n,x,.02,z,k);for(const s of [A,B,done])s.color(g.n,tint.copy(F.oil?dull:plain).lerp(plain,k))}}}
    if(tum.step(Math.min(dt,.033)))moved=true;if(F.open>=0)F.open+=dt;if(F.lit>=0)F.lit+=dt;
    for(const g of grips)if(g.state===1&&(tum.state[g.n]===1||!g.rest)){const i=g.n;g.rest=tum.state[i]===2;Q.set(tum.q[i*4],tum.q[i*4+1],tum.q[i*4+2],tum.q[i*4+3]);P.set(tum.p[i*3],tum.p[i*3+1],tum.p[i*3+2]);m4.compose(P,Q,S1.set(1,1,1)).multiply(mid);raw.put(i,m4)}
    if(moved){raw.sent();done.sent()}}
   F.pose(clock)}};
 F.reset();return F
}
