// Regression and feasibility checks for every configuration in the order book.
import assert from 'node:assert/strict';
import {solve7,inputs,machines,stations,kinds,inventory,wall,moves} from './solver7.js';

const reference=solve7();
const outcomes=s=>['raw','normal','wait','recovery'].map(k=>{
  const p=s[k];return [k,p.onTime,p.end,p.preforms,p.cost]
});
assert.deepEqual(reference.cfg,inputs);
assert.deepEqual(inputs,{qty:48,deadline:480,bases:30,late:false});
assert.deepEqual(outcomes(reference),[
  ['raw',18,693,0,9389],
  ['normal',48,470,30,8897],
  ['wait',42,609,30,8897],
  ['recovery',48,470,30,8897]
]);
assert.deepEqual(reference.outage,{station:'C4',start:267,end:447,lot:1});
assert.equal(reference.plans,240);
assert.deepEqual(reference.choices,['C1','C2','C3']);
assert.deepEqual(reference.choices.map(m=>{
  const p=reference[m];
  return [m,p.onTime,p.end,wall(p.end)]
}),[['C1',48,477,'21:57'],['C2',48,470,'21:50'],['C3',42,545,'23:05']]);
assert.deepEqual(reference.recovery,reference.C2);
assert.equal(reference.changes.length,2);
assert.equal(reference.fits.filter(f=>f.extra).length,4);
assert.equal(reference.fits.filter(f=>f.fail).length,32);
assert.deepEqual(solve7(),reference,'Default solve must be repeatable');
assert.deepEqual(kinds,['cut','probe','shim','assemble','test']);
assert.equal(new Set(machines).size,10);

const counts={scenarios:0,plans:0,pinned:0,operations:0,frozen:0,postOutage:0,fits:0};
const key=o=>o.lot+'-'+o.kind;
const active=o=>[o.lot,o.kind,o.station,o.start,o.end];
const priority=(a,b)=>b.onTime-a.onTime||a.end-b.end||a.cost-b.cost;
const overlaps=(a,b)=>a.start<b.end&&b.start<a.end;
const rates={cut:118,probe:65,shim:72,assemble:78,test:54};
const ids=n=>Array.from({length:n},(_,i)=>i+1);
const sortNumbers=(a,b)=>a-b;

function checkFit(fits,qty){
  assert.deepEqual(fits.map(f=>f.serial),ids(qty));
  for(const f of fits){
    const viable=v=>f.gap-v>=30&&f.gap-v<=70;
    const feasible=inventory.filter(viable);
    assert.equal(f.nominal,f.gap-200);
    assert.equal(f.fail,!viable(200));
    assert.equal(f.extra,!feasible.length);
    const source=f.extra?[175,225].filter(viable):feasible;
    assert.ok(source.length&&source.includes(f.shim),'No legal shim for '+f.serial);
    assert.equal(f.clearance,f.gap-f.shim);
    assert.ok(source.every(v=>Math.abs(f.gap-v-50)>=Math.abs(f.clearance-50)));
    counts.fits++;
  }
}
function checkPlan(sim,p,policy){
 const {normal,outage,cfg:{qty,bases,deadline,late}}=sim;
 const pinned=sim.choices.includes(policy);
 const interrupted=pinned||policy==='wait'||policy==='recovery';
 if(pinned){
    const cut=p.lots[outage.lot-1].tasks[0];
    assert.equal(cut.station,policy,'Wrong pinned mill for the interrupted lot');
    assert.ok(cut.start>=outage.start,'The interrupted lot was rerouted retroactively');
    assert.notEqual(policy,outage.station);
    counts.pinned++;
 }
 const n=qty/6;
 assert.equal(p.qty,qty);assert.equal(p.deadline,deadline);
 assert.deepEqual(p.outage,interrupted?outage:null);
 assert.deepEqual(p.busy,reference.normal.busy);
 assert.equal(p.ops.length,n*kinds.length);
 assert.deepEqual(p.lots.map(j=>j.lot),ids(n));
 assert.deepEqual(p.lots.map(j=>j.priority+1).sort(sortNumbers),ids(n));
 assert.equal(p.preforms,p.lots.filter(j=>j.route==='stock').length*6);
 assert.ok(p.preforms<=bases&&p.preforms<=qty);
 if(interrupted)assert.equal(p.preforms,normal.preforms);
 const byId=new Map(p.ops.map(o=>[key(o),o]));
 assert.equal(byId.size,p.ops.length);
 const baseline=new Map(normal.ops.map(o=>[key(o),o]));
 let machineMinutes=0;
 for(const m of machines){
   const bookings=p.busy.filter(b=>b.station===m);
   const scheduled=p.ops.filter(o=>o.station===m).sort((a,b)=>a.start-b.start);
   for(const [i,o] of scheduled.entries()){
      assert.ok(Number.isInteger(o.start)&&Number.isInteger(o.end)&&o.start>=0&&o.end>o.start);
      assert.ok(!i||scheduled[i-1].end<=o.start,'Overlapping '+m+' operations');
      assert.ok(bookings.every(b=>!overlaps(b,o)),'Booked resource '+m);
      if(interrupted&&outage.station===m)assert.ok(!overlaps(o,outage),'Outage violation '+m);
      if(interrupted){
        const prev=baseline.get(key(o));
        if(prev.start<outage.start){
           assert.deepEqual(active(o),active(prev),'Changed work that already started');
           counts.frozen++;
        }else{
           assert.ok(o.start>=outage.start,policy+' moved '+key(o)+' to '+o.start+' before outage '+outage.start);
           counts.postOutage++;
        }
        if(policy==='wait'){
           assert.equal(o.station,prev.station);
           assert.ok(o.start>=prev.start);
        }
      }
      machineMinutes+=rates[o.kind]*(o.end-o.start);
      counts.operations++;
   }
 }
 for(const j of p.lots){
    assert.ok(j.route==='stock'||j.route==='raw');
    if(interrupted)assert.equal(j.route,normal.lots[j.lot-1].route);
    assert.deepEqual(j.tasks.map(o=>o.kind),kinds);
    assert.equal(j.extra,sim.fits.slice((j.lot-1)*6,j.lot*6).some(f=>f.extra));
    assert.equal(j.kitReady,j.lot<=4?0:late?411:185);
    const lengths=[j.route==='stock'?54:162,15,j.extra?17:11,33,19];
    let ready=j.route==='stock'?12:22;
    for(const [i,o] of j.tasks.entries()){
       assert.deepEqual(o,byId.get(key(o)));
       assert.equal(o.lot,j.lot);assert.ok(stations[o.kind].includes(o.station));
       assert.equal(o.end-o.start,lengths[i]);
       if(o.kind==='assemble')ready=Math.max(ready,j.kitReady);
       assert.ok(o.ready>=ready&&o.start>=o.ready,'Precedence violation '+key(o));
       ready=o.end+4;
    }
    assert.equal(j.end,j.tasks.at(-1).end+8)
 }
 assert.equal(p.cost,Math.round(machineMinutes/60+qty*104+p.preforms*42+(qty-p.preforms)*23));
 assert.equal(p.end,Math.max(...p.lots.map(l=>l.end)));
 assert.equal(p.onTime,p.lots.filter(l=>l.end<=deadline).length*6);
 counts.plans++;
}

