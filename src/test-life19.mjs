import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {places,stages,waits,waitAt,live,snap,harvest,span,rain,road,moon,worth,days} from './life19.js';
import {steps,lead} from './vision15.js';
import {spots} from './life-view19.js';
import {photo} from './vision-kit15.js';
import * as pages from './road19.js';

// The waits come from the seven steps, and each stage is at least as quick as the one before.
assert.equal(Math.round(waits[0]),21);assert.ok(Math.abs(waits[4]-lead(steps.filter(s=>!s.fixed).map(s=>s.key)).days)<1e-9);
waits.forEach((w,i)=>assert.ok(!i||w<=waits[i-1]));assert.equal(days(waits[4]),'31 hours');
for(const p of places){assert.ok(spots[p.key],p.key+' is not on the map');for(const k of ['who','event','today','after'])assert.ok(p[k].length>5,p.key+' '+k);for(let s=1;s<stages.length;s++)assert.ok(waitAt(p,s)<=waitAt(p,s-1),p.key)}

// Same breakdowns in every world. Only the wait differs.
for(let s=0;s<stages.length;s++){const run=live(s);
 for(const p of places){const r=run.places[p.key];if(p.at)assert.equal(r.down[0][0],p.at[0]);for(const [i,[a,b]] of r.down.entries())assert.ok(b>a&&(!i||a>r.down[i-1][1]))}
 let last={lost:0,tries:0},crop=0;for(let d=0;d<=span;d+=.5){const q=snap(run,d),h=harvest(run,d);assert.ok(q.lost>=last.lost&&q.tries>=last.tries&&h>=crop&&h<=1);last=q;crop=h}
 if(s){const a=snap(run,span),b=snap(live(s-1),span);assert.ok(a.lost<b.lost&&a.tries>=b.tries)}}
const now=snap(live(0),span),then=snap(live(4),span);
assert.deepEqual([Math.round(now.lost),now.tries,Math.round(then.lost),then.tries],[225,6,14,28]);
assert.equal(then.each.lab.tries,14);assert.equal(now.each.lab.tries,3);
// The rain catches one harvest and not the other, as the farmer's story says.
assert.ok(harvest(live(0),rain)<.5&&harvest(live(0),span)===harvest(live(0),rain));assert.equal(harvest(live(4),rain),1);

assert.ok(moon.share>80&&moon.three<15);const w=worth({cost:1000,stops:2});assert.ok(Math.abs(w.saved-2000*(waits[0]-waits[4]))<1e-6);
for(const r of road)for(const f of photo(r.image,'').match(/assets\/vision\/[\w-]+\.webp/g))assert.ok(existsSync(f),f);
for(const [k,html] of Object.entries(pages))if(typeof html==='string'){assert.ok(!/undefined|NaN/.test(html),k);for(const f of html.match(/assets\/vision\/[\w-]+\.webp/g)||[])assert.ok(existsSync(f),f)}
console.log('Life now and after passed',{lost:[now.lost,then.lost].map(Math.round),tries:[now.tries,then.tries]});
