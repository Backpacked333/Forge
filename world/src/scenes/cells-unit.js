import * as T from 'three';
import {box,cyl,combine,plate} from '../../../src/parts.js';
import {pool,mint} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
import {cell} from '../sim/calls.js';
// One FORGE cell, 14 by 7 metres: three mills in a row, one robot on a rail in front of
// them, a gauge, trays, its own air and a gate. "Sell the machine" sets one down in a
// customer's building, "Sell the part" fills a hall with them.
const V=(...a)=>new T.Vector3(...a),{lerp,smoothstep}=T.MathUtils,M=(color,metalness,roughness,o={})=>new T.MeshStandardMaterial({color,metalness,roughness,...o});
export const millX=[-4.55,0,4.55],millZ=-1.22,railZ=1.4,frontZ=2.86,gaugeX=-5,trayX=[-2.4,-.1],long=cell.long,deep=cell.deep;
const deck=.36,reachDown=.236,tall=.12,tableY=.86,gaugeY=.917,lit=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});

// Everything in the cell that is not a machine from the original hall.
export function fixtures(){
 const g=new T.Group(),dark=M(0x18242b,.42,.42),steel=M(0x66757e,.7,.34),alu=M(0xb9c5cb,.8,.27),pearl=M(0xe2e9ec,.2,.38),rubber=M(0x0b1014,.05,.7),stone=M(0x242e34,.1,.24),jade=lit(mint,1.5),teal=M(0x0fb79f,.35,.35);
 // The rail: covers, rack and a mint line along its length.
 box(g,dark,.1,.09,railZ,13,.18,.96);for(const s of [-1,1]){box(g,steel,.1,.2,railZ+s*.36,13,.07,.14);box(g,alu,.1,.247,railZ+s*.36,13,.03,.06)}box(g,jade,.1,.13,railZ+.486,12.9,.03,.012);
 for(let i=0;i<65;i++)box(g,i%2?rubber:steel,-6.3+i*.2,.2,railZ,.17,.03,.34);
 // The gauge: a stone block, a bridge and a lens over it.
 const G=gaugeX;box(g,pearl,G,.36,frontZ,1.3,.72,1,.03);box(g,dark,G,.4,frontZ+.505,.9,.4,.02);box(g,stone,G,.79,frontZ,1.36,.14,1.06,.012);for(const s of [-1,1]){box(g,alu,G+s*.6,1.38,frontZ+.2,.12,1.06,.16,.02);box(g,jade,G+s*.6,1.2,frontZ+.29,.03,.5,.012)}
 box(g,pearl,G,1.95,frontZ+.2,1.42,.22,.28,.03);cyl(g,alu,G,.88,frontZ,.2,.05,40);box(g,dark,G,1.72,frontZ,.2,.26,.2,.02);cyl(g,alu,G,1.56,frontZ,.075,.08,28);plate(g,'GAUGE',G,1.95,frontZ+.345,.5,.13);
 // Trays: blanks in, good parts out.
 for(const [i,x] of trayX.entries()){for(const a of [-1,1])for(const b of [-1,1])box(g,steel,x+a*.68,.39,frontZ+b*.5,.07,.78,.07);box(g,dark,x,.79,frontZ,1.54,.07,1.16,.012);box(g,steel,x,.3,frontZ,1.4,.04,1.04);box(g,i?pearl:M(0x33424b,.3,.5),x,.835,frontZ,1.46,.02,1.08);for(const s of [-1,1]){box(g,i?pearl:steel,x,.88,frontZ+s*.53,1.46,.1,.03);box(g,i?pearl:steel,x+s*.72,.88,frontZ,.03,.1,1.08)}plate(g,i?'GOOD PARTS':'BLANKS',x,.64,frontZ+.545,.9,.14)}
 // The control cabinet and the air: one tank, one pipe to the mills.
 const C=5.7,A=2.3;box(g,pearl,C,.64,frontZ+.1,1.3,1.28,.62,.03);box(g,dark,C,.62,frontZ+.42,1.12,.9,.02);box(g,jade,C,1.2,frontZ+.42,1.12,.03,.012);box(g,lit(0x7fd8d0,.5),C-.28,.86,frontZ+.435,.4,.26,.012);for(let i=0;i<4;i++)box(g,steel,C,.32+i*.09,frontZ+.435,.94,.03,.012);
 cyl(g,pearl,A,.8,frontZ,.34,1.1,40);cyl(g,alu,A,1.39,frontZ,.28,.1,40);cyl(g,alu,A,.2,frontZ,.28,.14,40);box(g,dark,A,.07,frontZ,.9,.14,.76,.01);cyl(g,teal,A,1.1,frontZ,.346,.05,40);box(g,steel,A,1.52,frontZ,.06,.2,.06);box(g,steel,A,1.6,frontZ-.6,.06,.06,1.24);
 // The gate at the end of the rail, with its switch.
 for(const s of [-1,1]){box(g,dark,6.86,1.05,railZ+s*.92,.09,2.1,.09);box(g,jade,6.86,1.9,railZ+s*.92,.095,.18,.095)}box(g,dark,6.86,2.07,railZ,.07,.07,1.84);for(const y of [.14,1.06])box(g,alu,6.86,y,railZ,.04,.05,1.7);box(g,pearl,6.86,1.15,railZ+1.02,.16,.24,.14,.02);
 for(const x of [6.86])for(const z of [2.5,3.35])box(g,dark,x,1.05,z,.07,2.1,.07);box(g,dark,6.86,2.07,2.92,.05,.05,.86);
 combine(g);const glass=new T.Mesh(new T.BoxGeometry(.02,1.8,1.74),new T.MeshStandardMaterial({color:0x8fc7cf,transparent:true,opacity:.14,roughness:.1,metalness:.4,depthWrite:false}));glass.position.set(6.86,1.06,railZ);g.add(glass);return g
}
// The sledge the robot stands on.
export function sledge(){const g=new T.Group(),dark=M(0x18242b,.42,.42),steel=M(0x66757e,.7,.34);box(g,dark,0,.285,0,2.1,.09,.94,.02);box(g,lit(mint,1.4),0,.285,.476,2.04,.03,.012);for(const s of [-1,1])box(g,steel,s*.86,.38,0,.26,.12,.7,.02);combine(g);return g}

