import * as T from 'three';
import {V,M,B,box,cyl,mesh,group,combine,shade,plate,canvas} from './parts.js';
import {concrete} from './hall.js';
import {buildBank} from './banks.js';
import {buildArm} from './arm.js';
import {buildCart} from './logistics.js';
import {bin,millX,robotAt,snapshot,stationX} from './cell14.js';
import {dusk,glowMap} from './grounds13.js';

const {lerp,clamp,smoothstep:smooth}=T.MathUtils;
const railZ=2.62,deck=.36,tableY=.86,tables=1.02,tableZ=4.32,gaugeZ=.78,span=.3;
// Wrist to the underside of the gripper, and how far a held part hangs below it.
const reachDown=.236;
const slot=n=>[(n%4-1.5)*.345,Math.floor(n/4)%3*.345-.345];
// Sky through the windows, by hour of the night.
const sky=[[0,0xd98a52,.95],[70,0x7b5a6e,.6],[130,0x2a4a72,.5],[660,0x223c60,.42],[760,0x41618a,.55],[830,0xe0a273,1],[900,0xcfe2ee,1.7],[1320,0xcfe2ee,1.7],[1440,0xd98a52,.95]];
const tint=new T.Color(),tint2=new T.Color();
function daylight(t){
 t=((t%1440)+1440)%1440;let i=1;while(i<sky.length-1&&sky[i][0]<t)i++;
 const a=sky[i-1],b=sky[i],u=clamp((t-a[0])/(b[0]-a[0]),0,1);
 tint.setHex(a[1]).lerp(tint2.setHex(b[1]),u);return lerp(a[2],b[2],u)
}

