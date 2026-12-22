// RX-5 recovery scenario. All minutes, rates and stock are explicit simulation inputs.
// Non-preemptive equipment with buffers between operations and finite component lots.
export const kinds=['cut','probe','shim','assemble','test'];
export const stations={cut:['C1','C2','C3','C4'],probe:['Q1','Q2'],shim:['L1'],assemble:['A1','A2'],test:['T1']};
export const machines=Object.values(stations).flat();
export const operationNames={cut:'Housing',probe:'Measure',shim:'Shims',assemble:'Assembly',test:'Test'};
export const routes7={stock:'Recut',raw:'Billet'};
export const inputs={qty:48,deadline:480,bases:30,late:false};
export const gaps=[190,240,295,205,262,182,224,275,310,201,236,188,204,186,231,180,268,288,196,233,249,267,294,217];
export const inventory=[150,200,250];
export const elapsed=n=>Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m';
export const wall=n=>String(Math.floor((n+840)/60)%24).padStart(2,'0')+':'+String((n+840)%60).padStart(2,'0')+(n>=600?' +1':'');
export const fmt=n=>n.toLocaleString('en-US');
export const usd=n=>'$'+fmt(Math.round(n));

function match(gap){
 const viable=v=>gap-v>=30&&gap-v<=70;
 const sort=(a,b)=>Math.abs(gap-a-50)-Math.abs(gap-b-50);
 const std=inventory.filter(viable).sort(sort),shim=std[0]??[175,225].filter(viable).sort(sort)[0];
 return {gap,shim,clearance:gap-shim,extra:!std.length,nominal:gap-200,fail:!viable(200)}
}
function fittings(qty){
 return Array.from({length:qty},(_,i)=>({serial:i+1,...match(gaps[(i*7+Math.floor(i/24)*5)%gaps.length])}))
}
const calendar={
 C1:[[0,46],[245,315]],C2:[[0,12],[343,409]],C3:[[0,94],[305,383]],C4:[[0,122],[240,267]],
 Q1:[[0,121],[230,295]],Q2:[[70,128],[303,357]],L1:[[0,78],[205,230],[350,373]],
 A1:[[0,80],[151,185],[329,380]],A2:[[0,172],[296,324]],T1:[[0,120],[264,310],[398,424]]
};
const busy=machines.flatMap(station=>calendar[station].map(([start,end])=>({station,start,end})));
function slot(a,t,len){
 for(let o of a){
   if(o.end<=t)continue;
   if(t+len<=o.start)break;
   t=o.end
 }
 return t
}
function attempt(args,jobs,{outage=null,freeze=null,lock=false,pin=null}={}){
 const rows=Object.fromEntries(machines.map(k=>[k,busy.filter(x=>x.station===k)]));
 const ops=[],next=jobs.map(()=>0),ready=jobs.map(j=>j.route==='stock'?12:22);
 function add(o){
    ops.push(o);const a=rows[o.station];a.push(o);a.sort((x,y)=>x.start-y.start);
    next[o.lot-1]++;ready[o.lot-1]=o.end+4
 }
 if(outage){
   rows[outage.station].push(outage);rows[outage.station].sort((x,y)=>x.start-y.start);
   for(const o of freeze.ops)if(o.start<outage.start)add(o)
 }
 const locked=lock?new Map(freeze.ops.map(o=>[o.lot+o.kind,o])):null;
 while(ops.length<jobs.length*5){
   let best=null;
   for(let j of jobs){
      const i=j.lot-1,k=kinds[next[i]];
      if(!k)continue;
      const len=({cut:j.route==='stock'?54:162,probe:15,shim:j.extra?17:11,assemble:33,test:19})[k];
      let t=ready[i];
      if(k==='assemble')t=Math.max(t,j.kitReady);
      const old=locked?.get(j.lot+k);
      if(old)t=Math.max(t,old.start);
      const forced=pin&&outage.lot===j.lot&&k==='cut';
      for(let id of old?[old.station]:forced?[pin]:stations[k]){
        const start=slot(rows[id],Math.max(t,outage?.start??0),len);
        const rank=start*1000+(4-next[i])*100+j.priority;
        if(!best||rank<best.rank)best={rank,station:id,kind:k,start,end:start+len,lot:j.lot,ready:t}
      }
   }
   add(best)
 }
 let lots=jobs.map(j=>{
    const tasks=ops.filter(o=>o.lot===j.lot).sort((a,b)=>a.start-b.start);
    return {...j,tasks,end:tasks.at(-1).end+8}
 });
 const end=Math.max(...lots.map(j=>j.end));
 const onTime=lots.filter(j=>j.end<=args.deadline).length*6;
 const preforms=jobs.filter(j=>j.route==='stock').length*6;
 const hours=ops.reduce((total,o)=>total+(o.end-o.start)*({cut:118,shim:72,assemble:78,probe:65,test:54})[o.kind]/60,0);
 const cost=Math.round(hours+args.qty*104+preforms*42+(args.qty-preforms)*23);
 return {lots,ops,end,onTime,preforms,cost,busy,outage,qty:args.qty,deadline:args.deadline}
}
function rank(a,b){return b.onTime-a.onTime||a.end-b.end||a.cost-b.cost}
function jobs(cfg,fits,n,i){
 let v=Array.from({length:cfg.qty/6},(_,a)=>{
    const sample=fits.slice(a*6,a*6+6);
    return {lot:a+1,route:a<n?'stock':'raw',extra:sample.some(v=>v.extra),kitReady:a<4?0:cfg.late?411:185}
 });
 let order=v.slice(),r=17+i;
 if(i===1)order.reverse();
 if(i>1)for(let j=v.length-1;j>0;j--){
    r=(Math.imul(r,1664525)+1013904223)>>>0;const t=r%(j+1);
    [order[j],order[t]]=[order[t],order[j]]
 }
 order.forEach((j,priority)=>j.priority=priority);
 return v
}
function conflictOf(plan){
 const cuts=plan.ops.filter(o=>o.kind==='cut'&&o.start>=58);
 const x=cuts.sort((a,b)=>b.end-a.end||a.start-b.start)[0]||plan.ops.find(o=>o.kind==='cut');
 return {station:x.station,start:x.start,end:x.start+180,lot:x.lot}
}
function moves(prev,plan){
 const changes=[];
 for(const o of plan.ops){
   let old=prev.lots[o.lot-1].tasks[kinds.indexOf(o.kind)];
   if(o.station!==old.station||o.start!==old.start)changes.push({old,now:o})
 }
 return changes
}
function solve7(values={}){
 const cfg={...inputs,...values},fits=fittings(cfg.qty),plans=[],seen=new Set();
 for(let n=0;n<=Math.min(cfg.bases,cfg.qty)/6;n++){
   for(let i=0;i<40;i++){
     let js=jobs(cfg,fits,n,i);
     let key=js.map(o=>o.priority).join('.')+'-'+n;if(seen.has(key))continue;seen.add(key);
     plans.push(attempt(cfg,js))
   }
 }
 plans.sort(rank);
 const normal=plans[0],raw=plans.filter(x=>!x.preforms)[0];
 const outage=conflictOf(normal),opts={outage,freeze:normal};
 const wait=attempt(cfg,normal.lots,{...opts,lock:true});
 const choices={},results=[wait];
 const candidates=[normal.lots,...Array.from({length:64},(_,i)=>jobs(cfg,fits,normal.preforms/6,i))];
 for(let pin of stations.cut.filter(k=>k!==outage.station)){
   const plans=candidates.map(js=>attempt(cfg,js,{...opts,pin})).sort(rank);
   choices[pin]=plans[0];results.push(plans[0]);
 }
 results.sort(rank);const recovery=results[0];
 const variants=Array.from(new Set(plans.map(x=>x.preforms))).sort((a,b)=>a-b).map(count=>plans.find(m=>m.preforms===count));
 return {cfg,fits,...choices,choices:Object.keys(choices),plans:plans.length,normal,raw,variants,outage,wait,recovery,changes:moves(normal,recovery)}
}

export {solve7,match,moves};
