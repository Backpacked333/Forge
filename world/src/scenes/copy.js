import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {model} from '../engine/load.js';
import {makeHall,makeCrowd,bays,fuse,fused} from './hallset.js';
import {makeCloud,CRATE,reason} from './copy-pieces.js';
import {keyDir} from './copy-studio.js';
import {makeLand} from './copy-land.js';
import {share,crate,byKey,crateWeeks,cutDays,cellsAt} from '../sim/copy.js';

// A factory that makes factories. One cell is pulled apart and asked which of its
// own pieces it could make. What it can't make fills one crate, and that crate sets
// the pace: one hall fills no faster than crates arrive.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,pct=x=>Math.round(x*100);
const NAMES={screw:'A screw'},K=v=>'$'+Math.round(v)+',000';
export async function make(ctx){
 const {small,still,sound:snd}=ctx,[H,P,cloud,crowd]=await Promise.all([makeHall(ctx),model('hall-props.glb'),makeCloud(ctx),makeCrowd(8)]),sc=H.scene,u=cloud.uni,inside=new T.Group();
 inside.add(...sc.children.slice());sc.add(inside);const metal=fused(),part=n=>{const m=new T.Mesh(fuse(P.parts[n]),metal);m.castShadow=m.receiveShadow=true;return m};
 cloud.root.position.set(bays[0].x,0,bays[0].z);inside.add(cloud.root,crowd.root);crowd.count(8);const land=makeLand();land.g.visible=false;sc.add(land.g);
 // The crane waits at the far end, out of the way.
 for(const n of ['crane_bridge','crane_trolley']){const m=part(n);m.position.set(47,0,0);inside.add(m)}
 // Crates ----------------------------------------------------------------------
 const stencil=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=384;const q=c.getContext('2d');q.fillStyle='#14110d';q.textAlign='center';q.font='800 150px Manrope,Arial';q.fillText('BOUGHT',512,150);q.font='700 84px Manrope,Arial';q.fillText('one crate, 3.8 t',512,280);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshBasicMaterial({map:t,transparent:true,opacity:.86,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})})();stencil.color.setScalar(.6);
 const box=()=>{const g=new T.Group(),b=part('crate'),l=part('crate_lid');for(const s of [1,-1]){const w=new T.Mesh(new T.PlaneGeometry(2.3,.86),stencil);w.position.set(0,1.05,s*(CRATE[1]/2+.036));if(s<0)w.rotation.y=Math.PI;g.add(w)}g.add(b,l);l.position.y=CRATE[2];g.userData={lid:l};g.visible=false;inside.add(g);return g},first=box(),more=Array.from({length:6},box);
 // The board: how long it has been, and how many cells stand. --------------------
 const board=part('board');board.position.set(19.3,4.5,-12.9);inside.add(board);const bc=document.createElement('canvas');bc.width=1536;bc.height=672;const bq=bc.getContext('2d'),bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;bt.anisotropy=8;const face=new T.Mesh(new T.PlaneGeometry(4.6,2.012),new T.MeshBasicMaterial({map:bt,toneMapped:false}));face.position.copy(board.position);inside.add(face);board.visible=face.visible=false;let bWas='';
 function flap(rows){const key=JSON.stringify(rows);if(key===bWas)return;bWas=key;bq.fillStyle='#0d0f10';bq.fillRect(0,0,1536,672);rows.forEach(([a,b],i)=>{const y=i*210+126,w=112;bq.font='600 86px Manrope,Arial';bq.textAlign='left';bq.textBaseline='middle';bq.fillStyle='#b9b6ac';bq.fillText(a,56,y);[...String(b)].forEach((ch,j,cs)=>{const x=1480-(cs.length-j)*w;bq.fillStyle='#1c1f21';bq.beginPath();bq.roundRect(x+4,y-84,w-8,168,10);bq.fill();bq.fillStyle='#262a2c';bq.beginPath();bq.roundRect(x+4,y-84,w-8,83,10);bq.fill();bq.fillStyle='#f3eee2';bq.font='700 132px Manrope,Arial';bq.textAlign='center';bq.fillText(ch,x+w/2,y+8);bq.fillStyle='#0d0f10';bq.fillRect(x+4,y-2,w-8,4)})});bt.needsUpdate=true}
 // Shots -------------------------------------------------------------------------
 const b0=bays[0],b1=bays[1],far={far:160,near:.1},shots={
  whole:small?shotOf([-.6,3.5,-1.4],[11.4,.75,-7.5],50,{tall:0,...far}):shotOf([4.6,2.7,2.6],[11.7,1.35,-7.6],38,far),
  apart:small?shotOf([-1.6,5.0,2.4],[11.2,2.1,-7.2],64,{tall:0,free:1,...far,focus:()=>held&&!S.ret?S.away:13}):shotOf([17.6,1.8,-5.35],[13.15,1.42,-8.5],36,{free:1,...far,focus:()=>5.4}),
  crate:small?shotOf([8.2,4.4,9.2],[12.4,1.1,.2],50,{tall:0,...far}):shotOf([6.6,3.6,9.4],[12.7,1.55,-1.0],42,far),
  bay:small?shotOf([9.5,5.6,11.8],[24.8,1.2,-5.2],58,{tall:0,...far}):shotOf([13.6,3.9,8.6],[24.4,1.75,-5.4],44,far),
  rows:small?shotOf([-7,7.6,0],[24,.4,0],56,{tall:0,...far,focus:()=>30}):shotOf([-8.6,7.4,2.6],[24,.2,-.6],44,{...far,focus:()=>30}),
  roof:shotOf([5.5,9.9,.6],[27,0,-.2],small?74:58,{tall:0,far:200,near:.1,under:1,focus:()=>24}),
  up:shotOf([6,44,17],[24,8,-1],52,{tall:0,near:1,far:26000}),mid:shotOf([-70,190,270],[40,0,-20],46,{tall:0,near:2,far:26000,under:1}),
  high:shotOf([-300,560,1250],[200,-70,-900],44,{tall:0,near:2,far:26000,under:1}),
  land:shotOf([-240,430,1150],[560,520,-3800],small?54:40,{tall:0,near:2,far:26000,under:1})};
 function aim(near){if(!near){H.roof.shadow.radius=7;return H.cover(15,0,46,27)}const r=H.roof,c=r.shadow.camera;r.target.position.set(13,1.3,-8.4);r.position.copy(r.target.position).addScaledVector(keyDir,11);c.left=c.bottom=-4;c.right=c.top=4;c.near=3;c.far=19;r.shadow.radius=12;c.updateProjectionMatrix();r.shadow.needsUpdate=true}
 // The story ----------------------------------------------------------------------
 const S={phase:'whole',t:0,run1:0,open:0,want:0,week:0,cells:1,warm:V(),wantWarm:V(),crate:0,wantCrate:0,crateRate:.3,born:1.6,wantBorn:1.6,tick:0,shown:0,pulled:null,seen:0,pull:0,round:0};
 const go=(p)=>{S.phase=p;S.t=0;S.nudge=0};const say=ctx.say;
 const lines={
  open(){go('apart');S.want=1;ctx.eye.go(shots.apart,still?0:3);say('In pieces: about 2,400 of them, in the order they come off.','Drag to look round')},
  own(){go('own');S.wantWarm.set(1,0,0);say(`What it can cut today glows: jaws, brackets, plates. ${pct(share('A','kg'))}% of the weight.`,'Our estimate');chord(0)},
  made(){go('made');S.wantWarm.set(1,1,1);say(`Add a foundry, a big mill and a sheet shop: ${pct(share('AB','kg'))}%.`,`Of the weight. Only ${pct(share('AB','cost'))}% of the cost. Both are estimates.`);chord(1)},
  doubt(){go('doubt');say('Pull any piece you doubt.','Pull a dark one, and it says why we would buy it')},
  boxed(){go('boxed');drop(null);S.wantCrate=1;first.visible=true;ctx.eye.go(shots.crate,still?0:2.6);say('The rest goes in one crate: bearings, drives, chips, glass, screws.',`An estimate: ${pct(share('C','kg'))}% of the weight, ${pct(share('C','cost'))}% of the cost`)},
  shell(){go('shell');ctx.eye.go(shots.bay,still?0:3.2);S.week=0;say('Now the first cell makes a second.','Its own pieces first')},
  wait(){go('wait');say(`The shell took ${Math.round(cutDays)} days. The crate took ${crateWeeks} weeks.`,'Pull the crate to the empty shell. Both times are our guess.')},
  wake(){go('wake');say('Now it runs. One has become two.','')},
  grow(n){go('grow');S.round=n;ctx.eye.go(shots.rows,still?0:3.4);say(n===1?'Two make four. The shells are quick.':'Four make eight. Again they stand and wait.','Dark until their crates come')},
  come(){go('come');say(S.round===1?'Pull the crates in.':'Pull. The crates are the real limit.',`Week ${crateWeeks*(S.round+1)}`)},
  full(){go('full');say('Eight cells. The hall filled only as fast as crates came.','')},
  roof(){go('roof');ctx.eye.go(shots.roof,still?0:3);say('One hall is full. The next belongs near someone who needs it.','')},
  land(){go('land');inside.visible=false;land.g.visible=true;sc.background.set(0x060a14);ctx.eye.cut(shots.up);ctx.eye.go(shots.mid,still?0:3.6);S.leg=0;say('Then a hall near each place that needs one.','A picture of the idea. None of these halls exist.')},
  moon(){go('moon');ctx.eye.go(shots.land,still?0:5);say('What if nothing can be delivered at all?','Only a machine that makes most of itself can go there.');ctx.stamp('1 cell became 8, at the pace of the crates');ctx.done()}};
 const chord=i=>{[[392,494,587],[392,494,587,784]][i].forEach((f,j)=>snd.hit([[f,1.6,.5],[f*2.01,.9,.18]],{gain:.09,snap:0,delay:j*.09}))};
 const on=()=>{const n=NEXT[S.phase];if(n)n==='grow'?lines.grow(1):lines[n]()},NEXT={apart:'own',own:'made',made:'doubt',doubt:'boxed',boxed:'shell',wake:'grow',full:'roof',roof:'land',land:'moon'},LAST={apart:6.2,own:5.6,made:6.4,doubt:13,boxed:8.5,wake:4.2,full:5,roof:3.1,land:9.4};
 // Hands -----------------------------------------------------------------------------
 const c0=V(),hp=V(),plane=new T.Plane(V(0,1,0),-1),q=V();let held=null;
 function drop(a){if(held&&!a)cloud.hold(null);held=a;S.ret=0;u.holdOff.value.set(0,0,0)}
 function ask(a){const seal=a.key==='bearing'&&a.half.length()>.35,n=seal?'Door seal':NAMES[a.key]||byKey[a.key].name,r=byKey[a.key],w=seal?'Moulded rubber, not metal':reason(a.key);say(`${n}: ${w.charAt(0).toLowerCase()+w.slice(1)}.`,r?`In the whole cell, an estimate: ${r.kg.toLocaleString('en-US')} kg, ${K(r.cost)}. ${a.kind===2?'We would buy it.':a.kind?'With the right shop beside it.':'It cuts these itself.'}`:'Hundreds of them. We would buy them.');S.seen++;snd.play(['metal1','metal2','metal3'][S.seen%3],{gain:.3,rate:a.half.length()>.5?.8:1.25})}
 function show(){const key=['control','rail','motor'][S.seen%3],a=cloud.all.filter(q=>q.key===key&&q.half.length()>.07&&q.half.length()<.6).sort((x,y)=>cloud.fine(y)-cloud.fine(x))[0];drop(a);cloud.hold(a,1);S.auto=1;S.t=0;S.ptr=[.12,.16];ask(a)}
 const spot=small?V(20.5,0,1.5):V(25,0,2.6);
 const overCrates=p=>{const r=p.ray.ray,b=new T.Box3();return [first,...more].some(g=>g.visible&&r.intersectsBox(b.setFromCenterAndSize(q.copy(g.position).add(V(0,1,0)),V(4.6,2.4,2.6))))};
 // Try to start a shell before its crate is in: one click, a lamp that gives up, nothing turns.
 const deadShell=p=>{const b=new T.Box3(),on=S.phase==='wait'?[1]:S.round===1?[4,5]:[2,3,6,7];return on.find(i=>!(S.on||[]).includes(i)&&p.ray.ray.intersectsBox(b.setFromCenterAndSize(q.set(bays[i].x,1.4,bays[i].z),V(12,2.8,5))))};
 const dead=i=>{S.t=0;S.flick=.7;S.flickBay=i;snd.play('latch2',{gain:.5});snd.play('lock2',{gain:.25,rate:.7,delay:.12});say('Nothing turns. It has no bearings, no drives, no chips yet.','Pull the crate to the empty shell')};
 const pulling=()=>S.phase==='wait'||S.phase==='come';
 const back={how:'The cell sorts its own parts list. What it could cut goes one way, what must be bought goes in the crate. Every weight and cost here is our estimate.',
  hard:'A cell can cut 84% of its weight only with a foundry, a big mill and a sheet shop beside it. Alone it is 6%. The crate holds 59% of the cost. 26 weeks is our guess.',
  worth:'If it works, a hall can start small and fill itself, near the people who need parts. Money still limits it: one cell may need a year or more to pay for the next.',links:[]};
 let hum=null,air=null,motor=null;
 return {scene:sc,shots,start:'whole',limits:{x:.9,y:.32,zoom:.35},back,H,S,cloud,crowd,lines,first,more,
  look:()=>land.g.visible?{exposure:1,bloom:.09,occlusion:0,vignette:.3,aperture:0,contrast:1.06}:S.close?{exposure:1.3,bloom:.07,occlusion:.9,aperture:.007,maxBlur:.006,vignette:.42,contrast:1.1,saturation:1.05,shadows:[.93,1,1.09],fog:.04,fogColor:[.013,.021,.036]}:{exposure:1.35,bloom:.07,occlusion:S.open>.02&&!S.far1?.5:1,aperture:S.phase==='whole'?.012:S.far1?.004:.008,maxBlur:.004,vignette:.42,contrast:1.1,saturation:1.06,shadows:[.93,1,1.09]},
  hero:()=>land.g.visible?V(2100,2250,-8800):V(b0.x,1.5,b0.z),
  controls:[{id:'open',label:'Pull the cell apart',type:'range',min:0,max:1,step:.05,get:()=>S.want,set:v=>{if(S.phase!=='whole')return;S.want=v;if(v>.95)lines.open()},text:()=>pct(S.want)+'% apart'},
   {id:'ask',label:'Pull out a bought piece',run:()=>{if(['own','made','doubt'].includes(S.phase)){if(S.phase!=='doubt')lines.doubt();show()}}},{id:'try',label:'Start the empty shell',run:()=>{if(pulling())dead(S.phase==='wait'?1:S.round===1?4:2)}},{id:'crate',label:'Pull the crate in',run:()=>{if(pulling())S.pull=1}},{id:'on',label:'Go on',run:()=>{if(NEXT[S.phase])on();else if(S.phase==='whole')lines.open();else if(pulling())S.pull=1}}],
  enter(){H.enter();H.want.day=.06;H.want.tint.set(.55,.75,1.25);H.want.A=0;H.want.bay.fill(0);H.want.bay[0]=1.7;crowd.root.visible=false;H.snap();H.sun.shadow.autoUpdate=false;H.sun.shadow.needsUpdate=true;H.reflects(cloud.root,crowd.root,first,...more);H.cover(15,0,46,27);for(let i=0;i<8;i++){const b=bays[i];crowd.put(i,b.x,b.z,b.turn);crowd.rise(i,0);crowd.run(i,0,0)}
   u.born.value=1.6;say('Could this cell make another one?','Pull the cell apart');air=snd.hiss({gain:.016,freq:200,q:.4});hum=snd.loop('plantL',{gain:.03});motor=snd.loop('motor',{gain:0});flap([['Week',0],['Cells that run',1],['Crates used',0]])},
  grab(p){
   if(S.phase==='whole'){c0.set(b0.x,1.6,b0.z).project(ctx.eye.cam);const r0=Math.hypot((p.x-c0.x)*innerWidth/innerHeight,p.y-c0.y),w0=S.want,p0x=p.px,p0y=p.py;S.hand=1;
    return {move(m){const r=Math.hypot((m.x-c0.x)*innerWidth/innerHeight,m.y-c0.y),go=Math.hypot(m.px-p0x,m.py-p0y)/Math.min(innerWidth,innerHeight),d=r>=r0-.03?Math.max(r-r0,go*1.5):r-r0;S.want=clamp(w0+d*1.05,0,1)},up(){S.hand=0;if(S.want>.3)lines.open();else S.want=0}}}
   if(['own','made','doubt'].includes(S.phase)){const a=cloud.pick(p.ray.ray);if(!a)return null;if(S.phase!=='doubt'){S.phase='doubt';S.wantWarm.set(1,1,1)}S.t=0;S.auto=0;drop(a);cloud.hold(a,1);ask(a);S.ptr=[p.x,p.y];
    return {move(m){S.ptr=[m.x,m.y]},up(){S.t=0;S.auto=1}}}
   if(pulling()&&overCrates(p)){return {move(m){S.pull=clamp((S.pull||0)+Math.hypot(m.dx,m.dy)/innerHeight*1.5,0,1)},up(){if(S.pull>.12)S.pull=1;else S.pull=0}}}
   if(pulling()){const i=deadShell(p);if(i!==undefined){dead(i);return null}}
   return null},
  hover(p){if(S.phase==='whole')return 'grab';if(['own','made','doubt'].includes(S.phase)){const a=cloud.pick(p.ray.ray);if(!held)cloud.hold(a,.45);return a?'grab':''}return pulling()&&(overCrates(p)||deadShell(p)!==undefined)?'grab':''},
  press(){if(NEXT[S.phase]&&S.t>1.2&&S.phase!=='doubt')on();else if(S.phase==='whole')lines.open()},
  key(e){if(e.key==='Enter'){if(S.phase==='whole')lines.open();else if(NEXT[S.phase])on();else if(pulling())S.pull=1;return true}return false},
  update(dt,time){
   S.t+=dt;const idle=ctx.idle(),was=u.open.value;
   // Pieces ------------------------------------------------------------------------
   if(S.phase==='whole'&&!S.hand){if(idle>14&&S.t>14){S.want=Math.min(1,S.want+dt*.12);if(S.want>=1)lines.open()}else if(idle>8&&S.t>8&&!S.nudge){S.nudge=1;ctx.hint('Drag anywhere to pull it apart')}}
   const o=still?S.want:S.phase==='whole'?damp(u.open.value,S.want*.86,7,dt):u.open.value+clamp(S.want-u.open.value,-dt*.28,dt*.24);u.open.value=o;u.spread.value=clamp(o*1.7,0,1);u.running.value=damp(u.running.value,o<.02&&!S.swapped?1:S.lit?1:0,6,dt);u.bob.value=still?0:1;
   const moved=Math.abs(o-was);S.tick+=moved*46;if(S.tick>1){S.tick%=1;snd.tick({gain:.05+.05*Math.random(),pan:Math.random()*1.4-.7});if(Math.random()<.16)snd.play(Math.random()<.5?'snap1':'release1',{gain:.16,rate:1.1+Math.random()*.4,pan:Math.random()*1.2-.6})}
   for(const k of ['x','y','z'])S.warm[k]=damp(S.warm[k],S.wantWarm[k],2.2,dt);u.warm.value.copy(S.warm);
   // A doubted piece comes to the hand, near enough to see, and goes back when it has been answered.
   if(held){const c=ctx.eye.cam,away=S.away=clamp(held.half.length()*4.6,.8,5.6);if(S.auto&&S.t>4.6)S.ret=1;if(S.ret)q.set(0,0,0);else q.set(S.ptr[0],S.ptr[1],.5).unproject(c).sub(c.position).normalize().multiplyScalar(away).add(c.position).sub(cloud.root.position).sub(cloud.where(held,hp));
    u.holdOff.value.lerp(q,still?1:1-Math.exp(-dt*(S.ret?5:6.5)));if(S.ret&&u.holdOff.value.length()<.04)drop(null)}
   if(S.wantCrate!==S.crate){S.crate=still?S.wantCrate:S.crate+clamp(S.wantCrate-S.crate,-dt*S.crateRate,dt*.17)}u.crate.value=S.crate;if(S.phase==='boxed'&&S.crate<1&&S.crate>.05&&Math.random()<dt*22)snd.hit([[180+Math.random()*500,.08,.5]],{gain:.05,snap:.8});
   S.born=still?S.wantBorn:S.born+clamp(S.wantBorn-S.born,-9,dt*.2);u.born.value=S.born;
   // Going on by itself -----------------------------------------------------------------
   if(S.phase==='doubt'&&idle>8&&S.t>6&&!held&&S.seen<2)S.t=0,show();
   if(NEXT[S.phase]&&S.t>LAST[S.phase]+(S.phase==='doubt'&&S.seen<1?6:0)&&!(S.phase==='doubt'&&held)&&!(S.phase==='boxed'&&S.crate<1))on();
   const lid=first.userData.lid;
   if(S.phase==='boxed'){first.position.set(b0.x+.6,0,b0.z+7.4);u.crateAt.value.set(.6,0,7.4);const c=clamp((S.crate-.93)/.07,0,1);lid.visible=true;lid.position.y=CRATE[2]+1.6*(1-c)+(S.crate<.9?2.4:0);lid.visible=S.crate>.86;if(c>=1&&!S.shut){S.shut=1;snd.thud({gain:.6});snd.play('thump1',{gain:.4})}}
   if(S.phase==='shell'){
    // Cell one is whole again. Its copy's pieces come out of it and stand up in the next bay.
    if(!S.moved){S.moved=1;H.want.bay[0]=.0;S.swapAt=still?0:.7}
    if(S.swapAt!==undefined&&S.t>S.swapAt&&!S.swapped){S.swapped=1;crowd.rise(0,1);H.want.bay[0]=1.2;H.want.bay[1]=.8;board.visible=face.visible=true;crowd.root.visible=true;cloud.root.position.set(b1.x,0,b1.z);S.wantWarm.set(.55,.55,0);u.showBought.value=0;S.crate=S.wantCrate=1;S.open=0;S.want=1;u.open.value=1;S.born=0;S.wantBorn=0;u.from.value.set(-9.6,.9,2.2);first.visible=false;u.glassOn.value=0}
    if(S.swapped){const d=S.t-S.swapAt;S.wantBorn=d>.4?1.6:0;S.want=S.born>.62?0:1;S.week=d<6.2?cutDays/7*clamp(d/6.2,0,1):cutDays/7+(crateWeeks-cutDays/7)*clamp((d-7.2)/3.4,0,1)**1.4;
     if(d>7.6){first.visible=true;first.position.lerpVectors(V(-10.4,0,-15),spot,clamp((d-8)/2.8,0,1));first.position.x=T.MathUtils.lerp(-10.4,spot.x,clamp((d-8.4)/2.6,0,1)**1.2);lid.position.y=CRATE[2];lid.visible=true}
     if(d>11.2&&u.open.value<.02)lines.wait()}}
   if(S.phase==='wait'){H.want.bay[5]=.8;if(idle>14&&S.t>14)S.pull=Math.min(1,(S.pull||0)+dt*.4);else if(idle>8&&S.t>8&&!S.nudge){S.nudge=1;ctx.hint('Pull the crate to the empty shell')}
    S.run1=damp(S.run1||0,S.pull,S.pull>=1?2.6:9,dt);const e=S.run1;first.position.set(T.MathUtils.lerp(spot.x,b1.x-.4,e),0,T.MathUtils.lerp(spot.z,b1.z+7.0,e));motor?.set({gain:S.pull>0&&e<.97?.12:0});
    if(e>.985){motor?.set({gain:0});snd.thud({gain:.5});u.crateAt.value.set(-.4,0,7);u.showBought.value=1;S.crate=1;S.wantCrate=0;S.crateRate=.34;lid.visible=false;S.wantWarm.set(0,0,0);H.want.bay[1]=1;H.want.bay[5]=0;snd.play('snap2',{gain:.4});lines.wake()}}
   if(S.flick>0){S.flick-=dt;H.want.bay[S.flickBay]=S.flick>.08?(still?1.1:1.5*(.35+.65*Math.abs(Math.sin(S.flick*41)*Math.sin(S.flick*17)))):S.phase==='wait'?.55:.24}
   if(S.phase==='wake'){S.cells=S.crate<.05?2:1;if(S.crate<.05&&u.glassOn.value<1){if(!S.lit){S.lit=1;snd.play('spindle',{gain:.25});snd.play('lock2',{gain:.4})}u.glassOn.value=damp(u.glassOn.value,1.02,3,dt);first.visible=false}if(S.crate>.05)S.t=Math.min(S.t,1)}
   if(S.phase==='grow'||S.phase==='come'){
    const n=2**S.round,slots=S.round===1?[4,5]:[2,3,6,7];if(!S.far1){S.far1=1;crowd.rise(1,1);cloud.root.visible=false}
    if(S.phase==='grow'){const d=S.t;slots.forEach((i,j)=>{const k=clamp((d-1.2-j*.25)/2.2,0,1);crowd.rise(i,k);crowd.run(i,0,-3);H.want.bay[i]=Math.max(H.want.bay[i],.24)});if(!still&&d>1.2&&d<4&&Math.random()<dt*14)snd.tick({gain:.06});S.week=crateWeeks*S.round+crateWeeks*clamp((d-1.6)/5,0,1);
     more.slice(0,n).forEach((g,j)=>{const k=clamp((d-4.2-j*.35)/2.4,0,1);g.visible=k>0;g.position.set(T.MathUtils.lerp(-10.4,-1.5+j*5.2,k),0,T.MathUtils.lerp(-15,(j%2?1.6:-1.4)*(n>2?1:.2),Math.min(1,k*2)))});S.pull=0;S.run1=0;if(d>7.6)lines.come()}
    else{if(idle>14&&S.t>9)S.pull=Math.min(1,(S.pull||0)+dt*.4);S.run1=damp(S.run1,S.pull,S.pull>=1?2:9,dt);let all=1;more.slice(0,n).forEach((g,j)=>{const b=bays[slots[j]],k=clamp(S.run1*1.25-j*.05,0,1),x0=-1.5+j*5.2,z0=(j%2?1.6:-1.4)*(n>2?1:.2);g.position.set(T.MathUtils.lerp(x0,b.x,Math.min(1,k*1.25)),0,T.MathUtils.lerp(z0,b.z+(b.z<0?5.2:-5.2),clamp(k*2-1,0,1)));if(k<.985)all=0;else if(g.visible){g.visible=false;S.on=(S.on||[]);S.on.push(slots[j]);H.want.bay[slots[j]]=1;snd.play('lock1',{gain:.4,rate:.9+.1*j});snd.thud({gain:.35,delay:.05})}});
     if(all&&S.t>.6){if(S.round===1)lines.grow(2);else lines.full()}}}
   if(S.phase==='roof'&&!still)for(let i=0;i<8;i++)H.want.bay[i]=1;
   if(S.phase==='land'&&!S.leg&&S.t>(still?1.6:3.3)){S.leg=1;ctx.eye.go(shots.high,still?0:5)}
   if(land.g.visible)land.lit.value=still?1:clamp(land.lit.value+dt*.13,0,1);
   const busy=S.far1?[0,1,...(S.on||[])]:S.swapped?[0]:[];busy.forEach((i,j)=>{const a=time*(.5+.04*i)+i*2.1;crowd.run(i,1,still?-2:clamp(-2-(Math.sin(a)+.45*Math.sin(a*2.17+1))*2.9,-6,1.8))});if(S.far1)S.cells=busy.length;
   H.want.bay[1]=S.phase==='whole'||S.phase==='apart'?.18:H.want.bay[1];
   hum?.set({gain:land.g.visible?0:.02+.012*busy.length});flap([['Week',Math.round(S.week)],['Cells that run',S.cells],['Crates used',Math.max(0,S.cells-1)]]);
   // Close to the opened mill the hall goes dark and a studio's light comes up: warm from the front, cold from behind.
   const close=['apart','own','made','doubt'].includes(S.phase),st=cloud.stu.uni.studio;st.value=still?+close:damp(st.value,close?1:0,close?1.6:3,dt);if(st.value<.002)st.value=0;
   if(close!==S.close){S.close=close;aim(close);cloud.parts.mill.userData.light=cloud.parts.skin.userData.light=close;H.want.day=close?.045:.06;H.want.bay[0]=close?.16:1.7;H.want.A=0}
   H.U.pool.value.set(13.2,-7.9,2.4,st.value*3.4);H.U.shine.value=st.value*5.;
   // The wall falls back while the pieces hang in front of it. Shadows are drawn again only when something moves.
   const apart=u.open.value>.3&&S.phase!=='shell'||S.phase==='boxed';H.U.wallDim.value=damp(H.U.wallDim.value,apart?.22:.8,2.5,dt);if(S.phase==='boxed')H.want.bay[4]=1.1;if(S.phase==='shell'&&!S.swapped)H.want.bay[4]=.3;
   const stir=o+more.filter(g=>g.visible).length*.37+(first.visible?.11:0)+S.crate+S.born+S.run1+first.position.x+S.pull+S.t*(busy.length&&!still?1:0)+u.holdOff.value.length();H.roof.shadow.autoUpdate=stir!==S.stir;S.stir=stir;
   if(inside.visible)H.update(dt,ctx.eye.cam)},
  exit(){H.U.wallDim.value=1;for(const l of [hum,air,motor])l?.set({gain:0})},dispose(){H.dispose()}}
}