export function createCellWorld(make,env,fine=true){
 const sc=make(0x05090d);if(env)sc.environment=env;
 // The lamps do the lighting here, so the general fill drops to almost nothing.
 for(const o of sc.children){if(o.isHemisphereLight){o.intensity=.2;o.color.setHex(0xf4f1ea);o.groundColor.setHex(0x8b8a85)}else if(o.isDirectionalLight&&o!==sc.userData.sun.light){o.intensity=o.position.z<0?.95:.12;if(o.position.z<0)o.color.setHex(0xb9dcff)}}
sc.fog=new T.FogExp2(0x0a141b,.018);
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const dark=M(0x141f26,.42,.42),steel=M(0x5a6972,.7,.34),alu=M(0xb4c0c7,.82,.27),pearl=M(0xd5dcde,.25,.4),wall=M(0x59636a,.08,.82),ribs=M(0x4a545b,.08,.82),rubber=M(0x0b1014,.05,.7),teal=M(0x0aa892,.35,.35),blue=M(0x1f4f86,.12,.5),red=M(0xb3352b,.12,.5),yellow=M(0xe2a63a,.2,.5);
 const lamp=B(0xffffff),jade=B(0x35dfc0),amber=B(0xffa647);lamp.color.setRGB(4.2,4.5,4.6);jade.color.multiplyScalar(1.5);
 // Building shell: polished floor, a back wall of windows, columns and lamps.
 const {floor,normal}=concrete();sc.add(floor,normal);
 const shell=group();sc.add(shell);
 const glass=new T.MeshBasicMaterial({color:0xffffff,toneMapped:true});
 box(shell,wall,8,3.6,-4.6,46,7.2,.3);box(shell,dark,8,.2,-4.42,46,.4,.1);
 const panes=group();sc.add(panes);
 for(let i=0;i<13;i++){const x=-12+i*3.4;
  mesh(panes,new T.PlaneGeometry(2.9,2.1),glass,x,5.05,-4.43);
  for(const dx of [-1.5,1.5])box(shell,dark,x+dx,5.05,-4.4,.1,2.3,.16);
  for(const dy of [-1.1,-.02,1.1])box(shell,dark,x,5.05+dy,-4.4,3.02,.08,.16);
  for(const dx of [-.5,.5])box(shell,dark,x+dx,5.05,-4.41,.05,2.2,.1)}
 for(let i=0;i<6;i++){const x=-7.4+i*6.8;box(shell,steel,x,3.6,-4.1,.34,7.2,.4);box(shell,yellow,x,.6,-4.09,.36,1.1,.42)}
 for(let i=-5;i<14;i++){box(shell,i%2?wall:ribs,-14.8,3.6,i*1.2,.3,7.2,1.16)}
 combine(shell);combine(panes);
 const lamps=group();sc.add(lamps);
 for(const z of [1.4,5.4])for(let i=0;i<6;i++){box(lamps,dark,-3+i*4.5,6.62,z,3.5,.14,.3);box(lamps,lamp,-3+i*4.5,6.53,z,3.36,.03,.2)}
 combine(lamps);
 // Floor markings and the robot's own lane.
 const marks=group();sc.add(marks);
 const lane=(x,z,w,d,m=yellow)=>box(marks,m,x,.004,z,w,.006,d);
 // Rail with a rack, covers and a cable chain, long enough for four mills.
 const rail=group();sc.add(rail);
 const long=22,mid=stationX-2.1+long/2;
 box(rail,dark,mid,.09,railZ,long,.18,.98);
 for(const s of [-1,1]){box(rail,steel,mid,.2,railZ+s*.36,long,.07,.14);box(rail,alu,mid,.247,railZ+s*.36,long,.03,.06);box(rail,yellow,mid,.12,railZ+s*.5,long,.1,.02)}
 for(let i=0;i<Math.floor(long/.2);i++)box(rail,i%2?rubber:steel,mid-long/2+.1+i*.2,.2,railZ,.17,.03,.34);
 box(rail,steel,mid,.11,railZ-.66,long,.05,.2);
 combine(rail);
 // Carriage: the arm stands in the middle with a nest for one part on each side.
 const carriage=group();sc.add(carriage);carriage.position.set(0,0,railZ);
 const base=group();carriage.add(base);
 box(base,dark,0,.285,0,2.56,.09,.94,.02);box(base,teal,0,.285,.475,2.5,.03,.012);
 for(const s of [-1,1]){box(base,steel,s*1.02,.46,0,.34,.28,.34,.02);box(base,alu,s*1.02,.615,0,.42,.03,.42,.008);for(const a of [-1,1])for(const b of [-1,1])cyl(base,rubber,s*1.02+a*.16,.64,b*.16,.018,.03,10);box(base,steel,s*1.02,.31,.38,.3,.05,.1)}
 combine(base);
 const empty=()=>new T.Group(),arm=buildArm(empty);carriage.add(arm.root);arm.root.position.y=deck-.03;
 // Station: blanks on the left, good parts on the right, a small red tray beside them.
 function table(x,tray,w=1.56,d=1.2){
  const g=group();sc.add(g);g.position.set(x,0,tableZ);
  for(const a of [-1,1])for(const b of [-1,1]){box(g,steel,a*(w/2-.07),.39,b*(d/2-.07),.07,.78,.07);cyl(g,rubber,a*(w/2-.07),.02,b*(d/2-.07),.05,.04,14)}
  box(g,dark,0,.79,0,w,.07,d,.012);box(g,steel,0,.3,0,w-.1,.04,d-.1);
  box(g,tray,0,.835,0,w-.08,.02,d-.08);for(const s of [-1,1]){box(g,tray,0,.88,s*(d/2-.05),w-.08,.11,.02);box(g,tray,s*(w/2-.05),.88,0,.02,.11,d-.08)}
  combine(g);shade(sc,x,.012,tableZ,w*1.6,d*1.7);return g
 }
 table(-tables,blue);table(tables,pearl);table(-2.62,red,.9,.9);
 const signs=group();sc.add(signs);
 for(const [text,x] of [['BLANKS',-tables],['GOOD PARTS',tables],['OUT OF LIMITS',-2.62]])plate(signs,text,x,.66,tableZ+.61,text.length>10?.72:.9,.13);
 // Gauge: a granite block, a camera on a bridge and a light sweep.
 const gauge=group();sc.add(gauge);gauge.position.set(stationX,0,gaugeZ);
 const granite=M(0x20282d,.1,.22);
 box(gauge,pearl,0,.36,0,1.3,.72,1,.03);box(gauge,dark,0,.4,.505,.9,.4,.02);box(gauge,granite,0,.79,0,1.36,.14,1.06,.012);
 for(const s of [-1,1]){box(gauge,alu,s*.56,1.34,-.2,.12,.98,.16,.02);box(gauge,teal,s*.56,1.1,-.112,.03,.4,.02)}
 box(gauge,pearl,0,1.87,-.2,1.34,.2,.26,.03);cyl(gauge,alu,0,.88,0,.2,.05,40);cyl(gauge,dark,0,.91,0,.17,.012,40);
 plate(gauge,'GAUGE',0,1.87,-.068,.44,.12);combine(gauge);
 const eye=group();gauge.add(eye);eye.position.set(0,1.66,-.02);
 box(eye,dark,0,.02,0,.2,.24,.2,.02);cyl(eye,alu,0,-.13,0,.075,.08,28);cyl(eye,rubber,0,-.18,0,.058,.03,28);
 const ringMat=B(0x35dfc0),ring=mesh(eye,new T.TorusGeometry(.085,.012,8,36),ringMat,0,-.18,0);ring.rotation.x=Math.PI/2;combine(eye);
 const beamMat=new T.MeshBasicMaterial({color:0x39ffd8,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const beam=mesh(gauge,new T.ConeGeometry(.24,.56,40,1,true),beamMat,0,1.2,-.02),sweep=mesh(gauge,new T.BoxGeometry(.46,.004,.012),new T.MeshBasicMaterial({color:0x7dffe6,toneMapped:false}),0,.93,0);
 const lightBox=canvas(256,128,c=>{});const screenCtx=lightBox.image.getContext('2d');
 const screen=mesh(gauge,new T.PlaneGeometry(.52,.26),new T.MeshBasicMaterial({map:lightBox,toneMapped:false}),.98,1.36,.1);screen.rotation.y=-.3;
 const mast=group();gauge.add(mast);box(mast,dark,.99,1.36,.085,.57,.31,.03,.01).rotation.y=-.3;box(mast,steel,.96,.62,.02,.05,1.2,.05);combine(mast);
 // Shelving that fills with finished boxes, so progress shows from across the hall.
 const rack=group();sc.add(rack);rack.position.set(-4.6,0,-1.6);rack.rotation.y=.42;
 for(const x of [-1.55,0,1.55])for(const z of [-.42,.42])box(rack,teal,x,1.55,z,.08,3.1,.08);
 for(let y=0;y<4;y++){box(rack,steel,0,.22+y*.86,0,3.14,.05,.9);for(const z of [-.42,.42])box(rack,yellow,0,.18+y*.86,z,3.14,.1,.05)}
 combine(rack);shade(sc,-4.6,.013,-1.6,4.4,2.6);
 const cardboard=M(0xb48c5c,.02,.82),boxes=new T.InstancedMesh(new T.BoxGeometry(.62,.42,.62),cardboard,32);boxes.count=0;boxes.frustumCulled=false;rack.add(boxes);
 const dummy=new T.Object3D();
 for(let i=0;i<32;i++){dummy.position.set(-1.16+(i%4)*.775+(i%4>1?.02:-.02),.46+Math.floor(i/4)%4*.86,i>=16?-.2:.12);dummy.updateMatrix();boxes.setMatrixAt(i,dummy.matrix)}
 // Mills, each with sliding doors, a number and a pool of light.
 const mills=[];
 const doorGlass=new T.MeshStandardMaterial({color:0x7fb0bd,transparent:true,opacity:.17,roughness:.08,metalness:.5,depthWrite:false});
 function addMill(i){
  const bank=buildBank('cnc'),x=millX(i),g=group();sc.add(g);g.position.set(x,0,0);g.add(bank.root);
  bank.root.getObjectByName('Interlock').visible=false;
  const doors=[-1,1].map(s=>{const d=group();g.add(d);d.position.set(s*.71,1.56,1.17);
   for(const dx of [-.68,.68])box(d,alu,dx,0,0,.05,1.76,.035);for(const dy of [-.86,.86])box(d,alu,0,dy,0,1.4,.05,.035);
   box(d,steel,-s*.6,-.05,.04,.03,.5,.04);combine(d);const pane=mesh(d,new T.PlaneGeometry(1.32,1.68),doorGlass);pane.userData.shadow=false;d.userData.s=s;return d});
  plate(g,'0'+(i+1),-.05,2.655,1.29,.42,.2,'#0e191f','#eef6fa');
  const glow=mesh(g,new T.PlaneGeometry(4.6,3.2),new T.MeshBasicMaterial({map:pool,color:0xbfeee8,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}),0,.02,2.3);glow.rotation.x=-Math.PI/2;
  shade(sc,x,.013,-.4,5.6,5);
  const pallet=bank.root.getObjectByName('C-axis pallet');
  const seat=group();pallet.add(seat);seat.scale.setScalar(1000);seat.position.y=147;
  // Each enclosure is lit from inside, and that light falls out through the doors.
  const inside=fine?new T.PointLight(0xf6faff,7,3.6,1.5):null;if(inside){inside.position.set(-.72,2.05,.78);g.add(inside)}
  return {g,bank,doors,glow,seat,x,inside}
 }
 const pool=glowMap();
 const carts=[buildCart(),buildCart()];for(const c of carts){sc.add(c.root);c.shade=shade(c.root,0,.012,0,1.3,1.6)}
 // The night's part, scaled so its longest side is a hand's width.
 let model=null,geo,stock,partMat,oldMat,rawMat,badMat,dims=[.3,.1,.2],hold={},trays=null,key='';
 function setPart(m,metal){
  const id=m.baseID+metal;if(id===key)return;key=id;model=m;
  for(const o of [hold.part,hold.raw,hold.nestNew,hold.nestNewRaw,hold.nestOld,hold.onGauge,...(trays?Object.values(trays):[]),...mills.flatMap(q=>[q.part,q.raw])])o?.removeFromParent();
  geo?.dispose();stock?.dispose();
  geo=m.geometry.clone();geo.scale(span/3.5,span/3.5,span/3.5);geo.computeBoundingBox();const b=geo.boundingBox;
  geo.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
  dims=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z];
  stock=new T.BoxGeometry(dims[0]+.012,dims[1]+.008,dims[2]+.012).translate(0,dims[1]/2+.004,0);
  const ss=metal==='ss';
  partMat=M(ss?0xb0b7c0:0xc9d3da,ss?.92:.8,.24,{side:T.DoubleSide});oldMat=M(0x7fd8c6,.7,.3,{side:T.DoubleSide});rawMat=M(ss?0x6f7880:0x8d989f,.6,.5);badMat=M(0xd96a57,.5,.4,{side:T.DoubleSide});
  const item=(parent,g,mat)=>{const o=mesh(parent,g,mat);o.visible=false;o.userData.shadow=true;return o};
  hold={part:item(arm.tool,geo,partMat),raw:item(arm.tool,stock,rawMat),nestNew:item(carriage,geo,partMat),nestNewRaw:item(carriage,stock,rawMat),nestOld:item(carriage,geo,partMat),onGauge:item(gauge,geo,partMat)};
  for(const o of [hold.part,hold.raw])o.position.y=-reachDown-dims[1]-.004;
  for(const o of [hold.nestNew,hold.nestNewRaw])o.position.set(1.02,.655,0);hold.nestOld.position.set(-1.02,.655,0);hold.onGauge.position.y=.917;
  // Very dense meshes keep the hero copies and use plain blocks in the trays.
  const light=geo.attributes.position.count>150000?stock:geo;
  const lot=(g,mat,x,n=bin)=>{const o=new T.InstancedMesh(g,mat,n);o.frustumCulled=false;o.count=0;o.position.set(x,tableY,tableZ);o.userData.shadow=true;sc.add(o);for(let i=0;i<n;i++){const [a,b]=slot(i);dummy.position.set(a,0,b);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}return o};
  trays={blanks:lot(stock,rawMat,-tables),redo:lot(light,partMat,-tables),good:lot(light,partMat,tables),bad:lot(light,badMat,-2.62,4)};
  for(let i=0;i<4;i++){dummy.position.set((i%2-.5)*.38,0,(Math.floor(i/2)-.5)*.38);dummy.updateMatrix();trays.bad.setMatrixAt(i,dummy.matrix)}
  for(const q of mills)dress(q)
 }
 function dress(q){if(!geo)return;q.part=mesh(q.seat,geo,partMat);q.raw=mesh(q.seat,stock,rawMat);q.part.visible=q.raw.visible=false}

 // Wrist poses in the carriage's own frame: yaw, reach and wrist height.
 const target=(x,y,z,lift=0)=>({yaw:Math.atan2(-z,x),r:Math.hypot(x,z),y:y+dims[1]+reachDown-deck+.03+lift});
 const travelPose={yaw:0,r:1.24,y:1.42};
 const nest=(s,lift=0)=>target(s*1.02,.655,0,lift);
 const inMill=(lift=0)=>target(0,.97+.147,-railZ-.18,lift);
 const atDoor={yaw:Math.PI/2,r:1.35,y:1.36};
 function path(keys,u){
  let i=1;while(i<keys.length-1&&keys[i][0]<u)i++;
  const [a,p]=keys[i-1],[b,q]=keys[i],f=smooth(clamp((u-a)/(b-a||1),0,1),0,1);
  return {yaw:lerp(p.yaw,q.yaw,f),r:lerp(p.r,q.r,f),y:lerp(p.y,q.y,f)}
 }
 let index=null;
 function prepare(run){
  if(index?.run===run)return index;
  const ok=[],bad=[],picks=[],redo=[];
  for(const k of run.tasks){
   if(k.load)(run.parts[k.load-1].from!=null?redo:picks).push(k.pick+.15);
   if(k.out){const p=run.parts[k.out-1];(p.ok?ok:bad).push(k.end-.1)}
  }
  return index={run,ok,bad,picks,redo}
 }
 const before=(list,t)=>{let a=0,b=list.length;while(a<b){const m=a+b>>1;list[m]<=t?a=m+1:b=m}return a};
 let shown={};
 function robot(run,t,clock){
  const r=robotAt(run,t),{act,u}=r,idx=prepare(run);
  let pose=travelPose,held=null,nn=false,no=false,on=false,measuring=0;
  const redo=r.recut,fresh=act==='pick'?null:r.new&&!r.old;
  if(act==='pick'){
   const n=before(redo?idx.redo:idx.picks,t+.16)-1,[sx,sz]=slot(bin-1-Math.max(0,n)%bin),q=l=>target(-tables+sx,tableY,tableZ-railZ+sz,l);
   pose=path([[0,travelPose],[.34,q(.3)],[.5,q(0)],[.66,q(.34)],[1,travelPose]],u);if(u>.5)held='new'
  }else if(act==='move'||act==='ready'){
   if(r.new)held='new';if(r.old)no=true
  }else if(act==='load'){
   pose=path([[0,travelPose],[.16,atDoor],[.36,inMill(.2)],[.46,inMill()],[.58,inMill(.2)],[.8,atDoor],[1,travelPose]],u);if(u<.46)held='new'
  }else if(act==='unload'){
   pose=path([[0,travelPose],[.14,atDoor],[.32,inMill(.2)],[.4,inMill()],[.5,inMill(.2)],[.64,atDoor],[.8,nest(-1,.2)],[.88,nest(-1)],[1,nest(-1,.25)]],u);
   if(u>.4&&u<.88)held='old';no=u>=.88
  }else if(act==='swap'){
   pose=path([[0,travelPose],[.06,nest(1,.16)],[.1,nest(1)],[.15,nest(1,.25)],[.23,atDoor],[.32,inMill(.2)],[.37,inMill()],[.43,inMill(.2)],[.51,atDoor],[.58,nest(-1,.2)],[.62,nest(-1)],[.66,nest(-1,.25)],[.73,nest(1,.2)],[.76,nest(1)],[.8,nest(1,.25)],[.85,atDoor],[.9,inMill(.2)],[.94,inMill()],[.97,inMill(.2)],[1,atDoor]],u);
   if(u<.1||u>=.76&&u<.94)held='new';if(u>=.37&&u<.62)held='old';nn=u>=.1&&u<.76;no=u>=.62
  }else if(act==='gauge'){
   const q=l=>target(0,.917,gaugeZ-railZ,l),away={yaw:.35,r:1.3,y:1.5};
   pose=path([[0,travelPose],[.1,nest(-1,.2)],[.15,nest(-1)],[.2,nest(-1,.3)],[.28,q(.18)],[.32,q(0)],[.36,q(.12)],[.42,away],[.86,away],[.92,q(.12)],[.95,q(0)],[1,q(.2)]],u);
   no=u<.15;if(u>=.15&&u<.32||u>=.95)held='old';on=u>=.32&&u<.95;measuring=smooth(u,.42,.47)*(1-smooth(u,.8,.85))
  }else if(act==='place'){
   const p=run.parts[r.old-1],good=p.ok,n=before(good?idx.ok:idx.bad,t-1e-4),[sx,sz]=good?slot(n%bin):[(n%2-.5)*.38,(Math.floor(n%4/2)-.5)*.38];
   const x=good?tables:-2.62,q=l=>target(x-stationX+sx,tableY,tableZ-railZ+sz,l);
   pose=path([[0,target(0,.917,gaugeZ-railZ,.2)],[.4,q(.3)],[.6,q(0)],[.76,q(.3)],[1,travelPose]],u);if(u<.6)held='old'
  }
  carriage.position.x=r.x;arm.update(clock,{pose:[pose.r,pose.y,pose.yaw,0,0,-pose.yaw]});
  const raw=held==='new'&&!redo;hold.raw.visible=raw;hold.part.visible=!!held&&!raw;hold.nestNewRaw.visible=nn&&!redo;hold.nestNew.visible=nn&&redo;hold.nestOld.visible=no;hold.onGauge.visible=on;
  const p=r.old&&run.parts[r.old-1];hold.part.material=hold.nestOld.material=hold.onGauge.material=p&&act!=='pick'&&p.rev==='B'?oldMat:partMat;
  beam.visible=sweep.visible=measuring>.01;beamMat.opacity=.17*measuring;sweep.position.z=Math.sin(clock*3.2)*dims[2]*.6;sweep.position.y=.92+dims[1];
  const text=on||act==='place'?u>.7||act==='place'?'read':'busy':'idle';
  if(shown.text!==text||shown.part!==r.old){shown={text,part:r.old};const c=screenCtx;c.fillStyle='#07161a';c.fillRect(0,0,256,128);c.fillStyle='#8fb7b4';c.font='600 24px Arial';
   c.fillText(p?'Part '+p.id:'Ready',18,38);if(p&&text==='read'){c.fillStyle=p.ok?'#5ff0d4':'#ff8a72';c.font='700 42px Arial';c.fillText((p.dev<0?'−':'+')+Math.abs(p.dev).toFixed(3),18,92);c.font='600 22px Arial';c.fillText('mm',186,92)}else if(p){c.fillStyle='#e8f6f4';c.font='600 30px Arial';c.fillText('Measuring',18,88)}lightBox.needsUpdate=true}
  return r
 }
 // While tonight's part is still being read, the cell stands ready.
 function idle(n,clock){
  mills.forEach((q,i)=>{q.g.visible=i<n;q.bank.update(clock+i*2.7,{phase:0,mode:'idle',product:2,top:151});q.bank.root.getObjectByName('Interlock').visible=false;for(const d of q.doors)d.position.x=d.userData.s*.71});
  carriage.position.x=0;arm.update(clock,{pose:[travelPose.r,travelPose.y,travelPose.yaw,0,0,0]});beam.visible=sweep.visible=false;
  carts.forEach((c,i)=>c.root.position.set(24+i*2,0,5.72));return null
 }
 function perform(S,run,n,t,clock,x1){
  const snap=snapshot(run,t),idx=prepare(run);
  mills.forEach((q,i)=>{
   q.g.visible=i<n;if(i>=n)return;
   const s=snap.mills[i],p=s.phase,busy=s.kind==='cut'||s.kind==='other',on=s.kind==='cut';
   const level=on&&!s.recut?1-.98*smooth(p,.02,.94):0,height=dims[1]*1000;
   q.bank.update(clock+i*2.7,{phase:p,mode:s.kind==='down'?'fault':busy?'running':s.kind==='tool'?'setup':'idle',product:s.kind==='other'?i%2:2,top:147+Math.max(level*height,height*.55)+4});
   q.bank.root.getObjectByName('Interlock').visible=false;
   // Keep a finished part in the chuck until the robot takes it.
   const task=run.tasks.find(k=>k.mill===i&&t>=k.ts&&t<k.swapped),u=task?(t-task.ts)/(task.swapped-task.ts):0;
   const loaded=run.parts.filter(o=>o.mill===i&&o.load<=t).at(-1),gone=o=>{const k=run.tasks.find(k=>k.out===o.id);return k&&t>=k.swapped};
   let show=null;
   if(task){const cut=task.out&&task.load?[.37,.94]:task.out?[.4,9]:[9,.46];if(task.out&&u<cut[0])show={p:run.parts[task.out-1],raw:0};else if(task.load&&u>=cut[1])show={p:run.parts[task.load-1],raw:1}}
   else if(loaded&&(loaded.lostAt==null||t<loaded.lostAt+400)&&!gone(loaded)&&s.kind!=='other')show={p:loaded,raw:on?level:t<loaded.start?1:0};
   q.part.visible=!!show;q.raw.visible=!!show&&show.raw>.02&&show.p.from==null;
   if(show){q.part.material=show.p.rev==='B'?oldMat:partMat;q.raw.scale.set(1,show.raw,1)}
   let open=0;for(const k of run.tasks){if(k.mill!==i||k.ts-.2>t||k.swapped+.2<t)continue;open=Math.max(open,smooth(t,k.ts-.12,k.ts+.02)*(1-smooth(t,k.swapped-.02,k.swapped+.12)))}
   for(const d of q.doors)d.position.x=d.userData.s*(.71+open*.92);
   if(q.inside){q.inside.intensity=s.kind==='down'?2:busy?7:3.6;q.inside.color.setHex(s.kind==='down'?0xff6a4c:0xf6faff)}
   q.glow.material.opacity=s.kind==='down'?.05:busy?.2:.12;q.glow.material.color.setHex(s.kind==='down'?0xff5a44:0xbfeee8)
  });
  robot(run,S.hand??t,clock);
  const picked=before(idx.picks,t),good=before(idx.ok,t),redone=before(idx.redo,t);
  const redoing=idx.redo.length&&t>=run.active&&redone<idx.redo.length;
  trays.blanks.count=redoing?0:picked>=idx.picks.length?0:bin-(picked%bin);trays.redo.count=redoing?bin-redone%bin:0;
  trays.good.count=good&&good%bin===0?(t-idx.ok[good-1]<1.2?bin:0):good%bin;trays.good.material=t>run.active?oldMat:partMat;trays.bad.count=Math.min(4,before(idx.bad,t));
  boxes.count=Math.min(32,Math.floor(good/bin));
  // Carts pass through the aisle when a tray runs out or fills.
  carts.forEach((c,i)=>{
   const kind=i?'take':'bring',near=run.carts.filter(q=>q.kind===kind).find(q=>Math.abs(t-q.t)<2.6),x=i?tables:-tables;
   let px=x1+9+i*2.2;
   if(near){const u=(t-near.t)/2.6;px=u<-.25?x+(x1+9-x)*Math.pow((-u-.25)/.75,1.6):u>.3?x-(x+11)*Math.pow((u-.3)/.7,1.6):x}
   c.root.position.set(px,0,5.72+i*.02);c.root.rotation.y=Math.PI/2;c.update(clock)
  });
  return snap
 }
 let camFrom=null,camNow=null,camKey='',camU=1;
 // Everything but the camera, so the walk can film the same cell with its own.
 function stage(S){
  const run=S.run;sc.userData.look={dark:.05,haze:0,bloom:.075,reach:.92};
  const n=run?run.options.mills:3,t=run?S.t:0,clock=S.clock||0,x1=millX(n-1);
  while(mills.length<n){const q=addMill(mills.length);mills.push(q);dress(q)}
  if(run)setPart(S.model,run.options.metal);
  const shot=run?perform(S,run,n,t,clock,x1):idle(n,clock);
  const day=daylight(t);glass.color.copy(tint).multiplyScalar(day*1.15);sc.environmentIntensity=.92+.4*smooth(day,.5,1.7);
  sc.userData.sun.light.intensity=1.15+.9*smooth(day,.4,1.6);sc.userData.sun.light.color.copy(tint).lerp(tint2.setHex(0xe8f3ff),.72);
  return {n,clock,x1,shot,day}
 }
 function render(S,camera,control,free,w,h,dt,clean){
  const {n,clock,x1,shot}=stage(S);
  // Camera
  const phone=w<=680&&h>=w,aspect=w/h,view=S.view,sway=reduced?0:Math.sin(clock*.13);
  let dir,target,extent,dx=clean||phone?0:.135,dy=clean?0:phone?-.2:-.06,fov=34;
  const center=(x1-1.6)/2;
  if(view==='robot'){target=V(carriage.position.x+.2,1.5,railZ-.6);dir=V(.62+.12*sway,.4,1);extent=5.7}
  else if(view==='mill'){const i=clamp(S.focus??0,0,n-1);target=V(millX(i),1.24,-.1);dir=V(.47+.05*sway,.4,1);extent=2.05}
  else if(view==='gauge'){target=V(stationX+.06,1.16,gaugeZ);dir=V(.5+.1*sway,.36,1);extent=1.75}
  else{target=V(center+.1+(n-3)*.45,1.75,.9);dir=V(-.36+.05*sway,.235,1);extent=Math.max(6.6+(n-2)*1.2,(10.6+n*5.6)/aspect)}
  // A narrow screen looks along the rail, so the whole row still fits.
  if(phone&&view==='cell'){target=V(center-2.2,.8,1.9);dir=V(-1.05,.62+.03*sway,1);extent=13.5+n*2.4}
  else if(phone)extent=Math.max(extent,extent*.8/aspect);
  dir.normalize();let dist=extent*.5/Math.tan(fov*Math.PI/360);
  const id=view+(view==='mill'?S.focus:'')+n;
  if(id!==camKey){camFrom=camNow;camU=camFrom&&!reduced?0:1;camKey=id}
  if(camU<1&&camFrom&&!free){camU=Math.min(1,camU+dt*.9);const k=camU*camU*(3-2*camU);target.lerp(camFrom.target,1-k);dir.lerp(camFrom.dir,1-k).normalize();dist=Math.exp(lerp(Math.log(camFrom.dist),Math.log(dist),k))}
  if(!free){camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target);control.target.copy(target)}
  control.enableRotate=control.enablePan=true;control.minPolarAngle=.2;control.maxPolarAngle=1.5;control.minDistance=.9;control.maxDistance=44;control.update();
  camera.position.z=Math.max(camera.position.z,-3.9);camera.position.y=Math.max(camera.position.y,.25);
  dist=camera.position.distanceTo(control.target);camNow={target:control.target.clone(),dir:camera.position.clone().sub(control.target).normalize(),dist};
  camera.fov=fov;camera.near=.05;camera.far=90;camera.setViewOffset(aspect*1000,1000,-dx*aspect*1000,-dy*1000,aspect*1000,1000);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  lamps.visible=camera.position.y<6.2;
  S.arm=V(carriage.position.x,1.2,railZ);S.points=mills.slice(0,n).map((s,i)=>V(millX(i),3.28,.7)).concat([V(stationX,2.2,gaugeZ)]);
  S.snap=shot;return {sc,dist}
 }
 return {sc,render,stage,mills,carriage,lamps,arm,reflect(on){floor.visible=on;normal.visible=!on}}
}
