import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,pad,own,mint,amber} from '../engine/forge.js';
import {machine,still as copy} from '../engine/plant.js';
import {canvas} from '../../../src/parts.js';
import {buildCell} from './cells-unit.js';
import {buildSite} from './cells-site.js';
import {list,month,count,calls,cells,best,pass,nights,fits,spot,hall,cell,box,visit,feeFor,payback} from '../sim/calls.js';
// Sell the machine. Our cell goes into a customer's building: first it has to fit, then
// it has to be left alone for thirty nights. Three dull faults do nearly all the calling,
// so three dull fixes are what makes it sellable. Where it fits, what goes wrong on which
// night and what that costs are all in sim/calls.js.
const {clamp,lerp,damp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),cash=v=>'$'+Math.round(v).toLocaleString('en-US');
const no={fire:'It blocks the fire exit.',column:'A column stands in the way.',dock:'Their lorries need that door.',wall:'The wall is in the way.',power:'Too far from the power: our cable reaches 15 m.',lathes:'Their own lathes stand there.',benches:'Their own benches stand there.',racks:'Their own racks stand there.'};
export async function make(ctx){
 const S=stage(ctx,{grid:1,fade:38,fog:.008,sun:2.8,env:1.3}),sc=S.scene,D=ctx.sound,site=buildSite(),unit=buildCell(),small=ctx.small;sc.add(site.root);
 const O=V(-hall.x/2,0,-hall.z/2),body=new T.Group();sc.add(body);body.add(unit.root);
 // The room our cell needs is drawn on their floor; the cell hangs above it until it fits.
 const foot=pad(cell.long,cell.deep,{line:.1,r:.18,fill:.16,y:.03});sc.add(foot);
 const wireM=new T.MeshBasicMaterial({color:mint,transparent:true,opacity:.55,depthWrite:false}),wires=[-1,1].flatMap(a=>[-1,1].map(b=>{const o=new T.Mesh(new T.CylinderGeometry(.018,.018,1,6).translate(0,.5,0),wireM);o.position.set(a*(cell.long/2-.1),0,b*(cell.deep/2-.1));o.userData.shadow=false;foot.add(o);return o}));
 const cableM=new T.MeshBasicMaterial({color:mint}),cable=new T.Mesh(new T.BoxGeometry(1,.03,.09),cableM);cable.userData.shadow=false;sc.add(cable);
 // Somebody who works there, and somebody who has to come in at night.
 const one=machine('person'),crew=[[7.3,7.8,-1.6],[7.3,11,-1.5],[12.2,13.6,0]].map(([x,z,r])=>{const p=copy(one,x+O.x,z+O.z,r);own(p,false);sc.add(p);return p}),caller=copy(one);own(caller,false);caller.visible=false;body.add(caller);const callPad=pad(1.5,1.5,{r:.7,line:.07,color:amber,fill:.5,y:.03});callPad.visible=false;body.add(callPad);
 // A ring on each of the eight places a night can go wrong.
 const ringT=canvas(128,128,g=>{g.strokeStyle='#fff';g.lineWidth=11;g.beginPath();g.arc(64,64,44,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(64,64,13,0,7);g.fill()}),rings=Object.fromEntries(list.map(f=>{const o=new T.Sprite(new T.SpriteMaterial({map:ringT,transparent:true,depthTest:false,depthWrite:false,opacity:0}));o.renderOrder=5;body.add(o);return [f.id,o]}));
 const st={mode:'place',x:14.6,z:9,want:{x:14.6,z:9},turned:false,yaw:0,y:2.5,fit:null,fixed:[],month:null,first:null,last:null,n:-1,wait:0,calls:0,view:'site',own:false,auto:0,acting:false,e:0,lines:[],night:0,work:0,hot:null,seen:0,tries:0};
 const fault=id=>list.find(f=>f.id===id),tally=(m,upto=nights)=>{const c={};(m||[]).slice(0,upto).forEach(k=>{if(k)c[k]=(c[k]||0)+1});return c},later=(t,f)=>{st.lines.push([st.e+t,f]);st.lines.sort((a,b)=>a[0]-b[0])};
 // Where to stand. Two of the three places move with the cell.
 const up=.33,shots={site:shotOf([-21.4,29.8,37.6],[1.4,0,.2],30,{up,tall:1.35,shift:[.085,-.035]}),cell:shotOf([0,4,12],[0,1,0],30,{up,tall:1.05,shift:[.105,.04]}),faults:shotOf([0,6,11],[0,1,0],30,{up,tall:1.1,shift:[.105,.03]}),end:shotOf([-13,12,19],[8.4,.6,-1.4],31,{up,tall:1.2,shift:[.05,.03]})};
 const local=(v,x,y,z)=>v.set(x,y,z).applyAxisAngle(V(0,1,0),st.yaw).add(body.position);
 const follow=()=>{local(shots.cell.eye,-8.4,6.3,21.2);local(shots.cell.at,.2,1,.3);local(shots.faults.eye,-4.2,10.8,19.8);local(shots.faults.at,.2,1,.3)};
 const stand=(v,s=2.4,own=false)=>{if(st.own&&!own)return;if(v===st.view)return;st.view=v;follow();ctx.eye.go(shots[v],s)};
 // A low window has room for fewer words and controls.
 const low=()=>innerWidth>760&&innerHeight<720,tight=()=>innerWidth>760&&innerHeight<560,tries=[[11.6,9],[14.6,9],[20.6,12],[spot.x,spot.z]];let tried=1;
 const elsewhere=()=>{[st.want.x,st.want.z]=tries[tried=(tried+1)%tries.length];st.moved=1};
 // Setting it down ------------------------------------------------------------------
 const home=(p,r)=>st.turned&&Math.hypot(p.x-spot.x,p.z-spot.z)<r,judge=()=>st.fit=home(st,.4)?{ok:true}:fits(st.x,st.z,st.turned),why=()=>st.fit.ok?'':no[st.fit.why==='busy'?st.fit.at.what:st.fit.why];
 function turn(){if(st.mode!=='place')return;st.turned=!st.turned;st.tries++;D.play('latch1',{gain:.14});judge();ctx.hint(st.fit.ok?'It fits here.':why())}
 function drop(){if(st.mode!=='place')return;judge();if(!st.fit.ok){st.tries++;D.thud({gain:.14});ctx.hint(why()+(st.turned?' Try another place.':' Try it turned round.'));return}
  st.mode='land';st.want.x=spot.x;st.want.z=spot.z;st.vy=0}
 function landed(){st.mode='rest';D.thud({gain:.34});D.play('hiss1',{gain:.12,delay:.25});D.play('latch2',{gain:.14,delay:.7});ctx.say(`It fits. Now ${nights} nights, with nobody there.`,'Can it be left alone? That is what a customer pays for.');later(1.4,()=>{st.own=false;stand('cell',2.8)});later(4.2,run)}
 function lift(){st.mode='place';st.lines=[];st.own=false;st.month=null;st.n=-1;st.auto=0;stand('site',2);ctx.say('Their building. Our cell. Where does it fit?','Drag it. Tap it to turn it.')}
 // Thirty nights ----------------------------------------------------------------------
 function run(){if(!['rest','pick','end'].includes(st.mode))return;st.lines=[];if(st.month)st.last=st.month;st.month=month(st.fixed);st.mode='run';st.n=0;st.calls=0;st.wait=.7;st.hot=null;st.own=false;stand('cell',2);if(st.last)ctx.say(`The same ${nights} nights again.`,st.fixed.length?st.fixed.map(k=>fault(k).fix).join('. ')+'.':'Nothing has been engineered away.')}
 function nightOver(i){const hit=st.month[i];if(hit){D.tick({gain:.1})}else D.hit([[520+i*14,.12,.4],[1040+i*28,.06,.15]],{gain:.03,snap:0})}
 function begin(i){const hit=st.month[i];st.hot=hit;if(!hit){st.wait=st.last?.17:.27;return}
  st.calls++;ctx.hint(`Night ${i+1}: ${fault(hit).name.toLowerCase()}. Somebody has to drive in.`);st.wait=st.last?.95:1.25;D.hit([[330,.5,.4],[247,.7,.3]],{gain:.09,snap:0});const s=unit.sites[hit];caller.position.set(clamp(s.x+.9,-6.2,6.2),0,hit==='drop'||hit==='air'||hit==='probe'?4.1:3.9);caller.rotation.y=Math.PI;callPad.position.set(caller.position.x,0,caller.position.z)}
 function counted(){
  st.hot=null;st.n=nights;const n=st.calls,f=st.first??=n;st.mode='pick';
  if(st.fixed.length&&n<=pass){st.mode='end';stand('faults',2.2);ctx.say(`From ${f} calls to ${n}.`,`One person can look after ${Math.floor(cells(st.fixed))} cells, not ${Math.floor(cells())}. That is what makes it worth selling.`);D.ring({gain:.12});ctx.store.keys={...ctx.store.keys,alone:true};ctx.stamp(`${nights} nights alone, ${n} calls for help. Worked out, not yet done.`);
   later(9,()=>{st.view==='faults'&&stand('end',3);ctx.say('First buyers have no night shift. Later, medical and aircraft makers.','Harder metal breaks more cutters, and every change needs a signature. So they come last.');later(5,()=>ctx.done())});return}
  stand('faults',2.2);const armed=st.fixed.includes('arm'),c=tally(st.month);
  if(!st.fixed.length)ctx.say(`${n} calls for help. None of them was the robot arm.`,`Every visit costs about ${cash(visit.cost)}. Pick three faults to engineer away.`);
  else if(armed)ctx.say('The robot arm was never the problem.',`Still ${n} calls. Pick what called, not what looks hard.`);
  else ctx.say(`Still ${n} calls. We aim for ${pass}.`,'Look at what called, and pick again.');st.pickAt=st.e}
 function choose(id){
  if(!['pick','end'].includes(st.mode))return;st.lines=[];if(st.mode==='end'){st.mode='pick';ctx.say('Try other fixes. Pick three.')}const f=fault(id);
  if(st.fixed.includes(id))st.fixed=st.fixed.filter(k=>k!==id);else{if(st.fixed.length>=3){ctx.hint('Three is all we can afford. Take one off first.');return}st.fixed.push(id)}
  const left=3-st.fixed.length;D.ring({gain:.05});ctx.hint(st.fixed.includes(id)?`${f.fix}. ${left?left>1?'Two more.':'One more.':'Now run the nights again.'}`:left+' to pick.');stand('faults',1.6)}
 // A hand for the visitor who only watches ---------------------------------------------
 const path=[[0,14.6,9,0],[3.4,11.6,9,0],[6.6,24.9,8.6,0],[7,24.9,8.6,1],[10.4,spot.x,spot.z,1]];
 function act(dt){
  if(st.mode==='place'){st.auto+=dt;const a=st.auto;let k=0;while(k<path.length-1&&path[k+1][0]<=a)k++;const [,x,z,t]=path[k],e=1-Math.exp(-dt*2.6);if(k!==st.step){st.step=k;if(t&&!st.turned)turn()}st.want.x+=(x-st.want.x)*e;st.want.z+=(z-st.want.z)*e;judge();if(st.fit.why!==st.told&&a>1){st.told=st.fit.why;ctx.hint(st.fit.ok?'Turned round, it fits.':'Not here. '+why())}if(a>12.4)drop()}
  else if(st.mode==='pick'&&st.e-st.pickAt>7&&!st.lines.length){if(!st.taught&&st.fixed.length){st.fixed=[];st.taught=1}const n=best.find(k=>!st.fixed.includes(k));st.gap=(st.gap??0)-dt;if(st.gap<0){st.gap=2.2;if(st.fixed.length>=3||!n)run();else{const bad=st.fixed.length>=3&&st.fixed.find(k=>!best.includes(k));if(bad)choose(bad);choose(n)}}}}
 // The panel: thirty squares, and the list to pick from.
 const cols=n=>`display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:4px`,square=(k,h,i,n)=>`<i style="height:${h}px;border-radius:3px;background:${i>n||i===n&&st.mode==='run'&&!k?'#ffffff16':k?'#ffb169':'#35dfc0b8'}${i===n&&st.mode==='run'&&!k?';box-shadow:inset 0 0 0 2px #ffffff90':''}"></i>`;
 function draw(){
  if(!st.month)return null;const m=st.month,n=st.n,c=tally(m),picking=st.mode==='pick',short=innerHeight<720||small,shown=tight()?list.filter(f=>c[f.id]||f.id==='arm'||st.fixed.includes(f.id)):list;
  const old=st.last&&!picking?`<div style="${cols(30)};gap:2px;margin:0 0 7px;opacity:.55" aria-hidden="true">${st.last.map((k,i)=>`<i style="height:6px;border-radius:2px;background:${k?'#ffb169':'#35dfc0'}"></i>`).join('')}</div>`:'';
  const html=`${picking&&short?'':'<b class="clock"></b>'}${old}<div role="img" aria-label="${count(m.slice(0,n+1))} of ${Math.min(nights,n+1)} nights needed somebody" style="${cols(picking?30:15)}">${m.map((k,i)=>square(k,picking?8:short?12:18,i,n)).join('')}</div>${picking?`<div style="${cols(2)};gap:6px;margin-top:${short?8:14}px">${shown.map(f=>{const on=st.fixed.includes(f.id);return `<button type="button" id="f-${f.id}" data-fault="${f.id}" aria-pressed="${on}" style="display:flex;justify-content:space-between;gap:6px;align-items:center;min-height:${short?30:34}px;padding:0 ${tight()?7:10}px;border-radius:8px;font-size:${tight()?12:13}px;font-weight:650;text-align:left;background:${on?'#35dfc02e':'#ffffff14'};color:${on?'#35dfc0':'#f3f6f6'}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${f.name}</span><b style="color:${on?'#35dfc0':c[f.id]?'#ffb169':'#93a1a8'}">${on?'fixed':c[f.id]||0}</b></button>`}).join('')}</div>`:''}`;
  return {html,time:st.mode==='run'?`Night ${Math.min(nights,n+1)} of ${nights}`:picking?'What called, and how often':`${nights} nights`,vars:{}}}
 const pressed=e=>{const b=e.target.closest?.('[data-fault]');if(!b)return;globalThis.forge?.touch?.();st.acting=false;const id=b.id,key=e.detail===0;choose(b.dataset.fault);if(key)setTimeout(()=>document.getElementById(id)?.focus({preventScroll:true}),180)};
 // Hands on the picture -----------------------------------------------------------------
 const plane=new T.Plane(V(0,1,0),0),hit=V(),bx=new T.Box3(),inv=new T.Matrix4(),ray=new T.Ray(),over=p=>{ray.copy(p.ray.ray).applyMatrix4(inv.copy(body.matrixWorld).invert());bx.min.set(-7,0,-3.5);bx.max.set(7,3.4,3.5);return ray.intersectBox(bx,hit)},ground=p=>{plane.constant=-st.y-.8;return p.ray.ray.intersectPlane(plane,hit)?[hit.x-O.x,hit.z-O.z]:null};
 const nearest=p=>{let id=null,d=small?46:38;for(const f of list){const v=rings[f.id].getWorldPosition(V()).project(ctx.eye.cam),q=Math.hypot((v.x+1)/2*innerWidth-p.px,(1-v.y)/2*innerHeight-p.py);if(q<d){d=q;id=f.id}}return id};
 const cellNow=()=>['pick','end'].includes(st.mode);
 const R={scene:sc,shots,start:'site',limits:{x:.55,y:.25,zoom:.4},st,unit,site,run,choose,turn,drop,length:88,
  look:()=>({exposure:lerp(1.2,1.12,st.night),bloom:.08,aperture:st.view==='site'||st.view==='end'?.003:.006,maxBlur:.005,vignette:.28}),
  hero:()=>body.position.clone().setY(1.2),
  back:{how:'The customer keeps the building, the people and the day shift. Our cell takes the nights. One person far away watches many cells, and sends someone only when hands are needed. The test, before we sell one: thirty nights, two calls or fewer.',
   hard:'Small faults add up. Eight that are each rare still stop one night in four. Every building needs its own layout, power and safety sign-off. And two calls in thirty nights is thin proof: the true number could be as high as seven.',
   worth:`Our estimate: a $1.1 million cell pays for itself in about ${Math.round(payback(calls(best)))} months at two calls a month, ${Math.round(payback(calls()))} at eight. Every visit also costs about $1,500. No cell has been built or sold.`},
  controls:[{id:'x',type:'range',label:'Along the building',min:0,max:hall.x,step:.5,get:()=>Math.round(st.want.x*2)/2,set:v=>{st.want.x=v;st.moved=1},text:()=>st.want.x.toFixed(1)+' m',when:()=>st.mode==='place'&&!tight()},{id:'z',type:'range',label:'From the back wall',min:0,max:hall.z,step:.5,get:()=>Math.round(st.want.z*2)/2,set:v=>{st.want.z=v;st.moved=1},text:()=>st.want.z.toFixed(1)+' m',when:()=>st.mode==='place'&&!tight()},
   {id:'else',type:'button',label:'Another place',run:elsewhere,when:()=>st.mode==='place'&&tight()},{id:'turn',type:'button',label:'Turn it',run:turn,when:()=>st.mode==='place'},{id:'set',type:'button',label:'Set it down',run:drop,when:()=>st.mode==='place'&&!!st.fit?.ok},
   {id:'run',type:'button',label:'Run 30 nights',text:()=>st.month?'Run 30 nights again':'Run 30 nights',run,when:()=>cellNow()},{id:'clear',type:'button',label:'Clear the fixes',text:()=>st.mode==='end'?'Try other fixes':'Clear the fixes',run:()=>{st.lines=[];st.fixed=[];st.mode='pick';st.pickAt=st.e;stand('faults',1.8,true);ctx.say('Pick three faults to engineer away.','The number is how often each one called.')},when:()=>cellNow()&&(st.mode==='end'||st.fixed.length>0)},{id:'move',type:'button',label:'Move the cell',run:lift,when:cellNow}],
  views:{list:[['site','Building'],['cell','Cell'],['faults','Faults']],get:()=>st.view==='end'?'site':st.view,set(v){st.own=true;st.view='';stand(v,1.9,true)}},
  rows(){
   if(['place','land','rest'].includes(st.mode)){const b=box(st.x,st.z,st.turned),far=Math.hypot(Math.max(0,hall.board.x-b.x1),Math.max(0,b.z0-hall.board.z,hall.board.z-b.z1)),r=st.fit;return [...(low()?[]:[['Our cell',`${cell.long} × ${cell.deep} m, ${cell.tonnes} tonnes`],['Power board',`${far.toFixed(0)} m away, ${hall.board.reach} at most`,far>hall.board.reach?'bad':'']]),['In the way',r?.ok?'Nothing':r?.why==='power'?'Out of reach':site.things[site.tag(r||{why:'wall'})]?.name||'',r?.ok?'good':'bad']]}
   const n=st.mode==='run'?st.calls:count(st.month),good=n<=pass;
   if(st.mode==='end')return [['Calls in '+nights+' nights',`${n}, not ${st.first}`,'good'],['One person looks after',`${Math.floor(cells(st.fixed))} cells, not ${Math.floor(cells())}`],['Pays for itself in',`${Math.round(payback(calls(st.fixed)))} months, not ${Math.round(payback(calls()))}`]];
   if(st.mode==='pick')return low()?[]:[['Calls for help',`${n}, and we aim for ${pass}`,good?'good':'bad']];
   if(low())return [['Calls for help',String(n),good?'good':'bad'],['Visits, out of our fee',`${cash(n*visit.cost)} of ${cash(Math.round(feeFor/100)*100)}`,n*visit.cost>feeFor?'bad':'good']];
   return [['Calls for help',String(n),good?'good':'bad'],['We aim for',`${pass} or fewer`],['Visits cost us',cash(n*visit.cost),n*visit.cost>feeFor?'bad':'good'],['Our fee for 30 nights',cash(Math.round(feeFor/100)*100)]]},
  panel:draw,
  pins(){
   if(st.mode==='place'||st.mode==='land'){const l=[st.fit?.ok?{at:local(V(),0,.1,3.4).setY(.1),text:'It fits',kind:'good',up:30}:{at:local(V(),0,3.5,-1),text:'FORGE cell',up:26}];if(st.fit&&!st.fit.ok){const id=site.tag(st.fit),at=site.at(id);if(at)l.push({at,text:site.things[id].name,kind:'bad',up:44})}return l}
   const at=id=>rings[id].getWorldPosition(V());
   if(st.mode==='run')return st.hot?[{at:at(st.hot),text:fault(st.hot).name,kind:'bad',up:46}]:[];
   if(st.view!=='faults')return [];const c=tally(st.month),l=[...new Set([...st.fixed,...['chip','nest','cutter'].filter(k=>c[k]),st.over,'arm'].filter(Boolean))].slice(0,4).filter((id,_,a)=>id!=='arm'||!a.some(k=>k!=='arm'&&['drop','air','gate','probe'].includes(k)&&Math.abs(unit.sites[k].x-unit.sites.arm.x)<2.4));
   return l.map((id,i)=>{const on=st.fixed.includes(id),n=c[id]||0;return {at:id==='arm'?local(V(),unit.sites.arm.x,.5,2.1):at(id),text:(small?id==='arm'?'Arm: ':'':fault(id).name+': ')+(on&&st.mode==='pick'?'fixed':n===1?'1 call':n+' calls'),kind:on?'good':n?'bad':'',up:id==='arm'?12:[34,72,34,72][['chip','nest','cutter'].indexOf(id)]??54}})},
  enter(){Object.assign(st,{e:0,lines:[]});judge();ctx.say('Their building. Our cell. Where does it fit?','Drag it. Tap it to turn it.');document.addEventListener('click',pressed)},
  exit(){document.removeEventListener('click',pressed)},dispose(){document.removeEventListener('click',pressed);ringT.dispose()},
  hover(p){if(st.mode==='place')return over(p)?'grab':'';if(cellNow()&&st.view==='faults'){st.over=nearest(p);return st.over?'pointer':''}return ''},
  grab(p){if(st.mode!=='place'||!over(p))return null;const g=ground(p);if(!g)return null;st.acting=false;const dx=st.want.x-g[0],dz=st.want.z-g[1];return {move(q){st.held=true;st.moved=1;const f=ground(q);if(f){st.want.x=clamp(f[0]+dx,0,hall.x);st.want.z=clamp(f[1]+dz,0,hall.z)}},up(q){st.held=false;if(q.tap)turn();else{const to=home(st.want,2.4)?spot:st.want;st.x=to.x;st.z=to.z;drop()}}}},
  press(p){if(cellNow()&&st.view==='faults'){const id=nearest(p);if(id)choose(id)}},
  key(e){if(e.key==='r'){turn();return true}if(e.key==='Enter'){st.mode==='place'?drop():run();return true}return false},
  update(dt){
   st.e+=dt;while(st.lines.length&&st.lines[0][0]<=st.e)st.lines.shift()[1]();
   const idle=ctx.idle();if(ctx.film||idle>(st.mode==='pick'?16:13))st.acting=true;else if(idle<1)st.acting=false;if(st.acting&&!st.held)act(dt);
   const placing=st.mode==='place',k=1-Math.exp(-dt*9);if(placing||st.mode==='land'){// It stays inside their walls, and is drawn to the one place that fits.
    const a=st.turned?3.5:7,b=10.5-a,w=st.want;w.x=clamp(w.x,a,hall.x-a);w.z=clamp(w.z,b,hall.z-b);const to=home(w,2.4)?spot:w;st.x+=(to.x-st.x)*k;st.z+=(to.z-st.z)*k}if(placing){judge();if(st.moved&&!st.acting){const w=st.fit.ok?'':why();if(w!==st.told){st.told=w;ctx.hint(w?w+(st.turned?'':' Try it turned round too.'):'It fits here. Set it down.')}}}
   st.yaw=damp(st.yaw,st.turned?-Math.PI/2:0,7,dt);
   if(placing)st.y=damp(st.y,2.5,5,dt);else if(st.y>0){st.vy=(st.vy||0)-15*dt;st.y=Math.max(0,st.y+st.vy*dt);if(!st.y&&st.mode==='land')landed()}
   body.position.set(st.x+O.x,st.y,st.z+O.z);body.rotation.y=st.yaw;foot.position.set(st.x+O.x,0,st.z+O.z);foot.rotation.y=st.yaw;for(const w of wires)w.scale.y=Math.max(.001,st.y);wireM.color.setHex(st.fit?.ok?mint:amber);wireM.opacity=.6*smoothstep(st.y,.1,1);
   foot.set(st.fit?.ok||!placing?mint:amber,placing?1:st.hot?.4:.8);
   // The cable from their board to the nearest side of the cell.
   {const b=box(st.x,st.z,st.turned),bx1=hall.board.x-.6,bz=hall.board.z,tx=Math.min(bx1,Math.max(b.x0,Math.min(b.x1,bx1))),tz=clamp(bz,b.z0,b.z1),len=Math.hypot(tx-bx1,tz-bz);cable.visible=len>.3;cable.position.set((tx+bx1)/2+O.x,.035,(tz+bz)/2+O.z);cable.scale.x=Math.max(.01,len);cable.rotation.y=-Math.atan2(tz-bz,tx-bx1);cableM.color.setHex(Math.hypot(Math.max(0,hall.board.x-b.x1),Math.max(0,b.z0-bz,bz-b.z1))>hall.board.reach?amber:mint)}
   site.update(dt,placing&&st.fit&&!st.fit.ok?site.tag(st.fit):null);
   // Night after night: a quiet one passes quickly, a call takes longer.
   if(st.mode==='run'){st.wait-=dt*(ctx.still?3:1);if(st.wait<=0){if(st.n>=0&&st.begun===st.n)nightOver(st.n);st.n=st.begun===st.n?st.n+1:st.n;if(st.n>=nights){st.begun=null;st.mode='wait';st.hot=null;later(.9,counted)}else{st.begun=st.n;begin(st.n)}}}
   const calling=st.mode==='run'&&!!st.hot,on=!['place','land'].includes(st.mode);st.night=damp(st.night,['run','wait'].includes(st.mode)?1:st.mode==='pick'?.45:st.mode==='end'?.3:0,2.2,dt);
   if(on&&!calling)st.work+=dt*(st.mode==='run'?2.6:1);unit.update(st.work,{stopped:calling,mode:on?'running':'idle'});for(const id in unit.added)unit.added[id].visible=st.fixed.includes(id);
   caller.visible=callPad.visible=calling;const c=tally(st.month,st.mode==='run'?st.n+1:nights);
   for(const f of list){const o=rings[f.id],hot=st.hot===f.id,fixed=st.fixed.includes(f.id),show=hot||st.view==='faults'&&on&&st.mode!=='run'&&st.mode!=='wait';o.position.copy(unit.sites[f.id]);o.material.opacity=damp(o.material.opacity,show?hot||fixed||c[f.id]||st.over===f.id?1:.6:0,8,dt);o.visible=o.material.opacity>.02;o.material.color.setHex(fixed&&!hot?mint:hot||c[f.id]?amber:0xdfeaee).multiplyScalar(1.4);const s=(hot?1.15+.12*Math.sin(st.e*9):.42+.1*(c[f.id]||0)+(st.over===f.id?.14:0));o.scale.setScalar(damp(o.scale.x,s,10,dt))}
   // The cut through their building drops lower when we stand close to the cell.
   const low=st.view==='site'||st.view==='end'?1:.03;for(let i=0;i<hall.columns.length;i++){const g=site.things['column'+i].g;g.scale.y=damp(g.scale.y,low,4,dt);g.visible=g.scale.y>.05}for(const k of ['racks','lathes','benches']){const g=site.things[k].g;g.scale.y=damp(g.scale.y,low,4,dt);g.visible=g.scale.y>.05}for(const p of crew)p.visible=st.night<.4&&!cellNow();
   const n=st.night;S.sun.intensity=lerp(2.8,1.7,n);sc.environmentIntensity=lerp(1.3,.95,n);follow();S.tick()}
 };judge();return R
}
