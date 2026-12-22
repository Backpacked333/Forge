// An illustrative first article. Targets come from geometry. Readings and
// limits are simulated. Positions are in the viewer's normalized coordinates.
export function planChecks(m,method,selected=-1){
  const checks=[];
  const tolerance={cnc:.05,metal:.15,polymer:.20,laser:.12}[method];
  const add=(feature,idx,name,measure,target)=>{
    if(!(target>0))return;
    checks.push({name,measure,featureIndex:idx,count:feature?.count||1,
       axis:feature?.axis||'X',points:feature?.points||[],target:+target.toFixed(3),tolerance})
  };
  for(const [i,f] of (m.evidence?.features||[]).entries()){
    if(f.kind==='step'){
      add(f,i,'Shoulder Ø','outer diameter',f.diameter);
      add(f,i,'Bore Ø','inner diameter',f.bore);
      add(f,i,'Step depth','shoulder depth',f.depth);
    }else if(f.kind==='bore')add(f,i,'Bore Ø','diameter',f.diameter);
    else if(f.kind==='groove')add(f,i,'Groove','groove width',f.width);
  }
  add(null,-1,'Width X','envelope width',m.dims[0]);
  const focus=selected<0?0:Math.max(0,checks.findIndex(r=>r.featureIndex===selected));
  return {checks,focus}
}
export function evaluateChecks(plan,fault=false){
  const {checks,focus}=plan;
  const rows=checks.map((q,i)=>{
     const readings=Array.from({length:q.count},(_,k)=>{
       const seed=Math.round(q.target*1000)+31*(i+1)+23*k;
       const fraction=(seed%15-7)/10;
       const offset=fault&&i===focus&&!k?1.7:fraction;
       const value=+(q.target+offset*q.tolerance).toFixed(3);
       return {value,pass:Math.abs(value-q.target)<=q.tolerance+.00001}
     });
     return {...q,readings,pass:readings.every(r=>r.pass)}
  });
  return {rows,check:rows[focus],pass:rows.every(q=>q.pass),count:rows.reduce((acc,q)=>acc+q.count,0)}
}

// The exception scenarios share the very same first reading. What separates
// the outcomes is a check against independent reference marks and a repeat.
export function inspectionEvidence(good,bad,kind='normal'){
  const first=kind==='normal'?good:bad
  const drift=kind==='drift'
  const delta=first.check.readings[0].value-good.check.readings[0].value
  function standard(bias){
    const target=50,tolerance=.01,value=+(target+bias).toFixed(3)
    return {target,tolerance,value,pass:Math.abs(value-target)<=tolerance+1e-8}
  }
  const before=standard(drift?delta:.002)
  const after=standard(drift?.001:.002)
  // The independent repeat uses the same CAD limits, with a new sample
  // on the focused feature. Never change a limit to make a reading pass.
  const source=drift?good:bad
  const check=source.check
  const value=+(check.readings[0].value-.002).toFixed(3)
  const readings=[{value,pass:Math.abs(value-check.target)<=check.tolerance+1e-8},...check.readings.slice(1)]
  const revised={...check,readings,pass:readings.every(q=>q.pass)}
  const rows=source.rows.map(q=>q===check?revised:q)
  const repeat={...source,rows,check:revised,pass:rows.every(r=>r.pass)}
  return {kind,first,before,after,repeat}
}

// A scrub or replay reconstructs only observations that have already occurred.
export function inspectionFrame(e,p){
  const clamp=a=>Math.min(1,Math.max(0,a))
  const {first,before,after,repeat}=e
  const exception=!first.pass
  const ref1=exception&&p>=.2,ref2=exception&&p>=.48
  const reference=ref1&&p<.68
  const gotFirst=p>=(exception?.16:.8)
  const gotRef1=ref1&&p>=.36,gotRef2=ref2&&p>=.64
  const finished=exception&&p>=.88
  const qualified=gotRef2&&after.pass
  const rescan=qualified&&p>=.68
  const gotRepeat=rescan&&finished
  const approved=exception?gotRepeat&&repeat.pass:gotFirst&&first.pass
  const held=exception&&((gotRef2&&!qualified)||(gotRepeat&&!approved))
  const scan=clamp(!exception?p:!ref1?p/.2:!ref2?(p-.2)/.2:reference?(p-.48)/.2:rescan?(p-.68)/.25:1)
  const card=reference?clamp(Math.min((p-.2)/.026,(.68-p)/.026)):0
  const result=gotRepeat?repeat:first
  const stage=approved?'Released':held?'Quarantine':rescan?'Repeat scan':
    ref2?'Verify reference':gotRef1?(before.pass?'Gauge in range':'Recalibrate'):
    ref1?'Check reference':gotFirst?'Out of tolerance':'Optical scan'
  return {approved,held,scan,card,reference,result,stage,gotFirst,gotRepeat,
    standard:ref2?(gotRef2?after:null):(gotRef1?before:null),
    log:{scenario:e.kind,first:gotFirst?first.check.readings[0].value:null,
       reference:gotRef1?before:null,recalibrated:ref2&&!before.pass,
       verification:gotRef2?after:null,repeat:gotRepeat?repeat.check.readings[0].value:null}}
}

