// node world/tests/weeks.mjs
import assert from 'node:assert/strict';
import {counted,tracks,end,where,finished,worked,dust,turnsAt,hourAt,coast,sunDir,sunlit,light,open,cutMinutes,parts} from '../src/sim/weeks.js';
import {say,sunAt,ready,sooner} from '../src/sim/facts.js';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} is not ${b}`);
// The order: 11.5 days of waiting in 14.85, ready the third Friday.
near(counted.waiting,11.5);near(counted.working,3.35);near(counted.days,14.85);near(counted.share,.774,.001);
const [slow,fast]=tracks,s=say(end[0]),f=say(end[1]);
assert.deepEqual([s.day,s.week,s.clock],['Friday',2,'15:48']);assert.deepEqual([f.day,f.week,f.clock],['Tuesday',0,'14:42']);near(ready.fast,30.7);near(sooner,17.05,.01);
// Steps follow each other and nothing overlaps.
for(const t of tracks){assert.equal(t.length,7);t.forEach((r,i)=>{assert.ok(r.from<=r.start&&r.start<r.end);if(i)near(r.from,t[i-1].end,1e-6)})}
// Work only ever starts and ends in opening hours.
for(const r of slow){assert.ok(open(r.start+.01)&&open(r.end-.01),r.key)}
// The first run waits, the second does not until the van.
assert.ok(where(1).waits);assert.ok(!where(.05,true).waits);assert.ok(where(20,true).waits);assert.equal(where(20,true).step.key,'ship');
// The mill: 20 parts at 46 minutes, the same in both runs.
near((fast[4].end-fast[4].start)*60/cutMinutes,parts,.05);near((worked(slow[4].end)-worked(slow[4].start))*60/cutMinutes,parts,.05);
assert.equal(finished(end[0]),20);assert.equal(finished(fast[4].start+cutMinutes/60+.001,true),1);assert.equal(finished(slow[4].start-1),0);assert.ok(where(slow[4].start+.1).cutting&&!where(slow[4].start+1).cutting);
near(worked(24*7),40);near(worked(end[0]),14.85*8,.01);
// The sun: noon height and dusk as in the brief, and it moves left to right.
near(sunAt(8).el,2.9,.15);near(sunAt(12).el,21.5,.1);near(sunAt(16).el,4.2,.15);assert.ok(sunAt(17).el<-4);
let x=-9;for(let c=8;c<16.4;c+=.2){const d=sunDir(c);near(Math.hypot(...d),1);assert.ok(d[0]>x);x=d[0]}
// The beam crosses the block on the bench (0.95 m up) for much of the day, never at night.
const hours=[];for(let c=0;c<24;c+=.1)if(sunlit(0,.95,0,c))hours.push(c);assert.ok(hours.length*.1>2.5,String(hours.length));assert.ok(hours[0]>8&&hours.at(-1)<16.6);
assert.ok(!sunlit(0,.95,0,3)&&!sunlit(0,.95,4,12)&&sunlit(0,3,-5.35,12));
// Dragging: one turn is one day, there and back.
for(const h of [0,3.3,17,40,205.5,439.8]){near(hourAt(turnsAt(h)),h,1e-6);near(turnsAt(h+24)-turnsAt(h),1,1e-6)}
assert.ok(coast(9,.1,9)<=1.5);assert.ok(coast(1,1,1)<coast(1,1,8));
assert.ok(dust(60)>dust(10)&&dust(slow[1].start+.1)<dust(slow[1].start-.1));
assert.ok(light(12).sun>.9&&light(2).sun===0&&light(2).sky<.01);
console.log('Three weeks: all sums hold. The sun is on the block from',hours[0].toFixed(1),'to',hours.at(-1).toFixed(1));
