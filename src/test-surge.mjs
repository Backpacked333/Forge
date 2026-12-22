import assert from "node:assert/strict";
import {bays} from "./dispatch.js";
import {sequence,beyond} from "./director.js";
import {buildSurge} from "./surge.js";

// Run in src via node test-surge.mjs.
let scenarios=0,schedules=0,ops=0,transfers=0,lowUnits=Infinity,lowSKUs=Infinity,lowNonhero=Infinity,highActive=0;
function check(plan,frozen){
  const {offline,qty,material}=plan;
  const [lots,moves,events,sample,end]=frozen?
    [plan.staticLots,plan.staticMoves,plan.staticEvents,plan.staticSample,plan.baselineEnd]:
    [plan.lots,plan.moves,plan.events,plan.sample,plan.end];
  const windows=Array(162).fill(-Infinity),transferSlots=new Set(),jobs=new Map();
  assert.equal(events.length,plan.events.length);
  assert.equal(lots.reduce((a,l)=>a+l.qty,0),qty);
  assert.equal(Math.max(...lots.map(l=>l.end)),end);
  let prev=-Infinity;
  let score=sequence({lots,end});
  for(let c of beyond({...plan,lots,end},score,frozen)){
    assert.ok(c.start>=score.last&&c.end<=end);
    assert.equal(sample(c.start)[c.n].code,c.code)
  }
  for(let c of score.cuts){
    assert.ok(c.start>=prev && c.start<c.end && c.end<=end);
    if(c.leg)assert.ok(moves.includes(c.leg));
    else if(c.n>=0)assert.equal(sample(c.start)[c.n].lot,c.lot);
    prev=c.end
  }
  prev=-Infinity;
  for(const e of events){
    assert.ok(prev<=e.start&&e.start<e.end);prev=e.start;
    assert.ok(windows[e.n]<=e.start,'Machine conflict');
    assert.equal(bays[e.n%18].kind,e.kind);
    windows[e.n]=e.end;
    assert.ok(e.qty>0&&e.qty<=12);
    if(e.hero){
      const job=lots[e.lot];
      assert.equal(e.code,job.code);assert.equal(e.source,job.source);
      assert.ok(e.start>=job.available);
      assert.ok(job.ops.includes(e));
      assert.notEqual(job.hall,offline);
      assert.equal(Math.floor(e.n/18),job.hall)
    }
    const row=jobs.get(e.code)||[];
    if(row.length)assert.equal(row[0].sku,e.sku);
    row.push(e);jobs.set(e.code,row)
  }
  prev=-Infinity;
  for(const m of moves){
    assert.ok(prev<=m.start&&m.start<m.end);prev=m.start;
    assert.equal(Math.floor(m.from/18),Math.floor(m.to/18));
    for(const [n,t] of [[m.from,m.start],[m.to,m.end-1]]){
      const key=(n>>1)*100000+t;
      assert.ok(!transferSlots.has(key),'Rail booking conflict');transferSlots.add(key)
    }
    let row=jobs.get(m.code);
    assert.ok(row.some(e=>e.n===m.from&&e.end<=m.start&&e.branch===m.branch));
    assert.ok(row.some(e=>e.n===m.to&&e.start>=m.end))
  }
  for(const l of lots){
    assert.equal(l.offers.length,offline===-1?9:8);
    assert.equal(l.offers[0].hall,l.hall);
    assert.equal(Math.min(...l.offers.map(x=>x.end)),l.end);
    assert.equal(l.ops.length,6);
    assert.deepEqual(l.ops.map(e=>e.kind).sort(),['assembly','cnc','inspect','polymer','ship','stock']);
    assert.equal(l.legs.length,5);
    let body=l.ops.find(o=>o.kind==='cnc'),join=l.ops.find(o=>o.kind==='assembly');
    assert.equal(body.end-body.start,l.source==='base'?22:57);
    assert.deepEqual(l.legs.filter(m=>m.to===join.n&&m.end<=join.start).map(m=>m.branch).sort(),['Body','Cover','Hardware']);
    assert.equal(l.ops.at(-1).kind,'ship');
    assert.equal(l.ops.at(-1).end,l.end);
    assert.equal(l.start,l.ops[0].start)
  }
  let origins={base:0,blank:0,supplier:0};
  for(const j of lots)origins[j.source]+=j.qty;
  assert.deepEqual(origins,{base:material.bases,blank:material.blanks,supplier:material.buy});
  for(let t=-60;t<=end;t++){
    let s=sample(t),units=0,count=0,nonhero=0;
    const ids=new Set();
    assert.equal(s.length,162);
    for(let n=0;n<162;n++){
       let e=s[n];if(!e)continue;
       assert.equal(e.n,n);assert.ok(e.start<=t&&t<e.end);
       units+=e.qty;
       count++;
       if(!e.hero)nonhero+=e.qty;
       ids.add(e.sku)
    }
    lowUnits=Math.min(lowUnits,units);lowSKUs=Math.min(lowSKUs,ids.size);
    lowNonhero=Math.min(lowNonhero,nonhero);highActive=Math.max(highActive,count);
    assert.ok(units>500&&nonhero>240);
  }
  ops+=events.length;transfers+=moves.length;schedules++
}
for(let delay of [0,120,240])for(let qty of [1200,2400,4800])for(let useBases of [true,false])for(let offline of [-1,0,1,2,3,4,5,6,7,8]){
  const p=buildSurge({qty,useBases,offline,delay}),m=p.material;
  assert.equal(m.bases+m.blanks+m.buy,qty);
  assert.equal(m.bases,useBases?Math.min(960,qty):0);
  assert.equal(m.covers,qty);assert.equal(m.bolts,qty*4);
  assert.equal(m.deliveries.reduce((sum,d)=>d.qty+sum,0),m.buy);
  for(let [i,d] of m.deliveries.entries()){
     assert.equal(d.at,180+delay+120*i);
     assert.equal(p.lots.filter(l=>l.available===d.at).reduce((sum,l)=>l.qty+sum,0),d.qty)
  }
  assert.equal(p.allocation.reduce((a,b)=>a+b),qty);
  assert.ok(p.prebooked>=p.moved&&p.moved>0);
  assert.ok(p.prebookedOrders>=p.movedOrders&&p.movedOrders>=p.delayed&&p.delayed>0);
  assert.ok(p.end<=p.baselineEnd,JSON.stringify({qty,useBases,offline,end:p.end,baselineEnd:p.baselineEnd}));
  for(let t=-60;t<0;t++)assert.deepEqual(p.sample(t),p.staticSample(t));
  for(let frozen of [false,true])check(p,frozen);
  scenarios++
}
console.log({scenarios,schedules,ops,transfers,lowUnits,lowSKUs,lowNonhero,highActive})

