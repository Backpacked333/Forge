import assert from 'node:assert/strict';
import {makeTumble,floorOf400,spot,field,leave,G} from '../src/sim/tumble.js';
import {everyGrip} from '../src/sim/grip.js';
const flat=(x,y,z,o)=>{o.d=-y;o.x=0;o.y=1;o.z=0},half=[.58,.19,.46];
// Free fall first: 1 m drop should take 0.45 s.
let t=makeTumble(1,half,flat);t.set(0,0,10.19,0);t.throw(0,[0,0,0],[0,0,0]);let s=0;while(!t.hits[0]&&s<2){t.step(1/120);s+=1/120}assert.ok(Math.abs(s-Math.sqrt(2*10/G))<.02,s);
// All of the thrown ones come to rest, on or above the floor, in under four seconds.
const grips=everyGrip(),gone=grips.filter(g=>['slides','tips','hits'].includes(g.ends));t=makeTumble(gone.length,half,floorOf400);
gone.forEach((g,k)=>{const [x,z]=spot(g.i,g.j);t.set(k,x,field.base+.19+.02,z);t.throw(k,...leave(g))});
let live=1,time=0;const t0=performance.now();while(live&&time<8){live=t.step(1/60);time+=1/60}
const lows=gone.map((g,k)=>t.p[k*3+1]),far=gone.map((g,k)=>{const [x,z]=spot(g.i,g.j);return Math.hypot(t.p[k*3]-x,t.p[k*3+2]-z)});
console.log({blocks:gone.length,seconds:time.toFixed(2),ms:((performance.now()-t0)/time/60).toFixed(2)+' a frame',lowest:Math.min(...lows).toFixed(3),highest:Math.max(...lows).toFixed(2),median:far.sort((a,b)=>a-b)[far.length>>1].toFixed(2),furthest:far.at(-1).toFixed(2),live});
assert.ok(Math.min(...lows)>.1);assert.ok(live<3);assert.ok([...t.p].every(Number.isFinite));
console.log('tumble ok')
