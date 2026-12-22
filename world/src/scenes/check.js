import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {dress,surface} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import {makeInside} from './inside.js';
import {makeDeep,edge} from './check-deep.js';
import {makeReading} from './reading.js';
import {makeTicks} from './ticks.js';
import {makeBearing} from './bearing.js';
import {part as P} from '../sim/facts.js';
import {reading,short,hair,feed,places,causes,reads,fits,best,judge,good,ticksLeft,follow} from '../sim/measure.js';
import {feel,slow} from '../sim/fit.js';

// Check it. The probe finds the seat 0.032 mm too small. The visitor falls into the
// mistake until it fills the screen, finds the cause with one more touch, and moves the
// cutter by a sixtieth of a millimetre. The numbers come from sim/measure.js.
const mm=.01,tau=Math.PI*2,{clamp,lerp}=T.MathUtils,V=(...a)=>new T.Vector3(...a),ease=t=>{t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},f3=v=>v.toFixed(3);
const FAR=2.4,NEAR=.00205;
export async function make(ctx){
 const [M,partFile,bear]=await Promise.all([makeInside(ctx),model('part.glb'),makeBearing()]),{scene:sc,L}=M,small=ctx.small;
 // The finished part in crisp metal, instead of the height map it was carved from.
 M.stock.visible=M.foot.visible=M.chips.visible=M.holder.visible=false;for(const b of new Set(Object.values(M.bits)))b.visible=false;
 const job=new T.Group();sc.add(job);
 const skin=new T.MeshStandardMaterial({color:0xc9ccce,metalness:1,roughness:.24});dress(skin,{marks:1,wear:.22,tint:.05,scale:9,key:'lessseat',fragment:'{float r=length(vOwn.xz)*1000.;if(r<23.3&&r>16.&&vOwn.y>.01602)discard;}'});
 const mount=new T.Mesh(partFile.parts.mount.geometry,skin);mount.scale.setScalar(10);mount.castShadow=mount.receiveShadow=true;job.add(mount);
 const slab=new T.Mesh(new RoundedBoxGeometry(.116,.008,.092,2,.0005),surface('machined'));slab.scale.setScalar(10);slab.position.y=-.0401;slab.castShadow=slab.receiveShadow=true;job.add(slab);
 const deep=makeDeep({small});job.add(deep.group);
 const ticks=makeTicks();ticks.position.y=.28;job.add(ticks);job.add(bear);bear.visible=false;
 // One dot on the rim for every part: mint where it was aimed, amber where it would have gone.
 const dots=(c)=>{const o=new T.InstancedMesh(new T.CylinderGeometry(.0062,.0068,.005,24),new T.MeshStandardMaterial({color:c,roughness:.45}),6);o.count=0;o.castShadow=true;o.frustumCulled=false;job.add(o);return o},aimed=dots(0x35dfc0),adrift=dots(0xffa14a),put=new T.Object3D(),angle=s=>Math.PI/2-(s-P.seat[0])/(P.seat[1]-P.seat[0])*tau;
 const dot=(o,i,size,r)=>{const a=angle(size);put.position.set(Math.cos(a)*r,.2826,-Math.sin(a)*r);put.updateMatrix();o.setMatrixAt(i,put.matrix);o.count=Math.max(o.count,i+1);o.instanceMatrix.needsUpdate=true};
 // The probe in place of the cutter, and the counter it reports to.
 const probe=M.kit.parts.probe.clone(true);probe.position.set(0,0,0);probe.scale.setScalar(10);M.head.add(probe);let led=null,rb=.02;const lens=new T.MeshStandardMaterial({color:0x101a14,roughness:.1,emissive:0x35dfc0,emissiveIntensity:.5});
 probe.traverse(o=>{if(!o.isMesh)return;const n=o.material.name.split('.')[0];if(n==='lens'){o.material=lens;led=lens}if(n==='ruby'){o.geometry.computeBoundingBox();rb=(o.geometry.boundingBox.max.x-o.geometry.boundingBox.min.x)*5}});
 const counter=makeReading();
 // What the reading could still mean, and what a touch has ruled out.
 const out=new Set();

 // On a phone the words take the bottom quarter, so the picture sits higher.
 const up=.17,shot=(eye,at,fov,x,y,tall)=>shotAt(eye,at,fov,{shift:[x,y],up,tall});
 const shots={wide:shot([1.55,1.5,3.5],[0,.42,0],34,.04,.02,.35),ring:shot([.42,1.5,2.0],[0,.4,-.06],30,.05,.03,.45),why:shot([.62,1.3,2.5],[0,.24,.02],30,.04,.05,.5),drop:shot([.66,1.12,1.66],[0,.24,0],30,.05,.04,.4),learn:shot([.52,1.3,1.12],[0,.24,0],28,.06,.05,.4)};
 // The view for any depth: 0 is the whole ring, 1 is a strip of metal thinner than a hair.
 const cam={eye:V(),at:V(),fov:30,shift:[.05,.03],up,tall:.45},from=V().copy(shots.ring.eye).sub(shots.ring.at),A=new T.Spherical().setFromVector3(from),B=new T.Spherical(1,.86,-.1),S=new T.Spherical(),inner=V().copy(edge).add(V(small?-.00016:-.000035,.00012,-.00012));
 const radius=d=>Math.exp(lerp(Math.log(FAR),Math.log(NEAR),d));
 function view(d){const r=radius(d),k=(r-NEAR)/(FAR-NEAR),e=ease(d*1.15);S.set(r*lerp(A.radius/FAR,1,Math.min(1,d*5)),lerp(A.phi,B.phi,e),lerp(A.theta,B.theta,e));cam.at.copy(shots.ring.at).sub(inner).multiplyScalar(k).add(inner);cam.eye.setFromSpherical(S).add(cam.at);cam.near=r*.03;cam.far=Math.max(r*80,Math.min(60,r*3000));const slim=ctx.eye.cam.aspect<.9;cam.shift=[lerp(.05,slim?.02:.2,e),lerp(.03,-.005,e)];cam.up=up*(1-.3*e);cam.tall=lerp(.45,slim?.98:.45,e);ctx.eye.cut(cam)}

 const st={way:1,part:'probe',t:0,depth:0,vd:0,hold:0,tip:V(0,1.1,0),path:[],touch:0,move:0,done:0,left:Object.keys(causes),size:reading,want:0,cutAt:0,bear:null,w:0,w0:1,a:0,o:0,wob:0,said:'',auto:0,learn:null,hairOff:0,ring:0};let F=feel(reading),end=0;
 // Sound -----------------------------------------------------------------------------
 const snd=ctx.sound,air=snd.hiss({freq:900,q:.4}),hum=snd.note({partials:[[1,.6],[2.01,.3],[3.02,.1]]}),scrape=snd.hiss({freq:3000,q:1.2}),whirr=snd.note({partials:[[1,.5],[2,.25],[3.01,.12]]});
 function voice(){const d=st.depth,cutting=st.part==='cutting';hum.set({freq:58+d*46,gain:.012+.05*Math.min(1,Math.abs(st.speed||0)*3)+d*.012});air.set({freq:240+d*900,gain:.018+Math.min(.07,Math.abs(st.speed||0)*.22)});scrape.set({gain:cutting?.12:0,freq:2600+Math.sin(st.t*50)*500});const run=st.bear==='in'?st.w/45:0,loose=F.kind==='loose';whirr.set({freq:150+run*420,gain:run*(loose?.05:.022)})}
 const beep=()=>snd.hit([[2100,.05,.5],[4200,.03,.2]],{gain:.09,snap:.35});
 const say=(k,a,b)=>{if(st.said!==k){st.said=k;ctx.say(a,b)}};

 // The probe moves along a list of places. A touch flashes its light. ---------------------
 const round=(r,y,n=4,a0=Math.PI*.5)=>{const q=[];for(let i=0;i<n;i++){const a=a0-i/n*tau,c=Math.cos(a),s=-Math.sin(a);q.push({c,s,r,y})}return q};
 function go(place,then){const out=place==='boss',y=place==='low'?.185:.235,r=out?.27+rb:.21-rb,back=out?.055:-.045,q=[];const high=.62;if(Math.hypot(st.tip.x,st.tip.z)>.22&&st.tip.y<high)q.push({p:V(st.tip.x,high,st.tip.z),s:.3});
  q.push({p:V(0,Math.max(high,st.tip.y),0),s:.3});const first=round(r,y)[0];if(out)q.push({p:V(first.c*(r+back),high,first.s*(r+back)),s:.35});else q.push({p:V(0,y,0),s:.4});
  round(r,y).forEach((k,i,all)=>{q.push({p:V(k.c*(r+back),y,k.s*(r+back)),s:.2},{p:V(k.c*r,y,k.s*r),s:.16,hit:1},{p:V(k.c*(r+back),y,k.s*(r+back)),s:.12});if(out&&i<all.length-1){const a=Math.atan2(-k.s,k.c)-tau/8;q.push({p:V(Math.cos(a)*(r+.06),y,-Math.sin(a)*(r+.06)),s:.14})}});
  if(!out)q.push({p:V(0,y,0),s:.15});else q.push({p:V(first.c*(r+.06),y+.02,first.s*(r+.06)),s:.3});st.path=q;st.leg=0;st.from=st.tip.clone();st.legT=0;st.hits=0;st.then=then}
 function lift(then){st.path=[{p:V(st.tip.x,.62,st.tip.z),s:.3},{p:V(.55,1.5,-.35),s:.7}];st.leg=0;st.legT=0;st.from=st.tip.clone();st.then=then}
 function walk(dt){const g=st.path[st.leg];if(!g)return;st.legT+=dt/(g.s*(ctx.still?.4:1));const k=Math.min(1,st.legT);st.tip.lerpVectors(st.from,g.p,g.hit?k*k:ease(k));if(k>=1){if(g.hit){beep();st.touch=1;st.hits++}st.from.copy(g.p);st.leg++;st.legT=0;if(st.leg>=st.path.length){st.path=[];const f=st.then;st.then=null;f?.()}}}

 // The act -------------------------------------------------------------------------------
 function start(){Object.assign(st,{part:'probe',t:0,depth:0,vd:0,hold:0,move:0,left:Object.keys(causes),size:reading,bear:null,said:'',auto:0,learn:null,hairOff:0,cutMm:0,fails:0,quick:0});F=feel(reading);deep.cut=0;deep.front=9;deep.want=short/2;deep.lit=0;deep.rule=0;deep.hair.visible=true;deep.hair.position.set(0,0,0);bear.visible=false;aimed.count=adrift.count=0;job.position.set(0,0,0);ticks.set(0,true);ticks.glow=0;st.tip.set(0,1.0,0);counter.set(0,true);L.on=1;L.at.set(0,.25,-.1);out.clear();st.seen={};
  ctx.say('Before the part is let go, the probe measures it.','Four touches inside the seat.');go('same',()=>{counter.set(reading);st.part='read';st.t=0})}
 function fall(){st.part='fall';st.t=0;ctx.eye.limit({x:.5,y:.3,zoom:0});say('gap',`The seat should be ${f3(P.aim)}. The probe says ${f3(reading)}.`,'Scroll, pinch or hold to fall into the mistake.')}
 function why(){st.part='rise';st.t=0;st.d0=st.depth;st.next=()=>{st.part='why';st.t=0;ctx.eye.limit({x:.55,y:.3,zoom:.35});ctx.eye.go(shots.why,1.5);snd.play('latch1',{gain:.1});say('why','Why is it too small? Touch the part once more.','Press where a touch would tell you most: seat or outside.')}}
 function touch(place){if(st.part!=='why'||st.path.length)return;st.auto=0;const v=reads(place).cutter;st.place=place;say('touching'+place+st.t,`Touching ${places[place].name}.`,'');go(place,()=>{counter.set(v);const left=fits(place,v,st.left),gone=st.left.filter(k=>!left.includes(k));st.left=left;gone.forEach(k=>{out.add(k);snd.hit([[1250,.12,.3]],{gain:.08})});st.seen[place]=v;st.t=0;
   if(left.length===1){st.part='known';st.next=null;say('known'+v,`Outside ${f3(v)}, too big. Inside too small. The cutter is smaller than it says.`,'Warm metal would be small outside too.')}
   else say('again'+place+v,gone.length?`Still ${f3(v)}. So the first reading was good.`:`${f3(v)} again. That rules out nothing new.`,'A small cutter and warm metal look the same in here. Try the outside.')})}
 function fix(){st.part='dive';st.t=0;st.d0=0;view(0);deep.rule=0;st.next=()=>{st.part='fix';st.t=0;st.want=Math.max(st.want,st.cutMm);say('fix'+st.fails,'Move the cutter out. How far?','Drag the line to where the wall should be. Let go to cut.')}}
 const aimAt=(v,hand)=>{v=clamp(Math.round(v*1000)/1000,st.cutMm,.032);if(v===st.move)return;st.move=v;snd.tick({gain:.07});if(hand)ctx.hint(`${f3(v)} mm on each side.`)};
 function cut(){if(st.part!=='fix'||st.move<=st.cutMm)return;st.part='cutting';st.t=0;st.old=st.cutMm;deep.want=st.move;ctx.hint(`Cutting ${f3(st.move)} mm deeper.`);snd.play('cut2',{gain:.1,rate:1.3})}
 function measure(){st.part='rise';st.t=0;st.d0=1;st.next=()=>{st.part='again';st.t=0;ctx.eye.limit({x:.55,y:.3,zoom:.35});ctx.eye.go(shots.drop,2.2);st.quick=1;ctx.say('Measure again.','');go('same',()=>{const J=judge(st.move);counter.set(J.size);st.size=J.size;F=feel(J.size);st.J=J;st.part='judge';st.t=0})}}
 function verdict(){const {kind,size}=st.J;
  if(kind==='small'){st.fails++;say('small'+size,`${f3(size)}. Better, but still too small.`,'Taking off more is easy. Go again.');st.part='wait';st.t=0;st.next=fix;return}
  if(kind==='scrap'){say('scrap'+size,`${f3(size)}. Too big. You can’t put metal back.`,'Press the part to try again on a new block.');for(let i=0;i<1;i++)ticks.set(25);snd.hit([[92,.9,.7],[143,.6,.4]],{gain:.2});L.on=0}
  lift();st.part='drop';st.t=0;st.bear='air';st.by=1.15;st.vy=0;st.o=0;st.w=0;bear.visible=true}
 function landed(){st.bear='in';if(st.J.kind==='scrap'){snd.play('metal2',{gain:.2,rate:1.2});snd.ring({gain:.18});st.w=st.w0=30;st.spin=F.spin}
  else{snd.hit([[190,.12,.7],[2600,.04,.2]],{gain:.13,snap:.2});st.w=st.w0=44;st.spin=F.spin;ctx.stamp(`Part 1: ${f3(st.size)} mm. Good.`);ctx.store.size=st.size;ticks.set(25-Math.min(25,2*ticksLeft(st.size)+1));say('good'+st.size,`${f3(st.size)}. The bearing drops in and spins.`,'The next part starts with that number.');/* The film waits for the next five. */if(!ctx.film)ctx.done()}st.part='sit';st.t=0}
 // The next five parts, twice over: aimed before each one, and left alone.
 function learn(){st.part='learn';st.t=0;st.learn={i:0,t:-1.1,a:follow(6,{learn:true,start:st.size}),b:follow(6,{learn:false,start:st.size})};dot(aimed,0,st.size,.2595);dot(adrift,0,st.size,.2215);ctx.eye.go(shots.learn,2);say('learn','The cutter wears a little with every part.','Mint dots: moved before each cut. Amber: left alone.')}
 function fresh(){st.part='swap';st.t=0;st.swap=0;st.cutMm=0;st.move=0;st.want=0;say('fresh','A new block, cut to the same point.','Same cutter, same mistake to fix.')}
 function forge(){st.auto=2;if(st.part==='fall'||st.part==='read')st.hold=0;else if(st.part==='why')touch(best)}

 const ray=(p,y)=>{const o=p.ray.ray,k=(y-o.origin.y)/o.direction.y;return k>0?V().copy(o.origin).addScaledVector(o.direction,k):null};
 // Which place on the part is nearest to the hand.
 const nearest=p=>{const h=p.ray.intersectObjects([mount,deep.mesh],false)[0];if(!h)return '';const r=Math.hypot(h.point.x,h.point.z);return r<.2185&&h.point.y>.155?h.point.y>.215?'same':'low':r<.36&&h.point.y>.13?'boss':''};
 // Where the pointer meets the slope beside the edge, as a distance outwards in mm.
 const plane=new T.Plane(V(0,Math.SQRT1_2,Math.SQRT1_2),0),hit=V(),off=p=>{const o=p.ray.ray,q=V().copy(o.origin).sub(edge),k=-(q.y+q.z)/(o.direction.y+o.direction.z);return (q.y+o.direction.y*k)/mm};
 return {scene:sc,shots,start:'wide',limits:{x:.5,y:.28,zoom:.3},M,st,deep,counter,go,touch,fix,cut,forge,fall,aimAt,learn,
  look:()=>{const d=st.depth;return {aperture:lerp(.02,.036,d),maxBlur:.014,exposure:lerp(1.02,1.1,d),bloom:.045,occlusion:d>.05?0:1,vignette:lerp(.34,.46,d)}},
  hero:()=>V(0,.24,0),
  focus:c=>st.depth>.02?hit.copy(edge).distanceTo(c.position):'read fall'.includes(st.part)?c.position.distanceTo(hit.set(0,.27,.12)):c.position.distanceTo(hit.set(0,st.part==='why'||st.part==='known'?.12:.27,st.part==='why'||st.part==='known'?.42:.12)),
  back:{how:'A probe touches the finished seat while the part is still in the machine and reads how far out it is. The software lists causes that fit, picks the touch that best tells them apart, then moves the cutter by half the error.',
   hard:'The probe can be wrong too, so it checks itself on a ring of known size. Ten microns can come from heat, wear, a bent wall or a chip under the tip. Blaming the wrong one makes the next part worse.',
   worth:'Measuring here means a small seat is fixed in one more pass instead of being found a day later. Moving the cutter before each part, a little at a time, keeps the last part as good as the first.',links:[['How hot metal grows (NIST)','https://emtoolbox.nist.gov/Temperature/Slide14.asp']]},
  rows(){const r=counter.value,ok=r>=P.seat[0]&&r<=P.seat[1];if(!r)return [['Seat','Not measured yet'],['Allowed',`${f3(P.seat[0])} to ${f3(P.seat[1])}`]];
   if(st.part==='why'||st.part==='known')return Object.entries(causes).map(([k,c])=>[c.name,out.has(k)?'Ruled out':st.left.length===1?'This is it':'Possible',st.left.length===1&&!out.has(k)?'good':'']);
   if(st.part==='fix'||st.part==='cutting')return [['Seat now',`${f3(st.size)} mm`,'bad'],['After this cut',`${f3(judge(st.move).size)} mm`,judge(st.move).kind==='good'?'good':'bad'],['Allowed',`${f3(P.seat[0])} to ${f3(P.seat[1])}`]];
   return [['Seat',`${f3(st.place&&st.part!=='learn'&&st.seen.boss===r?st.size:r)} mm`,ok?'good':'bad'],['Allowed',`${f3(P.seat[0])} to ${f3(P.seat[1])}`]]},
  pins(){if(st.depth>.04||!counter.value||st.part==='learn'||st.part==='drop')return [];const l=[],r=counter.value,boss=!!st.seen?.boss&&(st.part==='why'||st.part==='known');
   if(boss)l.push({at:V(.19,.2,.19),up:46,text:`Outside ${f3(st.seen.boss)} mm`,kind:'bad'},{at:V(-.13,.28,-.17),up:40,text:`Inside ${f3(st.size)} mm`,kind:'bad'});
   else l.push({at:V(.15,.28,-.15),up:44,text:`Ø ${f3(r)} mm`,kind:r>=P.seat[0]&&r<=P.seat[1]?'good':'bad'});return l},
  controls:[{id:'near',type:'range',label:'How close to look',min:0,max:1,step:.01,get:()=>st.depth,set:v=>{if(st.part==='read')fall();if(st.part==='fall'){st.depth=v;st.vd=0}},when:()=>'read fall seen'.includes(st.part),text:()=>{const v=radius(st.depth)*54;return `${v>10?v.toFixed(0):v>1?v.toFixed(1):v.toFixed(2)} mm across`}},
   ...Object.entries(places).map(([k,p])=>({id:'touch-'+k,type:'button',label:{same:'Same spot',low:'Lower down',boss:'Outside'}[k],when:()=>st.part==='why',run:()=>{if(st.part==='why')touch(k);else if(st.part==='fall'||st.part==='seen')why()}})),
   {id:'move',type:'range',label:'Move the cutter out, each side',when:()=>st.part==='fix',min:0,max:.032,step:.001,get:()=>st.move,set:v=>{if(st.part==='fix'){aimAt(v,true);st.letgo=0}},text:()=>f3(st.move)+' mm'},{id:'cut',type:'button',label:'Cut the seat again',when:()=>st.part==='fix'&&st.move>st.cutMm,run:cut},{id:'forge',type:'button',label:'Let FORGE do it',run:forge,when:()=>st.part!=='sit'&&st.part!=='learn'}],
  enter(){M.enter();start();if(!ctx.still)ctx.eye.go(shots.ring,4.6);else ctx.eye.cut(shots.ring)},
  jump(t){if(t<0){st.path=[];counter.set(reading,true);fall();st.depth=1;for(let i=0;i<30;i++)this.update(1/30)}else for(let i=0;i<t*30;i++)this.update(1/30)},
  wheel(d){if(st.part==='read')fall();if(st.part==='fall'){/* Whichever way the first turn goes is the way in. */if(st.depth<.02&&d)st.way=Math.sign(d);st.auto=0;st.vd=clamp(st.vd+d*st.way*.0009,-.9,.9);return true}return st.part==='seen'||st.part==='fix'||st.part==='rise'||st.part==='dive'||st.part==='cutting'},
  grab(p){
   if(st.part==='read')fall();
   if(st.part==='fall'){st.auto=0;st.hold=1;return {move(q){if(Math.abs(q.dy)>1){st.hold=.0;st.depth=clamp(st.depth-q.dy/(small?480:620),0,1)}},up(){st.hold=0}}}
   if(st.part==='fix'){st.auto=0;const o0=off(p),m0=st.move;st.letgo=-1;return {move:q=>aimAt(m0+off(q)-o0,true),up:q=>{if(q.tap)aimAt(off(q),true);st.letgo=.001}}}
   return null},
  hover(p){return st.part==='fall'||st.part==='read'?'zoom-in':st.part==='fix'?'ns-resize':st.part==='why'?nearest(p)?'pointer':'':st.J?.kind==='scrap'&&st.part==='sit'?'pointer':''},
  press(p){if(st.part==='why'){const k=nearest(p);if(k)touch(k);else ctx.hint('Touch the seat, or the outside of the ring round it.')}else if(st.part==='seen'&&st.t>.8)why();else if(st.part==='sit'&&st.J.kind==='scrap')fresh()},
  key(e){const k=e.key;
   if(st.part==='read'&&(k==='Enter'||k==='ArrowUp')){fall();return true}
   if(st.part==='fall'){if(k==='ArrowUp'||k==='ArrowDown'){st.depth=clamp(st.depth+(k==='ArrowUp'?.05:-.05),0,1);return true}if(k==='Enter'){forge();return true}}
   if(st.part==='seen'&&k==='Enter'){why();return true}
   if(st.part==='why'&&'123'.includes(k)){touch(Object.keys(places)[k-1]);return true}if(st.part==='why'&&k==='Enter'){forge();return true}
   if(st.part==='fix'){if(k==='ArrowUp'||k==='ArrowDown'){aimAt(st.move+(k==='ArrowUp'?.001:-.001),true);st.letgo=0;return true}if(k==='Enter'){cut();return true}}
   if(st.part==='sit'&&st.J.kind==='scrap'&&k==='Enter'){fresh();return true}return false},
  update(dt,time){
   st.t+=dt;walk(dt*(st.quick?1.7:1));const was=st.depth,idle=ctx.idle();if(st.auto===1&&idle<1)st.auto=0;if(counter.update(dt))snd.tick({gain:.03});
   if(st.part==='read'&&st.t>1.3&&!counter.busy)fall();
   if(st.part==='fall'){
    if(st.hold)st.vd+=(.2-st.vd)*Math.min(1,dt*3);
    if((idle>8&&st.t>4||ctx.film&&st.t>2.5)&&!st.hold)st.auto||=1;
    if(st.auto){const r=radius(st.depth),near=[.035,.0085].some(q=>Math.abs(Math.log(r/q))<.35);st.vd+=((near?.055:.14)-st.vd)*Math.min(1,dt*2.5)}
    if(st.depth>.93)st.vd=Math.min(st.vd,.06+(1-st.depth)*1.6);
    st.depth=clamp(st.depth+st.vd*dt*(ctx.still?3:1),0,1);if(!st.hold&&!st.auto)st.vd*=Math.exp(-dt*3.2);
    const r=radius(st.depth);if(r<.0042)say('strip','This strip should not be there. 0.016 mm, a quarter of a hair.','The mint line is where the wall should be.');else if(r<.011)say('hair',`This is a hair. ${hair} mm thick.`,'It fell across the edge. Keep going.');else if(r<.05)say('ridge',`Ridges the cutter left, ${feed} mm apart.`,'One for every tooth. They are normal.');else if(r<.5&&st.depth>.05)say('rim','This is the edge of the seat.','Keep going.');
    if(st.depth>=1&&st.vd>=0||st.depth>.998){st.depth=1;st.part='seen';st.t=0;say('strip','This strip should not be there. 0.016 mm, a quarter of a hair.','The mint line is where the wall should be.')}
    if(st.depth>0)view(st.depth)}
   if(st.part==='seen'){view(1);if(st.t>(st.auto?3.6:5.5))why()}
   if(st.part==='rise'||st.part==='dive'){const up=st.part==='rise',dur=ctx.still?.05:up?2.1*Math.max(.3,st.d0):2.7,k=clamp(st.t/dur,0,1);st.depth=up?st.d0*(1-ease(k)):ease(k);view(st.depth);if(k>=1){const f=st.next;st.next=null;f?.()}}
   st.speed=(st.depth-was)/Math.max(dt,1e-3);
   if(st.part==='why'&&!st.path.length){if((idle>7&&st.t>7)||(st.auto||ctx.film)&&st.t>2.4)touch(best)}
   if(st.part==='known'&&st.t>(st.auto?3.8:4.6)){if(ctx.eye.moving===false)fix()}
   if(st.part==='fix'){view(1);if(st.auto||idle>9&&st.t>7||ctx.film&&st.t>2){st.auto||=1;st.step=(st.step||0)+dt;if(st.step>.11&&st.move<good){st.step=0;aimAt(st.move+.001);ctx.hint('Half of 0.032 on each side.')}else if(st.move>=good&&st.step>1.1){st.step=0;cut()}}else if(st.letgo>0){st.letgo+=dt;if(st.letgo>.75&&st.move>st.cutMm){st.letgo=0;cut()}}}
   if(st.part==='cutting'){view(1);const k=clamp((st.t-.35)/1.25,0,1);deep.cut=st.move;deep.front=lerp(.0018,-.0018,k);if(k>0&&k<1){for(let i=0;i<2;i++)deep.flake(deep.front+(Math.random()-.5)*.00005)}if(k>=1){st.cutMm=st.move;deep.front=-9;if(st.t>2.7)measure()}}
   if(st.part==='judge'&&st.t>1.1&&!counter.busy)verdict();
   if(st.part==='wait'&&st.t>2.6){const f=st.next;st.next=null;f?.()}
   if(st.part==='drop'&&!st.path.length||st.part==='drop'&&st.tip.y>1.2){ // Air has to leave under it, so a good fit sinks slowly at the end.
    const loose=F.kind==='loose',inHole=st.by<.28;st.vy-=(inHole&&!loose?1.5:9.8)*dt;if(inHole&&!loose)st.vy=Math.max(st.vy,-.16);if(st.by<.46&&!loose&&!inHole)st.vy=Math.max(st.vy,-1.1);st.by+=st.vy*dt;if(inHole&&!loose&&st.by>.17)air.set({gain:.07,freq:900+3000*(st.by-.16)});if(st.by<=.16){st.by=.16;landed()}}
   if(st.part==='sit'){if(st.J.kind==='good'&&st.t>3.4&&!st.learn)learn();if(st.J.kind==='scrap'&&(idle>9||st.auto)&&st.t>7)fresh()}
   if(st.part==='swap'){st.swap=Math.min(2,st.swap+dt/.42);const k=st.swap;if(k<1){job.position.y=1.9*k*k}else{if(st.bear){st.bear=null;bear.visible=false;deep.cut=0;deep.front=9;ticks.set(0,true);counter.set(reading,true);L.on=1;F=feel(reading);st.J=null}job.position.y=1.9*(2-k)*(2-k)}if(k>=2){job.position.y=0;snd.thud({gain:.25});fix()}}
   if(st.part==='learn'){const Q=st.learn;Q.t+=dt/.92;if(Q.i<5&&Q.t>0){const k=Q.t*2;if(k<1)job.position.y=2*k*k;else{job.position.y=2*Math.max(0,2-k)**2;if(k>=2){Q.i++;Q.t=0;job.position.y=0;dot(aimed,Q.i,Q.a[Q.i],.2595);dot(adrift,Q.i,Q.b[Q.i],.2215);counter.set(Q.a[Q.i]);snd.hit([[180,.14,.6],[1300,.05,.2]],{gain:.12});if(Q.i===5){st.w=st.w0=40;st.said='';say('learnt','Five more, all near the middle.',`Left alone, part 6 would be ${f3(Q.b[5])}. Too small.`);ctx.done()}}}}}
   // The hair is blown off before the cutter comes back.
   if(st.part==='dive'&&deep.hair.visible&&st.depth>.75){st.hairOff+=dt*1.5;const k=st.hairOff*st.hairOff;deep.hair.position.set(.0012*k,.0009*k,.001*k);if(!st.blown){st.blown=1;snd.play('hiss1',{gain:.08,rate:1.4})}if(st.hairOff>1.6)deep.hair.visible=false}
   if(st.part==='probe')st.blown=0;if(st.part==='fix'){deep.hair.visible=false}
   // Light. The machine's own lamps fade as the view shrinks and a small one takes over.
   const d=st.depth,deepIn=T.MathUtils.smoothstep(d,.3,.75);deep.light(radius(d),deepIn);M.key.intensity=215*(1-.8*deepIn);M.rake.intensity=90*(1-.5*deepIn);L.power=lerp(42,16,deepIn);sc.environmentIntensity=lerp(1.25,.45,deepIn);
   const lit=st.part==='fix'||st.part==='cutting'||d>.62&&st.part!=='rise'?1:0;deep.lit+=(lit-deep.lit)*Math.min(1,dt*3);deep.rule+=((st.part==='fix'||st.part==='cutting'||st.part==='dive'&&d>.9?1:0)-deep.rule)*Math.min(1,dt*3);
   if(st.part==='fix')deep.want+=(Math.max(st.move,.0002)-deep.want)*Math.min(1,dt*16);else if(st.part==='fall'||st.part==='probe')deep.want=short/2;deep.label.visible=st.part!=='fix'&&st.part!=='cutting'&&!(st.part==='dive');
   deep.update(dt);ticks.glow+=((st.part==='learn'?.35:0)-ticks.glow)*Math.min(1,dt*3);ticks.update(dt);
   st.touch*=Math.exp(-dt*7);if(led){led.emissive.setRGB(.05+st.touch*.4,.74+st.touch*.2,.53+st.touch*.4);led.emissiveIntensity=.5+st.touch*5}
   M.head.position.copy(st.tip);M.head.visible=d<.55||st.part!=='dive';
   // The bearing.
   if(st.w>0){st.w=slow(st.w,st.w0,st.spin,dt);st.a+=st.w*dt;if(F.kind==='loose'){st.o+=st.w*dt*F.creep/6;st.wob+=st.w*dt*.4}}if(st.bear){const g=st.bear==='in'&&F.kind==='loose'?.0022:0,wild=g?st.w/46*.02:0;bear.position.set(Math.cos(st.wob)*g,st.by,-Math.sin(st.wob)*g);bear.rotation.set(Math.sin(st.wob)*wild,0,Math.cos(st.wob)*wild);bear.turn(st.a,st.o)}
   voice();M.update(dt)
  }}
}
const shotAt=(eye,at,fov,more)=>({eye:new T.Vector3(...eye),at:new T.Vector3(...at),fov,...more});
