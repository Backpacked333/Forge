// Independent checks for the post-CMM exception planner, including exhaustive
// minute-by-minute window searches on each affected resource.
import assert from 'node:assert/strict';
import {solve7,stations,kinds,wall} from './solver7.js';
import {qualityPlan} from './reschedule10.js';

const rx=solve7();
const reference=rx.recovery;
const recut=qualityPlan(reference,1,'recut','C1');
const format=o=>[o.station,wall(o.start),wall(o.end)];
assert.deepEqual([...recut.extra,...recut.lot.tasks.slice(2)].map(format),[
  ['C1','19:59','20:07'],['Q1','20:11','20:16'],['L1','20:20','20:37'],
  ['A1','20:41','21:14'],['T1','21:23','21:42']
]);
assert.deepEqual(recut.changes.map(c=>c.old.kind),['shim','assemble']);
assert.equal(recut.plan.onTime,48);
assert.equal(recut.delta,0);
assert.deepEqual(stations.cut.map(m=>{
   const r=qualityPlan(reference,1,'recut',m);
   return [wall(r.plan.end),r.lost,r.queue,r.collisions[0]?.blockedBy??null];
}),[
  ['21:50',0,0,null],['22:35',6,50,'existing'],['22:09',6,24,'existing'],['23:13',6,88,'outage']
]);
assert.deepEqual(stations.cut.map(m=>wall(qualityPlan(reference,1,'replace',m).plan.end)),
 ['22:04','22:54','22:28','23:32']);
assert.deepEqual(qualityPlan(reference,1,'recut'),qualityPlan(reference,1,'recut','C2'));
assert.deepEqual(qualityPlan(reference,1,'replace'),qualityPlan(reference,1,'replace','C2'));
assert.throws(()=>qualityPlan(reference,1,'unknown'),RangeError);
for(const i of [-1,0,1.2,9,'1',NaN])assert.throws(()=>qualityPlan(reference,i,'pass'),RangeError);
assert.throws(()=>qualityPlan(reference,1,'replace','Q1'),RangeError);
assert.throws(()=>qualityPlan(recut.plan,1,'recut'),TypeError);

