import {evaluate} from './order-model.js'
// The planner never sees the outcome when ranking an unreleased order.
// Minimize planned spend subject to service. If infeasible, name the shortfall.
export function recommend(input,target=.95){
 const trials=[2,4].flatMap(route=>[0,1,2,3].map(spare=>evaluate({...input,route,spare,defect:false})))
 const byCost=(a,b)=>a.variable-b.variable||a.firstReady-b.firstReady
 const qualified=trials.filter(p=>p.probability>=target).sort(byCost)
 const fallback=[...trials].sort((a,b)=>b.probability-a.probability||byCost(a,b))[0]
 const best=qualified[0]||fallback
 const next=trials.filter(p=>p.firstReady>p.cutoff)
  .map(p=>evaluate({...p,cutoff:p.firstReady})).filter(p=>p.probability>=target).sort((a,b)=>a.firstReady-b.firstReady||byCost(a,b))[0]
 return {trials,best,meets:!!qualified.length,next,target}
}
export function inspectReading(hundredths){
 return hundredths<790||hundredths>810?'Segregate':hundredths<792||hundredths>808?'Hold':'Pass'
}
