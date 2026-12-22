import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createHousing} from './housing7.js';

// A common rail spans the CNC table, a wash shuttle, three metrology
// supports and a locking hold drawer. Distances in millimetres. The top
// and bottom outside lands remain accessible to separate sets of fingers.
const {sin,cos,PI}=Math,TAU=PI*2,V=(...x)=>new T.Vector3(...x);
const {smootherstep:ease,lerp:mix,clamp}=T.MathUtils;
const u=(p,a,b)=>clamp((p-a)/(b-a),0,1);
const frac=t=>t-Math.floor(t),R=i=>frac(sin(i*54.914+33.16)*5385.482);
const C=-620,I=-300,O=300,Q=620,B=960;
const stageFor=(p,entries)=>entries.find(([end])=>p<end)?.[1]||entries.at(-1)[1];
function pose(phase,p,mill,gauge){
 const s=(a,b)=>ease(p,a,b);
 if(phase==='clean'){
   const x=I*(1-s(0,.229))+O*s(.78,1);
   return {p,phase,x,y:0,head:x,up:159,grip:0,open:0,loose:1,pallet:x,stage:stageFor(p,[
      [.22,'Index wash pallet'],[.28,'Engage rinse manifold'],[.545,'Flush bore and face'],[.602,'Drain through nest'],[.775,'Dry with air knife'],[1,'Index to '+gauge]
   ])}
 }
 const unloading=phase==='unload',ret=phase==='return',hold=phase==='isolate';
 const start=unloading?C:ret||hold?Q:O,end=unloading?I:ret?C:hold?B:Q;
 const down=unloading?.097:.017,at=unloading?.263:.173;
 const grip=s(at,at+.055)-s(ret?.874:.841,.896);
 const lift=s(at+(unloading?.13:.069),unloading?.535:.379)-s(.712,.839);
 const travel=s(unloading?.53:.373,.717),x=mix(start,end,travel);
 const y=(ret?141:98)*lift;
 const up=y+159*(1-s(down,at)+s(.9,1));
 const open=unloading?s(0,.128)-s(.757,.97):ret?s(.408,.566)-s(.894,1):0;
 const loose=unloading?s(.324,.39):ret?1-s(.842,.871):1;
 const stage=stageFor(p,[
    [down,unloading?'Open '+mill+' guard':'Check cradle position'],
    [at,'Lower outside gripper'],[at+.055,'Confirm opposed grip'],
    [unloading?.39:at+.069,unloading?'Release chuck jaws':'Release nest'],
    [unloading?.535:.379,'Lift clear'],
    [.712,unloading?'Cross to wash pallet':ret?'Return to '+mill:hold?'Divert to hold':'Traverse to '+gauge],
    [.841,unloading?'Seat on carrier':ret?'Locate in chuck':hold?'Seat in hold nest':'Seat on three pads'],
    [.898,ret?'Confirm chuck closure':'Release gripper'],
    [1,hold?'Lock drawer':ret?'Close '+mill+' guard':unloading?'Read pallet tag':'Verify seating']
 ]);
 return {phase,p,x,y,head:x,up,grip,open,loose,pallet:unloading?I:O,stage}
}
export function createHandoff10(parent){
 const add=(g,o,x=0,y=0,z=0)=>{g.add(o);o.position.set(x,y,z);return o};
 const group=(g,...xyz)=>add(g,new T.Group(),...xyz);
 const root=group(parent);root.name='RX-5 • return and conditioning line';
 const env=group(root),fixed=group(root),carrier=group(root),deck=group(root,C),slide=group(root),grip=group(slide);
 const mat=(color,metalness=.55,roughness=.34,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts});
 const led=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
 const black=mat(0x081017,.15,.52),iron=mat(0x2c3a47,.56,.36),steel=mat(0x667886,.77,.3),pearl=mat(0xb8cacd,.28,.36),
  silver=mat(0xa9b5bb,.86,.25),chrome=mat(0xc2cdd9,.89,.158),brass=mat(0xb38c52,.77,.25),poly=mat(0x12303a,.18,.4),
  aqua=mat(0x058f89,.55,.3),amber=mat(0xdd6e19,.43,.39),red=mat(0xb63d28,.33,.33),
  light=led(2.3,2.72,3.25),mint=led(.015,1.53,1.03),warning=led(3,.5,.08),ice=led(.11,.73,1.48);
 const mesh=(g,m,geo,...xyz)=>add(g,new T.Mesh(geo,m),...xyz);
 const b=(g,m,x,y,z,w,h,d,r=0)=>mesh(g,m,r>0?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z);
 const c=(g,m,x,y,z,r,h,n=24,rt=r)=>mesh(g,m,new T.CylinderGeometry(rt,r,h,n),x,y,z);
 const ring=(g,m,x,y,z,r,d)=>mesh(g,m,new T.TorusGeometry(r,d,5,64),x,y,z).rotateX(PI/2);
 const cable=(g,m,r,...p)=>mesh(g,m,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>V(...q))),25,r,7,false));
 function bolt(g,x,y,z,r=3,front=false){
   for(const [m,radius,h,delta,n] of [[black,1.19,.23,.03,14],[silver,1,.7,.48,14],[black,.51,.13,.85,6]]){
     const k=c(g,m,x,y+(!front?delta:0),z+(front?delta:0),radius*r,h,n);
     if(front)k.rotateX(PI/2)
   }
 }
 function pack(g){
   // Bake each set of rigidly connected elements into one draw per finish.
   g.updateWorldMatrix(true,true);
   const groups=new Map(),inverse=g.matrixWorld.clone().invert();
   g.traverse(o=>{
      if(!o.isMesh||o.material.map||o.material.transparent)return;
      if(!groups.has(o.material))groups.set(o.material,[]);
      groups.get(o.material).push(o)
   });
   for(const [m,objs] of groups){
     let n=0,indices=0;
     for(const {geometry:q} of objs){n+=q.attributes.position.count;indices+=q.index?.count??q.attributes.position.count}
     const pos=new Float32Array(n*3),norm=new Float32Array(n*3),idx=n>65535?new Uint32Array(indices):new Uint16Array(indices);
     let i=0,j=0;
     for(const o of objs){
       const q=o.geometry;q.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
       pos.set(q.attributes.position.array,i*3);norm.set(q.attributes.normal.array,i*3);
       if(q.index){for(const k of q.index.array)idx[j++]=i+k}
       else for(let k=0;k<q.attributes.position.count;k++)idx[j++]=i+k;
       i+=q.attributes.position.count;
       o.removeFromParent();q.dispose()
     }
     const q=new T.BufferGeometry();
     q.setAttribute('position',new T.BufferAttribute(pos,3));q.setAttribute('normal',new T.BufferAttribute(norm,3));q.setIndex(new T.BufferAttribute(idx,1));
     mesh(g,m,q)
   }
 }
 function tag(g,x,y,z,w,h,text='',flat=false){
   if(typeof document==='undefined')return ()=>{};
   const can=document.createElement('canvas');can.width=512;can.height=96;
   const ctx=can.getContext('2d'),map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const panel=mesh(g,new T.MeshBasicMaterial({map}),new T.PlaneGeometry(w,h),x,y,z);
   if(flat)panel.rotation.x=-PI/2;
   let last;
   function write(t,alert=false){
      if(last===t+alert)return;last=t+alert;
      ctx.fillStyle='#071017';ctx.fillRect(0,0,512,96);
      ctx.fillStyle=alert?'#ff8a46':'#46f6d6';ctx.fillRect(0,0,11,96);
      ctx.fillStyle='#d2efee';ctx.font='bold 63px monospace';ctx.fillText(t,33,70,442);
      map.needsUpdate=true
   }
   write(text);return write
 }
 function matrixMark(g,x,y,z,w){
   for(let i=0;i<12;i++)for(let j=0;j<12;j++){
     if(i&&j<11&&((i===11||j===0)?(i+j)%2:R(i*137+j)<.51))continue;
     b(g,black,x+(i-5.5)*w/12,y,z+(j-5.5)*w/12,w*.08,.04,w*.08)
   }
 }
 // Ambient occlusion beneath lifted parts, guide shoes and service panels.
 const texdata=new Uint8Array(64*64*4);
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   texdata[(i+j*64)*4+3]=Math.round(255*(1-ease(Math.hypot(i-31.5,j-31.5),13,31.5)))
 }
 const shadeTex=new T.DataTexture(texdata,64,64);shadeTex.magFilter=T.LinearFilter;shadeTex.needsUpdate=true;
 function shade(g,x,y,z,w,h,opacity){
    return mesh(g,new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,opacity}),new T.PlaneGeometry(w,h),x,y,z).rotateX(-PI/2)
 }
 const pilot=led(.02,1.6,1.1);
 const body=group(root);body.name='Serialized housing';
 const housing=createHousing('final');body.add(housing);
 const bodyLabel=tag(body,0,15.08,53.4,12.8,3.4,'',true);
 matrixMark(body,-8.8,15.05,52.5,3.7);pack(body);
 const shadow=shade(root,0,-33.1,0,176,176,.87);


 // Common rail and an industrial service wall, including four repeating
 // drives, terminal boxes, extraction lines and a steel drip pan.
 b(env,black,160,-194,0,3400,72,1080);
 b(env,iron,90,46,-309,2880,954,160);
 for(let i=-4;i<6;i++){
   const x=i*251;
   b(env,i%2?iron:steel,x,110,-218,248,682,20,3);
   b(env,black,x,82,-202,205,288,27,6);
   for(let j=0;j<12;j++){
      b(env,iron,x,17+j*13,-185,182,10,9,.9);
      b(env,steel,x,20+j*13,-180,179,1,1)
   }
   for(let s of [-1,1]){
     b(env,black,x+s*111,86,-172,21,500,51,2);
     b(env,silver,x+s*111,90,-143,17,499,7,1);
     for(let j=0;j<6;j++)bolt(env,x+s*111,j*68-88,-139.5,2.6,true)
   }
   b(env,black,x,177,-164,184,23,48,4);
   b(env,light,x,177,-139,169,8,4,1.7);
   b(env,steel,x,-32,-165,194,34,52,2);
   b(env,black,x,-31,-137,148,22,5);
   for(let j=0;j<12;j++){
     b(env,iron,x-66+j*12,-32,-132,10,18,9,.6);
     b(env,j%5===0?mint:steel,x-66+j*12,-28,-127,3,2,1)
   }
   for(let j=0;j<4;j++){
     const k=x-35+14*j;
     cable(env,j===1?aqua:black,3.7,[k,-40,-143],[k,-52,-125],[k+5,-76,-108],[k+21,-92,-146],[k+91,-139,-201])
   }
 }
 for(let j=0;j<5;j++){
   c(env,j===2?poly:j%2?iron:steel,100,232+j*18,-167,7,2600,12).rotateZ(PI/2);
   for(let x=-920;x<1200;x+=226)c(env,black,x,232+j*18,-167,8.5,7,12).rotateZ(PI/2)
 }
 b(env,black,110,335,-90,2410,101,125,5);
 for(const y of [308,365])b(env,chrome,110,y,-23,2408,17,11);
 b(env,pearl,110,335,-23,2408,24,10);
 for(let i=0;i<116;i++)b(env,iron,-1026+i*20,335,-17,i%6?1:4,i%6?9:15,1);
 for(let j=0;j<22;j++)b(env,j%2?steel:iron,128,-150,-119+j*11,2432,21,6);
 pack(env);
 // Chuck seats and toe clamps match the lower land on the milling fixture.
 b(deck,black,0,-113,0,348,53,391);
 for(let j=-5;j<=5;j++){
    b(deck,iron,j*29,-80,0,25,22,381);
    b(deck,steel,j*29,-72,0,25,5,381,.5);
 }
 for(let [r,h,y,m] of [[145,14,-63,black],[141,7,-54,steel],[130,11,-48,iron],[127,10,-39,silver],[55,3,-33,steel],[31,1,-31,black]])
   c(deck,m,0,y,0,r,h,80);
 for(let r of [38,44,54,60,68,81,92,103,113,122,126])ring(deck,black,0,r<=54?-31.53:-34,0,r,.24);
 for(let j=0;j<72;j++){
    const a=TAU*j/72;
    b(deck,iron,118*cos(a),-33.86,118*sin(a),j%3?3:7,.29,.54).rotation.y=-a;
    if(j%6===0)bolt(deck,107*cos(a),-33.86,107*sin(a),3.5)
 }
 const toes=[];
 for(let j=0;j<3;j++){
   const a=(j+.5)*TAU/3-.38;
   const base=group(deck);base.rotation.y=-a;
   b(base,black,87,-33,0,79,2.1,33);
   for(const s of [-1,1])b(base,chrome,87,-31,13*s,74,1.6,4.5);
   b(base,steel,51,-28.7,0,10,5.4,20,.85);
   const guide=group(root,C);guide.rotation.y=-a;
   const toe=group(guide);toes.push(toe);
   b(toe,iron,87,-24,0,55,12,30,1.1);
   b(toe,silver,65.5,-22,0,13,5.5,21,.8);
   b(toe,steel,89,-16,0,47,6,28,1.1);
   b(toe,silver,75,-12,0,21,2.4,28,.45);
   for(let k=0;k<2;k++)bolt(toe,77+20*k,k?-13:-10.8,0,4.1);
   for(let k=0;k<6;k++)b(toe,black,92+3.3*k,-12.91,10,1,.4,5);
   b(toe,pilot,105,-12.9,-9,8,.19,2);
   pack(toe)
 }
 const cellTag=tag(deck,0,-33.45,92,59,11,'',true);
 pack(deck);
 // Rising translucent machine guard, with a bottom light bar.
 const door=group(root,C,0,154);
 const window=mat(0x80b4c5,.33,.15,{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});
 b(door,window,0,74,0,322,187,6);
 b(door,iron,0,-27,0,341,20,13,2);
 b(door,steel,0,-27,7,329,13,3);
 b(door,warning,0,-18,7,305,2.6,3);
 for(let i=0;i<18;i++)b(door,black,-153+i*18,-27,8.7,5,16,.4).rotateZ(-.64);
 for(let s of [-1,1])b(door,iron,s*165,91,0,11,216,16,1);
 b(door,pearl,0,238,0,341,149,16,2);
 pack(door);
 // Shuttle rails and motor shoes. The three supports avoid the rear pockets.
 for(let sign of [-1,1]){
   b(fixed,iron,0,-114,sign*78,882,67,37,3);
   b(fixed,silver,0,-80,sign*78,877,8,26,1);
   b(fixed,chrome,0,-73,sign*78,879,9,18,.8);
   b(fixed,steel,0,-106,sign*97,875,42,13,1.4);
   b(fixed,black,0,-96,sign*104,875,7,3);
   b(fixed,mint,0,-96,sign*106,865,2,.8);
   for(let x=-420;x<432;x+=24){
     bolt(fixed,x,-68.5,sign*78,2);
     if(sign>0)b(fixed,black,x,-115,104,2,x%4?10:11,1)
   }
   b(carrier,black,0,-67,sign*78,172,16,30,1.2);
   b(carrier,steel,0,-60,sign*78,165,11,33,2);
   for(let x of [-57,57]){
      b(carrier,black,x,-63,sign*78,39,17,42,1);
      b(carrier,aqua,x,-64,sign*78,33,12,43,.7)
   }
 }
 for(let i=0;i<74;i++)b(fixed,black,i*12-438,-138,0,5,11,121);
 for(let s of [-1,1]){
   b(carrier,iron,s*62,-45,0,62,24,201,3);
   b(carrier,silver,s*62,-33,0,60,2,195,.85);
   for(let z of [-68,68])b(carrier,iron,0,-45,z,70,24,64,2);
   for(let z of [-84,-43,43,84])bolt(carrier,79*s,-31.8,z,3.6);
   for(let k=0;k<10;k++)b(carrier,black,s*81,-31.95,k*5-22,15,.32,3);
   b(carrier,poly,0,-47,s*99,161,19,7,1);
   b(carrier,mint,58*s,-47,s*102,31,3,2)
 }
 matrixMark(carrier,-59,-31.85,81,14);
 const palletTag=tag(carrier,0,-32.73,80,66,13,'',true);
 // Tray identification at the pickup stop. The line reader approaches
 // from the front of the rail, clear of the rim and all three supports.
 b(fixed,iron,I-63,-88,145,27,121,26,2);
 b(fixed,black,I-63,-25,138,38,29,46,2).rotateX(-.14);
 b(fixed,steel,I-63,-24,115,34,26,5,1).rotateX(-.14);
 c(fixed,poly,I-63,-25,110,9,9,16).rotateX(PI/2-.16);
 c(fixed,black,I-63,-26,105,8,4,16).rotateX(PI/2-.16);
 b(fixed,mint,I-63,-10.5,130,18,1.1,4);
 const beam=mesh(root,new T.MeshBasicMaterial({color:0xff4225,transparent:true,depthWrite:false,opacity:.31,side:T.DoubleSide}),new T.BufferGeometry(),I,0,0);
 beam.geometry.setAttribute('position',new T.Float32BufferAttribute([-63,-26,103,-66,-31.5,81,-52,-31.5,81],3));
 beam.frustumCulled=false;
 const scanLine=b(root,warning,I-59,-31.47,81,15,.09,.59);

 function nest(host,padY){
    for(let j=0;j<3;j++){
      const a=(j+1)*TAU/3+PI/9;
      const g=group(host);g.rotation.y=-a;
      c(g,steel,52,(-26+padY)/2,0,5.9,-26-padY,26);
      c(g,black,52,-26.6,0,4.9,1.2,26);
      b(g,iron,72,(padY-15)/2,0,19,-15-padY,17,1.5);
      b(g,black,63,-21.8,0,6,6,15,.54);
      bolt(g,73,-15,0,3.2);
    }
 }
 nest(carrier,-32);pack(carrier);


 // Granite bed and parked touch head beyond the gripper envelope.
 const bench=group(fixed,Q),bin=group(fixed,B);
 b(bench,black,0,-118,0,336,146,396,4);
 b(bench,iron,0,-47,0,336,13,394,2);
 for(let i=-4;i<=4;i++)for(let k=-4;k<=4;k++){
   c(bench,black,i*36,-40.4,k*39,4,.5,12);
   c(bench,steel,i*36,-40.1,k*39,2,.2,10)
 }
 nest(bench,-40.5);
 for(let s of [-1,1]){
   b(bench,pearl,s*150,-29,0,31,23,389,3);
   b(bench,chrome,s*150,-15,0,22,5,372);
   b(bench,pearl,s*150,113,-98,33,262,61,3);
   b(bench,iron,s*150,97,-65,23,182,5);
   b(bench,mint,s*150,96,-61,2,179,2)
 }
 b(bench,pearl,0,239,-101,321,37,63,3);
 b(bench,iron,0,233,-68,292,18,6);
 b(bench,steel,71,186,-106,52,136,64,3);
 c(bench,black,71,116,-106,19,31);
 c(bench,silver,71,92,-106,12,21);
 c(bench,iron,71,80,-106,9,7);
 c(bench,chrome,71,67,-106,1.2,20);
 mesh(bench,red,new T.SphereGeometry(2.4,18,10),71,57,-106);
 const benchTag=tag(bench,0,-40.15,95,81,15,'',true);
 for(let side of [-1,1]){
   b(bench,black,76*side,-39.9,95,47,1,11);
   b(bench,pilot,76*side,-39.3,95,42,.8,4)
 }
 // Serialized nonconformance drawer with guide rails and smoked lid.
 b(bin,iron,0,-93,0,292,132,257,5);
 b(bin,black,0,-34,0,237,16,202,7);
 for(let side of [-1,1]){
   b(bin,amber,side*119,-16,0,17,92,253,2);
   b(bin,steel,side*112,31,-42,13,8,338);
   b(bin,black,0,-31,side*103,230,82,6);
   b(bin,warning,0,10,side*103,207,1.6,7);
   for(let i=-3;i<=3;i++)bolt(bin,side*119,35,i*31,2.7);
 }
 const cover=group(root,B,31,-212);
 b(cover,mat(0x592212,.33,.31,{transparent:true,opacity:.44,depthWrite:false}),0,0,0,215,7,208,2);
 b(cover,iron,0,0,100,216,10,23,2);
 b(cover,warning,0,5,90,197,1,2);
 const holdTag=tag(cover,0,5.1,100,100,15,'',true);
 pack(cover);
 // Wash tooling is retracted behind the raised part on the return path.
 const spray=group(root),knife=group(root);
 b(spray,iron,0,91,-87,184,31,31,3);
 b(spray,aqua,0,93,-71,165,9,7,1.2);
 for(let s of [-1,1]){
   b(spray,steel,s*69,91,-30,19,22,125,1.8);
   b(spray,black,s*69,91,11,13,24,37,1);
   c(spray,chrome,s*69,89,-145,8,167).rotateX(PI/2);
   b(spray,black,s*69,89,-184,38,54,80,4);
   for(let z of [-28,16]){
      c(spray,brass,s*69,76,z,8.4,10,6);
      c(spray,iron,s*69,70,z,6.6,7);
      c(spray,brass,s*66,65,z,3.25,10,18,6).rotateZ(-s*.58);
      bolt(spray,s*69,103,z,3.4)
   }
   c(knife,chrome,s*47,51,-127,6,237).rotateX(PI/2);
   b(knife,black,s*47,51,-191,24,33,119,3);
 }
 b(knife,iron,0,50,0,133,20,15,1);
 b(knife,steel,0,47,8,132,10,2);
 b(knife,ice,0,39,0,127,2,4);
 for(let k=-4;k<=4;k++)bolt(knife,k*14,60,0,2);
 pack(knife);pack(spray);pack(fixed);

 // Servo yoke, independent jaw slides and gripper pads faced to the
 // upper 118 mm diameter. The lower chuck has room to release first.
 const shafts=[];
 b(slide,pearl,0,332,-24,155,120,92,6);
 b(slide,iron,0,326,22,124,143,13,1);
 for(let sign of [-1,1]){
   b(slide,silver,sign*38,317,0,24,53,33,2);
   c(slide,steel,sign*38,291,0,14,16);
   shafts.push(c(root,chrome,sign*38,195,0,9,1));
   b(grip,steel,sign*38,106,0,35,17,39,2);
   c(grip,black,sign*38,117,0,14,8);
   b(grip,iron,sign*71,91,0,39,34,63,3);
   for(let s of [-1,1])bolt(grip,sign*73,108,21*s,3.5);
   cable(grip,black,3.6,[sign*61,101,-24],[sign*76,136,-51],[sign*34,171,-54],[sign*16,127,-39]);
   cable(grip,sign<0?aqua:amber,2,[sign*66,101,-21],[sign*82,132,-50],[sign*36,168,-49],[sign*17,129,-34]);
   c(grip,brass,sign*63,113,-22,5,11,6)
 }
 b(grip,black,0,91,0,138,39,66,4);
 b(grip,pearl,0,96,0,132,26,69,3);
 b(grip,iron,0,83,0,175,9,68,1);
 b(grip,chrome,0,73,0,180,10,42,.8);
 for(let s of [-1,1]){
   b(grip,black,43*s,96,35,36,16,2,.4);
   for(let j=0;j<8;j++)b(grip,steel,s*(30+3.7*j),96,36,1.3,12,1);
   b(grip,pilot,77*s,93,31.5,12,4,1)
 }
 tag(grip,0,95,35,43,10,'FORGE');
 const fingers=[];
 for(let s of [-1,1]){
   const finger=group(slide);fingers.push(finger);
   b(finger,iron,s*68,65,0,35,13,54,1.4);
   b(finger,steel,s*71,39,0,16,48,38,2.2);
   b(finger,iron,s*69,16,0,16,19,39,1);
   b(finger,black,s*71,40,19,11,29,2,1.1);
   b(finger,pilot,s*71,40,20,3,17,1);
   for(const y of [17,62])bolt(finger,s*72,y,y===62?27:19,2.5,true);
   for(const z of [-12,12])b(finger,silver,s*79,40,z,2,24,3,.5);
   const q=new T.Shape();q.moveTo(64,-16);q.lineTo(64,16);
   for(let i=16;i>=-16;i--)q.lineTo(Math.sqrt(59*59-i*i),i);
   q.closePath();
   const pad=new T.ExtrudeGeometry(q,{depth:5.1,bevelEnabled:false}).rotateX(-PI/2);
   mesh(finger,poly,pad,0,8.84,0).rotation.y=s>0?0:PI;
   pack(finger)
 }
 // Separate moving parent geometry before combining to keep the axes independent.
 for(let f of [...fingers,grip])slide.remove(f);
 pack(slide);pack(grip);slide.add(...fingers,grip);


 const sprayMat=new T.MeshBasicMaterial({color:0x8fd9ff,transparent:true,opacity:.7,depthWrite:false});
 const airMat=new T.MeshBasicMaterial({color:0xbcf0ff,transparent:true,opacity:.37,depthWrite:false});
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),sprayMat,520);
 const strands=new T.InstancedMesh(new T.CylinderGeometry(.24,.4,1,5),airMat,96);
 const swarf=new T.InstancedMesh(new T.TorusGeometry(1.03,.21,4,10,5.38),chrome,48);
 for(let o of [drops,strands,swarf]){root.add(o);o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage)}
 const tmp=new T.Object3D(),vertical=V(0,1,0),axis=V();
 function stamp(o,k){
   tmp.updateMatrix();o.setMatrixAt(k,tmp.matrix)
 }
 function liquid(p){
   const sprayGain=ease(p,.265,.314)-ease(p,.533,.623),air=ease(p,.614,.643)-ease(p,.746,.777);
   let n=0,j=0;
   if(sprayGain>0){
     for(let i=0;i<460;i++){
       const s=i%2?1:-1,z=i%4<2?-28:16;
       const q=frac(i*.64343+p*53),a=TAU*R(i+13);
       const startX=s*63.5,dx=s*(-39+8*sin(p*64+i*.001)),dz=-.45*z;
       if(i<320){
          const dx2=dx+sin(a)*q*5,dz2=dz+cos(a)*q*6;
          const fac=.14+.69*R(i+39);
          tmp.position.set(startX+dx2*q,61-77*q,z+dz2*q);
          tmp.quaternion.setFromUnitVectors(vertical,axis.set(dx2,-77,dz2).normalize());
          tmp.scale.set(fac,2+6*R(i+4),fac).multiplyScalar(sprayGain);
       }else{
          const vel=18+17*R(i+91);
          tmp.position.set(25*s+q*vel*cos(a),-15+q*(1-q)*(72+130*R(i)),.55*z+q*vel*sin(a));
          tmp.rotation.set(a,q,1);tmp.scale.setScalar((1-q)*sprayGain*1.37)
       }
       stamp(drops,n++)
     }
   }
   if(air>0)for(let i=0;i<96;i++){
      const q=frac(p*50+R(i));
      tmp.position.set((R(i+12)-.5)*115,39-24*q,knife.position.z+10*q+2*R(i+56));
      tmp.scale.set(air,air*(11+14*R(i+49)),air);
      tmp.quaternion.setFromUnitVectors(vertical,axis.set(0,-.93,.34).normalize());
      stamp(strands,j++)
   }
   drops.count=n;strands.count=j;
   drops.visible=!!n;strands.visible=!!j;
   if(n)drops.instanceMatrix.needsUpdate=true;
   if(j)strands.instanceMatrix.needsUpdate=true;
 }
 function chips(progress,x,y){
   let n=0;
   for(let i=0;i<48;i++){
     const theta=TAU*R(i+8),r=22+22*R(i+19),q=clamp((progress-.316-.19*R(i+38))/.092,0,1);
     if(q>=1)continue;
     const reach=r*(1-ease(q,0,.76)),a=theta+q*1.3;
     tmp.position.set(x+reach*cos(a),y-16.8+q*(1-q)*64-63*ease(q,.62,1),reach*sin(a));
     tmp.rotation.set(.2+R(i)+q*6,theta+q*8,.48+theta);
     tmp.scale.set(.9,1.15,1).multiplyScalar(.56+.61*R(i+30));
     stamp(swarf,n++)
   }
   swarf.count=n;swarf.visible=!!n;if(n)swarf.instanceMatrix.needsUpdate=true
 }
 let camera;
 function update({p=0,t=0,phase='unload',mill='C2',gauge='Q1',serial='RX-001'}={}){
   const state=pose(phase,clamp(p,0,1),mill,gauge);
   const {x,y,up,head,grip:force,loose,open,pallet}=state;
   const rejected=phase==='return'||phase==='isolate',wash=phase==='clean',unload=phase==='unload';
   const s=(a,b)=>ease(p,a,b);
   body.position.set(x,y,0);
   slide.position.x=head;grip.position.y=up;
   shafts.forEach((o,i)=>{o.position.set(head+(i?1:-1)*38,(up+117+291)/2,0);o.scale.y=Math.max(.1,291-117-up)})
   for(let i=0;i<2;i++)fingers[i].position.set((i?1:-1)*15*(1-force),up,0);
   for(let toe of toes)toe.position.x=10*loose;
   carrier.position.x=pallet;
   door.position.y=266*open;
   cover.position.z=phase==='isolate'?mix(-220,0,s(.914,1)):-220;
   spray.position.z=wash?-154*(1-s(.206,.27)+s(.579,.639)):-154;
   knife.position.z=wash?-112+52*s(.58,.62)+109*s(.62,.772)-161*s(.772,.83):-112;
   const reading=unload&&p>.886&&p<.998;
   scanLine.visible=beam.visible=reading;
   if(reading){
      scanLine.position.z=74+14*s(.886,.998);
      let a=beam.geometry.attributes.position;
      a.setZ(1,scanLine.position.z);a.setZ(2,scanLine.position.z);a.needsUpdate=true
   }
   bodyLabel(serial);palletTag('ID / '+serial);benchTag(gauge+' / '+serial,rejected);
   holdTag('HOLD '+serial,true);cellTag(mill+'  /  RX5');
   pilot.color.setRGB(...(rejected?[2.4,.47,.065]:force>.99?[.06,1.8,1.32]:[.11,.47,.66]));
   liquid(wash?p:0);chips(unload?0:wash?p:1,x,y);
   const onChuck=Math.abs(x-C)<130,onBench=Math.abs(x-Q)<136,onBin=Math.abs(x-B)<127,onPallet=Math.abs(x-pallet)<95;
   shadow.position.set(x,onChuck?-30:onBench?-39.6:onBin?-25.96:-31.2,0);
   shadow.visible=(onChuck||onBench||onBin||onPallet)&&y<93;
   shadow.material.opacity=.82*(1-ease(y,0,93));
   shadow.scale.setScalar(1+y*.005);
   let heading,elevation,distance,dy;
   if(wash){
      const close=s(.013,.29)-s(.669,.98);
      heading=-.21+.34*s(0,.54)-.22*s(.54,1);
      elevation=.57+.23*close-.19*s(.54,.85);
      distance=418-103*close;dy=5+10*close;
   }else{
      const ride=s(.31,.525)-s(.63,.851);
      const pickup=(unload?s(0,.227):s(0,.168))-s(.31,.496);
      const release=s(.70,.81)-s(.87,1);
      elevation=(unload?.49:.38)-.14*ride-.098*pickup-.072*release+(unload?.08:.27)*s(.88,1);
      heading=unload?-.29+.51*s(.06,.41)-.43*s(.49,1):-.09-.23*s(0,.2)+.6*s(.31,.64)-.49*s(.67,1);
      if(phase==='return')heading=-heading;
      distance=418+ride*(phase==='return'?219:112)-122*pickup-78*release;
      dy=5+20*pickup+16*release+26*ride;
   }
   const target=V(x,y+dy,0);
   const eye=V(sin(heading)*cos(elevation),sin(elevation),cos(heading)*cos(elevation)).multiplyScalar(distance).add(target);
   camera={eye,target};
   return {...state,part:V(x,y-5.5,0)}
 }
 update();return {root,update,view:()=>camera}
}

