import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {shotOf} from '../engine/camera.js';
import {surface} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import {stage,pad,words,pool,bulb,mint,amber} from '../engine/forge.js';
import {machine,still} from '../engine/plant.js';
import {canvas} from '../../../src/parts.js';
import {lane,U,theirs,paint} from './weeks-lane.js';
import {runs,end,where,open,dayOf,spent,ahead,counted,cutMinutes,parts,steps} from '../sim/weeks.js';
import {say as clock} from '../sim/facts.js';

// Three weeks. The time itself lies on the floor, a tile for every hour, and one
// order travels along it. Behind it a tile is amber where the order only waited and
// mint where somebody worked on it. Then the same order starts again beside it with
// nobody to wait for. Every hour comes from sim/weeks.js.
const {clamp,lerp}=T.MathUtils,V=(...a)=>new T.Vector3(...a),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},X=h=>h*U,END=end.slow,LAST=end.forge;
const Z={slow:0,forge:-2.15},cutAt=runs.slow[4].start,one=cutMinutes/60,all=spent(END),night=spent(LAST,'forge'),lost=dayOf(END)-dayOf(end.faster);
// What is said at each stop. Three desks share a line, and the hint says which it is.
const long={2:'Two days',1.5:'A day and a half'},wait=i=>long[runs.slow[i].waitDays],hoursOf=n=>n===.5?'half an hour':`${n} hour${n===1?'':'s'}`,work=i=>hoursOf(steps[i].work),allCut=`About ${Math.round(cutMinutes*parts/60)} hours`;
const desk='Three more desks, three more queues.',stops=[
 [`${wait(0)} until someone prices it.`,`Other orders came first. Pricing this one takes ${work(0)}.`],
 [desk,`${wait(1)} in line, for ${work(1)} of planning the cuts.`],[desk,`${wait(2)} in line, for ${work(2)} of deciding how to hold it.`],[desk,`${wait(3)} in line, for ${work(3)} of programming the mill.`],
 [`${wait(4).replace(' ',' more ')} until the mill is free.`,'It is busy with other people\'s parts.'],
 [`${wait(5)} until someone measures it.`,`Measuring takes ${work(5)}. Then half a day until the van comes.`]];stops.push(stops[5]);
// Hands off, time runs from stop to stop: how many seconds each piece takes, and the hour it ends at.
const film=(from,...legs)=>{let t=0,h=from;return legs.map(([s,to])=>({t0:t,t1:t+=s,h0:h,h1:h=to}))},cutEnd=run=>runs[run][4].start+one,q=runs.slow,f=runs.forge;
const legs={slow:film(0,[4.5,0],[2.7,q[0].start],[1.9,q[0].end],[2.1,q[1].start],[2,q[1].end],[2.4,q[2].start],[1.8,q[2].end],[2.2,q[3].start],[1.9,q[3].end],[2.7,q[4].start-3],[1.6,q[4].start],[2.4,cutEnd('slow')],[2.8,q[4].end],[2.1,q[5].start],[1.7,q[5].end],[1,q[6].start],[.9,END]),
 race:film(0,[2.6,0],...f.slice(0,4).map(s=>[.75,s.end]),[1,cutEnd('forge')],[1.9,f[4].end],[.7,f[5].end],[2.4,f[6].start],[.8,LAST]),end:film(LAST,[3.4,LAST],[5,END])};
const hourAt=(l,t)=>{const s=l.find(s=>t<s.t1)||l.at(-1);return lerp(s.h0,s.h1,ease((t-s.t0)/(s.t1-s.t0)))},timeAt=(l,h)=>{const s=l.find(s=>s.h1>s.h0&&h<s.h1);if(!s)return l.at(-1).t1;let a=0,b=1;for(let i=0;i<24;i++){const m=(a+b)/2;lerp(s.h0,s.h1,ease(m))<h?a=m:b=m}return lerp(s.t0,s.t1,a)};
const waiting=['Waiting for a price','Waiting for a plan','Waiting for a grip','Waiting for a program','Waiting for the mill','Waiting to be measured','Waiting for the van'],doing=['Being priced','Being planned','Choosing the grip','Being programmed',`The other ${parts-1}, by day only`,'Being measured','Into the van'];

