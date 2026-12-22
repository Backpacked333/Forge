// Run from this directory with node test-schedule.mjs.
import assert from 'node:assert/strict';
import {bays, tiles, recipes, transfer, makeSchedule} from './dispatch.js';

assert.equal(tiles.length,320);
assert.equal(new Set(tiles.map(c=>c.k)).size,320);
assert.equal(bays.length,18);
const overlap=(e,p)=>e.start<p.downUntil && e.end>p.downFrom;
const frozen=p=>p.jobs.slice(0,27).map(j=>[
  j.code,j.events.map(e=>[e.b.id,e.kind,e.start,e.end]),
  j.legs.map(l=>l.path.map(c=>c.k))
]);
const wip=frozen(makeSchedule());
let runs=0,legs=0,events=0;

function check(p,lots){
  assert.deepEqual(frozen(p),wip,'An existing commitment moved');
  assert.equal(p.primary.length,lots);
  assert.equal(p.end,Math.max(...p.primary.map(j=>j.end)));
  assert.equal(p.rails.length,9);
  assert.equal(p.machine.length,bays.length);
  for(const [kind,resources,gap] of [['machine',p.machine,3],['rail',p.rails,6]]){
    resources.forEach((list,i)=>list.forEach((e,n)=>{
      if(n)assert.ok(list[n-1].end+gap<=e.start,kind+' overlap '+i);
      assert.equal(kind==='machine'?e.b.i:e.b.pair,i);
      // Rail hands access independent staging even during spindle downtime.
      if(e.kind==='process' && e.b===p.closed)assert.ok(!overlap(e,p),'Process during outage');
      events++;
    }));
  }
  const occupancy=new Set(),edges=new Set();
  for(const l of p.legs){
    const path=l.path;
    assert.equal(path[0].port,l.start);
    assert.equal(path.at(-1).port,l.dest);
    assert.equal(l.at+transfer+path.length-1,l.input);
    assert.equal(l.input+transfer,l.finish);
    const event=kind=>l.job.events.find(e=>e.kind===kind && e.leg===l);
    assert.equal(event('out').start,l.at);
    assert.equal(event('in').end,l.finish);
    assert.ok(l.job.ops.some(o=>o.b===l.start && o.branch===l.branch && o.end<=l.at));
    assert.ok(l.job.ops.some(o=>o.b===l.dest && (o.branch===l.branch || o===l.job.join) && o.start>=l.finish));
    path.forEach((c,i)=>{
      const t=l.at+transfer+i;
      if(c===p.broken)assert.ok(t<p.downFrom || t>=p.downUntil,'Blocked tile used');
      if(i>0 && i<path.length-1)assert.ok(!c.port,'Shortcut through machine door');
      if(i){
        const a=path[i-1];
        assert.equal(Math.abs(a.x-c.x)+Math.abs(a.z-c.z),1,'Non-adjacent tiles');
        const edge=[t,Math.min(a.k,c.k),Math.max(a.k,c.k)].join('/');
        assert.ok(!edges.has(edge),'Crossing conflict '+edge);
        edges.add(edge);
      }
      for(let tick=t-(i?1:transfer);tick<=t+(i===path.length-1?transfer:1);tick++){
        const key=tick+'/'+c.k;
        assert.ok(!occupancy.has(key),'Tile conflict '+key);
        occupancy.add(key);
      }
    });
    legs++;
  }
  for(const job of p.primary){
    const expected=[...p.chosen.branches];
    if(p.chosen.merge)expected.push(['Matched kit',...p.chosen.merge]);
    for(const [branch,...route] of expected){
      assert.deepEqual(job.ops.filter(e=>e.branch===branch).map(e=>e.b.kind),route);
    }
    assert.equal(job.ops.at(-1).b.kind,'ship');
    assert.ok(job.start>=job.birth && job.end===job.ops.at(-1).end);
  }
}

for(const product of recipes.keys())for(const lots of [1,3]){
  const plan=issue=>makeSchedule({product,lots,issue});
  const outage=plan('machine'),detour=plan('tile');
  const fixed=makeSchedule({product,lots,issue:'machine',optimize:false});
  for(const p of [plan('none'),outage,detour,fixed]){
    check(p,lots);
    runs++;
  }
  assert.ok(outage.span<fixed.span,'Alternate machine did not recover time');
  assert.ok(fixed.primary[0].ops.some(o=>o.b===outage.closed));
  assert.ok(!outage.primary[0].ops.some(o=>o.b===outage.closed));
  assert.ok(detour.reference.primary[0].legs.some(l=>l.path.includes(detour.broken) && l.at>=detour.downFrom));
  assert.ok(detour.primary[0].legs.every(l=>!l.path.includes(detour.broken)));
}
console.log('Passed',runs,'schedules,',events,'machine and rail bookings,',legs,'pallet moves.');
