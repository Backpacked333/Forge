import assert from 'node:assert/strict';
import {slow,fast,ready,sooner,say,order,perHour,lost,part,ticks,sunAt} from '../src/sim/facts.js';
assert.equal(order.qty,20);assert.equal(ticks*.001,+(part.seat[1]-part.seat[0]).toFixed(3));
assert.ok(part.aim>part.seat[0]&&part.aim<part.seat[1]);assert.ok(Math.abs(part.cm3*2.7-part.grams)<2,'weight follows from volume');
assert.deepEqual([say(ready.slow).day,say(ready.slow).week],['Friday',2]);assert.deepEqual([say(ready.fast).day,say(ready.fast).clock],['Tuesday','14:42']);
assert.ok(sooner>16.5&&sooner<17.5);assert.ok(slow.days>14&&slow.days<16);assert.ok(fast.days<2);
assert.equal(perHour,500);assert.equal(lost(24),12000);
const noon=sunAt(12.08),early=sunAt(5);assert.ok(noon.el>20&&noon.el<23);assert.ok(early.el<0);assert.ok(sunAt(9).az<180&&sunAt(15).az>180);
console.log('Facts: ready '+say(ready.slow).day+' of week '+(say(ready.slow).week+1)+' or '+say(ready.fast).day+' '+say(ready.fast).clock+'. '+sooner.toFixed(1)+' days sooner.');
