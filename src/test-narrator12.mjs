// The guide's choices, driven with the same frames the app sends it.
import assert from 'node:assert/strict';
import {createGuide12,queue12} from './narrator12.js';
import {insight12,insightScripts} from './insight12.js';
import {scripts,available11} from './guide11.js';
import {buildSurge} from './surge.js';
import {sequence,beyond} from './director.js';
import {makeSchedule,bays,recipes} from './dispatch.js';
import {solve7} from './solver7.js';
import {resolve10,path10} from './cycle10.js';

const spoken=new Set();
function check(f){
  const q=queue12(f);
  for(const k of q){assert.ok(scripts[k],'No script for '+k);spoken.add(k)}
  assert.equal(new Set(q).size,q.length);
  return q
}
// Production: every station of every plan at several times.
const own=(plan,kind='cnc',held=false)=>{
  const made={cnc:1,laser:3,metal:4,polymer:11}[kind],clean=['metal','polymer'].includes(kind);
  const ops=[['stock',0,4],[kind,made,40],...clean?[['finish',8,70]]:[],['inspect',13,100],['ship',12,130]]
    .map(([k,n,start])=>({kind:k,own:true,n,start,end:start+20}));
  return {code:'FG-1',own:true,hall:0,held,ops:held?ops.slice(0,-1):ops,legs:[],metal:{cnc:'al',laser:'ss',metal:'ss',polymer:'pa'}[kind],start:4,end:held?120:150}
};
const base={mode:'production',released:true,selected:-1,focus:-1,offline:-1,qty:2400,useBases:true,delay:0,trace:0};
const frame=(job,more={})=>({mode:'production',scene:'production/'+job.mode,job,state:{},playing:true,progress:.3,...more});
for(const option of [{qty:1200},{qty:2400},{qty:4800},{qty:4800,useBases:false,delay:240},{qty:2400,offline:4}]){
  const plan=buildSurge(option),s={...base,...option,plan};
  for(const mode of ['submit','analyze','stock','program','dispatch'])check(frame({...s,mode}));
  for(const compare of [false,true])check(frame({...s,compare}));
  for(let h=0;h<9;h++)check(frame({...s,focus:h}));
  for(let minute=0;minute<plan.end;minute+=31){
    const sample=plan.sample(minute);
    for(let n=0;n<162;n+=5){
      const q=check(frame({...s,minute,sample,focus:Math.floor(n/18),selected:n}));
      const kind=bays[n%18].kind,op=sample[n];
      if(option.offline===Math.floor(n/18))assert.ok(q.includes('x_down'));
      else if(!op)assert.ok(q.includes('x_idle')&&!q.some(k=>/^p7_|x_rush|x_other/.test(k)));
      else assert.ok(q.includes('k_'+kind+'_1')&&q.some(k=>k.startsWith('p7_'))&&!q.includes('x_idle'));
    }
  }
}
for(const kind of ['cnc','laser','metal','polymer'])for(const held of [false,true]){
  const plan={...buildSurge({qty:1200})};plan.part=own(plan,kind,held);
  for(let minute=0;minute<160;minute+=4)for(const leg of [null,{}]){
    const q=check(frame({...base,plan,minute,tracking:true,own:true,leg,selected:-1,sample:[]}));
    assert.ok(q.some(k=>k.startsWith('y_')))
  }
  assert.ok(check(frame({...base,plan,minute:0,sample:[]})).includes('y_wide'));
}
// Bands follow the finish time that the page shows.
for(const [end,band] of [[700,'e_wide'],[900,'e_ok'],[960,'e_ok'],[1000,'e_near'],[1400,'e_far']])
  assert.ok(check(frame({...base,plan:{end}})).includes(band));
// Tracking a lot: at a station, on the rail, and waiting between the two.
for(const leg of [null,{branch:'Body'}])check(frame({...base,plan:{end:700},tracking:true,leg}));

for(const lens of 'floor tiles rail robot campus flow aisle stock cnc laser metal polymer finish inspect assembly ship'.split(' '))
  for(const issue of ['none','machine','tile'])for(let product=0;product<3;product++)for(const done of [false,true])
    check({mode:'explore',scene:'explore/'+lens,job:{lens,issue,product,done,lots:1+product,lane:product,focus:lens==='robot'?bays.find(b=>b.kind===['ship','stock','inspect'][product]):null},state:{},playing:true,progress:.2});
