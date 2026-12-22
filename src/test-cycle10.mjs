// Regression tests for the full RX-5 inspection, disposition and release path.
// The equipment calendar itself is checked separately by test-reschedule10.
import assert from 'node:assert/strict'
import * as c from './cycle10.js'
import {solve7,stations,wall} from './solver7.js'

const {code,contact10,evaluate,inside,inspect10,measured10,mm,path10,resolve10,sign,spec}=c
const outcomes={small:'recut',large:'replace',pass:'pass',drift:'remeasure',repeat:'recut'}
const scrapped=new Set(['large'])
const counts={thresholds:0,reports:0,schedules:0,pins:0,locked:0}
assert.deepEqual(Object.keys(c.faults).sort(),Object.keys(outcomes).sort())
assert.deepEqual([spec.low,spec.nominal,spec.high,spec.guard,spec.ball,spec.master,spec.masterBand],
                 [96980,97000,97020,4,4000,100000,4])
assert.equal(mm(96940),'96.940')
assert.equal(mm(97000),'97.000')
assert.equal(sign(0),'0')
assert.equal(sign(-60),'-60')
assert.equal(sign(5),'+5')
const set=(n)=>Array(8).fill(n)
for(let x=96850;x<=97070;x++){
  const pass=x>=96984&&x<=97016
  assert.equal(inside(x),pass)
  for(let k=-6;k<=6;k++){
    const target=Math.abs(k)>4?'remeasure':pass?'pass':x>97024?'replace':x>=96900&&x<96976?'recut':'hold'
    assert.equal(evaluate(set(x),100000+k),target)
    counts.thresholds++
  }
}
for(const x of [96900,96940,96965,96970])for(let spread=0;spread<=13;spread++){
  const d=set(x);d[0]+=spread
  assert.equal(evaluate(d,100000),spread<=10&&x+spread<96976?'recut':'hold')
}
for(let k=0;k<8;k++){
  for(const [value,expected] of [[97016,'pass'],[97017,'hold'],[97024,'hold'],[97025,'replace'],
       [96983,'hold'],[96984,'pass'],[96940,'hold'],[NaN,'hold'],[null,'hold'],[Infinity,'hold'],['97000','hold']]){
     const d=set(97000);d[k]=value
     assert.equal(evaluate(d,100000),expected)
  }
}
for(const xs of [[],[97000],set(97000).slice(0,7),[...set(97000),97000]])assert.equal(evaluate(xs,100000),'hold')
for(const m of [NaN,null,undefined,Infinity,'100000'])assert.equal(evaluate(set(97000),m),'hold')
// A bad reference always takes precedence over a high or low part reading.
for(const n of [96940,97000,97044])assert.equal(evaluate(set(n),99940),'remeasure')

for(let n=0;n<16;n++){
   assert.ok(contact10(n)>0&&contact10(n)<1)
   if(n)assert.ok(contact10(n)>contact10(n-1))
}
for(let n=0;n<=16;n++)for(let k=0;k<8;k++){
  const lastTouch=[5,6,7,8,13,14,15,16][k]
  assert.equal(measured10(n,k),n>=lastTouch)
}

