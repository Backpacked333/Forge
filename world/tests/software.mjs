// Sums behind Sell the thinking. node world/tests/software.mjs
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {plans,squash,ring,spring,oval,shop,mills,limit,sure,laserSeconds,squeezed,needs,most,may,bore,hours,week,fits,parts,rise,sheet,light} from '../src/sim/software.js';
import {cutMinutes} from '../src/sim/weeks.js';
import * as facts from '../../src/vision15.js';
const near=(a,b,t)=>assert.ok(Math.abs(a-b)<=t,`${a} is not ${b}`);
// Minutes match the planner's own example files, laser for the thin plate. The mount takes
// what it takes everywhere else in the walk: 46 minutes for one.
const list=Object.values(facts).find(v=>Array.isArray(v)&&v[0]?.minutes&&v.some(x=>x.key==='RX-5'));assert.ok(list,'example files');
for(const p of plans){const q=list.find(x=>x.key===p.key);assert.ok(q,p.key);assert.equal(p.minutes,p.key==='BM-110'?cutMinutes:q.minutes)}assert.equal(plans[0].minutes,46);
assert.ok(/laser/i.test(list.find(x=>x.key==='LP-240').way));
// The squeezed ring: about 0.03 mm, more if thinner or squeezed harder, and oval, not smaller.
near(spring,.03,.006);assert.ok(squash({...ring,wall:ring.wall/2})>7.9*spring);near(squash({...ring,force:2000}),spring/2,1e-9);
near(oval(0),spring,1e-9);near(oval(Math.PI/2),-spring,1e-9);{let s=0;for(let i=0;i<360;i++)s+=oval(i*Math.PI/180);near(s,0,1e-9)}
// No single squeeze is right for the thin wall: what holds the rough cut bends it, what spares
// it slips. Two are: a light one still holds the last cuts, and the wall can take it.
near(needs,3016.7,.1);assert.ok(most<needs,`${most} N keeps it round, ${needs} N holds it`);for(let f=250;f<=8000;f+=50){const q=squeezed(f);assert.ok(q.slips||q.oval,f+' N works');assert.ok(!(f>most+1&&!q.oval)&&!(f<most-1&&q.oval))}
near(light,516.7,.1);assert.ok(light<most&&!squeezed(light).oval);
near(squeezed(4000).wide-squeezed(4000).narrow,4*spring,1e-9);{const g=readFileSync(new URL('../../src/quality10.js',import.meta.url),'utf8');assert.ok(g.includes((bore.size-bore.allow).toFixed(2))&&g.includes((bore.size+bore.allow).toFixed(2)),'bore limits');assert.equal(may,bore.allow/2)}
// The bowed sheet is as long as the flat one was: walk along the arc and measure.
{const h=rise(),w=sheet.wide-sheet.close;let l=0;for(let i=0;i<2000;i++){const y=x=>h*(1-(2*x/w)**2),a=-w/2+w*i/2000,b=a+w/2000;l+=Math.hypot(b-a,y(b)-y(a))}near(l,sheet.wide,.15);near(h,14.6,.1)}
// Business: the same case the plan page uses.
assert.deepEqual([shop.before,shop.after,shop.hours,shop.value,shop.price],[40,12,1400,105000,21000]);
assert.deepEqual(mills.map(m=>m.fits),[true,true,false,true]);assert.equal(limit,.025);
near(hours(10).after,12,1e-9);near(hours(4).saved+hours(4).after,16,1e-9);assert.ok(hours(16).before>week&&hours(16).after<week);
// Every dot lies inside its mill's spread, and the widest one touches it.
for(let i=0;i<4;i++){const d=parts(i).map(([x,y])=>Math.hypot(x,y));assert.ok(Math.max(...d)<=1+1e-9);near(Math.max(...d),1,1e-9)}
assert.deepEqual(fits(.05),[true,true,true,true]);assert.deepEqual(fits(.011),[true,false,false,true]);
// A spread exactly as wide as the limit still fits, and none of its dots lies outside.
assert.deepEqual(fits(.01),[true,false,false,true]);assert.deepEqual(fits(.04),[true,true,true,true]);near(sure(100)[1],1,1e-9);
const [lo,hi]=sure();near(lo,.708,.002);near(hi,.873,.002);
const f=new URL('../assets/software-kerf.json',import.meta.url);
if(existsSync(f)){const t=laserSeconds(JSON.parse(readFileSync(f)));assert.ok(t.seconds>30&&t.seconds<110,`laser ${t.seconds}`);console.log(`laser: ${Math.round(t.mm)} mm in ${Math.round(t.seconds)} s`)}
console.log(`Sell the thinking: all sums hold. Spring back ${spring.toFixed(3)} mm, 80 of 100 means ${Math.round(lo*100)} to ${Math.round(hi*100)}%`);
