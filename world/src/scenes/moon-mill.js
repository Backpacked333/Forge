import * as T from 'three';
import {makeInside,MM} from './inside.js';
import {room} from '../engine/surfaces.js';
import {neutral} from '../engine/brand.js';
import {track,words,bulb,mint,amber} from '../engine/forge.js';
import {model} from '../engine/load.js';
import {canvas} from '../../../src/parts.js';
import * as sim from '../sim/moon.js';
// Inside the small FORGE mill on the Moon. The room, the metal and the cutter are the
// ones from Cut it. What is new: a cutter that breaks and runs on, a line of light in the
// scar it leaves, and the gap between seat and bearing drawn big enough to see.
// One unit is ten centimetres.
const V=(...a)=>new T.Vector3(...a),{lerp}=T.MathUtils;
export async function makeMoonMill(ctx){
 const [M,{parts:P}]=await Promise.all([makeInside(ctx),model('part.glb')]),S=M.S,sc=M.scene;sc.background=new T.Color(0x060e14);
 M.warm.color.set(0xeef6ff);M.key.color.set(0xf4f8ff);M.L.power=0;M.rake.intensity=34;sc.add(new T.HemisphereLight(0xd8ecf8,0x5f7682,1.5));neutral(sc)();
 // Whose mill it is.
 const white=new T.MeshStandardMaterial({color:0xe6edf0,roughness:.36,metalness:.04}),lit=bulb(mint,1.6),box=(m,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=m===white;sc.add(o);return o};
 box(white,0,2.1,-3.86,5.2,1.05,.12);box(lit,0,1.5,-3.84,5.2,.05,.1);const name=words('FORGE',{h:.92,flat:false,color:'#0d1b22',weight:800});name.position.set(-.9,2.1,-3.79);sc.add(name);for(const x of [-2.9,2.9])box(lit,x,1.2,-3.9,.06,3.4,.06);
 // The same name on the front of the vise, and on the spindle.
 box(white,0,-.17,1.0,1.02,.23,.03);box(lit,0,-.262,1.016,.96,.018,.004);const tag=words('FORGE',{h:.17,flat:false,color:'#0d1b22',weight:800});tag.position.set(0,-.155,1.017);sc.add(tag);
 const map=canvas(2048,208,g=>{g.fillStyle='#e9f0f2';g.fillRect(0,0,2048,208);g.fillStyle='#0d1b22';g.font='800 150px Manrope,Arial';g.textAlign='center';g.textBaseline='middle';for(const x of [342,1024,1706])g.fillText('FORGE',x,112)}),sleeve=new T.Mesh(new T.CylinderGeometry(.78,.78,.5,96,1,true,Math.PI),new T.MeshStandardMaterial({map,roughness:.36,metalness:.04}));map.userData.once=true;sleeve.position.y=1.8;sleeve.castShadow=true;M.head.add(sleeve);for(const y of [1.53,2.07]){const o=new T.Mesh(new T.TorusGeometry(.775,.03,10,96).rotateX(Math.PI/2),lit);o.position.y=y;M.head.add(o)}
 // Probe -------------------------------------------------------------------
 const probe=M.kit.parts.probe.clone(true);probe.position.set(0,0,0);probe.scale.setScalar(10);M.spin.add(probe);probe.visible=false;
 // The scar, and how long it is. The same length lies on the front edge, beside the mill's own.
 const top=.292,across=(y,z,w,color)=>{const t=track([V(-.54,z,y),V(.62,z,y)],{width:w,color,rest:0x0a1216,bright:1.2});t.trim(true).done(0);sc.add(t);return t},scar=across(0,0,.05,amber),far=across(.4,top,.035,amber),near=across(.33,top,.035,mint);
 // The run ------------------------------------------------------------------
 const J={t:0,x:-60,y:0,z:34,broke:Infinity,stop:Infinity,on:false,bad:0,limp:0},last=V();
 // A sawn block, faced once, its middle already open: one good pass from done.
 function blank(){S.reset();for(const m of M.run.moves){const o=M.ops[m.op];if(!m.cut||m.op>7||(m.op>0&&m.op<4))continue;S.sweep(o.tool,m.a[0],m.a[1],m.b[0],m.b[1],m.b[2],m.run||0,{feed:o.tool==='face'?.7:.5})}M.upload();M.opNow=4;J.t=0;J.on=true;J.broke=J.stop=Infinity;J.bad=0;J.limp=0;J.x=sim.row.from;J.y=sim.row.ys[0];J.z=34;last.set(J.x,J.y,sim.row.z);for(const t of [scar,far,near])t.done(0)}
 // Carve from where the cutter was to where it is t seconds into the run.
 // After it breaks, the stub is dragged down into good metal and keeps going.
 function to(t){
  let guard=0;while(J.t<t-1e-6&&guard++<200){const n=Math.min(t,J.t+.02),live=Math.min(n,J.stop),p=sim.where(live);J.t=n;
   if(live<n&&J.stop<=J.t)J.on=false;
   const gone=live>J.broke,dz=gone?Math.min(1,(live-J.broke)/.035):0,q=gone?{x:-54+(live-J.broke)*sim.feed,y:sim.where(J.broke+1e-4).y,down:true}:p,z=q.down?sim.row.z-dz*(sim.row.z-sim.row.deep):sim.row.z+3;
   if(q.down&&q.x<66){const from=last.z>sim.row.z+1||Math.hypot(q.x-last.x,q.y-last.y)>6?q:last;S.sweep('rough',from.x,from.y,q.x,q.y,z,q.x+60,{feed:gone?.9:.2,wave:gone?.26:0,beat:gone?2.9:1.6});
    if(q.x<62&&J.on&&Math.random()<(gone?.9:.34))M.throwChip([q.x,q.y,z],1,(Math.random()-.5)*2,5);if(gone)J.bad=Math.max(J.bad,Math.min(sim.across,q.x+54))}
   last.set(q.x,q.y,z);J.x=Math.min(q.x,70);J.y=q.y;J.z=z;J.limp=gone?1:0;if(!J.on)break}
  if(J.bad>0){scar.position.set(0,.276,-J.y*MM);scar.done(J.bad/sim.across)}
  M.upload()
 }
 // The bearing and the seat, with the room between them drawn 100 times too big ------
 const flat=(r0,r1,color,k)=>{const o=new T.Mesh(new T.RingGeometry(r0,r1,128).rotateX(-Math.PI/2),bulb(color,k));o.position.y=.3;o.userData.shadow=false;sc.add(o);return o};
 const bearing=new T.Group(),tone={ground:[0xc6d0d6,.9,.26],brass:[0x5c6b74,.6,.4],bright:[0xe4ebef,.95,.14]};for(const n of ['outer','inner','cage',...Array.from({length:9},(_,i)=>'ball'+i)]){const o=P[n].clone(true);o.traverse(m=>{if(m.isMesh){const [c,k,r]=tone[m.material.name]||tone.ground;m.material=new T.MeshStandardMaterial({color:c,metalness:k,roughness:r});m.castShadow=m.receiveShadow=true}});bearing.add(o)}bearing.scale.setScalar(10);sc.add(bearing);
 const seat=flat(.2,.216,0xe8f1f4,1.1),room_=flat(.2,.21,amber,1.2);bearing.visible=seat.visible=room_.visible=false;
 // room: millimetres of play. Below zero the seat squeezes the bearing.
 function fit(mm,down){const r=.212,g=mm*.5;bearing.visible=seat.visible=room_.visible=down>0;if(!down)return;const y=lerp(1.5,.165,down);bearing.position.y=y;bearing.scale.setScalar(10*(1-Math.max(0,g)/.21));
  const inner=r-Math.max(.0035,Math.abs(g));for(const [o,a,b] of [[seat,r,r+.016],[room_,inner,r]]){const p=o.geometry.attributes.position,n=p.count/2;for(let i=0;i<p.count;i++){const R=i<n?a:b,x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z)||1;p.setX(i,x/l*R);p.setZ(i,z/l*R)}p.needsUpdate=true;o.geometry.computeBoundingSphere()}
  room_.material.color.set(Math.abs(mm)<.0008?mint:amber).multiplyScalar(1.2);room_.visible=seat.visible=down>.98}
 // A puff of gas clears the chips that have settled on the work.
 const gone=[],mx=new T.Matrix4(),pq=new T.Quaternion(),ps=V(),pp=V();
 function blow(){const c=M.chips;gone.length=0;for(let i=0;i<c.count;i++){c.getMatrixAt(i,mx);mx.decompose(pp,pq,ps);if(ps.x<1e-6||Math.abs(pp.x)>.85||Math.abs(pp.z)>.8)continue;const r=Math.hypot(pp.x,pp.z)||1,k=1.6+Math.random()*2.6;gone.push({i,t:-r*.12-Math.random()*.15,p:pp.clone(),q:pq.clone(),s:ps.clone(),v:V(pp.x/r*k+.8,.5+Math.random()*1.3,pp.z/r*k*.6-1.2)})}}
 function blowing(dt){if(!gone.length)return;const c=M.chips;for(let n=gone.length;n--;){const g=gone[n];g.t+=dt;if(g.t<0)continue;g.v.y-=5*dt;g.p.addScaledVector(g.v,dt);if(g.t>1.5||g.p.y<-1.1){g.s.setScalar(0);gone.splice(n,1)}c.setMatrixAt(g.i,mx.compose(g.p,g.q,g.s))}c.instanceMatrix.needsUpdate=true}
 const shake=V();let spinning=0;
 return {M,J,S,scene:sc,probe,blank,to,scar,far,near,fit,blow,
  get scarY(){return -J.y*MM},
  bits(w){for(const b of new Set(Object.values(M.bits)))b.visible=b===M.bits[w];probe.visible=w==='probe';M.holder.visible=w!=='probe';if(w==='rough')M.bits.rough.scale.setScalar(10)},
  // Where the tool stands. Broken, it wobbles about its own axis.
  stand(x,y,z,dt,speed=1,wobble=0){M.head.position.set(x*MM,z*MM,-y*MM);spinning+=(speed-spinning)*Math.min(1,dt*(speed>spinning?6:26));M.spin.rotation.y-=dt*37*spinning;shake.set(Math.cos(M.spin.rotation.y),0,Math.sin(M.spin.rotation.y)).multiplyScalar(wobble*.035);M.spin.position.copy(shake)},
  begin(){M.enter()},end(){room.boxed.value=0},
  // One sixth of the weight: chips hang, drift and settle late.
  chips(dt){M.chipsOn(dt*.42);blowing(dt)}}
}
