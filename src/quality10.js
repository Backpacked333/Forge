import {faults,mm,sign,inside,measured10,spec} from './cycle10.js';
import {wall,usd,operationNames} from './solver7.js';
import {icon} from './icons.js';
export {sceneText,liveRead,casebook,selectFault};


const id=k=>document.getElementById(k);
const text=(k,v)=>{const n=id(k);if(n&&n.textContent!==String(v))n.textContent=v};
const action=(k,t,kind='svLink',ic='')=>`<button class="${kind}" data-sv="${k}">${ic?icon(ic):''}${t}</button>`;
const info=(k,v,c='')=>`<div class="svRow"><span>${k}</span><b class="${c}">${v}</b></div>`;
const tag=(k,t)=>`<span id="${k}">${t??''}</span>`;
const num=(n)=>String(n).padStart(2,'0');
const stationTime=t=>Number.isFinite(t)?wall(t):'Held';
const fmt=(x)=>Number((x/1000).toFixed(4)).toFixed(x%1?4:3);
const cls=v=>v?'good':'warn';
const limit=mm(spec.low+spec.guard)+' – '+mm(spec.high-spec.guard);
const kinds={pass:'Release',recut:'Finish bore',remeasure:'Check gauge',replace:'Replace',hold:'Hold'};
const guard='Only sampled diameters from 96.984 to 97.016 mm clear the simulated guard band.';
const tabulate=(heads,rows)=>`<div class="lgWide"><table><thead><tr>${heads.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`;
const highlight=(s,good=true)=>`<span class="${good?'lgTeal':'lgAmber'}">${s}</span>`;
function selectFault(s,btn){
 return `<h2>Change the inspection result</h2><p>Each fault changes the contacts, the permitted response and the remaining reservations for lot ${num(s.q.lotId)}. Choose a case to start at the gauge.</p><div class="faults10">${Object.entries(faults).map(([k,[title,detail]])=>`<button data-led="fault.${k}" aria-pressed="${s.fault===k&&!s.oval}"><strong>${title}</strong><span>${detail}</span></button>`).join('')}<button data-led="distort" aria-pressed="${!!s.oval}"><strong>Oval after unclamping</strong><span>Test a housing whose mean diameter still passes while individual measurements fail.</span></button></div><h3>What controls release?</h3><p>The inspection controller checks the master and every sampled pair against the example drawing. A valid failure places the six-unit tray on hold. The scheduler can choose a qualified mill. It cannot change the drawing or authorize another cut after a failed retest.</p>`
}
function plot(sample,complete=false,prior=null){
 const x=i=>25+35*i+(i>=4?12:0),y=n=>53-.53*(n-spec.nominal);
 return `<div class="profile10">
 <div><span>${prior?'Original and repeat':'Diameter error'} · µm</span><span>${tag('qCount',complete?'16 / 16':'0 / 16')} touches</span></div>
 <svg viewBox="0 0 344 114" role="img" aria-label="Deviation from 97 millimetres at eight opposite pairs. The green band is the acceptance zone.">
 <rect x="6" y="${y(97016)}" width="294" height="${.53*32}" fill="#18ddad30"/>
 <path d="M6 42.4H300 M6 63.6H300" stroke="#76ebcc90" stroke-dasharray="3 3"/>
 <path d="M6 53H300 M153 5V99" stroke="#adc2cc45" fill="none"/>
 <g fill="#bccdd6" font-size="12.3" font-family="Plex"><text x="308" y="44">+20</text><text x="308" y="71">−20</text>
 <text x="80" text-anchor="middle" y="111">Upper</text><text x="226" text-anchor="middle" y="111">Lower</text></g>
 ${sample.values.map((v,i)=>`<path d="M${x(i)} 13V94" stroke="#d0dce91c" />${prior?`<circle cx="${x(i)}" cy="${y(prior.values[i])}" r="3" stroke="#ffb86d" fill="none"/>`:''}
 <g id="qDot${i}" data-sv="point.${prior?'b':'a'}.${i}" visibility="${complete?'visible':'hidden'}" fill="${inside(v)?'#6cfade':'#ffb467'}">
 <rect x="${x(i)-16}" width="32" y="5" height="92" fill="transparent"/><rect x="${x(i)-1}" y="${Math.min(53,y(v))}" width="2" height="${Math.abs(53-y(v))}" opacity=".7"/>
 <circle cx="${x(i)}" cy="${y(v)}" r="4.2"/></g>`).join('')}
 </svg></div>`
}
function sceneText(s){
 const {shot:{key:k,i,title:section},q,p}=s;
 const {report:g,chosen:u,result:r,finalLot:l,original:j,physical:old,newId,lotId,repair,gauge,mill}=q;
 const {before:b,after:a,action:act,approved}=g;
 const full=i===0||i===9;
 const again=i===14;
 const step=again?a:b;
 const next=label=>action('next',label,'svCTA');
 const record=action('proof','Evidence','svLink','layers');
 let badge='',title='',blurb='',content='',buttons='',legend='',extra='';
 const rows=(...args)=>args.map(a=>info(...a)).join('');
 const trace=tag('qMotion','');
 const nextButton=(label)=>next(label)+record;
 if(k==='hero'){
   badge=`${gauge}  /  Inspection simulation  /  ${old}`;
   title=act==='pass'?'All eight pairs<br><em>in range.</em>':act==='replace'?`<em>${b.avg-97000} µm</em> too large.`:`<em>${97000-b.avg} µm</em> too small.`;
   blurb=act==='pass'?'This gearbox can skip a second cut. See what the gauge checks before it releases the housing.':`One housing can hold up six gearboxes. Before cutting again, FORGE has to prove whether the part or the gauge is wrong.`;
   content=`<div class="qHero">${rows(['Ring seat','Ø97.000 ±0.020 mm'],['First scan · mean','Ø'+mm(b.avg)+' mm',cls(b.ok)],['Order',r.qty+' drives by '+wall(r.deadline)])}</div>`;
   buttons=action('watch',act==='pass'?'See the test':'Trace the fault','svCTA','play')+action('start','Full order','svLink','cube');
   extra=action('faults','Change fault','svSub','tune');
   legend='Live 3D  /  Drag to orbit';
 }else if(i===10||['back','isolate','block','wash2','clean2','seat2'].includes(k)){
   const initial=i===10;
   const origin=initial?mill:repair;
   const stops={
     unload:['Take custody.',`The gripper closes on the upper rim before ${mill} opens the chuck. The pallet ID links this housing to the cutting record.`,'Wash'],
     clean:['Clear the chips.',`A chip under a support pad can tilt the bore. Flush the face, clear the locating holes and use the air knife before gauging.`,'Load the gauge'],
     deliver:['Seat on three pads.',`The rail places ${old} on the inspection nest. Keep the bore clear for the stylus. The gauge has its own coordinate frame.`,'Verify the probe'],
     back:['Return to '+repair+'.',`The scheduler blocks assembly for lot ${num(lotId)}. The rail takes only ${old} back. Five siblings stay in the buffer until it clears.`,'Locate again'],
     isolate:['Isolate the body.',`The ${mm(b.avg)} mm bore is already too large. The shuttle locks ${old} in the reject tray. A new billet gets the linked ID ${newId}.`,'Make replacement'],
     wash2:['Unload for recheck.',`The machine probe is a setup check. The pallet must present ${newId} to ${gauge} again for an independent decision.`,'Clean again'],
     clean2:['Wash the seat again.',`The new cut leaves fine chips and fluid on the datum. The wash station clears the face and blows the bore dry before another scan.`,'Return to gauge'],
     seat2:['Use the same nest.',`The robot sets ${newId} on the inspection pads at ${gauge}. The controller reloads the original limits and the same sixteen contact positions.`,'Check master'],
     block:['Engineering hold.',`A second failure blocks the tray. Isolate ${newId}, preserve both scans and request engineering review. The remaining ${r.qty-6} drives can proceed independently.`,'Try another fault']
   };
   const [heading,story,label]=stops[k];title=heading;blurb=story;
   badge=`${initial||k==='isolate'?old:newId}   /   ${k==='back'||k==='isolate'||k==='block'?'Containment':'Rail transfer'}`;
   content=k==='block'?rows(['Assembly','Locked','warn'],['Held for review','6 drives'],['Other drives on time',r.onTime+' of '+(r.qty-6),cls(r.onTime===r.qty-6)]):
    rows(['Pickup',k==='back'||k==='isolate'?gauge:origin],['Destination',k==='back'?repair:k==='isolate'?'Reject tray':gauge],['Lot '+num(lotId),initial?'Awaiting inspection':'Locked','warn']);
   buttons=k==='block'?action('faults',label,'svCTA')+record:nextButton(label);
   legend=trace
 }else if(['master','master2','cross'].includes(k)){
   const end=k==='cross',valid=!end||act!=='remeasure';
   badge=`${gauge}   /   Ø100 master ring`;
   title=end?'Check for drift.':again&&act==='remeasure'?'Verify the reset.':'Check the stylus.';
   blurb=end?`Before ordering a cut, repeat the reference check. A master error beyond ±4 µm invalidates the part readings.`:again&&act==='remeasure'?`The gauge is taken out of service. After cleaning and supervised requalification, it must read the known ring within ±4 µm before a rescan.`:`The coordinate measuring machine (CMM) touches a known ring in four places. Opposite contacts check whether the ruby tip still reports the right size.`;
   content=rows(['Known diameter','100.000 mm'],['Reference contacts',tag('contactNo')],['Check',tag('masterRead'),cls(valid)]);
   legend=trace;buttons=nextButton(end?'See decision':'Locate the face');
 }else if(['align','datum2'].includes(k)){
   badge=`${gauge}   /   ${again?newId:old}   /   Datum A`;
   title=again?'Rebuild the plane.':'Find the top face.';
   blurb=`Three non-collinear touches define the face plane. Measure the opening 7 mm and 25 mm below it to catch a change in diameter with depth.`;
   content=rows(['Reference','Machined face'],['Points taken',tag('contactNo')],['Section spacing','18.000 mm']);
   buttons=nextButton('Measure bore');legend=trace;
 }else if(['scan','scan2'].includes(k)){
   badge=`${gauge}   /   ${again?newId:old}   /   ${again?'Retest':'Initial scan'}`;
   title=again?'Test the same points.':'Measure the bore.';
   blurb=`Add the 4.000 mm tip diameter to each opposing span. Every pair must land in the green band. Select a reading to inspect it.`;
   content=plot(step,false,again?b:null)+rows([tag('qPair','Latest pair'),tag('qSpan')],['Measured Ø',tag('qResult')]);
   buttons=nextButton(again?'Compare scans':'Recheck master');legend=trace;
 }else if(k==='decide'){
   badge=`${old}   /   Lot ${num(lotId)}   /   ${act==='pass'?'Clear':'Blocked'}`;
   const route=act==='recut'||act==='replace';
   title=({recut:`Recut on ${repair}.`,replace:'Make a new body.',remeasure:'Stop the gauge.',pass:'Release the tray.'})[act];
   const arrival=u.extra[0];
   blurb=({recut:`The master is within 1 µm. The bore averages ${mm(b.avg)} mm. Recovering ${97000-b.avg} µm of diameter takes ${g.radial} µm off each wall. Choose a mill to see the impact.`,replace:`The bore exceeds 97.020 mm. A cut only makes it larger. Quarantine ${old} and reserve 27 minutes for a replacement on ${repair}.`,remeasure:`The 100 mm master now reads ${mm(g.lastMaster)} mm. Cancel the readings, lock ${gauge} for verification and leave the part untouched.`,pass:`All eight pairs clear the guard band and the master remains valid. No correction is needed. Send the tray to the shim laser.`})[act];
   content=(route?`<div class="svChoice qMills">${q.options.map(o=>`<button data-sv="pin.${o.mill}" aria-pressed="${o.mill===repair}">${o.mill}${o===q.best?' ✓':''}</button>`).join('')}</div>`:'')+
     rows([route?'Reserved cut':'Master after',route?wall(arrival.start)+' – '+wall(arrival.end):mm(g.lastMaster)+' mm',cls(act!=='remeasure')],
       ['Projected lot release',wall(u.lot.end),cls(u.lot.end<=r.deadline)],['By '+wall(r.deadline),u.plan.onTime+' / '+r.qty,cls(u.plan.onTime===r.qty)]);
   buttons=nextButton(({recut:'Compare mills',replace:'Route new billet',remeasure:'Verify gauge',pass:'Fit bearing'})[act]);
   legend='Assembly  /  '+(act==='pass'?'Released':'Interlock active');
 }else if(k==='routing'){

    const rework=act==='recut',cut=u.extra[0],retest=u.extra[1],wait=u.attempts[0].wait;
    const booked=u.attempts[0].collisions[0],reference=q.options.find(x=>x.mill===mill);
    const rival=repair===q.best.mill?(reference===u?q.options.at(-1):reference):q.best;
    const lost= Math.abs(rival.lot.end-u.lot.end);
    const delay=booked?.blockedBy==='outage'?'a spindle outage':booked?.blockedBy==='lot'?'another tray':'protected work';
    badge=`${rework?gauge:'Billet'}   /   ${repair}   /   ${gauge}   ·   Route preview`;
    title=wait?`${wait} min in queue.`:'An open spindle.';
    const effect=lost?`${rival.mill} would release the lot ${lost} min ${u.lot.end<rival.lot.end?'later':'sooner'}.`:`${rival.mill} has the same release time.`;
    blurb=(wait?`${repair} has ${delay} in the way. `:`${repair} can start as soon as the ${rework?'pallet':'blank'} arrives. `)+effect+' Select a mill to reroute.';
    content=`<div class="millChart"><div class="mchead"><span>Mill</span><span>Wait</span><span>Cut</span><span>Retest</span><span>Ready</span></div>${q.options.map(o=>`<button data-sv="pin.${o.mill}" aria-pressed="${o===u}"><span>${o.mill}</span><span>${o.attempts[0].wait}m</span><span>${wall(o.extra[0].start)}</span><span>${wall(o.extra[1].start)}</span><span class="${cls(o.lot.end<=r.deadline)}">${wall(o.lot.end)}</span></button>`).join('')}</div>`;
    buttons=nextButton(rework?'Return to '+repair:'Isolate '+old);
    legend=`${cut.end-cut.start} min cut   /   ${retest.end-retest.start} min recheck   /   +${usd(u.costDelta)}`;
  }else if(k==='spring'){
   const settings=[0,8,16,24];
   badge=`${repair}   /   ${old}   /   Release experiment`;
   title='Open the jaws.';
   blurb='A thin wall can spring back when the chuck opens. Change the simulated diameter shift along one axis. The other shifts equally in reverse. The average stays the same.';
   content=`<div class="svChoice qMills">${settings.map(n=>`<button data-sv="oval.${n}" aria-pressed="${g.oval===n}">${n} µm</button>`).join('')}</div>`+
    rows(['Predicted range',mm(a.low)+' – '+mm(a.high)+' mm',cls(approved)],['Pairs outside guard',a.values.filter(n=>!inside(n)).length+' of 8',cls(approved)]);
   buttons=nextButton('Recheck at '+gauge);
   legend='Form error ×500   /   Guard ±16 <span style="text-transform:none">µm</span>';
 }else if(i===13){
   badge=repair+'   /   '+old+'   /   Repair 01';
   const maps={
    locate:['Find center again.',`The jaws reclamp on the rear land. A spindle probe touches the face, then opposing bore walls to recover the center in ${repair} coordinates.`, 'Finish bore'],
    recut:['Remove '+g.radial+' µm.',`A single-point boring tool sweeps the inner wall. The amber band shows the radial correction. The three locating holes stay untouched.`, 'Probe in place'],
    verify:['Check before unloading.',`The spindle probe measures opposite walls. Its check can stop a bad cut here. Only the independent gauge can clear the tray for assembly.`,g.fault==='small'?'Open jaws':'Send to '+gauge]
   };
   [title,blurb]=maps[k];
   content=rows(['Before','Ø'+mm(b.avg)+' mm'],['Target','Ø97.000 mm'],[k==='verify'?'Spindle estimate':'Radial change',k==='verify'?tag('qVerify'):g.radial+' µm','good']);
   buttons=nextButton(maps[k][2]);legend=k==='recut'?'Amber stock ×50   /   Slow motion':trace;
 }else if(k==='verdict'){
   badge=gauge+'   /   '+newId+'   /   '+(approved?'Released':'Hold');
   title=approved?'All eight pairs pass.':g.oval?'The mean hides a miss.':'Still out of range.';
   blurb=approved?`The repeat spans ${mm(a.low)}–${mm(a.high)} mm. ${guard}`:`The spindle check passed, but the free part reaches only ${mm(a.high)} mm. Stop after one cut. Hold the tray and review clamping and tool offsets.`;
   if(g.oval&&!approved)blurb=`The mean is ${mm(a.avg)} mm. ${a.high>97016?'The largest pair reads '+mm(a.high)+' mm against a 97.016 mm release limit.':'The smallest pair reads '+mm(a.low)+' mm against a 96.984 mm release limit.'} Stop and review the fixture before cutting again.`;
   content=plot(a,true,b)+rows(['First mean',mm(b.avg)+' mm','warn'],['Repeat mean',mm(a.avg)+' mm',cls(approved)]);
   if(g.fault==='small'&&!approved)extra=action('go.spring','Change the release shift','svSub','tune');
   buttons=nextButton(approved?'Fit bearing':'Isolate part');legend='Open rings  /  Original readings';
 }else if(k==='bench'){
   badge='T1   /   '+newId+'   /   '+wall(l.tasks[4].start);
   title='Test under load.';
   blurb=`Two 48-slot encoders must count 240 input pulses for 48 output pulses in each direction. Ramp the brake to 8 N·m, unload, then reverse.`;
   content=rows(['Forward · in / out',tag('qForward')],['Reverse · in / out',tag('qRevs')],['Brake load',tag('qTorque')],['5:1 test',tag('qBench'),'good']);
   buttons=nextButton('See dispatch');legend=trace;
 }else if(k==='ship'){
   badge='Dispatch   /   '+wall(r.deadline)+' cutoff';
   title=r.onTime+' of '+r.qty+' on time.';
   const last=stationTime(l.end),isLate=l.end>r.deadline;
   blurb=`${newId} ${isLate?'misses':'makes'} pickup with lot ${num(lotId)} at ${last}. ${u.costDelta?'The exception adds '+usd(u.costDelta)+' in direct costs. ':''}${r.onTime<r.qty?(r.qty-r.onTime)+' drives need a later truck.':r.qty/2+' robots have both drives.'}`;
   content=rows(['Before inspection',wall(j.end)],['Lot after inspection',last,cls(!isLate)],['At dock',tag('svPacked'),'good']);
   buttons=action('faults','Change fault','svCTA','tune')+action('again','Replay','svLink','reset');
   extra=action('proof','Trace this housing','svSub','layers');legend='Dock replay   /   Six gearboxes per case'
 }
 return {badge,title,blurb,content,buttons,legend,extra}
}