function scan(a){
  assert.equal(a.pairs.length,8)
  const values=[]
  a.pairs.forEach((d,index)=>{
    assert.equal(d.angle,index%4*45)
    assert.equal(d.level,index<4?8:-10)
    assert.ok(d.minus<0&&d.plus>0)
    const width=d.plus-d.minus+4000
    assert.equal(d.diameter,width)
    assert.equal(a.mm[index],width/1000)
    values.push(width)
  })
  assert.deepEqual(a.values,values)
  assert.equal(a.low,Math.min(...values));assert.equal(a.high,Math.max(...values))
  assert.equal(a.avg,Math.round(values.reduce((a,b)=>a+b,0)/8))
  assert.equal(a.ok,values.every(x=>x>=96984&&x<=97016))
}
function shots(r){
  const path=path10(r)
  const keys=path.map(x=>x.key)
  const fixed=['hero','order','design','stock','floor','outage','cut','unload','clean','deliver','master','align','scan','cross','decide']
  if(r.action==='recut')fixed.push('back','locate','recut','verify')
  if(r.fault==='small')fixed.push('spring')
  if(r.action==='replace')fixed.push('isolate','remake')
  if(r.action==='recut'||r.action==='replace')fixed.push('wash2','clean2','seat2')
  if(r.action!=='pass')fixed.push('master2','datum2','scan2','verdict')
  if(r.approved)fixed.push('fit','assembly','bench','ship')
  else fixed.push('block')
  assert.deepEqual(path.filter(s=>s.model!=='routing').map(s=>s.key),fixed)
  const routing=path.filter(s=>s.model==='routing')
  if(routing.length){
    assert.equal(routing.length,1)
    const shot=routing[0]
    assert.equal(shot.i,17)
    assert.equal(path[shot.n-1].key,'decide')
    assert.ok(['back','isolate'].includes(path[shot.n+1].key))
  }
  assert.equal(new Set(keys).size,keys.length)
  let t=0
  for(const [j,s] of path.entries()){
     assert.equal(s.n,j);assert.equal(s.start,t)
     if(j===0)assert.equal(s.duration,0)
     else assert.ok(s.duration>0&&Number.isFinite(s.duration))
     assert.ok(s.model&&s.title&&s.chapter)
     t+=s.duration;assert.equal(s.end,t)
  }
  assert.equal(path.at(-1).key,r.approved?'ship':'block')
}
for(let i=0;i<72;i++){
 assert.equal(code(i),'RX-'+String(i+1).padStart(3,'0'))
 for(const [f,action] of Object.entries(outcomes)){
   const r=inspect10(f,i)
   scan(r.before);scan(r.after)
   assert.equal(r.action,action)
   assert.equal(r.action,evaluate(r.before.values,r.lastMaster))
   assert.equal(r.approved,f!=='repeat')
   assert.equal(r.approved,evaluate(r.after.values,r.finalMaster)==='pass')
   assert.equal(r.radial,action==='recut'?(97000-r.before.avg)/2:0)
   assert.ok(Math.abs(r.initialMaster-100000)<=4)
   assert.equal(Math.abs(r.lastMaster-100000)>4,f==='drift')
   assert.equal(r.after.ok,r.approved)
   if(f==='pass')assert.deepEqual(r.before,r.after)
   if(f==='drift')assert.deepEqual(r.before,inspect10('small',i).before)
   shots(r)
   counts.reports++
 }
}
const sim=solve7(),main=sim.recovery
const example=resolve10(main,0,'small')
assert.equal(example.report.before.avg,96940)
assert.equal(example.report.radial,30)
assert.equal(example.report.after.avg,97001)
assert.deepEqual(example.options.map(o=>o.mill),['C1','C3','C2','C4'])
assert.deepEqual([example.mill,example.gauge,example.repair],['C2','Q1','C1'])
assert.deepEqual(stations.cut.map(id=>{
 const p=resolve10(main,0,'small',id)
 return [p.repair,p.result.onTime,wall(p.result.end),p.chosen.queue]
}),[['C1',48,'21:50',0],['C2',42,'22:35',50],['C3',42,'22:09',24],['C4',42,'23:13',88]])
for(const [fault,qty,last] of [['pass',48,470],['large',42,484],['repeat',42,Infinity],['drift',48,470]]){
  const q=resolve10(main,0,fault)
  assert.deepEqual([q.result.onTime,q.result.end],[qty,last])
}
assert.deepEqual(sim.choices.slice().sort().map(m=>{
 const q=resolve10(sim[m],0,'small')
 return [q.mill,q.repair,q.result.onTime,wall(q.result.end)]
}),[['C1','C1',42,'22:18'],['C2','C1',48,'21:50'],['C3','C1',42,'23:26']])

for(const d of [null,undefined,Array(8),{length:8},'97000970'])assert.equal(evaluate(d,100000),'hold')
for(const f of ['constructor','toString','',null,'a'])assert.throws(()=>inspect10(f),RangeError)
for(const i of [null,-1,1.25,'1',NaN,Infinity,48,49])assert.throws(()=>resolve10(main,i,'small'),RangeError)

