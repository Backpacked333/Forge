// The overnight cell: one robot, honest physics, and a past that never changes.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {available11,scripts} from './guide11.js';
import {queue12} from './narrator12.js';
import {cellScripts} from './cellvoice14.js';
import {MAX_VOICES,score11} from './score11.js';
import {bin,clockAt,dayAt,limits,millX,night,pace,quote,robotAt,simulate,snapshot,stationX} from './cell14.js';

assert.equal(clockAt(0),'17:00');assert.equal(clockAt(540),'02:00');assert.equal(clockAt(night),'08:00');assert.equal(dayAt(0),0);assert.equal(dayAt(night),1);

function sound(run,label){
 const o=run.options,near=(a,b)=>a<=b+1e-6;
 for(const [i,k] of run.tasks.entries()){
  assert.ok(near(k.start,k.pick)&&near(k.picked,k.ts)&&near(k.ts,k.swapped)&&near(k.swapped,k.end),label+': task steps run backwards');
  if(i)assert.ok(near(run.tasks[i-1].end,k.start),label+': the robot is in two places at '+k.start);
 }
 for(let m=0;m<o.mills;m++){
  const s=run.segments.filter(s=>s.mill===m).sort((a,b)=>a.start-b.start);
  for(let i=1;i<s.length;i++)assert.ok(near(s[i-1].end,s[i].start),label+': mill '+(m+1)+' does two things at '+clockAt(s[i].start));
 }
 for(const p of run.parts){
  if(p.lostAt!=null){assert.equal(p.known,null);continue}
  assert.ok(near(p.load,p.start)&&near(p.end,p.known),label+': part '+p.id+' was measured before it was cut');
  assert.equal(p.ok,Math.abs(p.dev)<=run.tol);
 }
 const good=run.parts.filter(p=>p.rev===run.rev&&p.ok&&p.lostAt==null);
 assert.equal(good.length,o.qty,label+': wrong number of good parts');
 assert.equal(snapshot(run,run.finish+1).good,o.qty);
 // The scene must never move the robot faster than its rail allows.
 let last=robotAt(run,0);
 for(let t=.02;t<Math.min(run.finish,240);t+=.02){const r=robotAt(run,t);assert.ok(Math.abs(r.x-last.x)<1.7,label+': the robot jumps at '+t);last=r}
}
let runs=0;
for(const metal of ['al','ss'])for(const mills of [2,3,4])for(const limit of [0,1,2])for(const cycle of [5,18,42])for(const extra of [{},{rush:true},{control:limit>0}]){
 const run=simulate({metal,mills,limit,cycle,qty:60,...extra});sound(run,[metal,mills,limit,cycle,JSON.stringify(extra)].join(' '));runs++;
}
const base=simulate({qty:80});
assert.deepEqual(simulate({qty:80}).parts,base.parts,'the same order must give the same night');

// Correcting drift is what keeps the scrap down.
for(const metal of ['al','ss']){
 const on=simulate({metal,qty:120,cycle:24}),off=simulate({metal,qty:120,cycle:24,control:false});
 assert.ok(on.scrap<=1,metal+': the cell should hold ±0.05 mm');assert.ok(off.scrap>=10,metal+': drift should cost parts');assert.ok(off.finish>on.finish);
 assert.equal(off.offsets.length,0);
}
// Meddling in the middle of the night leaves everything before it alone.
const past=(run,t)=>JSON.stringify([run.parts.filter(p=>p.known!=null&&p.known<=t).map(p=>[p.id,p.mill,p.start,p.end,p.dev,p.known,p.ok]),run.tasks.filter(k=>k.end<=t)]);
for(let t=7;t<700;t+=31)for(const meddle of [{stops:[{mill:0,at:t}]},{stops:[{mill:2,at:t}]},{change:{at:t,delta:.5}},{change:{at:t,delta:-.5}},{switches:[{at:t,on:false}]}]){
 const run=simulate({qty:80,...meddle});assert.equal(past(run,t),past(base,t),'the past changed at '+t+' '+JSON.stringify(meddle));sound(run,'meddle '+t+JSON.stringify(meddle));runs++;
 if(meddle.stops){assert.ok(run.lost<=1);if(t<500)assert.ok(run.segments.some(s=>s.kind==='down'&&s.mill===meddle.stops[0].mill&&clockAt(s.end)==='08:30'))}
}
// A bigger bore can be cut from finished parts. A smaller one cannot.
const bigger=simulate({qty:80,change:{at:300,delta:.5}}),smaller=simulate({qty:80,change:{at:300,delta:-.5}});
assert.ok(bigger.parts.some(p=>p.from!=null)&&bigger.finish<smaller.finish);
assert.ok(smaller.parts.every(p=>p.from==null));assert.ok(!smaller.parts.some(p=>p.load>=300&&p.load<smaller.active));
for(const p of bigger.parts.filter(p=>p.from!=null)){const a=bigger.parts[p.from-1];assert.equal(a.rev,'A');assert.ok(a.ok&&a.known<=p.load)}
assert.equal(new Set(bigger.parts.filter(p=>p.from!=null).map(p=>p.from)).size,bigger.parts.filter(p=>p.from!=null).length,'a part was recut twice');
// For an outside size the rule turns round.
assert.equal(simulate({inside:false,change:{at:300,delta:-.5}}).recut,true);
// A change after the last part still gets done.
assert.equal(snapshot(simulate({qty:20,change:{at:1000,delta:.5}}),1e4).good,20);
// Every mill can stop and the order still finishes once people are back.
const dark=simulate({mills:2,qty:40,stops:[{mill:0,at:100},{mill:1,at:130}]});sound(dark,'all stopped');assert.ok(dark.finish>night);

