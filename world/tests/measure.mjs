import assert from 'node:assert/strict';
import {aim,reading,short,aside,thinner,reads,tells,best,fits,hot,after,judge,window,good,follow,ridge,ticksLeft} from '../src/sim/measure.js';
import {part} from '../src/sim/facts.js';
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m||''} ${a} should be ${b}`);
near(aim,42.0125,1e-9);near(short,.0325,1e-9);near(aside,.01625,1e-9);near(thinner,4.3,.1);near(hot,33.3,.3);
// One more touch: only the outside of the ring tells the three causes apart.
near(reads('boss').cutter,54.0325,1e-4);near(reads('boss').heat,53.958,.001);near(reads('boss').chip,54,1e-9);
near(reads('same').cutter,41.98,1e-9);near(reads('low').heat,41.98,.001);near(reads('same').chip,42.0125,1e-9);
assert.equal(tells('same'),0);assert.equal(tells('low'),0);near(tells('boss'),32,1);assert.equal(best,'boss');
assert.deepEqual(fits('boss',54.032),['cutter']);assert.deepEqual(fits('boss',53.958),['heat']);assert.deepEqual(fits('same',41.98),['cutter','heat']);
// Moving the cutter.
assert.equal(after(.016),42.012);assert.equal(after(.01),42);assert.equal(after(.022),42.024);assert.equal(after(.032),42.044);
assert.equal(judge(.009).kind,'small');assert.equal(judge(.016).kind,'good');assert.equal(judge(.0325).kind,'scrap');near(window[0],.01,1e-9);near(window[1],.0225,1e-9);assert.equal(good,.016);assert.equal(after(good),part.aim);assert.equal(ticksLeft(42.012),12);
near(ridge()*1000,.12,.01,'ridge in thousandths');
// Left alone the seat walks out of the band. Aimed ahead it stays in.
const [lo,hi]=part.seat,no=follow(6,{learn:false}),yes=follow(20,{noise:.001});
assert.ok(no[4]<lo,'without learning the fifth part is bad');assert.ok(yes.every(s=>s>=lo&&s<=hi),yes.join());assert.ok(yes.slice(6).every(s=>Math.abs(s-42.012)<.005));
console.log('measure: ok');
