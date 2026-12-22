import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {dress,dressAll,surface,room} from '../engine/surfaces.js';
import {model,light as baked,around,picture} from '../engine/load.js';
import {shotOf} from '../engine/camera.js';
import {feel,sinks,allowed,trial,reach,demo,slow,push as force,band} from '../sim/fit.js';
import {makeClear,shape,shade} from './read-clear.js';
import {makeLamp} from './benchlamp.js';
import {makeBearing} from './bearing.js';
import {makeTicks,makeDial} from './ticks.js';

// Read it. The block turns to clear plastic with the finished part inside it. The lamp
// visits every shape and stops at the one the file can't settle: how tight is the seat?
// The visitor sets it by feel, with a real bearing. Fits come from sim/fit.js.
// The gap is drawn 60 times too big, and so is everything the gap causes.
const big=60,mm=.01,tau=Math.PI*2,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,V=(...a)=>new T.Vector3(...a),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const say3=v=>v.toFixed(3);
export async function make(ctx){
 const [bench,partFile,bear,lm,env,wood,woodN,tDrawers,tVice,tOil]=await Promise.all([model('read-bench.glb'),model('part.glb'),makeBearing(),baked('read-bench-light.webp'),around(ctx.rend,'read-bench.hdr'),picture('read-wood.webp'),picture('read-wood-n.webp',false),picture('read-drawers.webp'),picture('read-vice.webp'),picture('read-oilcan.webp'),document.fonts?.load('400 40px Plex').catch(()=>{}),document.fonts?.load('700 40px Manrope').catch(()=>{})]);
 const sc=new T.Scene();sc.environment=env.env;sc.environmentIntensity=.75;sc.background=new T.Color(0x040506);
 // The clear things and what they do to the light share these numbers.
 const block=makeClear(false),clear=makeClear(true),bu=block.uniforms,cu=clear.uniforms;for(const k of ['wall','gA','gB','lampAt','lampCol','front','top','bottom','floorAt'])cu[k]=bu[k];
 const shadeU={wall:bu.wall,gA:bu.gA,gB:bu.gB,lampAt:bu.lampAt,lampCol:bu.lampCol,shadeOn:{value:0},shadeTop:{value:29},shadeFloor:{value:0}};
 // The room --------------------------------------------------------------------
 const woodM=new T.MeshStandardMaterial({color:0xffffff,roughness:.5});woodM.name='benchtop';
 dress(woodM,{wear:.3,tint:.1,scale:.9,key:'benchtop',uniforms:{wood:{value:wood},woodN:{value:woodN},...shadeU},fragmentHead:'uniform sampler2D wood,woodN;'+shape+shade,
  fragment:`{vec2 q=vSpot.xz*mat2(.9986,.0523,-.0523,.9986)*.19+.31;vec3 a=texture2D(wood,q).rgb,k=texture2D(woodN,q).rgb;diffuseColor.rgb=a*.82;vec3 t=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),b=normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz);normal=normalize(normal+((k.x-.5)*t+(k.y-.5)*b)*1.5);roughnessFactor=clamp(k.z*.78+(g1.r-.5)*.22,.18,1.);diffuseColor.rgb*=throughClear(vSpot);}`});
 const mapped=(map,rough,metal)=>{const m=new T.MeshStandardMaterial({map,roughness:rough,metalness:metal});return dress(m,{wear:.3,scale:3})};
 const flat=(c,i)=>new T.MeshStandardMaterial({color:0,emissive:c,emissiveIntensity:i}),coat=(o)=>{const m=new T.MeshStandardMaterial(o);return dress(m,{wear:.35,tint:.15,brush:o.brush||0,scale:4})};
 const over={benchtop:woodM,drawers:mapped(tDrawers,.55,0),vice:mapped(tVice,.5,.45),oilcan:mapped(tOil,.36,.1),duskHigh:flat(0x4c74c8,1.05),duskLow:flat(0xd98f78,.95),peg:coat({color:0x4a3726,roughness:.85}),plaster:coat({color:0x5d605c,roughness:.92}),enamel:coat({color:0x18201f,roughness:.35}),rag:coat({color:0x3c4a59,roughness:.96}),rose:coat({color:0x5e3219,roughness:.42})};
 const rig=new T.Group(),set=bench.parts.room;rig.scale.setScalar(10);set.removeFromParent();rig.add(set);dressAll(rig,over);sc.add(rig);
 rig.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.uv1)return;const src=o.material;o.material=src.clone();o.material.onBeforeCompile=src.onBeforeCompile;o.material.customProgramCacheKey=src.customProgramCacheKey;o.material.lightMap=lm;o.material.lightMapIntensity=5});
 const lamp=makeLamp(bench.parts,{small:ctx.small,power:26});sc.add(lamp.group);
 // The old mount, on a rag, still cracked.
 const old=new T.Mesh(partFile.parts.cracked.geometry,surface('machined',{wear:.5,tint:.3}));old.scale.setScalar(10);old.position.set(-2.03,-.03,-1.76);old.rotation.set(.02,.42,-.015);old.castShadow=old.receiveShadow=true;sc.add(old);
 // The drawing. It has every size but one.
 const sheet=drawing(),paper=new T.MeshStandardMaterial({map:sheet.map,color:0xc2bfb6,roughness:.92});dress(paper,{tint:.06,scale:1.4,key:'sheet',uniforms:shadeU,flatOwn:true,fragmentHead:shape+shade,fragment:'diffuseColor.rgb*=throughClear(vSpot);'});
 const leaf=new T.Mesh(new T.PlaneGeometry(2.97,2.1,30,20).rotateX(-Math.PI/2),paper);{const p=leaf.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=Math.max(0,x-1.05)*Math.max(0,z-.3);p.setY(i,.004+e*.16+.0014*Math.sin(x*5+z*3))}leaf.geometry.computeVertexNormals()}leaf.position.set(-2.02,-.08,-1.0);leaf.rotation.y=.2;leaf.receiveShadow=leaf.castShadow=true;sc.add(leaf);
 // The job: raw block, clear block, clear part, dial, ticks and bearing move as one.
 const job=new T.Group();sc.add(job);const boxG=new T.BoxGeometry(1.16,.37,.92).translate(0,.105,0),rawG=new RoundedBoxGeometry(1.16,.37,.92,2,.0065).translate(0,.105,0);
 const note=ink(),rawU={front:bu.front,fill:{value:29},base:{value:-7.9},note:{value:note}},raw=new T.MeshStandardMaterial({color:0xd6d9db,metalness:1,roughness:.27});
 dress(raw,{wear:.07,tint:.02,scale:7,key:'rawblock',uniforms:rawU,vertexHead:'uniform float fill,base;',vertex:'vec3 transformed=vec3(position.x,position.y>.1?max(fill*.01+position.y-.29,base*.01):base*.01+position.y+.08,position.z);',fragmentHead:'uniform float front,fill,base;uniform sampler2D note;',
  fragment:`{vec3 p=vOwn*100.;if(p.x<front+(texture2D(grime,p.yz*.012+p.x*.004).r-.5)*7.*step(front,57.)*step(-57.,front))discard;
   float u=abs(vOwnN.x)>.5?p.z:p.x,rr=roughnessFactor;
   if(abs(vOwnN.y)<.4){ // Band saw: the blade came down across the bar. Even lines, some deeper, and a step where it rested.
    float g=texture2D(grime,vec2(u*.013,p.y*.0017)).r,k=u+p.y*.07+(g-.5)*.12;normal=ripple(normal,k/.8,.00013,rr,faceDirection);normal=ripple(normal,k/4.3+.2,.00022*g,rr,faceDirection);normal=ripple(normal,k/19.+g*.1,.0011,rr,faceDirection);rr=max(rr,.3);}
   else{ // The way it left the mill that rolled it: fine lines along the bar, and somebody's marker.
    float g=texture2D(grime,vec2(p.x*.0011,p.z*.05)).r;normal=ripple(normal,p.z/.45,.00002,rr,faceDirection);normal=ripple(normal,p.z/46.+.1,.003,rr,faceDirection);rr=clamp(rr+(g-.5)*.03,.2,.6);
    vec2 q=vec2(p.x+50.,-p.z-14.)/vec2(48.,24.);if(vOwnN.y>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float w=texture2D(note,q).r*(.82+.3*g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.013,.02),w);metalnessFactor*=1.-w;rr=mix(rr,.3,w);}}
   roughnessFactor=rr;}`});
 const rawMesh=new T.Mesh(rawG,raw);rawMesh.castShadow=rawMesh.receiveShadow=true;job.add(rawMesh);
 const solid=new T.Mesh(boxG,block.material);solid.receiveShadow=true;solid.visible=false;job.add(solid);
 const mount=new T.Mesh(partFile.parts.mount.geometry.clone().scale(10,10,10),clear.material);mount.receiveShadow=true;mount.visible=false;job.add(mount);
 const ticks=makeTicks({drawn:0});ticks.position.y=.28;ticks.visible=false;job.add(ticks);
 const dial=makeDial();dial.visible=false;job.add(dial);
 const mark=new T.Mesh(new T.CylinderGeometry(.012,.012,.02,3).rotateX(Math.PI/2).rotateZ(Math.PI),new T.MeshStandardMaterial({color:0xd6452b,roughness:.4}));mark.scale.set(1,1,.6);job.add(mark);mark.visible=false;
 job.add(bear);
 // Twelve more in a tray: every size a 42 mm bearing is allowed to be.
 const trayAt=V(2.32,-.045,-.58),trayTurn=-14*Math.PI/180,slot=i=>{const x=(i%4-1.5)*.49,z=-((i/4|0)-1)*.49;return V(trayAt.x+x*Math.cos(trayTurn)+z*Math.sin(trayTurn),trayAt.y,trayAt.z-x*Math.sin(trayTurn)+z*Math.cos(trayTurn))};
 const rows=bear.mini.map(m=>{const o=new T.InstancedMesh(m.geometry,m.material,12);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;sc.add(o);return o}),dummy=new T.Object3D(),seats=allowed.map((_,i)=>slot(i));
 const place=(i,p,tilt=0,turn=i*1.7)=>{dummy.position.copy(p);dummy.rotation.set(tilt*.3,turn,tilt);dummy.updateMatrix();for(const r of rows)r.setMatrixAt(i,dummy.matrix)};
 seats.forEach((p,i)=>place(i,p));

 // Where the camera and the lamp go -------------------------------------------------
 // A phone sees less to each side and has the words at the bottom, so it stands further back and holds the picture higher.
 const phone=ctx.small,shot=(eye,at,fov,x,y,tall,far)=>shotOf(eye,at,fov,{shift:[x,y+(phone?.13:0)],tall:phone?far:tall}),shots={
  wide:shot([1.05,1.75,6.1],[-.12,.42,-.5],24,.05,0,.75,.75),block:shot([.75,2.15,3.3],[-.05,.02,-.05],25,.07,.02,.2,.62),
  ask:shot([.1,2.3,1.95],[0,.06,-.04],24,.05,.02,.2,1.05),fit:shot([-.62,1.55,1.55],[0,.12,.02],25,.1,.03,.3,.68),
  trial:shot([1.5,2.75,3.75],[phone?.78:.92,.12,-.28],27,0,.03,.75,1.35),end:shot([-.3,1.12,1.02],[0,.17,.02],25,.1,.03,.3,.72)};
 const visits=[ // where the shade goes, what it looks at, which shapes light up, and what they are
  {k:'bolts',from:[-1.5,2.3,.75],at:[-.41,.1,.29],to:[1]},{k:'pockets',from:[-.75,2.5,1.0],at:[.1,.1,.36],to:[2]},{k:'pins',from:[-.2,2.6,.2],at:[.49,.1,0],to:[3]},
  {k:'boss',from:[-.6,2.5,-.6],at:[.1,.2,-.2],to:[4,5]},{k:'bore',from:[-1.0,2.6,-.2],at:[0,.05,0],to:[6,0]}];
 const info={bolts:'Bolt holes. Four of them, 8.4 mm. Nothing to ask.',pockets:'Pockets. They only save weight. Nothing to ask.',pins:'Two small holes, 5 mm. Nothing to ask.',boss:'The outside of the ring, 54 mm. Nothing to ask.',bore:'The hole through the middle, 34 mm. Nothing to ask.',seat:'The bearing sits here. Nearly right is no use.'};

 const st={part:'metal',t:0,size:41.985,shown:41.985,x:0,tilt:.1,lift:0,bear:'bench',push:0,pull:0,w:0,w0:1,a:0,o:0,wob:0,off:V(),spin:9,auto:null,seen:{},trial:null,tried:0,home:false,flicked:0,good:0,glow:new Float32Array(8),want:new Float32Array(8),dial:0,ticked:0};
 const at={bench:V(1.02,-.075,.78),pos:V(1.02,-.075,.78),from:V(),k:1,dur:1,arc:0};let F=feel(st.size);
 // Sound ----------------------------------------------------------------------------
 const snd=ctx.sound,hum=snd.hiss({freq:140,q:.4}),creak=snd.note({type:'sawtooth',partials:[[1,.5],[1.51,.3],[2.02,.2]]}),groan=snd.hiss({freq:300,q:6}),whirr=snd.note({partials:[[1,.5],[2,.25],[3.01,.12]]}),air=snd.hiss({freq:1700,q:.6}),rattle=snd.hiss({freq:2400,q:2.5});
 const tap=(i)=>snd.hit([[520+i*62,.5,.4],[1040+i*124,.25,.16]],{gain:.09,snap:.15});
 function voice(){const run=st.w>.3&&st.home?st.w/45:0,tight=F.d>4&&st.home,loose=F.kind==='loose'&&st.home;hum.set({gain:.03});
  const e=st.push>0&&F.d>0&&!st.home?Math.min(1,st.push/1300):0;creak.set({freq:70+e*150+Math.sin(st.t*31)*6*e,gain:e*.07});groan.set({gain:e*.16,freq:260+e*500});
  whirr.set({freq:150+run*420,gain:run*(tight?.05:loose?.03:.022)});rattle.set({gain:loose?run*.16*(.6+.4*Math.sin(st.a*3)):tight?run*.09:run*.006,freq:tight?900:2600})}

 const lines={
  tight:['Too tight. It takes a hard push.','Drag it all the way down, or turn the steel ring to open the seat.'],
  squeezed:['Too tight. The balls are squeezed.','Flick it. It should spin for nine seconds.'],
  stiff:['It stops at once. The seat is squeezing it.','Turn the steel ring clockwise to make the seat bigger.'],
  loose:['Too loose. It drops in and rattles.','Flick it and watch the outer ring.'],
  creeps:['Too loose. The whole ring creeps round and wears the seat.','Turn the steel ring back to make the seat smaller.'],
  right:['It slides in by hand and sits still.','Now flick it.'],
  spins:['That is how it should spin.','But this is one bearing. The next may be a little bigger.']};
 const tell=k=>{if(st.said!==k){st.said=k;ctx.say(...lines[k])}};
 // The act -----------------------------------------------------------------------------
 function setSize(v,byHand){v=clamp(Math.round(v*1000)/1000,reach.least,reach.most);if(v===st.size)return;st.size=v;F=feel(v);snd.tick({gain:.05,pan:.1});
  if(byHand)stopAuto();if(st.home||st.x>0)unseat();if(st.good){st.good=0}if(byHand&&st.part==='fit'&&!st.trial){st.said='';ctx.hint(`Seat ${say3(v)} mm. Now push the bearing in.`)}}
 function unseat(){st.home=false;st.x=0;st.w*=.2;st.tilt=.1;st.flicked=0;snd.tick({gain:.09})}
 function pushTo(n){st.push=clamp(n,0,1600)}
 function seated(){
  st.home=true;st.push=0;st.pull=0;st.x=12;st.flicked=0;st.w=0;st.tries=(st.tries||0)+1;
  if(F.kind==='loose'){snd.play('metal2',{gain:.16,rate:1.5});snd.ring({gain:.16});st.bump=.8;tell('loose')}
  else if(F.d>=5){snd.thud({gain:.3});tell('squeezed')}
  else{air.set({gain:0},.12);snd.hit([[190,.12,.7],[2600,.04,.2]],{gain:.12,snap:.2});tell('right')}
 }
 function flick(w){if(!st.home)return;st.t=0;w=clamp(Math.abs(w)<8?26*(w<0?-1:1):w,-46,46);st.w0=Math.abs(w);st.w=Math.abs(w);st.dir=Math.sign(w)||1;st.flicked=.001;st.spin=F.spin;snd.hit([[3100,.06,.3],[5200,.04,.2]],{gain:.09,snap:.3})}
 const begin=()=>{ // the spare plastic drains away and leaves the part
  if(st.part==='fit'||st.part==='done')return;if(st.part!=='drain'){st.part='drain';st.t=0;st.want.fill(1);st.want[7]=1;bu.front.value=60;rawMesh.visible=false;solid.visible=mount.visible=true;shadeU.shadeOn.value=2;lamp.look([-1.2,2.15,-1.2],[.02,.12,.05]);ctx.eye.go(shots.fit,2.6);snd.play('hiss2',{gain:.05,rate:.8});ctx.say('Set the seat. Push the bearing in. Flick it.','Turn the steel ring for the size. Drag the bearing down.')}
 };
 function fly(to,seconds,arc=.5){at.from.copy(at.pos);at.to=to.clone();at.k=0;at.dur=seconds;at.arc=arc}
 function startTrial(){if(st.trial)return;st.trial={t:-.9,n:0,size:st.size,stuck:trial(st.size).stuck};st.ticked=0;ticks.visible=true;ctx.eye.go(shots.trial,2);lamp.look([-.75,2.45,-1.5],[.35,.1,-.1]);ctx.say('A 42 mm bearing may be sold in twelve sizes. Try them all.','From 41.989 to 42.000 mm.');fly(V(1.42,-.075,.74),.8,.45);st.home=false;st.bear='park'}
 function endTrial(){const T0=st.trial;st.trial=null;const ok=T0.stuck.length===0;
  if(ok){st.part='done';ticks.draw(25);ctx.stamp(`Seat ${say3(band.low)} to ${say3(band.high)} mm.`);ctx.store.seat=T0.size;sheet.write();lamp.look([-1.15,2.1,-1.3],[0,.15,.05]);st.lit=1.6;st.away=1;
   ctx.say('Any size in this ring works: 0.025 mm to spend.','25 marks, 0.001 mm each. Everything after this spends some.');ctx.done();snd.hit([[523,1.6,.3],[784,1.4,.2],[1046,1.1,.12]],{gain:.13,snap:0});ctx.eye.go(shots.end,2.8)}
  else{ctx.say(`${T0.stuck.length===1?'The biggest one won’t':T0.stuck.length+' of the 12 won’t'} go in. The seat must be 42.000 or more.`,'Turn the steel ring clockwise a little.');ctx.eye.go(shots.fit,1.8);st.said='';ticks.draw(0)}
  fly(V(0,.42,0),1,.35);st.bear='come';st.x=0;st.tilt=.1}
 // FORGE does it slowly by itself: too tight, too loose, right.
 const film=()=>[[.2,()=>setSize(41.98)],[1.4,()=>{st.ramp=1}],[4.6,()=>flick(30)],[7,()=>setSize(42.046)],[8.8,()=>{st.ramp=1}],[10.4,()=>flick(34)],[14.4,()=>setSize(42.012)],[16.2,()=>{st.ramp=1}],[18.6,()=>flick(40)]];
 function forge(){if(st.part!=='fit'){begin();return}if(st.trial)return;st.auto={t:0,list:film()}}
 function stopAuto(){st.auto=null;st.ramp=0}

 const plane=new T.Plane(V(0,1,0),0),hit=V(),spot=(p,y)=>{plane.constant=-(y+job.position.y);return p.ray.ray.intersectPlane(plane,hit)?{x:hit.x,z:hit.z,r:Math.hypot(hit.x,hit.z),a:Math.atan2(-hit.z,hit.x)}:null};
 const onBear=p=>{const s=spot(p,.28-st.x*mm+.1);return s&&s.r<.218},onDial=p=>{const s=spot(p,.24);return s&&s.r>.2&&s.r<.42};
 const reset=()=>{Object.assign(st,{part:'metal',t:0,size:41.985,shown:41.985,x:0,tilt:.1,bear:'bench',push:0,pull:0,w:0,a:0,o:0,auto:null,trial:null,home:false,flicked:0,good:0,said:'',lit:0,away:0,off_:0,after:0,down:0,visit:-1,dial:0,ramp:0});F=feel(st.size);st.glow.fill(0);st.want.fill(0);at.pos.copy(at.bench);at.k=1;bu.front.value=-60;bu.top.value=29;rawU.fill.value=29;rawU.base.value=-7.9;rawMesh.visible=true;solid.visible=mount.visible=dial.visible=mark.visible=ticks.visible=false;ticks.draw(0,true);ticks.glow=0;job.position.y=0;cu.cutAt.value=99;shadeU.shadeOn.value=0;shadeU.shadeTop.value=29;sheet.clear();seats.forEach((p,i)=>place(i,p));for(const r of rows)r.instanceMatrix.needsUpdate=true};
 let done=false;
 const S={scene:sc,shots,start:'wide',limits:{x:.5,y:.28,zoom:.35},st,lamp,uniforms:bu,part:cu,ticks,dial,begin,forge,flick,setSize,startTrial,
  look:()=>({aperture:st.part==='fit'||st.part==='done'?.02:.03,maxBlur:.012,exposure:1.05,bloom:.05,vignette:.42,shadows:[.96,1,1.06],lights:[1.03,1,.96]}),
  hero:()=>V(0,.15+job.position.y,0),
  focus:cam=>cam.position.distanceTo(hit.set(0,.2+job.position.y,.12)),
  back:{how:'The software finds holes, walls and pockets in the 3D file and matches the 42 mm seat to a standard bearing. No machine cuts exactly 42, and the file doesn’t say how much error is allowed. So it asks one question at the start instead of guessing.',
   hard:'Some answers depend on where the part will live. At 20 below zero, aluminium closes on the steel ring by about 0.018 mm. The software has to know which of its guesses are dangerous, and ask only about those.',
   worth:'A question on the first day costs a minute. The same question found by a machinist on day six stops the job. Every answer is kept, so the next similar part starts with it.',links:[['How a bearing is sized (ISO fits, JTEKT)','https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/9-3000.html']]},
  controls:[{id:'seat',type:'range',label:'Seat size in millimetres',min:reach.least,max:reach.most,step:reach.step,get:()=>st.size,set:v=>{begin();setSize(v,true)},text:()=>`${say3(st.size)} mm, ${{tight:'too tight',snug:'tight',right:'slides in by hand',loose:'too loose'}[F.kind]}`},
   {id:'push',type:'button',label:'Push the bearing in',run(){begin();stopAuto();st.ramp=1}},{id:'flick',type:'button',label:'Flick the bearing',run(){stopAuto();flick(36)}},{id:'forge',type:'button',label:'Let FORGE try it',run:forge}],
  enter(){room.boxed.value=1;room.boxLo.value.set(-13,-.08,-5.2);room.boxHi.value.set(13,15,14);room.probe.value.set(.2,.6,.2);reset();lamp.on=1;lamp.look([-1.5,2.3,-.25],[.05,.05,.25],true);ctx.say('A drawing gives the shape of the part.','FORGE looks inside the block for it.');if(!ctx.still)ctx.eye.go(shots.block,6.5)},
  jump(t){if(t<0){st.part='look';begin();st.t=9;bu.top.value=-8;for(let i=0;i<40;i++)S.update(.05,0);ctx.eye.cut(shots.fit)}else for(let i=0;i<t*30;i++)S.update(1/30,0)},
  grab(p){
   if(st.part==='done'||st.part==='fit'){
    if(onBear(p)){stopAuto();const y0=p.py,x0=p.px;if(st.home){let last=0;return {move(q){last=last*.6+(q.dx||0)*.4;if(Math.abs(q.dx)>1)flick(clamp((q.dx||0)*3.2,-46,46))},up(q){if(q.tap)flick(34)}}}
     if(st.trial)return null;return {move(q){pushTo((q.py-y0)*(ctx.small?11:8.5))},up(q){if(q.tap){st.ramp=2}pushTo(0)}}}
    if(!st.trial&&onDial(p)){stopAuto();let a=spot(p,.24).a,v=st.size;return {move(q){const s=spot(q,.24);if(!s)return;v=clamp(v+dial.turn(a,s.a),reach.least,reach.most);a=s.a;setSize(v,true)}}}}
   return null},
  hover(p){if(st.part!=='fit'&&st.part!=='done')return'';return onBear(p)?st.home?'ew-resize':'ns-resize':onDial(p)?'pointer':''},
  press(p){if(st.part==='look'||st.part==='ask'){const s=spot(p,.14);if(s&&Math.abs(s.x)<.58&&Math.abs(s.z)<.46&&st.part==='look'){const x=Math.abs(s.x)*100,z=Math.abs(s.z)*100,r=s.r*100,k=r<17?'bore':r<21?'seat':r<30?'boss':Math.hypot(x-41,z-29)<8?'bolts':Math.hypot(x-49,z)<3?'pins':(z>32&&x<23)||(x>32&&x<44.5&&z<17.5)?'pockets':'';if(k){ctx.hint(info[k]);return}}begin()}},
  key(e){if(st.part==='look'||st.part==='ask'||st.part==='metal'){if(e.key==='Enter'){begin();return true}return false}
   const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){setSize(st.size+d*(e.shiftKey?.005:.001),true);return true}if(e.key==='Enter'){stopAuto();if(st.home)flick(36);else st.ramp=1;return true}if(e.key==='f'){stopAuto();flick(36);return true}return false},
  async leave(){ // the metal comes back, from the bottom up
   if(st.part==='metal')return;const t0=performance.now();if(st.trial)st.trial.stop=1;rawMesh.visible=true;bu.front.value=-60;rawU.base.value=-7.9;st.leave=0;dial.visible=mark.visible=false;ctx.eye.go(shots.block,1.7);
   await new Promise(k=>{const f=()=>{const t=(performance.now()-t0)/1500;st.leave=Math.min(1,t);if(t>=1)k();else requestAnimationFrame(f)};f()})},
  update(dt,time){
   st.t+=dt;const g=st.glow;for(let i=0;i<8;i++)g[i]+=(st.want[i]-g[i])*Math.min(1,dt*(st.want[i]>g[i]?5:3));bu.gA.value.set(g[0],g[1],g[2],g[3]);bu.gB.value.set(g[4],g[5],g[6],g[7]);
   if(st.part==='metal'&&st.t>1.5){if(!solid.visible){solid.visible=true;lamp.look([-2.35,.95,.15],[.5,.05,0]);snd.play('hiss1',{gain:.04,rate:.7});shadeU.shadeOn.value=.01;ctx.say('Light shows the finished part inside.','Everything round it has to be cut away.')}
    const k=clamp((st.t-2.2)/1.9,0,1);bu.front.value=lerp(-60,60,ease(k));shadeU.shadeOn.value=Math.max(.011,k);rawMesh.castShadow=k<.4;st.want[0]=.35*k;if(k>=1){rawMesh.visible=false;st.part='look';st.t=0;st.visit=-1}}
   if(st.part==='look'){const i=Math.min(visits.length+3,Math.floor(st.t/1.05));if(i!==st.visit){st.visit=i;const v=visits[i];if(v){lamp.look(v.from,v.at);for(const k of v.to)st.want[k]=k?1:.62;tap(i);if(i===0)ctx.say('The lamp visits every shape that must be cut.','Press on one to ask about it.')}
     else if(i===visits.length){lamp.look([-1.25,2.6,-.35],[0,.22,0])}else if(i===visits.length+1)lamp.look([-1.35,2.3,.45],[-.3,.12,.2]);
     else if(i===visits.length+2){lamp.look([-1.35,2.1,-1.15],[0,.2,0]);st.part='ask';st.t=0;ctx.eye.go(shots.ask,3.2);ctx.say('42 millimetres. But how tight?','The drawing doesn’t say. FORGE doesn’t guess. It asks.');sheet.ask()}}}
   if(st.part==='ask'){st.want[7]=0;if(st.t>5.2)begin()}
   if(st.part==='drain'){const k=ctx.still?1:clamp((st.t-.25)/2.1,0,1),lev=lerp(29,-8.2,ease(k));bu.top.value=lev;cu.cutAt.value=lev;shadeU.shadeTop.value=29;solid.visible=k<1;if(k>=1){const j=clamp((st.t-2.4)/.35,0,1);job.position.y=-.0775*j*j;if(j>=1&&!st.down){st.down=1;snd.thud({gain:.16})}}
    if(st.t>1.6&&st.bear==='bench'){st.bear='come';fly(V(0,.42,0),1.3,.5)}
    if(st.t>2.9){st.part='fit';st.t=0;st.down=0;dial.visible=mark.visible=true}}
   if(st.part==='fit'||st.part==='done')st.dial+=(1-st.dial)*Math.min(1,dt*3.2);
   // Seat, dial and the marks.
   st.shown+=(st.size-st.shown)*Math.min(1,dt*11);const gap=big*(st.shown-demo)/2,inHole=st.x>.2&&F.d>0?clamp(st.x/12,0,1):0;
   bu.wall.value.set(lerp(gap,Math.max(gap,0),st.home?1:0),lerp(gap,Math.max(gap,0),Math.min(1,inHole*3)));cu.stress.value+=((F.d>0?Math.min(1.25,pressureOf(F.d)*(st.home?1:inHole*.8)):0)-cu.stress.value)*Math.min(1,dt*7);
   const face=Math.atan2(-(ctx.eye.cam.position.z),ctx.eye.cam.position.x);dial.show(st.shown,face);{st.off_=lerp(st.off_||0,st.away?1:0,Math.min(1,dt*2.2));const o=ease(clamp(st.off_*1.02,0,1));dial.position.set(1.02*o,lerp(.182+(1-ease(clamp(st.dial,0,1)))*.55,-.078-job.position.y,o)+Math.sin(Math.PI*o)*.5,.5*o)}mark.position.set(Math.cos(face)*.2585,.2835,-Math.sin(face)*.2585);mark.rotation.y=face-Math.PI/2;mark.visible=dial.visible&&st.dial>.9&&!st.away;
   // The bearing.
   if(st.auto){st.auto.t+=dt;while(st.auto?.list.length&&st.auto.t>st.auto.list[0][0]){const f=st.auto.list.shift()[1];f()}}
   const seatY=.28-st.x*mm;
   if(at.k<1){at.k=Math.min(1,at.k+dt/at.dur);const e=ease(at.k);at.pos.lerpVectors(at.from,at.to,e);at.pos.y+=Math.sin(Math.PI*at.k)*at.arc;if(at.k>=1&&st.bear==='come'){st.bear='rest';st.drop=.42;snd.hit([[1500,.18,.3],[2900,.12,.2]],{gain:.1})}}
   if(st.bear==='rest'){
    if(st.ramp){const need=st.ramp===2?110:Math.max(90,force(F.d)*1.04);st.push=Math.min(need,st.push+dt*(st.ramp===2?400:Math.max(260,need*.75)));if(st.ramp===2){st.rampT=(st.rampT||0)+dt;if(st.rampT>.7){st.ramp=0;st.rampT=0;if(!st.home){st.push=0;if(F.d>5)tell('tight')}}}if(st.home)st.ramp=0}
    if(!st.home&&st.push>4){st.tilt+=(0-st.tilt)*Math.min(1,dt*9);
     if(Math.abs(st.tilt)<.03){const to=F.d>0?sinks(F.d,st.push):12,speed=F.kind==='loose'?90:F.d>0?16:15;if(to>st.x){st.x=Math.min(to,st.x+dt*speed);st.fall=F.d<=0}if(F.d<=0)air.set({gain:F.kind==='right'?.05:0,freq:1500-st.x*60},.05);
      if(F.d>=5&&st.push>60){const kg=Math.round(st.push/9.81);if(st.x>.3)tell('tight');ctx.hint(`${Math.round(st.push/10)*10} N. Like ${kg} kg standing on it.`)}
      if(st.x>=11.95)seated()}}
    else if(!st.home&&st.fall&&st.x>0){st.x=Math.min(12,st.x+dt*(F.kind==='loose'?90:13));if(st.x>=12)seated()} // it goes on by its own weight
    else if(!st.home&&st.x<.3)st.tilt+=(.1-st.tilt)*Math.min(1,dt*6);
    if(!st.home&&st.x===0)st.fall=false;
    st.drop=(st.drop||0)*Math.exp(-dt*9);st.bump=(st.bump||0)*Math.exp(-dt*5);
    const loose=st.home?Math.max(0,gap)*mm*.92:0;if(st.w>0){st.wob+=dt*st.w*(loose>.008?.42:.1)}st.off.set(Math.cos(st.wob)*loose,0,-Math.sin(st.wob)*loose);
    at.pos.set(st.off.x,.28-st.x*mm-.21*Math.sin(st.tilt)*(st.home?0:1)+st.drop*.3+Math.abs(Math.sin(st.t*22))*st.bump*.02,st.off.z)}
   bear.position.copy(at.pos);const wild=st.home&&F.kind==='loose'?st.w/46*.02*F.wobble/8:0;bear.rotation.set(Math.sin(st.wob)*wild,0,(st.bear==='rest'&&!st.home?st.tilt:0)+Math.cos(st.wob)*wild);
   if(st.w>0){st.w=slow(st.w,st.w0,st.spin,dt);const da=st.w*dt*(st.dir||1);st.a+=da;if(st.home&&F.play>30)st.o+=da*F.creep/360*big;st.flicked+=dt}
   bear.turn(st.a,st.o);cu.ringAt.value.set(at.pos.y/mm,st.bear==='rest'?1:0,0);
   if(st.home&&st.flicked>.5&&!st.trial){if(F.kind==='loose'&&st.flicked>1.2)tell('creeps');else if(F.d>=5&&st.w<=0)tell('stiff');else if(F.kind!=='loose'&&F.d<5&&st.part==='fit'){tell('spins');if(st.flicked>3.4)startTrial()}}
   // Twelve bearings, one after another.
   if(st.trial){const R=st.trial;R.t+=dt;const gapT=.27,each=1.2;let n=0;const F0=R.from||=seats.map(s=>s.clone());if(R.stop){R.back=Math.min(1,(R.back||0)+dt/.7);const e=ease(R.back);for(let i=0;i<12;i++){const q=V().lerpVectors(F0[i],seats[i],e);if(F0[i].distanceTo(seats[i])>.01)q.y+=Math.sin(Math.PI*e)*.3;place(i,q)}}else for(let i=0;i<12;i++){const t=clamp((R.t-i*gapT)/each,0,1),s=seats[i],stuck=R.stuck.includes(allowed[i]);if(t<=0||t>=1){F0[i].copy(s);place(i,s);if(t>=1)n++;continue}
     const topY=.52+job.position.y,low=(stuck?.262:.16)+job.position.y;let q;if(t<.42){const e=ease(t/.42);q=V(lerp(s.x,0,e),lerp(s.y,topY,e)+Math.sin(Math.PI*e)*.35,lerp(s.z,0,e))}else if(t<.62){const e=clamp((t-.42)/.1,0,1);q=V(0,lerp(topY,low,e*e),0);if(e>=1&&!(R.hits||={})[i]){R.hits[i]=1;if(stuck)snd.hit([[900,.2,.5],[1700,.16,.3]],{gain:.16});else snd.hit([[2100+i*70,.16,.4],[3300+i*90,.1,.2]],{gain:.1,snap:.4});if(!R.stuck.length)ticks.draw((i+1)/12*25)}}else{const e=ease((t-.62)/.38);q=V(lerp(0,s.x,e),lerp(low,s.y,e)+Math.sin(Math.PI*Math.sqrt(e))*.55,lerp(0,s.z,e))}
     F0[i].copy(q);place(i,q,stuck&&t>.5&&t<.66?.1:0,i*1.7+t*3)}for(const r of rows)r.instanceMatrix.needsUpdate=true;if(R.stop){if(R.back>=1)st.trial=null}else if(n===12)endTrial()}
   if(st.part==='done'){st.lit=Math.max(0,(st.lit||0)-dt*.5);if(st.bear==='rest'&&!st.home&&!st.after){st.after=1;st.said='right';st.ramp=1;done=true}if(st.home&&st.after===1){st.after=2;flick(44)}}
   ticks.glow+=((st.trial?1:Math.min(1,Math.max(st.part==='done'?.9:0,st.lit||0)))-ticks.glow)*Math.min(1,dt*4);ticks.update(dt);lamp.power+=((st.part==='done'&&!st.trial?15:26)-lamp.power)*Math.min(1,dt*1.5);
   if(st.leave!==undefined&&st.leave>0){rawU.fill.value=lerp(-7.8,29,ease(st.leave));job.position.y=lerp(job.position.y,0,.2);bu.front.value=-60;rawMesh.castShadow=true}
   if(st.part==='fit'&&!st.trial&&!st.auto&&(ctx.idle()>13&&st.t>13||ctx.film&&st.t>3.5)&&!(st.home&&F.kind==='right')){st.t=0;forge()}
   // The lamp, and what it gives to everything clear.
   lamp.update(dt);bu.lampAt.value.copy(lamp.light.position).sub(job.position).multiplyScalar(100);const e=lamp.light.intensity/Math.PI;bu.lampCol.value.set(lamp.light.color.r*e,lamp.light.color.g*e,lamp.light.color.b*e);shadeU.shadeFloor.value=job.position.y*100;voice()
  },dispose(){sheet.map.dispose();note.dispose();dial.map.dispose()}};
 return S
}
const pressureOf=d=>d/28;

