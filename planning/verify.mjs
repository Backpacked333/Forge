import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {simulate,scenarios} from './shift.js'
import {defaults,model,compare,cases} from './calc.js'
import {schedule,locationAt} from './capacity.js'
import {destination,film} from './design.js'
import {itinerary} from './brief.js'
const rows=JSON.parse(read('queue.json','utf8'))
assert.equal(rows.length,48)
assert.equal(new Set(rows.map(x=>x.slice(0,4).join('|'))).size,48)
const source=read('route_queue.csv','utf8').trim().split(/\r?\n/).slice(1).map(row=>row.split(','))
assert.deepEqual(source.map(d=>[+d[0]*100,+d[1]*100,+(d[2]==='True'),+d[3],+d[5],+d[9],+d[13],+d[7]]),rows)
assert.equal(itinerary.length,12)
for(let i=1;i<itinerary.length;i++)assert.equal(itinerary[i][5],itinerary[i-1][6])
assert.equal(itinerary.at(-1)[6],356)
assert.equal(film.length,14)
for(let lots=1;lots<=4;lots++)for(let cells=1;cells<=4;cells++)for(let inspector=300;inspector<=420;inspector+=15){
 const plan=schedule({lots,cells,inspector})
 for(let [i,j] of plan.jobs.entries()){
  assert.equal(j.out-j.cut,261)
  assert(j.check>=inspector&&j.check>=j.finish+10)
  if(i)assert(j.check>=plan.jobs[i-1].check+30)
  for(let p of plan.jobs.slice(0,i))if(p.mill===j.mill)assert(p.out<=j.cut)
  for(let t=0;t<=plan.end;t++)assert(locationAt(j,t).key)
 }
}
assert.deepEqual(schedule({lots:4,cells:4,inspector:300}).jobs.map(r=>r.ready),[356,386,416,446])
for(let i=0;i<scenarios.length;i++){
 let perfect=[]
 for(let n=0;n<81;n++){
  let c=[27,9,3,1].map(b=>Math.floor(n/b)%3),x=simulate(c,i)
  assert(x.complete&&x.now===540&&x.onTime<=x.promised&&x.steps.length===4)
  assert(x.score>=0&&x.score<=100)
  if(x.score===100)perfect.push(x.profit)
 }
 assert.deepEqual(perfect,[i===0?1170:1430])
}
for(let active=1;active<=3;active++)for(let promise=420;promise<=660;promise+=15)for(let approved of [true,false])for(let outage of [true,false]){
 const {best,records}=destination({active,promise,approved,outage})
 const valid=records.filter(q=>q.valid),eligible=valid.filter(q=>q.margin>=0)
 if(!valid.length)assert.equal(best,undefined)
 else if(eligible.length)assert.equal(best.extra,Math.min(...eligible.map(q=>q.extra)))
 else assert.equal(best.arrive,Math.min(...valid.map(q=>q.arrive)))
}
assert.equal(Math.round(model(defaults).ebitda),-85361)
for(let key of ['Return test','Build wins']){
 const a={...defaults,...cases[key]},r=model(a)
 assert.equal(Math.round(r.ebitda),764833);assert.equal(Math.round(r.npv),424020)
 assert.equal(r.npv>compare(a,r).npv,key==='Build wins')
}
console.log('Passed 144 day plans, 162 shift endings, 204 delivery scenarios, 48 queue imports, finance and timing checks.')
