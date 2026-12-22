import {bays} from './dispatch.js';
// A camera sequence built from the actual reservations. The same appointments
// drive the timeline, machines and dolly.
const num=n=>String(n).padStart(2,'0');
function sequence(plan){
 const window=plan.end*.10;
 let candidates=plan.lots.map(j=>{
   const get=kind=>j.ops.find(o=>o.kind===kind);
   const cnc=get('cnc'),probe=get('inspect'),cover=get('polymer'),fit=get('assembly'),dock=get('ship');
   const body=j.legs.find(x=>x.from===cnc.n),kit=j.legs.find(x=>x.from===fit.n);
   const score=Math.abs(cnc.start-window)+2*(fit.start-probe.end)+3*(dock.start-kit.end)+(cover.start>=probe.end?0:26)+(cnc.start<35?80:0);
   return {j,cnc,probe,cover,fit,dock,body,kit,score}
 }).sort((a,b)=>a.score-b.score);
 let {j,cnc,probe,cover,fit,dock,body,kit}=candidates[0];
 const cuts=[],speed=plan.end/52;
 const shot=(start,end,n,headline,description,pace,leg=null)=>{
   if(end>start)cuts.push({start,end,n,headline,description,pace,leg,h:j.hall,lot:j.lot,code:j.code});
 };
 shot(Math.max(15,cnc.start-18),cnc.start,-1,'Reserve a cell',`Hall ${num(j.hall+1)} has room for a full route. The mill, probe, assembly bench and transfers all have a slot.`,4.5);
 shot(cnc.start,cnc.end,cnc.n,j.source==='base'?'Adapt a preform':'Mill the flange',j.source==='base'?'A standard WR-200 already fits the motor. The tool adds the cable notch to twelve flanges.':'These twelve flanges start as solid blanks. The mill cuts the bore, four mounting holes and cable exit.',(cnc.end-cnc.start)/7.5);
 const move=(l,title,msg)=>shot(l.start,l.end,l.from,title,msg,(l.end-l.start)/6,l);
 move(body,'Change stations',`A rail gripper hands the pallet to a floor carrier. The reserved path takes it from ${bays[body.from%18].id} to ${bays[body.to%18].id} for inspection.`);
 shot(probe.start,probe.end,probe.n,'Check the bore','The pilot locates the motor. A reading outside 39.98–40.02 mm would hold this lot for review.',2);
 if(cover.end-Math.max(cover.start,probe.end)>8)shot(Math.max(probe.end,cover.start),cover.end,cover.n,'Print the covers','A separate printer builds twelve polymer covers. They join the motor kits and inspected flanges at assembly.',2.2);
 shot(fit.start,fit.end,fit.n,'Join three streams','The bench needs all three components. Match the lot, align the cable exit, seat the motor and secure the cover.',2.8);
 move(kit,'Route to packing','The kit travels with its material and inspection record. Other orders continue using neighboring lanes.');
 shot(dock.start,dock.end,dock.n,'Release twelve','This batch clears dispatch. The rest of the order is still moving across the campus.',2);
 return {cuts,speed,first:cuts[0].start,last:dock.end,h:j.hall,lot:j.lot,code:j.code};
}
function movedExample(plan){
 const other=new Map();
 for(let e of plan.staticEvents)if(!e.hero&&e.start>=0)other.set(e.code+e.kind,e);
 let moved=null,best=-1;
 for(let e of plan.events){
   if(e.hero||e.start<0)continue;
   const b=other.get(e.code+e.kind);
   if(!b||b.start>180||b.start>=e.start)continue;
   let score=e.start-b.start+(e.n!==b.n?180:0);
   if(score>best){best=score;moved={from:b,to:e}}
 }
 return moved
}



 // Return to the same factory later to show the consequences for a different
 // customer and an inbound lot. Leave the intervening minutes to the wide view.
 function beyond(plan,score,fixed){
   let inserts=[],from=score.last+plan.end*.047;
   let proposal=fixed?null:movedExample(plan);
   function add(e,headline,description){
      if(!e||e.start<from||e.start>plan.end*.93)return;
      let time=Math.min(33,e.end-e.start),start=e.start;
      if(inserts.some(c=>start<c.end+plan.end*.065&&start+time>c.start-plan.end*.065))return;
      inserts.push({start,end:start+time,n:e.n,h:Math.floor(e.n/18),headline,description,pace:time/6.5,lot:e.lot,code:e.code,leg:null})
   }
   const at=t=>Math.floor(t/60)+'h '+num(t%60)+'m';
   if(proposal){
     let {from:b,to:e}=proposal;
     add(e,'Make room',`This existing ${e.branch.toLowerCase()} job had ${bays[b.n%18].id} at ${at(b.start)}. It now starts on ${bays[e.n%18].id} at ${at(e.start)}. Only flexible bookings can move.`)
   }
   for(let l of plan.lots){
      if(l.source!=='supplier')continue;
      let e=l.ops.find(o=>o.kind==='cnc');
      if(e.start<Math.max(plan.end*.48,from))continue;
      const before=inserts.length;
      add(e,'Use incoming stock',`This lot uses purchased stock. Twelve blanks arrived at ${at(l.available)}. The mill now cuts the complete flange, taking 57 minutes instead of 22.`);
      if(inserts.length>before)break;
   }
   return inserts
 }


export {sequence,movedExample,beyond};
