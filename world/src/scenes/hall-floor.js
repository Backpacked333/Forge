import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {box,combine} from '../../../src/parts.js';
import {pad,words,pool,mint,amber} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
import {fixtures,sledge,robot,crowd,millX,millZ,railZ,long,deep,seconds} from './cells-unit.js';
// The floor of our own hall, in metres. Work crosses it from left to right: the door, the
// pallets waiting for a first part, the first-part mills, the pallets waiting for a cell,
// the cells, and out. Three rows deep, with one spare of each machine out in front.
const V=(...a)=>new T.Vector3(...a),{damp}=T.MathUtils;
export const rows=[-8.4,0,8.4],yard=18.2,X={door:-24.5,wait1:-18.6,first:-11.2,wait2:-5.1,cell:5.6,out:15.2,ship:19.4},N=3;
export const place={cell:rows.map(z=>V(X.cell,0,z)),mill:rows.map(z=>V(X.first,0,z))},spare={cell:V(X.cell,0,yard),mill:V(X.first,0,yard)};
export const slots=(()=>{const lay=(cx,cols,pitch)=>{const l=[];for(let r=0;r<20;r++)for(let c=0;c<cols;c++)l.push([cx+((cols-1)/2-c)*pitch,-9.8+r*1.08,Math.abs(-9.8+r*1.08-2.4)+c*2.2]);l.sort((a,b)=>a[2]-b[2]);return [0,1,2].flatMap(y=>l.map(([x,z])=>V(x,y*.62,z)))};const out=[];for(let y=0;y<2;y++)for(let r=0;r<12;r++)for(let c=0;c<5;c++)out.push(V(17.5+c*1.1,y*.62,-3.6+r*1.12));return {door:lay(X.wait1,5,1.1),cell:lay(X.wait2,3,1.1),out}})();

// Pallets. One design each: mint while it moves, amber while it waits.
export function pallets(n){
 const root=new T.Group(),I=(g,m)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;root.add(o);return o},slab=[];for(const x of [-.33,0,.33])slab.push(new T.BoxGeometry(.13,.1,.92).translate(x,.05,0));slab.push(new T.BoxGeometry(.94,.05,.94).translate(0,.125,0));
 const base=I(mergeGeometries(slab),new T.MeshStandardMaterial({color:0x26333b,roughness:.5,metalness:.3})),rim=I(new T.BoxGeometry(.98,.045,.98).translate(0,.13,0),new T.MeshBasicMaterial({color:0xffffff})),load=I(new RoundedBoxGeometry(.74,.4,.74,2,.03).translate(0,.355,0),new T.MeshStandardMaterial({roughness:.45,metalness:.15}));
 rim.userData.shadow=false;const M=new T.Matrix4(),glow={wait:new T.Color(amber).multiplyScalar(1.5),go:new T.Color(mint).multiplyScalar(1.6),dim:new T.Color(0x4a5a63)},tone={wait:new T.Color(0xff9a3c),go:new T.Color(0xcfeee6),dim:new T.Color(0x5b6a73)};let k=0;
 return {root,start(){k=0},put(p,kind){if(k>=n)return;M.makeTranslation(p.x,p.y,p.z);for(const o of [base,rim,load])o.setMatrixAt(k,M);rim.setColorAt(k,glow[kind]);load.setColorAt(k,tone[kind]);k++},end(){for(const o of [base,rim,load]){o.count=k;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}}
}

