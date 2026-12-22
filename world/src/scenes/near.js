import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,track,mint,amber} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
import {makeGlobe,toVec,toLatLon,R,KM,rad} from './near_globe.js';
import {placeMarks,beacon,arc,mast,H,clock} from './near_lines.js';
import * as N from '../sim/near.js';

// Make it near. The FORGE Network globe, with the whole Earth to play on. The visitor opens
// imagined shops, stops a machine somewhere, answers the honest question first (is there a
// spare on a shelf?) and then watches two ways of getting the part run on one clock. The
// slow part was never the plane, it was the making. Hands off there is no spare: a story
// that finds one and then asks again only looks broken. Every hour comes from sim/near.js.
const V=T.Vector3,{clamp,damp,lerp,smoothstep}=T.MathUtils,swell=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,km=n=>(Math.round(n/10)*10).toLocaleString('en-US'),days=h=>Math.round(h/24);
const L1='Now say shops like this stood all over the world.',L2='The plane was never the slow part.';
const examples=[{id:'hospital',label:'Hospital, Rome',name:'Hospital',where:'Rome',at:[41.9,12.5],line:'A hospital in Rome. One pump has stopped.'},{id:'ship',label:'Ship, Atlantic',name:'Ship',where:'Mid Atlantic',at:[35,-45],line:'A ship in mid Atlantic. One pump has stopped.'}];
// What a finished network would mean to people. Examples, every one; the hours are worked out.
const both=(f,o,town)=>[['Ordinary way',N.sayTime(o.total),'bad'],[`Made in ${town}`,N.sayTime(f.total),'good']];
const cases=[
 {id:'farm',label:'Farm, Kansas',short:'Farm',name:'Farm',at:[39.5,-98.4],line:f=>`Harvest time. The machine runs again in ${N.sayTime(f.total)}.`,hint:'An example. The hours are our estimate.',rows:both},
 // Every try is a new shape, so no recipe exists and each one takes the longer way.
 {id:'bench',label:'Inventor, India',short:'Inventor',name:'Inventor',at:[18.5,73.9],fresh:true,line:(f,o)=>`An inventor gets ${N.tries(f.total/24)} tries this season, not ${N.tries(o.total/24)}.`,hint:'A new part each time, so each needs its own plan. Our estimate.',rows:(...a)=>[...both(...a),['One season','90 days, 5 to test each try']]},
 {id:'pump',label:'Old pump, Bosnia',short:'Old pump',name:'Pump from 1981',at:[44.4,17.9],line:f=>`Its maker closed years ago. The pump runs again in ${N.sayTime(f.total)}.`,hint:'An example. Somebody measured the old part once, and proved the copy.',rows:(...a)=>[['New from the maker','Not possible','bad'],...both(...a).reverse()]}],pole=[-89.9,0];
// What the ordinary order is doing, in the words of the place called Weeks.
const queue={quote:'Waiting for a price',plan:'Waiting for a plan',hold:'Waiting for a grip',program:'Waiting for a program',cut:'Waiting for the mill',check:'Waiting to be measured',ship:'Waiting for the van'},doing={cut:'Being cut',check:'Being measured'};
const stages={queue:'waiting for a mill',cut:'cutting',check:'measuring',done:'measured'},short={queue:'In line',cut:'Cutting',check:'Measuring',done:'Measured'};

