import assert from 'node:assert/strict';
import {push,rad,rpm,run,best,start,step,readings,trip,ring,cruise,rated,R,quick,fitting} from '../src/sim/rotor.js';
import {ready,sooner,lost,order,turbine} from '../src/sim/facts.js';
const near=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol,`${what}: ${a} should be ${b} within ${tol}`);
// Force at rest in a 9 m/s wind, from the brief.
near(push(0,45)/1e3,221,3,'force at rest, part-way');near(push(0,0)/1e3,41,2,'force at rest, flat');assert.ok(push(0,90)<0,'edge-on gives no push');
assert.ok(push(rad(12),0)>push(rad(12),20),'flat wins once it is moving');
// Edge-on: nothing happens.
near(rpm(run(()=>90,20).s.w),0,.01,'edge-on stays still');
// Straight to flat takes much longer than following the speed.
const flat=run(()=>0,70,.02,0),good=run(s=>best(rpm(s.w)),70),part=run(()=>45,60);
console.log('flat joins at',flat.joined?.toFixed(1),'follow joins at',good.joined?.toFixed(1),'12 rpm at',good.at12?.toFixed(1),'part-way hangs at',part.top.toFixed(2),'rpm, end',Math.round(good.s.kW),'kW at',rpm(good.s.w).toFixed(1),'rpm');
near(flat.joined,41,4,'flat, seconds to join');near(good.joined,24,3,'follow, seconds to join');near(good.at12,27,3,'follow, seconds to 12 rpm');
assert.equal(part.joined,null);near(part.top,3,.6,'part-way hangs');near(good.s.kW,990,20,'power in a 9 m/s wind');near(rpm(good.s.w),turbine.rpm,.1,'speed in a 9 m/s wind');assert.equal(cruise,turbine.rpm);assert.equal(rated,turbine.rated);assert.equal(R*2,turbine.rotor);
// The groan is heard when flat too soon and not when following.
{const s=start();s.want=0;let worst=0;for(let i=0;i<1500;i++){step(s,.02);worst=Math.max(worst,s.stall)}assert.ok(worst>.8)}
{const s=start();let worst=0;for(let i=0;i<1500;i++){s.want=best(rpm(s.w));step(s,.02);worst=Math.max(worst,s.stall)}assert.ok(worst<.12,'following is quiet '+worst)}
// Left alone, the start is shown fast: short enough to watch, and it still ends at full power. In life it takes about half a minute.
{const s=start();let t=0;for(;t<20&&s.kW<=976;t+=1/60){const n=rpm(s.w),fast=quick(n);s.want=best(n);for(let i=0;i<18;i++)step(s,fast/60/18)}assert.ok(t>4&&t<9,'start hands off takes '+t.toFixed(1)+' s');assert.ok(s.t>25&&s.t<42,'and in life '+s.t.toFixed(0)+' s');assert.equal(quick(cruise),2);assert.ok(quick(0)>8)}
// Two readings.
assert.equal(readings(1).apart,0);assert.equal(readings(-1.1).blade,-1.1);near(readings(3.3).apart,trip.apart,.15,'parted by the trip point');assert.ok(readings(5).blade<1.6&&readings(-5).blade>-1.6);assert.equal(readings(5,false).apart,0);
near(ring.tooth,2.4,1e-9,'degrees a tooth');assert.equal(ring.teeth/ring.small,ring.ratio);
near(readings(9).tilt,8,1e-9,'the small gear tips');
// What the wait is worth.
near(sooner,17.05,.05,'days sooner');near(lost(ready.slow-ready.fast)/1000,204.55,.1,'MWh in that time');near(lost(24)/1000,12,1e-9,'MWh a day');assert.equal(order.qty,20);
// The climb and the fitting are the same for both, so they change nothing about the days between them, and both fit on the 20 day line.
assert.ok(fitting>0&&ready.slow/24+fitting<20);
near(lost(ready.slow-ready.fast)/turbine.home,19,.2,'homes for a year');
console.log('rotor and readings: fine');