export function buildFloor(small){
 const root=new T.Group(),lit=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});
 // The slab, its edge light, and roads of powered tiles, as on the original floor.
 const x0=-23.2,x1=23,z0=-13,z1=13.4,slab=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x33434d,roughness:.62,metalness:.08,transparent:true,opacity:.5,depthWrite:false}));slab.position.set((x0+x1)/2,.006,(z0+z1)/2);slab.renderOrder=-1;slab.userData.shadow=false;root.add(slab);
 const edge=pad(x1-x0,z1-z0,{r:.3,line:.09,fill:0});edge.position.copy(slab.position);edge.set(mint,.75);root.add(edge);
 const trim=lit(mint,.55),cells=new Set(),road=(a,b,c,d)=>{for(let x=a;x<=c+1e-6;x++)for(let z=b;z<=d+1e-6;z++)cells.add(x.toFixed(1)+','+z.toFixed(1))};road(-25.2,2.4,-22.2,2.4);road(-15.2,-9.6,-15.2,11.4);for(const z of rows){road(-14.2,z+2.4,-8.2,z+2.4);road(-1.2,z+4.2,14.8,z+4.2)}road(-8.2,-9.6,-8.2,11.4);road(-2.2,-7.6,-2.2,12.4);road(15.8,-9.6,15.8,12.4);
 {const list=[...cells].map(s=>s.split(',').map(Number)),parts=[[0x1a262d,.98,.05,.98,.025,0],[0x55666f,.9,.03,.9,.06,0],[0x26333b,.74,.02,.74,.08,0]],m=new T.Matrix4();for(const [c,w,h,d,y] of parts){const o=new T.InstancedMesh(new T.BoxGeometry(w,h,d).translate(0,y,0),new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.35}),list.length);o.frustumCulled=false;o.userData.shadow=false;list.forEach(([x,z],i)=>o.setMatrixAt(i,m.makeTranslation(x,0,z)));root.add(o)}
  const e=new T.InstancedMesh(new T.BoxGeometry(.2,.012,.03),trim,list.length*2);e.frustumCulled=false;e.userData.shadow=false;list.forEach(([x,z],i)=>{e.setMatrixAt(i*2,m.makeTranslation(x-.3,.096,z+.3));e.setMatrixAt(i*2+1,m.makeTranslation(x+.3,.096,z-.3))});root.add(e)}
 // The door at one end and the packing bench at the other.
 const door=new T.Group(),white=new T.MeshStandardMaterial({color:0xe2e9ec,roughness:.38,metalness:.2}),dark=new T.MeshStandardMaterial({color:0x18242b,roughness:.42,metalness:.42});for(const s of [-1,1]){box(door,white,0,1.6,s*1.7,.5,3.2,.42,.03);box(door,lit(mint,1.5),.26,1.7,s*1.7,.02,2.4,.06)}box(door,white,0,3.35,0,.56,.5,3.86,.03);box(door,dark,.2,3.35,0,.2,.3,3,.02);combine(door);door.position.set(x0,0,2.4);root.add(door);const name=words('FORGE',{h:.5,flat:false,color:'#0f8f7b',weight:800});name.rotation.y=-Math.PI/2;name.position.set(x0-.31,3.35,2.4);root.add(name);
 const ship=machine('ship',X.ship+.3,rows[0]-.9);root.add(ship.root);
 // Amber means trouble on this floor, so the cartons go pale.
 ship.root.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.color)return;const g=o.geometry=o.geometry.clone(),c=g.attributes.color,k=new T.Color(),q={};for(let i=0;i<c.count;i++){k.fromBufferAttribute(c,i).getHSL(q);if(q.h>.03&&q.h<.17&&q.s>.2)c.setXYZ(i,...k.setHSL(.56,.1,Math.min(.62,q.l*1.5)).toArray())}});
 const label=(t,x,z,h=.95)=>{const w=words(t,{h,color:'#d6e4ea'});w.position.set(x,.03,z);root.add(w);return w};const front=[label('WAITING',X.wait1,12.5),label('FIRST PARTS',X.first,12.5)];label('WAITING',X.wait2,12.5,.72);label('CELLS',X.cell,12.95,.62);label('OUT',X.ship+.3,12.5);const bring=[label('SPARE MILL',X.first,yard+5.2,.8),label('SPARE CELL',X.cell,yard+4.6,.8)];
 // Places for machines, and a light on the floor under each one that works.
 const pads={cell:[],mill:[]},pools={cell:[],mill:[]};for(const k of ['cell','mill'])for(let i=0;i<=N;i++){const at=i<N?place[k][i]:spare[k],w=k==='cell'?long:5,d=k==='cell'?deep:6.8,p=pad(w,d,{line:.09,fill:.12}),l=pool(w*1.15,d*1.35,mint,.22);p.position.set(at.x,0,at.z+(k==='cell'?0:.95));l.position.set(at.x,.02,at.z+1);p.set(0xffffff,.1);l.visible=false;root.add(p,l);pads[k].push(p);pools[k].push(l)}
 // Machines, each kind drawn once and stamped wherever it stands.
 const mill=machine('cnc'),man=machine('person'),rob=machine('arm'),sled={root:sledge()},fix={root:fixtures()},C={mill:crowd(mill,(N+1)*4),man:crowd(man,N+1,{min:.05}),arm:crowd(rob,N+1,{min:.09}),sled:crowd(sled,N+1),fix:crowd(fix,N+1)};for(const k in C)root.add(C[k].root);
 // The strips on a mill say what it is doing. Find them by asking the machine to change.
 const basics=[];mill.root.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial&&!basics.includes(o.material))basics.push(o.material)});mill.update(0,{mode:'idle'});const a=basics.map(m=>m.color.getHex());mill.update(0,{mode:'running',phase:.5});const sign=basics.find((m,i)=>m.color.getHex()!==a[i]),strip=o=>o.material===sign,tones={on:new T.Color(mint).multiplyScalar(2),off:new T.Color(0x33444d),bad:new T.Color(amber).multiplyScalar(1.9)};
 // Every machine that can be moved. `on` is whether it stands in the hall. The spare in the
 // yard is the last of each kind and never runs out.
 const things=[];for(const k of ['cell','mill'])for(let i=0;i<=N;i++)things.push({k,i,on:false,held:false,pos:spare[k].clone(),want:spare[k].clone(),show:i===N,lift:0,busy:0,clock:i*7.3+(k==='mill'?2:0)});
 let time=0;const of=(k,i)=>things.find(t=>t.k===k&&t.i===i),M=new T.Matrix4(),A=new T.Matrix4(),B=new T.Matrix4(),used={},put=(k,at,tone)=>{const i=used[k]++;C[k].stamp(i,at);if(tone)C[k].tint(i,tone,strip)};
 return {root,things,of,pads,bring,front,
  update(dt,now,{plan=true,home=false,dark=0,yard:open=1}={}){
   // Once everybody has gone home nothing turns, and only the strips and the outlines are lit.
   if(!home)time=now;edge.set(mint,.75*(1-.7*dark));trim.color.setHex(mint).multiplyScalar(.55*(1-.7*dark));for(const k in C)used[k]=0;ship.update(time,{phase:(time*.2)%1,mode:home?'idle':'running'});
   mill.update(time,{phase:(time*.11)%1,mode:home?'idle':'running',product:1});sign.color.setRGB(1,1,1);man.update(time,{mode:plan?'check':'service'});
   for(const t of things){
    const far=Math.hypot(t.want.x-t.pos.x,t.want.z-t.pos.z),v=t.held?14:3.4;t.pos.x=damp(t.pos.x,t.want.x,v,dt);t.pos.z=damp(t.pos.z,t.want.z,v,dt);t.lift=damp(t.lift,t.held?4.4:far>.6?4.4:0,t.held||far>.6?9:6,dt);
    const work=t.on&&t.lift<.5;if(!t.on&&t.i<N&&!t.held&&far<.8)t.show=false;if(work&&t.busy>.02)t.clock+=dt*(.6+t.busy);
    const p=pads[t.k][t.i],l=pools[t.k][t.i];if(t.i<N){p.set(work?t.busy>.02||home&&t.k==='mill'?mint:amber:p.userData.hot?mint:0xffffff,work||p.userData.hot?1:.14);l.visible=work;l.material.color.setHex(t.busy>.02?mint:amber);l.material.opacity=t.busy>.02?.16+.1*t.busy:.14}else{p.set(0xffffff,.22*open);p.visible=open>.01}
    if(!t.show||t.i===N&&open<=.01&&!t.held)continue;
    const W=M.makeTranslation(t.pos.x,t.lift,t.pos.z),tone=!t.on||home&&t.k==='mill'?tones.off:t.busy>.02?tones.on:tones.bad,at=(x,y,z)=>A.multiplyMatrices(W,B.makeTranslation(x,y,z));
    if(t.k==='cell'){put('fix',W);for(const x of millX)put('mill',at(x,0,millZ),tone);const q=robot(t.clock%seconds);put('sled',at(q.x,0,railZ));rob.update(time,{pose:[q.r,q.y,q.yaw,0,0,-q.yaw]});put('arm',at(q.x,.33,railZ))}
    // A first-part mill has somebody in front of it, all day. That is why it is the slow one.
    else{put('mill',W,tone);if(work&&!home)put('man',A.multiplyMatrices(W,B.makeRotationY(Math.PI*.93).setPosition(-.5,0,3.55)))}}
   for(const k in C)for(const [,q] of C[k].list)q.count=used[k]}}
}
