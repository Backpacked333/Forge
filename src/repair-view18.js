// The bench for the repair demo. One arm, shown the way each step needs it.
// Everything is placed in the arm's own millimeters, with Z up.
import * as T from 'three';
import {makeStage} from './view17.js';
import {solid,distance,geometry} from './repair18.js';

export const hues={lost:'#ff5cc8',worn:'#ffb84d',changed:'#7fb4ff',same:'#35dfc0',unlisted:'#c9b6ff'};
const MID=60,K=1/34,ease=t=>t<.5?4*t**3:1-(2-2*t)**3/2;

export function makeRepairView(canvas,labels,still){
 const stage=makeStage(canvas),{scene,orbit,tool,camera,draw}=stage;stage.rend.localClippingEnabled=true;
 const world=new T.Group();world.rotation.x=-Math.PI/2;world.scale.setScalar(K);world.position.y=.03;scene.add(world);
 const arm=new T.Group();arm.position.x=-MID;world.add(arm);tool.visible=false;tool.scale.setScalar(1);
 const metal=(o={})=>new T.MeshStandardMaterial({color:0x8a959b,metalness:.45,roughness:.4,side:T.DoubleSide,...o});
 const glass=c=>new T.MeshStandardMaterial({color:c,transparent:true,opacity:.17,roughness:.3,depthWrite:false,side:T.DoubleSide});
 let run=null,sizes=null,step='',show={},mark=null,tags=[],move=null;

 const drop=o=>{if(!o)return;o.parent?.remove(o);o.traverse(c=>{c.geometry?.dispose();[c.material].flat().forEach(m=>m?.dispose())})};
 const add=(k,g,m,shadow=true)=>{const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=shadow;show[k]=o;arm.add(o);return o};
 const lines=(g,c,opacity)=>new T.LineSegments(new T.EdgesGeometry(g,28),new T.LineBasicMaterial({color:c,transparent:true,opacity}));
 function clear(){for(const k in show)drop(show[k]);show={};drop(mark);mark=null;move=null;tool.visible=false;tags=[];labels.innerHTML=''}
 // Something that happens over time. With less motion asked for, it just ends.
 function play(ms,frame,done){
  if(still){frame(1);done?.();draw();return}
  let at=null;move=now=>{at??=now;const t=Math.min(1,(now-at)/ms);frame(t);if(t<1)return true;move=null;done?.();return !!move};draw()
 }
 stage.tick=now=>move?.(now)||false;
 const point=new T.Vector3();
 stage.after=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  tags.forEach(({at,el})=>{point.set(...at);arm.localToWorld(point).project(camera);el.style.transform=`translate(${((point.x+1)/2*w).toFixed(1)}px,${((1-point.y)/2*h).toFixed(1)}px)`})
 };
 function tag(list){labels.innerHTML='';tags=list.map(([at,text,color])=>{const el=document.createElement('span');el.innerHTML=`<b style="--c:${color}">${text}</b>`;labels.append(el);return {at,el}});draw()}

 // The broken part, colored by how far each point is from the paper.
 function broken(tinted){
  const {kept}=run.part,g=geometry(kept.tris),n=kept.tris.length/3,col=new Float32Array(n*3),far=distance(run.paper),c=new T.Color(),base=new T.Color(0x8a959b),to={worn:new T.Color(0xf09a1c),changed:new T.Color(0x3f7fe0),lost:new T.Color(0xe0359f),torn:new T.Color(0x6d757a)};
  const spring=run.paper.springAt,t=kept.tris,upright=f=>{const p=9*f,u=[0,1,2].map(k=>t[p+3+k]-t[p+k]),v=[0,1,2].map(k=>t[p+6+k]-t[p+k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];return Math.abs(n[2])<.3*Math.hypot(...n)};
  for(let i=0;i<n;i++){
   const x=kept.tris[3*i],y=kept.tris[3*i+1],z=kept.tris[3*i+2];c.copy(base);
   if(i>=kept.torn*3)c.copy(tinted?to.lost:to.torn);
   else if(tinted&&upright(Math.floor(i/3))){
    // Corners sit on two faces at once, so look from halfway up the wall.
    const e=far(x,y,run.paper.plate/2);if(Math.hypot(x-spring,y)<6&&Math.abs(e)>.5)c.copy(to.changed);else if(Math.abs(e)>.03&&Math.hypot(x,y)<14)c.lerp(to.worn,Math.min(1,.35+Math.abs(e)*6))}
   c.toArray(col,3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));return add('kept',g,metal({color:0xffffff,vertexColors:true}))
 }
 const paper=(opacity=.6)=>{const g=geometry(solid(run.paper)),o=lines(g,0x8fd8ff,opacity);g.dispose();show.paper=o;arm.add(o)};

 // One size, drawn on the part: a hole or a boss glows, a distance gets a line.
 function feature(key){
  drop(mark);mark=null;if(!key||!run){draw();return}
  const s=sizes||run.paper,row=run.rows.find(r=>r.key===key),glow=new T.MeshBasicMaterial({color:hues[row?.state]||hues.same,toneMapped:false,side:T.DoubleSide,transparent:true,opacity:.85,depthTest:false}),g=mark=new T.Group();
  const tube=(x,r,a,b)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,b-a,72,1,true),glow);m.rotation.x=Math.PI/2;m.position.set(x,0,(a+b)/2);g.add(m)};
  const rod=(a,b)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p),l=d.length(),turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
   for(const [at,r,h] of [[.5,.5,l],[0,2.2,.5],[1,2.2,.5]]){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,20),glow);m.quaternion.copy(turn);m.position.copy(p).lerp(q,at);g.add(m)}};
  const top=s.bossTop+5;
  ({A:()=>tube(0,s.bore/2,0,s.bossTop),B:()=>tube(s.reach,s.pivot/2,0,s.eyeTop),C:()=>rod([0,0,top],[s.reach,0,top]),D:()=>rod([32,-s.half-4,0],[32,-s.half-4,s.plate]),E:()=>tube(0,s.boss/2,s.plate,s.bossTop),F:()=>rod([0,-s.hub-4,0],[0,-s.hub-4,s.bossTop]),
   G:()=>tube(s.reach,s.eye/2,s.plate,s.eyeTop),H:()=>rod([s.reach,-s.end-4,0],[s.reach,-s.end-4,s.eyeTop]),J:()=>tube(s.springAt,s.spring/2,0,s.plate),K:()=>rod([0,0,top],[s.springAt,0,top]),L:()=>tube(s.stopAt,s.stop/2,0,s.plate),M:()=>rod([0,0,top],[s.stopAt,0,top]),
   half:()=>rod([36,-s.half,s.plate+2],[36,s.half,s.plate+2]),hub:()=>tube(0,s.hub,0,s.plate)})[key]?.();
  g.traverse(o=>o.renderOrder=5);arm.add(g);draw()
 }
 const acts={
  arrive(){broken(false);tag([[[run.part.at,0,14],'Snapped here','#fff'],[[12,0,28],run.part.worn>.03?'Worn bore':'Main bore','#fff']])},
  paper(){paper(.95)},
  scan(){
   const {pts,count}=run.cloud,order=Array.from({length:count},(_,i)=>i).sort((a,b)=>pts[3*a]-pts[3*b]),to=new Float32Array(count*3);order.forEach((i,k)=>to.set(pts.subarray(3*i,3*i+3),3*k));
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(to,3));
   const dots=show.dots=new T.Points(g,new T.PointsMaterial({color:0x35dfc0,size:.026,sizeAttenuation:true}));dots.matrixAutoUpdate=false;arm.add(dots);paper(.32);
   const beam=add('beam',new T.PlaneGeometry(70,52).rotateY(Math.PI/2).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xff5a4a,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}),false);
   const {path}=run.fit,from=new T.Vector3(),to3=new T.Vector3(),qa=new T.Quaternion(),qb=new T.Quaternion(),one=new T.Vector3(),m=new T.Matrix4(),set=(i,p,q)=>{const a=path[i];m.set(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],a[10],a[11],0,0,0,1);m.decompose(p,q,one)};
   play(5200,t=>{
    const seen=Math.min(1,t/.42);g.setDrawRange(0,Math.floor(count*seen));beam.visible=seen<1;beam.position.x=to[3*Math.min(count-1,Math.floor(count*seen))];beam.position.z=16;
    const u=ease(Math.max(0,Math.min(1,(t-.5)/.46)))*(path.length-1),i=Math.min(path.length-2,Math.floor(u));
    set(i,from,qa);set(i+1,to3,qb);dots.matrix.compose(from.lerp(to3,u-i),qa.slerp(qb,u-i),one.set(1,1,1));dots.matrixWorldNeedsUpdate=true
   },()=>{beam.visible=false})
  },
  compare(){
   broken(true);const g=geometry(run.part.lost.tris);add('gone',g,glass(0xff5cc8),false);
   tag([[[run.paper.reach,0,24],'Missing',hues.lost],...(run.rows[0].state==='worn'?[[[-15,0,28],'Worn',hues.worn]]:[]),[[run.paper.springAt,0,12],'Changed',hues.changed]])
  },
  rebuild({copy}={}){
   if(copy){broken(true);tag([[[run.part.at,0,14],'Still broken',hues.lost],...(run.rows[0].state==='worn'?[[[13,0,28],'Still worn',hues.worn]]:[])]);return}
   const g=geometry(solid(sizes)),cut=new T.Plane(new T.Vector3(1,0,0),0),m=metal(),grow=metal({color:0x35dfc0,emissive:0x0c8f78,emissiveIntensity:.9});
   add('new',g,m);const lit=add('lit',g.clone(),grow,false);lit.scale.setScalar(1.0006);
   // Grow the missing end out of the break, then let it cool to plain metal.
   const at=x=>(x-MID)*K;m.clippingPlanes=[new T.Plane(new T.Vector3(-1,0,0),0)];grow.clippingPlanes=[cut,new T.Plane(new T.Vector3(-1,0,0),0)];grow.transparent=true;cut.constant=-at(run.part.at);m.clippingPlanes[0].constant=at(run.part.at);
   play(2400,t=>{const x=run.part.at+(sizes.reach+sizes.end+2-run.part.at)*ease(Math.min(1,t/.65));grow.clippingPlanes[1].constant=at(x);if(t>.65){m.clippingPlanes[0].constant=99;grow.opacity=1-(t-.65)/.35}},()=>{lit.visible=false;m.clippingPlanes=[]})
  },
  make(){
   // Every pocket opens upward, so the block can be cut away level by level.
   const top=30,w=sizes.reach+sizes.hub+sizes.end+8,d=60,mid=(sizes.reach+sizes.end-sizes.hub)/2,m=metal(),plane=new T.Plane(new T.Vector3(0,1,0),0);
   m.clippingPlanes=[plane];add('new',geometry(solid(sizes)),m);const block=add('block',new T.BoxGeometry(w,d,1),metal({color:0x98a3a9,roughness:.55}));tool.visible=true;
   const jaw=[-1,1].map(s=>{const j=add('jaw'+s,new T.BoxGeometry(w*.6,10,9),stage.steel.clone());j.position.set(mid,s*(d/2+5),-3.5);return j});
   play(9000,t=>{
    const z=Math.max(.02,top*(1-Math.min(1,t/.94)));block.scale.z=z;block.position.set(mid,0,z/2);block.visible=z>.1;plane.constant=-(z*K+world.position.y);
    const pass=t*17,row=pass%1,x=mid+(Math.floor(pass)%2?-1:1)*(row-.5)*w,y=Math.sin(pass*2.4)*d*.42;tool.position.set((x-MID)*K,z*K+world.position.y,-y*K)
   },()=>{tool.visible=false;block.visible=false;jaw.forEach(j=>j.visible=false);m.clippingPlanes=[]})
  },
  check({rows=[],seen}={}){
   add('new',geometry(solid(sizes)),metal());const list=rows.map(r=>r.key);let at=-1;
   play(520*list.length,t=>{const i=Math.min(list.length-1,Math.floor(t*list.length));if(at!==i){at=i;feature(list[i]);seen?.(i)}},()=>{feature('');seen?.(list.length)})
  },
  send(){
   add('new',geometry(solid(sizes)),metal()).position.z=5;
   const card=new T.MeshStandardMaterial({color:0xb08a5c,roughness:.95,side:T.DoubleSide}),foam=new T.MeshStandardMaterial({color:0x23292c,roughness:1}),box=show.box=new T.Group(),W=196,D=92,H=46,x=(sizes.reach+sizes.end-sizes.hub)/2;
   const slab=(w,d,h,px,py,pz,mat,rx=0,ry=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,d,h),mat);o.position.set(px,py,pz);o.rotation.set(rx,ry,0);o.castShadow=o.receiveShadow=true;box.add(o)};
   slab(W,D,2,0,0,0,card);slab(W-4,D-4,4,0,0,3,foam);for(const s of [-1,1]){slab(W,2,H,0,s*D/2,H/2,card);slab(2,D,H,s*W/2,0,H/2,card);slab(W,D*.42,1.5,0,s*(D/2+D*.2),H-5,card,-s*.32);slab(D*.42,D,1.5,s*(W/2+D*.2),0,H-5,card,0,s*.32)}
   box.position.x=x;arm.add(box);const o=show.new;play(1500,t=>{o.position.z=5+70*(1-ease(t))})
  }
 };
 const angles={arrive:[.5,.72,1],paper:[.12,1.25,.75],scan:[.45,.85,1],compare:[-.4,1.05,.95],rebuild:[.5,.85,1],make:[.55,.62,1],check:[.42,.95,.9],send:[.42,1.05,.9]};
 function go(k,data,o={}){
  const again=step===k;run=data.run;sizes=data.sizes;clear();step=k;
  stage.size=k==='send'?[7.4,2,4.4]:[4.5,.8,1.6];orbit.target.set(0,k==='send'?.5:.35,0);acts[k](o);
  again?draw():stage.look(...angles[k])
 }
 return {go,feature}
}
