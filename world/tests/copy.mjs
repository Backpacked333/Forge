// What a cell is made of, and what sets the pace of copying it.
import assert from 'node:assert/strict';
import {rows,whole,share,crate,why,one,cutDays,cutWeeks,crateWeeks,cellsAt,cellAt,roundOf,step,full,most,doubling,settle,gone,hallsIn,sites} from '../src/sim/copy.js';
const near=(a,b,e,t)=>assert.ok(Math.abs(a-b)<=e,`${t}: ${a} is not near ${b}`),pc=(w,k)=>Math.round(share(w,k)*100);
assert.deepEqual([whole.kg,whole.pieces,whole.cost],[22995,3395,781]);assert.equal(crate.kg,3781);
assert.deepEqual(['kg','pieces','cost'].map(k=>pc('A',k)),[6,31,11]);assert.deepEqual(['kg','pieces','cost'].map(k=>pc('AB',k)),[84,47,41]);assert.deepEqual(['kg','pieces','cost'].map(k=>pc('C',k)),[16,53,59]);
near(cutDays,11,.5,'days to cut what the cell can cut');near(crateWeeks*7/cutDays,16,1,'the crate takes about 16 times as long');
assert.deepEqual([0,25,26,52,78,200].map(w=>cellsAt(w)),[1,1,2,4,8,8]);
// The pace: one doubling takes as long as the slower of the two, cutting or the crate.
assert.equal(full(),78);assert.equal(full({cut:cutWeeks/2}),78,'cutting faster changes nothing');assert.equal(full({crate:8}),24,'faster crates do');near(full({crate:1}),3*cutWeeks,1e-9,'then cutting is the slow part');near(full({cut:40}),120,1e-9,'slow cutting would hold it up');
assert.deepEqual([0,1,2,3,4,7].map(roundOf),[-1,0,1,1,2,2]);
for(const o of [{},{crate:3},{crate:1},{crate:52,cut:.5},{crate:10,cut:9.5},{cut:40}]){const s=step(o),n=full(o);
 // The cells that run in the picture are the cells the sum counts, week by week.
 for(let w=0;w<=n+3;w+=.25){const run=Array.from({length:most},(_,i)=>cellAt(i,w,o)).filter(c=>c.runs).length;assert.equal(run,cellsAt(w,o),`cells running in week ${w}`)}
 for(let i=1;i<most;i++){let was=cellAt(i,0,o);for(let w=0;w<=n;w+=.05){const c=cellAt(i,w,o);for(const k of ['cut','near','unpacked'])assert.ok(c[k]>=was[k]&&c[k]>=0&&c[k]<=1,k+' only goes up');assert.ok(!(c.unpacked>0&&c.near<1),'unpacked before the crate is there');assert.ok(!c.runs||c.cut>1-1e-9&&c.unpacked>1-1e-9,'runs only when it is whole');was=c}
  const start=roundOf(i)*s;assert.equal(cellAt(i,start-.01,o).born,false);assert.equal(cellAt(i,start+.01,o).born,true)}}
near(doubling({A:false,B:false}),1.35,.01,'years to double, buying everything');near(doubling({B:false}),1.31,.01,'making A');near(doubling(),1.16,.01,'making A and B');
// More halls: three doublings fill the first, three more make eight of them. Money is the slower of the two.
{const a=hallsIn(1),b=hallsIn(8);assert.equal(a.cells,8);near(a.crates,1.5,1e-9,'one hall at the pace of crates');assert.equal(b.cells,64);near(b.crates,3,1e-9,'eight halls at the pace of crates');near(b.money,7,.1,'eight halls at the pace of money');near(hallsIn(8,{crate:8}).crates,48/52,1e-9,'faster crates')}
// The map shows six to ten halls, far apart, each with something near it that needs a part.
{const far=(a,b)=>Math.hypot((a[1]-b[1])*Math.cos((a[0]+b[0])/2*Math.PI/180),a[0]-b[0])*111;assert.ok(sites.length>=6&&sites.length<=10);
 sites.forEach(([at,need,what],i)=>{sites.slice(0,i).forEach(([o])=>assert.ok(far(at,o)>3000,'halls far apart: '+at+' and '+o));if(i){assert.ok(what);const d=far(at,need);assert.ok(sites.every(([o])=>far(o,need)>=d-1e-9),what+' is nearest to its own hall')}})}
for(const r of rows){assert.ok(why[r.key],'a reason for '+r.key);assert.ok(one[r.key],'a name for one '+r.key);assert.ok(why[r.key].replace(',','').split(' ').length<=6,'about five words: '+why[r.key])}
near(settle(0),0,1e-9,"starts at rest");near(settle(1),1,1e-9,"ends in place");assert.ok(Math.max(...Array.from({length:50},(_,i)=>settle(i/49)))<1.05,'a small overshoot');
for(const o of [0,.3,1]){near(gone(0,o),0,1e-9,"still in place");near(gone(1,o),1,1e-9,"all the way out")}assert.ok(gone(.4,0)>gone(.4,.5),'the first off leaves first');
console.log(`Copy: ${pc('AB','kg')}% of the weight, ${pc('AB','cost')}% of the cost. ${cutDays.toFixed(0)} days of cutting against ${crateWeeks} weeks for the crate.`);
// The honest remainder really does fit in one crate of 4.2 x 2.1 x 1.9 m.
{const {readFileSync}=await import('node:fs'),{pack,byKey,why}=await import('../src/sim/copy.js');
 const {pieces}=JSON.parse(readFileSync(new URL('../assets/copy-cell.json',import.meta.url))),out=[];
 for(const p of pieces){assert.ok(why[p[1]],'no reason for '+p[1]);assert.ok(p[1]==='screw'||byKey[p[1]],'no row for '+p[1]);if(p[1]==='screw'||byKey[p[1]].who==='C')for(let i=0;i<(p[0]?1:3);i++)out.push([p[7]*2,p[9]*2,p[8]*2])}
 const r=pack(out,[4.12,2.02]);assert.ok(r.high<1.72,'the crate overflows: '+r.high.toFixed(2)+' m');console.log(`${out.length} bought pieces drawn, ${r.high.toFixed(2)} m deep in the crate.`)}