// What somebody wrote on the bar with a marker.
function ink(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,256);g.strokeStyle='#fff';g.lineWidth=15;g.lineCap=g.lineJoin='round';
 // Strokes, not a font: 6 0 6 1.
 const s=[[[92,40],[52,96],[38,160],[62,204],[104,196],[112,150],[84,124],[46,148]],[[190,48],[154,84],[146,150],[170,206],[212,188],[226,120],[214,62],[186,46]],[[326,36],[288,92],[272,160],[296,206],[338,192],[344,146],[316,124],[280,150]],[[392,74],[428,40],[420,124],[412,208]]];
 for(const q of s){g.beginPath();g.moveTo(...q[0]);for(let i=1;i<q.length-1;i++)g.quadraticCurveTo(q[i][0],q[i][1],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);g.lineTo(...q.at(-1));g.stroke()}g.lineWidth=9;g.beginPath();g.moveTo(30,236);g.quadraticCurveTo(230,222,470,232);g.stroke();
 const t=new T.CanvasTexture(c);t.anisotropy=8;return t}

// A paper drawing of the part, one to one. Every size has its error written beside it,
// except the one that matters.
function drawing(){
 const W=2048,H=1448,k=W/297,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;let state='';
 const line=(...q)=>{g.beginPath();for(let i=0;i<q.length;i+=2)i?g.lineTo(q[i]*k,q[i+1]*k):g.moveTo(q[0]*k,q[1]*k);g.stroke()},circle=(x,y,r)=>{g.beginPath();g.arc(x*k,y*k,r*k,0,tau);g.stroke()},text=(s,x,y,h=3.4,a='center')=>{g.font=`400 ${h*k}px Plex,monospace`;g.textAlign=a;g.fillText(s,x*k,y*k)};
 const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x*k,y*k,w*k,h*k,r*k);g.stroke()},arrow=(x,y,a)=>{g.save();g.translate(x*k,y*k);g.rotate(a);g.beginPath();g.moveTo(0,0);g.lineTo(-2.6*k,.65*k);g.lineTo(-2.6*k,-.65*k);g.fill();g.restore()};
 const dim=(x0,y0,x1,y1,s,off=1.6)=>{line(x0,y0,x1,y1);const a=Math.atan2(y1-y0,x1-x0);arrow(x1,y1,a);arrow(x0,y0,a+Math.PI);g.save();g.translate((x0+x1)/2*k,(y0+y1)/2*k);g.rotate(Math.abs(a)>1.5?-Math.PI/2:a);g.textAlign='center';g.font=`400 ${3.3*k}px Plex,monospace`;g.fillText(s,0,-off*k);g.restore()};
 function draw(){
  g.fillStyle='#ded8c8';g.fillRect(0,0,W,H);const s=g.createLinearGradient(0,0,W,H);s.addColorStop(0,'#ffffff18');s.addColorStop(1,'#6b553512');g.fillStyle=s;g.fillRect(0,0,W,H);
  // Folded twice, then handled with oily fingers.
  for(const x of [99,198]){g.fillStyle='#7d6d521c';g.fillRect(x*k-3,0,3,H);g.fillStyle='#ffffff50';g.fillRect(x*k,0,2,H)}for(const [x,y,r] of [[36,176,9],[44,170,7],[212,22,11]]){const q=g.createRadialGradient(x*k,y*k,0,x*k,y*k,r*k);q.addColorStop(0,'#5a432224');q.addColorStop(1,'#5a432200');g.fillStyle=q;g.fillRect((x-r)*k,(y-r)*k,2*r*k,2*r*k)}
  g.strokeStyle=g.fillStyle='#23262b';g.lineWidth=.35*k;rr(8,8,281,194,.1);g.lineWidth=.42*k;
  const X=84,Y=74;rr(X-55,Y-43,110,86,13);for(const r of [30,27,21,17])circle(X,Y,r);for(const sx of [-1,1]){for(const sy of [-1,1]){circle(X+sx*41,Y+sy*29,7.2);circle(X+sx*41,Y+sy*29,4.2)}circle(X+sx*49,Y,2.5);rr(X-23,Y+sx*36-4,46,8,4);rr(X+sx*38.6-5.9,Y-17.5,11.8,35,4.8)}
  g.lineWidth=.16*k;g.setLineDash([5*k,1.2*k,1*k,1.2*k]);line(X-61,Y,X+61,Y);line(X,Y-49,X,Y+49);g.setLineDash([]);g.lineWidth=.2*k;
  dim(X-55,Y+53,X+55,Y+53,'110 ± 0.1');dim(X-62,Y+43,X-62,Y-43,'86 ± 0.1');line(X-55,Y+30,X-55,Y+56);line(X+55,Y+30,X+55,Y+56);line(X-42,Y-43,X-65,Y-43);line(X-42,Y+43,X-65,Y+43);
  // The seat: a leader out to its size, and nothing after it.
  line(X+14.8,Y-14.9,X+40,Y-52,X+60,Y-52);arrow(X+14.8,Y-14.9,2.17);text('Ø 42',X+41,Y-54,4.6,'left');line(X+41,Y+29,X+66,Y+36);text('4 x 8.4',X+67,Y+37.2,3.1,'left');text('± 0.1',X+67,Y+41,2.7,'left');
  // Side view.
  const x=64,y=172,h=(a)=>y-a;g.lineWidth=.42*k;line(x-55,h(0),x+55,h(0),x+55,h(14),x+30,h(14),x+30,h(18),x+27,h(18),x+27,h(28),x-27,h(28),x-27,h(18),x-30,h(18),x-30,h(14),x-55,h(14),x-55,h(0));g.lineWidth=.22*k;g.setLineDash([2*k,1*k]);for(const q of [-21,21])line(x+q,h(16),x+q,h(28));line(x-21,h(16),x+21,h(16));for(const q of [-17,17])line(x+q,h(0),x+q,h(16));g.setLineDash([]);dim(x+63,h(0),x+63,h(28),'28 ± 0.1');
  // Title block.
  g.lineWidth=.3*k;rr(188,158,101,44,.1);line(188,172,289,172);line(188,187,289,187);line(240,172,240,202);text('BM-110  BEARING MOUNT',192,167.5,4.6,'left');text('Material',191,177,2.4,'left');text('Aluminium 6061',191,183.4,3.6,'left');text('Quantity',243,177,2.4,'left');text('20',243,183.4,3.6,'left');text('Scale',191,192,2.4,'left');text('1 : 1',191,198.4,3.6,'left');text('Sizes in mm',243,198.4,3.4,'left');
  if(state){g.strokeStyle=g.fillStyle=state==='ask'?'#9b2f1f':'#1d3f8a';g.lineCap='round';if(state==='ask'){g.lineWidth=.6*k;g.beginPath();g.ellipse((X+52)*k,(Y-55.6)*k,15*k,5.4*k,-.05,.2,tau+.35);g.stroke();g.font=`600 ${7*k}px Manrope,sans-serif`;g.textAlign='left';g.fillText('?',(X+69)*k,(Y-53)*k)}
   else{g.lineWidth=.5*k;g.font=`italic 500 ${5*k}px Manrope,sans-serif`;g.textAlign='left';g.save();g.translate((X+56)*k,(Y-53.8)*k);g.rotate(-.02);g.fillText('42.000 to 42.025',0,0);g.fillRect(0,1.6*k,41*k,.5*k);g.restore()}}
  map.needsUpdate=true}
 draw();return {map,ask(){state='ask';draw()},write(){state='done';draw()},clear(){if(state){state='';draw()}}}
}