// Where the robot is at a share u of its round, and what it does there: empty a mill,
// measure the part, put it down, fetch a blank and fill the mill again.
const to=(x,y,z,lift=0)=>({yaw:Math.atan2(-z,x),r:Math.hypot(x,z),y:y+tall+reachDown-deck+.03+lift}),rest={yaw:.9,r:1.24,y:1.42},door={yaw:Math.PI/2,r:1.35,y:1.36},inMill=l=>to(0,1.12,millZ-railZ+.02,l),front=(dx,y,l)=>to(dx,y,frontZ-railZ,l),slot=n=>[(n%4-1.5)*.33,(Math.floor(n/4)%3-1)*.32];
const stops=(i,n)=>{const m=millX[i],a=slot(8+n),b=slot(8-n);return [[0,m,rest],[.5,m,door],[.6,m,inMill(.2)],[.35,m,inMill(0)],[.35,m,inMill(.2),'part'],[.6,m,door,'part'],[1.3,gaugeX+1,rest,'part'],[.6,gaugeX+1,front(-1,gaugeY,.3),'part'],[.4,gaugeX+1,front(-1,gaugeY,0),'part'],[.4,gaugeX+1,front(-1,gaugeY,.12)],[1.8,gaugeX+1,rest],[.6,gaugeX+1,front(-1,gaugeY,.12)],[.3,gaugeX+1,front(-1,gaugeY,0)],[.4,gaugeX+1,front(-1,gaugeY,.3),'part'],
 [1,-1.2,front(1.1+a[0],tableY,.4),'part'],[.4,-1.2,to(1.1+a[0],tableY,frontZ-railZ+a[1],0),'part'],[.4,-1.2,front(1.1+a[0],tableY,.4)],[.8,-1.2,front(-1.2+b[0],tableY,.4)],[.4,-1.2,to(-1.2+b[0],tableY,frontZ-railZ+b[1],0)],[.4,-1.2,front(-1.2+b[0],tableY,.4),'raw'],[1.3,m,door,'raw'],[.6,m,inMill(.2),'raw'],[.4,m,inMill(0),'raw'],[.35,m,inMill(.2)],[.6,m,door],[.4,m,rest]]};
