import assert from 'node:assert/strict';
import * as d from '../src/sim/doors.js';
for(const k of Object.keys(d.tests))console.log(k,d.tests[k].map(([t,v])=>t+' '+Math.round(v)).join(' | '),Math.round(d.cost(k)),d.plates(k));
assert.deepEqual(['software','cells','hall'].map(k=>d.round(d.cost(k))),[25000,300000,60000]);
assert.deepEqual(['software','cells','hall'].map(d.plates),[5,60,12]);
assert.equal(d.full.hall,960000);assert.equal(d.soft.price,21000);assert.equal(d.soft.value,105000);assert.equal(d.cell.keep,300000);
assert.equal(d.money(21000),'$21,000');assert.equal(d.money(1100000),'$1.1 million');assert.equal(d.money(960000),'$960,000');
// The pass marks are the ones on the Vision page.
assert.match(d.options.software.pass,/80 of 100/);assert.match(d.options.cell.pass,/twice or less in 30 nights/);assert.match(d.options.factory.pass,/45 of 50/);
assert.equal(d.open({}),false);assert.equal(d.open({plan:true}),false);assert.equal(d.open({plan:true,alone:true}),true);
assert.equal(d.stamp('software'),'You would open the software door first.');
for(const q of d.doors)for(const t of [q.sell,q.keep,q.proof,q.after,q.risk,...q.first,...q.last,...q.hard])assert.ok(t.split(' ').length<=14,t);
console.log('doors ok')
