// A part planned in the CAD lab takes the same slots on the Production floor.
import './test-reader.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCAD} from './cad-reader.js';
import {buildJob,describeModel,floorPart} from './route6.js';
import {buildSurge} from './surge.js';
import {bays} from './dispatch.js';
import {getTransfers} from './transit.js';

const pick=({n,start,end})=>[n,start,end];
function occupancy(events,moves){
  const until=Array(162).fill(-Infinity),docks=new Set();
  for(const e of events){
    assert.equal(bays[e.n%18].kind,e.kind);
    assert.ok(until[e.n]<=e.start,'Station '+e.n+' is double booked at '+e.start);until[e.n]=e.end;
  }
  for(const m of moves)for(const [n,t] of [[m.from,m.start],[m.to,m.end-1]]){
    const key=(n>>1)+'@'+t;assert.ok(!docks.has(key),'Rail '+key+' is double booked');docks.add(key);
  }
}
let plans=0,rerouted=0;
for(const file of ['BM-110.step','LP-240.stl','AX-76.stl']){
  const input=await readCAD(new File([readFileSync(new URL('assets/examples/'+file,import.meta.url))],file)),model=describeModel(input);
  for(const metal of ['al','ss','pa'])for(const shortage of [false,true]){
    const job=buildJob(model,{metal,shortage}),part=floorPart(job);
    if(job.hold){assert.equal(part,null);continue}
    assert.equal(part.name,file);assert.equal(part.end,job.winner.end);
    assert.deepEqual(part.ops.map(pick),job.winner.ops.map(pick));
    // A quarantined part stops at inspection and frees the packing station.
    const held=floorPart(job,true);
    assert.equal(held.ops.at(-1).kind,'inspect');assert.equal(held.end,job.winner.qc.end);
    assert.equal(held.legs.length,held.ops.length-1);
    const trials=shortage?[{offline:part.hall}]:[{qty:1200},{qty:2400},{qty:4800,delay:120},{offline:part.hall},{offline:(part.hall+4)%9,useBases:false}];
    for(const option of trials){
      const plan=buildSurge({...option,part}),free=buildSurge(option);
      occupancy(plan.events,plan.moves);occupancy(plan.staticEvents,plan.staticMoves);
      for(const [events,moves,sample] of [[plan.events,plan.moves,plan.sample],[plan.staticEvents,plan.staticMoves,plan.staticSample]]){
        assert.deepEqual(events.filter(e=>e.own),part.ops);
        assert.deepEqual(moves.filter(m=>m.own),part.legs);
        for(const o of part.ops)assert.equal(sample((o.start+o.end)/2)[o.n].code,job.id);
      }
      for(const m of part.legs)assert.ok(getTransfers(m.start,plan).some(x=>x.n===m.from));
      assert.equal(plan.lots.reduce((sum,l)=>sum+l.qty,0),plan.qty);
      assert.ok(plan.lots.every(l=>!l.own));
      const slots=p=>new Set(p.events.filter(e=>!e.own).map(e=>[e.code,e.kind,e.branch,e.n,e.start].join()));
      const before=slots(free);
      for(const s of slots(plan))if(!before.has(s))rerouted++;
      plans++
    }
  }
  input.geometry.dispose();
}
assert.ok(rerouted>0,'One more part must take capacity from somebody');
console.log('CAD parts on the floor passed',{plans,rerouted});
