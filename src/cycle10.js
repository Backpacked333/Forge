import {qualityPlan} from './reschedule10.js';
import {stations} from './solver7.js';

// All values are simulated. Calculations are in micrometres until display.
export const faults={
 small:['Undersize','The master checks out. Enough material remains for one finish pass.'],
 drift:['Gauge drift','The master reads low after the run. Invalidate the readings and verify the gauge again.'],
 large:['Oversize','A second cut cannot restore metal. Isolate this body and make a replacement.'],
 pass:['In tolerance','Check all eight diameters and release without a repair.'],
 repeat:['Failed retest','The corrected part still misses the limit. Keep the lot locked for engineering review.']
};
export const spec={nominal:97000,low:96980,high:97020,guard:4,ball:4000,master:100000,masterBand:4};
const first=[0,2,0,-2,1,-1,1,-1], second=[2,1,3,0,-1,1,2,0];
export const mm=n=>(n/1000).toFixed(3);
export const sign=n=>(n>0?'+':'')+n;
export const code=n=>'RX-'+String(n+1).padStart(3,'0');
export const inside=x=>x>=spec.low+spec.guard&&x<=spec.high-spec.guard;
export function evaluate(d,master){
 if(!Array.isArray(d)||d.length!==8||!Array.from(d).every(Number.isFinite)||!Number.isFinite(master))return 'hold';
 if(Math.abs(master-spec.master)>spec.masterBand)return 'remeasure';
 if(d.every(inside))return 'pass';
 if(Math.max(...d)>spec.high+spec.guard)return 'replace';
 // Only a uniform, modest deficit inside this hypothetical one-pass envelope qualifies.
 if(Math.max(...d)<spec.low-spec.guard&&Math.min(...d)>=96900&&Math.max(...d)-Math.min(...d)<=10)return 'recut';
 return 'hold'
}
function checks(center,pattern){
 const pairs=pattern.map((e,k)=>{
    const angle=(k%4)*45,level=k<4?8:-10;
    const minus=-(center+e-spec.ball)/2,plus=-minus;
    return {angle,level,minus,plus,diameter:Math.round(plus-minus+spec.ball)}
 });
 const values=pairs.map(q=>q.diameter),avg=Math.round(values.reduce((a,b)=>a+b,0)/values.length);
 return {pairs,values,avg,low:Math.min(...values),high:Math.max(...values),ok:values.every(inside),pass:values.map(inside),mm:values.map(n=>n/1000)}
}
export function inspect10(fault='small',serial=0,oval=0){
 if(!Number.isInteger(oval)||oval<0||oval>30)throw new RangeError('Invalid distortion');
 if(fault!=='small')oval=0;
 if(!Object.hasOwn(faults,fault))throw new RangeError('Unknown inspection scenario');
 if(!Number.isInteger(serial)||serial<0)throw new RangeError('Invalid serial');
 const initialMaster=100001,lastMaster=fault==='drift'?99940:100001;
 const offset=serial===0?0:((serial*13)%5-2)*2;
 const before=checks(({small:96940,drift:96940,large:97045,pass:97000,repeat:96940})[fault]+offset,first);
 const action=evaluate(before.values,lastMaster);
 const radial=action==='recut'?(spec.nominal-before.avg)/2:0;
 // A two-lobe distortion adds +oval along X and -oval along Z. Opposite
 // pairs at 45/135 degrees keep their size. It leaves the mean unchanged.
 const clamped=action==='recut'?before.avg+2*radial:spec.nominal;
 const relaxed=clamped+offset+(fault==='repeat'?-30:0);
 const after=action==='pass'?before:checks(relaxed,second.map((d,i)=>d+[oval,0,-oval,0][i%4]));
 const finalMaster=100000,approved=action!=='hold'&&evaluate(after.values,finalMaster)==='pass';
 return {fault,before,initialMaster,lastMaster,action,after,finalMaster,approved,radial,oval,clamped};
}
export function resolve10(plan,serial,fault,pin='auto',oval=0){
 if(serial>=plan.qty)throw new RangeError('Serial outside order');
 const report=inspect10(fault,serial,oval),lotId=Math.floor(serial/6)+1;
 const original=plan.lots[lotId-1],mill=original.tasks[0].station;
 const route=report.action,reroute=route==='recut'||route==='replace';
 const options=(reroute?stations.cut:[mill]).map(id=>qualityPlan(plan,lotId,route,id))
   .sort((a,b)=>b.plan.onTime-a.plan.onTime||a.lot.end-b.lot.end||a.queue-b.queue||a.extra[0]?.start-b.extra[0]?.start||a.mill.localeCompare(b.mill));
 const best=options[0],chosen=options.find(x=>x.mill===pin)||best;
 const physical=code(serial),newId=route==='replace'?physical+'B':physical;
 let result=chosen.plan;
 if(!report.approved){
   const pending=qualityPlan(plan,lotId,'hold');
   result={...pending.plan,ops:[...pending.plan.ops,...chosen.extra].sort((a,b)=>a.start-b.start),cost:chosen.plan.cost};
 }
 return {report,options,best,chosen,result,lotId,original,finalLot:result.lots[lotId-1],physical,newId,mill,gauge:chosen.gauge,repair:chosen.mill};
}
// Presentation time is independent of factory time. Every route is replayable by position.
const shots={
 hero:[9,0,'gauge','Start','Overview','scan'],
 order:[0,9,'gears','Brief','Order'],
 design:[1,11,'gears','CAD','Assembly'],
 stock:[2,14,'stock','CAD','Inventory'],
 floor:[3,18,'floor','Floor','Schedule'],
 outage:[4,16,'floor','Floor','Outage'],
 cut:[5,23,'cell','Cut','Machine'],
 unload:[10,9,'handoff','Transfer','Unload','unload'],
 clean:[10,9,'handoff','Transfer','Wash','clean'],
 deliver:[10,7,'handoff','Transfer','Seat','deliver'],
 master:[11,7,'gauge','Measure','Master','reference'],
 align:[11,5,'gauge','Measure','Datum','datum'],
 scan:[11,19,'gauge','Measure','16 contacts','scan'],
 cross:[11,7,'gauge','Measure','Cross-check','reference'],
 decide:[12,13,'gauge','Decision','Disposition','scan'],
 routing:[17,11,'routing','Decision','Route'],
 back:[13,10,'handoff','Rework','Return','return'],
 isolate:[13,7,'handoff','Replace','Isolate','isolate'],
 remake:[5,17,'cell','Replace','New body'],
 locate:[13,9,'repair','Rework','Locate','locate'],
 recut:[13,12,'repair','Rework','Fine bore','recut'],
 verify:[13,8,'repair','Rework','Probe','verify'],
 spring:[13,10,'repair','Rework','Unclamp','spring'],
 wash2:[13,6,'handoff','Retest','Unload','unload'],
 clean2:[13,6,'handoff','Retest','Wash','clean'],
 seat2:[13,5,'handoff','Retest','Seat','deliver'],
 master2:[14,6,'gauge','Retest','Master','reference'],
 datum2:[14,4,'gauge','Retest','Datum','datum'],
 scan2:[14,14,'gauge','Retest','Resample','scan'],
 verdict:[14,9,'gauge','Retest','Result','scan'],
 block:[16,8,'handoff','Hold','Quarantine','isolate'],
 fit:[6,17,'fit','Fit','Shim'],
 assembly:[7,13,'gears','Fit','Assemble'],
 bench:[15,17,'bench','Test','Load test'],
 ship:[8,15,'ship','Ship','Dispatch']
};
export function path10(report){
 const keys=['hero','order','design','stock','floor','outage','cut','unload','clean','deliver','master','align','scan','cross','decide'];
 if(['recut','replace'].includes(report.action))keys.push('routing');
 if(report.action==='recut')keys.push('back','locate','recut','verify');
 if(report.fault==='small')keys.push('spring');
 if(report.action==='replace')keys.push('isolate','remake');
 if(['recut','replace'].includes(report.action))keys.push('wash2','clean2','seat2');
 if(report.action!=='pass')keys.push('master2','datum2','scan2','verdict');
 keys.push(...report.approved?['fit','assembly','bench','ship']:['block']);
 let sum=0;
 return keys.map((key,n)=>{
   const [i,duration,model,chapter,title,phase]=shots[key],start=sum;
   sum+=duration;
   return {key,n,i,duration,model,chapter,title,phase,start,end:sum}
 })
}
export function contact10(n){
 return (n<8?.052:.536)+.052*(n%8+.385)
}
export function measured10(count,k){return count>Math.floor(k/4)*8+4+k%4}


