// Event plan for one hall. Integer ticks are a compressed demonstration clock.
export const bays=[
 ['stock','S1'], ['cnc','C1'], ['cnc','C2'], ['laser','L1'], ['metal','M1'], ['metal','M2'],
 ['stock','S2'], ['cnc','C3'], ['finish','F1'], ['finish','F2'], ['laser','L2'], ['polymer','P1'],
 ['ship','D1'],['inspect','Q1'],['inspect','Q2'],['assembly','A1'],['assembly','A2'],['ship','D2']
].map(([kind,id],i)=>({id,kind,i,x:-15+i%6*6,z:Math.floor(i/6)*9-9,pair:Math.floor(i/2)}));
export const titles={stock:'Stock tower',cnc:'5-axis machining',laser:'Laser cutting',metal:'Metal printing',polymer:'Polymer printing',finish:'Surface finishing',inspect:'Inspection',assembly:'Assembly',ship:'Dispatch'};
export const recipes=[
 {name:'Robot wrist',item:'WR-204',qty:12,branches:[['Aluminum body','stock','cnc','inspect'],['Polymer cover','stock','polymer'],['Hardware kit','stock']],merge:['assembly','ship'],brief:'Mill the body, print the cover and reserve the fasteners in parallel. All three must reach one bench.'},
 {name:'Cooling manifold',item:'HX-117',qty:6,branches:[['Flow body','stock','metal','finish','cnc','inspect','ship']],brief:'Print internal channels, remove powder and finish the body, then mill the sealing faces and inspect.'},
 {name:'Sensor enclosure',item:'SE-318',qty:24,branches:[['Sheet blank','stock','laser','finish','inspect'],['Insert kit','stock']],merge:['assembly','ship'],brief:'Cut the sheet profile and finish its edges. Bring the purchased inserts to the bench as the checked shell arrives.'}
];
export const transfer=10;
export const cross=[-18,-12,-6,0,6,12,18];
const key=(x,z)=>(z+5)*40+x+19;
export const tiles=[];
for(let z=-5;z<=14;z++)for(let x=-18;x<=18;x++)
 if(cross.includes(x)||[-5,-4,4,5,13,14].includes(z))tiles.push({x,z,k:key(x,z),port:bays.find(a=>a.x===x&&a.z+4===z)});