function timeCheck(q){
 const shots=path10(q.report)
 const [cut,gauge]=q.original.tasks
 const [,,shim,assembly,bench]=q.finalLot.tasks
 const again=q.chosen.extra.at(-1)
 const redo=q.chosen.extra.find(a=>a.kind==='cut')
 const expected={
   cut:[cut.start,cut.end],
   unload:[cut.end,cut.end+4],
   master:[gauge.start,gauge.end],
   decide:[gauge.end,gauge.end],routing:[gauge.end,gauge.end],
   back:[gauge.end,gauge.end+4],isolate:[gauge.end,gauge.end+4],
   locate:[redo?.start,redo?.end],remake:[redo?.start,redo?.end],
   wash2:[redo?.end,redo?.end+4],
   master2:[again?.start,again?.end],
   verdict:[again?.end,again?.end],block:[again?.end,again?.end],
   fit:[shim.start,shim.end],assembly:[assembly.start,assembly.end],bench:[bench.start,bench.end]
 }
 const merged={unload:'deliver',master:'cross',locate:'verify',wash2:'seat2',master2:'scan2'}
 let previous=-1
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`Expected ${a} near ${b}`)
 const t=(k,p)=>c.clock10(q,k,p)
 for(const {key} of shots.slice(shots.findIndex(o=>o.key==='cut'))){
    if(key==='ship')continue
    for(const p of [-.1,0,.37,.94,1,1.1]){
       const stamp=t(key,p)
       assert.ok(Number.isFinite(stamp))
       assert.ok(stamp+1e-8>=previous,`Backwards ${key} / ${stamp} after ${previous}`)
       previous=stamp
    }
    near(t(key,-.5),t(key,0));near(t(key,2),t(key,1))
    if(expected[key]){
      const [lo,hi]=expected[key]
      near(t(key,0),lo);near(t(merged[key]||key,1),hi)
    }
 }
}
function verify(base,i,fault,pin='auto'){
 const q=resolve10(base,i,fault,pin)
 const action=outcomes[fault],failed=fault==='repeat'
 const hasOptions=['recut','replace'].includes(action)
 const route=path10(q.report)
 assert.equal(route.filter(o=>o.key==='routing').length,+hasOptions)
 assert.equal(q.report.action,action)
 assert.equal(q.physical,code(i))
 assert.equal(q.newId,code(i)+(scrapped.has(fault)?'B':''))
 assert.equal(q.lotId,Math.floor(i/6)+1)
 assert.equal(q.original,base.lots[q.lotId-1])
 assert.equal(q.gauge,q.original.tasks[1].station)
 assert.equal(q.mill,q.original.tasks[0].station)
 assert.equal(q.repair,q.chosen.mill)
 assert.equal(q.options.length,hasOptions?4:1)
 assert.equal(q.chosen,hasOptions&&pin!=='auto'?q.options.find(o=>o.mill===pin):q.best)
 const best=q.best
 assert.equal(q.options[0],best)
 for(const alt of q.options){
   assert.ok(best.plan.onTime>=alt.plan.onTime)
   if(best.plan.onTime===alt.plan.onTime){
     assert.ok(best.lot.end<=alt.lot.end)
     if(best.lot.end===alt.lot.end)assert.ok(best.queue<=alt.queue)
   }
 }
 assert.equal(q.result.cost,q.chosen.plan.cost)
 assert.equal(q.result.onTime,q.result.lots.filter(j=>j.end<=base.deadline).length*6)
 assert.equal(q.finalLot,q.result.lots[q.lotId-1])
 for(const lot of base.lots)if(lot!==q.original)assert.equal(q.result.lots[lot.lot-1],lot)
 const ops=q.result.ops.filter(a=>a.lot===q.lotId).sort((a,b)=>a.start-b.start)
 assert.deepEqual(ops,[...q.original.tasks.slice(0,2),...q.chosen.extra,...(failed?[]:q.finalLot.tasks.slice(2))])
 if(failed){
    assert.equal(q.result.end,Infinity)
    assert.equal(q.finalLot.end,Infinity)
    assert.ok(q.finalLot.held)
    assert.ok(q.finalLot.tasks.slice(2).every(o=>o.cancelled))
    assert.equal(q.result.quality,'hold')
    assert.equal(route.at(-1).key,'block')
    assert.ok(!route.some(o=>['fit','assembly','bench','ship'].includes(o.key)))
    counts.locked++
 }else{
    assert.equal(q.result,q.chosen.plan)
    assert.ok(Number.isFinite(q.result.end))
    assert.equal(route.at(-1).key,'ship')
 }
 timeCheck(q)
 counts.schedules++
 if(pin!=='auto')counts.pins++
}
// Cross-product of every selectable order and original route. Cover both
// ends of the affected lot plus all manual pins on the recovery plan.
for(const qty of [24,48,72])for(const deadline of [360,480,600])
for(const bases of [0,18,30])for(const late of [false,true]){
 const config=solve7({qty,deadline,bases,late})
 for(const route of ['normal','wait','recovery',...config.choices]){
   const base=config[route]
   const frozen=JSON.stringify(base)
   const first=(config.outage.lot-1)*6
   for(const idx of new Set([0,first,first+5,qty-1])){
      for(const f of Object.keys(outcomes))verify(base,idx,f)
   }
   if(route==='recovery')for(const id of stations.cut)
      for(const f of ['small','repeat','large'])verify(base,first,f,id)
   assert.equal(JSON.stringify(base),frozen)
 }
}
assert.equal(counts.pins,648)
console.log('Inspection and release cycle passed',counts)

// A passing mean cannot overwrite an out-of-range diameter.
for(let i=0;i<48;i++){
 const base=resolve10(main,i,'small','auto',0)
 for(const oval of [8,16,24]){
   const q=resolve10(main,i,'small','auto',oval)
   assert.equal(q.report.after.avg,base.report.after.avg)
   assert.equal(q.report.approved,q.report.after.values.every(c.inside))
   assert.equal(q.report.approved,Number.isFinite(q.finalLot.end))
   if(!q.report.approved)assert.equal(path10(q.report).at(-1).key,'block')
   if(oval===8)assert.ok(q.report.approved)
   if(oval===24)assert.ok(!q.report.approved)
 }
}