function liveRead(s){
 const {shot:{key:k,phase},q:{report:g},reading:r,p}=s;
 if(!r)return;
 text('qMotion',r.stage);
 if(phase==='reference'||phase==='datum'){
    const v=k==='cross'?g.lastMaster:k==='master2'?g.finalMaster:g.initialMaster;
    text('contactNo',r.count+' of '+(phase==='datum'?3:4));
    text('masterRead',r.count<4?'Sampling…':mm(v)+' mm')
 }
 if(k==='scan'||k==='scan2'){
    const sample=k==='scan'?g.before:g.after;
    text('qCount',r.count+' / 16');
    let last=-1;
    for(let i=0;i<8;i++){
       const ready=measured10(r.count,i);
       id('qDot'+i)?.setAttribute('visibility',ready?'visible':'hidden');
       if(ready)last=i;
    }
    const pair=sample.pairs[last];
    text('qPair',pair?(last<4?'Upper':'Lower')+' · '+pair.angle+'°':'Latest pair');
    text('qSpan',pair?mm(pair.plus-pair.minus)+' + 4.000 mm':'Await opposite');
    text('qResult',pair?mm(pair.diameter)+' mm':'—');
    if(id('qResult'))id('qResult').className=pair?cls(inside(pair.diameter)):'';
 }
 if(k==='verify')text('qVerify',p<.81?'Checking…':'Ø97.000 mm');
 if(k==='bench'){
    text('qForward',r.forward.input+' / '+r.forward.output);
    text('qRevs',r.reverse.input+' / '+r.reverse.output);
    text('qTorque',r.torque.toFixed(1)+' N·m');
    text('qBench',r.complete?'Pass':r.guarded?'Testing':'Waiting')
 }
}
function casebook(s,btn){
 const {report:g,chosen:u,original:j,finalLot:l,result:r,options,physical,newId,repair,gauge}=s.q;
 const graph=(sample,repeat)=>tabulate(['Level','Axis','Center −','Center +','Ø mm','Error'],sample.pairs.map(({angle,level,minus,plus,diameter:d},i)=>[
    btn('point.'+(repeat?'b':'a')+'.'+i,(level>0?'Upper':'Lower')+' '+(i%4+1),'lgText'),angle+'°',fmt(minus),fmt(plus),highlight(mm(d),inside(d)),sign(d-97000)+' µm']));
 const summary=(val)=>highlight(mm(val)+' mm',Math.abs(val-spec.master)<=spec.masterBand);
 return `<h2>${physical} · Bore inspection</h2><p>Simulation replay for lot ${num(j.lot)}. Select a row to stop the probe at that contact. The order book includes the projected outcome of the full run.</p>
 <div class="lgKpi"><div><small>Initial mean</small><b>${mm(g.before.avg)} mm</b></div><div><small>Decision</small><b>${kinds[g.action]}</b></div><div><small>After check</small><b>${g.approved?'Release':'Hold'}</b></div></div>
 <h3>16 contacts at ${gauge}</h3><p>The fixture centers the housing. Three face touches set the top plane. At 7 mm and 25 mm below it the gauge takes eight radial touches, pairing opposite ball centers. In this model a ${fmt(g.before.pairs[0].plus-g.before.pairs[0].minus)} mm span plus the 4.000 mm effective ball diameter gives ${mm(g.before.values[0])} mm. Coordinates are shown along each pair axis.</p>
 ${graph(g.before,false)}
 <p>Master before ${summary(g.initialMaster)} · after ${summary(g.lastMaster)}. A shift outside 100.000 ±0.004 mm voids the scan. The part drawing allows Ø96.980–97.020 mm. A 4 µm margin tightens automatic release to ${limit} mm at every pair.</p>
 ${g.action==='remeasure'?'<p>The failed reference takes priority over a low bore reading. Requalify the gauge and repeat the measurement without removing metal.</p>':''}
 ${g.action==='recut'?`<h3>One permitted cut</h3><p>All eight sizes fall below 96.976 mm. The spread is ${g.before.high-g.before.low} µm. Within this example’s approved repair range, (97.000 − ${mm(g.before.avg)}) ÷ 2 gives ${g.radial} µm per wall. The spindle probe locates the part again. No second correction is allowed.</p>`:''}
 ${g.action==='replace'?`<h3>Replacement ${newId}</h3><p>${physical} is too large for a subtractive correction. Isolate the body and reserve one new billet. The other five housings stay in their original tray.</p>`:''}
 ${options.length>1?`<h3>Choose a recovery mill</h3>${tabulate(['Mill','Queue','Cut','Retest','Lot ready','On time'],options.map(x=>[btn('mill.'+x.mill,x.mill+(x===u?' ✓':''),'lgText'),x.attempts.find(a=>a.quality===g.action).wait+' min',wall(x.extra[0].start),wall(x.extra[1].start),wall(x.lot.end),x.plan.onTime+' / '+r.qty]))}<p>Same tooling and fixture interface assumed across four qualified mills. The scheduler keeps other jobs fixed and chooses the earliest lot release that protects on-time volume. Projections assume the retest passes.</p>`:''}
 ${g.action!=='pass'?`<h3>${newId} · Repeat inspection</h3>${graph(g.after,true)}${g.oval?`<p>The release experiment imposes a ±${g.oval} µm change in diameter on perpendicular axes. It preserves the mean. This is an illustrative distortion applied to the contact coordinates, not a stress prediction.</p>`:''}<p>Master ${summary(g.finalMaster)}. ${g.approved?'Every pair clears the same guard band.':'The repeat fails. No automatic release or further machining.'}</p>`:''}
 <h3>What moves on the calendar</h3>${tabulate(['Operation','Cell','Start','Finish'],r.ops.filter(o=>o.lot===j.lot).sort((a,b)=>a.start-b.start).map(o=>[(o.quality?({recut:'Correction',retest:'Retest',remeasure:'Gauge reset',replace:'Replacement'})[o.quality]:operationNames[o.kind]),o.station,wall(o.start),wall(o.end)]))}
 <p>The tray originally cleared at ${wall(j.end)}. ${g.approved?'It now clears at '+wall(l.end)+'.':'Release is locked.'} Additional direct cost is ${usd(u.costDelta)}. The simulation allows four minutes per transfer, independent buffers and eight minutes after testing for dispatch.</p>
 <details><summary>Limits of the model</summary><p>All readings, error patterns, limits, timing, load and cost assumptions are illustrative. The fault is injected into the inspection data. The display exaggerates repair stock by 50×. Eight diameters do not establish full form, position or functional fit. Real release requires a validated drawing, calibrated instruments, uncertainty assessment, qualified workholding, process approval and independent verification.</p></details>`
}

