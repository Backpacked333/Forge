import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {box,cyl,combine} from '../../../src/parts.js';
import {pad,words,mint,amber} from '../engine/forge.js';
import {hall} from '../sim/calls.js';
// The customer's building, cut open at two metres the way a plan is drawn. All of it is
// plain graphite, and any one thing in it can light up when our cell is in its way.
// Coordinates are the ones in sim/calls.js: x along the building, z from the back wall.
export function buildSite(){
 const root=new T.Group(),things={},M=(c,r=.6,m=.12)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),off=[-hall.x/2,-hall.z/2];root.position.set(off[0],0,off[1]);
 const thing=(id,at,name,build)=>{const g=new T.Group(),m={body:M(0x4a5963),cap:M(0x70808a,.5),dark:M(0x26313a,.5,.3)};for(const k in m)m[k].emissive.setHex(amber);for(const k in m)m[k].emissiveIntensity=0;build(g,m);combine(g);root.add(g);things[id]={g,m,at,name,heat:0};return g};
 // The floor slab, and the grid showing through it.
 const slab=new T.Mesh(new T.PlaneGeometry(hall.x+.6,hall.z+.6).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x3b4b55,roughness:.7,metalness:.05,transparent:true,opacity:.42,depthWrite:false}));slab.position.set(hall.x/2,.006,hall.z/2);slab.userData.shadow=false;root.add(slab);slab.renderOrder=-1;
 const rim=pad(hall.x+.6,hall.z+.6,{r:.1,line:.06,fill:0});rim.position.set(hall.x/2,.002,hall.z/2);rim.set(0xffffff,.12);root.add(rim);
 // Walls, cut low, with the cut face lighter.
 const F=hall.fire,D=hall.dock,h=1.3,run=(g,m,x0,x1,z0,z1)=>{const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;box(g,m.body,x,h/2,z,w,h,d);box(g,m.cap,x,h+.03,z,w,.06,d)};
 thing('wall',null,'Their wall',(g,m)=>{run(g,m,-.3,F.x-F.wide/2,-.3,0);run(g,m,F.x+F.wide/2,hall.x+.3,-.3,0);run(g,m,-.3,0,0,hall.z);run(g,m,hall.x,hall.x+.3,0,D.z0)});
 // The way out in a fire: a clear lane and an open door.
 const lane=thing('fire',[F.x,.1,D.z0*.62],'The fire exit',(g,m)=>{for(const s of [-1,1]){box(g,m.cap,F.x+s*(F.wide/2-.05),.022,D.z0/2,.1,.02,D.z0);box(g,m.cap,F.x+s*(F.wide/2+.08),1.05,-.15,.16,2.1,.34)}box(g,m.cap,F.x,2.12,-.15,F.wide+.32,.14,.34);for(let i=0;i<13;i++)box(g,m.body,F.x,.018,.9+i*1.05,2.1,.014,.14).rotation.y=.7});
 const exit=words('FIRE EXIT',{h:.62,color:'#c9d6db'});exit.rotation.set(-Math.PI/2,0,-Math.PI/2);exit.position.set(F.x,.045,8.6);root.add(exit);
 hall.columns.forEach(([x,z],i)=>thing('column'+i,[x,2,z],'A column',(g,m)=>{const c=hall.col;box(g,m.body,x,1.05,z,c*.34,2.1,c);for(const s of [-1,1])box(g,m.body,x+s*c*.42,1.05,z,c*.16,2.1,c);box(g,m.cap,x,2.12,z,c*1.02,.05,c*1.02);box(g,m.dark,x,.06,z,c*1.9,.12,c*1.9)}));
 // Loading dock: where their lorries are emptied.
 const dx=(D.x0+hall.x)/2,dz=(D.z0+D.z1)/2;thing('dock',[dx,.2,dz],'The loading dock',(g,m)=>{const w=hall.x-D.x0,d=D.z1-D.z0;for(const s of [-1,1])box(g,m.cap,dx,.022,dz+s*(d/2-.06),w,.02,.1);box(g,m.cap,D.x0+.05,.022,dz,.1,.02,d);box(g,m.dark,hall.x-.9,.07,dz,1.9,.14,2.6,.02);for(let i=0;i<6;i++)box(g,m.cap,hall.x-1.6+i*.28,.145,dz,.06,.012,2.4);for(const s of [-1,1]){cyl(g,m.cap,hall.x-1.9,.5,dz+s*1.5,.09,1,16)}
  for(const [x,z,n] of [[24.6,.7,2],[26.1,-.7,1]])for(let i=0;i<n;i++){box(g,m.dark,x,.08+i*.72,dz+z,1.1,.14,1);box(g,m.body,x,.42+i*.72,dz+z,1,.54,.9,.02)}});
 const dock=words('LOADING DOCK',{h:.55,color:'#c9d6db'});dock.position.set(27.6,.045,D.z1-.55);root.add(dock);
 // The power board. Our cable reaches fifteen metres from here.
 const B=hall.board;thing('power',[B.x-.4,2,B.z],'Their power board',(g,m)=>{box(g,m.body,B.x-.32,1,B.z,.6,2,1.5,.02);box(g,m.cap,B.x-.32,2.03,B.z,.64,.05,1.54);for(const s of [-1,0,1]){box(g,m.dark,B.x-.635,1.05,B.z+s*.47,.02,1.6,.42);box(g,m.cap,B.x-.65,1.1,B.z+s*.47+.12,.02,.16,.03)}});
 // Three lathes in a row.
 const L=hall.busy[0];thing('lathes',[(L.x0+L.x1)/2,1.9,(L.z0+L.z1)/2],'Their lathes',(g,m)=>{for(const z of [6.7,9,11.3]){const x=(L.x0+L.x1)/2;box(g,m.dark,x,.2,z,4.9,.4,1.4,.03);box(g,m.body,x-.1,.95,z-.12,4.6,1.2,1.15,.05);box(g,m.cap,x-1.65,1.2,z-.02,1.25,1.34,1.36,.05);const o=new T.Mesh(new T.BoxGeometry(2.5,.62,.05),m.dark);o.position.set(x+.35,1.25,z+.44);o.rotation.x=-.24;g.add(o);box(g,m.cap,x+.35,.86,z+.52,2.6,.05,.08);box(g,m.cap,x+1.95,1.3,z+.3,.62,.8,.5,.03);box(g,m.dark,x+1.95,1.42,z+.56,.46,.36,.02);box(g,m.dark,x+2.55,.7,z-.1,.5,.5,.6);cyl(g,m.dark,x-1.65,1.1,z+.67,.24,.04,28).rotation.x=Math.PI/2}});
 const W=hall.busy[1];thing('benches',[(W.x0+W.x1)/2,1.2,(W.z0+W.z1)/2],'Their benches',(g,m)=>{for(const x of [10.6,13.6]){const z=(W.z0+W.z1)/2;for(const a of [-1,1])for(const b of [-1,1])box(g,m.dark,x+a*1.15,.42,z+b*.75,.09,.84,.09);box(g,m.cap,x,.88,z,2.6,.09,1.8,.02);box(g,m.body,x,.4,z,2.3,.05,1.5);box(g,m.body,x-.7,1.05,z+.4,.4,.26,.3,.02);box(g,m.dark,x-.7,1.2,z+.4,.46,.07,.12);box(g,m.dark,x+.5,1,z-.3,.9,.16,.6,.02);box(g,m.body,x,1.5,z-.82,2.4,1.1,.06);for(let i=0;i<7;i++)box(g,m.cap,x-1+i*.33,1.62-i%3*.14,z-.77,.07,.5,.03)}});
 const R=hall.busy[2];thing('racks',[(R.x0+R.x1)/2,2.1,(R.z0+R.z1)/2],'Their racks',(g,m)=>{for(const z of [1.1,2.65]){for(const x of [R.x0+.1,(R.x0+R.x1)/2,R.x1-.1])for(const s of [-1,1])box(g,m.cap,x,1,z+s*.38,.08,2,.08);for(let k=0;k<3;k++){box(g,m.cap,(R.x0+R.x1)/2,.2+k*.8,z,4.3,.07,.86);for(let i=0;i<6;i++)if((i*7+k*3+(z>2))%4)box(g,(i+k)%3?m.body:m.dark,R.x0+.5+i*.68,.46+k*.8,z,.56,.44+(i%2)*.08,.66,.02)}}});
 const tag=r=>r.why==='busy'?r.at.what:r.why==='column'?'column'+hall.columns.findIndex(([x,z])=>Math.abs(x-(r.at.x0+r.at.x1)/2)<.1&&Math.abs(z-(r.at.z0+r.at.z1)/2)<.1):r.why;
 return {root,things,tag,at:id=>{const t=things[id];return t?.at?new T.Vector3(t.at[0]+off[0],t.at[1],t.at[2]+off[1]):null},
  update(dt,hot){for(const id in things){const t=things[id];t.heat=T.MathUtils.damp(t.heat,id===hot?1:0,9,dt);for(const k in t.m)t.m[k].emissiveIntensity=t.heat*(k==='dark'?.12:.62)}exit.material.color.setHex(hot==='fire'?amber:0xffffff);dock.material.color.setHex(hot==='dock'?amber:0xffffff)}}
}
// The month, laid out on the floor in front of the cell in the same two rows as the panel.
// A quiet night lights up mint, and one when somebody had to come is amber.
export function buildNights(n=30,cols=15,front=4.95,pitch=.9){
 const root=new T.Group(),I=(g,m)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.userData.shadow=false;root.add(o);return o},base=I(new RoundedBoxGeometry(.82,.07,.82,2,.03).translate(0,.035,0),new T.MeshStandardMaterial({color:0x2b3b45,roughness:.5,metalness:.3})),top=I(new RoundedBoxGeometry(.7,.05,.7,2,.02).translate(0,.075,0),new T.MeshBasicMaterial());
 const at=(i,y=0)=>new T.Vector3((i%cols-(cols-1)/2)*pitch,y,front+Math.floor(i/cols)*pitch),rest=new T.Color(0x33454f),next=new T.Color(0x8ba3ad),quiet=new T.Color(mint).multiplyScalar(.95),call=new T.Color(amber).multiplyScalar(1.5),c=new T.Color(),M=new T.Matrix4(),k=new Float32Array(n);
 return {root,at,update(dt,month,upto,now){for(let i=0;i<n;i++){const on=i<upto||i===now&&month?.[i];k[i]=T.MathUtils.damp(k[i],on?1:0,on?11:30,dt);c.copy(i===now?next:rest).lerp(month?.[i]?call:quiet,k[i]);base.setMatrixAt(i,M.makeTranslation(at(i)));top.setMatrixAt(i,M.makeTranslation(at(i,.2*Math.sin(Math.PI*k[i])+.04*k[i])));top.setColorAt(i,c)}for(const o of [base,top])o.instanceMatrix.needsUpdate=true;top.instanceColor.needsUpdate=true}}
}
