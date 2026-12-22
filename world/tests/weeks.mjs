// node world/tests/weeks.mjs
import assert from 'node:assert/strict';
import {counted,runs,end,where,worked,spent,stretches,ahead,open,cutMinutes,parts} from '../src/sim/weeks.js';
import {say,ready,sooner} from '../src/sim/facts.js';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} is not ${b}`);
// The order: 11.5 days of waiting in 14.85, ready the third Friday.
near(counted.waiting,11.5);near(counted.working,3.35);near(counted.days,14.85);near(counted.share,.774,.001);
const {slow,faster,forge}=runs,s=say(end.slow),q=say(end.faster),f=say(end.forge);
assert.deepEqual([s.day,s.week,s.clock],['Friday',2,'15:48']);assert.deepEqual([f.day,f.week,f.clock],['Tuesday',0,'14:42']);near(ready.fast,30.7);near(sooner,17.05,.01);
// A mill twice as fast is ready one day earlier, and no more.
assert.deepEqual([q.day,q.week],['Thursday',2]);assert.ok(end.slow-end.faster>16&&end.slow-end.faster<25,end.slow-end.faster);
for(const k of Object.keys(runs)){const t=runs[k];near(t.at(-1).end,end[k],.01);assert.equal(t.length,7);
 // Steps follow each other and nothing overlaps.
 t.forEach((r,i)=>{assert.ok(r.from<=r.start&&r.start<r.end);if(i)near(r.from,t[i-1].end,1e-6)});
 // The stretches cover every hour once.
 const l=stretches(k);near(l[0].from,0);l.forEach((x,i)=>{assert.ok(x.to>x.from);if(i)near(x.from,l[i-1].to)});const {on,off}=spent(end[k],k);near(on+off,end[k],.01)}
// Work only ever happens in opening hours, and adds up to what was planned.
for(const r of slow)assert.ok(open(r.start+.01)&&open(r.end-.01),r.key);
for(const x of stretches('slow'))if(x.on)assert.ok(open(x.from+.01)&&open((x.from+x.to)/2)&&open(x.to-.01),JSON.stringify(x));
near(spent(end.slow).on,counted.working*8,.01);near(worked(24*7),40);near(worked(end.slow),14.85*8,.01);
// With nobody waiting, the only wait left is for the van.
assert.ok(where(1).waits&&!where(.05,'forge').waits&&where(20,'forge').waits);assert.equal(where(20,'forge').step.key,'ship');near(spent(end.forge,'forge').off,12,.001);
// The mill: 20 parts at 46 minutes, the same in both runs.
near((forge[4].end-forge[4].start)*60/cutMinutes,parts,.05);near((worked(slow[4].end)-worked(slow[4].start))*60/cutMinutes,parts,.05);
assert.ok(where(slow[4].start+.1).cutting&&!where(slow[4].start+1).cutting);
// What the screen says about cutting: 46 minutes is one part, all twenty are about 15 hours, and that is all the cutting there is.
assert.equal(Math.round(cutMinutes*parts/60),15);near(stretches('slow').filter(x=>x.on&&x.from>=slow[4].start-1e-6&&x.to<=slow[4].end+1e-6).reduce((a,x)=>a+x.to-x.from,0),cutMinutes*parts/60,.05);
// The queue: four orders ahead after two days' wait begins, fewer every day, none when the work starts.
assert.equal(ahead(0),4);assert.equal(ahead(slow[0].start-20),1);assert.equal(ahead(slow[0].start-.01),0);assert.equal(ahead(slow[0].start+.01),0);assert.equal(ahead(slow[1].from+.01),3);assert.equal(ahead(5,'forge'),0);
let was=9;for(let h=slow[4].from+.01;h<slow[4].start;h+=1){assert.ok(ahead(h)<=was);was=ahead(h)}
console.log('Three weeks: all sums hold.',{ready:end,worked:spent(end.slow).on.toFixed(1),waited:spent(end.slow).off.toFixed(1)})
