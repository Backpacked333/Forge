import * as T from 'three';
import {surface} from '../engine/surfaces.js';
import {shotOf} from '../engine/camera.js';
import {makeStreet,places,lerp,clamp,ease} from './doorsset.js';
import {doors,cost,round,plates,money,pass,full,plate,stamp,open as unlocked} from '../sim/doors.js';

// Where to start. One street, three doors, and the part on the van's window sill.
// The sun lands only on what we would own behind each door. Drag along the street,
// lift a shutter, read the doorstep, leave the part on the step you would choose.
// No door is the right one. Costs and pass marks are in sim/doors.js.
const ids=['software','cells','hall'],stops={software:1.6,cells:25.6,hall:51.8},V3=(...a)=>new T.Vector3(...a),tau=Math.PI*2;
const words={
 software:{street:['Sell the thinking. They keep the machines.','Ours: one small computer. That is all the sun falls on.'],look:['It asks first: will a machinist trust the plan?','Press the things on the step, or the light inside.'],
  bell:['Small job shops pay first. They have more requests than programmers.','Later: makers with hundreds of machines.'],plates:['The cheapest honest test costs about $25,000.','Our estimate: 100 plans checked by a machinist, the ten hardest cut.'],
  board:['It works if 80 of 100 plans are approved unchanged.','Every box is empty, because nothing has been tested yet.'],tag:['The hard part: we never see the cut.','If shops send no results back, the learning stops.'],
  ours:['One shop saves about $105,000 a year and pays about $21,000.','Our estimate. Press again to go in.']},
 cells:{street:['Sell the machine that makes. It works their nights.','Ours: the cell, up to its fence and no more.'],look:['It asks first: will it run all night with nobody there?','Press the things on the step, or the light inside.'],
  bell:['Factories with no night shift pay first. They already have orders.','Later: medical and aircraft makers, where every part must be proven.'],plates:['The cheapest honest test costs about $300,000.','Our estimate: one used mill, one arm, one gauge.'],
  board:['It works if it calls for help twice or less in 30 nights.','No night is marked, because none has been run.'],tag:['The hard part: every building is different.','And each one needs its own safety sign-off.'],
  ours:['A cell costs about $800,000 to build and sells for $1.1 million.','Our estimate. Press again to go in.']},
 hall:{street:['Sell the part. Everything in between is ours.','Ours: the walls, the machines and every mistake.'],look:['Software earns one key. Cells earn the other.','Pull the door again to force it.'],
  forced:['Or pay to learn both at once: about $960,000.','One cell, and one mill to prove first parts. Our estimate.'],turned:['Both keys turn. The hall is open.','A trusted plan, and a cell that runs alone.'],
  bell:['Teams building robots pay first. They need a few parts, fast.','Later: aircraft and satellite makers.'],plates:['The cheapest honest test costs about $60,000.','Our estimate: 50 orders made by hand on rented mills.'],
  board:['It works if 45 of 50 orders leave on the promised day.','Nothing is ticked, because nothing has been made.'],tag:['The hard part: it takes the most money, and every mistake is ours.','An empty hall costs the same as a full one.'],
  ours:['One cell and a proving mill cost about $960,000.','Our estimate. Press again to go in.']}};
