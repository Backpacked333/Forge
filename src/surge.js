import {bays} from "./dispatch.js";

// Campus-scale discrete-event planning. One clock unit is a compressed
// illustrative minute. Each reservation uses a complete [start,end) interval.
// One fixture can carry twelve compatible variants through a common routing.
const HALLS=9, WIDTH=18, TOTAL=HALLS*WIDTH;
const resources={};
for(let b of bays)(resources[b.kind]??=[]).push(b.i);
const dur={
  stock:14,cnc:46,laser:39,metal:60,finish:23,polymer:26,inspect:15,assembly:22,ship:13
};
const runs=[
 ['stock','cnc','inspect','assembly','ship'],
 ['stock','polymer','assembly','ship'],
 ['laser','finish','inspect','ship'],
 ['metal','finish','cnc','inspect','ship'],
 ['stock','cnc','assembly','ship'],
 ['stock','laser','finish','assembly','ship'],
 ['metal','inspect','ship'],
 ['stock','polymer','inspect','assembly','ship'],
 ['cnc','finish','inspect','ship'],
 ['laser','finish','assembly','ship']
];
const families=['Flange','Clip','Panel','Manifold','Clevis','Chassis','Impeller','Cap','Hub','Bracket'];
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const pad=n=>String(n).padStart(3,'0');
// Delivery cadence, lot capacity and durations are scenario assumptions.
function inventory(qty,useBases,delay){
 const bases=useBases?Math.min(960,qty):0;
 const blanks=Math.min(480,qty-bases);
 const buy=qty-bases-blanks;
 const deliveries=range(Math.ceil(buy/480),i=>({at:180+delay+120*i,qty:Math.min(480,buy-i*480)}));
 return {bases,blanks,buy,covers:qty,bolts:4*qty,deliveries}
}
function wristOrders(qty,m){
 return range(Math.ceil(qty/12),lot=>{
   const k=lot*12,delta=k-m.bases-m.blanks;
   return {code:'WR-204/'+pad(lot+1),lot,hero:true,sku:2040,qty:Math.min(12,qty-k),
     source:k<m.bases?'base':delta<0?'blank':'supplier',
     available:delta<0?0:m.deliveries[Math.floor(delta/480)].at}
 })
}
// The same demand stream drives both the frozen and resequenced calculation.
function priorOrders(until){
 const jobs=[];
 for(let i=0;i<Math.ceil((until+405)/7.6);i++)for(let h=0;h<HALLS;h++){
    const type=(i*7+h*3)%10,sku=10000+(i*9+h)*10+type;
    let available=Math.floor((i*76+(h*13)%74)/10)-405;
    let code='F-'+sku;
    jobs.push({hero:false,lot:-1,sku,qty:12,available,code,hall:h,branch:families[type]})
 }
 return jobs.sort((a,b)=>a.available-b.available)
}
// Search the earliest whole opening on a station's existing calendar.
function after(list,t){
 let lo=0,hi=list.length;
 while(lo<hi){
   let i=(lo+hi)>>>1;
   if(list[i].end<=t)lo=i+1;else hi=i
 }
 return lo
}
function windowAt(list,t,duration){
 for(let i=after(list,t);i<list.length;i++){
   if(t+duration<=list[i].start)break;
   t=list[i].end
 }
 return t
}
const transit=range(WIDTH,i=>range(WIDTH,j=>{
  let a=bays[i],b=bays[j],dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z);
  return 3+Math.ceil((dx+dz+(dx?0:6))/8);
}));
function calendar(){
 let machines=range(TOTAL,()=>[]),rails=range(TOTAL/2,()=>new Set()),moves=[];
 function transfer(a,n,more){
   let from=a.n,span=transit[from%WIDTH][n%WIDTH],start=a.end;
   let out=from>>1,inc=n>>1;
   while(rails[out].has(start)||rails[inc].has(start+span-1)||
    more.some(x=>((x.from>>1)===out&&x.start===start)||((x.to>>1)===out&&x.end-1===start)||
    ((x.from>>1)===inc&&x.start===start+span-1)||((x.to>>1)===inc&&x.end===start+span)))start++;
   return {from,to:n,start,end:start+span,hero:a.hero,lot:a.lot,sku:a.sku,code:a.code,qty:a.qty,branch:a.branch}
 }
 function propose(j,h){
   const ops=[],legs=[];
   const {code,hero,sku,lot,qty,available}=j;
   function op(kind,branch,len,input){
     let t=Infinity,machine,incoming;
     for(let i of resources[kind]){
        let n=h*WIDTH+i,m=legs.slice(),ready=available;
        if(input)for(let a of input){
           let x=transfer(a,n,m);m.push(x);ready=Math.max(ready,x.end);
        }
        let possible=windowAt(machines[n],ready,len);
        if(possible<t){t=possible;machine=n;incoming=m}
     }
     for(let i=legs.length;i<incoming.length;i++)legs.push(incoming[i]);
     let event={n:machine,code,hero,qty,lot,sku,branch,kind,source:j.source,start:t,end:t+len};
     ops.push(event);return event
   }
   if(hero){
      const body=op('cnc','Body',j.source==='base'?22:57);
      const checked=op('inspect','Body',10,[body]);
      const cover=op('polymer','Cover',13);
      const kit=op('stock','Hardware',8);
      const assembly=op('assembly','Kit',17,[checked,cover,kit].sort((a,b)=>a.end-b.end));
      op('ship','Kit',8,[assembly]);
      ops.sort((a,b)=>a.start-b.start)
   }else{
      let prev=null;
      for(let kind of runs[sku%10]){
        let len=dur[kind]+((sku*11+kind.length*3)%7)-3;
        if(kind==='cnc'&&sku%10===3)len-=17;
        prev=op(kind,j.branch,len,prev&&[prev])
      }
   }
   return {...j,hall:h,ops,legs,start:ops[0].start,end:ops.at(-1).end}
 }
 function commit(j){
   for(let a of j.ops){
     let l=machines[a.n];
     l.splice(after(l,a.start),0,a)
   }
   for(let m of j.legs){
      rails[m.from>>1].add(m.start);rails[m.to>>1].add(m.end-1);moves.push(m)
   }
   return j
 }
 function sample(t){
   const out=Array(TOTAL);
   for(let n=0;n<TOTAL;n++){
      let l=machines[n],e=l[after(l,t)];out[n]=e&&e.start<=t?e:null
   }
   return out
 }
 return {machines,moves,propose,commit,sample}
}