const grid=new Map(tiles.map(c=>[c.k,c]));
for(let c of tiles)c.near=[c.k+40,c.k-40,c.k+1,c.k-1].map(k=>grid.get(k)).filter(Boolean);
export const byId=id=>bays.find(b=>b.id===id);
const pad=x=>String(x).padStart(2,'0');
export const simTime=v=>pad(Math.floor(v/120))+':'+pad(Math.floor(v*.5)%60);
const lengths={stock:15,cnc:60,metal:106,laser:41,polymer:79,finish:39,assembly:52,inspect:29,ship:26};
const port=b=>grid.get(key(b.x,b.z+4));
function pathBetween(start,end,block,offset){
 // Breadth first search over the actual tile adjacency graph. Machine doors
 // are endpoints only. Alternative trunks are considered for each move.
 let src=port(start),dst=port(end),open=[src],parents=new Map([[src,null]]);
 for(let i=0;i<open.length;i++){
   let p=open[i];if(p===dst){let path=[];while(p){path.push(p);p=parents.get(p)}return path.reverse()}
   for(let q of p.near)if(q!==block&&(!q.port||q===dst)&&!parents.has(q)&&
    (offset==null||q.z===src.z||q.z===dst.z||q.z===src.z+1||q.z===dst.z+1||q.x===offset)){
     open.push(q);parents.set(q,p)
   }
 }
 return null
}
export function makeSchedule({product=0,issue='none',lots=1,optimize=true}={}){
 const machine=bays.map(()=>[]),rails=Array.from({length:9},()=>[]),reservations=new Map(),crossings=new Set(),jobs=[],events=[],legs=[],cache=new Map();
 let chosen=recipes[product],closed=null,broken=null,downFrom=0,downUntil=0,edgeFault=null;
 function conflict(list,t,end,pad=0){return list.find(e=>e.end+pad>t&&e.start-pad<end)}
 function reserve(kind,job,b,when,len,branch,extra={}){
   let ev={kind,job,b,start:when,end:when+len,branch,...extra};job.events.push(ev);events.push(ev);
   (kind==='process'?machine[b.i]:rails[b.pair]).push(ev);
   return ev
 }
 function paths(b,d){
    let id=b.i+':'+d.i+':'+(broken?.k||0);
    if(cache.has(id))return cache.get(id);
    let arr=[null,...(b.z===d.z?[]:cross)].map(v=>pathBetween(b,d,broken,v)).filter(Boolean);
    let shortest=Math.min(...arr.map(p=>p.length));
    let unique=arr.filter((p,i)=>p.length<=shortest+14&&arr.findIndex(l=>l.length===p.length&&l.every((c,j)=>c===p[j]))===i);
    cache.set(id,unique);return unique
 }
 const edge=(t,a,b)=>t*1000000+Math.min(a.k,b.k)*1000+Math.max(a.k,b.k);
 function flight(p,t,commit=false){
   for(let i=0;i<p.length;i++){
     let k=p[i].k,now=t+i;if(edgeFault===p[i]&&now>=downFrom&&now<downUntil)return false;
     // Reserve a clear cell on either side of the crossing in time. This also
     // excludes head-on swaps and a pallet clipping the one ahead at a turn.
     for(let j=i===0?-transfer:-1;j<=(i===p.length-1?transfer:1);j++){
       if(commit)reservations.set((now+j)*1000+k,1);else if(reservations.has((now+j)*1000+k))return false
     }
     if(i===0)continue;
     let e=edge(now,p[i-1],p[i]);
     if(commit)crossings.add(e);else if(crossings.has(e))return false;
   }
   return true
 }
 function downtime(b,t,u){return closed===b&&t<downUntil&&u>downFrom}
 function free(b,t,len){
   let i=0;
   for(;i<1500;i++){
     if(downtime(b,t,t+len)){t=downUntil;continue}
     let prior=conflict(machine[b.i],t,t+len,3);if(!prior)return t;
     t=prior.end+3
   }throw Error('Machine window unavailable')
 }
 function findMove(job,start,dest,ready,len,latest=Infinity){
   let best=null;
   let choices=paths(start,dest);
   if(job.hero&&edgeFault&&!optimize){
     const locked=reference.primary.find(h=>h.code===job.code)?.legs.find(l=>l.start===start&&l.dest===dest);
     if(locked)choices=[locked.path]
   }
   for(let path of choices){
     let span=transfer*2+path.length-1;
     // Pairs share one bridge. Include transit time for the empty carriage.
     for(let at=ready;at<ready+4000&&at+span+len<latest;){
       let input=at+span-transfer,finish=input+transfer;
       if(start.pair===dest.pair&&path.length-1<6){at+=1;continue}
       let x=conflict(rails[start.pair],at,at+transfer,6);if(x){at=x.end+6;continue}
       x=conflict(rails[dest.pair],input,finish,6);if(x){at+=x.end+6-input;continue}
       let min=free(dest,finish,len);if(min>finish){at+=min-finish;continue}
       if(!flight(path,at+transfer)){at++;continue}
       best={path,at,input,finish,dest,start,len};latest=finish+len;break;
     }
   }
   return best
 }
 function commit(job,m,branch){
   let {path,at,input,finish,dest,start}=m;
   const leg={job,path,at,input,finish,dest,start,branch};legs.push(leg);job.legs.push(leg);
   flight(path,at+transfer,true);
   reserve('out',job,start,at,transfer,branch,{leg});
   reserve('in',job,dest,input,transfer,branch,{leg});
 }
 function length(job,k){return lengths[k]+(job.hero&&k==='laser'?38:0)+(job.seed*7+k.length*3)%11}
 function machines(k){return bays.filter(b=>b.kind===k)}
 function schedule(job,pathsToRun,merge){
   jobs.push(job);let heads=[];
   for(let [branch,...steps] of pathsToRun){
      let k=steps.shift(),len=length(job,k),ready=job.birth;
      let b=machines(k).sort((a,b)=>free(a,ready,len)-free(b,ready,len))[0];ready=free(b,ready,len);
      let op=reserve('process',job,b,ready,len,branch);ready=op.end;
      for(let dest of steps){
        let best=null,opts=machines(dest);
        if(job.hero&&!optimize&&closed?.kind===dest)opts=[closed];
        for(let m of opts){
          let v=findMove(job,b,m,ready,length(job,dest),best?best.finish+best.len:Infinity);
          if(v)best=v
        }
        if(!best)throw Error('No path to '+dest);
        commit(job,best,branch);
        b=best.dest;op=reserve('process',job,b,best.finish,best.len,branch);ready=op.end
      }
      heads.push({branch,b,ready})
   }
   if(merge){
      // Transfer independent inputs into a local kit buffer. The assembly
      // reservation opens only when the last required component is present.
      let choices=machines(merge[0]),len=length(job,merge[0]);
      const score=b=>free(b,Math.max(...heads.map(h=>h.ready+transfer*2+paths(h.b,b)[0].length-1)),len);
      let dest=choices.sort((a,b)=>score(a)-score(b))[0],start=0;
      for(let h of heads.sort((a,b)=>a.ready-b.ready)){
        let move=findMove(job,h.b,dest,h.ready,0);
        commit(job,move,h.branch);start=Math.max(start,move.finish)
      }
      start=free(dest,start,len);
      let op=reserve('process',job,dest,start,len,'Matched kit');
      job.join=op;
      let move=findMove(job,dest,machines('ship')[0],op.end,length(job,'ship'));
      move=findMove(job,dest,machines('ship')[1],op.end,length(job,'ship'),move.finish+move.len)||move;
      commit(job,move,'Matched kit');reserve('process',job,move.dest,move.finish,move.len,'Matched kit')
   }
   job.events.sort((a,b)=>a.start-b.start);job.legs.sort((a,b)=>a.at-b.at);
   job.start=job.events[0].start;job.end=Math.max(...job.events.map(e=>e.end));job.ops=job.events.filter(e=>e.kind==='process')
 }
 // A frozen backlog is already in process. Alternatives for the new order
 // may use open capacity but never invalidate an earlier commitment.
 const tasks=[
    ['cnc','finish','inspect','ship'],['laser','finish','assembly','ship'],['stock','cnc','inspect'],
    ['metal','finish','cnc','inspect'],['stock','polymer','assembly'],['laser','finish','inspect'],
    ['stock','cnc','assembly','ship'],['metal','cnc','inspect'],['cnc','inspect','assembly','ship']
 ];
 for(let i=0;i<27;i++){
   let task=tasks[(i*7)%tasks.length];
   schedule({code:'F-'+(701+i),events:[],legs:[],seed:i,birth:Math.floor(i/4)*79+i%4*9},[['WIP',...task]])
 }
 const release=236;
 let reference=null;
 if(issue!=='none'){
   reference=makeSchedule({product,lots});
   let primary=reference.primary[0];
   if(issue==='machine'){
      let op=primary.ops.find(o=>['cnc','metal','laser'].includes(o.b.kind));
      closed=op.b;downFrom=op.start;downUntil=Math.max(op.end+270,reference.end+80);
      for(let later of machine[closed.i])if(later.start>downFrom)downUntil=Math.min(downUntil,later.start);
   }else{
      let candidates=primary.legs.filter(l=>l.path.some(c=>[0,9].includes(c.z)));
      let move=candidates[candidates.length-1]||primary.legs.at(-1);
      let point=move.path.find(c=>[0,9].includes(c.z))||move.path[Math.floor(move.path.length/2)];
      edgeFault=point;downFrom=move.at;downUntil=reference.end+160;
      if(optimize)broken=point
   }
 }
 const primary=[];
 for(let n=0;n<lots;n++){
   let job={hero:true,code:chosen.item+(n?'.'+(n+1):''),events:[],legs:[],seed:32+n,birth:release+n*3};
   schedule(job,chosen.branches,chosen.merge);primary.push(job)
 }
 // Fill open windows with lower-priority work. Work already placed above
 // remains unchanged. The same material routes are checked for every order.
 for(let i=0;i<32;i++){
   let task=tasks[(i*5+3)%tasks.length];
   schedule({code:'F-'+(830+i),events:[],legs:[],seed:i+92,birth:430+Math.floor(i/4)*79+i%4*9},[['WIP',...task]])
 }
 for(let arr of [...rails,...machine])arr.sort((a,b)=>a.start-b.start);
 const start=release,end=Math.max(...primary.map(j=>j.end));
 return {machine,rails,events,jobs,legs,primary,start,end,span:end-start,chosen,closed,broken:edgeFault,downFrom,downUntil,tiles,reference}
}

// A month's orders over the three sites: Detroit, Austin and Phoenix. Any two of
// them can carry a thousand, so the order survives losing one.
export const siteLimit=500;
export function divide(n,outage){
 const a=outage?0:Math.min(siteLimit,Math.round(.35*n)),d=Math.min(siteLimit,Math.round(.4*n)),p=Math.min(siteLimit,n-a-d);
 const qty=[Math.min(siteLimit,n-a-p),a,p];return {qty,missing:n-qty.reduce((x,y)=>x+y,0)}
}
