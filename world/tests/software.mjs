// Sums behind Sell the thinking. node world/tests/software.mjs
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {plans,squash,ring,spring,oval,shop,mills,limit,sure,laserSeconds} from '../src/sim/software.js';
import * as facts from '../../src/vision15.js';
const near=(a,b,t)=>assert.ok(Math.abs(a-b)<=t,`${a} is not ${b}`);
// Minutes match the planner's own example files, laser for the thin plate.
const list=Object.values(facts).find(v=>Array.isArray(v)&&v[0]?.minutes&&v.some(x=>x.key==='RX-5'));assert.ok(list,'example files');
for(const p of plans){const q=list.find(x=>x.key===p.key);assert.ok(q,p.key);assert.equal(p.minutes,q.minutes)}
assert.ok(/laser/i.test(list.find(x=>x.key==='LP-240').way));
// The squeezed ring: about 0.03 mm, more if thinner or squeezed harder, and oval, not smaller.
near(spring,.03,.006);assert.ok(squash({...ring,wall:ring.wall/2})>7.9*spring);near(squash({...ring,force:2000}),spring/2,1e-9);
near(oval(0),spring,1e-9);near(oval(Math.PI/2),-spring,1e-9);{let s=0;for(let i=0;i<360;i++)s+=oval(i*Math.PI/180);near(s,0,1e-9)}
// Business: the same case the plan page uses.
assert.deepEqual([shop.before,shop.after,shop.hours,shop.value,shop.price],[40,12,1400,105000,21000]);
assert.deepEqual(mills.map(m=>m.fits),[true,true,false,true]);assert.equal(limit,.025);
const [lo,hi]=sure();near(lo,.708,.002);near(hi,.873,.002);
const f=new URL('../assets/software-kerf.json',import.meta.url);
if(existsSync(f)){const t=laserSeconds(JSON.parse(readFileSync(f)));assert.ok(t.seconds>30&&t.seconds<110,`laser ${t.seconds}`);console.log(`laser: ${Math.round(t.mm)} mm in ${Math.round(t.seconds)} s`)}
console.log(`Sell the thinking: all sums hold. Spring back ${spring.toFixed(3)} mm, 80 of 100 means ${Math.round(lo*100)} to ${Math.round(hi*100)}%`);