for(const qty of [24,48,72])for(const deadline of [360,480,600])
for(const bases of [0,18,30])for(const late of [false,true]){
 const cfg={qty,deadline,bases,late};
 try{
   const s=solve7(cfg);
   assert.deepEqual(s.cfg,cfg);
   checkFit(s.fits,qty);
   assert.deepEqual([...s.choices].sort(),stations.cut.filter(m=>m!==s.outage.station).sort());
   for(const k of ['normal','wait','raw','recovery',...s.choices])checkPlan(s,s[k],k);
   // Verify late dispatch, elapsed time and cost tie breaking independently
   // against every visible mill alternative and the wait-for-repair plan.
   const alternatives=[s.wait,...s.choices.map(m=>s[m])];
   assert.ok(alternatives.some(p=>priority(p,s.recovery)===0));
   for(const p of alternatives){
      assert.ok(priority(s.recovery,p)<=0);
      const expected=p.ops.flatMap(now=>{
         const old=s.normal.ops.find(o=>key(o)===key(now));
         return old.start===now.start&&old.station===now.station?[]:[{old,now}]
      });
      assert.deepEqual(moves(s.normal,p),expected);
      for(const {old,now} of expected)assert.ok(old.start>=s.outage.start&&now.start>=s.outage.start)
   }
   assert.equal(s.raw.preforms,0);
   assert.deepEqual(s.variants.map(p=>p.preforms),[0,...ids(Math.min(qty,bases)/6).map(n=>6*n)]);
   assert.ok(s.plans>=s.variants.length);
   for(const p of s.variants){
      checkPlan(s,p,'normal');
      assert.ok(priority(s.normal,p)<=0)
   }
   assert.deepEqual(s.raw,s.variants[0]);
   assert.ok(priority(s.recovery,s.wait)<=0);
   const o=s.outage,original=s.normal.lots[o.lot-1].tasks[0];
   assert.equal(o.station,original.station);assert.equal(o.start,original.start);
   assert.equal(o.end-o.start,180);
   const altered=s.recovery.ops.flatMap(now=>{
      const old=s.normal.ops.find(x=>key(x)===key(now));
      return old.station===now.station&&old.start===now.start?[]:[{old,now}]
   });
   assert.deepEqual(s.changes,altered);
   counts.scenarios++;
 }catch(e){console.error('Invalid RX-5 schedule',cfg);throw e}
}
assert.equal(counts.scenarios,54);
assert.equal(counts.pinned,162);
console.log('RX-5 solver passed',counts);