const counts={scenarios:0,plans:0,dispositions:0,attempts:0,collisions:0};
const byTime=(a,b)=>a.start-b.start||a.lot-b.lot;
const length=o=>o.end-o.start;
function check(base,j,action,mill){
   const r=qualityPlan(base,j.lot,action,mill),{lot,plan,extra,transfers,attempts,collisions}=r;
   counts.dispositions++;
   const [cut,probe,...remaining]=j.tasks;
   assert.equal(r.at,probe.end);
   assert.equal(r.gauge,probe.station);
   assert.equal(r.mill,mill??cut.station);
   assert.equal(r.action,action);
   assert.equal(r.lotId,j.lot);
   assert.equal(plan.lots.length,base.lots.length);
   assert.equal(plan.qty,base.qty);
   assert.equal(plan.preforms,base.preforms);
   assert.equal(plan.deadline,base.deadline);
   assert.deepEqual(plan.busy,base.busy);
   assert.deepEqual(plan.outage,base.outage);
   assert.equal(plan.end,Math.max(...plan.lots.map(q=>q.end)));
   assert.equal(plan.onTime,plan.lots.filter(q=>q.end<=plan.deadline).length*6);
   assert.equal(plan.cost,base.cost+r.costDelta);
   assert.equal(r.delta,plan.end-base.end);
   assert.equal(r.lotDelta,lot.end-j.end);
   assert.equal(r.slack,plan.deadline-plan.end);
   assert.equal(r.lotSlack,plan.deadline-lot.end);
   assert.equal(r.lost,base.onTime-plan.onTime);
   assert.ok(r.lost===0||r.lost===6);
   assert.ok(r.delta>=0&&r.lotDelta>=r.delta);
   assert.deepEqual(lot.tasks.map(x=>x.kind),kinds);
   assert.deepEqual(lot.tasks.slice(0,2),[cut,probe]);
   const previous=base.ops.filter(o=>o.lot!==j.lot).sort(byTime);
   const after=plan.ops.filter(o=>o.lot!==j.lot).sort(byTime);
   assert.deepEqual(after,previous);
   for(const old of base.lots)if(old!==j)assert.deepEqual(plan.lots[old.lot-1],old);
   if(action==='pass'){
      assert.deepEqual(plan,base);
      assert.deepEqual([extra,transfers,attempts,collisions,r.changes],[[],[],[],[],[]]);
      return
   }
   const actual=plan.ops.filter(o=>o.lot===j.lot);
   if(action==='hold'){
      assert.equal(lot.end,Infinity);
      assert.equal(plan.end,Infinity);
      assert.equal(r.slack,-Infinity);
      assert.equal(r.held,true);
      assert.ok(lot.tasks.slice(2).every(o=>o.cancelled));
      assert.deepEqual(actual,[cut,probe]);
      assert.deepEqual(r.changes,remaining.map(old=>({old,now:null})));
      assert.deepEqual([extra,transfers,attempts,collisions],[[],[],[],[]]);
      assert.equal(r.costDelta,0);
      return
   }

   const recheck=action==='remeasure',replace=action==='replace';
   const kindsExpected=recheck?[['probe',probe.station,'remeasure',6]]:
      [['cut',mill,action,replace?27:8],['probe',probe.station,'retest',5]];
   assert.deepEqual(extra.map(o=>[o.kind,o.station,o.quality,length(o)]),kindsExpected);
   assert.deepEqual(actual,[cut,probe,...extra,...lot.tasks.slice(2)]);
   assert.equal(lot.end,actual.at(-1).end+8);
   assert.equal(r.costDelta,recheck?7:replace?82:21);
   assert.equal(r.materialCost,replace?23:0);
   assert.equal(r.machineCost,Math.round((recheck?390:(replace?27:8)*118+325)*100/60)/100);
   assert.deepEqual(r.changes,remaining.flatMap((old,k)=>{
      const now=lot.tasks[2+k];
      return old.station===now.station&&old.start===now.start?[]:[{old,now}]
   }));
   const reservations=[...previous,...base.busy,cut,probe];
   if(base.outage)reservations.push(base.outage);
   const selected=attempts.filter(x=>x.selected);
   assert.equal(selected.length,actual.length-2);
   assert.equal(attempts.length,selected.length+1); // A1 + A2
   assert.deepEqual(collisions,selected.flatMap(x=>x.collisions));
   assert.equal(r.queue,selected.reduce((sum,x)=>sum+x.wait,0));
   assert.equal(r.queue,collisions.reduce((sum,x)=>sum+x.wait,0));
   assert.equal(transfers.length,selected.length-(recheck?1:0));
   let previousTask=probe,move=0;
   for(const [index,o] of actual.slice(2).entries()){
      const old=o.quality?null:j.tasks[kinds.indexOf(o.kind)];
      const transit=o.quality==='remeasure'?0:4;
      const min=Math.max(previousTask.end+transit,old?.start??0,o.kind==='assemble'?j.kitReady:0);
      assert.equal(o.ready,min);
      assert.ok(o.start>=min&&o.start>=probe.end);
      if(old)assert.equal(length(old),length(o));
      if(transit){
        const tr=transfers[move++];
        assert.equal(tr.from,previousTask.station);assert.equal(tr.to,o.station);
        assert.equal(tr.start,previousTask.end);assert.equal(length(tr),4);
        assert.equal(tr.buffer,o.start-tr.end);
      }
      const alternatives=o.kind==='assemble'?stations.assemble:[o.station];
      const candidates=attempts.filter(c=>c.quality===(o.quality??null)&&c.kind===o.kind);
      assert.equal(candidates.length,alternatives.length);
      const possible=[];
      for(const station of alternatives){
         const candidate=candidates.find(c=>c.station===station);
         const occupied=reservations.filter(x=>x.station===station);
         const duration=length(o);
         let time=min;
         while(occupied.some(x=>x.start<time+duration&&x.end>time))time++;
         assert.equal(candidate.start,time);
         assert.equal(candidate.end,time+duration);
         assert.equal(candidate.wait,time-min);
         let cursor=min;
         for(const conflict of candidate.collisions){
            assert.equal(conflict.tried,cursor);
            assert.ok(occupied.some(x=>x.start===conflict.start&&x.end===conflict.end));
            assert.ok(conflict.start<cursor+duration&&conflict.end>cursor);
            assert.equal(conflict.free,Math.max(0,conflict.start-cursor));
            cursor=conflict.until;
            counts.collisions++;
         }
         assert.equal(cursor,time);
         possible.push(time);
         counts.attempts++;
      }
      assert.equal(o.start,Math.min(...possible));
      assert.equal(selected[index].station,o.station);
      assert.equal(selected[index].start,o.start);
      assert.equal(selected[index].end,o.end);
      reservations.push(o);previousTask=o;
   }
}

for(const qty of [24,48,72])for(const deadline of [360,480,600])
for(const bases of [0,18,30])for(const late of [false,true]){
  const sim=solve7({qty,deadline,bases,late});
  for(const key of ['raw','normal','wait','recovery',...sim.choices]){
    const plan=sim[key],original=JSON.stringify(plan);
    for(const lot of plan.lots){
      for(const a of ['pass','hold','remeasure'])check(plan,lot,a);
      for(const a of ['recut','replace'])for(const m of stations.cut)check(plan,lot,a,m);
    }
    assert.equal(JSON.stringify(plan),original,'Input changed');
    counts.plans++;
  }
  counts.scenarios++;
}
assert.equal(counts.scenarios,54);
assert.equal(counts.plans,378);
assert.equal(counts.dispositions,33264);
console.log('Post-inspection finite capacity rebooking passed',counts);
