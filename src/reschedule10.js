// Rebook one six-unit lot after an exception at the end of its original CMM
// reservation. Machine intervals are half-open, in minutes after 14:00.
// Transfer durations assume a free shuttle and intermediate buffers.
import {kinds,stations} from './solver7.js';

const options=['pass','recut','replace','remeasure','hold'];
const serviceRate={cut:118,probe:65};
const byTime=(a,b)=>a.start-b.start||a.end-b.end;

// Each attempt records why a nominally free station could not accept the job.
// A window counts only if it can fit the complete non-interruptible operation.
function candidate(bookings,station,kind,quality,ready,duration){
  let start=ready;
  const collisions=[];
  for(const block of bookings){
    if(block.station!==station||block.end<=start)continue;
    if(start+duration<=block.start)break;
    collisions.push({
      station,kind,quality,tried:start,duration,free:Math.max(0,block.start-start),
      start:block.start,end:block.end,until:block.end,wait:block.end-start,
      blockedBy:block.source,lot:block.source==='lot'?block.lot:null
    });
    start=block.end;
  }
  return {kind,quality,station,ready,start,end:start+duration,wait:start-ready,collisions};
}

export function qualityPlan(base,lotId,action,mill){
  if(!options.includes(action))throw new RangeError('Unknown disposition');
  if(!Number.isInteger(lotId)||!base?.lots?.[lotId-1]||base.lots[lotId-1].lot!==lotId)
    throw new RangeError('Unknown lot');
  const original=base.lots[lotId-1];
  if(base.quality||original.tasks.length!==5||original.tasks.some((o,i)=>o.kind!==kinds[i]))
    throw new TypeError('Start with the original five-operation plan');
  const [cut,gauge,...tail]=original.tasks,at=gauge.end;
  const chosen=mill??cut.station;
  if(!stations.cut.includes(chosen))throw new RangeError('Unknown mill');
  const held=action==='hold',extra=[],attempts=[],transfers=[],collisions=[],changes=[];
  const answer={action,lotId,mill:chosen,gauge:gauge.station,at,extra,attempts,transfers,collisions,changes,
    plan:base,lot:original,slack:base.deadline-base.end,lotSlack:base.deadline-original.end,
    held,delta:0,lotDelta:0,lost:0,costDelta:0,machineCost:0,materialCost:0,queue:0};
  if(action==='pass')return answer;

  // Remove only this lot's three unstarted downstream bookings. Every other
  // operation is frozen, even if it has not started. Include the spindle fault.
  const ops=base.ops.filter(o=>o.lot!==lotId||o.kind==='cut'||o.kind==='probe');
  const bookings=[
    ...base.busy.map(o=>({...o,source:'existing'})),
    ...ops.map(o=>({...o,source:'lot'}))
  ];
  if(base.outage)bookings.push({...base.outage,source:'outage'});
  bookings.sort(byTime);
  const tasks=[cut,gauge];
  let previous=gauge;

  function book(kind,quality,duration,preferred,eligible,earliest=0,transfer=4){
    const ready=Math.max(previous.end+transfer,earliest);
    const candidates=eligible.map(m=>candidate(bookings,m,kind,quality,ready,duration))
      .sort((a,b)=>a.start-b.start||Number(b.station===preferred)-Number(a.station===preferred));
    const winner=candidates[0];
    for(const entry of candidates){
      entry.selected=entry===winner;
      attempts.push(entry);
    }
    collisions.push(...winner.collisions);
    answer.queue+=winner.wait;
    const {station,start,end}=winner;
    const op={kind,station,lot:lotId,ready,start,end};
    if(quality){
      op.quality=quality;
      extra.push(op);
      answer.machineCost+=duration*serviceRate[kind]/60;
    }else tasks.push(op);
    if(transfer){
      transfers.push({from:previous.station,to:station,start:previous.end,end:previous.end+transfer,
        kind,quality,buffer:start-previous.end-transfer});
    }
    previous=op;
    ops.push(op);
    // Later bookings necessarily begin after this operation, so this
    // reservation never blocks another choice for the same serialized lot.
    return op;
  }

  if(held){
    // Keep the five task positions for UI clients, marking the unbooked
    // placeholders explicitly. They are absent from active plan.ops.
    for(const old of tail){
      tasks.push({...old,cancelled:true});
      changes.push({old,now:null});
    }
  }else{
    if(action==='remeasure'){
      // The same machine rechecks the master, then repeats the sample.
      book('probe','remeasure',6,gauge.station,[gauge.station],at,0);
    }else{
      // The caller can pin any equivalent qualified mill. A portable fixture
      // assumed compatible in the simulation travels with the flagged body.
      // A remake draws one new stocked billet, not another kit.
      if(action==='replace')answer.materialCost=23;
      book('cut',action,action==='recut'?8:27,chosen,[chosen]);
      book('probe','retest',5,gauge.station,[gauge.station]);
    }
    for(const old of tail){
      // Preserve a committed launch floor (including any locked wait-plan
      // bookings) and never start assembly before the kit is available.
      const earliest=Math.max(old.start,old.kind==='assemble'?original.kitReady:0);
      const now=book(old.kind,null,old.end-old.start,old.station,stations[old.kind],earliest);
      if(now.station!==old.station||now.start!==old.start)changes.push({old,now});
    }
  }

  const lot={...original,tasks,held,end:held?Infinity:previous.end+8};
  const lots=base.lots.map(j=>j===original?lot:j);
  const end=Math.max(...lots.map(j=>j.end));
  const onTime=lots.filter(j=>j.end<=base.deadline).length*6;
  // The base estimate already includes the original housing and all
  // downstream work. A hold is pending disposition, with no assumed refund.
  const costDelta=Math.round(answer.machineCost+answer.materialCost);
  answer.machineCost=Math.round(answer.machineCost*100)/100;
  const plan={...base,ops:ops.sort(byTime),lots,end,onTime,cost:base.cost+costDelta,quality:action};
  return {...answer,plan,lot,costDelta,lost:base.onTime-onTime,delta:end-base.end,
    lotDelta:lot.end-original.end,slack:base.deadline-end,lotSlack:base.deadline-lot.end};
}
