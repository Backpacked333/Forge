import assert from 'node:assert/strict'
import {recommend,inspectReading} from './planning.js'
const q=recommend({down:true})
assert.equal(q.meets,false)
assert.equal(q.best.route,4)
assert.equal(q.best.spare,1)
assert.equal(q.next.firstReady,427)
assert.equal(recommend({}).best.spare,2)
for(const down of [true,false])for(const cutoff of [390,420,450])for(const y of [95,97,99]){
 const a=recommend({down,cutoff,yield:y,defect:true})
 assert.equal(a.trials.length,8)
 assert(a.trials.every(p=>!p.defect))
 assert(a.meets?a.trials.every(p=>p.probability<.95||a.best.variable<=p.variable):a.trials.every(p=>a.best.probability>=p.probability))
}
assert.deepEqual([789,790,791,792,803,808,809,810,811,814].map(inspectReading),['Segregate','Hold','Hold','Pass','Pass','Pass','Hold','Hold','Segregate','Segregate'])
console.log('Service optimization, infeasible pickup, defect isolation and quality guard bands passed.')