const rounds=millX.map((_,i)=>{let t=0;return stops(i,i).map(([d,x,p,h])=>({t:t+=d,x,p,h}))}),round=rounds[0].at(-1).t;
export const seconds=round*3;
export function robot(clock){
 const i=Math.floor(clock/round)%3,t=clock%round,k=rounds[i];let n=1;while(n<k.length-1&&k[n].t<t)n++;const a=k[n-1],b=k[n],f=smoothstep((t-a.t)/(b.t-a.t||1),0,1);
 return {mill:i,t,x:lerp(a.x,b.x,f),r:lerp(a.p.r,b.p.r,f),y:lerp(a.p.y,b.p.y,f),yaw:lerp(a.p.yaw,b.p.yaw,f),held:b.h||null,gauge:n>8&&n<13,measuring:n===10,good:8+i+(n>15),blanks:9-i-(n>18),open:t<3?Math.min(smoothstep(t,.05,.5),1-smoothstep(t,2.3,2.7)):t>k[20].t-.5?Math.min(smoothstep(t,k[20].t-.4,k[20].t),1-smoothstep(t,k[24].t-.2,k[24].t+.3)):0,empty:t>k[3].t&&t<k[22].t}
}
// How long ago each mill was loaded, as a share of its cut.
export const cutting=(clock,i)=>{const full=rounds[0][24].t,since=((clock-i*round-full)%seconds+seconds)%seconds;return since<seconds-full?since/(seconds-full):0};