// Rush jumps the queue, costs more, and never double books the other work.
const rush=simulate({qty:80,rush:true});assert.ok(rush.finish<base.finish&&quote(rush).each>quote(base).each);
assert.ok(quote(base).staffed>base.finish,'an unattended night should beat the day shift');
assert.equal(pace(simulate({mills:4,cycle:4})).limit,'robot');assert.equal(pace(simulate({mills:2,cycle:40})).limit,'mills');
assert.equal(base.carts.filter(c=>c.kind==='bring').length,Math.ceil(80/bin));
assert.ok(millX(0)>stationX&&limits.every((l,i)=>!i||l.tol<limits[i-1].tol));
for(const e of base.events)assert.ok(e.title&&e.why,'every decision needs a reason');

// The guide has something true to say in every view, and the sound follows the robot.
const said=new Set(),heard=new Set(),points=[0,1,2,3,4].map(i=>new Vector3(i*4,1,0));
const show=(run,t,view,tab,extra={})=>{
 const S={run,t,view,tab,focus:0,clock:t,pace:'watch',playing:true,points,arm:points[4],snap:snapshot(run,t),news:'',correcting:true,scene:t>=run.finish-.01?'done':view+'/'+tab,...extra};
 const f={mode:'cell',job:S,playing:true,progress:t/run.finish,state:{},scene:'cell/'+S.scene};
 for(const k of queue12(f)){assert.ok(scripts[k],k);said.add(k)}
 assert.equal(available11(f),Infinity);
 const score=score11(f);assert.ok(score.voices.length<=MAX_VOICES);assert.equal(new Set(score.voices.map(v=>v.id)).size,score.voices.length);
 for(const e of score.events)heard.add(e.id);
 return {f,queue:queue12(f)}
};
const stopped=simulate({qty:80,stops:[{mill:0,at:200}]});
for(let t=0;t<base.finish+5;t+=t<260?.03:.5)show(base,t,['cell','robot','mill','gauge'][Math.floor(t/40)%4],'now');
for(const k of base.tasks.filter(k=>k.load&&k.out).slice(0,20))for(const name of ['pick','open','grip','shut','read','place'])assert.ok(heard.has(name+k.start),name+' is silent at '+k.start);
assert.equal(show(stopped,210,'cell','now',{news:'stop'}).queue[0],'cell_stop');
assert.equal(show(bigger,310,'cell','now',{news:'recut'}).queue[0],'cell_recut');
assert.equal(show(smaller,310,'cell','now',{news:'remake'}).queue[0],'cell_remake');
assert.equal(show(base,300,'cell','quality').queue[0],'cell_drift');
assert.equal(show(base,300,'cell','quality',{correcting:false}).queue[0],'cell_off');
{const hard=simulate({metal:'ss'});assert.ok(show(hard,hard.finish-20,'cell','now').queue.includes('cell_tool'))}
for(const limit of [0,1])show(simulate({limit}),0,'cell','now',{scene:'order'});
for(const k of Object.keys(cellScripts))assert.ok(said.has(k),k+' is never spoken');
console.log('Overnight cell: '+runs+' nights hold together, and the past never changes.');
