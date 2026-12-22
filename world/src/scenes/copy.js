import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,mint,amber} from '../engine/forge.js';
import {makeCloud,CRATEZ,MOST} from './copy-pieces.js';
import {crates,floor,place,middle} from './copy-hall.js';
import {world,onMap} from './copy-map.js';
import {share,whole,crate,byKey,why,one,cutDays,cutWeeks,crateWeeks,step,full,cellsAt,cellAt,roundOf,hallsIn,sites,spare,doubling} from '../sim/copy.js';
// A factory that makes factories. One FORGE cell comes apart in the air and every piece
// says who could make it. Then the cell is copied: what it cuts itself is soon done, what
// has to be bought comes in one crate, and the crate sets the pace. At last the floor turns
// into a map, with a hall near each place that needs one. Weights, prices and weeks are in
// sim/copy.js, and all of them are estimates.
const {clamp,lerp,damp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),pct=x=>Math.round(x*100)+'%',n0=v=>Math.round(v).toLocaleString('en-US'),kinds=['A','B','C'],weeks=v=>(v=Math.round(v))+(v===1?' week':' weeks'),days=v=>(v=Math.round(v))+(v===1?' day':' days');
const WHO={A:['Cut here today','#35dfc0','Cut here'],B:['With bigger shops','#e6edf0','Bigger shops'],C:['Has to be bought','#ffa14a','Bought']};
// Shares as whole numbers that add up to a hundred.
const part=(k,q)=>k==='B'?(Math.round(share('AB',q)*100)-Math.round(share('A',q)*100))/100:share(k,q);
export async function make(ctx){
 const S=stage(ctx,{fade:44,fog:.009,sun:3.2,env:1.25,floor:0x1c2a33}),sc=S.scene,D=ctx.sound,small=ctx.small,cloud=await makeCloud(ctx,{x:-.6,lift:.33,arm:[1.24,1.42,2.3,0,0,-2.3]}),u=cloud.uni,A=u.cA.value,B=u.cB.value,C=u.cC.value;
 const F=floor(),box=crates(MOST),land=world(small);sc.add(cloud.root,F.root,box.root,land.root);S.ground.material.transparent=true;S.ground.renderOrder=-.5;
 for(let i=0;i<MOST;i++){const [x,z]=place(i),p=i?place(i-2**roundOf(i)):[0,0];A[i].set(x,z,i?0:1,0);B[i].set(p[0]-x,p[1]-z,1,1)}
 const st={mode:'',t:0,e:0,open:0,want:0,tint:V(),pack:0,week:0,o:{crate:crateWeeks,cut:cutWeeks},far:0,n:sites.length,hallT:0,mine:false,view:'',own:false,acted:false,seen:0,held:null,over:0,off:V(),to:V(),wake:Array(MOST).fill(0),told:-1};
 // Where to stand.
 const up=.31,shots={whole:shotOf([-8.4,6.2,23.6],[.2,1.2,.2],33,{shift:[.072,0],up,tall:1.15}),pieces:shotOf([5.6,5.1,17.2],[2.3,2.35,.6],36,{shift:[.05,0],up,tall:.8}),crate:shotOf([-6.4,9.4,24],[.3,.9,1.9],33,{shift:[.08,0],up,tall:1.1}),
  two:shotOf([-20.5,17,30.6],[8.2,.2,1.4],34,{shift:[.118,0],up,tall:1.15}),rows:shotOf([-22,34.5,39.5],[8,0,-15],36,{shift:[.062,0],up:.36,tall:1.15}),halls:shotOf([1,615,512],[21,0,72],36,{shift:[.09,0],up:.35,tall:.85})};
 // These are framed for 16 to 9. A narrower window beside the words needs a step back.
 const back=v=>{const a=innerWidth/innerHeight,t=clamp(1.45-a,0,1);const w=Math.max(0,ctx.eye.words-.37);return innerWidth<=760?1:v==='whole'||v==='crate'?1+w*2:Math.max(1,(1+w*1.2)*1.78/a/(1+t*shots[v].tall)/(1+t*.18))},framed=v=>{const o=shots[v],k=st.k=back(v);return k===1?o:{...o,eye:o.eye.clone().sub(o.at).multiplyScalar(k).add(o.at)}};
 const away=v=>shots[v].eye.distanceTo(shots[v].at)*back(v)*(1+clamp(1.45-innerWidth/innerHeight,0,1)*shots[v].tall);
 const stand=(v,s=2.6,own=false)=>{if(st.own&&!own||v===st.view)return;st.view=v;ctx.eye.go(framed(v),s)};
 // A low window has room for fewer words and levers.
 const low=()=>innerWidth>760&&innerHeight<720,tiny=()=>innerWidth>760&&innerHeight<600;
 const apart=()=>['apart',...kinds,'pull'].includes(st.mode),copying=()=>['grow','full','halls','end'].includes(st.mode),hall=()=>st.mode==='grow'||st.mode==='full',atlas=()=>st.mode==='halls'||st.mode==='end';
 const chord=i=>[392,494,587].slice(0,i+1).forEach((f,j)=>D.hit([[f,1.3,.5],[f*2.01,.7,.18]],{gain:.06,snap:0,delay:j*.07}));
 // The story: each part says one thing and hands over to the next.
 const story={
  whole(){stand('whole');ctx.say('Could this cell make another one?','Three mills and a robot. Drag it apart.')},
  apart(){st.want=1;stand('pieces',3.4);ctx.say(`About ${n0(Math.round(whole.pieces/100)*100)} pieces. Who could make each one?`,'One mill of three. Figures are our estimates.');D.play('release1',{gain:.2});D.play('metal2',{gain:.12,delay:.3})},
  A(){color(0);ctx.say('Mint: this cell could cut it today.',`Jaws, brackets, plates. Only ${pct(share('A','kg'))} of the weight.`)},
  B(){color(1);ctx.say('White: we could, with bigger shops beside it.','A foundry, a big mill and a sheet metal shop.')},
  C(){color(2);st.next=0;ctx.say('Amber: somebody has to be paid for it.','Bearings, motors, chips and glass.')},
  pull(){if(st.want<.6)st.want=1;st.tint.setScalar(1);stand('pieces',2);ctx.say('Pull any piece. It says who could make it.','Doubt us. Every piece has a reason.');st.next=1},
  pack(){stand('crate',2.6);ctx.say('What we have to buy fits in one crate.','The rest stands there and cannot move.');D.play('metal1',{gain:.16});D.play('metal3',{gain:.12,delay:.9})},
  grow(){st.week=0;st.told=-1;st.own=false;stand('two',2.8)},
  full(){st.week=full(st.o);st.mine||=st.o.crate!==crateWeeks||st.o.cut!==cutWeeks;stand('rows',2.6);ctx.say(verdict(),tiny()?'Move the lever and see.':'Change either one and see what moves.');chord(2)},
  halls(){st.own=false;st.hallT=0;st.week=full(st.o);stand('halls',4)},
  end(){ctx.say('What if nothing can be delivered at all?','No crate, no spare parts, nobody to phone.');ctx.stamp('1 cell became 8, at the pace of the crates');ctx.done()}};
 // Lines that wait until there is something to see: [seconds, what to say].
 const later={grow:[.9,()=>ctx.say(st.o.crate===crateWeeks?`Cutting a copy takes ${n0(st.o.cut*7)} days. Its crate takes half a year.`:`Cutting a copy takes ${days(st.o.cut*7)}. Its crate takes ${weeks(st.o.crate)}.`,'Our guess, if the bigger shops beside it keep up.')],
  halls:[2.5,()=>ctx.say('Then a hall near each place that needs one.','None of these exist. The years are our guess.')]};
 const next={whole:'apart',apart:'A',A:'B',B:'C',C:'pull',pull:'pack',pack:'grow',full:'halls',halls:'end'},last={whole:5.5,apart:4.3,A:4.6,B:4.6,C:10.8,pull:5.9,pack:6.4,full:5.4,halls:10};
 // The faster crate was only shown. Unless somebody moved the lever, the story goes back to half a year.
 function to(m){if(st.mode==='full'&&m!=='grow'&&m!=='full'&&!st.mine){const f=st.week/full(st.o);st.o={...st.o,crate:crateWeeks};st.week=f*full(st.o)}st.mode=m;st.t=0;st.age=0;st.due=later[m];if(!apart()){let_go();st.want=0}if(m!=='pull')st.tint.set(0,0,0);story[m]()}
 function color(i){if(st.want<.6)st.want=1;let_go();st.tint.set(+(i===0),+(i===1),+(i===2));stand('pieces',2);chord(i)}
 // Pulling one piece out: it comes towards you and gives its name and its reason.
 function let_go(){if(st.held){st.held=null;cloud.hold(null)}st.to.set(0,0,0)}
 function hold(a){st.held=a;st.off.set(0,0,0);cloud.hold(a,1);st.to.copy(ctx.eye.cam.position).sub(cloud.where(a)).multiplyScalar(clamp(.16/a.half.length(),.1,.28)).add(V(0,.25,0));const r=byKey[a.key];ctx.say('Pull any piece. It says who could make it.',r?`${small?one[a.key]:'In the whole cell'}: ${n0(r.pieces)} like it, ${n0(r.kg)} kg, about $${r.cost},000.`:'Hundreds of them, too cheap to count here.');D.play(['metal1','metal2','metal3'][st.seen++%3],{gain:.22,rate:a.half.length()>.5?.8:1.25})}
 const pickOne=(key,k,f)=>cloud.all.filter(a=>a.lit&&a.key===key&&a.k===k).sort((a,b)=>f(b)-f(a))[0],big=a=>a.half.length(),screen=a=>a.home.z*2+a.half.length();
 const show=[pickOne('control',1,screen),pickOne('table',1,big),pickOne('jaw',1,big),pickOne('motor',1,big),pickOne('rail',1,a=>a.half.y),pickOne('arm',3,big),pickOne('bracket',1,a=>a.half.y-Math.abs(a.home.z+1)*.1)].filter(Boolean);
 function pullNext(){if(st.mode!=='pull')to('pull');st.t=0;st.next=99;hold(show[st.seen%show.length])}
 const marks={A:[['Vise jaws',pickOne('jaw',1,big)],['Brackets',pickOne('bracket',1,a=>a.home.x*.5+a.half.y)],['Carriage plate',pickOne('plate',3,a=>a.home.x)]],B:[['Sheet covers',pickOne('skin',1,a=>a.home.y*.2+a.half.x)],['Castings',pickOne('cast',1,a=>-a.home.y+a.half.x)],['Robot castings',pickOne('arm',3,a=>a.home.y)]],C:[['Bearings',pickOne('bearing',1,a=>a.home.y)],['Motors',pickOne('motor',1,a=>a.home.y)],['Screens and chips',pickOne('control',1,screen)],['Glass',pickOne('glass',1,a=>a.half.length())]]};
 // The clock. Weeks of waiting pass quickly, cutting and unpacking slowly enough to see.
 function tickWeeks(dt){
  const s=step(st.o),c=Math.min(st.o.cut,s),lag=Math.min(2.6,s*.12),r=Math.min(2,Math.floor(st.week/s+1e-9)),x=st.week-r*s,sec=r?[1.2,1.3,.9,1]:[2.8,3.2,1.7,1.9],at=[0,c,Math.max(c,s-2.2*lag),Math.max(c,s-1.1*lag),s];let k=0;while(k<3&&x>=at[k+1]-1e-6)k++;
  st.week=Math.min(full(st.o),st.week+Math.max(.02,(at[k+1]-at[k])/sec[k])*dt);
  if(r!==st.told){st.told=r;if(r===1){stand('rows',4);ctx.say('Two make four, then four make eight.',st.o.cut>st.o.crate?'Each round waits for the cutting.':'Each round waits for its crates.')}}
  if(st.week>=full(st.o)-1e-6)to('full')
 }
 const verdict=()=>st.o.cut>st.o.crate?'The hall is full. Now cutting sets the pace.':'The hall is full. Crates set the pace, not cutting.';
 const note=()=>{const {crate:c,cut}=st.o,n=Math.round(full(st.o)),h=cut>c?`Now cutting is the slow part. It takes ${n} weeks.`:c===crateWeeks?`Cutting at another speed changes nothing: still ${n} weeks.`:`A crate every ${c===1?'week':weeks(c)} fills the hall in ${n}, not ${Math.round(full())}.`;st.mode==='full'?ctx.say(verdict(),h):ctx.hint(h)};
 // A lever moves while the hall keeps its place in the story.
 const set=(k,v)=>{const f=st.week/full(st.o);st.o={...st.o,[k]:v};st.week=f*full(st.o);note()};
 const act=f=>()=>{st.acted=true;f()};
 // The panel: who makes what, then the weeks.
 const cell=(v,c)=>`<span style="display:block;text-align:right">${pct(v)}<i style="display:block;height:4px;margin-top:3px;border-radius:2px;background:linear-gradient(90deg,${c} ${v*100}%,#ffffff14 0)"></i></span>`,grid='display:grid;grid-template-columns:minmax(0,1.7fr) repeat(3,minmax(0,1fr));gap:10px;align-items:center;width:100%';
 const table=()=>`<div style="${grid};font-size:12px;padding:0 8px 4px;color:#93a1a8"><span>Share of</span><span style="text-align:right">weight</span><span style="text-align:right">pieces</span><span style="text-align:right">cost</span></div>${kinds.map((k,i)=>{const on=st.mode===k;return `<button type="button" id="k-${k}" data-kind="${k}" aria-pressed="${on}" style="${grid};padding:${small||low()?3:6}px 8px;margin-top:${small||low()?3:4}px;border-radius:8px;font-size:13px;font-weight:650;text-align:left;color:#f3f6f6;background:${on?'#ffffff1f':'#ffffff0a'}"><span style="color:${WHO[k][1]}">${WHO[k][small?2:0]}</span>${['kg','pieces','cost'].map(q=>cell(part(k,q),WHO[k][1])).join('')}</button>`}).join('')}`;
 const lanes=()=>{const s=step(st.o),n=Math.max(full(),full(st.o)),c=Math.min(st.o.cut,s),bar=(a,b,k)=>`<i class="${k}" style="left:${(a/n*100).toFixed(2)}%;width:${Math.max(.6,(b-a)/n*100).toFixed(2)}%"></i>`;return `${st.mode!=='grow'?'':'<b class="clock"></b>'}<div class="lanes" style="margin-bottom:6px">${['1 to 2','2 to 4','4 to 8'].map((t,i)=>`<p>${t}<span>${bar(i*s,i*s+c,'')}${s>c?bar(i*s+c,i*s+s,'down'):''}</span></p>`).join('')}<u></u></div>`};
 const panel=()=>apart()?{html:table(),vars:{}}:hall()&&!((small||low()||innerHeight<790)&&st.mode!=='grow')?{html:lanes(),time:`Week ${Math.floor(st.week+.01)}`,vars:{'--t':(st.week/Math.max(full(),full(st.o))).toFixed(4)}}:null;
 const pressed=e=>{const b=e.target.closest?.('[data-kind]');if(!b)return;globalThis.forge?.touch?.();st.acted=true;const id=b.id,keys=e.detail===0;to(b.dataset.kind);if(keys)setTimeout(()=>document.getElementById(id)?.focus({preventScroll:true}),180)};
 const right=V(),high=V(),pin=(at,text,kind,upBy)=>({at,text,kind,up:upBy});
 const R={scene:sc,shots,start:'whole',limits:{x:.7,y:.3,zoom:.4},st,cloud,to,hold,length:98,
  look:()=>({exposure:1.45,bloom:.07,aperture:apart()?.002:.0015,maxBlur:.004,vignette:.24}),hero:()=>st.far>.5?V(middle[0],2,middle[1]):V(0,1.5,0),
  back:{how:'The cell sorts its own list of pieces: what it cuts, what a foundry, big mill and sheet shop would add, what must be bought. Every weight, price and week is our estimate. We assume those shops keep up.',
   hard:`Alone, a cell makes ${pct(share('A','kg'))} of its own weight. With bigger shops beside it, ${pct(share('AB','kg'))}. The crate still holds ${pct(share('C','cost'))} of the cost. Assembly and testing need people, and we left that time out.`,
   worth:`If it works, a hall starts small and fills itself, close to those who need parts. Money is the harder brake. If a cell can spare $${spare},000 a year, it needs about ${Math.round(doubling()*12)} months to pay for the next.`},
  controls:[{id:'open',type:'range',label:'Pull it apart',min:0,max:100,step:5,get:()=>Math.round(st.want*20)*5,set:v=>{st.acted=true;st.want=v/100;if(st.mode==='whole'&&v>=60)to('apart')},text:()=>Math.round(st.want*100)+'%',when:()=>st.mode==='whole'||apart()&&!small&&!low()},
   {id:'pull',type:'button',label:'Pull a piece',run:act(pullNext),when:()=>apart()&&!tiny()},{id:'pack',type:'button',label:'Pack the crate',run:act(()=>to('pack')),when:()=>apart()&&!tiny(),tone:'main'},{id:'grow',type:'button',label:'Make a copy',run:act(()=>to('grow')),when:()=>st.mode==='pack',tone:'main'},
   {id:'crate',type:'range',label:'A crate takes',min:1,max:52,step:1,get:()=>st.o.crate,set:v=>{st.acted=st.mine=true;set('crate',v)},text:()=>weeks(st.o.crate),when:()=>hall()&&!((small||low())&&st.mode==='grow')},{id:'cut',type:'range',label:'Cutting a copy takes',min:2,max:60,step:1,get:()=>Math.round(st.o.cut*7),set:v=>{st.acted=st.mine=true;set('cut',v===Math.round(cutDays)?cutWeeks:v/7)},text:()=>days(st.o.cut*7),when:()=>st.mode==='full'&&!tiny()},
   {id:'many',type:'range',label:'Halls',min:1,max:sites.length,step:1,get:()=>st.n,set:v=>{st.acted=true;st.n=v},text:()=>st.n+(st.n===1?' hall':' halls'),when:atlas},
   {id:'again',type:'button',label:'Fill the hall again',run:act(()=>to('grow')),when:()=>st.mode==='full'||atlas()&&!tiny()},{id:'halls',type:'button',label:'See more halls',run:act(()=>to('halls')),when:()=>st.mode==='full',tone:'main'},{id:'hall',type:'button',label:'Back to one hall',run:act(()=>{st.own=false;to('full')}),when:()=>atlas()&&!tiny()}],
  views:{list:[['cell','Cell'],['pieces','Pieces'],['copies','Copies']],get:()=>st.mode==='whole'?'cell':apart()||st.mode==='pack'?'pieces':'copies',set(v){st.acted=true;st.own=false;to({cell:'whole',pieces:'pull',copies:st.week>=full(st.o)-.01?'full':'grow'}[v])}},
  rows(){
   if(st.mode==='whole')return [...(tiny()?[]:[['This cell weighs',`about ${n0(whole.kg/1000)} tonnes`],['Pieces, without screws',`about ${n0(Math.round(whole.pieces/100)*100)}`]]),['What they cost',`about $${whole.cost},000`]];
   if(st.mode==='pack')return [...(tiny()?[]:[['In the crate',`${n0(crate.pieces)} pieces, ${(crate.kg/1000).toFixed(1)} tonnes`]]),...(small?[]:[['Share of the weight',pct(share('C','kg'))]]),['Share of the cost',pct(share('C','cost')),'bad']];
   if(atlas()){const h=hallsIn(st.n,st.o),y=v=>v<.75?weeks(v*52):(v=Math.round(v*2)/2)+(v===1?' year':' years');return [...(low()?[]:[['Cells in them',String(h.cells)]]),[st.o.cut>st.o.crate?'If only cutting sets the pace':'If only crates set the pace',y(h.crates)],['If each cell must pay for the next',y(h.money),h.money>h.crates?'bad':''],...(low()||small?[]:[['Built so far','None']])]}
   if(!hall())return [];const wait=Math.max(0,step(st.o)-st.o.cut),n=cellsAt(st.week,st.o);return [...(st.mode!=='grow'||low()&&!tiny()?[]:[['Cells running',`${n} of ${MOST}`,n===MOST?'good':'']]),...(innerWidth>760&&innerHeight<790&&st.mode==='grow'||tiny()?[]:[['Hall full after',weeks(full(st.o))]]),...(small||low()?[]:[['A copy waits for its crate',wait*7<1?'not at all':wait<2?days(wait*7):weeks(wait),wait?'bad':'good']])]},
  panel,
  pins(){
   const at=a=>cloud.where(a).add(a===st.held?st.off:V());
   if(st.held)return [pin(at(st.held).add(V(0,Math.min(.6,st.held.half.y*.7),0)),small?why[st.held.key]:`${one[st.held.key]}: ${why[st.held.key].charAt(0).toLowerCase()+why[st.held.key].slice(1)}`,['good','','bad'][st.held.kind],small?8:34)];
   if(kinds.includes(st.mode)&&st.open>.85)return marks[st.mode].filter((_,i)=>st.mode!=='C'||st.t>2+i*.9&&(innerWidth>=1360||(st.t<5.6?st.t<2.9+i*.9:i===1||i===2))).map(([t,a])=>pin(at(a).add(V(0,a.half.y*.6,0)),t,st.mode==='A'?'good':st.mode==='C'?'bad':'',30));
   if(st.mode==='pack'&&st.pack>.8)return [pin(V(0,2.9,CRATEZ),'One crate, bought','bad',30),...(tiny()?[]:[pin(V(2.2,2.9,-1),'What we could make','',52)])];
   if(st.mode==='grow'){const s=step(st.o),r=roundOf(2*cellsAt(st.week,st.o)-1),x=st.week-r*s,i=2**r,[px,pz]=place(i),c=cellAt(i,st.week,st.o);if(i>=MOST||st.t<2.6)return [];return [c.near>.6&&c.unpacked<1?pin(V(px+(1-ease(c.near))*34,3,pz+CRATEZ),c.unpacked>0?'Being fitted':'The crate','bad',34):c.cut<1?pin(V(px,3.2,pz),'Cutting its own pieces','good',tiny()?12:34):pin(V(px,3.2,pz),'Waiting for its crate','bad',tiny()?12:34)]}
   // On the map: the first hall, and three of the places that wait.
   if(atlas()&&st.far>.6)return [...(st.hallT>2.5||ctx.still?[pin(land.at[0].clone().setY(9),'The first hall','good',34)]:[]),...land.spots.map((o,i)=>[o,i]).slice(1,small?3:4).filter(()=>st.hallT>1.7||ctx.still).map(([o,i])=>pin(o.need,sites[i][2],land.served(i)?'good':'bad',22))];
   return []},
  enter(){to('whole');document.addEventListener('click',pressed);D.hiss({gain:.02,freq:180,q:.4});R.hum=D.loop('plantL',{gain:.02});R.rail=D.loop('rail',{gain:0})},
  exit(){document.removeEventListener('click',pressed)},dispose(){document.removeEventListener('click',pressed);cloud.dispose();land.dispose()},
  hover(p){if(st.mode==='whole')return 'grab';if(!apart())return '';const a=st.open>.5&&cloud.pick(p.ray.ray);if(!st.held)cloud.hold(a||null,.5);return a?'grab':''},
  grab(p){
   if(st.mode==='whole'){const w=st.want,x=p.px,y=p.py;st.acted=true;return {move(q){st.want=clamp(w+Math.hypot(q.px-x,q.py-y)/Math.min(innerWidth,innerHeight)*1.6,0,1)},up(q){if(q.tap||st.want>.3)to('apart');else st.want=0}}}
   if(!apart()||st.open<.5)return null;const a=cloud.pick(p.ray.ray);if(!a)return null;st.acted=true;if(st.mode!=='pull')to('pull');st.next=99;hold(a);const base=st.to.clone(),x=p.px,y=p.py,far=ctx.eye.cam.position.distanceTo(cloud.where(a)),m=2*far*.7*Math.tan(ctx.eye.cam.fov*.00873)/innerHeight;right.setFromMatrixColumn(ctx.eye.cam.matrixWorld,0);high.setFromMatrixColumn(ctx.eye.cam.matrixWorld,1);
   return {move(q){st.t=0;st.to.copy(base).addScaledVector(right,(q.px-x)*m).addScaledVector(high,-(q.py-y)*m)},up(){st.t=0}}},
  key(e){if(e.key==='Enter'&&apart()){st.acted=true;pullNext();return true}if(e.key==='Enter'&&next[st.mode]){st.acted=true;to(next[st.mode]);return true}return false},
  update(dt,t){
   st.e+=dt;const calm=ctx.film||!st.acted||ctx.idle()>10,far=atlas();if(calm||st.mode==='grow'||st.mode==='pack')st.t+=dt;st.age+=dt;if(st.due&&(ctx.still||st.age>st.due[0])){const [,f]=st.due;st.due=null;f()}
   if(st.mode==='pull'&&calm&&st.next<=2&&st.t>=(st.next-1)*2.6+.4){hold(show[st.next++-1])}
   // While it is said, each kind of bought piece lights up in turn, and then the bill.
   if(st.mode==='C'&&calm&&st.next<5&&st.t>2+st.next*.9){const m=marks.C[st.next++];if(m){cloud.hold(m[1],.6);D.tick?.()}else{cloud.hold(null);ctx.hint(`About $${crate.cost},000 of $${whole.cost},000, by our estimate.`)}}
   // Nobody touches the levers: a faster crate shows by itself what sets the pace.
   if(st.mode==='full'&&calm&&!st.mine){const v=Math.round(lerp(crateWeeks,8,smoothstep(st.t,1.7,3.1)));if(v!==st.o.crate)set('crate',v)}
   if(st.mode==='grow'){if(st.t>2)tickWeeks(dt)}else if(calm&&last[st.mode]&&st.t>last[st.mode])to(next[st.mode]);
   if(st.view&&!st.own&&Math.abs(back(st.view)-st.k)>.02)ctx.eye.go(framed(st.view),.5);
   // The first cell: how far apart, which kinds are lit, what is in the crate.
   const k=ctx.still?30:1;st.open=damp(st.open,st.want,1.7*k,dt);if(Math.abs(st.open-st.want)<.002)st.open=st.want;u.open.value=u.spread.value=st.open;u.clock.value=t;for(const c of 'xyz')u.tint.value[c]=damp(u.tint.value[c],st.tint[c],4*k,dt);
   st.pack=clamp(st.pack+(st.mode==='pack'?st.t>1.3?dt/3:0:-dt/1.8),0,1);A[0].w=smoothstep(st.pack,0,1);const lidOff=st.mode==='pack'?1-smoothstep(st.t,4.4,5.5):1;box.set(0,0,CRATEZ,smoothstep(st.pack,0,.12)||+(st.mode==='pack'&&st.t>.9)*smoothstep(st.t,.9,1.4),lidOff);st.wake[0]=damp(st.wake[0],st.pack>.05?0:1,3,dt);
   st.off.lerp(st.to,1-Math.exp(-dt*7));u.holdOff.value.copy(st.off);u.quiet.value=damp(u.quiet.value,st.held?1:0,4,dt);
   // The copies: where each one stands this week.
   const on=copying(),w=st.week;st.over=on&&st.mode!=='grow'?st.over+dt/1.1:0;st.grid=damp(st.grid||0,on?1:0,3,dt);cloud.show(on?Math.min(MOST,2*cellsAt(w,st.o)):1,on&&(st.mode!=='grow'||st.age>1));
   for(let i=0;i<MOST;i++){const c=cellAt(i,on?w:0,st.o),pad=F.pads[i];if(i){const near=ease(c.near),gone=clamp(Math.max(c.ran/(step(st.o)*.05),st.over),0,1);A[i].z=on?c.cut:0;A[i].w=1-c.unpacked;C[i].set((1-near)*34,CRATEZ,c.near>.02?1:0,0);st.wake[i]=damp(st.wake[i],on&&c.runs?1:0,3,dt);box.set(i,place(i)[0]+C[i].x,place(i)[1]+CRATEZ,on?smoothstep(c.near,0,.15)*(1-gone):0,smoothstep(c.unpacked,0,.15))}
    B[i].z=C[i].w=st.wake[i];pad.visible=!i||st.grid>.02;pad.set(i&&c.cut>=1&&!c.runs?amber:i?mint:st.pack>.05?amber:mint,i?(c.born?c.runs?.7:c.cut<1?.6:1:0)*st.grid:.7)}
   if(on)for(let i=1;i<MOST;i++){const run=cellAt(i,w,st.o).runs;if(run&&!st['r'+i]&&st.mode==='grow')D.ring({gain:.05,pan:(i%2)*.4-.2});st['r'+i]=run}
   // How far out the camera is decides how much of the floor has turned into the map. From that far
   // the first hall is drawn small and light, like the others.
   st.hallT=far?st.hallT+dt:0;{const f=smoothstep(Math.log(ctx.eye.cam.position.distanceTo(ctx.eye.now.at)/away('rows'))/Math.log(away('halls')/away('rows')),.13,.62);st.far=far?f:Math.min(st.far,f)}const afar=st.far>.3&&ctx.eye.cam.position.distanceTo(land.at[0])>380;cloud.root.visible=F.root.visible=box.root.visible=!afar;
   land.set(dt,{on:far,far:st.far,t:ctx.still?99:st.hallT,n:st.n,near:!afar,snap:ctx.still});for(let i=1;i<sites.length;i++){const s=land.served(i);if(s&&!st['s'+i])D.hit([[392*[1,1.26,1.5,2][i%4],1,.4]],{gain:.05,snap:0});st['s'+i]=s}
   S.ground.material.opacity=1-smoothstep(st.far,.08,.42);S.ground.visible=S.ground.material.opacity>.01;S.ground.userData.uniforms.uMid.value.set(on?middle[0]:0,on?middle[1]:0);sc.fog.density=lerp(on?.006:.009,0,Math.min(1,st.far*1.8));
   // Behind the words the picture goes dark, most of all behind the table.
   const e=ctx.eye.words;if(e)u.words.value.set(e*2-1.04,e*2-.82,damp(u.words.value.z,apart()?.95:.8,4*k,dt));else u.words.value.set(-9,-8,0);
   R.hum?.set({gain:.02+.03*Math.min(1,cellsAt(w,st.o)/8)*+on});R.rail?.set({gain:st.mode==='grow'&&Array.from({length:4},(_,i)=>cellAt(2**(i%3),w,st.o).near).some(x=>x>.02&&x<.98)?.05:0});S.tick()}
 };return R
}
const ease=t=>t*t*(3-2*t);
