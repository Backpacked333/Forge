import * as T from 'three';
import {model} from '../engine/load.js';
import {shotOf} from '../engine/camera.js';
import {createCellWorld} from '../../../src/cell-world14.js';
import {simulate,snapshot,robotAt,clockAt,millX,stationX} from '../../../src/cell14.js';
import {addSun,castShadows} from '../../../src/look13.js';
import {hallLight} from '../../../src/look15.js';
// The night, in the overnight cell from the simulators: the same mills, the same robot
// and the same causal run. Here it is filmed as a story. The clock hurries between the
// robot's trips, and the visitor can break a cutter, change the design or stop the cell
// correcting itself. Whatever is already finished stays finished.
const {clamp,lerp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),order={cycle:40,qty:50,mills:3,metal:'al',limit:0,rush:false,target:34,measure:'middle hole',inside:true},railZ=2.62;
const signed=v=>(v<0?'−':'+')+Math.abs(v).toFixed(3)+' mm',span=(a,b,n)=>`left:${(a/n*100).toFixed(2)}%;width:${Math.max(.3,(b-a)/n*100).toFixed(2)}%`;
export async function make(ctx){
 const file=await model('part.glb'),geometry=file.parts.mount.geometry.clone();geometry.scale(3.5/.11,3.5/.11,3.5/.11);
 const small=ctx.small,still=ctx.still,env=hallLight(ctx.rend);
 const cell=createCellWorld(color=>{const sc=new T.Scene();sc.background=new T.Color(color);sc.environment=env;sc.add(new T.HemisphereLight(0xe6f5ff,0x8e9ba0,.34));addSun(sc);for(const [at,p] of [[[3,4,-5],1.45],[[4,1,3],.36]]){const l=new T.DirectionalLight(0xdfeefa,p);l.position.set(...at);sc.add(l)}return sc},env,!small),sc=cell.sc;
 cell.reflect(!small);
 // One plan for the night, made again each time the visitor changes something.
 let stops=[],change=null,switches=[];const S={run:null,t:0,hand:0,clock:0,model:{baseID:'mount',geometry}};
 const plan=()=>{S.run=simulate({...order,stops,change,switches});drawn=null};let drawn=null;plan();const first=S.run.finish;cell.stage(S);
 const st={mode:'open',lead:0,beat:0,view:'cell',own:false,mill:0,hop:null,trip:null,said:'',broke:0,more:0,over:0,rate:.42,x:0,seen:0};
 const on=()=>!switches.length||switches.at(-1).on;

 // Where the camera can stand. The robot's shot moves with the robot.
 const up=.17,shots={cell:shotOf([-6.4,3.7,14.2],[3.1,1.2,.9],32,{shift:[.03,.03],up,tall:1.1}),robot:shotOf([3,2.2,8.4],[0,1.25,1.6],32,{shift:[.02,.02],up,tall:.7}),mill:shotOf([0,2,5.4],[0,1.35,.2],32,{shift:[.02,.02],up,tall:.6}),gauge:shotOf([3.3,1.95,2.75],[.12,1.22,.86],32,{shift:[.02,.02],up,tall:.8}),dawn:shotOf([-6.6,2.3,10.4],[2.9,1.35,.6],34,{shift:[.03,.03],up,tall:1.2})};
 const follow=()=>{const x=cell.carriage.position.x;shots.robot.eye.set(x+3.1,2.15,8.3);shots.robot.at.set(x+.35,1.25,1.5);const m=millX(st.mill);shots.mill.eye.set(m+1.5,2.05,5.7);shots.mill.at.set(m,1.35,.2)};
 const stand=(v,s=2.2,own=false)=>{if(st.own&&!own&&v!==st.view)return;if(v===st.view&&!own)return;st.view=v;follow();ctx.eye.go(shots[v],s)};
 const say=(k,a,b='')=>{if(st.said!==k){st.said=k;ctx.say(a,b)}};

 // Sound ----------------------------------------------------------------------------
 const snd=ctx.sound,room=snd.hiss({freq:170,q:.4}),cut=snd.note({type:'sawtooth',partials:[[1,.35],[2.01,.2],[3.02,.1]]}),drive=snd.note({partials:[[1,.5],[2,.25],[3.01,.12]]});let was=0;
 function voice(s,dt){const v=Math.abs(cell.carriage.position.x-was)/Math.max(dt,1e-3);was=cell.carriage.position.x;const busy=s?s.mills.filter(m=>m.kind==='cut'||m.kind==='other').length:0,near=st.view==='mill'?1.8:1;room.set({gain:.03});cut.set({freq:118+Math.sin(S.clock*7)*2,gain:.006*busy*near});drive.set({freq:150+Math.min(1,v/6)*260,gain:Math.min(.035,v*.007)})}

 // The clock ------------------------------------------------------------------------
 // A trip of the robot plays slowly enough to follow. Between trips the clock runs on
 // and the robot waits where it stopped, so nothing it does is ever skipped halfway.
 const next=after=>S.run.tasks.find(k=>k.start>=after&&k.out)||S.run.tasks.find(k=>k.start>=after);
 const hopTo=(t,seconds,then)=>{st.trip=null;const x0=cell.carriage.position.x;st.hop={a:S.t,b:t,k:0,s:Math.max(.15,seconds),x0,x1:robotAt(S.run,t).x,then}};
 const play=k=>{st.trip=k;S.t=S.hand=k.start};
 function onward(gap){const k=next(S.t+gap);if(!k){hopTo(S.run.finish,1.6,finish);return}hopTo(k.start,1.1+Math.min(1.1,(k.start-S.t)/120),()=>play(k))}

 // What the visitor can do ------------------------------------------------------------
 const meddle=fn=>{if(st.mode==='over')return;if(st.mode==='open')begin();fn();st.hop=null;const k=st.trip;plan();st.trip=k&&S.run.tasks.find(q=>q.start===k.start)||null;S.hand=S.t;st.mode='act';st.beat=0;st.broke++;st.more=0};
 function snap(i){
  if(st.mode==='over')return;const cutting=snapshot(S.run,S.t).mills.filter(m=>m.kind==='cut'),m=cutting.find(m=>m.i===i)||(i==null&&(cutting.find(m=>m.i===1)||cutting[0]));if(!m){ctx.hint('That mill is not cutting yet. Try again in a moment.');return}
  st.mill=m.i;meddle(()=>stops=[...stops,{mill:m.i,at:S.t+.02}]);st.what='stop';st.part=m.part;st.own=false;st.view='';stand('mill',1.1);snd.hit([[1900,.05,.6],[3300,.04,.4],[520,.18,.3]],{gain:.3,snap:.6});
  say('stop'+st.broke,`Mill ${m.i+1} breaks a cutter. It stops itself.`,`It felt the load jump, and pulled back. Part ${m.part} is scrap.`)}
 function redesign(){if(change)return;meddle(()=>change={at:S.t+.05,delta:.5});st.what='change';st.own=false;st.view='';stand('gauge',1.6);say('change','The customer wants the middle hole bigger.','The cell works out the new cuts, then waits for a person to say yes.')}
 function correct(v){meddle(()=>switches=[...switches,{at:S.t+.05,on:v}]);st.what=v?'on':'off';st.own=false;stand('gauge',1.6);say('correct'+st.broke,v?'It corrects itself again.':'Now it only measures.',v?'Each reading moves the next cut back to the middle.':'The cutters wear, and nothing moves to make up for it.')}
 function again(){stops=[];change=null;switches=[];plan();Object.assign(st,{mode:'open',lead:0,own:false,over:0,hop:null,trip:null,said:'',broke:0,seen:0});S.t=S.hand=0;stand('cell',2.4);say('open','Everyone has gone home.','Fifty parts are due by morning. Twenty are the mounts.')}
 function begin(){st.mode='film';st.lead=0;play(S.run.tasks[0]);stand('robot',2.6)}
 function finish(){S.t=S.hand=S.run.finish;st.mode='over';st.over=0;st.own=false;stand('dawn',3.4);const n=S.run.scrap+S.run.lost;say('done',`${order.qty} good parts by ${clockAt(S.run.finish)}.`,n?`${n} ${n>1?'were':'was'} set aside, and made again. Nobody came in.`:'Every one was measured. Nobody came in.');ctx.stamp(`${order.qty} good parts by ${clockAt(S.run.finish)}.`);snd.hit([[523,1.6,.3],[784,1.4,.2],[1046,1.1,.12]],{gain:.12,snap:0})}
 // The act that follows each of them.
 function after(dt){
  st.beat+=dt;const t=st.beat;
  if(st.what==='stop'){if(t<4.2)return;stand('cell',2);say('share'+st.broke,'The other mills take its share.',`Ready at ${clockAt(S.run.finish)}, not ${clockAt(first)}. Someone clears Mill ${st.mill+1} in the morning.`);if(t>8.5){st.mode='film';onward(30)}}
  else if(st.what==='change'){if(t<4)return;if(!st.yes){st.yes=1;hopTo(S.run.active+.02,1.4,()=>snd.hit([[880,.3,.3],[1320,.3,.2]],{gain:.1}));say('yes',`Approved at ${clockAt(S.run.active)}. Finished parts go back in.`,'There is still metal to take away, so nothing is wasted.');stand('cell',2)}if(t>9){st.yes=0;st.mode='film';onward(4)}}
  else if(t>4.6){st.mode='film';onward(20)}
 }

 // The plan beside the picture: each mill's night, or every reading once it stops correcting.
 function lanes(){const run=S.run,n=run.span;return `<div class="lanes">${[0,1,2].map(i=>`<p>Mill ${i+1}<span>${run.segments.filter(s=>s.mill===i&&s.start<n&&s.end>0).map(s=>{const p=s.part&&run.parts[s.part-1];return `<i class="${s.kind}${p&&(p.lostAt!=null||p.ok===false)?' bad':''}${s.recut?' recut':s.rev==='B'?' b':''}" style="${span(Math.max(0,s.start),Math.min(n,s.end),n)}"></i>`}).join('')}</span></p>`).join('')}<u></u></div>`}
 function chart(){const run=S.run,W=400,H=112,tol=run.tol,done=run.parts.filter(p=>p.known!=null&&p.known<=S.t).sort((a,b)=>a.known-b.known),top=.085,x=i=>6+(W-12)*(i+.5)/60,y=v=>H/2-clamp(v,-top,top)/top*(H/2-4);
  return `<svg class="dots" viewBox="0 0 ${W} ${H}" role="img" aria-label="How far each part is from its size"><rect x="0" y="${y(tol)}" width="${W}" height="${y(-tol)-y(tol)}" rx="3"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}"/>${done.map((p,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(p.dev).toFixed(1)}" r="3" class="${p.ok?'':'bad'}"/>`).join('')}<text x="2" y="${y(tol)-6}">Limit +0.050 mm</text></svg>`}
 const lastRead=()=>S.run.parts.filter(p=>p.known!=null&&p.known<=S.hand+1e-6&&p.known<=S.t).sort((a,b)=>a.known-b.known).at(-1);
 const top=millX(2)+1.4,box=i=>new T.Box3(V(millX(i)-1.9,0,-1.4),V(millX(i)+1.9,3,1.5)),boxes=[0,1,2].map(box),hit=V(),touched=p=>boxes.findIndex(b=>p.ray.ray.intersectBox(b,hit));let snapNow=null;

 return {scene:sc,shots,start:'cell',limits:{x:.7,y:.22,zoom:.35},st,S,cell,length:120,snap,redesign,correct,
  look:()=>({exposure:1.16,bloom:.09,aperture:st.view==='gauge'||st.view==='mill'?.022:.008,maxBlur:.009,occlusion:1,vignette:.3}),
  hero:()=>V(cell.carriage.position.x,1.2,railZ),
  back:{how:'One robot feeds three mills. It loads a blank, takes the finished part to the gauge and measures it. The reading moves the next cut, so wear never adds up. A mill that feels its load jump pulls back and stops, and the plan is made again around it.',
   hard:'Knowing when to carry on and when to stop. A broken cutter can hide under the next part, so the cell would rather lose one part and one mill than guess. Some things still need a person: the first part, a changed design, and clearing a broken cutter.',
   worth:'A machine shop that closes at five uses its mills about nine hours a day. This one runs the other fifteen as well, on work that was already proven with somebody watching.',links:[['Set up your own night in the simulator','../#cell']]},
  controls:[{id:'cutter',type:'button',label:'Break a cutter',run:()=>snap(),when:()=>st.mode!=='over'},{id:'design',type:'button',label:'New design',run:redesign,when:()=>st.mode!=='over'&&!change},{id:'control',type:'button',label:'Stop correcting',text:()=>on()?'Stop correcting':'Correct again',run:()=>correct(!on()),when:()=>st.mode!=='over'},{id:'again',type:'button',label:'Run the night again',run:again,when:()=>st.mode==='over'}],
  views:{list:[['cell','Whole cell'],['robot','Robot'],['mill','Mill'],['gauge','Gauge']],get:()=>st.view==='dawn'?'cell':st.view,set(v){st.own=v!=='cell';if(st.mode==='open')begin();stand(v,1.8,true)}},
  rows(){const s=snapNow;if(!s)return [];const late=S.run.finish-first,n=s.bad+s.lost;if(st.mode==='over')return [['Good parts',`${order.qty} of ${order.qty}`,'good'],['Set aside',String(S.run.scrap+S.run.lost),S.run.scrap+S.run.lost?'bad':'good'],['Corrections it made',String(S.run.offsets.length)],['Mills cutting',Math.round(S.run.spindle*100)+'% of the time']];
   return [['Good parts',`${s.good} of ${order.qty}`],...(n?[['Set aside',String(n),'bad']]:[]),['All ready at',clockAt(S.run.finish),Math.abs(late)<1?'good':'bad']]},
  panel:()=>{const off=switches.length&&st.mode!=='over',k=off?'c'+(lastRead()?.id||0):'l';if(drawn?.k!==k||!drawn)drawn={k,html:'<b class="clock"></b>'+(off?chart():lanes())};return {html:drawn.html,time:clockAt(S.t),vars:{'--t':(S.t/S.run.span).toFixed(4)}}},
  pins(){const s=snapNow;if(!s)return [];const p=lastRead(),wide=st.view==='cell'||st.view==='dawn',l=[];
   for(const m of s.mills)if(wide||st.view==='mill'&&m.i===st.mill)l.push({at:V(millX(m.i)-.9,2.95,.9),up:wide?22:26,text:'Mill '+(m.i+1)+(m.kind==='cut'?` · part ${m.part}`:m.kind==='down'?' · stopped':m.kind==='tool'?' · new cutter':m.kind==='other'?' · other work':''),kind:m.kind==='down'?'bad':''});
   if(p&&(st.view==='gauge'||st.view==='robot'&&Math.abs(cell.carriage.position.x)<1.5))l.push({at:V(stationX,1.98,.58),up:34,text:`Part ${p.id}  ${signed(p.dev)}`,kind:p.ok?'good':'bad'});return l},
  enter(){again();ctx.eye.cut(shots.cell);st.view='cell';S.clock=0},
  jump(t){begin();st.hop=null;S.t=S.hand=t;st.own=false;onward(1)},
  press(p){if(st.mode==='open'){begin();return}const i=touched(p);if(i>=0)snap(i)},
  hover(p){const i=st.mode==='over'?-1:touched(p);if(i>=0&&st.hot!==i&&st.mode==='film')ctx.hint(`Press to break Mill ${i+1}'s cutter.`);st.hot=i;return i>=0?'pointer':''},
  key(e){if(e.key==='Enter'){if(st.mode==='open')begin();else if(st.mode==='over')again();else snap();return true}return false},
  update(dt){
   S.clock+=dt;const quick=still?4:1,auto=ctx.film||ctx.idle()>12;
   if(st.mode==='open'){st.lead+=dt*quick;if(st.lead>4.6)begin()}
   else if(st.mode==='over'){st.over+=dt*quick;if(st.over>5.5&&st.over-dt*quick<=5.5)say('three','Three things still need a person.','The first part, a changed design, and clearing a broken cutter.');if(st.over>8&&st.over-dt*quick<=8)ctx.done()}
   else{
    if(st.hop){const h=st.hop;h.k=Math.min(1,h.k+dt*quick/h.s);S.t=lerp(h.a,h.b,smoothstep(h.k,0,1));if(h.k>=1){st.hop=null;S.hand=S.t;h.then?.()}}
    else if(st.trip){const r=robotAt(S.run,S.hand),slow={gauge:.17,swap:.13,unload:.13,load:.15,pick:.2,place:.2}[r.act]??.26;S.t=S.hand=Math.min(st.trip.end,S.hand+dt*quick*slow*(st.seen>1?1.7:1));
     if(st.mode==='film'){
      if(st.seen===0)say('one','One robot feeds three mills.','It never lets go of a part it has not measured.');
      if(st.seen===1&&r.act==='gauge'){stand('gauge',1.8);say('gauge','It measures every part it makes.','Each reading moves the next cut back to the middle.')}
      if(st.seen>1&&!st.own)stand('cell',2.4)}
     if(S.hand>=st.trip.end){st.seen++;st.trip=null;if(st.mode==='film'){if(st.seen===2)say('try','Try to stop it.','Press a mill, or pick one below.');onward(st.seen<2?1:st.broke?150:70)}
      // Left alone after a cutter has broken, two more trips are enough. Then the morning.
      if(st.mode==='film'&&auto&&st.broke&&st.trip===null&&++st.more>2)hopTo(S.run.finish,3.4,finish)}}
    else if(st.mode==='film')onward(20);
    if(st.mode==='act')after(dt*quick);
    if(st.mode==='film'&&auto&&!st.broke&&st.seen>2&&S.t>120&&!st.hop&&snapNow?.mills.some(m=>m.kind==='cut'&&m.i===1))snap()
   }
   snapNow=cell.stage(S).shot;if(st.hop)cell.carriage.position.x=lerp(st.hop.x0,st.hop.x1,smoothstep(st.hop.k,0,1));
   follow();const c=ctx.eye.cam;cell.lamps.visible=c.position.y<6.2;castShadows(sc,c,ctx.eye.now.at,c.position.distanceTo(ctx.eye.now.at),!small);voice(snapNow,dt)
  },dispose(){env.dispose()}}
}
