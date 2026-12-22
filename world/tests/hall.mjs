// The hall: what limits a hundred new designs a week, and what each choice earns.
import assert from 'node:assert/strict';
import {passes,cuts,perCell,flow,step,start,yearOf,darkYear,could,byHandMore,asked,money} from '../src/sim/hall.js';
import {factoryCase} from '../../src/vision15.js';
const near=(a,b,e,t)=>assert.ok(Math.abs(a-b)<=e,`${t}: ${a} is not near ${b}`);
near(perCell,68,.5,'orders of ten one full cell cuts in a week');
assert.equal(passes(1),63);assert.equal(passes(2),126);
near(passes(1,{plan:false}),12.6,.01,'first parts when one person plans by hand too');
near(cuts(1,{alone:false}),25.5,.1,'a cell that only runs while someone is there');
near(byHandMore,27,.01,'planning by hand, on each part');
// The brief's table for one first-part mill.
for(const [cells,busy,profit] of [[1,.93,.83],[2,.46,.45],[3,.31,.08],[4,.23,-.30]]){const f=flow({cells});near(f.busy.reduce((a,b)=>a+b,0)/cells,busy,.01,cells+' cells, busy share');near(f.profit/1e6,profit,.006,cells+' cells, a year');near(f.grows,37,.01,'the pile still grows');assert.equal(f.limit,'first')}
// Breaking even: orders of ten a week.
for(const [cells,want] of [[1,42],[2,52],[3,61],[4,70]]){let o=0;while(yearOf(o,cells)<0)o++;near(o,want,1,'break-even orders for '+cells)}
near(factoryCase({cells:1,running:.5}).profit,-324000,1000,'one cell at half load');
// More cells never help while first parts are the limit. A second first-part mill does.
for(const cells of [1,2,3,4])assert.equal(Math.round(flow({cells}).made),63);
assert.equal(flow({cells:1,provers:2}).limit,'cells');assert.equal(flow({cells:2,provers:2}).limit,'');assert.equal(flow({cells:2,provers:2}).grows,0);
assert.equal(flow({cells:4}).dark,3);near(darkYear,375000,1,'a dark cell for a year');
// Orders seen before skip the first part, so one mill is enough again.
assert.equal(flow({cells:2,provers:1,repeats:.5}).grows,0);assert.ok(flow({cells:2,provers:1,repeats:.5}).profit>flow({cells:2,provers:2}).profit);
// What the two proofs are worth here: without either one the same hall loses money.
near(flow({cells:2,provers:2}).profit/1e6,1.74,.006,'two of each, a year');assert.ok(flow({cells:2,provers:2,plan:false}).profit<0&&flow({cells:2,provers:2,alone:false}).profit<0);assert.equal(Math.round(flow({cells:2,provers:2,alone:false}).made),51);assert.equal(Math.round(passes(2,{plan:false})),25);
// The hour-by-hour hall agrees with the steady sum.
for(const o of [{cells:1},{cells:2},{cells:2,provers:2},{cells:1,provers:2},{cells:2,repeats:.4},{cells:2,plan:false},{cells:2,provers:2,alone:false}]){
 const s=start(400);let a;for(let h=0;h<168*8;h+=.25){if(h===168*4)a={...s};step(s,.25,o)}const want=flow(o),f={...o};
 near((s.came-a.came)/4,asked,.01,'a hundred a week');near((s.door+s.buffer-a.door-a.buffer)/4,(s.came-s.made-a.came+a.made)/4,1e-6,'nothing is lost');
 if(want.limit==='first')near((s.passed-a.passed)/4,passes(f.provers??1,f),.01,'first parts a week')}
// The two shortcuts the picture takes: a person's hours spread over the day, and cells that
// only turn while somebody is there. Both must come out at the same week.
for(const [name,o,at] of [['even',{cells:1},()=>({cells:1,even:true})],['days only',{cells:2,provers:2,alone:false},s=>({cells:s.t%24>=9?0:2,provers:2})]]){
 const s=start(400);let a;for(let h=0;h<168*8;h+=.25){if(h===168*4)a={...s};step(s,.25,at(s))}near((s.made-a.made)/4,flow(o).made,.6,name+', orders a week')}
const [lo,hi]=could();near(lo,.78,.005,'45 of 50, lowest true rate');near(hi,.97,.005,'45 of 50, highest true rate');
console.log('Hall: 1 first-part mill passes 63 designs a week, so 100 leave 37 behind. Two of each: '+money(flow({cells:2,provers:2}).profit)+' a year.');