for(const [method,metal] of [['cnc','al'],['laser','ss'],['metal','ss'],['polymer','pa']])
  for(const phase of 'intake read plan source reserve program load make move inspect pack ship'.split(' '))
    for(const [fault,qc] of [['normal',{}],['defect',{held:true}],['drift',{approved:true}]])for(const offline of [-1,2])
      check({mode:'cad',scene:'cad/'+phase,job:{phase,step:4,fault,qc,example:0,job:{method,metal,offline,routes:[{}]}},state:{},playing:true,progress:.5});
const sim=solve7();
for(const fault of ['small','repeat','pass','large','drift']){
  const q=resolve10(sim.recovery,0,fault,'auto'),path=path10(q.report);
  for(const shot of path)check({mode:'order',scene:'order/'+shot.key,job:{path,q,sim,p:.2,serial:0,shot,auto:true,pin:'auto',policy:'recovery'},state:{},playing:true,progress:.2});
}
for(const outage of [false,true])for(const chapter of 'home order plan setup mill print measure gate assembly ship learn upgrade plant network'.split(' '))
  check({mode:chapter==='network'?'network':'tour',scene:chapter,chapter,job:{},state:{outage,volume:1000},playing:false,progress:.1});
const silent=Object.keys(insightScripts).filter(k=>!spoken.has(k));
assert.deepEqual(silent,[],'Recorded lines nothing can reach');

// Listen to one view for four minutes. Each line is new, then it goes quiet.
function listen(guide,f,from,seconds,{left=()=>Infinity,clip=8}={}){
  const out=[];let key=null,ends=0;
  for(let t=0;t<seconds;t+=.1){
    const now=from+t,k=guide.next(f(t),{time:now*1000,done:key==null||now>=ends,left:left(t),length:()=>clip});
    if(k!==key){out.push([k,+t.toFixed(1)]);key=k;ends=now+clip}
  }
  return out
}
const plan=buildSurge({qty:2400}),minute=200,sample=plan.sample(minute);
const at=n=>frame({...base,plan,minute,sample,selected:n,focus:Math.floor(n/18)});
const mill=[1,19,37,55,73].filter(n=>sample[n]);
{
  const g=createGuide12(),one=listen(g,()=>at(mill[0]),0,240);
  assert.deepEqual(one.map(x=>x[0]),queue12(at(mill[0])));
  // Another mill skips what was already explained and starts with its own work.
  const two=listen(g,()=>at(mill[1]),240,240).map(x=>x[0]);
  assert.ok(!two.includes('k_cnc_1')&&two.includes('h_1'));
  // Asking for more always produces something once all lines have been used.
  g.more();
  const again=g.next(at(mill[1]),{time:600000,done:true});
  assert.notEqual(again,two.at(-1));
}
// Moving to another station interrupts. A job that ends by itself does not.
{
  const g=createGuide12(),busy=at(mill[0]);
  listen(g,()=>busy,0,20);
  const speaking=g.next(busy,{time:20000,done:false});
  const ended=frame({...busy.job,sample:[]});
  assert.equal(g.next(ended,{time:20100,done:false}),speaking);
  const inspect=g.next(at(13),{time:20200,done:false});
  assert.equal(inspect,'campus_inspect');
}
// A pause holds the guide. Asking for more releases it.
{
  const g=createGuide12(),f=at(mill[0]),still={...f,playing:false};
  const first=g.next(f,{time:0});
  assert.equal(g.next(still,{time:9000,done:true}),first);
  assert.equal(g.next(still,{time:60000,done:true}),first);
  g.more();assert.notEqual(g.next(still,{time:60100,done:true}),first);
}
// A guided shot takes a deeper line only when there is room for most of it.
{
  const f=at(mill[0]);
  assert.equal(listen(createGuide12(),()=>f,0,12,{left:t=>12-t}).length,1);
  assert.equal(listen(createGuide12(),()=>f,0,20,{left:t=>20-t}).length,2);
}
// Wide shots between visits report the time to the next appointment.
{
  const score=sequence(plan);score.extra=beyond(plan,score,false);
  const f=frame({...base,plan,auto:true,score,shot:null,minute:score.last+1});
  const left=available11(f);
  assert.ok(left>0&&left<60);
}
console.log('Guide passed',{views:spoken.size,insights:Object.keys(insightScripts).length});
