import assert from 'node:assert/strict';
import {createGauge10} from "./metrology10.js";
import {Group,Vector3} from 'three';
import {score11,MAX_VOICES} from './score11.js';
import {solve7} from './solver7.js';
import {resolve10,path10} from './cycle10.js';
import {bays} from './dispatch.js';
import {buildSurge} from './surge.js';

const voices=new Set('spindle cut rail wash laser motor gear belt truck pump printer'.split(' '));
const hits=new Set('lock release metal tap clamp latch hiss burst brake step thump snap tool chirp pass reject alarm'.split(' '));
let frames=0;
const emitted=new Set();
function verify(mode,job,p,chapter){
  const s=score11({mode,job,progress:p,time:p*24,chapter,playing:true});
  frames++;
  assert.ok(s.room>=0&&s.room<=1&&s.voices.length<=MAX_VOICES);
  for(const a of [s.voices,s.events]){
    const isLoop=a===s.voices,ids=new Set();
    for(const obj of a){
      const {id,kind,level,pan,point}=obj;
      const msg=[mode,job?.shot?.key||job?.phase||job?.lens||chapter,p,id,kind,JSON.stringify(obj)].join(' ');
      assert.ok(id&&!ids.has(id),msg);ids.add(id);
      assert.ok(level>=0&&level<=1&&pan>=-1&&pan<=1,msg);
      assert.ok((isLoop?voices:hits).has(kind),msg);emitted.add(kind);
      if(point)assert.ok(point.isVector3&&point.toArray().every(Number.isFinite),msg);
      if(isLoop)assert.ok(obj.speed>=0&&obj.speed<=1&&obj.load>=0&&obj.load<=1,msg);
      else assert.ok(obj.pitch>0&&(!('at' in obj)||obj.at>=0&&obj.at<=1),msg);
    }
  }
  return s;
}
for(const mode of ['explore','tour','production','order','cad','network']){
  assert.deepEqual(score11({mode,playing:false}),{voices:[],events:[],room:.44});
}
const base=solve7().recovery;
for(const fault of ['small','repeat','pass','large','drift']){
  const q=resolve10(base,0,fault);
  for(const shot of path10(q.report))for(let i=0;i<=100;i++){
    const p=i/100,point=new Vector3(0,1,0),reading={point,u:p,probe:point,part:point,torque:8,complete:p>=.89,grip:p,cutting:true};
    const s=verify('order',{shot,q,p,current:base,minute:p*445,reading,tool:{x:0,y:1,z:0,cut:p>.2&&p<.7},fit:{trial:true,reading:5,accepted:true}},p);
    const taps={master:4,align:3,scan:16,scan2:16,locate:5,verify:4,cut:4}[shot.key];
    if(taps)assert.equal(s.events.filter(a=>a.kind==='tap').length,taps,shot.key);
  }
}
const plan=buildSurge();
for(let i=0;i<=100;i++){
 const p=i/100;
 for(const phase of 'intake read plan source reserve program load make move inspect pack ship'.split(' ')){
   for(const method of ['cnc','laser','metal','polymer']){
    const s=verify('cad',{phase,job:{method,metal:'al'},fault:'drift',qc:{gotRepeat:true,approved:p>=.88,scan:p}},p);
    if(phase==='make'&&p===.5)assert.ok(s.voices.some(v=>v.kind===(method==='cnc'?'cut':'laser')));
   }
 }
 for(const k of 'home order plan setup mill print measure gate assembly ship learn upgrade plant network'.split(' ')){
   const s=verify(k==='network'?'network':'tour',null,p,k);
   if(k==='measure')assert.equal(s.events.filter(e=>e.kind==='tap').length,10);
 }
 const status=bays.map(()=>({mode:'running',phase:p})),leg={path:[0,1,2],at:1};
 for(const focus of [...bays,null]){
   for(const lens of [focus?.kind,'tiles','rail','robot','campus','floor']){
     verify('explore',{focus,status,lens,leg,moving:[{leg,pos:[0,1,0]}]},p);
   }
 }
 const minute=p*plan.end,sample=plan.sample(minute);
 for(const selected of [-1,sample.findIndex(Boolean)]){
  const focus=Math.floor(selected/18);
  verify('production',{mode:'production',sample,selected,plan,minute,focus,clock:p*24},p);
 }
}
// Check contact alignment against the actual 3D measuring machine.
const gauge=createGauge10(new Group());
for(const [phase,key] of [['reference','master'],['datum','align'],['scan','scan']]){
  const job={shot:{phase,key,model:'gauge'}};
  const taps=verify('order',job,0).events.filter(e=>e.kind==='tap').sort((a,b)=>a.at-b.at);
  for(const [i,e] of taps.entries()){
    const read=p=>gauge.update({phase,p,t:p*8,master:100,diameters:Array(8).fill(97),verdict:'pass'});
    assert.equal(read(e.at-.0001).count,i);
    const at=read(e.at);
    assert.ok(at.contact&&at.count===i+1&&at.point.distanceTo(e.point)<.001);
  }
}
// The packer's arms transfer the parcel, then set it down at 79% of
// its independent gesture cycle. Progress stays fixed while clocks advance.
const pack={focus:bays[12],lens:'robot'};
assert.ok(verify('explore',{...pack,flowTime:.79*7.8-2*1.88},.5).events.some(e=>e.kind==='thump'));
assert.ok(!verify('explore',{...pack,flowTime:.7*7.8-2*1.88},.5).events.some(e=>e.kind==='thump'));
const powder={focus:bays[4],lens:'metal',status:bays.map(()=>({mode:'running',phase:.3}))};
for(const [f,active] of [[.50,true],[.80,false]]){
 const s=verify('explore',{...powder,flowTime:(f+2)*8-4*2.74},.3);
 assert.equal(s.voices.some(v=>v.id==='laser'),active);
}
// From above, the campus is heard from every working hall and across the whole
// width of the view. Inside a hall, its own stations surround the listener.
{
 const minute=240,sample=plan.sample(minute),base={mode:'production',sample,plan,minute,clock:20,released:true};
 const wide=verify('production',{...base,selected:-1,focus:-1},.4).voices.filter(v=>v.id.startsWith('wing'));
 const halls=new Set(wide.map(v=>Math.round(v.point.x/42)+','+Math.round(v.point.z/34)));
 assert.ok(halls.size>=8,'Halls heard '+halls.size);
 assert.ok(new Set(wide.map(v=>v.kind)).size>=4);
 assert.ok(!verify('production',{...base,selected:-1,focus:-1,offline:4},.4).voices.some(v=>v.id==='wing4'));
 const inside=verify('production',{...base,selected:-1,focus:4},.4).voices.map(v=>v.point.x);
 assert.ok(Math.max(...inside)-Math.min(...inside)>=24);
}
assert.equal([...voices].filter(v=>!emitted.has(v)).length,0);
console.log('Mechanical score verified across',frames,'frames and',emitted.size,'sound types.');
