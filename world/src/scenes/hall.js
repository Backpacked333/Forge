import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage} from '../engine/forge.js';
import {asked,flow,step,start,passes,cuts,watch,darkYear,money,test,could} from '../sim/hall.js';
import {shift,byHand,forgeCost} from '../../../src/vision15.js';
import {cost,round,money as price} from '../sim/doors.js';
import {buildFloor,pallets,place,spare,slots,rows as lanes,N} from './hall-floor.js';
import {buildTest,shop} from './hall-test.js';
// Sell the part. Everything on this floor is ours, so every queue is ours too. A hundred
// new designs a week wait twice: for a first part that a person watches, then for a cell.
// Buying more of the wrong machine moves nothing. The first test needs none of it: two rented
// mills in somebody else's shop, and a promised day for each order. The sums are in sim/hall.js.
const V=(...a)=>new T.Vector3(...a),{clamp,damp,smoothstep}=T.MathUtils,week=24,dollars=v=>'$'+Math.round(v).toLocaleString('en-US'),order=[1,2,0],late=[8,17,26,34,43];
export async function make(ctx){
 const small=ctx.small,D=ctx.sound,S=stage(ctx,{grid:1,fade:46,fog:.006,sun:3.1,env:1.35}),sc=S.scene,F=buildFloor(small),P=pallets(520),E=buildTest(test.orders,late);sc.add(F.root,P.root,E.root);
 const o={cells:0,provers:0,plan:true,alone:true},st={e:0,t:0,view:'floor',own:false,i:0,wait:0,acting:false,test:false,shown:0,late:0,yard:1,night:0,dark:false,leave:0,since:0,moved:0,todo:[],landed:[],there:0},fly=[],[least,most]=could();
 let s=start(16),f=flow(o),rate={first:0,cells:0};
 const soon=(t,f)=>{st.todo.push([st.e+t,f]);st.todo.sort((a,b)=>a[0]-b[0])},earned=()=>({plan:!!ctx.store.keys?.plan,alone:!!ctx.store.keys?.alone});
 const key=k=>k==='cell'?'cells':'provers',word=k=>k==='cell'?'cell':'first-part mill';
 // Machines come and go ------------------------------------------------------------------
 const tally=()=>{for(const k of ['cell','mill'])o[key(k)]=F.things.filter(t=>t.k===k&&t.on).length;f=flow(o)};
 function add(k,i=order.find(i=>!F.of(k,i).on),from){if(i===undefined||F.of(k,i).on)return false;const t=F.of(k,i);t.on=t.show=true;t.pos.copy(from||spare[k]);t.lift=from?4.4:0;t.want.copy(place[k][i]);tally();D.thud({gain:.16});return true}
 function drop(k,i=[...order].reverse().find(i=>F.of(k,i).on)){const t=F.of(k,i);if(!t?.on)return;t.on=false;t.want.copy(spare[k]);tally();D.play('hiss1',{gain:.07})}
 function set(k,n){while(o[key(k)]<n&&add(k));while(o[key(k)]>n)drop(k)}
 for(const k of ['cell','mill']){add(k);const t=F.of(k,1);t.pos.copy(t.want);t.lift=0}
 // Pallets on the move. Mint while they move, amber once they have to wait. They are lifted
 // over the ones that stand there already.
 const go=(leg,pts,kind='go',id=0)=>{let n=0;const l=pts.slice(1).map((p,i)=>{const d=p.distanceTo(pts[i]);n+=d;return d});fly.push({leg,pts,l,n,d:0,kind,id})},moving=leg=>fly.reduce((n,q)=>n+(q.leg===leg),0),pos=V();
 const at=q=>{let d=q.d,i=0;while(i<q.l.length-1&&d>q.l[i])d-=q.l[i++];const u=clamp(d/(q.l[i]||1),0,1);pos.copy(q.pts[i]).lerp(q.pts[i+1],u);if(q.pts[i].pile||q.pts[i+1].pile)pos.y+=6.4*u*(1-u);return pos},on=k=>order.filter(i=>F.of(k,i).on),pick=(k,n)=>{const l=on(k).filter(i=>F.of(k,i).busy>.02);return lanes[l[n%l.length]??1]},slot=(l,n)=>{const v=l[clamp(n,0,l.length-1)].clone();v.pile=true;return v};
 const came=()=>go('in',[V(-25.2,0,2.4),V(-22,0,2.4),slot(slots.door,Math.floor(s.door)-1)]);
 const passed=n=>{const a=slot(slots.door,Math.floor(s.door)),z=pick('mill',n)+2.4,b=slot(slots.cell,Math.floor(s.buffer)-1);go('mid',[a,V(-15.2,0,a.z),V(-15.2,0,z),V(-8.2,0,z),V(-8.2,0,b.z),b])};
 const made=(n,m,kind)=>{const a=slot(slots.cell,Math.floor(s.buffer)),z=pick('cell',n)+4.2,b=slot(slots.out,m);go('out',[a,V(-2.2,0,a.z),V(-2.2,0,z),V(15.8,0,z),V(15.8,0,b.z),b],kind)};
 // Words that follow from what stands on the floor. A switch the visitor has already shown to
 // be possible, in Software or in Cells, says so.
 function comment(){
  if(st.test)return;const w=Math.round(f.grows),mills=o.provers>1?o.provers+' first-part mills pass':'one first-part mill passes',cells=o.cells>1?o.cells+' cells make':'one cell makes',up=t=>t[0].toUpperCase()+t.slice(1),k=earned();
  if(!o.provers)return ctx.say('Nobody passes a first part. Nothing moves.','Each new design needs one slow first part, watched by a person.');
  if(!o.cells)return ctx.say('First parts, and no cell behind them.','Now everything waits for a cell.');
  if(!o.plan){const n=Math.round(passes(o.provers,o));return ctx.say('No trusted plan. A person writes each one by hand.',k.plan?`Without the trusted plan you showed, ${mills} only ${n} a week.`:`Four more hours for every design. ${up(mills)} only ${n} a week.`)}
  if(!o.alone&&f.atCells>.5){const n=Math.round(f.made),m=Math.round(Math.min(f.ready,cuts(o.cells)));return ctx.say('The cells stop when people go home.',k.alone?`Without the nights you showed, ${cells} ${n} orders a week, not ${m}.`:`${up(cells)} ${n} orders a week, not ${m}.`)}
  if(f.limit==='first'&&o.cells>1)return ctx.say('Another cell. The pile does not care.',`${o.cells>2?'Two extra cells wait':'The extra cell waits'} for work. By our estimate that costs ${dollars(darkYear*(o.cells-1))} a year.`);
  if(f.limit==='first'){ctx.say('100 new designs a week. Where do they wait?','Each new design needs one slow first part, watched by a person.');soon(6.8,()=>ctx.hint(`One mill passes ${Math.round(f.passed)} first parts a week. So ${w} more designs wait.`));
   if(!st.acting&&(k.plan||k.alone))soon(11.2,()=>ctx.hint(k.plan&&k.alone?'You showed both proofs in this walk, so both switches are on.':k.plan?'You showed a trusted plan in this walk. Nights alone are still a guess.':'You showed nights alone in this walk. A trusted plan is still a guess.'));return}
  if(f.limit==='cells')return ctx.say('First parts get through. Now they wait for a cell.',`One cell makes ${Math.round(f.made)} orders a week.`);
  const idle=f.dark?`But ${f.dark} cell${f.dark>1?'s stand':' stands'} idle.`:'';if(s.door+s.buffer>12)ctx.say(o.provers===2?'A second first-part mill. Now the pile shrinks.':'Now the pile shrinks.',idle||`${['','One','Two','Three'][o.provers]} pass up to ${Math.round(passes(o.provers,o))} a week. The cells were never the limit.`);else balanced(idle)}
 function balanced(idle=''){const k=earned(),n=`About ${money(f.profit).slice(1)} a year, our estimate`;ctx.say('A hundred in, a hundred out.',idle||(k.plan&&k.alone?n+', with the two proofs you showed in this walk.':k.plan?n+'. Trusted plans: shown. Nights alone: not yet.':k.alone?n+'. Nights alone: shown. Trusted plans: not yet.':n+', if plans are trusted and cells work at night.'));if(!f.dark)ctx.stamp(`${o.cells} cells and ${o.provers} first-part mills keep up with ${asked} designs a week. An estimate.`)}
 // A low window has no room for sliders and four numbers, and neither has a phone.
 const low=()=>innerWidth>760&&innerHeight<720,few=()=>small||low(),bump=k=>{const n=o[key(k)];set(k,n>=N?0:n+1);change()};
 const change=()=>{st.since=0;st.todo=[];st.level=false;comment()};
 // Where to stand. A narrow window gives the words more room, so the camera stands further back.
 const up=.33,poses={floor:[[-50.5,44.6,36],[1.3,0,3.6]],first:[[-37.6,18.9,17.8],[-12.6,0,1.9]],cells:[[-15,21,29],[4.6,0,2.4]],test:[[shop.x-6,18,23.5],[shop.x+2.2,0,.8]]},shots={floor:shotOf(...poses.floor,32,{up,tall:.98,shift:[.1,.03]}),first:shotOf(...poses.first,33,{up,tall:1.05,shift:[.105,.02]}),cells:shotOf(...poses.cells,33,{up,tall:.85,shift:[.1,.02]}),test:shotOf(...poses.test,32,{up,tall:.95,shift:[.075,.02]})};
 const follow=()=>{const k=1+1.8*Math.max(0,ctx.eye.words-.37);for(const v in poses)shots[v].eye.set(...poses[v][0]).sub(shots[v].at).multiplyScalar(k).add(shots[v].at)};
 const stand=(v,sec=2.4,own=false)=>{if(st.own&&!own||v===st.view)return;st.view=v;st.there=st.e+sec*.8;ctx.eye.go(shots[v],sec)};
 // The first test: fifty orders with a promised day. The line waits until the shop is in sight.
 function trial(){if(st.test)return;st.test=true;st.i=plays.length-1;st.wait=1e9;st.dark=false;st.shown=st.late=0;st.landed=[];st.tw=1.8;st.todo=[];fly.length=0;st.own=false;stand('test',2.6);soon(1.2,()=>ctx.say(`The first test: ${test.orders} orders, ${test.pass} on the promised day.`,'Not run yet. This is what a pass would look like.'))}
 function passed50(){st.tried=true;D.ring({gain:.12});soon(2.6,()=>ctx.hint("A small test: it can't tell 80% from 95%."));soon(5.6,()=>ctx.done())}
 function back(v='floor'){st.test=false;st.todo=[];fly.length=0;s=start(16);st.leave=st.out=st.i=st.wait=0;st.own=false;stand(v);change()}
 // Hands off: each step sets the whole hall, so it can start again from anywhere.
 const plays=[
  [14.1,()=>{setAll(1,1);stand('floor');soon(6.4,()=>stand('first',2.8))}],[9.8,()=>{stand('floor');setAll(2,1);soon(5,()=>stand('cells'))}],[12.4,()=>{stand('first');soon(1.4,()=>setAll(2,2))}],[7.6,()=>{setAll(2,2);stand('floor');balanced()}],
  [8,()=>{setAll(2,2,false);stand('first')}],[9.8,()=>{setAll(2,2,true,false);stand('cells',1.8)}],[1e9,trial]];
 function setAll(c,m,plan=true,alone=true){if(st.test)back();set('cell',c);set('mill',m);o.plan=plan;o.alone=alone;dusk();f=flow(o);change()}
 // Without a proven night the day ends now, so that the first thing to see is the stop.
 function dusk(){if(!o.alone)s.t=Math.floor(s.t/24)*24+shift}
 // Hands on the picture -----------------------------------------------------------------------
 const plane=new T.Plane(V(0,1,0),0),hit=V(),bx=new T.Box3(),ground=p=>p.ray.ray.intersectPlane(plane,hit)?hit.clone():null,half={cell:[7,3.5],mill:[2.4,2.4]};
 const under=p=>{let best=null,d=1e9;for(const t of F.things){if(!t.show||t.i===N&&st.yard<.5)continue;const [a,b]=half[t.k];bx.min.set(t.pos.x-a,0,t.pos.z-b);bx.max.set(t.pos.x+a,3.3,t.pos.z+b);if(p.ray.ray.intersectBox(bx,hit)){const q=hit.distanceTo(p.ray.ray.origin);if(q<d){d=q;best=t}}}return best};
 const free=(k,g,r=7.5)=>{let b=null,d=r;for(let i=0;i<N;i++){const q=place[k][i].distanceTo(g);if(!F.of(k,i).on&&q<d){d=q;b=i}}return b},empty=p=>{const g=ground(p);if(!g)return null;for(const k of ['cell','mill'])for(let i=0;i<N;i++){const [a,b]=half[k],q=place[k][i];if(!F.of(k,i).on&&Math.abs(g.x-q.x)<a&&Math.abs(g.z-q.z)<b+1)return [k,i]}return null},hot=(k,i)=>{for(const a of ['cell','mill'])F.pads[a].forEach((p,j)=>p.userData.hot=a===k&&j===i)};
 // The range the first test could prove.
 function panel(){
  if(st.test&&!low())return {time:`${st.shown} of ${test.orders} orders`,vars:{},html:`<b class="clock"></b><div role="img" aria-label="With 45 of 50, the true share is between ${Math.round(least*100)} and ${Math.round(most*100)} percent" style="position:relative;height:12px;border-radius:6px;background:#ffffff18;margin:4px 0 8px"><i style="position:absolute;left:${least*100}%;width:${(most-least)*100}%;top:0;bottom:0;border-radius:6px;background:#35dfc0"></i><i style="position:absolute;left:${test.pass/test.orders*100}%;top:-4px;bottom:-4px;width:3px;margin-left:-1px;border-radius:2px;background:#fff"></i></div><span>${test.pass} of ${test.orders} still means anything from ${Math.round(least*100)}% to ${Math.round(most*100)}%.</span>`};
  return null}
 const pile=n=>n>200?'Over 200':String(Math.round(n)),switches=when=>[{id:'plan',type:'button',label:'Trusted plan',text:()=>'Trusted plan: '+(o.plan?'on':'off'),run(){o.plan=!o.plan;tally();D.tick({gain:.12});change()},when},{id:'alone',type:'button',label:'Works at night',text:()=>'Works at night: '+(o.alone?'on':'off'),run(){o.alone=!o.alone;dusk();tally();D.tick({gain:.12});change()},when}];
 const ready=()=>o.plan&&o.alone&&o.cells&&o.provers&&f.grows<.5&&!f.dark&&s.door+s.buffer<12,all=[{id:'cells',type:'range',label:'Cells',min:0,max:N,step:1,get:()=>o.cells,set:v=>{set('cell',v);change()},text:()=>`${o.cells} cell${o.cells===1?'':'s'}`,when:()=>!st.test&&!few()},{id:'mills',type:'range',label:'First-part mills',min:0,max:N,step:1,get:()=>o.provers,set:v=>{set('mill',v);change()},text:()=>`${o.provers} mill${o.provers===1?'':'s'}`,when:()=>!st.test&&!few()},
   ...['cell','mill'].map(k=>({id:'more-'+k,type:'button',label:k==='cell'?'Cells':'First-part mills',text:()=>`${k==='cell'?'Cells':'Mills'}: ${o[key(k)]}`,run(){bump(k)},when:()=>!st.test&&few()})),
   ...switches(()=>!st.test),{id:'test',type:'button',tone:()=>ready()&&!st.tried?'main':'',label:'The first test',run:trial,when:()=>!st.test},{id:'back',type:'button',label:'Back to the hall',run:()=>back(),when:()=>st.test}];
 const R={scene:sc,shots,start:'floor',limits:{x:.45,y:.25,zoom:.45},st,o,F,length:92,get s(){return s},trial,add,set,
  look:()=>({exposure:1.22,bloom:.08,aperture:st.view==='floor'?.002:.004,maxBlur:.004,vignette:.28}),
  hero:()=>st.test?shop.clone().setY(1):V(-4,1,1),
  back:{how:'A drawing comes in with a promised day. One part is cut slowly while a person watches, then checked. After that a cell makes the rest, day and night. An order we have made before skips the first part and goes straight to a cell.',
   hard:'A hundred new designs is a hundred chances to be wrong. One person passes about one design an hour. And we would pay for every idle machine, every scrapped part and every late day.',
   worth:`Our estimate: two cells and two first-part mills, kept full, earn about ${money(flow({cells:2,provers:2}).profit).slice(1)} a year before sales, design and scrap. Without a trusted plan the same hall loses money. There are no customers yet.`},
  // Where only three buttons show, the third is the one that matters now.
  get controls(){if(!few())return all;const first=id=>[all.find(c=>c.id===id),...all.filter(c=>c.id!==id)],l=first(ready()?'test':!o.alone&&o.plan?'alone':'plan'),third=l.shift();l.splice(4,0,third);return l},
  views:{list:[['floor','Floor'],['first','First parts'],['cells','Cells']],get:()=>st.view,set(v){if(st.test)back(v);st.own=true;st.view='';stand(v,1.9,true)}},
  rows(){
   if(st.test){const l=[['On the promised day',st.shown?`${st.shown-st.late} of ${st.shown}`:'None yet',st.shown?'good':''],['It would show','our dates can be trusted'],['It would not show','that the hall pays'],['It would cost, our estimate','About '+price(round(cost('hall')))]];return low()?[l[0],[`${test.pass} of ${test.orders} still means`,`${Math.round(least*100)}% to ${Math.round(most*100)}%`],l[2]]:small?[l[0],l[2]]:l}
   const off=[...(o.plan?[]:[['Plans written by hand',`${byHand} h each, not ${forgeCost.plan}`,'bad']]),...(o.alone?[]:[['Cells at night','Stand still','bad']])],first=['First parts passed',`${Math.round(f.passed)} a week`,f.limit==='first'?'bad':'good'],out=['Orders made',`${Math.round(f.made)} a week`,f.grows<.5?'good':'bad'];
   return [...(few()?off.length?off.slice(0,1):[f.limit==='first'?first:out]:[...off,...(off.length>1?[]:[first]),out]),['Money a year, our estimate',money(f.profit),f.profit<0?'bad':'good']]},
  panel,
  pins(){
   if(st.test)return [...(st.shown<test.orders?[]:[{at:E.place(late.at(-1)).setY(.6),text:`${st.late} late`,kind:'bad',up:30},{at:E.place(27).setY(.6),text:`${st.shown-st.late} on the day`,kind:'good',up:28}]),...(st.e<st.there?[]:[{at:E.mill,text:'Rented mills',up:20}]),...(small||st.e<st.there?[]:[{at:E.desk,text:'Our plan',kind:'good',up:22}])];
   const l=[],n=Math.floor(s.door)-moving('in'),b=Math.floor(s.buffer)-moving('mid');if(st.view!=='cells')l.push({at:V(st.view==='first'?-17:-18.6,n>150?2:n>100?1.4:.8,st.view==='first'?.5:2.4),text:n>6?`${pile(n)} wait for a first part`:n>0?'Hardly a wait':'No wait',kind:n>6?'bad':'good',up:52});
   if(b>6)l.push({at:V(-5.1,.8,2.4),text:`${pile(b)} wait for a cell`,kind:'bad',up:st.view==='floor'?96:60});
   const idle=[...F.things].reverse().find(t=>t.k==='cell'&&t.on&&t.busy<.02&&t.lift<.5);if(st.dark&&on('cell').length){const c=place.cell[on('cell').at(small?-1:0)];l.unshift({at:V(c.x,3.4,c.z-1),text:'Everybody went home',kind:'bad',up:24})}else if(idle&&b<6&&st.view!=='first')l.push({at:V(idle.pos.x+2,3.4,idle.pos.z-1),text:`Idle: ${dollars(darkYear)} a year`,kind:'bad',up:24});
   if(st.view==='floor'&&!st.moved&&!st.acting&&st.yard>.9&&f.grows>=.5)l.push({at:V(spare.cell.x,3.4,spare.cell.z-1),text:'Drag one in',up:18});
   if(st.view==='first'&&st.e>st.there&&!st.dark&&on('mill').length){const i=on('mill')[0];l.push({at:V(place.mill[i].x-.5,1.8,place.mill[i].z+3.5),text:o.plan?'Watches every first part':'Writes the plan too',kind:o.plan?'':'bad',up:small?52:20})}
   return l},
  enter(){Object.assign(st,{i:0,wait:0,e:0,there:0,todo:[]});follow();comment()},
  hover(p){if(st.test)return '';return under(p)?'grab':empty(p)?'pointer':''},
  grab(p){if(st.test)return null;const t=under(p),g=ground(p);if(!t||!g)return null;st.acting=false;const dx=t.pos.x-g.x,dz=t.pos.z-g.z,home=t.want.clone();
   return {move(q){const a=ground(q);if(!a)return;t.held=true;st.moved=1;t.want.set(clamp(a.x+dx,-26,26),0,clamp(a.z+dz,-14,24));hot(t.k,free(t.k,t.want))},
    up(q){t.held=false;hot();if(q.tap){t.want.copy(home);if(t.i===N){add(t.k)?change():ctx.hint('There is no room for a fourth.')}else ctx.hint(`Drag it off the floor to take it away.`);return}
     const i=free(t.k,t.want);if(t.i===N){const from=t.pos.clone();t.pos.copy(spare[t.k]);t.want.copy(spare[t.k]);t.lift=0;if(i!==null){add(t.k,i,from);change()}else ctx.hint(`Put it on an empty place for a ${word(t.k)}.`);return}
     if(home.distanceTo(t.want)<5){t.want.copy(home);return}if(i!==null){const from=t.pos.clone();t.on=t.show=false;t.pos.copy(spare[t.k]);t.want.copy(spare[t.k]);add(t.k,i,from);return}t.on=false;t.want.copy(spare[t.k]);tally();change()}}},
  press(p){if(st.test)return;const e=empty(p);if(e&&add(...e))change()},
  key(e){const k=e.key;if(k==='c'||k==='m'){bump(k==='c'?'cell':'mill');return true}return false},
  update(dt){
   st.e+=dt;st.since+=dt;const idle=ctx.idle();if(ctx.film||idle>14){// Carry on from what the visitor has already seen.
    if(!st.acting&&!st.test&&st.e>13)st.i=Math.max(st.i,f.grows<.5?4:o.cells>1?2:1);if(!st.acting)st.own=false;st.acting=true}else if(idle<1){if(st.acting&&!st.test)st.todo=[];st.acting=false}
   if(st.acting&&(st.wait-=dt)<=0){const [w,run]=plays[st.i];st.wait=w;st.i=Math.min(st.i+1,plays.length-1);run()}
   while(st.todo.length&&st.todo[0][0]<=st.e)st.todo.shift()[1]();
   if(st.test){st.tw-=dt;const n=st.shown+moving('test');if(st.tw<=0&&n<test.orders){st.tw=.15;const to=E.place(n);to.pile=true;go('test',[E.from(n),to],late.includes(n)?'wait':'go',n)}rate={first:0,cells:0}}
   else{// The clock runs faster while a pile is being worked off, and slower when the cells need
    // people: then each night is shown, and everything stops in it.
    const calm=f.grows<.5&&s.door+s.buffer>5,v=calm?2.1:o.alone?1:st.dark?.32:.5,h=Math.min(dt,.1)*v*168/week,a={...s};st.dark=!o.alone&&s.t%24>=shift;step(s,h,{...o,cells:st.dark?0:o.cells,alone:true,even:o.alone});
    rate.first=st.dark?0:(s.passed-a.passed)/(passes(1,o)/(o.alone?168:watch)*h);rate.cells=(s.made-a.made)/(cuts(1)/168*h);
    if(Math.floor(s.came)>Math.floor(a.came))came();if(Math.floor(s.passed)>Math.floor(a.passed))passed(Math.floor(s.passed));
    if(Math.floor(s.made)>Math.floor(a.made)){made(Math.floor(s.made),st.out||0);st.out=(st.out||0)+1}
    if(Math.floor(s.t/168)>Math.floor(a.t/168))st.leave=.001;
    if(calm)st.level=false;else if(!st.level&&f.grows<.5&&o.cells&&!f.dark&&st.since>3&&!st.acting){st.level=true;balanced()}}
   for(const [k,r] of [['cell','cells'],['mill','first']])on(k).forEach((i,n)=>F.of(k,i).busy=damp(F.of(k,i).busy,clamp(rate[r]-n,0,1),6,dt));
   for(let i=fly.length;i--;){const q=fly[i];q.d+=dt*(s.door+s.buffer>5&&f.grows<.5?13:9);if(q.d>=q.n){fly.splice(i,1);if(q.leg==='test'){st.landed[q.id]=1;st.shown++;if(q.kind==='wait')st.late++;if(st.shown===test.orders)passed50()}}}
   // Draw the piles, less whatever is still on its way to them.
   const x0=ctx.eye.now.at.x,here=F.root.visible=x0<44,there=E.root.visible=st.test||x0>18;P.start();if(here){for(let i=0,n=Math.min(slots.door.length,Math.floor(s.door)-moving('in'));i<n;i++)P.put(slots.door[i],'wait');for(let i=0,n=Math.min(slots.cell.length,Math.floor(s.buffer)-moving('mid'));i<n;i++)P.put(slots.cell[i],'wait');
   if(st.leave){st.leave+=dt;if(st.leave>1.1){st.leave=0;st.out=moving('out')}}const n=Math.min(slots.out.length,(st.out||0)-moving('out')),x=st.leave**2*14;for(let i=0;i<n;i++){pos.copy(slots.out[i]);pos.x+=x;P.put(pos,'go')}}
   if(there)for(let i=0;i<test.orders;i++)if(st.landed[i])P.put(E.place(i),late.includes(i)?'wait':'go');
   for(const q of fly)P.put(at(q),q.kind);P.end();
   st.yard=damp(st.yard,st.view==='floor'&&!st.test||F.things.some(t=>t.held)?1:0,4,dt);for(const w of F.bring)w.visible=st.yard>.5;for(const w of F.front)w.visible=st.view!=='cells';st.night=damp(st.night,st.dark?1:0,4,dt);if(here)F.update(dt,st.e,{plan:o.plan,yard:st.yard,home:st.dark,dark:st.night});if(there)E.update(st.e,st.landed);
   // Night looks like night: the hall lights go down and the amber strips are what is left.
   S.sun.intensity=3.1-2.7*st.night;S.rim.intensity=.95-.55*st.night;sc.environmentIntensity=1.35-.99*st.night;S.ground.userData.uniforms.uMid.value.x=shop.x*smoothstep(x0,14,52);follow();S.tick()}
 };return R
}
