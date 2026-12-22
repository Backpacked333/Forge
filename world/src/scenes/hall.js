import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,mint} from '../engine/forge.js';
import {asked,flow,step,start,passes,cuts,watch,darkYear,money,test,could} from '../sim/hall.js';
import {shift,byHand,forgeCost} from '../../../src/vision15.js';
import {buildFloor,pallets,place,spare,slots,rows as lanes,N} from './hall-floor.js';
// Sell the part. Everything on this floor is ours, so every queue is ours too. A hundred
// new designs a week wait twice: for a first part that a person watches, then for a cell.
// Buying more of the wrong machine moves nothing. The sums are in sim/hall.js.
const V=(...a)=>new T.Vector3(...a),{clamp,damp}=T.MathUtils,week=24,dollars=v=>'$'+Math.round(v).toLocaleString('en-US'),order=[1,2,0],late=[8,17,26,34,43];
export async function make(ctx){
 const small=ctx.small,D=ctx.sound,S=stage(ctx,{grid:1,fade:46,fog:.006,sun:3.1,env:1.35}),sc=S.scene,F=buildFloor(small),P=pallets(520);sc.add(F.root,P.root);
 const o={cells:0,provers:0,plan:true,alone:true},st={e:0,t:0,view:'floor',own:false,i:0,wait:0,acting:false,test:false,shown:0,late:0,yard:1,night:0,dark:false,leave:0,since:0,moved:0},fly=[],[least,most]=could();
 let s=start(16),f=flow(o),rate={first:0,cells:0};
 const key=k=>k==='cell'?'cells':'provers',word=k=>k==='cell'?'cell':'first-part mill';
 // Machines come and go ------------------------------------------------------------------
 const tally=()=>{for(const k of ['cell','mill'])o[key(k)]=F.things.filter(t=>t.k===k&&t.on).length;f=flow(o)};
 function add(k,i=order.find(i=>!F.of(k,i).on),from){if(i===undefined||F.of(k,i).on)return false;const t=F.of(k,i);t.on=t.show=true;t.pos.copy(from||spare[k]);t.lift=from?4.4:0;t.want.copy(place[k][i]);tally();D.thud({gain:.16});return true}
 function drop(k,i=[...order].reverse().find(i=>F.of(k,i).on)){const t=F.of(k,i);if(!t?.on)return;t.on=false;t.want.copy(spare[k]);tally();D.play('hiss1',{gain:.07})}
 function set(k,n){while(o[key(k)]<n&&add(k));while(o[key(k)]>n)drop(k)}
 for(const k of ['cell','mill']){add(k);const t=F.of(k,1);t.pos.copy(t.want);t.lift=0}
 // Pallets on the move. Mint while they move, amber once they have to wait. They are lifted
 // over the ones that stand there already.
 const go=(leg,pts,kind='go')=>{let n=0;const l=pts.slice(1).map((p,i)=>{const d=p.distanceTo(pts[i]);n+=d;return d});fly.push({leg,pts,l,n,d:0,kind})},moving=leg=>fly.reduce((n,q)=>n+(q.leg===leg),0),pos=V();
 const at=q=>{let d=q.d,i=0;while(i<q.l.length-1&&d>q.l[i])d-=q.l[i++];const u=clamp(d/(q.l[i]||1),0,1);pos.copy(q.pts[i]).lerp(q.pts[i+1],u);if(q.pts[i].pile||q.pts[i+1].pile)pos.y+=6.4*u*(1-u);return pos},on=k=>order.filter(i=>F.of(k,i).on),pick=(k,n)=>{const l=on(k).filter(i=>F.of(k,i).busy>.02);return lanes[l[n%l.length]??1]},slot=(l,n)=>{const v=l[clamp(n,0,l.length-1)].clone();v.pile=true;return v};
 const came=()=>go('in',[V(-25.2,0,2.4),V(-22,0,2.4),slot(slots.door,Math.floor(s.door)-1)]);
 const passed=n=>{const a=slot(slots.door,Math.floor(s.door)),z=pick('mill',n)+2.4,b=slot(slots.cell,Math.floor(s.buffer)-1);go('mid',[a,V(-15.2,0,a.z),V(-15.2,0,z),V(-8.2,0,z),V(-8.2,0,b.z),b])};
 const made=(n,m,kind)=>{const a=slot(slots.cell,Math.floor(s.buffer)),z=pick('cell',n)+4.2,b=slot(slots.out,m);go('out',[a,V(-2.2,0,a.z),V(-2.2,0,z),V(15.8,0,z),V(15.8,0,b.z),b],kind)};
 // Words that follow from what stands on the floor.
 function comment(){
  if(st.test)return;const w=Math.round(f.grows);
  if(!o.provers)return ctx.say('Nobody passes a first part. Nothing moves.','Every new design needs one part cut slowly and checked, before a cell may make the rest.');
  if(!o.cells)return ctx.say('First parts, and no cell behind them.','Now everything waits for a cell.');
  if(!o.plan)return ctx.say('No trusted plan. A person writes each one by hand.',`Four more hours for every design. ${o.provers>1?o.provers+' first-part mills pass':'One first-part mill passes'} only ${Math.round(passes(o.provers,o))} a week.`);
  if(!o.alone&&f.atCells>.5)return ctx.say('The cells stop when people go home.',`${o.cells>1?o.cells+' cells make':'One cell makes'} ${Math.round(f.made)} orders a week, not ${Math.round(Math.min(f.ready,cuts(o.cells)))}. The rest wait.`);
  if(f.limit==='first')return o.cells>1?ctx.say('Another cell. The pile does not care.',`First parts are the limit. The extra cell stands idle and costs about ${dollars(darkYear)} a year.`):ctx.say('100 new designs a week. Where do they wait?',`One first-part mill passes ${Math.round(f.passed)}. So ${w} more wait every week.`);
  if(f.limit==='cells')return ctx.say('First parts get through. Now they wait for a cell.',`One cell makes ${Math.round(f.made)} orders a week.`);
  const idle=f.dark?`But ${f.dark} cell${f.dark>1?'s stand':' stands'} idle.`:'';if(s.door+s.buffer>12)ctx.say(o.provers===2?'A second first-part mill. Now the pile shrinks.':'Now the pile shrinks.',idle||`${['','One','Two','Three'][o.provers]} of them pass up to ${Math.round(passes(o.provers,o))} a week. The limit was never the cells.`);else balanced(idle)}
 function balanced(idle=''){ctx.say('A hundred in, a hundred out.',idle||`About ${money(f.profit).slice(1)} a year, our estimate, if both switches below stay on.`);if(!f.dark)ctx.stamp(`${o.cells} cells and ${o.provers} first-part mills keep up with ${asked} designs a week. An estimate.`)}
 // A low window has no room for sliders and four numbers.
 const low=()=>innerWidth>760&&innerHeight<720,tight=low,bump=k=>{const n=o[key(k)];set(k,n>=N?0:n+1);change()};
 const change=()=>{st.since=0;st.level=false;comment()};
 // Where to stand --------------------------------------------------------------------------
 const up=.33,shots={floor:shotOf([-50.5,44.6,36],[1.3,0,3.6],32,{up,tall:.98,shift:[.1,.03]}),first:shotOf([-37,18.5,17.5],[-12.3,0,1.8],33,{up,tall:.85,shift:[.105,.02]}),cells:shotOf([-15,21,29],[4.6,0,2.4],33,{up,tall:.85,shift:[.1,.02]}),test:shotOf([2,17,21],[17.2,0,.6],33,{up,tall:.85,shift:[.1,.02]})};
 const stand=(v,sec=2.4,own=false)=>{if(st.own&&!own||v===st.view)return;st.view=v;ctx.eye.go(shots[v],sec)};
 // The first test: fifty orders with a promised day -----------------------------------------
 function trial(){st.test=true;st.i=plays.length-1;st.wait=12;st.dark=false;st.shown=st.late=0;st.tw=.4;fly.length=0;Object.assign(o,{plan:true,alone:true});set('cell',Math.max(2,o.cells));set('mill',Math.max(2,o.provers));f=flow(o);s.door=s.buffer=0;st.own=false;stand('test',2.6);ctx.say(`The first test: ${test.orders} orders, ${test.pass} on the promised day.`,'Not run yet. This is what a pass would look like.')}
 function back(){st.test=false;fly.length=0;s=start(16);st.leave=0;st.own=false;stand('floor');change()}
 // Hands off: each step sets the whole hall, so it can start again from anywhere.
 const plays=[
  [10,()=>{setAll(1,1);stand('floor')}],[9.5,()=>{setAll(2,1);stand('cells')}],[11,()=>{setAll(2,2);stand('first')}],[8,()=>{setAll(2,2);stand('floor');balanced()}],
  [8.5,()=>{setAll(2,2,false);stand('first')}],[8.5,()=>{setAll(2,2,true,false);stand('cells')}],[12,trial],[1e9,()=>{if(!st.test)return;ctx.hint("Fifty orders is a small test. It can't tell 80% from 95%.");later=5}]];let later=0;
 function setAll(c,m,plan=true,alone=true){if(st.test)back();set('cell',c);set('mill',m);o.plan=plan;o.alone=alone;f=flow(o);change()}
 // Hands on the picture -----------------------------------------------------------------------
 const plane=new T.Plane(V(0,1,0),0),hit=V(),bx=new T.Box3(),ground=p=>p.ray.ray.intersectPlane(plane,hit)?hit.clone():null,half={cell:[7,3.5],mill:[2.4,2.4]};
 const under=p=>{let best=null,d=1e9;for(const t of F.things){if(!t.show||t.i===N&&st.yard<.5)continue;const [a,b]=half[t.k];bx.min.set(t.pos.x-a,0,t.pos.z-b);bx.max.set(t.pos.x+a,3.3,t.pos.z+b);if(p.ray.ray.intersectBox(bx,hit)){const q=hit.distanceTo(p.ray.ray.origin);if(q<d){d=q;best=t}}}return best};
 const free=(k,g,r=7.5)=>{let b=null,d=r;for(let i=0;i<N;i++){const q=place[k][i].distanceTo(g);if(!F.of(k,i).on&&q<d){d=q;b=i}}return b},empty=p=>{const g=ground(p);if(!g)return null;for(const k of ['cell','mill'])for(let i=0;i<N;i++){const [a,b]=half[k],q=place[k][i];if(!F.of(k,i).on&&Math.abs(g.x-q.x)<a&&Math.abs(g.z-q.z)<b+1)return [k,i]}return null},hot=(k,i)=>{for(const a of ['cell','mill'])F.pads[a].forEach((p,j)=>p.userData.hot=a===k&&j===i)};
 // The range the first test could prove.
 function panel(){
  if(st.test)return {time:`${st.shown} of ${test.orders} orders`,vars:{},html:`<b class="clock"></b><div role="img" aria-label="With 45 of 50, the true share is between ${Math.round(least*100)} and ${Math.round(most*100)} percent" style="position:relative;height:12px;border-radius:6px;background:#ffffff18;margin:4px 0 8px"><i style="position:absolute;left:${least*100}%;width:${(most-least)*100}%;top:0;bottom:0;border-radius:6px;background:#35dfc0"></i><i style="position:absolute;left:${test.pass/test.orders*100}%;top:-4px;bottom:-4px;width:3px;margin-left:-1px;border-radius:2px;background:#fff"></i></div><span>${test.pass} of ${test.orders} would mean the true share is between ${Math.round(least*100)}% and ${Math.round(most*100)}%.</span>`};
  return null}
 const pile=n=>n>200?'Over 200':String(Math.round(n)),switches=when=>[{id:'plan',type:'button',label:'Trusted plan',text:()=>'Trusted plan: '+(o.plan?'on':'off'),run(){o.plan=!o.plan;tally();D.tick({gain:.12});change()},when},{id:'alone',type:'button',label:'Works at night',text:()=>'Works at night: '+(o.alone?'on':'off'),run(){o.alone=!o.alone;tally();D.tick({gain:.12});change()},when}];
 const R={scene:sc,shots,start:'floor',limits:{x:.45,y:.25,zoom:.45},st,o,F,length:84,get s(){return s},trial,add,set,
  look:()=>({exposure:1.22,bloom:.08,aperture:st.view==='floor'?.002:.004,maxBlur:.004,vignette:.28}),
  hero:()=>V(-4,1,1),
  back:{how:'A drawing comes in with a promised day. One part is cut slowly while a person watches, then checked. After that a cell makes the rest, day and night. An order we have made before skips the first part and goes straight to a cell.',
   hard:'A hundred new designs is a hundred chances to be wrong. One person passes about one design an hour. And we would pay for every idle machine, every scrapped part and every late day.',
   worth:`Our estimate: two cells and two first-part mills, kept full, earn about ${money(flow({cells:2,provers:2}).profit).slice(1)} a year before sales, design and scrap. Without a trusted plan the same hall loses money. There are no customers yet.`},
  controls:[{id:'cells',type:'range',label:'Cells',min:0,max:N,step:1,get:()=>o.cells,set:v=>{set('cell',v);change()},text:()=>`${o.cells} cell${o.cells===1?'':'s'}`,when:()=>!st.test&&!tight()},{id:'mills',type:'range',label:'First-part mills',min:0,max:N,step:1,get:()=>o.provers,set:v=>{set('mill',v);change()},text:()=>`${o.provers} mill${o.provers===1?'':'s'}`,when:()=>!st.test&&!tight()},
   ...['cell','mill'].map(k=>({id:'more-'+k,type:'button',label:k==='cell'?'Cells':'First-part mills',text:()=>`${k==='cell'?'Cells':'First-part mills'}: ${o[key(k)]}`,run(){bump(k)},when:()=>!st.test&&tight()})),
   ...switches(()=>!st.test),{id:'test',type:'button',label:'The first test',run:trial,when:()=>!st.test},{id:'back',type:'button',label:'Back to the hall',run:back,when:()=>st.test}],
  views:{list:[['floor','Floor'],['first','First parts'],['cells','Cells']],get:()=>st.view,set(v){st.own=true;st.view='';stand(v,1.9,true)}},
  rows(){
   if(st.test)return low()||small?[['On the promised day',`${st.shown-st.late}, and ${st.late} late`,'good'],['It would not show','that the hall pays']]:[['On the promised day',String(st.shown-st.late),'good'],['Late',String(st.late),st.late>test.orders-test.pass?'bad':''],['It would show','our dates can be trusted'],['It would not show','that the hall pays']];
   const off=[...(o.plan?[]:[['Plans written by hand',`${byHand} h each, not ${forgeCost.plan}`,'bad']]),...(o.alone?[]:[['Cells at night','Stand still','bad']])];
   return [...off,...(off.length>1||small&&off.length||low()?[]:[['First parts passed',`${Math.round(f.passed)} a week`,f.limit==='first'?'bad':'good']]),...(low()&&off.length?[]:[['Orders made',`${Math.round(f.made)} a week`,f.grows<.5?'good':'bad']]),['Money a year',money(f.profit),f.profit<0?'bad':'good']]},
  panel,
  pins(){
   if(st.test)return st.shown<test.orders?[]:[{at:V(17.5,.7,-3.6),text:`${test.pass} on the day`,kind:'good',up:26},{at:slot(slots.out,late[4]).clone().setY(1),text:`${test.orders-test.pass} late`,kind:'bad',up:34}];
   const l=[],n=Math.floor(s.door)-moving('in'),b=Math.floor(s.buffer)-moving('mid');if(st.view!=='cells')l.push({at:V(st.view==='first'?-17:-18.6,n>150?2:n>100?1.4:.8,st.view==='first'?.5:2.4),text:n>6?`${pile(n)} wait for a first part`:n>0?'Hardly a wait':'No wait',kind:n>6?'bad':'good',up:52});
   if(b>6)l.push({at:V(-5.1,.8,2.4),text:`${pile(b)} wait for a cell`,kind:'bad',up:st.view==='floor'?96:60});
   const idle=[...F.things].reverse().find(t=>t.k==='cell'&&t.on&&t.busy<.02&&t.lift<.5);if(st.dark&&idle)l.push({at:V(idle.pos.x+2,3.4,idle.pos.z-1),text:'Everybody went home',kind:'bad',up:24});else if(idle&&b<6)l.push({at:V(idle.pos.x+2,3.4,idle.pos.z-1),text:`Idle: ${dollars(darkYear)} a year`,kind:'bad',up:24});
   if(st.view==='floor'&&!st.moved&&!st.acting&&st.yard>.9)l.push({at:V(spare.cell.x,3.4,spare.cell.z-1),text:'Drag one in',up:18});
   if(st.view==='first'&&!st.dark&&on('mill').length){const i=on('mill')[0];l.push({at:V(place.mill[i].x-.5,1.8,place.mill[i].z+3.5),text:o.plan?'Watches every first part':'Writes the plan too',kind:o.plan?'':'bad',up:small?52:20})}
   return l},
  enter(){Object.assign(st,{i:0,wait:0,e:0});ctx.say('100 new designs a week. Where do they wait?',`Amber waits, mint moves. ${Math.round(f.grows)} more wait every week.`)},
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
    if(!st.acting&&!st.test&&st.e>13)st.i=Math.max(st.i,f.grows<.5?4:o.cells>1?2:1);if(!st.acting)st.own=false;st.acting=true}else if(idle<1)st.acting=false;
   if(st.acting&&(st.wait-=dt)<=0){const [w,run]=plays[st.i];st.wait=w;st.i=Math.min(st.i+1,plays.length-1);run()}
   if(later&&(later-=dt)<=0){later=0;ctx.done()}
   if(st.test){st.tw-=dt;if(st.tw<=0&&st.shown+moving('out')<test.orders){st.tw=.11;const n=st.shown+moving('out');made(n,n,late.includes(n)?'wait':'go')}rate={first:1.6,cells:1.6}}
   else{// The clock runs faster while a pile is being worked off, and slower when the cells need
    // people: then each night is shown, and everything stops in it.
    const calm=f.grows<.5&&s.door+s.buffer>5,v=calm?2.1:o.alone?1:.6,h=Math.min(dt,.1)*v*168/week,a={...s};st.dark=!o.alone&&s.t%24>=shift;step(s,h,{...o,cells:st.dark?0:o.cells,alone:true,even:o.alone});
    rate.first=st.dark?0:(s.passed-a.passed)/(passes(1,o)/(o.alone?168:watch)*h);rate.cells=(s.made-a.made)/(cuts(1)/168*h);
    if(Math.floor(s.came)>Math.floor(a.came))came();if(Math.floor(s.passed)>Math.floor(a.passed))passed(Math.floor(s.passed));
    if(Math.floor(s.made)>Math.floor(a.made)){made(Math.floor(s.made),st.out||0);st.out=(st.out||0)+1}
    if(Math.floor(s.t/168)>Math.floor(a.t/168))st.leave=.001;
    if(calm)st.level=false;else if(!st.level&&f.grows<.5&&o.cells&&!f.dark&&st.since>3&&!st.acting){st.level=true;balanced()}}
   for(const [k,r] of [['cell','cells'],['mill','first']])on(k).forEach((i,n)=>F.of(k,i).busy=damp(F.of(k,i).busy,clamp(rate[r]-n,0,1),6,dt));
   for(let i=fly.length;i--;){const q=fly[i];q.d+=dt*(st.test?15:s.door+s.buffer>5&&f.grows<.5?13:9);if(q.d>=q.n){fly.splice(i,1);if(st.test&&q.leg==='out'){st.shown++;if(q.kind==='wait')st.late++;if(st.shown===test.orders)D.ring({gain:.12})}}}
   // Draw the piles, less whatever is still on its way to them.
   P.start();for(let i=0,n=Math.min(slots.door.length,Math.floor(s.door)-moving('in'));i<n;i++)P.put(slots.door[i],'wait');for(let i=0,n=Math.min(slots.cell.length,Math.floor(s.buffer)-moving('mid'));i<n;i++)P.put(slots.cell[i],'wait');
   if(st.test){for(let i=0;i<st.shown;i++)P.put(slots.out[i],late.includes(i)?'wait':'go')}
   else{if(st.leave){st.leave+=dt;if(st.leave>1.1){st.leave=0;st.out=moving('out')}}const n=Math.min(slots.out.length,(st.out||0)-moving('out')),x=st.leave**2*14;for(let i=0;i<n;i++){pos.copy(slots.out[i]);pos.x+=x;P.put(pos,'go')}}
   for(const q of fly)P.put(at(q),q.kind);P.end();
   st.yard=damp(st.yard,st.view==='floor'&&!st.test||F.things.some(t=>t.held)?1:0,4,dt);for(const w of F.bring)w.visible=st.yard>.5;F.update(dt,st.e,{plan:o.plan,yard:st.yard,home:st.dark});st.night=damp(st.night,st.dark?1:0,7,dt);S.sun.intensity=3.1-1.7*st.night;sc.environmentIntensity=1.35-.45*st.night;S.tick()}
 };return R
}
