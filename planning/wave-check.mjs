import {schedule,locationAt,stamp} from './capacity.js'
import assert from 'node:assert/strict'
const ready=(cells,inspectors=1,saved=0,inspector=270)=>schedule({lots:4,cells,inspectors,saved,inspector}).jobs.map(j=>stamp(j.ready))
assert.deepEqual(ready(2),['13:56','14:26','18:17','18:47'])
assert.deepEqual(ready(3),['13:56','14:26','14:56','18:17'])
assert.deepEqual(ready(4),['13:56','14:26','14:56','15:26'])
assert.deepEqual(ready(4,2),['13:56','14:11','14:26','14:41'])
assert.deepEqual(ready(4,1,26),['13:30','14:00','14:30','15:00'])
assert.equal(ready(4,1,25)[3],'15:01')
assert.equal(ready(4,1,26,300)[3],'15:10')
assert.equal(ready(4,2,30,420)[3],'16:20')
let total=0
for(let lots=1;lots<=4;lots++)for(let cells=1;cells<=4;cells++)
for(let inspectors of [1,2])for(let saved=0;saved<=30;saved++)
for(let inspector=270;inspector<=420;inspector+=15){
 const {jobs,end,good}=schedule({lots,cells,inspector,inspectors,saved})
 assert.equal(jobs.length,lots)
 assert.equal(good,jobs.filter(j=>j.ready<=420).length)
 assert(end>=jobs.at(-1).ready)
 for(let [i,j] of jobs.entries()){
  assert.equal(j.out-j.cut,261-saved)
  assert.equal(j.prepared,40+15*i)
  assert.equal(j.arrival,j.out+15)
  assert(j.check>=inspector&&j.check>=j.arrival)
  assert(j.qa<=inspectors)
  assert(j.ready>=j.check+40)
  assert.equal(j.box+10,j.ready)
  if(j.box>j.check+30)assert.equal(locationAt(j,j.box-1).label,'Staged')
  for(let p of jobs.slice(0,i)){
   if(p.mill===j.mill)assert(p.out<=j.cut)
   if(p.qa===j.qa)assert(p.check+30<=j.check)
   assert(p.arrival<=j.finish&&p.ready<=j.box)
  }
  assert.equal(locationAt(j,j.cut).label,'Setup')
  assert.equal(locationAt(j,j.cut+j.setup).label,'Cutting')
  assert.equal(locationAt(j,j.check).station,j.qa)
  if(j.check>j.arrival)assert.equal(locationAt(j,j.check-1).label,'QA queue')
  assert.equal(locationAt(j,j.ready).label,'Ready')
 }
 total++
}
console.log('Passed '+total+' complete day schedules with 1–2 inspection positions and 0–30 minutes saved.')