export function buildSurge({qty=2400,useBases=true,offline=-1,delay=0,part=null}={}){
 const material=inventory(qty,useBases,delay),incoming=wristOrders(qty,material);
 const horizon=720;
 const until=Math.ceil(qty*.4)+1030+delay;
 const prior=priorOrders(until);
 let base=calendar(),adaptive=calendar(),preexisting=new Map();
 // A part accepted in the CAD lab keeps the slots it was promised in both
 // plans. Every other job has to find openings around it.
 if(part)for(let cal of [base,adaptive])cal.commit(part);
 const order=(cal,j)=>{
   let h=j.hall;
   if(h===offline&&j.available>=0){
      // Drain the previously released work. New work uses another hall.
      h=(h+1+Math.floor((j.sku-10000)/90)%8)%HALLS;
   }
   return cal.commit(cal.propose(j,h))
 };
 let committed=0,moved=0,movedOrders=0,delayed=0,maxDelay=0,prebooked=0;
 let later=[];
 for(let j of prior){
    if(j.available>horizon){later.push(j);continue}
    let b=order(base,j);
    if(j.available<0){
      adaptive.commit(b);committed++
    }else{
      prebooked+=b.ops.length;preexisting.set(j.code,b);
      later.push(j);
    }
 }
 let cursor=0;
 function fill(until){
   while(cursor<later.length&&later[cursor].available<=until){
      let j=later[cursor++],proposal=order(adaptive,j),b=preexisting.get(j.code),changed=0;
      if(!b){order(base,j);continue}
      if(proposal.end>b.end){delayed++;maxDelay=Math.max(maxDelay,proposal.end-b.end)}
      for(let i=0;i<proposal.ops.length;i++){
         let a=proposal.ops[i],orig=b.ops[i];
         if(a.start!==orig.start||a.n!==orig.n)changed++
      }
      moved+=changed;
      if(changed)movedOrders++
   }
 }
 function route(cal,j){
   let best=null,offers=[];
   for(let h=0;h<HALLS;h++){
     if(h===offline)continue;
     let v=cal.propose(j,h);offers.push({hall:h,start:v.start,end:v.end});
     if(!best||v.end<best.end||v.end===best.end&&v.start>best.start)best=v
   }
   best.offers=offers.sort((a,b)=>a.end-b.end||b.start-a.start);return cal.commit(best)
 }
 const lots=[],staticLots=[],allocation=Array(HALLS).fill(0);
 let baselineEnd=0,end=0;
 for(let j of incoming){
   // A bidder cannot delay all work while waiting for purchased material.
   // Keep a lane for work released before each replenishment wave.
   fill(Math.max(j.available-28,Math.floor(j.lot*.48)));
   let v=route(adaptive,j);
   lots.push(v);allocation[v.hall]+=v.qty;
   end=Math.max(end,v.end);
   let frozen=route(base,j);staticLots.push(frozen);
   baselineEnd=Math.max(baselineEnd,frozen.end)
 }
 fill(Math.max(baselineEnd,end)+12);
 let events=adaptive.machines.flat().sort((a,b)=>a.start-b.start);
 let moves=adaptive.moves.sort((a,b)=>a.start-b.start);
 return {at:0,end,baselineEnd,moved,movedOrders,committed,allocation,events,moves,lots,material,
   horizon,delayed,maxDelay,prebooked,prebookedOrders:preexisting.size,
   staticSample:base.sample,staticEvents:base.machines.flat().sort((a,b)=>a.start-b.start),staticMoves:base.moves.sort((a,b)=>a.start-b.start),staticLots,
   sample:adaptive.sample,qty,useBases,offline,delay,part}
}

