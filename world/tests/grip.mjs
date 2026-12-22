import assert from 'node:assert/strict';
import * as g from '../src/sim/grip.js';
const all=g.everyGrip(),count=k=>all.filter(q=>q.ends===k).length;
// The machinist's own table, with every safety factor on.
let lost=0,hit=0,sprung=0;const kept=[];
for(const q of all){if(Math.min(g.slide(q.b,q.F,2),g.tip(q.b,q.F))<1-1e-9)lost++;else if(g.jaw(q.b,1)<1-1e-9)hit++;else if(g.spring(q.b,q.F,8)<1-1e-9)sprung++;else kept.push([q.b,q.F])}
assert.deepEqual([lost,hit,sprung,kept.length],[197,84,106,13]);
assert.deepEqual(kept.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),[[4.5,7],[5,7],[5.5,7],[5.5,8],[6,7],[6,8],[6.5,7],[6.5,8],[6.5,9],[7,7],[7,8],[7,9],[7,10]]);
assert.equal(all.filter(q=>q.safe).length,13);
const top=g.best();assert.deepEqual([top.b,top.F],[g.plan.bite,g.plan.rough]);assert.ok(Math.abs(top.margin-1.19)<.005,top.margin);
// Oval, in thousandths of a millimetre.
for(const [F,b,want] of [[8,6.5,6.7],[4,6.5,3.4],[14,4,15.6],[20,3,24.5]])assert.ok(Math.abs(g.oval(b,F)-want)<.06,`${F} ${b} ${g.oval(b,F)}`);
assert.equal(g.spent(6.5,4),3);assert.equal(g.spent(4,14),16);
assert.ok(Math.abs(g.holdsFinish()-7.74)<.02);
assert.ok(g.slide(5,6.3,2)>1&&g.slide(5,6.1,2)<1);
// An ordinary day: about sixty of the 400 are still standing, and all 13 safe ones are.
console.log({slides:count('slides'),tips:count('tips'),hits:count('hits'),springs:count('springs'),holds:count('holds')});
assert.equal(all.length,400);assert.ok(count('holds')>=54&&count('holds')<=66,count('holds'));
assert.ok(all.filter(q=>q.safe).every(q=>q.ends==='holds'));
// The island is one piece: every grip that holds has a neighbour that holds.
for(const q of all.filter(q=>q.ends==='holds'))assert.ok(all.some(r=>r.ends==='holds'&&r!==q&&Math.abs(r.i-q.i)<2&&Math.abs(r.j-q.j)<2),q.b+' '+q.F);
// The four answers on the screen say the same as the outcome.
for(const q of all){const c=g.checks(q.b,q.F,q.weak),bad=c.slide<1?'slides':c.tip<1?'tips':c.clear<=0?'hits':c.bend>c.may?'springs':'holds';assert.equal(bad,q.ends,q.b+' '+q.F)}
const oiled=all.filter(g.oily).length;assert.ok(oiled>13&&oiled<count('holds'));console.log({oiled});
console.log('grip ok')