export async function make(ctx){
 const S=stage(ctx,{color:0x03070b,grid:0,fog:0,shadows:false,sun:3.6,env:1.9,from:[-3,6,6]}),sc=S.scene,small=ctx.small,D=ctx.sound,eye=ctx.eye,G=await makeGlobe(ctx,{places:N.places,reach:N.reach}),earth=G.turning;sc.add(earth,G.fixed);
 // A low window has less room for words: a smaller panel, and no slider beside buttons.
 const low=()=>innerHeight<700&&innerWidth>innerHeight,flat=()=>small&&low(),squat=()=>flat()&&innerHeight<440;
 const home=toVec(N.places[0]),marks=placeMarks(N.places),pinned=beacon(amber,46),post=mast(amber),shop=beacon(mint,46),old=beacon(amber,46),shelf=beacon(0xdfeaee,34),spare=arc({color:0xdfeaee,width:9});
 const file=arc({color:mint,width:12}),back=arc({color:mint,width:16}),leg=arc({color:mint,width:12}),flight=arc({color:amber,width:12}),sail=arc({color:0x8fa5ad,width:7}),fan=Array.from({length:16},()=>arc({color:mint,width:7,steps:48}));
 const lights=[...cases.map(c=>c.at),pole].map(p=>beacon(0xdfeaee,30).put(toVec(p)));for(const o of [marks,pinned,post,shop,old,shelf,spare,file,back,leg,flight,sail,...fan,...lights])earth.add(o);
 // A FORGE mill, standing where the part is made. It is drawn far too large, like a piece on a map.
 const mill=machine('cnc'),tile=new T.Group(),ring=track(Array.from({length:49},(_,i)=>new V(Math.sin(i/24*Math.PI)*4.2,.1,-Math.cos(i/24*Math.PI)*4.2)),{width:.2,rest:0x24453f,bright:1.1});tile.add(mill.root,ring);tile.scale.setScalar(.034);earth.add(tile);const m4=new T.Matrix4(),Up=new V(0,1,0);
 const stand=(o,v,yaw=0)=>{const n=v.clone().normalize(),e=n.y<-.99?new V(1,0,0):new V().crossVectors(Up,n);e.addScaledVector(n,-e.dot(n)).normalize();o.quaternion.setFromRotationMatrix(m4.makeBasis(e,n,new V().crossVectors(e,n)));o.rotateY(yaw);o.position.copy(n).multiplyScalar(R*1.0004)};

 // Where the Earth is turned to, and where the camera stands ----------------------------
 // lat and lon face us, el is how high up the front of the globe they sit, d how far off the
 // eye is and lean how much it looks along the ground. One shot is moved by hand each frame,
 // so a long way round the Earth can rise first and come down again.
 const el=42,at={lat:30.9,lon:117.8,el,d:4.6,lean:56,out:0},a0={...at},a1={...at},live=shotOf([0,0,40],[0,0,0],35,{near:.05,far:900,under:true,shift:[0,0]});let k=1,dur=1,hop=0;
 const face=(to,secs=2.4)=>{if(ctx.still)secs=0;hop=clamp(toVec([at.lat,at.lon]).angleTo(toVec([to.lat,to.lon]))*R*.85,0,24);Object.assign(a0,at);Object.assign(a1,to);a1.lon=at.lon+((to.lon-at.lon+540)%360+360)%360-180;k=secs?0:1;dur=secs||1;if(!secs)Object.assign(at,a1);st.vx=st.vy=0};
 const near2=(ll,d,lean=54,e=el)=>({lat:ll[0],lon:ll[1],el:e,d,lean,out:0}),globe=ll=>({lat:ll[0],lon:ll[1],el:0,d:small?32:30.5,lean:0,out:1});
 function fly(dt){if(k<1){k=Math.min(1,k+dt/dur);const e=swell(k),up=a1.d>a0.d,turned=swell(up?clamp((k-.12)/.88,0,1):Math.min(1,k*1.3)),arch=Math.sin(Math.PI*e);for(const q of ['lat','lon'])at[q]=lerp(a0[q],a1[q],turned);for(const q of ['el','lean','out'])at[q]=lerp(a0[q],a1[q],e);
   const d=Math.exp(lerp(Math.log(a0.d),Math.log(a1.d),e)),rise=Math.max(0,hop-d)*arch;at.d=d+rise;at.lean*=1-.75*rise/24}
  const y=Math.sin(at.el*rad),z=Math.cos(at.el*rad),l=at.lean*rad;live.at.set(0,y*R,z*R);live.eye.set(0,y,z).multiplyScalar(at.d*Math.cos(l)).add(hit.set(0,-z,y).multiplyScalar(at.d*Math.sin(l))).add(live.at);
  live.shift[0]=lerp(.05,flat()?.11:.07,at.out);live.shift[1]=lerp(.02,-.02,at.out);live.up=lerp(.33,.37,at.out);live.tall=lerp(.52,.88,at.out);earth.rotation.set((at.lat-at.el)*rad,-at.lon*rad,0,'XYZ');earth.updateMatrixWorld(true)}
 const hit=new V(),st={phase:'grow',t:0,n:1,view:'world',own:false,pin:null,now:null,h:0,did:{},vx:0,vy:0,flash:0,seen:new Set(),shelfT:-1,done:false,touched:0,look:0};
 const go=p=>{st.phase=p;st.t=0;st.did={}},once=(id,t=0)=>st.t>=t&&!st.did[id]&&(st.did[id]=true);

 // The two views. Close up, the place and its shop share the picture when a drive joins them.
 const mid=(a,b,t=.5)=>{const w=a.angleTo(b),s=Math.sin(w)||1;return a.clone().multiplyScalar(Math.sin((1-t)*w)/s).addScaledVector(b,Math.sin(t*w)/s).normalize()};
 const joined=()=>st.now&&!st.pin.here&&st.now.file.km<1900;
 const other=p=>p.ship?st.endV:joined()?st.shopV:null,span=p=>{const by=other(p);return by?clamp(p.v.angleTo(by)*R*3.5,p.ship?4:1.75,9.5):3};
 function frame(view,secs=2.4,own=false){
  if(own)st.own=true;else if(st.own&&view!==st.view)return;st.view=view;const p=st.pin;
  if(view==='world'){let c=[clamp(at.lat,-35,35),at.lon];if(p&&'race learn'.includes(st.phase)){const a=toVec(N.from(p.at)),m=toLatLon(mid(a,p.v));c=[clamp(m[0]-6,-32,34),m[1]]}else if(p?.pole)c=[-60,at.lon];else if(p)c=[clamp(p.at[0],-35,35),p.at[1]];return face(globe(c),secs)}
  if(!p)return face(near2(N.places[nearestOpen()],4.6,56),secs);if(p.pole)return face(near2(pole,2.5,60,50),secs);
  const by=other(p);face(near2(by?toLatLon(mid(p.v,by)):p.at,span(p)),secs)}
 const nearestOpen=()=>N.nearest([at.lat,at.lon],Math.round(st.n)).i;

 const share=()=>Math.round(N.share[Math.round(st.n)-1]);

 // What happens ------------------------------------------------------------------------
 const good=()=>{D.hit([[523,1.1,.5],[1046,.5,.1]],{gain:.11,snap:0});D.hit([[784,1.4,.5]],{gain:.1,snap:0,delay:.16})},pop=i=>D.hit([[760+(i*37%11)*46,.09,.5]],{gain:.045,snap:.12,pan:(i*29%17)/9-.95});
 // How many places are open. The nearest one, its road and both totals follow from it.
 function open(n){n=clamp(n,1,100);const was=st.now?.file.i;for(let i=Math.round(st.n);i<Math.round(n)&&i<Math.round(st.n)+3;i++)pop(i);st.n=n;if(st.pin&&!st.pin.pole){near();if(was===st.now.file.i)return;
   // Another shop is the nearest one now: look at it, and run its race again from the start.
   if(st.phase==='race'&&!st.did.wide){if(st.did.ran||st.t>1)st.t=.9;st.h=0;st.did={};ctx.say(...send());frame(joined()?'place':'world',1.6)}else if(st.view==='place'&&'ask race cases'.includes(st.phase))frame('place',1.4);
   if(st.phase==='cases'&&st.case>=0){st.h=0;st.t=Math.min(st.t,1);st.did={};tell(cases[st.case])}}}
 // The recipe was proven once before. That is why a second shop may repeat it at all.
 const send=()=>['No spare? Then send the recipe, not a box.','Approved before. The hours are our estimate.'],tell=e=>ctx.say(e.line(st.now.file,st.now.old),e.hint);
 function near(){const p=st.pin,r=st.now=N.race(p.at,Math.round(st.n),{kind:p.ship?'ship':'',from:N.from(p.at),fresh:p.fresh}),f=r.file;st.endV=toVec(f.end);st.shopV=toVec(f.at);st.town=N.towns[f.i];
  shop.put(st.shopV);stand(tile,st.shopV,-.3);file.between(home,st.shopV,{rise:.05+.08*home.angleTo(st.shopV),bend:.06});back.between(st.shopV,home,{rise:.05+.08*home.angleTo(st.shopV),bend:-.06});leg.between(st.shopV,st.endV,f.by==='road'?{rise:0}:{rise:.05+.1*st.shopV.angleTo(st.endV),bend:.05});
  const a=toVec(N.from(p.at));old.put(a);flight.between(a,st.endV,{rise:.05+.13*a.angleTo(st.endV),bend:-.1});sail.between(p.v,st.endV,{rise:0})}
 function drop(ll,ex){if(ll[0]<-62)return toPole();const ship=ex?ex.id==='ship':G.water(ll);st.pin={at:ll,v:toVec(ll),ship,name:ex?.name||(ship?'Ship':'Machine'),where:ex?.where||`${Math.abs(Math.round(ll[0]))}° ${ll[0]<0?'S':'N'}, ${Math.abs(Math.round(ll[1]))}° ${ll[1]<0?'W':'E'}`};st.own=false;st.h=0;st.shelfT=-1;near();
  // The spare, if there is one, lies a short way off on dry land, on the side away from our
  // shop, and beside the machine rather than above it, where its label hangs. On a ship it
  // lies on board.
  const e=new V().crossVectors(Up,st.pin.v).normalize(),n=new V().crossVectors(st.pin.v,e),to=st.shopV.clone().sub(st.pin.v).normalize(),far=span(st.pin)*.0095*clamp(810/innerHeight,1,1.6);let best=-9;
  for(let i=0;i<16;i++){const a=i/8*Math.PI,q=e.clone().multiplyScalar(Math.cos(a)).addScaledVector(n,Math.sin(a)),v=st.pin.v.clone().addScaledVector(q,far).normalize(),dry=G.land(toLatLon(v)),s=(dry>.3?dry*.6:-3)-q.dot(to)*.7+2*Math.abs(Math.cos(a));if(s>best){best=s;st.shelfV=v}}shelf.put(st.shelfV);spare.between(st.shelfV,st.pin.v,{rise:0});
  pinned.put(st.pin.v);D.thud({gain:.25});D.hit([[196,.8,.5]],{gain:.07,snap:0,delay:.1});go('ask');G.sharpen(ll);frame('place',2.6);ctx.say(ex?.line||(ship?'A ship at sea. One pump has stopped.':'A machine stops here. One small part broke.'),'Nothing moves until one small part is replaced.')}
 function onShelf(){if(st.phase!=='ask'||st.shelfT>=0)return;st.shelfT=0;ctx.say(st.pin.ship?'A spare on board. Fit that one.':'A spare on the shelf. Buy that one.','A part that exists already is always the fastest.');D.hit([[660,.25,.4]],{gain:.08})}
 function race(){if(st.phase!=='ask')return;st.h=0;go('race');st.did.none=true;frame(joined()?'place':'world',joined()||st.view==='world'?1.6:2.4);ctx.say(...send());D.hit([[1320,.2,.4],[1980,.12,.2]],{gain:.07})}
 function learn(){go('learn');st.own=false;frame('world',2.4);const from=st.shopV||home,l=N.places.slice(0,Math.round(st.n)).map((p,i)=>({v:toVec(p),i})).filter(p=>p.v.angleTo(from)>.14&&p.v.angleTo(from)<1.75);fan.forEach((a,i)=>{const p=l[Math.floor(i*l.length/fan.length)];a.target=p;if(p)a.between(from,p.v,{rise:.02+.08*from.angleTo(p.v),bend:(i%2?1:-1)*.04})});
  ctx.say('One measured size comes back. Every shop learns it.',st.n<2?'Only one shop is open, so nobody else can learn it yet.':'So this recipe works. The next shop starts from proof, not from a guess.');ctx.stamp('Same file, made near, and the proof sent back.');good()}
 function openCase(c){const e=cases[c];st.case=c;st.seen.add(e.id);st.pin={at:e.at,v:toVec(e.at),name:e.name,fresh:e.fresh};st.own=false;st.shelfT=-1;near();st.h=0;pinned.put(st.pin.v);go('cases');G.sharpen(e.at);frame('place',2.3);tell(e);D.hit([[196,.6,.5]],{gain:.06,snap:0})}
 function wander(){st.own=false;st.case=-1;st.pin=null;st.now=null;go('cases');frame('world',2.4);ctx.say('What would that make possible?','Press a light, or anywhere on the Earth.')}
 function toPole(){const v=toVec(pole);st.case=-1;st.pin={at:pole,v,pole:true,name:'South Pole'};st.now=N.race(pole,Math.round(st.n),{day:172,here:true});st.shopV=v.clone().add(new V(small?.034:.028,0,.004)).normalize();st.own=false;st.h=0;pinned.put(v);shop.put(st.shopV);flight.between(toVec([-34,-8]),v,{rise:.012,bend:.03});go('pole');frame('place',3);ctx.say('Now the place nobody can reach.','It is winter. No plane lands before November.');D.hit([[131,1.2,.5]],{gain:.09,snap:0})}
 function again(){st.pin=null;st.now=null;st.own=false;go('place');G.sharpen([at.lat,at.lon]);frame('world',2.4);ctx.say('Put a stopped machine anywhere.',ctx.film?'Press anywhere on the Earth.':'Press the Earth, or pick one below.')}

 // The two ways on one scale: waiting, making and moving ------------------------------------
 let drawn={};
 function panel(){if(st.phase!=='race'||flat())return null;const {old:o,file:f}=st.now,W=400,all=o.total*1.01,x=h=>(h/all*W).toFixed(1),w=(h,m=1.5)=>Math.max(m,h/all*W).toFixed(1),tight=small||low(),key=[f.total,o.total,tight].join();
  if(drawn.key!==key){const H=tight?70:104,b=tight?[15,14,50,14]:[18,16,58,16],lies=N.parts.filter(q=>!q.on).map(q=>[q.from,q.to-q.from,'#ffa14a']),bar=(y,h,l)=>l.map(([a,t,c])=>`<rect x="${x(a)}" y="${y}" width="${w(t)}" height="${h}" style="fill:${c}"/>`).join(''),wait='#ffa14a',work='#f3f6f6',ride='#7f97a1';
   drawn={key,html:`<b class="clock"></b><svg class="dots" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ordinary way ${N.sayTime(o.total)}, ${way(f).toLowerCase()} ${N.sayTime(f.total)}" style="overflow:hidden"><text x="0" y="${b[0]-5}">Ordinary way</text>${[['Waiting',wait,176],['Making',work,256],['Moving',ride,330]].map(([t,c,X])=>`<rect x="${X}" y="${b[0]-14}" width="9" height="9" rx="2" style="fill:${c}"/><text x="${X+14}" y="${b[0]-5}">${t}</text>`).join('')}
    ${[b[0],b[2]].map((y,i)=>`<rect x="0" y="${y}" width="${W}" height="${b[1]}" rx="3" style="fill:#ffffff12"/>`).join('')}${bar(b[0],b[1],[[0,o.wait,work],...lies,[o.wait,o.leg,ride]])}${bar(b[2],b[3],[[0,N.job.queue,wait],[N.job.queue,f.make-N.job.queue,work],[f.make,f.total-f.make,ride]])}
    ${[b[0],b[2]].map(y=>`<g style="transform:translateX(calc(var(--t)*1px))"><rect x="0" y="${y}" width="${W}" height="${b[1]}" style="fill:#050b0f;opacity:.62"/><rect x="-1" y="${y-2}" width="2" height="${b[1]+4}" style="fill:#fff"/></g>`).join('')}<text x="0" y="${b[2]-5}" style="fill:#35dfc0">${way(f)}: ${N.sayTime(f.make)} in the shop, ${N.sayTime(f.total-f.make)} on the way</text>
    ${tight?'':[0,5,10,15,20,25].filter(d=>d*24<all).map(d=>`<text x="${x(d*24)}" y="${H-3}" text-anchor="${d?d*24>all*.95?'end':'middle':'start'}">${d||'Day 0'}</text>`).join('')}</svg>`}}
  const h=Math.min(st.h,o.total);return {html:drawn.html,time:h<36?`Hour ${Math.floor(h)}`:`Day ${Math.floor(h/24)}`,vars:{'--t':(h/all*W).toFixed(1)}}}

 // Hands -------------------------------------------------------------------------------
 const ball=new T.Sphere(new V(),R),spot=p=>{const h=p.ray.ray.intersectSphere(ball,hit);return h?toLatLon(earth.worldToLocal(h.clone())):null};
 const seenBy=(v,out=new V())=>{out.copy(v).setLength(R*1.001);earth.localToWorld(out);return out.clone().normalize().dot(hit.copy(eye.cam.position).sub(out).normalize())>.06};
 const lightAt=p=>{let b=-1,m=.09;[...cases.map(c=>c.at),pole].forEach((a,i)=>{const q=new V();if(!lights[i].visible||!seenBy(toVec(a),q))return;q.project(eye.cam);const d=Math.hypot((q.x-p.x)*eye.cam.aspect,q.y-p.y);if(d<m){m=d;b=i}});return b};
 function press(p){const l=st.phase==='cases'?lightAt(p):-1;if(l>=0)return l<cases.length?openCase(l):toPole();const ll=spot(p);if(!ll)return;if(st.phase==='grow'){st.touched=1;open(st.n+3)}else if('place cases pole learn'.includes(st.phase))drop(ll)}
 function grab(p){let far1=0;const held=st.held={on:!!spot(p),t:0};return {move(q){far1+=Math.abs(q.dx)+Math.abs(q.dy);if(far1<8)return;held.on=false;const g=2*eye.cam.position.distanceTo(live.at)*Math.tan(eye.cam.fov*rad/2)/innerHeight/R/rad;st.vx=-q.dx*g/Math.max(.35,Math.cos(at.lat*rad));st.vy=q.dy*g;push(st.vx,st.vy);st.vx*=24;st.vy*=24},up(q){st.held=null;if(q.tap&&!held.used)press(q)}}}
 const push=(x,y)=>{const y1=clamp(at.lat+y,-80,80)-at.lat;for(const o of [at,a0,a1]){o.lon+=x;o.lat+=y1}};

 // One frame ---------------------------------------------------------------------------
 const sizes=new Array(100).fill(0),grown=marks.grown.array;let lastDay=0;
 function update(dt,time){
  st.t+=dt;const P=st.phase,t=st.t,film=ctx.film,idle=ctx.idle(),auto=film||idle>14;clock.value=time;H.value=innerHeight;G.U.time.value=time;
  if(P==='grow'){
   if(once('say',.35))ctx.say(L1,film?'All imagined. None exists yet.':'None exists yet. Hold the Earth to imagine more.');
   if(once('back',2)&&!st.own){st.view='world';face(globe(film?[24,18]:[22,62]),film?8.6:7.4)}
   const top=film||idle>14?100:12;if(t>2.3&&!st.touched&&st.n<top)open(Math.min(top,st.n*Math.exp(dt*.7)));
   if(st.held?.on&&(st.held.t+=dt)>.28){st.touched=1;st.held.used=true;open(st.n*Math.exp(dt*.8)+dt*2)}
   // Hands off the hospital follows at once: "press anywhere" is only for a hand.
   if(film&&t>11.1&&!st.touched)drop(examples[0].at,examples[0]);else if((st.n>=100||st.touched&&idle>6)&&t>11.1)again()}
  else if(P==='place'){if(film?t>1.6:idle>14&&t>4)drop(examples[0].at,examples[0])}
  else if(P==='ask'){
   if(st.shelfT<0){if(once('ask',film?4.4:3.2)){st.look=0;ctx.say(st.pin.ship?'First: is there a spare on board?':'First: is there a spare on a shelf nearby?',`If there is, ${st.pin.ship?'fit':'buy'} it. You don't need us.`)}
    // Nobody answers: the shelf is searched, and it is empty.
    const w=st.did.ask&&auto?st.look+=dt:st.look;if(w>(film?6.5:5)&&once('none'))D.hit([[262,.5,.5],[196,.7,.4]],{gain:.07,snap:0});if(w>(film?8.4:7))race()}
   else{st.shelfT+=dt;if(st.shelfT>1.5&&once('ran'))good();if(st.shelfT>7&&idle>14)race()}}
  else if(P==='race')run(dt,t,film);
  else if(P==='learn'){st.flash=Math.max(0,1-Math.abs(t-1.9)/1.1);if(t>(film?7:9))film?openCase(2):wander()}
  else if(P==='cases'){if(st.case>=0){if(t>2.3)st.h=Math.min(st.now.file.total,st.h+dt*st.now.file.total/2.6);if(st.h>=st.now.file.total&&once('ran'))good();
    if(film?t>7:idle>14&&t>9)film?toPole():nextCase()}else if(auto&&t>5)nextCase()}
  else if(P==='pole'){if(once('here',4.1)){ctx.say('So the shop has to be there already.',`By our estimate, ${N.sayTime(st.now.file.total)} to make it, and nothing to deliver.`);D.thud({gain:.2})}if(t>4.5)st.h=Math.min(8,st.h+dt*3.4);if(st.h>=8&&once('ran')){good();st.done=true;ctx.done()}}
  if(k===1&&!st.held){const f=Math.exp(-dt*3);if(Math.abs(st.vx)+Math.abs(st.vy)>.01)push(st.vx*dt,st.vy*dt);st.vx*=f;st.vy*=f;if(!ctx.still&&st.view==='world'&&'grow place cases'.includes(P)&&!st.pin)push(dt*1.1,0)}
  fly(dt);
  const close=G.U.close.value=1-smoothstep(live.eye.length()-R,2.2,11);draw(dt,time,P,t,close,film||idle>14);S.tick()
 }
 // The next things to see, three at most: first what is new, then the pole, then the rest.
 const offers=i=>st.phase==='cases'&&[0,1,2,3].filter(j=>j!==st.case).sort((a,b)=>rank(a)-rank(b)).slice(0,st.done?2:3).includes(i),rank=j=>j===3?5:j+(st.seen.has(cases[j].id)?10:0);
 const nextCase=()=>{const i=cases.findIndex(c=>!st.seen.has(c.id));i<0?toPole():openCase(i)};
 // The race. One clock: hours while our shop works, then days while the other one waits.
 function run(dt,t,film){const {old:o,file:f}=st.now,d=st.did;
  if(t>1.2&&!d.ran)st.h=Math.min(f.total,st.h+dt*f.total/5.2);
  // The sizes are measured before the part leaves, and they travel back the way the recipe came.
  if(st.h>=f.make&&once('sized')){st.sized=t;D.hit([[1568,.16,.4],[2093,.12,.2]],{gain:.05,snap:0})}
  if(st.h>=f.total&&once('ran')){st.mark=t;good();ctx.say(`Running again in ${N.sayTime(f.total)}.`,st.pin.ship?`Made in ${st.town}, ready when the ship reaches port.`:f.by==='road'?`Cut in ${st.town}, driven ${km(f.km)} km. Its sizes go back for checking.`:`Cut in ${st.town}, then flown. More places would bring it closer.`)}
  if(d.ran&&t>st.mark+6.1&&once('wide')){st.mark2=t;frame('world',2.4);ctx.say('The ordinary way is still waiting in a shop.',`${days(o.wait)} days to make it, ${days(N.still)} of them waiting.`)}
  if(d.wide&&t>st.mark2+1.6&&st.h<o.wait)st.h=Math.min(o.wait,st.h+dt*o.wait/5);
  if(st.h>=o.wait&&once('fly')){st.mark3=t;ctx.say(L2,`${days(o.wait)} days to get it made. ${days(o.leg)} to fly it.`);D.hit([[220,.5,.5]],{gain:.09})}
  if(d.fly){st.h=Math.min(o.total,o.wait+(t-st.mark3-.5)/6.5*o.leg);if(st.h<o.wait)st.h=o.wait;if(st.h>=o.total&&once('both'))D.thud({gain:.14});if(t>st.mark3+10.6)learn()}
  const day=Math.floor(st.h/24);if(day!==lastDay){lastDay=day;D.hit([[1150,.035,.5],[620,.05,.6]],{gain:.05,snap:.25})}
 }
 // Everything on the Earth follows from the phase, the hour and how many places are open.
 function draw(dt,time,P,t,close,film){
  let moved=false;for(let i=0;i<100;i++){const w=i<Math.round(st.n)?1:0;if(sizes[i]!==w){sizes[i]=ctx.still?w:w?Math.min(1,sizes[i]+dt*2.2):Math.max(0,sizes[i]-dt*4);grown[i]=sizes[i];moved=true}}if(moved){marks.grown.needsUpdate=true;G.cover(sizes.map(s=>smoothstep(s,0,1)))}
  const p=st.pin,r=st.now,f=r?.file,o=r?.old,racing=P==='race',ran=p&&(st.h>=f.total||P==='learn'),making=p?clamp(st.h/f.make,0,1):0,legT=p&&f.leg?clamp((st.h-f.make)/(f.total-f.make),0,1):0,working=p&&(racing||P==='cases'||P==='pole');
  G.U.reach.value=damp(G.U.reach.value,P==='pole'?0:(P==='grow'||P==='place'?1:racing||P==='learn'?.6:.8)*(p?1-.5*close:1),3,dt);marks.u.flash.value=damp(marks.u.flash.value,P==='learn'?st.flash:0,8,dt);marks.u.level.value=damp(marks.u.level.value,racing&&st.view==='world'?.5:P==='pole'?.35:.9,3,dt);marks.u.size.value=lerp(small?10.5:16,small?20:24,close);
  // The stopped machine: amber until the part is there.
  pinned.visible=post.visible=!!p;if(p){const ok=ran||P==='ask'&&st.shelfT>1.5,c=P==='ask'&&ok?0xdfeaee:ok?mint:amber,ll=p.ship&&f.sail?mid(p.v,st.endV,clamp(st.h/f.sail,0,1)):p.v;pinned.put(ll);pinned.paint(c);post.paint(c);post.stand(ll,lerp(.09,.028,close));post.show(0,1,ok?.75:.8+.25*Math.sin(time*4));pinned.u.size.value=(small?lerp(.62,.85,close):1)*(ok?42:46+5*Math.sin(time*4));pinned.u.beat.value=ok?.5:1.3;sail.show(0,p.ship&&working?1:0,.5)}
  // Our shop, and the mill that stands there when we are close.
  const here=P!=='pole'||t>3.8;shop.visible=!!p&&working&&here&&(P==='pole'?close>.25:f.i>=0);if(shop.visible){shop.u.done.value=making<1?making:-1;shop.u.size.value=46*(small?lerp(.62,.8,close):1);shop.u.level.value=tile.visible?0:1}
  const stood=P==='pole'?here:true,mv=p?st.shopV:P==='grow'&&t<7?home:null;tile.visible=!!mv&&close>.25&&stood&&(!p||p.pole||joined());if(tile.visible){if(tile.userData.v!==mv){tile.userData.v=mv;stand(tile,mv,-.35)}const s=P==='pole'?smoothstep(t,3.8,4.5):smoothstep(close,.25,.8);tile.scale.setScalar(.034*Math.max(.001,s)*(p?1:1.5)*clamp(eye.cam.position.distanceTo(tile.getWorldPosition(hit))/1.9,.8,2.6));ring.done(p&&making<1?making:1);mill.update(time,{phase:time*.12%1,mode:'running'})}marks.u.skip.value=tile.visible?(p?f.i:0):-1;
  // The recipe goes out, the part comes the last way, and the ordinary one weeks later.
  const sent=racing?clamp((t-.5)/.7,0,1):P==='cases'&&st.case>=0?clamp((t-1.3)/.6,0,1):P==='learn'?1:0;file.u.flow.value=racing&&t>1.4?.9:.0;file.show(0,p&&f.i>0?sent*sent*(3-2*sent):0,racing||P==='cases'?1:.5,sent<1?2:0);
  const home1=racing&&st.did.sized?(t-st.sized-.3)/2.6:0;back.show(Math.max(0,home1-.2),Math.min(1,home1),1.3,home1<1?3:0);
  leg.show(0,working&&!p?.pole?Math.max(.001,legT):P==='learn'?1:0,ran?.6:1,legT>0&&legT<1?2.2:0);
  const was=racing?clamp(st.h/o.wait,0,1):0,ft=racing?clamp((st.h-o.wait)/o.leg,0,1):0;old.visible=racing;if(racing){old.u.done.value=was<1?was:-1;old.u.beat.value=was<1?0:.6;old.u.size.value=(small?.68:1)*lerp(62,54,close)}if(P==='pole'){const u=smoothstep(t,.9,3)*.955;flight.show(0,u,lerp(1,.3,smoothstep(t,3.1,3.8)),t<3.1?2.4:0)}else flight.show(0,racing?ft:0,1,ft>0&&ft<1?2.4:0);
  const buy=P==='ask'&&st.shelfT>=0;const asked=P==='ask'&&!!st.did.ask,none=!!st.did.none&&(P==='ask'||racing&&t<2.4);shelf.visible=!!p&&!p.ship&&(asked||none);if(shelf.visible){shelf.paint(none?amber:0xdfeaee);shelf.u.done.value=buy||none?-1:clamp(st.look/(film?6.5:5),0,1);shelf.u.beat.value=none?0:1;shelf.u.level.value=buy?1.1:none?.4*(racing?1-smoothstep(t,1.4,2.4):1):.8}spare.show(0,buy&&!p.ship?smoothstep(st.shelfT,.3,1.5):0,.9,buy&&st.shelfT<1.5?1.6:0);
  fan.forEach((a,i)=>{const go1=P==='learn'&&a.target?clamp((t-1.1-i*.05)/1.1,0,1):0;a.u.flow.value=t>3?.6:0;a.show(0,go1*go1*(3-2*go1),.8,go1<1?1.8:0)});
  lights.forEach((l,i)=>{l.visible=P==='cases'&&(i>=cases.length||i!==st.case);l.u.level.value=.8})}

 // Once the point is made, the page's own Next is the thing to do, and nothing here competes.
 const next=()=>st.done?'':'main',way=f=>f.by==='air'?'Nearest shop':'Made nearby';
 // Two labels that would touch: the later one moves up. The page hides one that still cannot fit.
 const apart=l=>{const w=innerWidth/2,h=innerHeight/2,box=l.map(q=>{const v=hit.copy(q.at).project(eye.cam);return {x:v.x*w,y:-v.y*h,w:q.text.length*(small?6.3:7.4)+18}});l.forEach((q,i)=>{for(let n=0;n<3;n++)for(let j=0;j<i;j++){if(l[j].off||q.off||Math.abs(box[i].x-box[j].x)>(box[i].w+box[j].w)/2)continue;const d=box[i].y-q.up-box[j].y+l[j].up;if(Math.abs(d)<42)q.up+=d+42}});return l};
 const pinAt=(v,text,kind='',up)=>({at:earth.localToWorld(v.clone().setLength(R*1.001)),text,kind,up,off:!seenBy(v)});
 function labels(){const P=st.phase,p=st.pin,f=st.now?.file,l=[],wide=st.view==='world';
   if(P==='grow'&&st.t<4.4&&!st.touched&&at.out<.5)l.push(pinAt(home,"One shop, and a day's drive round it",'good',small?74:142));
   if(P==='cases'&&st.case<0)cases.forEach((c,i)=>l.push(pinAt(toVec(c.at),c.label)));
   if(!p||k<.7)return l;const ran=st.h>=f.total,v=p.ship&&f.sail?mid(p.v,st.endV,clamp(st.h/f.sail,0,1)):p.v;
   if(P==='ask'){const ok=st.shelfT>1.5;l.push(pinAt(p.v,p.name+(ok?': running':': stopped'),ok?'':'bad',64));if(st.did.ask&&!p.ship)l.push(pinAt(st.shelfV,st.shelfT>=0?'Spare found':st.did.none?'Shelf empty':'A spare here?',st.did.none&&st.shelfT<0?'bad':'',22))}
   else if(P==='race'){const shop=()=>pinAt(st.shopV,small?short[N.stage(st.h,f.make)]:`${st.town}: ${stages[N.stage(st.h,f.make)]}`,st.h<N.job.queue?'':'good',wide?20:small?62:120);
    if(wide&&st.did.wide)l.push(pinAt(toVec(N.from(p.at)),st.h<st.now.old.wait?`${small?'Shop':'Ordinary shop'}: day ${Math.floor(st.h/24)}`:`${small?'Done':'Finished on'} day ${days(st.now.old.wait)}`,'bad',40));
    l.push(pinAt(v,p.name+(ran?!wide?': running':small?': '+N.sayTime(f.total):`: ran after ${N.sayTime(f.total)}`:': stopped'),ran?'good':'bad',wide?44:56));if(f.i>=0&&(!wide||!st.did.wide&&!joined()))l.push(shop())}
   else if(P==='cases'&&st.case>=0){l.push(pinAt(p.v,p.name+(ran?': running':': stopped'),ran?'good':'bad',56));if(joined())l.push(pinAt(st.shopV,st.town,'good',small?62:120))}
   else if(P==='pole')l.push(pinAt(p.v,'Station pump: '+(ran?'running':'stopped'),ran?'good':'bad',64));
   else if(P==='learn')l.push(pinAt(st.shopV,N.proof.got+' mm','good',40));return l}
 return {scene:sc,shots:{open:live},start:'open',limits:{x:0,y:0,zoom:.25},st,G,go:{open,drop,race,learn,openCase,toPole,again,wander,onShelf},length:92,
  look:()=>({exposure:1.1,bloom:.09,occlusion:0,aperture:0,maxBlur:.001,vignette:.18,contrast:1.02,saturation:1,shadows:[1,1,1],grain:.3}),
  hero:()=>earth.localToWorld((st.pin?.v||home).clone().setLength(R)),
  back:{how:'What travels is more than a shape. It is the limits, the grip, the cutting plan and the check, approved by an engineer on a first part. The next shop repeats the recipe and sends every measured size back to be checked.',hard:"The owner must allow it, the metal must match, and two machines must measure alike. Some parts also need heat treatment or a sign-off that a mill can't give. We have not built this.",worth:'Most where a spare is missing and the wait is costly. Nothing when one is on a shelf nearby. The hours are our estimates, and leave out fitting the part. A hundred places would put 83% of city people within 400 km of one.',links:[['Cities: GeoNames, CC BY 4.0','https://www.geonames.org'],['Night lights: NASA Black Marble','https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/']]},
  controls:[{id:'places',type:'range',label:'Imagined places',min:1,max:100,step:1,get:()=>Math.round(st.n),set:v=>{st.touched=1;open(v)},text:()=>Math.round(st.n)+(flat()?`, near ${share()}% of city people`:''),when:()=>!'learn pole'.includes(st.phase)&&!((small||low())&&st.phase==='race')&&!(flat()&&st.phase!=='grow')},
   {id:'stop',type:'button',label:'Stop a machine',tone:next,run:again,when:()=>st.phase==='grow'&&st.t>2},
   ...examples.map(e=>({id:e.id,type:'button',label:small?e.name:e.label,run:()=>drop(e.at,e),when:()=>st.phase==='place'})),{id:'south',type:'button',label:'South Pole',tone:()=>st.phase==='cases'&&!st.done?'main':'',run:toPole,when:()=>st.phase==='place'||offers(3)},
   {id:'yes',type:'button',label:'Yes, use it',run:onShelf,when:()=>st.phase==='ask'&&!!st.did.ask&&st.shelfT<0},{id:'no',type:'button',label:'No, none',tone:next,run:race,when:()=>st.phase==='ask'&&!!st.did.ask&&st.shelfT<0},{id:'none',type:'button',label:'Say there is none',tone:next,run:race,when:()=>st.phase==='ask'&&st.shelfT>1.5},
   ...cases.map((c,i)=>({id:'see-'+c.id,type:'button',label:small?c.short:c.label,run:()=>openCase(i),when:()=>offers(i)})),{id:'again',type:'button',label:'Stop another machine',run:again,when:()=>st.done&&(st.phase==='pole'||st.phase==='cases')||st.phase==='ask'&&st.shelfT>1.5&&!flat()}],
  views:{list:[['world','World'],['place','This place']],get:()=>st.view,set:v=>frame(v,1.8,true)},
  rows(){const n=Math.round(st.n),P=st.phase,f=st.now?.file,o=st.now?.old;
   if(squat()&&'grow place ask'.includes(P)||flat()&&P==='grow')return [];
   if(P==='grow'||P==='place')return [["City people within a day's drive",share()+'%','good'],...(flat()?[]:[['Open today','None']])];
   if(P==='ask')return [[st.pin.name+(st.shelfT>1.5?' running':' stopped'),st.pin.where,st.shelfT>1.5?'':'bad'],['Nearest imagined shop',`${st.town}, ${km(f.km)} km`]];
   if(P==='race'){const w=N.now(st.h);
    // The last line is what happens now: ours first, then the order that still waits.
    return [['Ordinary way',N.sayTime(o.total),'bad'],[way(f),N.sayTime(f.total),'good'],st.did.wide?['The ordinary order',st.h>=o.total?'Arrived':w.done?'In the air':!w.waits&&doing[w.key]||queue[w.key],st.h>=o.total?'':'bad']:st.did.sized?['Measured sizes','Sent back to be checked','good']:['The recipe','Approved before','good']]}
   if(P==='learn')return [...(flat()?[]:[['Allowed',N.proof.want.map(x=>x.toFixed(3)).join(' to ')+' mm'],['Aimed for',N.proof.aim+' mm']]),['Measured',N.proof.got+' mm','good'],['Shops that know it now',String(n)]];
   if(P==='pole')return [['Next plane in','November','bad'],...(st.t>4.1?[['Made there',N.sayTime(f.total),'good']]:[])];
   if(st.case>=0)return cases[st.case].rows(f,o,st.town).slice(0,flat()?2:3);
   return [["City people within a day's drive",share()+'%','good']]},
  panel,
  pins:()=>apart(labels()),
  grab,hover(p){if(st.phase==='cases'&&lightAt(p)>=0)return 'pointer';return spot(p)?'place cases pole learn'.includes(st.phase)?'crosshair':'grab':''},
  key(e){const a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(a&&st.phase!=='pole'){const g=st.view==='world'?55:14;st.vx=a[0]*g;st.vy=a[1]*g;return true}if(e.key==='Enter'){if(st.phase==='grow')again();else if(st.phase==='ask')race();else if('place cases pole learn'.includes(st.phase))drop([clamp(at.lat,-80,80),at.lon]);return true}return false},
  enter(){Object.assign(st,{phase:'grow',t:0,n:1,view:'place',own:false,pin:null,now:null,h:0,did:{},done:false,touched:0,shelfT:-1,case:-1});st.seen.clear();sizes.fill(0);grown.fill(0);Object.assign(at,near2(N.places[0],4.6,56));k=1;G.sharpen(N.places[0]);G.U.close.value=1;fly(0);eye.cut(live);if(ctx.still)st.t=1.9},
  update,dispose(){G.dispose()}}
}
