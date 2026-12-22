// Minute offsets from the 08:00 release. Each lot stays intact.
// A position has its own instrument and operator. These jobs share the same
// duration at each step, so their arrival order never crosses.
export const palette=['#76f0ff','#ffbc50','#d7aeff','#79f5b7']
export const stamp=t=>(Math.floor((480+t)/1440)?'+1 ':'')+String(Math.floor((480+t)/60)%24).padStart(2,'0')+':'+String(Math.floor(t)%60).padStart(2,'0')
export const resources=[2,4,1,3]
const earliest=pool=>pool.reduce((a,b)=>a.ready<=b.ready?a:b)
export function schedule({lots=4,cells=2,inspector=270,inspectors=1,saved=0}={}){
 const mills=resources.slice(0,cells).map(id=>({id,ready:0}))
 const qa=Array.from({length:inspectors},(_,i)=>({id:i+1,ready:inspector}))
 const jobs=[],setup=45-saved
 let wash=0,pack=0
 for(let i=0;i<lots;i++){
  const m=earliest(mills),station=earliest(qa)
  const prepared=40+15*i,cut=Math.max(prepared,m.ready),out=cut+setup+216
  const finish=Math.max(out+5,wash),arrival=finish+10,check=Math.max(arrival,station.ready)
  const box=Math.max(check+30,pack),ready=box+10
  m.ready=out;wash=arrival;station.ready=check+30;pack=ready
  jobs.push({i,code:'ABCD'[i],mill:m.id,qa:station.id,prepared,cut,setup,out,finish,arrival,check,box,ready,
    spans:[['stores',0,prepared-15,'Stock'],['prep',prepared-15,prepared,'Saw'],['prep',prepared,cut,'Staged'],
      ['m'+m.id,cut,cut+setup,'Setup'],['m'+m.id,cut+setup,out,'Cutting'],['move',out,finish,'Transfer'],
      ['finish',finish,arrival,'Wash'],['qa',arrival,check,'QA queue'],['qa',check,check+30,'Inspect'],
      ['dock',check+30,box,'Staged'],['dock',box,ready,'Pack'],['dock',ready,Infinity,'Ready']]})
 }
 return {jobs,good:jobs.filter(j=>j.ready<=420).length,end:Math.ceil(Math.max(pack+10,480)/60)*60}
}
export function locationAt(j,t){
 const [key,a,b,label]=j.spans.find(s=>s[1]<=t&&t<s[2])
 return {key,label,u:(t-a)/(b-a),station:label==='Inspect'?j.qa:null}
}
