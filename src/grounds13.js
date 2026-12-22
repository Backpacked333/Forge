import * as T from 'three';
import {canvas} from './parts.js';
// Everything outside the nine halls: yard, roads, docks, lamps, neighbours.
// Static pieces share four instanced batches. Only traffic updates per frame.
const V=(x,y,z)=>new T.Vector3(x,y,z),hidden=new T.Object3D(),tone=new T.Color();
export const dusk={sky:0x16252f,tint:new T.Color(0x142530)};
function field(root,geo,mat,shadow){
 const list=[];
 const put=(x,y,z,w,h,d,c,yaw=0,rx=0)=>list.push([x,y,z,w,h,d,c,yaw,rx]);
 put.done=()=>{const m=new T.InstancedMesh(geo,mat,list.length);m.userData.shadow=shadow;m.frustumCulled=false;
  list.forEach(([x,y,z,w,h,d,c,yaw,rx],i)=>{hidden.position.set(x,y,z);hidden.rotation.set(rx,yaw,0,'YXZ');hidden.scale.set(w,h,d);hidden.updateMatrix();m.setMatrixAt(i,hidden.matrix);m.setColorAt(i,tone.set(c))});
  root.add(m);return m};
 return put
}
export function glowMap(){return canvas(128,128,(c)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffa0');g.addColorStop(.6,'#ffffff2c');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)})}
export function createGrounds(scene){
 const root=new T.Group();root.name='Campus grounds';scene.add(root);
 // 1 px = 0.25 m. Roads, bays and markings are painted, not modelled.
 const S=2048,span=512,k=S/span;
 const map=canvas(S,S,(c)=>{
  const r=(clr,x,z,w,d)=>{c.fillStyle=clr;c.fillRect((x-w/2+span/2)*k,(z-d/2+span/2)*k,w*k,d*k)};
  r('#26343a',0,0,span,span);
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<5200;i++){c.fillStyle=rnd()<.5?'#ffffff06':'#0000000d';const q=rnd()*34+4;c.fillRect(rnd()*S,rnd()*S,q,q*(.3+rnd()))}
  // Lawns between plots, then the service yard and ring road.
  for(let x=-200;x<=200;x+=100)for(let z=-200;z<=200;z+=100)r('#1f3530',x,z,84,84);
  r('#35444c',0,1.5,172,150);r('#3b4a52',0,1.5,136,108);
  const road=(x,z,w,d)=>{r('#465258',x,z,w+1.6,d+1.6);r('#29343a',x,z,w,d)};
  for(const s of [-1,1]){road(s*92,0,11,span);road(0,1.5+s*81,span,11)}
  for(const s of [-1,1]){for(let j=-span/2;j<span/2;j+=6){r('#c9d2ce',s*92,j,.32,2.7);r('#c9d2ce',j,1.5+s*81,2.7,.32)}
   r('#29343a',s*92,1.5-81,11,11);r('#29343a',s*92,1.5+81,11,11)}
  for(let i=0;i<13;i++){const x=-54+i*9;r('#d9b25b',x-3.9,60,.22,17);r('#d9b25b',x+3.9,60,.22,17);r('#d9b25b',x,68.4,7.9,.22)}
  for(const s of [-1,1])for(let j=-9;j<10;j++)r('#aebbb9',s*79,1.5+j*5.2,9,.2);
  r('#8ea19f',0,55.4,130,.3)
 });map.anisotropy=8;
 const floor=new T.Mesh(new T.PlaneGeometry(span,span),new T.MeshStandardMaterial({map,color:0xaebcc4,roughness:.82,metalness:.12}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.36;floor.userData.shadow=false;root.add(floor);
 const skirt=new T.Mesh(new T.RingGeometry(250,1500,48),new T.MeshStandardMaterial({color:0x15232a,roughness:1}));skirt.rotation.x=-Math.PI/2;skirt.position.y=-.5;skirt.userData.shadow=false;root.add(skirt);
 const matte=new T.MeshStandardMaterial({roughness:.6,metalness:.2}),lamp=new T.MeshBasicMaterial({toneMapped:false});
 const box=field(root,new T.BoxGeometry(),matte,true),lit=field(root,new T.BoxGeometry(),lamp,false),round=field(root,new T.CylinderGeometry(.5,.5,1,18),matte,true),leaf=field(root,new T.IcosahedronGeometry(.5,1),new T.MeshStandardMaterial({roughness:.95,flatShading:true}),true);
 const pool=field(root,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glowMap(),transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false}),false);
 // Campus envelope. Tall behind the camera's subject, cut low toward the viewer.
 const steel=0x6d7f89,panel=0x8a9ba4,dark=0x22313a;
 for(let i=0;i<63;i++){const x=-62+i*2;box(x,3.1,-49.2,1.92,6.9,.42,i%2?panel:0x7f919b);if(i%6===3)lit(x,4.7,-48.96,9.2,.8,.08,0x9fd4dc)}
 box(0,6.7,-49.2,126.4,.4,.9,dark);
 for(const s of [-1,1]){for(let j=0;j<50;j++)box(s*63.1,1.55,-48+j*2,.42,3.8,1.92,j%2?panel:0x7f919b);box(s*63.1,3.6,1.2,.9,.34,101,dark)}
 // Dispatch front with thirteen numbered doors and parked trailers.
 for(let i=0;i<13;i++){
  const x=-54+i*9;box(x-4.5,1.1,51.4,.5,2.9,1,dark);box(x,.35,51.7,6.2,1.35,1.4,0x3b4b54);
  for(const s of [-1,1])box(x+s*2.6,.5,52.6,.28,1.1,.3,0xe5a73a);
  lit(x,1.18,52.44,5,.09,.06,i%4===2?0xffa64a:0x35e0c1);
  if(i%4!==2&&i!==7)truck(x,59.4,0,i)
 }
 function truck(x,z,yaw,i){
  const c=Math.cos(yaw),s=Math.sin(yaw),at=(p,a,y,b,w,h,d,clr)=>p(x+a*c+b*s,y,z-a*s+b*c,w,h,d,clr,yaw);
  at(box,0,1.72,0,2.6,3,12.2,[0xd7dfe1,0xc2ccd0,0x99aab2][i%3]);at(box,0,.06,0,2.2,.32,12,dark);
  at(box,0,3.26,0,2.5,.1,12,0xb5c0c5);
  at(box,0,1.35,8.1,2.5,2.5,2.3,i%2?0x118d80:0x334650);at(box,0,2,9.05,2.2,.95,.5,0x0c1820);at(box,0,.3,8,2.4,.7,2.8,dark);
  for(const b of [-4.6,-3.4,6.9,8.6])for(const e of [-1,1])at(box,e*1.08,.1,b,.36,.95,.95,0x0b1115);
  for(const e of [-1,1]){at(lit,e*.86,.55,9.42,.34,.16,.06,0xfff3cf);at(lit,e*1.02,.7,-6.14,.18,.18,.06,0xff4434)}
 }
 // Lamps with warm pools along the yard and both roads.
 function post(x,z,yaw,h=9){round(x,h/2-.3,z,.22,h,.22,0x3a4851);const a=Math.sin(yaw),b=Math.cos(yaw);box(x+a*1.1,h-.3,z+b*1.1,.14,.12,2.3,0x3a4851,yaw);lit(x+a*2,h-.42,z+b*2,.62,.1,1.1,0xffdba2,yaw);pool(x+a*3,-.28,z+b*3,26,26,1,0xffc98a,0,-Math.PI/2)}
 for(let i=-6;i<=6;i++){post(i*22,1.5+74.4,0);post(i*22,1.5-74.4,Math.PI)}
 for(let i=-3;i<=3;i++){post(85.2,1.5+i*22,Math.PI/2);post(-85.2,1.5+i*22,-Math.PI/2)}
 for(let i=-5;i<=5;i+=2)pool(i*11,-.27,58,24,24,1,0x9ff0e2,0,-Math.PI/2);
 // Cars, containers, tanks and roof plant give the eye something of known size.
 let seed=91;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const paints=[0xdfe5e7,0x55666f,0x1d2a31,0x8d9ca3,0x8a3b32,0x24566e];
 for(const s of [-1,1])for(let j=-9;j<9;j++)if(rnd()<.76){const z=1.5+(j+.5)*5.2,x=s*79+(rnd()-.5)*.4,c=paints[rnd()*6|0];box(x,.36,z,4.5,.72,1.85,c);box(x-s*.2,.94,z,2.3,.56,1.65,0x111c22);box(x-s*.2,1.24,z,2,.06,1.5,c)}
 const crates=[0x9c5130,0x2f6f78,0x4a6476,0xb08a3c,0x6d7a80];
 for(let a=0;a<9;a++)for(let b=0;b<3;b++){const n=1+rnd()*3|0;for(let y=0;y<n;y++)box(-49+a*7.1,1-.3+y*2.6,-57.8-b*3,6.1,2.5,2.44,crates[rnd()*5|0])}
 for(let i=0;i<5;i++){round(24+i*7.4,3.4,-60.5,5.6,7.6,5.6,0xb4c1c6);round(24+i*7.4,7.4,-60.5,5.1,.5,5.1,0x7a8b94);box(24+i*7.4,8.1,-60.5,.6,1,.6,steel)}
 box(38.8,.7,-65.2,36,.3,.3,0x24a595);
 // Neighbouring plots.
 for(let gx=-2;gx<=2;gx++)for(let gz=-2;gz<=2;gz++){
  if(!gx&&!gz)continue;
  const ox=gx*142+(gx>0?18:gx<0?-18:0),oz=gz*122+(gz>0?22:gz<0?-20:0),n=2+(rnd()*2|0);
  for(let i=0;i<n;i++){
   const w=34+rnd()*42,d=30+rnd()*32,h=8+rnd()*11,x=ox+(i-(n-1)/2)*62,z=oz+(rnd()-.5)*22,c=[0x4c5e68,0x5b6d76,0x3d4f59,0x66777d][rnd()*4|0];
   box(x,h/2-.3,z,w,h,d,c);box(x,h+.05,z,w+.6,.7,d+.6,0x2b3a43);box(x,h+.42,z,w-1.6,.1,d-1.6,0x40515a);
   for(let q=0;q<5;q++)box(x-w*.4+q*w*.2,h+1.1,z-d*.22,w*.09,1.5,d*.13,0x8c9ba2);
   if(rnd()<.6)for(let a=0;a<6;a++)for(let b=0;b<3;b++)box(x-w*.4+a*w*.16,h+.95,z+d*.02+b*d*.15,w*.13,.12,d*.09,0x16324c,0,.3);
   for(let q=0;q<Math.floor(w/5);q++){if(rnd()<.62)lit(x-w/2+3+q*5,h*.62,z+d/2+.05,3.1,1.1,.08,rnd()<.25?0xffce8a:0x5b8793);if(rnd()<.4)lit(x-w/2+3+q*5,h*.3,z+d/2+.05,3.1,1,.08,0x47707c)}
  }
 }
 for(let i=0;i<430;i++){
  let x=(rnd()-.5)*500,z=(rnd()-.5)*500;if(Math.abs(x)<100&&Math.abs(z)<90||Math.abs(Math.abs(x)-92)<8||Math.abs(Math.abs(z-1.5)-81)<8)continue;
  const h=3+rnd()*4;round(x,h*.25,z,.4,h*.6,.4,0x33291f);leaf(x,h*.75,z,h*.75,h*.9,h*.75,[0x28483a,0x31533f,0x223f35][rnd()*3|0],rnd()*6)
 }
 for(const s of [-1,1])for(let j=-16;j<=16;j++){const h=3.4+rnd()*1.7;round(s*70,h*.2,1.5+j*4.4,.3,h*.5,.3,0x33291f);leaf(s*70,h*.62,1.5+j*4.4,h*.62,h*.86,h*.62,[0x2c5040,0x37604a][j&1],j)}
 for(const p of [box,lit,round,leaf,pool])p.done();
 // Traffic on the ring road, both directions.
 const movers=new T.InstancedMesh(new T.BoxGeometry(),matte,72),lights=new T.InstancedMesh(new T.BoxGeometry(),lamp,72);
 movers.frustumCulled=lights.frustumCulled=false;movers.userData.shadow=true;root.add(movers,lights);
 function update(t){
  let a=0,b=0;const set=(m,i,x,y,z,w,h,d,yaw,c)=>{hidden.position.set(x,y,z);hidden.rotation.set(0,yaw,0);hidden.scale.set(w,h,d);hidden.updateMatrix();m.setMatrixAt(i,hidden.matrix);m.setColorAt(i,tone.set(c))};
  for(let i=0;i<18;i++){
   const side=i%4,dir=i%2?1:-1,big=i%5===0,u=((t*(3.1+i%3*.5)+i*61.7)%500)-250,along=u*dir;
   const lane=2.7*dir,x=side<2?along:(side===2?92:-92)+lane,z=side<2?1.5+(side?81:-81)-lane:along,yaw=side<2?dir*Math.PI/2:dir>0?0:Math.PI;
   const l=big?13:4.5,h=big?3.1:.8,s=Math.sin(yaw),c=Math.cos(yaw);
   set(movers,a++,x,h/2,z,big?2.5:1.85,h,l,yaw,big?0xcbd5d8:paints[i%6]);set(movers,a++,x+s*(big?7.9:-.2),big?1.2:1.05,z+c*(big?7.9:-.2),big?2.4:1.6,big?2.3:.6,2.3,yaw,big?0x118d80:0x111c22);
   const f=big?9.1:2.3;set(lights,b++,x+s*f,.6,z+c*f,1.7,.18,.1,yaw,0xfff0c4);set(lights,b++,x-s*l/2,.7,z-c*l/2,1.7,.16,.1,yaw,0xff3b2b)
  }
  movers.count=a;lights.count=b;for(const m of [movers,lights]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 update(0);return {root,update}
}