// The live cell: everything moves. set() takes {clock,stop:[fault id or null]}.
export function buildCell(){
 const root=new T.Group(),mills=[],doorGlass=new T.MeshStandardMaterial({color:0x7fb0bd,transparent:true,opacity:.15,roughness:.08,metalness:.5,depthWrite:false}),alu=M(0xb9c5cb,.8,.27),done=M(0xd3dde2,.75,.24),raw=M(0x7d8a92,.55,.5);
 const solid=new T.BoxGeometry(.34,tall,.24).translate(0,tall/2,0),ring=new T.CylinderGeometry(.075,.085,.05,28).translate(0,tall+.02,0),part=()=>{const g=new T.Group(),a=new T.Mesh(solid,raw),b=new T.Mesh(ring,done);g.add(a,b);g.show=k=>{g.visible=!!k;b.visible=k==='part';a.material=k==='part'?done:raw};g.show(null);return g};
 root.add(fixtures());
 millX.forEach((x,i)=>{const b=machine('cnc',x,millZ);root.add(b.root);b.root.getObjectByName('Interlock').visible=false;const g=b.root,doors=[-1,1].map(s=>{const d=new T.Group();d.position.set(s*.71,1.56,1.17);for(const a of [-.68,.68])box(d,alu,a,0,0,.05,1.76,.035);for(const a of [-.86,.86])box(d,alu,0,a,0,1.4,.05,.035);combine(d);d.add(new T.Mesh(new T.PlaneGeometry(1.32,1.68),doorGlass));g.add(d);return d}),seat=part(),pal=g.getObjectByName('C-axis pallet'),h=new T.Group();h.scale.setScalar(1000);h.position.y=147;h.add(seat);pal.add(h);const glow=pool(5,4,mint,.2);glow.position.set(x,.02,1.6);root.add(glow);plate(g,'0'+(i+1),-.05,2.655,1.29,.42,.2,'#0e191f','#eef6fa');mills.push({b,doors,seat,glow})});
 const car=new T.Group(),arm=machine('arm');car.position.z=railZ;arm.root.position.y=deck-.03;car.add(sledge(),arm.root);root.add(car);const hold=part();hold.position.y=-reachDown-tall;arm.root.getObjectByName('J6 | tool changer').add(hold);const onGauge=part();onGauge.position.set(gaugeX,gaugeY,frontZ);root.add(onGauge);
 const beam=new T.Mesh(new T.ConeGeometry(.26,.66,36,1,true),new T.MeshBasicMaterial({color:mint,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));beam.position.set(gaugeX,1.22,frontZ);root.add(beam);
 // What is already on the trays.
 const lots=trayX.map((x,k)=>{const o=new T.InstancedMesh(solid,k?done:raw,12),m=new T.Matrix4();for(let i=0;i<12;i++){const [a,b]=slot(i);o.setMatrixAt(i,m.makeTranslation(x+a,tableY,frontZ+b))}o.count=k?8:9;o.frustumCulled=false;root.add(o);return o});
 // The eight places a night can go wrong, and what is added there to stop it.
 const sites={chip:V(millX[0],1.35,.5),nest:V(millX[1],2.05,.5),cutter:V(millX[2],1.7,.5),drop:V(trayX[1],1.15,frontZ),gate:V(6.86,1.4,railZ+.9),air:V(2.3,1.15,frontZ+.35),probe:V(gaugeX,1.6,frontZ+.2),arm:V(0,1.3,railZ)},added={},jade=lit(mint,1.7),white=M(0xe2e9ec,.2,.38),dark=M(0x18242b,.42,.42),ray=(r,h)=>new T.Mesh(new T.ConeGeometry(r,h,30,1,true),new T.MeshBasicMaterial({color:mint,transparent:true,opacity:.09,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
 for(const id in sites){const g=new T.Group();g.visible=false;(id==='arm'?car:root).add(g);added[id]=g}
 for(const x of millX){for(const s of [-1,1]){box(added.chip,dark,x+s*.42,1.5,.02,.07,.3,.07);box(added.chip,jade,x+s*.42,1.33,.02,.05,.05,.05);const c=ray(.1,.42);c.position.set(x+s*.26,1.24,-.35);c.rotation.z=s*.9;added.chip.add(c)}
  box(added.nest,white,x+.62,2.24,.2,.24,.18,.24,.02);box(added.nest,jade,x+.62,2.14,.2,.14,.03,.14);const c=ray(.2,.7);c.position.set(x+.42,1.8,-.1);c.rotation.z=.45;added.nest.add(c);
  box(added.cutter,dark,x,3.42,.62,1.9,.1,.34);for(let i=0;i<8;i++){cyl(added.cutter,white,x-.8+i*.23,3.56,.62,.06,.2,18);cyl(added.cutter,jade,x-.8+i*.23,3.72,.62,.03,.14,12)}}
 for(const s of [-1,1])box(added.drop,jade,trayX[1]+s*.72,.95,frontZ,.05,.05,1.1);box(added.gate,white,6.86,1.55,railZ+1.02,.18,.26,.16,.02);box(added.gate,jade,6.86,1.55,railZ+1.11,.1,.1,.02);cyl(added.air,white,3.2,.8,frontZ,.34,1.1,40);cyl(added.air,jade,3.2,1.1,frontZ,.35,.06,40);box(added.probe,jade,gaugeX,2.1,frontZ+.2,1.1,.06,.2);cyl(added.arm,jade,0,.62,0,.46,.05,48);
 const S={root,mills,car,arm,sites,added,update(clock,{stopped=false,mode='running'}={}){
  const r=robot(clock);car.position.x=r.x;arm.update(clock,{pose:[r.r,r.y,r.yaw,0,0,-r.yaw]});hold.show(r.held);onGauge.show(r.gauge?'part':null);beam.visible=r.measuring&&!stopped;sites.arm.x=r.x;lots[0].count=r.blanks;lots[1].count=r.good;
  mills.forEach((m,i)=>{const at=r.mill===i,c=cutting(clock,i),busy=!at&&c>0;m.b.update(stopped?0:clock+i*2.7,{phase:busy?c:0,mode:stopped?'setup':mode==='idle'?'idle':busy?'running':'idle',product:2,top:147+tall*1000*(1.05-.5*c)});m.b.root.getObjectByName('Interlock').visible=false;m.seat.show(at&&r.empty?null:at&&r.t<3?'part':at?'raw':c>.93?'part':'raw');const o=at?r.open:0;m.doors.forEach((d,k)=>d.position.x=(k?1:-1)*(.71+o*.9));m.glow.material.color.setHex(stopped?0xffa14a:mint);m.glow.material.opacity=mode==='idle'?.05:.2})}};
 S.update(0);return S
}

// One machine in many places. Every piece becomes one instanced mesh, so a whole hall
// of machines is drawn for the price of one. stamp() copies the pose it has right now.
export function crowd(m,n,{min=0}={}){
 const root=new T.Group(),list=[],P=new T.Matrix4(),none=new T.Matrix4().makeScale(0,0,0),src=m.root;src.position.set(0,0,0);src.rotation.set(0,0,0);src.updateMatrixWorld(true);
 src.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;if(min){o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()<min)return}const q=new T.InstancedMesh(o.geometry,o.material,n);q.frustumCulled=false;for(let i=0;i<n;i++)q.setMatrixAt(i,none);if(o.userData.shadow!==undefined)q.userData.shadow=o.userData.shadow;list.push([o,q]);root.add(q)});
 const shown=o=>{for(;o&&o!==src;o=o.parent)if(!o.visible)return false;return true};
 return {root,list,stamp(i,at){if(at)src.updateMatrixWorld(true);for(const [o,q] of list){q.setMatrixAt(i,at&&shown(o)?P.multiplyMatrices(at,o.matrixWorld):none);q.instanceMatrix.needsUpdate=true}},
  // Pieces that glow in the original's signal colour can be given one of their own.
  tint(i,color,pick){for(const [o,q] of list)if(pick(o)){q.setColorAt(i,color);q.instanceColor.needsUpdate=true}}}
}
