import {schematic} from './schematic.js'
import {recommend,inspectReading} from './planning.js'
import {evaluate,clock} from './order-model.js'
const $=id=>document.getElementById(id), choose=(a,b)=>a?' '+b:'',num=n=>String(n).padStart(2,'0'),pct=n=>(100*n).toFixed(1)+'%',chapters=['Design','Compare','Validate','Produce','Inspect']
const values=()=>({route:2,down:false,defect:false,spare:0,yield:97,cutoff:420})
const rows=arr=>'<dl class="orows">'+arr.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
const explanations={
 stores:'Match heat AL-932 to the material certificate. Reserve the blanks against this order.',
 prep:'Cut the blanks from 6061-T6 plate. Keep each piece tied to the stock record.',
 delay:'Confirm that the backup mill has the approved fixture, program and inspection plan.',
 setup:'Seat fixture J-17, verify offsets and compare the first piece with the released drawing.',
 cut:'The robot loads a blank and clears the mill. The spindle machines the plate before the arm unloads it.',
 agv:'The carrier moves the lot to finishing. A tray scan preserves the link to the material record.',
 finish:'Remove burrs and wash the pieces before measuring the slots.',
 qa:'Check the 8 mm slot against its limits. A bad reading holds the affected piece for review.',
 recover:'Make one replacement using the same approved setup. The held piece stays out of the shipment.',
 recheck:'Finish the replacement and inspect it against the original drawing.',
 dock:'Pack twelve accepted pieces with the lot record. The pickup time is separate from delivery.'
}
const spans={stores:3,prep:3,delay:2.8,setup:3.1,cut:7.8,agv:3.4,finish:3.3,qa:3.8,recover:3,recheck:2.8,dock:2.7}
export function createOrder({state,view,icon,switchPage,resetModel,signal}){
 let opts=values(),step=0,playing=false,age=0,index=0,shot='',rate=1,wrong=false,withDims=true,script=false,seen=false
 let plan=evaluate(opts),flat=false
 function paintFlat(){
   const on=state().flat
   screen.classList.toggle('flat',!!on)
   $('flatStage').innerHTML=on?schematic(step,plan,step===3?plan.stages[index]:null):''
   $('ordActions').insertAdjacentHTML('afterbegin','<button class="omap" data-order="layout" aria-label="'+(on?'Return to 3D':'Show 2D plan')+'">'+icon(on?'part':'top')+(on?'3D':'2D')+'</button>')
 }
 const screen=$('journey'),side=$('ordSide'),bar=$('ordBar'),oo=$('overlay'),hud=$('ordHUD')
 const button=(key,title,c='',g='')=>`<button type="button" data-order="${key}" class="${c}">${g?icon(g):''}${title}</button>`
 const link=(key,label,g='list')=>button(key,label,'olink',g)
 const action=(key,label,g='next')=>button(key,`<span>${label}</span>${icon(g)}`,'odo')
 const header=(tag,h,copy='')=>`<div class="oeyebrow">${icon('part')}${tag}</div><h1>${h}</h1>${copy?'<p class="olede">'+copy+'</p>':''}`
 function toggle(key,label,on){
  return `<button type="button" data-order="${key}" class="oswitch" role="switch" aria-checked="${on}"><span>${label}</span><i></i></button>`
 }
 function group(title,key,items,current){
  return `<div class="ochoice"><div>${title}</div><div class="opills">${items.map(([v,l])=>`<button data-order="${key}-${v}" aria-pressed="${current===v}">${l}</button>`).join('')}</div></div>`
 }
 function design(){
   return header('F-204 &nbsp;/&nbsp; REV C','Camera adapter')+
     button('file',icon('record')+'<span>F-204-'+(wrong?'B':'C')+'.step</span><i>'+icon(wrong?'exit':'check')+'</i>','ofile'+choose(wrong,'badfile'))+
     rows([['Quantity','12 parts'],['Stock','6061-T6'],['Pickup',clock(plan.cutoff)],['Slot width','8.00 ±0.10 mm']])+
     (wrong?'<p class="odanger">The drawing calls for Rev C. Planning is on hold until the model matches.</p>'+action('fix','Restore revision C','check'):
     '<p class="onote">Follow a simulated order from the customer’s design to 12 inspected parts.</p>'+action('step-1','Compare routes'))+
     link('reason','How AI plans this job','flow')
 }
 function compare(){
   let choices=plan.choices
   return header('01 &nbsp;/&nbsp; Route planning','Choose a mill',opts.down?'CNC 02 needs two hours of repairs. Only one other mill is approved for this order.':'The AI planner found two approved mills. Compare their finish times.')+
    toggle('outage','Simulate CNC 02 outage',opts.down)+
    '<div class="oroutes">'+[choices[1],choices[3],choices[0],choices[2]].map(c=>{
      const sub=c.id===1?'Wrong fixture · J-09':c.id===3?'Only rev B approved':c.id===2?(opts.down?'Repair · +120 min':'Primary · J-17'):'Transfer · +35 min'
      return `<button class="oroute" data-order="mill-${c.id}" aria-pressed="${opts.route===c.id}"><div><b>CNC ${num(c.id)}</b><small>${sub}</small></div><span class="${!c.eligible?'oblock':c.firstReady>opts.cutoff?'odanger':c.id===plan.recommended?'oteal':''}">${c.eligible?clock(c.firstReady):'Blocked'}</span></button>`
    }).join('')+'</div>'+
    `<p class="onote">${opts.route===plan.recommended?'CNC 0'+opts.route+' finishes '+Math.abs(choices[1].firstReady-choices[3].firstReady)+' min earlier than the other approved mill.':'CNC 0'+plan.recommended+' would save '+Math.abs(choices[1].firstReady-choices[3].firstReady)+' min.'} Times assume a clean run.</p>`+
    action('step-2','Validate CNC 0'+opts.route)+link('reason','Why mill instead of print?','flow')
 }
 function optimize(){
   const r=recommend(opts),b=r.best
   const body=`<p>Test two approved cells with zero to three extras each. Choose the lowest planned cost that meets 95% on time. Break ties by finish time.</p>
     <div class="oresult"><b>${r.meets?'Target met':'Below 95%'} · CNC 0${b.route} + ${b.spare} extra${b.spare===1?'':'s'}</b><p>${r.meets?'The lowest-cost qualifying plan gives '+pct(b.probability)+' on time.':'The best available plan gives '+pct(b.probability)+' on time. '+(r.next?'The earliest qualifying batch needs until '+clock(r.next.firstReady)+' ('+(r.next.firstReady-opts.cutoff)+' min later) with '+r.next.spare+' extra starts and no slack.':'Request a later pickup or use pre-positioned stock.')}</p></div>
     <table class="omatrix"><thead><tr><th>Mill</th><th>Starts</th><th>Ready</th><th>Cost</th><th>On time</th></tr></thead><tbody>${r.trials.map(z=>`<tr class="${z===b?'opick':''}"><td>0${z.route}</td><td>${z.planned}</td><td>${clock(z.firstReady)}</td><td>$${z.variable}</td><td>${pct(z.probability)}</td></tr>`).join('')}</tbody></table>
     <p class="disclose">Clean finish and planned variable cost are shown before recovery. Odds include recovery when time allows. The requested pickup stays at ${clock(opts.cutoff)}. Changing it requires customer agreement.</p>`
   modal('AI planner · 8 options',body+action('apply',r.meets?'Use recommended plan':'Test best available plan')+link('odds','How the odds work'))
 }
 function guard(n){
   const outcome=inspectReading(n),phrase=outcome==='Pass'?'This characteristic passes. Verify the remaining inspection record before releasing the batch.':outcome==='Hold'?'Inside the drawing limits, but too close to the edge for the agreed rule. Preserve the reading and request a quality review or a more capable measurement.':'Outside drawing limits. Isolate the part, open a nonconformance and check which other pieces could be affected.'
   modal('Would you release it?',`<p>Try another reading for the 8 mm slot without changing the order. The buyer and inspector have agreed on a 0.02 mm guard band for this example.</p>${group('Trial reading in millimeters','guard',[[803,'8.03'],[809,'8.09'],[814,'8.14']],n)}
    <div class="ogauge"><div class="otrack"><div></div><i style="left:${50+(n-800)*2.5}%"></i></div><div class="omark"><span>7.90</span><span>8.10</span></div></div>
    ${rows([['Drawing limits','7.90 – 8.10 mm'],['Acceptance band','7.92 – 8.08 mm']])}
    <div class="oresult"><b class="${outcome==='Pass'?'oteal':outcome==='Hold'?'owarn':'odanger'}">${outcome} · ${(n/100).toFixed(2)} mm</b><p>${phrase}</p></div>`+action('close','Back to inspection','back'))
 }
 function validate(){
   const baseline=evaluate({...opts,spare:0}),q=plan.probability-baseline.probability
   return header('02 &nbsp;/&nbsp; Engineering review','Protect the order')+
    `<div class="oscore"><div><b class="${plan.probability<.95?'owarn':'oteal'}">${pct(plan.probability)}</b><small>On time</small></div><div><b>${clock(plan.firstReady)}</b><small>Clean run</small></div><div><b>$${plan.revenue-40-18*plan.planned}</b><small>Contribution</small></div></div>`+
    group('Extra blanks · $18 and 18 min each','spare',[[0,'None'],[1,'+1'],[2,'+2'],[3,'+3']],opts.spare)+
    group('Yield per piece','yield',[[95,'95%'],[97,'97%'],[99,'99%']],opts.yield)+
    group('Pickup deadline','cutoff',[[390,'14:30'],[420,'15:00'],[450,'15:30']],opts.cutoff)+
    `<p class="onote">${plan.firstReady>plan.cutoff?'The full lot misses pickup even if every piece passes. Reduce extras, switch mills or renegotiate pickup.':q>.0001?'The buffer raises the chance of meeting pickup from '+pct(baseline.probability)+' to '+pct(plan.probability)+'.':opts.spare?'The extra material adds cost without improving these odds.':'A replacement needs 48 min. '+(plan.recoveryStarts?'There’s room for recovery after inspection.':'There’s no time for recovery. Try an extra blank.')} <button data-order="odds">See math</button></p>`+
    button('optimize',icon('flow')+'Compare 8 plans · 95% goal '+icon('chev'),'opacket')+

    action('step-3',plan.firstReady>plan.cutoff?'Simulate late run':'Approve & simulate','play')+link('packet','Review work package','record')
 }
 function produce(){
   return header('03 &nbsp;/&nbsp; CNC 0'+plan.route+' &nbsp;/&nbsp; LOT AL-932','Production run')+
    `<div class="orun"><strong id="oclock"></strong><span>of ${clock(plan.ready)}</span><button data-order="play" aria-label="Pause production" id="orunplay"></button></div>
    <input id="oseek" aria-label="Order time" type="range" min="0" step="1" max="${plan.ready}" value="0">
    <div id="olist">${plan.stages.map((s,i)=>`<button data-order="seek-${i}"><i></i><span>${s.label}</span><small>${s.end-s.start} min</small></button>`).join('')}</div>`+
    action('step-4','Inspect the lot')+'<small class="ofoot">Compressed clock · Illustrative machine cycles</small>'
 }
 function inspect(){
   const f=plan.defect,r=plan.recovery,alt=evaluate({...opts,spare:opts.spare?0:1})
   const title=r?'Replacement checked':f?'Spare used':'Lot accepted'
   return header('04 &nbsp;/&nbsp; Inspection report',title)+toggle('defect','Inject a slot defect',f)+
    `<div class="ogauge"><div><button data-order="measurement">Slot · Piece 07 ${icon("help")}</button> <b class="${f?'odanger':'oteal'}">${plan.measured.toFixed(2)} mm</b></div><div class="otrack"><div></div><i style="left:${50+(plan.measured-8)*250}%"></i></div><div class="omark"><span>7.90</span><span>8.10</span></div></div>`+
    `<p class="onote">${r?'Piece 07 is held. Replacing and rechecking it adds 48 minutes.':f?'Piece 07 is held. A checked spare completes the shipment without another cycle.':'The slot is in tolerance. All twelve required pieces passed in this simulated run.'}</p>`+
    rows([['Accepted','12 of 12'],['Ready',clock(plan.ready)+' · <span class="'+(plan.onTime?'oteal':'odanger')+'">'+Math.abs(plan.margin)+' min '+(plan.onTime?'left':'late')+'</span>'],['Contribution','$'+plan.contribution]])+
    (f?button('swap',(plan.spare?'Without extras':'With one extra')+' → '+clock(alt.ready),'opacket','reset'):'')+
    action('record','View order record','record')+
    '<div class="oend">'+link('restart','Start over','reset')+link('factory','Explore factory','home')+'</div>'
 }
 function modal(title,body){
   
   playing=false;sync()
   oo.innerHTML=`<div role="dialog" aria-modal="true" aria-label="${title}" class="dialog odialog"><div class="spread"><span class="cap">FORGE &nbsp; / &nbsp; F-204 &nbsp; / &nbsp; SIMULATION</span><button class="ico" data-order="close" aria-label="Close">${icon('exit')}</button></div><h2>${title}</h2>${body}</div>`
   oo.hidden=false;oo.querySelector('button').focus()
 }
 function file(){
  modal('Design intake',rows([['Solid model','F-204-'+(wrong?'B':'C')+'.step'],['Drawing','F-204 · Rev C'],['Material','6061-T6 plate'],['Envelope','100 × 60 × 20 mm'],['Optical bore','Ø42.00 mm'],['Fasteners','4 × Ø6.60 mm'],['Slots','2 × 22 × 8 mm']])+
   `<p>${wrong?'Revision mismatch. Restore the matching file to release this job. The viewport still shows the requested C geometry.':'Model and drawing agree. Preview the hold FORGE would put on an older file before committing any capacity.'}</p>`+
   action(wrong?'fix':'conflict',wrong?'Restore revision C':'Test revision B')+'<p>This sample design is built into the demo. No customer data is uploaded.</p>')
 }
 function reason(){
  modal('How the planner decides',`<p>Start with the delivery promise. The order needs 12 accepted adapters in 6061-T6 by ${clock(opts.cutoff)}. The planner checks the model against the drawing, finds similar jobs, then tests possible routes against the approved process.</p>
    <h3>Which process fits?</h3>${rows([['Buy from stock','No matching catalog part'],['Print in metal','No qualified material route'],['Mill from plate','2 approved cells'],['Outside shop','No approved slot on file']])}
    <p>The shop can print a handling aid. Substituting a printed alloy for specified plate would require a new customer approval. A faster unqualified route stays blocked.</p>
    <h3>Who decides what</h3><p>A model reads requirements and proposes operations, workholding and inspection steps. The manufacturing software checks the geometry, program revision, capacity and cost. An engineer reviews the package before release. Local controllers execute approved instructions.</p>
    <h3>What improves on the next order</h3><p>Record estimated versus actual time, accepted dimensions and the engineer’s edits against each setup. Reuse only released combinations. Test model updates against prior failures before allowing them to propose new plans.</p>
    <p class="disclose">This is a deterministic simulation of the proposed AI workflow. It uses preloaded geometry and rules. There is no connected model, live plant or executable machine code.</p>`+action('close','Back to order','back'))
 }
 function odds(){
   modal('Odds of meeting pickup',rows([['Per-piece yield',opts.yield+'%'],['Planned starts',plan.planned],['Clean run ready',clock(plan.firstReady)],['Time left',plan.cutoff-plan.firstReady+' min'],['Additional tries',plan.recoveryStarts],['By pickup, first batch',pct(plan.firstPass)],['Including recovery',pct(plan.probability)]])+
   '<p>Sum the binomial probabilities of getting at least 12 good parts across all starts that fit. Each extra start takes 18 minutes. After inspection, a single recovery batch also needs 30 minutes for handling and recheck. The whole lot must clear the deadline.</p><p>For example, twelve independent starts at 97% yield give only a 69.4% chance that all twelve pass. A common fixture error could invalidate the independence assumption. These are planning estimates.</p><p>Contribution is $780 less $40 per lot and $18 per start, before payroll and fixed costs. During validation it covers the planned batch only.</p>')
 }
 function packet(record){
   const p=plan,steps=record?p.stages:evaluate({...opts,defect:false}).stages
   modal(record?'Order record':'Release package',
    rows([['Order','F-204 · Rev C · 12 pcs'],['Route','CNC 0'+p.route+' · J-17 · P-04'],['Material','6061-T6 · AL-932'],['Slot limits','7.90 – 8.10 mm'],['Acceptance band','7.92 – 8.08 mm'],['Starts',record?p.starts:p.planned],['Pickup',clock(p.cutoff)]])+
    (record?`<h3>Inspection &amp; disposition</h3>${rows([['Piece 07',p.measured.toFixed(2)+' mm · '+(p.defect?'hold':'pass')],['Accepted','12 pieces'],['Unused good parts',p.starts-12-Number(p.defect)],['Packed',clock(p.ready)],['Lot revenue','$'+p.revenue],['Variable cost','$'+p.variable],['Contribution','$'+p.contribution]])}<p>${p.defect?'Keep the rejected piece isolated. Record the outlier and review the setup before reuse.':'The release record links the reading to the material, fixture and program.'} A repeat order can reuse this plan after checking revisions, material and machine status again.</p>`:
    '<p>The planner selected an existing approved program for this repeat design. Confirm the material certificate, verify fixture and program IDs, prove the setup and hold the first piece for review before running the batch.</p>')+
    '<h3>Operation sequence</h3>'+rows(steps.map(s=>[s.label,clock(s.start)+' – '+clock(s.end)]))+
    '<p class="disclose">Simulation only. This record is a planning example and carries no production authorization.</p>'+
    action(record?'download':'step-3',record?'Save record as JSON':'Approve & simulate',record?'record':'play')+(record?link('capacity','Test four orders together','plan'):''))
 }
 function save(){
  const report={simulation:true,part:'F-204',revision:'C',quantity:12,mill:plan.route,fixture:'J-17',program:'P-04',stock:'6061-T6',heat:'AL-932',slotLimitsMM:[7.9,8.1],acceptanceBandMM:[7.92,8.08],samplePiece:7,slotMM:plan.measured,disposition:plan.defect?'isolate 07':'accept 07',ready:clock(plan.ready),deadline:clock(plan.cutoff),accepted:12,plan}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));a.download='FORGE-F204-C-simulation.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }


 function motion(key,d=0,dur=.98,force=false){
   if(state().flat||shot===key+d&&!force)return
   shot=key+d
   view(key,d,dur)
 }
 function sync(){
   const b=$('oPlay'),label=playing?'Pause':step===0?'Play guided order':step===4?'Replay guided order':'Continue'
   if(b){b.innerHTML=icon(playing?'pause':'play');b.title=label;b.setAttribute('aria-label',label)}
   const c=$('orunplay')
   if(c){c.innerHTML=icon(playing?'pause':'play');c.setAttribute('aria-label',playing?'Pause production':'Resume production')}
   const s=state()
   s.freeze=step===3&&!playing
   screen.classList.toggle('rest',s.freeze)
 }
 function showStage(force=false){
   let st=plan.stages[index],u=Math.min(1,age/spans[st.id]),t=st.start+(st.end-st.start)*u
   const s=state()
   s.demoPhase=st.id==='cut'?(u<.35?8.26*u/.35:u<.75?8.26+(u-.35)*5.98/.40:14.24+(u-.75)*7.74/.25):null
   s.id=st.spot;s.scan=(plan.defect||script)&&st.id==='qa'
   s.fail=plan.down&&(plan.route!==2||t<160)
   let d=st.id==='cut'?(u<.35?2:u<.75?4:2):st.id==='qa'?1:0
   motion(st.spot,d,.9/rate,force)
   $('oclock').textContent=clock(t)
   if(document.activeElement!==$('oseek')||playing)$('oseek').value=t
   $('oseek').style.setProperty('--elapsed',(100*t/plan.ready)+'%')
   if($('olist').dataset.at!==String(index)){
    $('olist').dataset.at=index
    if(s.flat)$('flatStage').innerHTML=schematic(step,plan,st)
    Array.from($('olist').children).forEach((b,i)=>{b.className=i===index?'ocurrent':i<index?'ofinished':''})
    const msg=st.id==='qa'&&(plan.defect||script)?'Piece 07 measures 8.14 mm. Isolate it and '+(plan.spare?'verify one spare to complete this lot.':'make a replacement on the approved mill.'):st.id==='delay'&&plan.route===2?'The primary mill needs a two-hour repair. The reserved lot waits for the cell to be cleared.':explanations[st.id]
    hud.innerHTML=`<div class="ocue"><span>${num(index+1)} / ${num(plan.stages.length)} &nbsp; · &nbsp; ${clock(st.start)} – ${clock(st.end)}</span><h2>${st.label}</h2><p>${msg}</p></div>`
   }
   $('ostep3').style.width=100*t/plan.ready+'%'
 }
 function redraw(keep=false){
   plan=evaluate(opts)
   const s=state()
   s.flat=flat||!!s.noGPU
   s.routePins=[];s.demoPhase=null;s.route=plan.route;s.id=step===4?'qa':step?'m'+plan.route:'';s.fail=step>0&&plan.down;s.flow=step>0&&step<4;s.scan=step===4&&opts.defect
   screen.dataset.step=step
   document.body.classList.toggle('cadview',!step)
   $('ordInk').style.display=step||!withDims?'none':''
   let prev=side.scrollTop
   side.innerHTML='<div class="osheet">'+[design,compare,validate,produce,inspect][step]()+'</div>'
   side.scrollTop=keep?prev:0
   bar.innerHTML=`<div class="otravel">${chapters.map((name,i)=>`<button data-order="step-${i}" class="${i===step?'olive':i<step?'odone':''}" ${i===step?'aria-current="step"':''}><span>${name}</span><i><b id="ostep${i}"></b></i></button>`).join('')}</div><div class="oplayback"><button data-order="speed" class="orate" title="Playback speed">${rate}×</button><button id="oPlay" data-order="play"></button></div>`
   if(!step){
     hud.innerHTML=`<div class="ocadcorner"><svg viewBox="0 0 70 78" aria-hidden="true"><path d="M12 65V13 M12 65l31-30M12 65l46 4" stroke="currentColor" fill="none"/><circle r="2.5" cx="12" cy="65" fill="currentColor"/><text x="8" y="10">Z</text><text x="46" y="35">Y</text><text x="60" y="73">X</text></svg><span>Drag to orbit &nbsp; · &nbsp; Scroll to zoom</span></div>`
     motion('adapter')
   }else if(step===1){
     hud.innerHTML=`<div class="oroutehud"><span>${opts.down?'CNC 02 &nbsp; / &nbsp; REPAIR':'FACTORY 01 &nbsp; / &nbsp; ROUTING'}</span><b>${opts.down&&plan.route===4?'Rerouted to ':''}CNC 0${plan.route} <em>→</em> ${clock(plan.firstReady)}</b></div>`
     if(!s.flat)hud.insertAdjacentHTML('beforeend',plan.choices.map(c=>`<button hidden class="omill${c.id===plan.route?' used':''}${!c.eligible?' disallowed':''}${c.status==='Repair'?' service':''}" data-mill="${c.id}" data-order="mill-${c.id}"><b>${num(c.id)}</b> ${c.eligible?c.status==='Repair'?'Repair':clock(c.firstReady):'Blocked'}</button>`).join(''))
     s.routePins=Array.from(hud.querySelectorAll('.omill'))
     motion('row')
   }else if(step===2){
     hud.innerHTML=`<div class="oroutehud"><span>PROGRAM P-04 &nbsp; / &nbsp; FIXTURE J-17</span><b>${plan.planned} starts <em>→</em> 12 required</b></div>`
     motion('m'+plan.route,2)
   }else if(step===3)showStage()
   else{
     hud.innerHTML=`<div class="oroutehud"><span>${plan.defect?'EXCEPTION &nbsp; / &nbsp; PIECE 07 HELD':'INSPECTION &nbsp; / &nbsp; PIECE 07'}</span><b>${plan.measured.toFixed(2)} mm <em>·</em> ${plan.defect?'Outside limits':'Pass'}</b></div>`
     motion('qa',1)
   }
   $('ordActions').innerHTML=(!step?`<button data-order="dims" aria-pressed="${withDims}" aria-label="Dimensions" title="Toggle dimensions">${icon('scan')}</button>`:'')+`<button data-order="reset" title="Reset camera" aria-label="Reset camera">${icon('reset')}</button>`
   paintFlat();sync()
 }
 function jump(n,run=false){
   if(wrong&&n!==0)return file()
   step=Math.max(0,Math.min(4,n));playing=run;age=0;index=0;seen=false
   if(!run)script=false
   redraw()
 }
 function play(){
   if(wrong)return file()
   if(playing){playing=false;sync();return}
   if(step===4){opts=values();script=true;jump(0,true);return}
   if(step===0&&age===0)script=JSON.stringify(opts)===JSON.stringify(values())
   playing=true;sync()
 }
 function tick(dt){
   if(!playing||!oo.hidden||document.hidden)return
   age+=dt*rate
   if(step===3){
    const st=plan.stages[index]
    if(age>=spans[st.id]){
     if(index===plan.stages.length-1){
       if(script)opts.defect=true
       jump(4);signal(875,.18);return
     }
     age-=spans[st.id];index++
    }
    showStage();return
   }
   if(script&&!seen&&step===1&&age>3.9){
     seen=true;opts.down=true;opts.route=4;redraw();signal(153,.23)
   }
   if(script&&!seen&&step===2&&age>4){
     seen=true;opts.spare=1;redraw();signal(720,.1)
   }
   const fraction=age/[5.5,9.5,9.5][step]
   $('ostep'+step).style.width=Math.min(100,fraction*100)+'%'
   if(fraction>=1)jump(step+1,true)
 }
 function change(key){
   const [cmd,v]=key.split('-'),n=Number(v)
   if(cmd==='close'){oo.hidden=true;return}
   if(cmd==='download')return save()
   if(cmd==='play')return play()
   if(cmd==='layout'){flat=!flat;shot='';redraw(true);return}
   if(cmd==='speed'){rate=rate===1?2:rate===2?4:1;bar.querySelector('.orate').textContent=rate+'×';return}
   if(cmd==='dims'){withDims=!withDims;$('ordInk').style.display=withDims?'':'none';$('ordActions').firstElementChild.setAttribute('aria-pressed',withDims);return}
   if(cmd==='reset'){if(!step)resetModel();else {shot='';if(step===3)showStage(true);else redraw(true)}return}
   oo.hidden=true
   script=false
   if(cmd==='file')return file()
   if(cmd==='reason')return reason()
   if(cmd==='odds')return odds()
   if(cmd==='optimize')return optimize()
   if(cmd==='apply'){const p=recommend(opts).best;opts.route=p.route;opts.spare=p.spare;return jump(2)}
   if(cmd==='measurement'||cmd==='guard')return guard(cmd==='guard'?n:Math.round(plan.measured*100))
   if(cmd==='packet'||cmd==='record')return packet(cmd==='record')
   if(cmd==='capacity'||cmd==='factory')return switchPage(cmd==='factory'?'home':'plan')
   if(cmd==='restart'){opts=values();wrong=false;withDims=true;rate=1;return jump(0)}
   if(cmd==='step'){if(n!==step)return jump(n,n===3);if(step===3){index=0;age=0;playing=true;showStage();sync()}return}
   if(cmd==='seek'){index=n;age=0;showStage();$('oseek').value=plan.stages[n].start;return}
   if(cmd==='conflict'||cmd==='fix'){wrong=cmd==='conflict';return jump(0)}
   if(cmd==='mill'){
     let c=plan.choices[n-1]
     if(!c.eligible){return modal('CNC 0'+n+' blocked','<p>'+c.reason+' The route must be qualified and released before this machine can be scheduled.</p>'+action('step-2','Keep CNC 0'+opts.route))}
     opts.route=n
   }
   if(cmd==='outage'){opts.down=!opts.down;opts.route=opts.down?4:2;signal(opts.down?150:740,.21);shot=''}
   if(['yield','spare','cutoff'].includes(cmd))opts[cmd]=n
   if(cmd==='defect'){opts.defect=!opts.defect;signal(opts.defect?154:775,.15)}
   if(cmd==='swap')opts.spare=opts.spare?0:1
   playing=false;age=0;redraw(true)
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-order]')
   if(b&&state().page==='order')change(b.dataset.order)
 })
 screen.addEventListener('input',e=>{
   if(e.target.id!=='oseek')return
   let n=+e.target.value
   playing=false;script=false
   index=plan.stages.findIndex(s=>s.end>n)
   if(index===-1)index=plan.stages.length-1
   let st=plan.stages[index]
   age=(n-st.start)/(st.end-st.start)*spans[st.id]
   showStage();sync()
 })
 function keyboard(e){
   if(e.code==='Space'&&!e.repeat&&!e.target.matches('button')){e.preventDefault();play()}
   if(['ArrowLeft','ArrowRight'].includes(e.code))jump(step+(e.code==='ArrowLeft'?-1:1))
 }
 return {tick,keyboard,enter(){shot='';redraw()},leave(){playing=false;script=false;state().freeze=false;state().flat=false;document.body.classList.remove('cadview')}}
}

