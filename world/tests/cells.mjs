// Thirty nights: the faults, the money, and where the cell fits, against the brief.
import assert from 'node:assert/strict';
import {feeFor,visit,calls,clean,cells,guide,month,count,best,payback,range,even,fits,spot,hall,list} from '../src/sim/calls.js';
const near=(a,b,t,m)=>assert.ok(Math.abs(a-b)<=t,`${m}: ${a.toFixed(3)}, not ${b}`);
near(clean(),.732,.001,'clean nights');near(calls(),8,.05,'calls at the start');near(calls(best),2.2,.05,'chips and tools fixed');near(calls([...best,'drop']),1.6,.05,'and dropped parts');near(calls(['chip','nest']),3.9,.05,'two fixes');near(calls(['arm','air','probe']),7.9,.05,'the robot arm first');near(guide,10.1,.05,'eight faults, one night in twenty');
near(cells(),3.7,.05,'cells a person at the start');near(cells(best),13.7,.1,'after');near(even,2.63,.01,'calls that use up the fee');assert.ok(visit.cost*8>feeFor&&visit.cost*2<feeFor,'eight visits eat the fee, two do not');near(payback(8),28,.6,'months at 8');near(payback(2.2),23,.6,'months at 2.2');
const [lo,hi]=range();near(lo,.25,.02,'true rate, low end');near(hi,7.2,.05,'high end');
// The month on show is an ordinary one, and only the dull fixes pass.
assert.equal(count(month()),8);assert.equal(count(month(best)),2);assert.ok(count(month(['arm','air','probe']))>=7);
// A fix makes a fault rarer, not gone, so each one has to say how it can still call.
for(const f of list)assert.ok(f.still&&f.still.length<48,f.id+' says why it still calls');
const ids=list.map(l=>l.id);let pass=0;for(let a=0;a<8;a++)for(let b=a+1;b<8;b++)for(let c=b+1;c<8;c++)if(count(month([ids[a],ids[b],ids[c]]))<=2)pass++;assert.equal(pass,1,'one set of three passes');
// One place in the building takes it, and only turned round.
let ok=[0,0],lone={x:0,z:0,n:0};for(const turned of [false,true])for(let x=0;x<=hall.x;x+=.1)for(let z=0;z<=hall.z;z+=.1)if(fits(x,z,turned).ok){ok[+turned]++;assert.ok(Math.hypot(x-spot.x,z-spot.z)<1.2,`also fits at ${x.toFixed(1)}, ${z.toFixed(1)}`)}
assert.equal(ok[0],0);assert.ok(ok[1]>0&&fits(spot.x,spot.z,true).ok);
const why=new Set();for(let x=0;x<=32;x+=.5)for(let z=0;z<=18;z+=.5)for(const t of [false,true])why.add(fits(x,z,t).why);for(const w of ['fire','column','dock','busy','wall','power'])assert.ok(why.has(w),w+' is never the reason');
console.log(`Cells: ${calls().toFixed(1)} calls in 30 nights, ${calls(best).toFixed(1)} after three dull fixes. One person looks after ${cells().toFixed(1)}, then ${cells(best).toFixed(1)}.`);
