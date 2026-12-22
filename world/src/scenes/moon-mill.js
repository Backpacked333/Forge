import * as T from 'three';
import {makeInside,MM} from './inside.js';
import {surface,dressAll,room} from '../engine/surfaces.js';
import {model,light,around} from '../engine/load.js';
import * as sim from '../sim/moon.js';
// The small mill in its drum on the Moon. The metal, the cutter and the chips
// are the same ones as in the Earth mill; the machine round them is not.
// One unit is ten centimetres.
export async function makeMoonMill(ctx){
 const M=await makeInside(Object.assign(Object.create(ctx),{small:true})),[own,lm,env]=await Promise.all([model('moon-mill.glb'),light('moon-mill-light.webp'),around(ctx.rend,'moon-mill.hdr')]),S=M.S,sc=M.scene;
 sc.remove(M.box);sc.environment=env.env;sc.environmentIntensity=1;sc.background=new T.Color(0);
 const box=own.scene.clone(true);box.scale.setScalar(10);dressAll(box);sc.add(box);const N={};box.traverse(o=>{if(o.name)N[o.name]=o});
 N.mill.traverse(o=>{if(!o.isMesh)return;const s=surface(o.material.name);o.material=s.clone();o.material.onBeforeCompile=s.onBeforeCompile;o.material.customProgramCacheKey=s.customProgramCacheKey;if(o.geometry.attributes.uv1){o.material.lightMap=lm;o.material.lightMapIntensity=1.25}if(/lamp/.test(s.name))o.castShadow=false});
 N.pane.visible=N.pane2.visible=false;
 // One warm lamp on a jointed arm does the work; the Sun leaks in by the window.
 const k=M.key;k.color.set(0xffb878);k.intensity=0;k.position.set(-3.2,5,1.5);k.angle=.62;k.penumbra=.7;k.shadow.camera.near=2;k.shadow.camera.far=12;k.shadow.radius=4;k.shadow.mapSize.setScalar(1024);k.target.position.set(.2,0,0);
 M.warm.color.set(0xf5f8ff);M.warm.intensity=.35;M.warm.position.set(-4,1,6);M.rake.color.set(0xe8f0ff);M.rake.intensity=70;M.rake.position.set(1.4,4.6,12.5);M.rake.angle=.3;M.rake.target.position.set(0,1,0);
 M.L.power=0;sc.remove(M.spindle);M.head.remove(M.spindle);
 const head=N.head;head.removeFromParent();head.scale.setScalar(10);sc.add(head);
 // The readout beside the vise. It is small and it only says what was measured.
 const c=document.createElement('canvas');c.width=512;c.height=212;const g=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const face=new T.Mesh(new T.PlaneGeometry(.8,.33),new T.MeshBasicMaterial({map:tex,color:new T.Color(1.15,1.15,1.15)}));face.position.set(1.3,.06,-1.155);N.readout.visible=false;sc.add(face);let shown='';
 function read(big,small='',tint='#ffd9a6'){const key=big+small;if(key===shown)return;shown=key;g.fillStyle='#090a0a';g.fillRect(0,0,512,212);g.fillStyle=tint;g.font=`600 ${big.length>7?88:104}px Plex,monospace`;g.textBaseline='middle';g.textAlign='center';g.fillText(big,256,82);g.font='500 42px Manrope,sans-serif';g.fillStyle='#cfcac0';g.fillText(small,256,170);tex.needsUpdate=true}
 // Probe -------------------------------------------------------------------
 const probe=M.kit.parts.probe.clone(true);probe.position.set(0,0,0);probe.scale.setScalar(10);M.spin.add(probe);probe.visible=false;
 // A rule along the front jaw. It starts where the tooth broke.
 const rc=document.createElement('canvas');rc.width=2048;rc.height=128;{const q=rc.getContext('2d');q.fillStyle='#b9bcbd';q.fillRect(0,0,2048,128);q.fillStyle='#17181a';const px=2048/124;for(let i=0;i<=120;i++){const h=i%10?i%5?26:40:58;q.fillRect(px*(i+2)-1.2,0,2.6,h)}q.font='600 46px Manrope,sans-serif';q.textAlign='center';for(let i=0;i<=120;i+=20)q.fillText(i,px*(i+2),106)}
 const rt=new T.CanvasTexture(rc);rt.colorSpace=T.SRGBColorSpace;rt.anisotropy=8;const rule=new T.Mesh(new T.BoxGeometry(1.24,.095,.012),new T.MeshStandardMaterial({map:rt,metalness:.35,roughness:.42}));rule.position.set(.06,.018,.51);rule.rotation.x=-.42;sc.add(rule);rule.castShadow=rule.receiveShadow=true;
 // The run ------------------------------------------------------------------
 const J={t:0,x:-60,y:0,z:34,broke:Infinity,stop:Infinity,on:false,cut:0,bad:0,limp:0},last=new T.Vector3();
 // A sawn block, faced once, its middle already open: one good pass from done.
 function blank(){S.reset();for(const m of M.run.moves){const o=M.ops[m.op];if(!m.cut||m.op>7||(m.op>0&&m.op<4))continue;S.sweep(o.tool,m.a[0],m.a[1],m.b[0],m.b[1],m.b[2],m.run||0,{feed:o.tool==='face'?.7:.5})}M.upload();M.opNow=4;for(const f of [0]){J.t=0;J.on=false;J.broke=J.stop=Infinity;J.bad=0;J.limp=0;J.x=sim.row.from;J.y=sim.row.ys[0];J.z=34;last.set(J.x,J.y,sim.row.z)}}
 // Carve from where the cutter was to where it is t seconds into the run.
 // After it breaks, the stub is dragged down into good metal and keeps going.
 function to(t){
  let guard=0;while(J.t<t-1e-6&&guard++<200){const n=Math.min(t,J.t+.02),live=Math.min(n,J.stop),p=sim.where(Math.min(live,Infinity));J.t=n;
   if(live<n&&J.stop<=J.t){J.on=false;break}
   const gone=live>J.broke,dz=gone?Math.min(1,(live-J.broke)/.035):0,q=gone?{x:-54+(live-J.broke)*sim.feed,y:sim.where(J.broke+1e-4).y,down:true}:p,z=q.down?sim.row.z-dz*(sim.row.z-sim.row.deep):sim.row.z+3;
   if(q.down){const from=last.z>sim.row.z+1||Math.hypot(q.x-last.x,q.y-last.y)>6?q:last,rough=gone?.26:0,G=S.sweep('rough',from.x,from.y,q.x,q.y,z,q.x+60,{feed:gone?.9:.2,wave:rough,beat:gone?2.9:1.6});J.cut=G;
    if(q.x<62&&Math.random()<(gone?.9:.34))M.throwChip([q.x,q.y,z],1,(Math.random()-.5)*2,5);if(gone&&q.x<62)M.throwChip([q.x,q.y,z+3],.3,Math.random()<.5?1:-1,5);if(gone)J.bad=Math.max(J.bad,Math.min(116,q.x+54+5))}
   last.set(q.x,q.y,z);J.x=q.x;J.y=q.y;J.z=z;J.limp=gone?1:0}
  M.upload()
 }
 // A puff of gas clears the chips that have settled on the work.
 const gone=[],mx=new T.Matrix4(),pq=new T.Quaternion(),ps=new T.Vector3(),pp=new T.Vector3();
 function blow(){const c=M.chips;gone.length=0;for(let i=0;i<c.count;i++){c.getMatrixAt(i,mx);mx.decompose(pp,pq,ps);if(ps.x<1e-6||Math.abs(pp.x)>.85||Math.abs(pp.z)>.8)continue;const r=Math.hypot(pp.x,pp.z)||1,k=1.6+Math.random()*2.6;gone.push({i,t:-r*.12-Math.random()*.15,p:pp.clone(),q:pq.clone(),s:ps.clone(),v:new T.Vector3(pp.x/r*k+.8,.5+Math.random()*1.3,pp.z/r*k*.6-1.2)})}}
 function blowing(dt){if(!gone.length)return;const c=M.chips;for(let n=gone.length;n--;){const g=gone[n];g.t+=dt;if(g.t<0)continue;g.v.y-=5*dt;g.p.addScaledVector(g.v,dt);if(g.t>1.5||g.p.y<-1.1){g.s.setScalar(0);gone.splice(n,1)}c.setMatrixAt(g.i,mx.compose(g.p,g.q,g.s))}c.instanceMatrix.needsUpdate=true}
 const shake=new T.Vector3();let spinning=0,gust=0;
 return {M,N,J,S,scene:sc,read,face,rule,probe,blank,to,head,lamp:k,
  bits(w){for(const b of new Set(Object.values(M.bits)))b.visible=b===M.bits[w];probe.visible=w==='probe';M.holder.visible=w!=='probe';if(w==='rough')M.bits.rough.scale.setScalar(10)},
  // Where the tool stands. Broken, it wobbles about its own axis.
  stand(x,y,z,dt,speed=1,wobble=0){M.head.position.set(x*MM,z*MM,-y*MM);spinning+=(speed-spinning)*Math.min(1,dt*(speed>spinning?6:26));M.spin.rotation.y-=dt*37*spinning;shake.set(Math.cos(M.spin.rotation.y),0,Math.sin(M.spin.rotation.y)).multiplyScalar(wobble*.035);M.spin.position.copy(shake);head.position.copy(M.head.position)},
  begin(){room.boxed.value=1;room.boxLo.value.set(-11.5,-6.2,-15);room.boxHi.value.set(11.5,13,10);room.probe.value.set(0,.6,0)},
  end(){room.boxed.value=0},
  // One sixth of the weight: chips hang, drift and settle late.
  chips(dt){M.chipsOn(dt*.42);blowing(dt)},blow}
}