export async function make(ctx){
 const S=await makeStreet(ctx),{scene:sc,K,own,copy,keep,flat,canvas,wrap,chance,chalk}=S,D=ctx.sound,st={mode:'street',x:-7,v:0,near:'software',to:0,said:'',seen:{},pressed:'',sun:0,film:0,clock:0,all:0,bump:0,chose:null};
 const cam=ctx.eye.cam,keys=()=>{const k=ctx.store.keys||{};return {plan:!!(k.plan||k.software),alone:!!(k.alone||k.cells)}};
 // Shots -------------------------------------------------------------------
 const shots={all:innerWidth<innerHeight?shotOf([-36,2.3,17.5],[20,3.6,-2.5],42,{far:3200,near:.4,tall:0,under:true}):shotOf([-10,2.1,34],[25.5,5.4,-5],43,{far:3200,near:.4,tall:.3,under:true}),street:shotOf([-7,1.78,19],[-7,2.95,0],36,{far:3200,near:.12,tall:.55,under:true})};
 // Close enough to look in, with the doorstep kept clear of the words.
 for(const [k,dx,z,y] of [['software',.75,9.8,.86],['cells',.6,13.6,1.28],['hall',-.6,12.2,1.15]]){const x=places[k].door[0]+dx;shots[k]=shotOf([x-.4,1.72,z],[x,y,-1.5],36,{far:3200,near:.1,tall:.62,shift:[.02,0]})}
 shots.locks=shotOf([55.5,1.42,3.05],[55.98,1.05,-.1],36,{far:3200,near:.1,tall:.5,shift:[.02,0]});
 // The doorstep --------------------------------------------------------------
 const spots=[],spot=(door,kind,at,size,shot)=>{const b=new T.Box3().setFromCenterAndSize(at,size);spots.push({door,kind,box:b,at,shot});return b};
 const step={},ghosts=[];
 const card=(title,big,small)=>canvas(640,440,(g,w,h)=>{g.fillStyle='#eee7d4';g.fillRect(0,0,w,h);g.fillStyle='#8a2a1c';g.font='800 58px Manrope,Arial';g.fillText(title,36,82);g.fillStyle='#1d2023';g.font='800 82px Manrope,Arial';const y=wrap(g,big,36,182,w-60,84);g.font='600 42px Manrope,Arial';g.fillStyle='#4a4d50';wrap(g,small,36,Math.max(y+4,340),w-60,50);g.fillStyle='#0001';for(let i=0;i<80;i++)g.fillRect(chance(i,1)*w,chance(i,2)*h,chance(i,3)*60,2)});
 const chalkBoard=q=>canvas(640,900,(g,w,h)=>{const p=pass[q.id];g.fillStyle='#17191a';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){g.strokeStyle=`rgba(210,215,215,${.02+chance(i,1)*.05})`;g.lineWidth=20+chance(i,2)*50;g.beginPath();g.moveTo(chance(i,3)*w,chance(i,4)*h);g.lineTo(chance(i,5)*w,chance(i,6)*h);g.stroke()}
  g.fillStyle='#ece9df';g.strokeStyle='#ece9df';g.textAlign='center';g.font=`700 66px ${chalk}`;g.fillText('It works if',w/2,92);g.font=`700 60px ${chalk}`;const big={software:'80 of 100 plans pass unchanged',cells:'it calls twice or less in 30 nights',hall:'45 of 50 orders go on the day'}[q.id];wrap(g,big,w/2,180,w-60,70);
  const cols={software:10,cells:6,hall:10}[q.id],rows=p.of/cols,s=Math.min(500/cols,470/rows),x0=w/2-cols*s/2,y0=330;g.lineWidth=4;for(let i=0;i<p.of;i++){const x=x0+(i%cols)*s,y=y0+(i/cols|0)*s,j=k=>(chance(i,k)-.5)*4;g.globalAlpha=.6+chance(i,9)*.4;g.beginPath();if(q.id==='cells'){const r=s*.34,cx=x+s/2+j(1),cy=y+s/2+j(2);g.arc(cx,cy,r,-1.25,1.25+Math.PI*.0);g.arc(cx-r*.55,cy,r*1.02,.95,-.95,true);g.closePath()}else{g.moveTo(x+s*.14+j(1),y+s*.14+j(2));g.lineTo(x+s*.86+j(3),y+s*.14+j(4));g.lineTo(x+s*.86+j(5),y+s*.86+j(6));g.lineTo(x+s*.14+j(7),y+s*.86+j(8));g.closePath()}g.stroke()}g.globalAlpha=1;
  // A line under the last box that has to be ticked.
  if(q.id!=='cells'){const r=p.need/cols,y=y0+Math.floor(r)*s,x=x0+(p.need%cols)*s;g.strokeStyle='#e8b04a';g.lineWidth=7;g.beginPath();if(p.need%cols){g.moveTo(x0-14,y+s+3);g.lineTo(x,y+s+3);g.lineTo(x,y);g.lineTo(x0+cols*s+14,y)}else{g.moveTo(x0-14,y);g.lineTo(x0+cols*s+14,y)}g.stroke()}
  g.fillStyle='#e8b04a';g.font=`700 46px ${chalk}`;g.fillText('none done yet',w/2,h-28)});
 const total=ids.reduce((a,k)=>a+plates(k),0),extra=full.hall/plate,stack=K.plate.clone(true),mesh=(()=>{let m;stack.traverse(o=>{if(o.isMesh)m=o});return m})(),heap=new T.InstancedMesh(mesh.geometry,surface('alu',{rough:.38}),total+extra);heap.castShadow=heap.receiveShadow=true;heap.frustumCulled=false;sc.add(heap);const m4=new T.Matrix4(),qa=new T.Quaternion(),one=V3(1,1,1),up=V3(0,1,0),laid=[];
 const lay=(i,x,y,z,seed)=>{qa.setFromAxisAngle(up,(chance(seed,1)-.5)*.13);laid[i]=[x+(chance(seed,2)-.5)*.014,y,z+(chance(seed,3)-.5)*.014];heap.setMatrixAt(i,m4.compose(V3(...laid[i]),qa,one))};
 {let n=0;for(const q of doors){const k=q.id,p=places[k],s=step[k]={},c=plates(k);
  // Who rings the bell: the first customer, and the one we want in the end.
  const bell=copy('bell');bell.position.set(...p.bell);bell.scale.setScalar(1.5);keep(bell);for(const [i,t] of [q.first,q.last].entries()){const f=flat(card(i?'LATER':'FIRST',t[0],''),.145,.1,{roughness:.6});f.scale.setScalar(1.5);f.position.set(p.bell[0]-.0525,p.bell[1]+(i?-.1125:.1125),p.bell[2]+.0405);sc.add(f)}
  spot(k,'bell',V3(p.bell[0],p.bell[1],p.bell[2]+.05),V3(.6,.8,.3),shotOf([p.bell[0]+.12,p.bell[1]+.04,p.bell[2]+1.35],[p.bell[0]-.02,p.bell[1]-.09,p.bell[2]],33,{far:3200,tall:.4,shift:[.02,.06]}));
  // What it costs to find out: one plate for each $5,000.
  const pal=copy('crate');pal.scale.set(.75,.18,.72);pal.position.set(p.plates[0],0,p.plates[1]);keep(pal);for(let i=0;i<c;i++)lay(n++,p.plates[0],.069+i*.0156,p.plates[1],n);
  const h=.069+c*.0156,tag=flat(canvas(560,360,(g,w,hh)=>{g.fillStyle='#d9b98a';g.fillRect(0,0,w,hh);g.fillStyle='#1d1a16';g.textAlign='center';g.font=`800 ${cost(k)<1e5?118:100}px Manrope,Arial`;g.fillText(money(round(cost(k))),w/2,160);g.font='600 50px Manrope,Arial';g.fillText('to find out',w/2,240);g.fillText('our estimate',w/2,304);g.fillStyle='#0002';for(let i=0;i<60;i++)g.fillRect(chance(i,1)*w,chance(i,2)*hh,30,2)}),.21,.135);tag.position.set(p.plates[0]+.02,.075,p.plates[1]+.158);tag.rotation.set(-.1,.05,.03);sc.add(tag);
  spot(k,'plates',V3(p.plates[0],h/2,p.plates[1]),V3(.62,h+.3,.5),shotOf([p.plates[0]+.3,.5+h*.6,p.plates[1]+.95+h*1.45],[p.plates[0]-.13-h*.13,h*.45-.03,p.plates[1]],33,{far:3200,tall:.4,shift:[.02,.07]}));
  // What would prove it.
  const board=copy('board');board.position.set(p.board[0],0,p.board[1]);board.rotation.y=-.12;const face=flat(chalkBoard(q),.655,.92,{roughness:.92});face.position.set(0,.635,.1945);face.rotation.x=-16*Math.PI/180;const lean=new T.Group();lean.position.copy(board.position);lean.rotation.copy(board.rotation);lean.add(face);sc.add(lean);keep(board);
  spot(k,'board',V3(p.board[0],.62,p.board[1]+.1),V3(.95,1.3,.7),shotOf([p.board[0]-.12,1.1,p.board[1]+(innerWidth<innerHeight?2.45:2.05)],[p.board[0]-(innerWidth<innerHeight?.02:.14),innerWidth<innerHeight?.36:.56,p.board[1]+.1],33,{far:3200,tall:.35,shift:[.02,.05]}));
  // What is hard, on a red tag, the way a shop marks trouble.
  const t=new T.Group(),red=flat(canvas(420,640,(g,w,hh)=>{g.clearRect(0,0,w,hh);g.fillStyle='#b3241a';g.beginPath();g.moveTo(70,0);g.lineTo(w-70,0);g.lineTo(w,90);g.lineTo(w,hh);g.lineTo(0,hh);g.lineTo(0,90);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(w/2,52,20,0,7);g.fill();g.globalCompositeOperation='source-over';g.fillStyle='#f6ead9';g.font='800 62px Manrope,Arial';g.fillText('HARD',38,170);g.fillRect(38,192,w-76,5);g.font='700 54px Manrope,Arial';wrap(g,q.hard[0],38,268,w-66,62);g.fillStyle='#0002';for(let i=0;i<90;i++)g.fillRect(chance(i,1)*w,90+chance(i,2)*hh,chance(i,3)*50,2)}),.19,.29,{transparent:true,alphaTest:.5,side:T.DoubleSide,roughness:.7});red.position.y=-.245;red.castShadow=true;const cord=new T.Mesh(new T.CylinderGeometry(.0018,.0018,.13,5),surface('white'));cord.position.y=-.06;const nail=new T.Mesh(new T.CylinderGeometry(.005,.005,.05,8).rotateX(Math.PI/2),surface('steel'));t.add(red,cord,nail);t.position.set(...p.tag);t.position.z+=.02;sc.add(t);s.tag=t;
  spot(k,'tag',V3(p.tag[0],p.tag[1]-.22,.06),V3(.45,.7,.3),shotOf([p.tag[0]-.2,p.tag[1]-.08,1.42],[p.tag[0]-.08,p.tag[1]-.27,0],33,{far:3200,tall:.4,shift:[.02,.06]}));
  // An upturned box, for the part.
  const crate=copy('crate');crate.position.set(p.crate[0],0,p.crate[1]);crate.rotation.y=.14;keep(crate);s.crate=V3(p.crate[0],.392,p.crate[1]);shots['on'+k]=shotOf([p.crate[0]+.2,.51,p.crate[1]+.6],[p.crate[0]-.085,.452,p.crate[1]],36,{far:3200,near:.04,tall:.5,shift:[.02,.03]});spot(k,'crate',V3(p.crate[0],.28,p.crate[1]),V3(.9,.75,.7),null);
  spot(k,'door',V3(p.door[0],p.door[2]/2,-.1),V3(p.door[1]-.3,p.door[2],.3),null)}
  for(let i=0;i<extra;i++)laid[total+i]=null}
 const hideExtra=()=>{for(let i=0;i<extra;i++)heap.setMatrixAt(total+i,m4.makeScale(0,0,0));heap.instanceMatrix.needsUpdate=true};hideExtra();
 // The hall is locked: two chains, two brass padlocks -------------------------
 const eyes=[V3(52.05,1.5,.2),V3(59.95,1.5,.2)],mid=[V3(55.86,1.12,-.05),V3(56.14,1.12,-.05)],N=34,seg=.108,lz=1.75;
 for(const e of eyes){const o=copy('eyebolt');o.scale.setScalar(1.9);o.position.set(e.x,e.y,.155);keep(o)}const hasp=copy('eyebolt');hasp.scale.setScalar(2.1);hasp.position.set(0,1.17,.045);S.leaves.hall.mesh.add(hasp);
 const linkM=(()=>{let m;K.link.traverse(o=>{if(o.isMesh)m=o});return m})(),links=new T.InstancedMesh(linkM.geometry,surface('steel'),N*2);links.castShadow=true;links.frustumCulled=false;sc.add(links);
 const ropes=eyes.map((e,r)=>{const p=[],a=e,b=mid[r];for(let i=0;i<=N;i++){const t=i/N;p.push({p:V3(lerp(a.x,b.x,t),lerp(a.y,b.y,t)-Math.sin(t*Math.PI)*.35,lerp(a.z,b.z,t)+.02),o:V3()})}for(const q of p)q.o.copy(q.p);return {p,held:true}});
 const engrave=t=>flat(canvas(256,256,g=>{g.clearRect(0,0,256,256);g.fillStyle='#2a1c08';g.font='800 62px Manrope,Arial';g.textAlign='center';g.fillText(t,128,140)}),.057,.057,{transparent:true,depthWrite:false,metalness:.6,roughness:.5}),locks=['PLAN','ALONE'].map((t,i)=>{const g=new T.Group(),body=copy('padlock'),sh=copy('shackle'),e=engrave(t);e.position.set(0,-.021,.0142);body.add(e);g.add(body,sh);g.scale.setScalar(3.3);sc.add(g);return {g,sh,open:0,want:0,p:mid[i].clone(),v:V3(),free:false,name:i?'alone':'plan'}});
 spot('hall','chain',V3(56,1.05,0),V3(1.6,.8,.5),null);
 const xa=V3(),xb=V3(),qb=new T.Quaternion(),zAxis=V3(0,1,0);let chainAwake=2;
 function chain(dt){
  if(chainAwake<=0)return;chainAwake-=dt;const sub=4,h=dt/sub,jolt=S.leaves.hall.mesh.position.y;
  for(let k=0;k<sub;k++)for(const [r,R] of ropes.entries()){const P=R.p;for(let i=1;i<=N;i++){const q=P[i],vx=(q.p.x-q.o.x)*.992,vy=(q.p.y-q.o.y)*.992,vz=(q.p.z-q.o.z)*.985;q.o.copy(q.p);q.p.x+=vx;q.p.y+=vy-9.8*h*h;q.p.z+=vz;if(q.p.y<.02){q.p.y=.02;q.o.x=q.p.x-(q.p.x-q.o.x)*.4;q.o.z=q.p.z-(q.p.z-q.o.z)*.4}}
   for(let it=0;it<14;it++){P[0].p.copy(eyes[r]);if(R.held){P[N].p.copy(mid[r]);P[N].p.y+=jolt}for(let i=0;i<N;i++){const a=P[i].p,b=P[i+1].p;xa.copy(b).sub(a);const l=xa.length(),e=(l-seg)/l,wa=i?0.5:0,wb=(i+1===N&&R.held)?0:i?.5:1;if(l<seg*.7&&P[i].p.y<.05)continue;a.addScaledVector(xa,e*wa);b.addScaledVector(xa,-e*(wb))}}}
  for(const [r,R] of ropes.entries())for(let i=0;i<N;i++){const a=R.p[i].p,b=R.p[i+1].p;xa.copy(b).sub(a);const l=xa.length();xa.divideScalar(l||1);qb.setFromUnitVectors(zAxis,xa);qa.setFromAxisAngle(zAxis,(i%2)*Math.PI/2+.35);qb.multiply(qa);xb.copy(a).add(b).multiplyScalar(.5);links.setMatrixAt(r*N+i,m4.compose(xb,qb,one.clone().setScalar(lz)))}links.instanceMatrix.needsUpdate=true;S.sun.shadow.needsUpdate=true;
  for(const [i,L] of locks.entries()){L.open+=(L.want-L.open)*Math.min(1,dt*7);L.sh.position.y=L.open*.012;L.sh.rotation.y=L.open*1.35;
   if(L.free){L.v.y-=9.8*dt;L.p.addScaledVector(L.v,dt);if(L.p.y<.1){L.p.y=.1;if(L.v.y<-.8){D.play(i?'metal2':'metal1',{gain:.25,rate:1.1});D.hit([[840,.3,.5],[1930,.2,.3]],{gain:.2,snap:.5})}L.v.multiplyScalar(-.24)}L.g.position.copy(L.p);L.g.rotation.x=lerp(L.g.rotation.x,-1.45,Math.min(1,dt*(L.p.y<.16?9:2)))}
   else{L.g.position.copy(L.p);L.g.position.y+=jolt;L.g.rotation.set(0,0,(i?-.22:.22)+Math.sin(st.clock*21)*.12*Math.min(1,st.bang||0))}}
 }
 const release=i=>{ropes[i].held=false;chainAwake=5;locks[i].free=true;locks[i].v.set((i?.5:-.5),.3,1.1);D.play('metal1',{gain:.3,rate:.8});D.hit([[520,.4,.5],[1240,.3,.4],[2410,.2,.3]],{gain:.2,snap:.8})};
 // The van's window, and the part on its sill --------------------------------
 const van=new T.Group(),inside=copy('van');inside.traverse(o=>{if(o.isMesh){o.castShadow=false;S.hidden.push(o)}});van.add(inside);sc.add(van);
 const part=new T.Mesh(S.part.geometry,surface('machined',{markScale:.1}));part.castShadow=part.receiveShadow=true;sc.add(part);
 const vanShade=new T.Mesh(new T.BoxGeometry(5.2,2.1,1.5),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));vanShade.castShadow=true;sc.add(vanShade);S.hidden.push(vanShade);
 const lay2=()=>ctx.small||innerWidth<innerHeight?{x:.02,y:.245}:{x:.215,y:.205},sill=V3(),sillTurn=.5,carry={on:false,at:V3(),want:V3(),fly:0,from:V3(),to:V3(),turn:0};
 const rest=out=>out.set(van.position.x,van.position.y-.2745,van.position.z-.742);
 // Beads of rain on the window's upper seal, shaken loose as the van moves.
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.03,transmission:0,metalness:0,transparent:true,opacity:.45,envMapIntensity:2}),46);beads.frustumCulled=false;for(let i=0;i<46;i++){const r=.0018+chance(i,4)*.0034;beads.setMatrixAt(i,m4.compose(V3((chance(i,1)-.5)*1.5,-.304+chance(i,2)*.004+(i%3?0:.0),-.79+chance(i,3)*.028),qa.identity(),V3(r*1.2,r*.62,r*1.2)))}van.add(beads);S.hidden.push(beads);
 S.settle();sc.traverse(o=>{if(o.isMesh&&o.material.map?.isCanvasTexture&&!o.castShadow)S.hidden.push(o)});S.hidden.push(S.pc,S.ours,S.panes,...ids.map(k=>step[k].tag));
 // Sound -------------------------------------------------------------------
 const engine=D.loop('truck',{gain:0,rate:.7}),wind=D.hiss({freq:420,q:.4,gain:.02}),air=D.loop('air',{gain:.03}),roll=D.loop('belt',{gain:0,rate:.6}),blade=D.hiss({freq:240,q:1.2,gain:.0}),hum=D.loop('plantL',{gain:0}),tv=D.loop('far2',{gain:0});let dripAt=1,lastDrip=0;
 const say=(k,kind)=>{const w=words[k][kind];ctx.say(w[0],w[1])};
 // Moving about -------------------------------------------------------------
 const nearest=x=>ids.reduce((a,k)=>Math.abs(stops[k]-x)<Math.abs(stops[a]-x)?k:a,'software');
 function toStreet(k=st.near,quick){st.mode='street';st.pressed='';st.near=k;st.to=stops[k];ctx.eye.limit({x:.07,y:.035,zoom:.22});pose();ctx.eye.go(shots.street,quick?0:1.7);st.said='';}
 function slideTo(k){if(st.mode!=='street')toStreet(k);st.near=k;st.to=stops[k];st.held=false}
 function lookIn(k){if(st.mode==='door'&&st.near===k&&!st.pressed)return;st.mode='door';st.near=k;st.x=st.to=stops[k];st.pressed='';st.t=0;ctx.eye.limit({x:.28,y:.12,zoom:.35});ctx.eye.go(k==='hall'&&!st.open&&!unlocked(keys())?shots.locks:shots[k],ctx.still?0:2.1);st.seen[k]=1;
  if(k==='hall'&&!st.open){if(unlocked(keys()))unlock();else rattle()}else{lift(k,1);say(k,'look')}}
 function lift(k,to){const l=S.leaves[k];if(to>.5&&l.want<.5){D.play('release1',{gain:.25,rate:.7});D.hit([[120,.2,1],[310,.12,.5]],{gain:.2,snap:.6})}l.want=to}
 function rattle(){st.bang=1;chainAwake=3;S.leaves.hall.want=.05;S.leaves.hall.speed=.6;D.play('metal3',{gain:.35,rate:.7});D.play('metal1',{gain:.3,rate:.9,delay:.18});D.hit([[88,.35,1],[176,.2,.6],[410,.2,.4]],{gain:.34,snap:1});setTimeout(()=>{S.leaves.hall.want=.018},260);say('hall','look')}
 function unlock(){st.pressed='';st.open=true;st.t=0;locks[0].want=1;chainAwake=9;D.play('lock1',{gain:.4});say('hall','turned');const go=[[.7,()=>release(0)],[1.3,()=>{locks[1].want=1;D.play('lock2',{gain:.4})}],[2,()=>release(1)],[2.7,()=>{lift('hall',1);if(st.mode==='door')ctx.eye.go(shots.hall,ctx.still?0:2.4)}]];st.cues=go.map(([t,f])=>[st.clock+t,f])}
 function force(){if(st.open)return;st.pressed='';st.open=st.forced=true;st.t=0;st.bang=2;chainAwake=9;S.leaves.hall.want=.09;S.leaves.hall.speed=1.4;D.play('burst1',{gain:.4,rate:.7});D.play('metal2',{gain:.4,rate:.6});D.hit([[70,.5,1],[190,.3,.6],[640,.4,.4]],{gain:.36,snap:1.3});say('hall','forced');ctx.eye.go(shots.hall,ctx.still?0:1.5);st.cues=[[st.clock+.25,()=>release(0)],[st.clock+.45,()=>release(1)],[st.clock+1,()=>lift('hall',1)]];st.pay=st.clock+.6}
 // Four stacks of forty-eight plates: what it costs to learn both at once.
 const base=[50.15,50.62,51.09,51.56];function pay(dt){if(!st.pay)return;const t=st.clock-st.pay;if(t<0)return;let busy=false;for(let i=0;i<extra;i++){if(st.done0?.[i])continue;const s=i%4,n=i>>2,land=.35+n*.034+s*.05,y=.004+n*.0156,x=base[s],z=2.35+(s%2)*.05;if(t<land-.4)break;const fall=Math.max(0,land-t),h=y+4.9*fall*(fall+1.2);qa.setFromAxisAngle(up,(chance(i,1)-.5)*.13);heap.setMatrixAt(total+i,m4.compose(V3(x+(chance(i,2)-.5)*.016,h,z+(chance(i,3)-.5)*.016),qa,one));busy=true;if(fall<=0){(st.done0??=[])[i]=1;if(i%5===0)D.hit([[900+n*22,.12,.5],[2300+chance(i,4)*900,.16,.35],[150,.06,.6]],{gain:.09,pan:-.4,snap:.8})}}if(busy){heap.instanceMatrix.needsUpdate=true;S.sun.shadow.needsUpdate=true}else st.pay=0}
 function read(k,kind){
  if(kind==='crate')return choose(k);
  if(kind==='chain'||kind==='door'){if(k==='hall'&&!st.open){if(st.mode!=='door'||st.near!==k)return lookIn(k);return force()}if(st.mode!=='door')return lookIn(k);if(st.pressed==='ours'){return ctx.go(k)}st.pressed='ours';if(ctx.eye.shot!==shots[k])ctx.eye.go(shots[k],ctx.still?0:1.4);return say(k,'ours')}
  const s=spots.find(q=>q.door===k&&q.kind===kind);st.mode='door';st.near=k;st.x=st.to=stops[k];st.pressed=kind;st.t=0;ctx.eye.limit({x:.35,y:.2,zoom:.35});ctx.eye.go(s.shot,ctx.still?0:1.5);say(k,kind);D.hit(kind==='bell'?[[1244,1.1,.6],[2490,.7,.3],[3730,.4,.15]]:kind==='plates'?[[880,.3,.6],[2210,.2,.4]]:[[420,.08,.8],[900,.05,.4]],{gain:.14,snap:.3});if(kind==='tag')step[k].swing=1}
 // Leaving the part on a step --------------------------------------------------
 function choose(k){
  if(st.chose===k&&!carry.fly){ctx.say(stamp(k),'No answer is wrong. Choosing is the founding team\'s first job.');return}
  carry.on=false;carry.from.copy(part.position);if(st.mode==='door'&&!st.chose)carry.from.copy(cam.position).add(V3(.22,-.24,-.6).applyQuaternion(cam.quaternion));carry.to.copy(step[k].crate).add(V3(0,.0085,0));carry.fly=.0001;carry.turn=part.rotation.y;st.chose=k;st.landed=false;const back=st.mode==='street';st.mode='door';st.near=k;st.x=st.to=back?st.x:stops[k];st.pressed='crate';st.play=null;ctx.eye.limit({x:.4,y:.12,zoom:.35});ctx.eye.go(shots['on'+k],ctx.still?0:2.2);if(S.leaves[k].want<.5&&(k!=='hall'||st.open))lift(k,1);D.hit([[300,.06,.5]],{gain:.06})}
 function landed(){st.landed=true;const k=st.chose;D.thud({gain:.32});D.ring({gain:.05});ctx.store.door=k;ctx.stamp(stamp(k));ctx.say(stamp(k),'No answer is wrong. Choosing is the founding team\'s first job.');ctx.done();S.sun.shadow.needsUpdate=true}
 const hand=p=>{const r=p.ray.ray;return carry.want.copy(r.origin).addScaledVector(r.direction,.78/Math.max(.3,-r.direction.dot(xa.set(0,0,1))))};
 const hit=p=>{let best=null,far=1e9;for(const s of spots){if(st.mode==='door'&&s.door!==st.near)continue;const q=p.ray.ray.intersectBox(s.box,xb);if(q){const d=q.distanceTo(p.ray.ray.origin)-(s.kind==='door'?-1.5:0);if(d<far){far=d;best=s}}}return best};
 const onPart=p=>{if(st.chose||st.mode!=='street')return false;xa.copy(part.position).project(cam);const r=ctx.small?74:92;return Math.hypot((xa.x*.5+.5)*innerWidth-p.px,(.5-xa.y*.5)*innerHeight-p.py)<r};
 function pose(){const b=ctx.still?0:st.bump;shots.street.eye.set(st.x,1.78+b,19);shots.street.at.set(st.x,2.95+b*.6,0)}
 // Hands off, it drives the street by itself -----------------------------------
 const script=()=>{const a=[];for(const k of ids)a.push([.2,()=>slideTo(k)],[4.2,()=>lookIn(k)],[k==='hall'?5:5.4,()=>read(k,'plates')],[4.2,()=>read(k,'board')],[4.4,()=>read(k,'tag')],[4.2,()=>toStreet(k)]);a.push([.4,()=>slideTo('cells')],[3,()=>{ctx.eye.go(shots.all,ctx.still?0:5);st.mode='all';ask()}],[6,()=>{ctx.say("We haven't chosen. That is the founding team's first job.",'Drag the part to a doorstep to say what you would do.');ctx.done()}]);return a};
 const ask=()=>ctx.say('Which door would you open first?','Drag the part from the sill to a doorstep.');
 const G={scene:sc,shots,start:'all',limits:{x:.07,y:.035,zoom:.22},st,S,places,
  look:()=>({exposure:(.6+.16*st.close)*lerp(.5,1,st.fade),aperture:st.mode==='street'?.0011+Math.min(.007,Math.abs(st.v)*.0011):st.pressed==='crate'?.009:st.pressed&&st.pressed!=='ours'?.012:.0025,maxBlur:.009,bloom:.045,vignette:.34,contrast:1.1,saturation:1.1,occlusion:.3,fog:.0001,fogColor:[.42,.46,.5]}),
  hero:()=>part.position,
  back:{how:'All three use the same loop you just did: read, hold, cut, check, repeat. What changes is who owns the machines and who sees the result. Each has one test that says whether it works, set before we start.',
   hard:"Software is cheap to start but blind if results don't come back. Cells see every cut but every building is different. A factory teaches the most, costs the most and has to be kept full.",
   worth:'They can lead to each other. A trusted plan earns a place for a cell, a cell that runs all night can fill a factory, and a factory that works can be copied. All figures here are our own estimates.'},
  controls:[...ids.flatMap((k,i)=>[{id:'go'+i,type:'button',label:`Drive to the ${['software','cells','factory'][i]} door`,run(){slideTo(k);say(k,'street')}},{id:'lift'+i,type:'button',label:`Look in the ${['software','cells','factory'][i]} door`,run:()=>lookIn(k)},{id:'put'+i,type:'button',label:`Leave the part at the ${['software','cells','factory'][i]} door`,run:()=>choose(k)}]),
   ...[['bell','Read who pays'],['plates','Read what the test costs'],['board','Read what proves it'],['tag','Read what is hard']].map(([kind,label])=>({id:kind,type:'button',label:label+' at this door',run:()=>read(st.near,kind)})),{id:'force',type:'button',label:'Force the hall door',run(){lookIn('hall');if(!st.open)force()}},{id:'in',type:'button',label:'Go in through this door',run:()=>ctx.go(st.near)}],
  enter(o={}){const from=ids.includes(o.from)?o.from:null;st.clock=0;st.fade=ctx.still?1:0;st.sun=ctx.still?1:0;S.light=st.sun;st.seen=from?{[from]:1}:{};st.cues=[];st.chose=null;if(ctx.store.door){st.chose=ctx.store.door;part.position.copy(step[st.chose].crate).add(V3(0,.0085,0));carry.to.copy(part.position);st.landed=true}
   if(from){st.x=st.to=stops[from];st.near=from;st.mode='street';st.sun=1;S.leaves[from].open=S.leaves[from].want=1;S.leaves[from].mesh.position.y=S.leaves[from].height;pose();ctx.eye.limit({x:.07,y:.035,zoom:.22});ctx.eye.cut(shots.street);const n=(keys().plan?1:0)+(keys().alone?1:0);st.news=n&&n!==st.known?1.4:0;st.known=n;if(!st.news)ask()}
   else{st.mode='all';st.x=-7;st.to=stops.software;st.near='software';ctx.eye.limit({x:.1,y:.05,zoom:.2});ctx.eye.cut(shots.all);ctx.say('Three ways to start. The sun falls on what we would own.','')}
   if(unlocked(keys())&&from==='hall'){st.open=true;S.leaves.hall.open=S.leaves.hall.want=1;ropes.forEach(r=>r.held=false);locks.forEach(l=>{l.free=true;l.want=1})}S.sun.shadow.needsUpdate=true},
  // For pictures and tests.
  slideTo,lookIn,read,choose,force,unlock,toStreet,skip(){st.sun=1;st.fade=1},
  grab(p){
   if(st.mode==='all'){return {up:q=>{if(q.tap||true)toStreet(st.near)}}}
   if(onPart(p)&&!carry.fly){carry.on=true;hand(p);D.hit([[760,.05,.5],[1500,.04,.3]],{gain:.08});ctx.hint('Leave it on the box in front of a door.');
    return {move:q=>hand(q),up:q=>{carry.on=false;carry.back=.5;let best=null,far=ctx.small?150:190;for(const k of ids){xa.copy(step[k].crate).project(cam);const d=Math.hypot((xa.x*.5+.5)*innerWidth-q.px,(.5-xa.y*.5)*innerHeight-q.py);if(xa.z<1&&d<far){far=d;best=k}}const s=hit(q);if(!best&&s)best=s.door;if(best&&!q.tap)choose(best);else ctx.hint(q.tap?'Drag the part to a doorstep.':'')}}}
   if(st.mode==='street'){const s=hit(p),k=s&&(s.kind==='door'||s.kind==='chain')?s.door:null;let kind='',x0=st.x,pull=0;const per=()=>19*2*Math.tan(cam.fov*Math.PI/360)*cam.aspect/innerWidth*(ctx.eye.now.eye.distanceTo(ctx.eye.now.at)/19);
    return {move:q=>{const dx=q.px-q.sx,dy=q.py-q.sy;if(!kind&&Math.hypot(dx,dy)>7)kind=k&&-dy>Math.abs(dx)*1.1?'lift':'slide';
      if(kind==='lift'){pull=clamp(-dy/(innerHeight*.35),0,1);const l=S.leaves[k];l.want=k==='hall'&&!st.open?Math.min(.05,pull*.2):Math.max(l.want,pull)}else if(kind==='slide'){st.held=true;const X=clamp(x0-dx*per(),-6,58);st.v=lerp(st.v,(X-st.x)*14,.4);st.x=X}},
     up:q=>{st.held=false;if(kind==='lift'){if(pull>.12)lookIn(k);else S.leaves[k].want=st.seen[k]?1:0}else if(kind==='slide'){const n=nearest(st.x+st.v*.38);st.near=n;st.to=stops[n]}else if(q.tap&&s)s.kind==='door'||s.kind==='chain'?lookIn(s.door):read(s.door,s.kind)}}}
   return null},
  press(p){if(st.mode==='door'){const s=hit(p);if(s)read(s.door,s.kind);else if(st.pressed&&st.pressed!=='ours'){st.pressed='';ctx.eye.go(shots[st.near],ctx.still?0:1.4)}else toStreet(st.near)}},
  hover(p){if(st.mode==='all')return 'pointer';if(onPart(p))return 'grab';const s=hit(p);return s?'pointer':st.mode==='street'?'ew-resize':''},
  key(e){const i=ids.indexOf(st.near),k=e.key;if(k==='ArrowRight'&&i<2){slideTo(ids[i+1]);return true}if(k==='ArrowLeft'&&i>0){slideTo(ids[i-1]);return true}if(k==='ArrowUp'){lookIn(st.near);return true}if(k==='ArrowDown'||k==='Escape'){if(st.mode==='door'){toStreet(st.near);return true}return false}if(k==='Enter'){read(st.near,'door');return true}return false},
  focus:c=>st.mode==='street'?(st.chose?17:lerp(1.35,.82,Math.min(1,Math.abs(st.v)*.5))):st.pressed==='crate'&&!carry.fly&&!ctx.eye.moving?c.position.distanceTo(part.position):c.position.distanceTo(ctx.eye.now.at),
  update(dt){
   st.close=lerp(st.close||0,st.mode==='door'&&st.pressed&&st.pressed!=='ours'?1:0,Math.min(1,dt*1.6));st.clock+=dt;st.fade=Math.min(1,st.fade+dt*1.4);const t=st.clock;st.t=(st.t||0)+dt;
   // The clouds part once, at the start.
   if(st.mode!=='all'||t>1.1)st.sun=Math.min(1,st.sun+dt*.55);S.light=ease(st.sun);if(st.mode==='all'&&!st.film&&t>6.2&&!st.arrived){st.arrived=true;if(!ctx.film)toStreet('software')}
   for(const c of (st.cues||[]).filter(c=>c[0]<=t)){st.cues.splice(st.cues.indexOf(c),1);c[1]()}
   if(st.news){st.news-=dt;if(st.news<=0){st.news=0;const both=unlocked(keys());ctx.say(both?'Both keys. Drive to the hall.':'One key earned. The other lock still holds.','');slideTo('hall');st.visit=both}}
   if(st.visit&&Math.abs(st.x-stops.hall)<.05){st.visit=false;lookIn('hall')}
   // The van rolls, leans into its springs and settles at a door.
   if(st.mode==='street'&&!st.held){const d=st.to-st.x,a=clamp(d*3.2-st.v*2.9,-7,7);if(ctx.still){st.x=st.to;st.v=0}else{st.v=clamp(st.v+a*dt,-11,11);st.x+=st.v*dt}}else if(st.held)st.v*=Math.exp(-dt*5);
   st.bump=(Math.sin(t*23+st.x*2.2)*.0022+Math.sin(st.x*1.7)*.005)*Math.min(1,Math.abs(st.v)*.4)+Math.sin(t*41)*.0005;pose();
   if(st.mode==='street'){const k=nearest(st.x);if(Math.abs(st.v)<.35&&Math.abs(st.x-stops[k])<.6&&Math.abs(st.to-stops[k])<.01&&st.said!==k&&!carry.fly&&!ctx.eye.moving&&!st.news){st.said=k;st.near=k;if(!st.chose)say(k,'street')}}
   S.aim(st.mode==='all'?28:st.mode==='door'?stops[st.near]:st.x);if(st.mode==='all'){const c=S.sun.shadow.camera;if(c.right!==52){c.left=-52;c.right=52;c.updateProjectionMatrix();S.sun.shadow.needsUpdate=true}}else if(S.sun.shadow.camera.right!==29&&!ctx.eye.moving){const c=S.sun.shadow.camera;c.left=-29;c.right=29;c.updateProjectionMatrix();S.sun.shadow.needsUpdate=true}
   if(Math.abs(st.v)>.02||carry.on||carry.fly)S.sun.shadow.needsUpdate=true;vanShade.position.set(st.x-.6,1.35,17.6);
   // The window frame belongs to the van; it stays behind when we walk to a door.
   const L=lay2(),w=st.mode==='all'&&!ctx.eye.moving?-1:1;van.visible=w>0&&(st.mode==='street'||ctx.eye.moving);if(st.mode==='street'&&!ctx.eye.moving)van.position.set(cam.position.x+L.x,cam.position.y+L.y-.0,cam.position.z);else van.position.set(st.x+L.x,1.78+L.y,19+(innerWidth<innerHeight?(ctx.eye.shot===shots.street?cam.position.z-19:9):0));
   rest(sill);
   if(carry.fly){carry.fly=Math.min(1,carry.fly+dt/(ctx.still?.01:1.05));const e=ease(carry.fly),d=carry.from.distanceTo(carry.to);part.position.lerpVectors(carry.from,carry.to,e);part.position.y+=Math.sin(e*Math.PI)*Math.min(1.6,d*.11);part.rotation.set(Math.sin(e*Math.PI)*.5,lerp(carry.turn,.4+tau,e),Math.sin(e*tau)*.2);if(carry.fly>=1){carry.fly=0;landed()}}
   else if(carry.on){part.position.lerp(carry.want,1-Math.exp(-dt*14));part.rotation.x=lerp(part.rotation.x,.5,dt*5);part.rotation.y+=dt*.4}
   else if(!st.chose){if(carry.back>0){carry.back-=dt;part.position.lerp(sill,1-Math.exp(-dt*12))}else part.position.copy(sill);part.rotation.set(lerp(part.rotation.x,0,Math.min(1,dt*8)),sillTurn,0);part.visible=van.visible}
   if(st.chose||carry.on||carry.fly)part.visible=true;
   st.bang=Math.max(0,(st.bang||0)-dt*1.6);chain(Math.min(dt,.034));pay(dt);
   for(const k of ids){const s=step[k];s.swing=(s.swing||0)*Math.exp(-dt*.9);s.tag.rotation.z=Math.sin(t*4.1+places[k].tag[0])*(.02+.16*s.swing)}
   S.update(dt,t);
   // Gutters and the canopy still drip.
   dripAt-=dt;if(dripAt<0){dripAt=.28+Math.random()*.7;const x=st.x+(Math.random()-.5)*13,z=Math.random()<.5?.35+Math.random()*.5:4+Math.random()*6;S.water.drip(lastDrip++,x,z,t);if(Math.random()<.5)D.hit([[1500+Math.random()*1700,.05,.5],[700+Math.random()*500,.03,.3]],{gain:.025+Math.random()*.03,pan:clamp((x-st.x)/8,-1,1),snap:0})}
   const moving=ids.reduce((a,k)=>Math.max(a,Math.abs(S.leaves[k].speed)),0),near=k=>Math.max(0,1-Math.abs(st.x-stops[k])/14)*(.3+.7*S.leaves[k].open);engine.set({gain:.03+Math.min(.1,Math.abs(st.v)*.02),rate:.62+Math.min(.5,Math.abs(st.v)*.06)});roll.set({gain:Math.min(.2,moving*.4),rate:.5+moving*.5});hum.set({gain:.11*near('cells')});tv.set({gain:.09*near('software')});blade.set({gain:.016*(1+Math.sin(t*3.75))});
   // Nobody touching: a hint first, then the whole street plays by itself.
   const idle=ctx.idle();if(!st.chose&&!st.play&&idle>13&&t>9&&!carry.on&&!st.cues.length){st.play=script();st.next=0}
   if(st.play){if(idle<1&&!ctx.film&&st.pi>0){st.play=null;st.pi=0}else{st.next-=dt;if(st.next<=0){st.pi=(st.pi||0)+1;const s=st.play.shift();if(!s){st.play=null}else{s[1]();st.next=st.play[0]?.[0]??0}}}}
   else if(idle>8&&st.mode==='street'&&!st.hinted&&!st.chose){st.hinted=true;ctx.hint(ids.every(k=>st.seen[k])?'Drag the part from the sill to a doorstep.':'Drag along the street. Pull a shutter up to look in.')}
   if(st.mode==='street'&&ids.every(k=>st.seen[k])&&!st.asked&&!st.chose&&!st.play&&Math.abs(st.v)<.2){st.asked=true;ask()}
  },
  dispose(){S.dispose()}};
 return G
}
