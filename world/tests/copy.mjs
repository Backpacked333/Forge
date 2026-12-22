// What a cell is made of, and what sets the pace of copying it.
import assert from 'node:assert/strict';
import {rows,whole,share,crate,why,cutDays,crateWeeks,cellsAt,doubling,settle,gone} from '../src/sim/copy.js';
const near=(a,b,e,t)=>assert.ok(Math.abs(a-b)<=e,`${t}: ${a} is not near ${b}`),pc=(w,k)=>Math.round(share(w,k)*100);
assert.deepEqual([whole.kg,whole.pieces,whole.cost],[22995,3395,781]);assert.equal(crate.kg,3781);
assert.deepEqual(['kg','pieces','cost'].map(k=>pc('A',k)),[6,31,11]);assert.deepEqual(['kg','pieces','cost'].map(k=>pc('AB',k)),[84,47,41]);assert.deepEqual(['kg','pieces','cost'].map(k=>pc('C',k)),[16,53,59]);
near(cutDays,11,.5,'days to cut what the cell can cut');near(crateWeeks*7/cutDays,16,1,'the crate takes about 16 times as long');
assert.deepEqual([0,25,26,52,78,200].map(w=>cellsAt(w)),[1,1,2,4,8,8]);
near(doubling({A:false,B:false}),1.35,.01,'years to double, buying everything');near(doubling({B:false}),1.31,.01,'making A');near(doubling(),1.16,.01,'making A and B');
for(const r of rows){assert.ok(why[r.key],'a reason for '+r.key);assert.ok(why[r.key].replace(',','').split(' ').length<=6,'about five words: '+why[r.key])}
near(settle(0),0,1e-9,"starts at rest");near(settle(1),1,1e-9,"ends in place");assert.ok(Math.max(...Array.from({length:50},(_,i)=>settle(i/49)))<1.05,'a small overshoot');
for(const o of [0,.3,1]){near(gone(0,o),0,1e-9,"still in place");near(gone(1,o),1,1e-9,"all the way out")}assert.ok(gone(.4,0)>gone(.4,.5),'the first off leaves first');
console.log(`Copy: ${pc('AB','kg')}% of the weight, ${pc('AB','cost')}% of the cost. ${cutDays.toFixed(0)} days of cutting against ${crateWeeks} weeks for the crate.`);
// The honest remainder really does fit in one crate of 4.2 x 2.1 x 1.9 m.
{const {readFileSync}=await import('node:fs'),{pack,byKey,why}=await import('../src/sim/copy.js');
 const {pieces}=JSON.parse(readFileSync(new URL('../assets/copy-cell.json',import.meta.url))),out=[];
 for(const p of pieces){assert.ok(why[p[1]],'no reason for '+p[1]);assert.ok(p[1]==='screw'||byKey[p[1]],'no row for '+p[1]);if(p[1]==='screw'||byKey[p[1]].who==='C')for(let i=0;i<(p[0]?1:3);i++)out.push([p[7]*2,p[9]*2,p[8]*2])}
 const r=pack(out,[4.12,2.02]);assert.ok(r.high<1.72,'the crate overflows: '+r.high.toFixed(2)+' m');console.log(`${out.length} bought pieces drawn, ${r.high.toFixed(2)} m deep in the crate.`)}
