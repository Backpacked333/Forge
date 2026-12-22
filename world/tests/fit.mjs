import assert from 'node:assert/strict';
import {band,demo,allowed,squeeze,push,pressure,ballGap,creep,feel,trial,inBand,sinks,cold,roll,slow,reach} from '../src/sim/fit.js';
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m||''} ${a} should be ${b}`);
assert.equal(band.ticks,25);assert.equal(allowed.length,12);assert.equal(allowed[0],41.989);assert.equal(allowed.at(-1),42);
// The machinist's worked numbers.
near(push(5),243,3);near(push(20),974,8);near(push(30),1461,12);near(pressure(20),4.56,.01);
near(ballGap(20),4,.001);near(ballGap(30),0,.001);near(360/creep(42.025,41.989),1167,2,'turns to creep once round');near(360/creep(42.06,42),700,1);
near(cold(-20),18,.1);assert.equal(squeeze(41.975),20);
// Four feelings, in order, and no gaps between them.
assert.equal(feel(41.975).kind,'tight');assert.equal(feel(41.99).kind,'snug');assert.equal(feel(42.012).kind,'right');assert.equal(feel(42.045).kind,'loose');
assert.ok(feel(41.975).spin<.2&&feel(42.012).spin===9);
// The band draws itself: any seat below 42.000 stops at least one of the twelve.
assert.deepEqual(trial(41.999).stuck,[42]);assert.equal(trial(42).stuck.length,0);assert.equal(trial(41.989).stuck.length,11);
assert.ok(inBand(42)&&inBand(42.025)&&!inBand(41.999)&&!inBand(42.026));assert.equal(trial(42.025).play,36);
// A push of 487 N gets a ring squeezed by 0.020 mm half-way down.
near(sinks(20,490),6,.01);assert.equal(sinks(-3,1),12);
near(roll.cage,.3976,.0005);near(roll.ball,2.339,.002);
// A flick stops when it should.
for(const T of [1,5,9]){let w=40,t=0;while(w>0&&t<20){w=slow(w,40,T,1/240);t+=1/240}near(t,T,.05,'spin time')}
console.log('fit: ok');
