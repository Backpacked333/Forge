// The reader suite installs the offline STEP worker used by this test.
import './test-reader.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCAD} from './cad-reader.js';
import {buildJob,campus,describeModel} from './route6.js';
import {bays} from './dispatch.js';

const floor=campus();
assert.ok(floor.events.length && floor.moves.length);
assert.equal(floor.calendar.length,162);
assert.equal(floor.rails.length,81);
// Independently reconstruct occupancy using immutable background events.
const stations=Array.from({length:162},()=>[]);
for(const event of floor.events){
  assert.ok(!event.hero);
  stations[event.n].push([event.start,event.end]);
}
const key=(n,t)=>Math.floor(n/2)+'@'+t;
const busy=new Set();
for(const m of floor.moves){
  assert.ok(!m.hero);
  busy.add(key(m.from,m.start));
  busy.add(key(m.to,m.end-1));
}
let checked=0,transfers=0,ops=0;
function verify(job){
  assert.equal(job.hold,'');
  assert.ok(job.planned);
  assert.equal(job.bids.length,9);
  assert.equal(new Set(job.bids.map(b=>b.h)).size,9);
  assert.ok(!job.routes[0].limits);
  assert.equal(job.routes[0].score,Math.min(...job.routes.filter(q=>!q.limits).map(q=>q.score)));
  const [best]=job.bids.filter(x=>x.h!==job.offline).sort((a,b)=>a.end-b.end||a.wait-b.wait);
  assert.equal(job.winner,best);
  for(const proposal of job.bids){
    const {ops:steps,legs,make,qc,h,end}=proposal;
    const finish=['metal','polymer'].includes(job.method)?['finish']:[];
    assert.deepEqual(steps.map(x=>x.kind),['stock',job.method,...finish,'inspect','ship']);
    assert.equal(make,steps[1]);
    assert.equal(qc,steps.at(-2));
    assert.equal(make.end-make.start,job.routes[0].time);
    assert.equal(end,steps.at(-1).end);
    assert.equal(legs.length,steps.length-1);
    const own=new Set();
    for(const [i,o] of steps.entries()){
      const earliest=i===0?job.supply.ready+job.routes[0].penalty:legs[i-1].end;
      assert.ok(o.start>=earliest && o.end>o.start);
      assert.equal(o.wait,o.start-earliest);
      assert.equal(Math.floor(o.n/18),h);
      assert.equal(bays[o.n%18].kind,o.kind);
      assert.ok(stations[o.n].every(([a,b])=>o.start>=b||o.end<=a),'Busy machine '+o.id);
      ops++;
    }
    for(const [i,m] of legs.entries()){
      assert.equal(m.from,steps[i].n);
      assert.equal(m.to,steps[i+1].n);
      assert.ok(m.start>=steps[i].end && m.end>m.start && m.end<=steps[i+1].start);
      for(const k of [key(m.from,m.start),key(m.to,m.end-1)]){
        assert.ok(!busy.has(k)&&!own.has(k),'Busy rail '+k);
        own.add(k);
      }
      transfers++;
    }
    checked++;
  }
}

const examples=[
  ['BM-110.step',7,{al:'cnc',ss:'cnc',pa:'polymer'}],
  ['LP-240.stl',25,{al:'laser',ss:'laser',pa:'polymer'}],
  ['AX-76.stl',1,{al:'cnc',ss:'metal',pa:'polymer'}]
];
const ids=new Set();
for(const [file,openings,expected] of examples){
  const input=await readCAD(new File([readFileSync(new URL('assets/examples/'+file,import.meta.url))],file));
  const m=describeModel(input);
  assert.equal(m.form.features.throughHoles,openings);
  assert.equal(m.flat,file==='LP-240.stl');
  assert.equal(describeModel({...input,name:'renamed'}).baseID,m.baseID);
  for(const [metal,method] of Object.entries(expected)){
    const job=buildJob(m,{metal});
    assert.equal(job.method,method);
    assert.equal(job.model,m);
    assert.ok(!ids.has(job.id));
    ids.add(job.id);
    verify(job);
    for(const shortage of [false,true]){
      const candidate=buildJob(m,{metal,shortage});
      if(shortage){
        verify(candidate);
        assert.ok(!candidate.supply.initial);
        assert.ok(candidate.supply.ready>job.supply.ready);
        assert.equal(candidate.id,job.id);
      }
      const offline=candidate.winner.h;
      const diverted=buildJob(m,{metal,shortage,offline});
      verify(diverted);
      assert.notEqual(diverted.winner.h,offline);
      assert.equal(diverted.id,candidate.id);
      assert.deepEqual(diverted.winner,candidate.bids[1]);
    }
    assert.deepEqual(buildJob(m,{metal}).bids,job.bids);
  }
  for(const patch of [{closed:false},{volume:null},{solids:2},{dims:[1200,1200,400]},{dims:[10,10,.01]}]){
    const flagged=buildJob({...m,...patch},{metal:'al'});
    assert.ok(flagged.hold && !flagged.planned);
  }
  input.geometry.dispose();
}
console.log('CAD routing passed',{designs:examples.length,proposals:checked,operations:ops,transfers});