export async function make(ctx){
 const S=stage(ctx,{grid:1,fade:46,fog:.0065,sun:3.4,env:1.25,floor:0x15212a,from:[2.5,6,5]}),sc=S.scene,D=ctx.sound,part=(await model('part.glb')).parts,tall=()=>ctx.eye.cam.aspect<.9;
 // A dark, dull floor, so every machine stands out from it, and a strong light from behind for their edges.
 S.ground.position.x=0;S.ground.material.envMap=sc.environment;S.ground.material.envMapIntensity=.42;S.ground.material.roughness=1;S.rim.intensity=ctx.small?1.2:2.2;S.rim.position.set(-4,5,-6);
 // The two lanes, and the days written beside them.
 const slow=lane('slow','faster'),quick=lane('forge');quick.position.z=Z.forge;sc.add(slow,quick);
 {const names=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((n,i)=>words(n,{h:.46,color:i>4?'#4c5f68':'#8fa5ad'}));for(let d=0;d<=dayOf(END);d++){const w=names[d%7].clone();w.position.set(X(Math.max(0,d*24-8))+.12+names[d%7].userData.wide/2,.012,1.3);sc.add(w)}
  ['First week','Second week','Third week'].forEach((n,i)=>{const w=words(n,{h:1.2,color:'#8297a0'});w.position.set(X(Math.max(0,i*168-8))+.1+w.userData.wide/2,.012,2.4);sc.add(w)})}
 // The ordinary shop. Each station stands where its work happened on the lane.
 const grey=new T.MeshStandardMaterial({color:0x5f707b,metalness:.15,roughness:.5}),dark=new T.MeshStandardMaterial({color:0x50616c,metalness:.12,roughness:.5}),black=new T.MeshStandardMaterial({color:0x1b252b,metalness:.2,roughness:.45}),geo=new RoundedBoxGeometry(.92,.34,.72,2,.03),shop=[];
 const box=(g,m,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
 const person=(g,x,z,turn)=>{const p=machine('person',x,z,turn),m=paint({transparent:true});p.root.traverse(o=>{if(!o.isMesh)return;if(o.material.isShaderMaterial)o.scale.setScalar(0);else o.material=m});g.add(p.root);return Object.assign(p,{m,on:0,turn,face:turn})};
 const desk=(g,x,z)=>{const d=new T.Group(),lit=new T.MeshBasicMaterial({color:0x101a20});d.position.set(x,0,z);d.rotation.y=.1;g.add(d);box(d,dark,-.95,.42,0,.08,.84,.8);box(d,dark,.95,.42,0,.08,.84,.8);box(d,dark,0,.87,0,2.1,.07,.9);box(d,black,.25,1.42,-.18,1.2,.78,.06);const s=new T.Mesh(new T.PlaneGeometry(1.1,.68),lit);s.position.set(.25,1.42,-.145);d.add(s);return lit};
 const mill=machine('cnc'),table=machine('inspect'),van=machine('ship');
 runs.slow.forEach((s,i)=>{
  const g=new T.Group(),q={g,i,s,queue:[],folk:null,screen:null,x:X(s.key==='cut'?s.start+one/2:lerp(s.start,s.end,.7))};sc.add(g);
  if(s.key==='cut'){g.add(theirs(mill.root));mill.root.position.z=-3.35;q.folk=person(g,2.95,-1.75,-2.4)}
  else if(s.key==='check'){g.add(theirs(still(table,0,-3.35)));q.folk=person(g,-1.2,-1.35,Math.PI)}
  else if(s.key==='ship'){q.x=X(END)+3.1;g.add(theirs(still(van,0,-1.6,-.35)))}
  else{q.screen=desk(g,.3,-2.75);q.folk=person(g,.25,-1.85,Math.PI-.15)}
  // Other people's orders, in front of ours.
  for(let k=0;k<ahead(s.from+1e-3);k++){const o=new T.Mesh(geo,grey);o.position.set(-1.5-k*1.12,.19,-1.5);g.add(o);q.queue.push(o)}
  g.position.x=q.x;shop.push(q)});
 // Our order: a block of metal until it is cut, and then the part.
 const order=()=>{const g=new T.Group(),raw=new T.Mesh(new RoundedBoxGeometry(1.14,.38,.9,3,.02).translate(0,.19,0),surface('alu',{wear:.12,rough:.42,color:0x9aa5ab})),done=new T.Mesh(part.mount.geometry,surface('machined')),ring=pad(1.62,1.36,{line:.045,r:.2,fill:.3});done.scale.setScalar(10);done.position.y=.02;const b=new T.Group();b.add(raw,done);b.position.y=.05;g.add(b,ring);ring.position.y=.02;sc.add(g);return {g,b,raw,done,ring,lit:0}};
 const ours=order(),again=order();
 // The same order at our place: a screen that decides, one mill, one arm.
 const F=new T.Group();sc.add(F);F.visible=false;const fm=machine('cnc',X(9),-5.7),arm=machine('arm',5.55,-4.55,.4),con=new T.Group(),plan=canvas(640,400,()=>{}),pc=plan.image.getContext('2d');F.add(fm.root,arm.root,con);con.position.set(-1.45,0,-2.3);con.rotation.y=.35;
 {const enamel=new T.MeshStandardMaterial({color:0xe3eaed,roughness:.34,metalness:.1}),ink=new T.MeshStandardMaterial({color:0x141f26,roughness:.45,metalness:.4});box(con,enamel,0,.42,0,.5,.84,.42);box(con,ink,0,.87,0,1.7,.06,.8);box(con,ink,0,1.62,-.1,1.86,1.2,.07);box(con,bulb(mint,1.4),0,.905,.4,1.66,.012,.012);const s=new T.Mesh(new T.PlaneGeometry(1.76,1.1),new T.MeshBasicMaterial({map:plan,toneMapped:false}));s.position.set(0,1.62,-.06);con.add(s);
  const p=pool(9,6.5,mint,.16);p.position.set(X(9),.013,-5);F.add(p)}
 const sets=[[con,0],[fm.root,.25],[arm.root,.6]];
 function draw(k){const c=pc;c.fillStyle='#071015';c.fillRect(0,0,640,400);c.strokeStyle='#12303a';c.lineWidth=1;for(let i=0;i<640;i+=32){c.beginPath();c.moveTo(i,0);c.lineTo(i,400);c.stroke()}c.strokeStyle='#e4eef1';c.lineWidth=5;c.beginPath();c.roundRect(150,70,340,260,34);c.stroke();c.beginPath();c.arc(320,200,64,0,7);c.stroke();for(const [x,y] of [[196,116],[444,116],[196,284],[444,284]]){c.beginPath();c.arc(x,y,16,0,7);c.stroke()}c.strokeStyle='#35dfc0';c.lineWidth=6;c.beginPath();for(let i=0;i<=k*220;i++){const a=i/220*Math.PI*10,r=70+i/220*62,x=320+Math.cos(a)*r*1.12,y=200+Math.sin(a)*r*.86;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();plan.needsUpdate=true}
 // One lamp, over whoever is working on our order right now.
 const lamp=new T.PointLight(0xeaf6ff,0,9,1.6);sc.add(lamp);

 D.loop('plantR',{gain:.03,rate:.9});const millSound=D.loop('cut2',{gain:0,rate:.8});
 const st={h:0,mode:'slow',t:0,at:0,run:true,held:false,view:'near',mix:0,faster:false,said:'',over:false,lift:0,day:0,clock:0,back:0};
 // Where to stand. The near one goes along with the order.
 const near=shotOf([0,0,0],[0,0,0],34,{shift:[.02,0],up:.31,tall:.35}),wide={far:shotOf([119.5,16.5,18],[63,1.4,-3],29.3,{shift:[.02,.069],up:.16,tall:.4}),whole:shotOf([-25.6,31.8,31.6],[25.3,0,-7.9],41.5,{shift:[.04,.018],up:.16,tall:.5}),both:shotOf([-5.6,8.8,16.4],[3.2,1,-1.6],33,{shift:[.07,0],up:.16,tall:.5})},high={far:shotOf([140,24,25.2],[66.5,1.4,-2.1],39,{up:.31,tall:.01}),whole:shotOf([-34.6,13.6,8],[22,0,-5.8],42,{up:.35,tall:.01}),both:shotOf([13.4,6.8,24.6],[2.7,.8,-3],30.5,{up:.29,tall:.01})},shots={near,get whole(){return (tall()?high:wide)[st.mode==='race'||st.mode==='end'?'whole':'far']},get both(){return (tall()?high:wide).both}};
 const place=()=>{const x=X(st.h),k=st.back;near.eye.set(x-4.6-1.6*k,4.5+.9*k,8.6+1.6*k);near.at.set(x+1.7-2*k,.75+.5*k,-1.2)};place();
 const tell=(k,a,b)=>{if(st.said!==k){st.said=k;ctx.say(a,b)}},told={
  truth:()=>tell('truth',`Cut for ${cutMinutes} minutes. Ready in three weeks.`,`In those ${Math.round(END)} hours, someone worked on it for ${Math.round(all.on)}.`),
  end(){const b=st.h>=END-.01?'The other order is ready on Friday, week 3.':st.h<runs.slow[0].start?'The other order is still waiting for a price.':'The other order goes from one queue to the next.';tell('end',`${Math.round(LAST)} hours. Same mill, same speed.`,b);if(st.hint!==b)ctx.hint(st.hint=b)}};
 const look=(v,s=2.4)=>{st.view=v;ctx.eye.go(shots[v],s);ctx.eye.limit(v==='whole'?{x:.3,y:.2,zoom:.3}:{x:.45,y:.2,zoom:.35})};
 const mode=m=>{st.mode=m;st.t=0};
 const ready=run=>{const c=clock(end[run]);return run==='forge'?`${c.day}, ${c.clock}`:`${c.day}, week ${c.week+1}`};
 // Time runs along the legs of where we are. at is how far along, in seconds.
 const seek=(m,h)=>{mode(m);st.h=h;st.at=timeAt(legs[m]||legs.slow,h)};
 function start(){Object.assign(st,{h:0,at:0,run:true,faster:false,said:'',over:false,lift:0});mode('slow');F.visible=quick.visible=again.g.visible=false;place();look('near',0)}
 function race(){if(two())return;Object.assign(st,{h:0,at:0,run:true,faster:false,over:false,lift:0});mode('race');F.visible=quick.visible=again.g.visible=true;look('both',ctx.still?0:3)}
 const two=()=>st.mode==='race'||st.mode==='end';
 function faster(on=!st.faster){st.faster=on;const m=two()?'end':'truth';mode(m);st.h=END;if(on)tell('faster',`A mill twice as fast saves ${lost===1?'one day':lost+' days'}.`,'The cutting was never the slow part.');else{if(m==='end'){st.over=true;ctx.done()}told[m]()}if(st.view!=='whole')look('whole')}
 // Somebody moves the time by hand, so the words follow the hand.
 function scrub(h){st.run=false;st.over=false;st.faster=false;h=clamp(h,0,END);const m=two()?(h<LAST?'race':'end'):'slow';if(m!==st.mode){seek(m,h);st.t=9}else{st.h=h;st.at=timeAt(legs[m],h)}}
 function run(){st.run=true;if(st.h>=END-.01){st.over=false;seek(two()?'race':'slow',0);if(st.mode==='race')st.lift=9}look(two()?'both':'near',1.6)}
 const floor=new T.Plane(V(0,1,0),0),hit=V(),under=p=>p.ray.ray.intersectPlane(floor,hit)?hit:null;

 // Put one order where the clock says it is.
 function set(o,h,run,dt){
  const w=where(h,run),s=runs[run][4],dive=clamp((h-(s.start-.8))/.7,0,1)*(1-clamp((h-(s.start+one+.05))/.7,0,1)),k=ease(dive),working=!w.done&&!w.waits&&(run==='forge'||open(h));
  o.g.position.set(X(Math.min(h,end[run])),0,Z[run]);o.b.position.set(0,.05+1.15*ease(dive*1.6),(run==='forge'?-3.5:-3.2)*ease(dive*1.6-.6));o.b.scale.setScalar(lerp(1,.5,ease(dive*1.6-.6)));
  o.raw.visible=h<s.start+one*.9;o.done.visible=!o.raw.visible;o.lit+=((working||w.done?1:0)-o.lit)*Math.min(1,dt*10);o.ring.set(o.lit>.5?mint:amber,1);return {w,k,working}
 }
 function pins(){
  const l=[],h=st.h,pair=two();
  // Nothing is pointed at while the camera is still on its way.
  if(st.mode==='race'&&st.t<2.4)return l;
  if(pair&&h>=LAST&&!st.faster&&st.view!=='near')return [{at:V(X(LAST),.1,Z.forge),text:`FORGE: ${Math.round(LAST)} hours`,kind:'good',up:50},...(h>=END?[{at:V(X(st.view==='both'?41:250),.1,0),text:'Ordinary shop: three weeks',kind:'bad',up:st.view==='both'?112:40}]:[])];
  if(st.view==='whole'||st.mode==='truth'||st.faster){const e=st.faster?end.faster:END;if(h>cutAt+one)l.push({at:V(X(cutAt+one/2),.1,.9),text:`First part: ${st.faster?cutMinutes/2:cutMinutes} minutes`,up:58});if(h>=END)l.push({at:V(X(e),.1,0),text:'Ready',kind:'bad',up:34});else if(!pair||h<LAST)l.push({at:V(X(h),.4,0),text:'The order',up:34});return l}
  if(st.mode==='race'){const w=where(h,'forge');l.push({at:again.g.position.clone().setY(.45),text:w.waits?'Waiting for the van':['Priced','Planned','Grip chosen','Programmed','In the mill','Measured','Into the van'][Math.min(w.i,6)],kind:w.waits?'bad':'good',up:44});return l}
  const w=where(h);if(w.done)return l;const c=ours.g.position.clone();c.y=.5;l.push({at:c,text:w.waits?waiting[w.i]:!open(h)&&!st.run?'The shop is closed':w.cutting?'Being cut':doing[w.i],kind:w.waits||!open(h)?'bad':'good',up:52});
  const n=ahead(h),q=shop[w.i];if(n&&w.waits&&q.x-c.x<8.5&&q.x-c.x>3.6)l.push({at:V(q.x-1.5-(n-1)*.56,.5,-1.5),text:`${n} other order${n>1?'s':''} first`,up:26});return l
 }
 start();
 const G={scene:sc,shots,start:'near',limits:{x:.45,y:.2,zoom:.35},st,race,scrub,length:95,
  look:()=>({exposure:1.16,bloom:.07,aperture:st.view==='near'?.008:0,maxBlur:.006,vignette:.28}),
  hero:()=>(st.mode==='slow'?ours:again).g.position.clone().setY(.3),
  back:{how:'The hours are our assumptions for a small shop: one mill, and a queue in front of every desk. The second run uses the same mill at the same speed. It decides at once and works through the night.',hard:'People are not slow. They are busy, and each choice needs someone who has seen a thousand parts. Removing the wait means carrying that judgment in software, and knowing when it falls short.',worth:`In this example waiting takes ${Math.round(counted.share*100)}% of the working days. A mill twice as fast would save ${lost===1?'one day':lost+' days'} out of three weeks.`},
  controls:[{id:'day',type:'range',label:'Time',min:0,max:Math.ceil(END),step:1,get:()=>Math.round(st.h),set:v=>scrub(v),text:()=>`Day ${dayOf(st.h)+1}`,when:()=>!st.faster},
   {id:'run',type:'button',label:'Let time run',text:()=>st.h>=END-.01?'Play it again':'Let time run',run,when:()=>!st.run&&!st.faster&&!st.held},
   {id:'fast',type:'button',label:'Cut twice as fast',text:()=>st.faster?'Normal cutting speed':'Cut twice as fast',run:()=>faster(),when:()=>st.mode==='truth'||st.mode==='end'},
   {id:'race',type:'button',label:'Take out the waiting',tone:()=>st.mode==='truth'?'main':'',run:race,when:()=>!two()}],
  views:{list:[['near','Close'],['whole','Three weeks'],['both','Side by side']],get:()=>st.view,set(v){if(v==='both'&&!two())race();else look(v)}},
  // Cutting is said for one part and for all of them, so nobody sets one part against the wait of twenty.
  rows(){const h=st.h,pair=two()&&!st.faster,k=st.faster?2:1,run=st.faster?'faster':'slow',done=h>=END-.01,past=pair?runs.forge[4]:runs.slow[4],first=h>=past.start+one,every=h>=past.end-.01,min=`${cutMinutes/k} minutes`,sum=`About ${Math.round(cutMinutes*parts/60/k)} hours`,n=pair?spent(Math.min(h,LAST),'forge'):spent(st.faster?end.faster:h,run),last=pair&&h>=LAST;
   const l=[['Cutting one part',!first?'Not yet':last?min+', both':min],[`Cutting all ${parts}`,!every?'Not yet':last?sum+', both':sum],['Waiting',last?`${Math.round(night.off)} hours, not ${Math.round(all.off)}`:hoursOf(Math.round(n.off)),last||pair&&n.off<.5?'good':n.off<.5?'':'bad'],['Ready',last?ready('forge'):!pair&&done?ready(run):'Not yet',last?'good':!pair&&done?'bad':'']];
   // A phone or a low window has room for less.
   if(innerWidth>760&&innerHeight>=700)return l;l.splice(0,2,['Cutting',!first?'Not yet':`${cutMinutes/k} min a part, ${Math.round(cutMinutes*parts/60/k)} h in all`]);return innerHeight<560?l.slice(0,2):l},
  pins,
  enter(){start();tell('hello','One order, twenty parts. Every tile is one hour.','Our estimate for a small shop. Amber: it waited. Mint: someone worked on it.')},
  // For a quick look at any moment.
  jump(h,m='slow'){if(m==='race'||m==='end')race();seek(m,h);st.t=9;st.lift=9;st.run=false;place();ctx.eye.cut(shots[st.view])},
  grab(p){const g=under(p);if(!g||g.z<-3.2||g.z>2.4)return null;st.held=true;scrub(st.h);const abs=st.view!=='near',x0=g.x,h0=st.h,px=p.px;let per=0;
   // From far away the order jumps to the hand. Close by, the floor slides past under it.
   if(!abs){const cam=ctx.eye.cam,a=V(x0,0,0).project(cam).x,b=V(x0+1,0,0).project(cam).x;per=1/((b-a)*innerWidth/2)/U}else scrub(g.x/U)
   return {move(q){if(abs){const k=under(q);if(k)scrub(k.x/U)}else scrub(h0+(q.px-px)*per*1.6)},up(){st.held=false}}},
  hover(p){const g=under(p);return g&&g.z>-3.2&&g.z<2.4?'ew-resize':''},
  key(e){const d={ArrowUp:6,ArrowDown:-6}[e.key];if(!d)return false;scrub(st.h+d);return true},
  update(dt){
   st.clock+=dt;st.t+=dt;const film=ctx.film,idle=ctx.idle();
   // Left alone after a try, time starts to run again.
   if(!st.run&&!st.held&&idle>7&&!st.faster&&!st.over&&st.mode!=='truth'){st.run=true;look(two()?'both':'near',2)}
   if(st.run&&!st.held&&legs[st.mode]){st.at+=dt;st.h=Math.max(st.h,hourAt(legs[st.mode],st.at))}
   const m=st.mode;
   if(m==='slow'){
    const w=where(st.h);if(w.done||st.h>=END-.01){if(!st.held){mode('truth');st.h=END;if(st.view!=='whole')look('whole',ctx.still?0:4.4);told.truth()}}
    else if(st.at>4.5||!st.run){if(w.i===4&&!w.waits)tell('cut','Now it is being cut.',`${cutMinutes} minutes for one part. ${allCut} for all ${parts}.`);else{const [a,b]=stops[w.i];tell(a,a,b);if(st.hint!==b)ctx.hint(st.hint=b)}}}
   if(m==='truth'&&!st.held){if(st.faster){if(st.t>6.2&&(film||idle>9))race()}else if(st.t>11&&(film||idle>11))faster(true)}
   if(m==='race'){if(st.h>=LAST-.01){if(!st.held){mode('end');st.at=0;told.end();ctx.stamp(`Ready in ${Math.round(LAST)} hours, not three weeks.`)}}else{const b=st.h>runs.forge[6].from+1?`The only wait left: ${Math.round(night.off)} hours for the van.`:'The software decides at once. The mill runs all night.';tell('race','Now the same order, without the queues.',b);if(st.hint!==b)ctx.hint(st.hint=b)}}
   if(m==='end'&&!st.faster){told.end();if(st.run&&st.at>3.2&&st.view!=='whole')look('whole',ctx.still?0:5);if(st.h>=END-.01&&!st.over&&!st.held){st.run=false;st.over=true;ctx.done()}}
   if(m==='end'&&st.faster&&idle>12&&st.t>8)faster(false);
   const day=dayOf(st.h);if(day!==st.day){st.day=day;D.tick({gain:.03})}
   // The ordinary shop.
   st.mix+=((st.faster?1:0)-st.mix)*Math.min(1,dt*2.4);const h=st.faster?end.faster:st.h,shift=(end.faster-END)*st.mix*U,on=open(st.h),A=set(ours,Math.min(h,lerp(END,end.faster,st.mix)),st.faster?'faster':'slow',dt);if(st.faster)ours.g.position.x=X(END)+shift;
   slow.now(st.faster||st.mix>.02?END:st.h).other(st.mix);lamp.intensity+=((A.working&&!A.w.done?24:0)-lamp.intensity)*Math.min(1,dt*8);if(!A.w.done){const q=shop[A.w.i];lamp.position.set(q.x,3,-.6)}
   const cam=ctx.eye.cam.position;for(const q of shop){
    if(q.i>4)q.g.position.x=q.x+shift;const mine=A.w.i===q.i&&A.working,close=Math.abs(cam.x-q.x)<34;
    if(q.folk){const f=q.folk;f.on+=((on?1:0)-f.on)*Math.min(1,dt*9);f.m.opacity=f.on;f.root.visible=f.on>.02;if(f.root.visible&&close){let d=(mine&&q.s.key!=='cut'?.35:f.turn)-f.face;f.face+=d*Math.min(1,dt*7);f.root.rotation.y=f.face;f.update(st.clock+q.i*2.3,{mode:mine?'pack':'service'});f.root.traverse(o=>{if(o.name==='Parcel'||o.name==='QA terminal')o.visible=false})}}
     if(q.i===4&&close)mill.update(st.clock,{phase:(st.clock*.12)%1,mode:on&&A.w.i===4?'running':'idle'});
    if(q.screen)q.screen.color.setHex(mine?0x9df3e2:0x9fb6c2).multiplyScalar(.06+.6*(q.folk?q.folk.on:0));
    const n=A.w.i===q.i?ahead(st.h):A.w.i>q.i?0:q.queue.length;q.queue.forEach((o,k)=>{const s=o.scale.x+((k>=q.queue.length-n?1:.001)-o.scale.x)*Math.min(1,dt*9);o.scale.setScalar(s);o.visible=s>.02&&!(quick.visible&&q.x+o.position.x<X(LAST)+1.4)})}
   millSound.set({gain:(A.w.cutting||A.k>.5)&&m==='slow'?.08:F.visible&&m==='race'&&st.h>1.5&&st.h<16.8?.06:0});
   // Ours.
   if(F.visible){const h=Math.min(st.h,LAST),B=set(again,h,'forge',dt),w=B.w;quick.now(h);st.lift+=dt;for(const [o,d] of sets)o.position.y=ctx.still?0:-4.8*(1-ease((st.lift-d-.5)/1.3));draw(clamp(h/1.5,0,1));fm.update(st.clock,{phase:clamp((h-1.5)/15.3,0,1),mode:w.i===4?'running':'idle'});arm.update(st.clock*(h<LAST?1:.4))}
   st.back+=((A.w.i===4&&A.w.step.start-st.h<4||A.w.i===5&&A.w.waits&&st.h-A.w.step.from<4?1:0)-st.back)*Math.min(1,dt*1.6);place();const at=ctx.eye.now.at;S.ground.userData.uniforms.uMid.value.set(at.x,at.z);S.ground.userData.uniforms.uFade.value=st.view==='whole'?90:46;lamp.visible=true;S.tick()
  }};
 return G
}