// Trace one serial against its lot's bookings. Moving a part takes 4 min.
// Inspection and assembly animations show representative cycles within the lot.
// Queue and protected-job time are skipped on transitions, never merged into cutting.
export function clock10(q,key,p){
 const [cut,check]=q.original.tasks,[,,laser,assembly,bench]=q.finalLot.tasks;
 const redo=q.chosen.extra.find(o=>o.kind==='cut'),measure=q.chosen.extra.at(-1);
 const span=(a,b,lo=0,hi=1)=>a+(b-a)*(lo+Math.min(1,Math.max(0,p))*(hi-lo));
 const during=(op,lo,hi)=>span(op.start,op.end,lo,hi);
 const transfer=(op,i)=>span(op.end,op.end+4,[0,.32,.72][i],[.32,.72,1][i]);
 switch(key){
  case 'cut':return during(cut);
  case 'unload':return transfer(cut,0);
  case 'clean':return transfer(cut,1);
  case 'deliver':return transfer(cut,2);
  case 'master':return during(check,0,.13);
  case 'align':return during(check,.13,.23);
  case 'scan':return during(check,.23,.90);
  case 'cross':return during(check,.90,1);
  case 'decide':case 'routing':return check.end;
  case 'back':case 'isolate':return span(check.end,check.end+4);
  case 'locate':return during(redo,0,.3);
  case 'recut':return during(redo,.3,.8);
  case 'verify':return during(redo,.8,1);
  case 'remake':return during(redo);
  case 'spring':return redo.end;
  case 'wash2':return transfer(redo,0);
  case 'clean2':return transfer(redo,1);
  case 'seat2':return transfer(redo,2);
  case 'master2':return during(measure,0,.24);
  case 'datum2':return during(measure,.24,.39);
  case 'scan2':return during(measure,.39,1);
  case 'verdict':case 'block':return measure.end;
  case 'fit':return during(laser);
  case 'assembly':return during(assembly);
  case 'bench':return during(bench);
  default:return null
 }
}
