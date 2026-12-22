// The night, the robot's arithmetic and what its hands do, against the brief's numbers.
import assert from 'node:assert/strict';
import {forward,inverse,link,limit,least,drive,reach} from '../src/sim/arm.js';
import {runNight,clockAt,filmLength,van,tilt,swarf,mounts,landing} from '../src/sim/night.js';
import {plan,armAt,holds,lampAt} from '../src/sim/moves.js';
// Hand to joints and back again lands on the same spot.
let n=0,worst=0;for(let i=0;i<8000;i++){const q=[(Math.random()-.5)*5,Math.random()*1.6-.4,(Math.random()-.5)*2-.3,(Math.random()-.5)*6,(Math.random()-.5)*4,(Math.random()-.5)*6],f=forward(q);if(-Math.sin(q[0])*f.wrist[0]+Math.cos(q[0])*f.wrist[1]<link.a1)continue;const g=forward(inverse(f.at,f.R,q).q);n++;worst=Math.max(worst,Math.hypot(...f.at.map((v,k)=>v-g.at[k])),...f.R.map((v,k)=>Math.abs(v-g.R[k])))}
assert.ok(worst<1e-6,'inverse then forward is the same place, worst '+worst);
// A night nobody touches.
const b=runNight();assert.equal(clockAt(b.finish),'06:01');assert.equal(b.goodBy(van),50);assert.equal(b.mountsBy(van),20);assert.equal(mounts,19);
assert.deepEqual([0,1,2].map(i=>b.parts.filter(p=>p.mill===i).length),[19,16,15]);assert.ok(Math.abs(b.robot-.156)<.003&&Math.abs(b.spindle-.857)<.003);
const film=filmLength(b);assert.ok(film>65&&film<90,'the film takes '+film.toFixed(0)+' s');
// What a visitor can do. The brief's table, to the part.
const at=[120,240,360,480,600],good=(f,o={})=>at.map(t=>runNight([{kind:f,at:t,...o}]).goodBy(van));
assert.deepEqual(good('mill',{mill:1}),[40,43,46,49,50]);assert.deepEqual(good('rail'),[2,10,19,28,36]);assert.deepEqual(good('rail',{called:true}),[50,50,50,50,50]);
for(const k of ['chip','tray','floor']){const r=runNight([{kind:k,at:300}]);assert.equal(r.goodBy(van),50);assert.equal(r.mountsBy(van),20)}
const cut=runNight([{kind:'cutter',mill:1,at:480}]);assert.equal(cut.scrap,1);assert.equal(cut.parts.length,51);
const gate=runNight([{kind:'gate',at:480,called:true}]);assert.equal(clockAt(gate.finish),'07:16');assert.equal(gate.goodBy(van),50);
assert.ok(runNight([{kind:'rail',at:480}]).mountsBy(van)<20,'left until morning, the order is short');
// What happens later never changes what has happened.
const cut0=runNight([{kind:'chip',at:240}]),same=b.tasks.filter(k=>k.end<240);same.forEach((k,i)=>assert.equal(k.start,cut0.tasks[i].start));
assert.ok(Math.abs(tilt().deg-.13)<.001&&Math.abs(tilt().lean-.0257)<.0002);assert.ok(Math.abs(swarf.kg-24.4)<.05);
// Where a part lands decides what the robot may do next.
assert.equal(landing(1.27,-.245,1),'tray');assert.equal(landing(0,.2,1),'rail');assert.equal(landing(0,1.7,1),'floor');assert.equal(landing(3.1,1.2,1),'rail','under the stand counts as out of sight');
// The robot's hands: everything in reach, inside its joints, no faster than it can go.
for(const f of [[],[{kind:'chip',at:240}],[{kind:'rail',at:480,called:true}],[{kind:'mill',mill:1,at:300}],[{kind:'cutter',mill:0,at:200}]]){
 const r=runNight(f),trips=plan(r);assert.equal(trips.reduce((a,k)=>a+k.bad,0),0,'every reach is possible');
 for(const k of trips)for(let i=1;i<k.keys.length;i++){const p=k.keys[i-1],q=k.keys[i],s=(q.t-p.t)*60,need=least(p.q,q.q);if(p.q.some((v,j)=>Math.abs(v-q.q[j])>1e-9))assert.ok(s>=need*.98,`key ${i} of part ${k.task.load} wants ${need.toFixed(2)} s, has ${s.toFixed(2)}`);q.q.forEach((v,j)=>assert.ok(v>=limit[j][0]-1e-6&&v<=limit[j][1]+1e-6))}
 let v=0,low=9;for(const k of trips.slice(0,8)){let was=null;for(let t=k.task.start;t<k.task.end;t+=1/600){const s=armAt(r,trips,t);if(was!=null)v=Math.max(v,Math.abs(s.x-was)/.1);was=s.x;low=Math.min(low,lampAt(s)[2])}}
 assert.ok(v<=drive.speed*1.01,'the rail runs at '+v.toFixed(2)+' m/s');assert.ok(low>.3,'the lamp never goes into the floor')
}
// Parts do not appear twice.
{const r=runNight(),trips=plan(r);for(let t=0;t<780;t+=.05){const h=holds(r,trips,t),ids=[h.a,h.b,h.tray,h.gauge].filter(Boolean).map(p=>p.id).filter(Boolean);assert.equal(new Set(ids).size,ids.length,'one part in two places at '+clockAt(t))}}
console.log(`Night: 50 good and 20 mounts by ${clockAt(b.finish)}, ${b.tasks.length} trips in a ${film.toFixed(0)} s film. Arm: ${n} poses back to within ${worst.toExponential(0)} m, reach ${reach.toFixed(2)} m.`);
