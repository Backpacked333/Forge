import {analyzeGeometry} from './geometric7.js';
import {planChecks,evaluateChecks,inspectionEvidence,inspectionFrame} from './checks7.js';
import {readExample} from './example7.js';
import {readCAD} from './cad-reader.js';
import {media,names,metals,at,mm,hall,duration,describeModel,buildJob,floorPart,campus,val} from './route6.js';
import {formInfo} from './form-model.js';
import {icon} from './icons.js';

const examples=[['BM-110.step','Bearing mount','al'],['LP-240.stl','Mounting plate','ss'],['AX-76.stl','Impeller','pa'],['RX-5.step','Gearbox housing','al']];
const phases=['intake','read','plan','source','reserve','program','load','make','move','inspect','pack','ship'];
const timeline=[0,12,8,8,9,10,6,17,6,9,7,10];
const chapters=[['Design',0],['Analysis',1],['Route',2],['Supply',3],['Capacity',4],['Program',5],['Floor',6],['Inspect',9],['Ship',10]];
const sum=n=>timeline.slice(0,n).reduce((x,y)=>x+y,0);
let full=sum(12);
const el=n=>document.getElementById(n);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const txt=(id,s)=>{let n=el(id);if(n&&n.textContent!==String(s))n.textContent=s};
const pct=x=>Math.round(x*100)+'%';
const sec=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const art={
 upload:'M12 16V3m-5 5 5-5 5 5M3 14v4a2 2 0 002 2h10a2 2 0 002-2v-4',
 doc:'M5 3h9l5 5v13H5zM14 3v5h5M8 12h8M8 16h6',
 download:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',
 chip:'M5 5h14v14H5zM9 9h6v6H9zM8 2v3m8-3v3M8 19v3m8-3v3M2 8h3m-3 8h3m14-8h3m-3 8h3',
 report:'M4 5h16v14H4zM8 9h1m3 0h4m-8 5h1m3 0h4',
 swap:'M4 7h13l-3-3m6 13H7l3 3'
};
const glyph=k=>art[k]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${art[k]}"/></svg>`:icon(k);
const button=(k,text,ic='',cls='',attr='')=>`<button data-px="${k}" class="${cls}" ${attr}>${ic?glyph(ic):''}${text}</button>`;
const small=(k,s,ic)=>button(k,'',ic,'pxCircle',`title="${s}" aria-label="${s}"`);
const rows=a=>`<div class="pxRows">${a.map(([s,v,c=''])=>`<div><span>${s}</span><b class="${c}">${v}</b></div>`).join('')}</div>`;
const choices=(k,list,sel)=>`<div class="pxChoice">${list.map(([v,n])=>button(k+'.'+v,n,'','',`aria-pressed="${v===sel}"`)).join('')}</div>`;
const para=(a,b)=>`<h3>${a}</h3><p>${b}</p>`;
const active=()=>document.body.classList.contains('single');
const bar=(title,v)=>`<div class="pxRate"><span>${title}</span><div><b style="width:${pct(v)}"></b></div><em>${pct(v)}</em></div>`;
const titles={plate:'Flat profile',complex:'Complex surface',round:'Rotary form',block:'Prismatic body'};
const amount=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const upTitle=['Import CAD','Read geometry','Compare routes','Source material','Schedule cell','Instructions','Go to floor','Make part','Transfer','Inspect','Pack','Dispatch'];

export function consoleUI({world,reset,fade,batch,chime,floor,overnight}){

 const ui=el('px'),dlg=el('pxDialog');
 let serial=0,dirty=true,mode='';
 let S={phase:'intake',step:0,p:0,t:0,speed:1,playing:false,job:null,wire:false,map:null,dims:[],example:0},
 cfg={metal:'al',shortage:false,offline:-1},job,model;
 ui.innerHTML=`<div id="pxPoints"></div>
 <div id="pxHead"><span id="pxID"></span>${small('wire','Toggle hidden edges','cube')}${small('reset','Reset camera','reset')}${small('about','About this simulation','info')}</div>
 <div id="pxSide"></div>
 <div id="pxCaption"></div><div id="pxHint" hidden role="alert"></div>
 <div id="pxBottom"><div id="pxRail">
 ${small('prev','Previous step','prev')}<button id="pxPlay" data-px="play"></button>${small('next','Next step','next')}
 <span id="pxTime"></span><input type="range" min="0" max="10000" value="0" step="1" aria-label="Part journey" id="pxRange">
 ${button('speed','1×','','','id="pxSpeed" aria-label="Journey speed"')}
 ${button('flow','Job record','report','pxRecord')}</div>
 <div id="pxTabs">${chapters.map(([s,i])=>button('step.'+i,s)).join('')}</div></div>
 <input id="pxFile" type="file" hidden accept=".step,.stp,.stl,.obj">
 <div id="pxDrop" hidden>${glyph('upload')}Drop your CAD file</div><div id="pxWait" hidden><div id="pxLoading"><div class="pxEyebrow">FORGE · Local CAD reader</div><strong></strong><div><i></i></div><span></span></div></div>`;
 const file=el('pxFile'),range=el('pxRange');
 const main=(k,s,ic='play')=>button(k,s,ic,'pxMain');
 function updateFile(progress,name){
   let v=el('pxLoading');el('pxWait').hidden=false;
   v.querySelector('strong').textContent=name;v.querySelector('i').style.width=pct(progress);
   v.querySelector('span').textContent=(progress<.11?'Reading file':progress<.66?'Building the surface mesh':progress<.86?'Checking continuity':'Measuring the part')+' · '+pct(progress)
 }
 async function load(source=0,metal){
   const id=++serial,bundled=source==='RX-5-base.step',local=typeof source!=='number'&&!bundled,name=bundled?source:local?source.name:examples[source][0];
   el('pxHint').hidden=true;S.playing=false;
   updateFile(.02,name);
   try{
      let f=source,data;
      const progress=v=>{if(id===serial)updateFile(.04+.88*v,name)};
      if(local)data=await readCAD(f,progress);
      else{
        const pack=await readExample(name,progress,()=>id===serial);
        if(!pack)return;
        f=pack.file;data=pack.data;
      }
      if(id!==serial){data.geometry.dispose();return}
      let digest=crypto.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))).map(q=>q.toString(16).padStart(2,'0')).join(''):'';
      if(id!==serial){data.geometry.dispose();return}
      const fresh=describeModel({...data,digest,bytes:f.size,evidence:analyzeGeometry(data)});
      const options={metal:metal||local||bundled?metal||'al':examples[source][2],shortage:false,offline:-1};
      const result=buildJob(fresh,options);
      model?.geometry.dispose();model=fresh;cfg=options;S.example=local||bundled?-1:source;
      job=S.job=result;S.booked=false;selectCheck(-1);S.wire=false;S.miss=false;S.rechecked=false;S.cuts=null;
      step(0,false);updateFile(1,name);
   }catch(err){
      if(id!==serial)return;
      txt('pxHint',err.message||'Unable to open CAD. Try exporting a single solid.');el('pxHint').hidden=false;
      if(!model&&source===0){return load(1)}
      dirty=true
   }finally{if(id===serial)el('pxWait').hidden=true}
 }
 function enter(f,keep=false,metal){
    if(f)load(f,metal);
    else if(job&&keep){dirty=true;reset()}
    else if(!job&&el('pxWait').hidden)load(0);
    else if(job)step(0,false);
    return S
 }
 function change(patch){
    cfg={...cfg,...patch};job=S.job=buildJob(model,cfg);S.booked=false;selectCheck(S.chosen);S.p=0;S.miss=false;S.rechecked=false;S.cuts=null;
    dirty=true;reset();
 }
 function step(i,run=true){
    if(!job)return;
    if(job.hold&&i>2){i=2;run=false}
    if((S.miss||S.step===9&&!S.qc.approved)&&i>9){if(S.step===9)return;i=9}
    i=Math.max(0,Math.min(i,phases.length-1));
    if(i!==S.step&&[1,4,5,6,11].includes(i))fade();
    if(i>=4&&!job.hold)S.booked=true;
    S.feature=0;S.manual=false;S.step=i;S.phase=phases[i];S.p=0;S.playing=run&&i!==0;S.wire=false;S.map=null;S.dims=[];syncQC();dirty=true;reset()
 }
 function setProgress(r){
    if((S.miss||S.step===9&&!S.qc.approved)&&r*full>=sum(10))return;
    const elapsed=r*full;
    let i=1;
    while(i<11&&sum(i+1)<=elapsed)i++;
    if(i!==S.step)step(i,false);
    S.playing=false;S.p=i===S.step?(elapsed-sum(i))/timeline[i]:1;syncQC()
 }
 function clock(){
   const w=job.winner,p=S.p,f=w.make,g=w.qc,r=w.ops.at(-1);
   let m=0;
   if(S.step===6)m=f.start*p;
   if(S.step===7)m=f.start+(f.end-f.start)*p;
   if(S.step===8)m=f.end+(g.start-f.end)*p;
   if(S.step===9)m=g.start+(g.end-g.start)*p;
   if(S.step===10)m=g.end+(r.end-g.end)*p;
   if(S.step>10)m=w.end;
   return Math.floor(m)
 }
 function tick(dt){
    if(dlg.open||!el('pxWait').hidden||!job)return;
    if(S.step===1&&!S.manual&&S.p>=.32){
      const next=Math.min(Math.floor((S.p-.32)*4.42),model.evidence.features.length-1);
      if(next>=0&&S.feature!==next){S.feature=next;dirty=true}
    }
    S.t+=dt*(S.playing?S.speed:S.step===0?.7:0);
    if(!S.playing)return;
    S.p=Math.min(1,S.p+dt*S.speed/timeline[S.step]);
    if(S.step===9)syncQC();
    if(S.p>=1){
       if(S.step===11||S.step===9&&S.miss||S.step===2&&job.hold){S.playing=false;dirty=true}
       else step(S.step+1,true)
    }
 }
 function fileName(){return esc(model.name)}
 function partSummary(){
   let title=S.example<0?'Loaded file':examples[S.example][1];
   return `<div class="pxFile">${glyph('doc')}<div><strong>${fileName()}</strong><small>${title} · ${amount(model.bytes)}</small></div>${S.example<0?button('upload','Replace','swap','pxReplace'):`<a href="assets/examples/${examples[S.example][0]}" download title="Download example CAD" aria-label="Download example CAD">${glyph('download')}</a>`}</div>`
 }
 function design(){
    return `<div class="pxEyebrow">Single part · Simulation</div>
      <h2>From CAD to part</h2>
      <p>Choose a file and material. Select a bore during analysis to carry it through machining and inspection.</p>
      <button class="pxUpload" data-px="upload">${glyph('upload')}<span>Upload CAD<small>STEP, STL or OBJ · 16 MB · Local only</small></span></button>
      ${model?`<div class="pxSub">Example files</div>
      ${choices('sample',examples.map(([f,s],i)=>[i,['Mount','Plate','Impeller','RX-5'][i]]),S.example)}
      ${partSummary()}
      <div class="pxSub">${model.format==='STEP'?'Material':'Material · Mesh units assumed mm'}</div>
      ${choices('metal',[['al','6061-T6'],['ss','316L'],['pa','PA12']],cfg.metal)}
      <div class="pxActions">${main('run',job.hold?'Review file':'Run this part')}${button('overnight','Make a batch overnight','','pxSoft')}</div><div class="pxActions">${button('gearbox','Gearbox order','','pxLink')}${button('batch','Bulk order','','pxLink')}</div>`:''}`
 }


 function readout(){
    const n=S.step, f=model.form,ft=f.features,method=job.method,stock=job.supply,w=job.winner,a=job.routes[0],nylon=method==='polymer',add=nylon||method==='metal',laser=method==='laser';
    let tag=job.id,title='',body='',facts='',action=button('record','See decisions','report','pxSoft'),side='';
    const sub=main('next',upTitle[n+1]||'Repeat','next');
    if(n===1&&S.p<.32){
       tag='CAD intake · Local simulation';title='Create the work order';
       body='FORGE links the original file, its geometry and your material choice to one job. That ID stays with the part through inspection and shipping.';
       facts=rows([['File',fileName()],['File size',amount(model.bytes)],['Material',media[job.metal]],['Geometry ID',model.baseID,'ok']])+
         '<div class="pxRead"><i id="pxReadBar"></i></div>';
       side=main('analyze','Analyze shape','chip');
       action=button('record','File record','doc','pxSoft')
    }else if(n===1){
       const ev=model.evidence,active=ev.features[S.feature];
       tag='FORGE AI · '+f.label;title=active?.label||'Review the mesh';
       body=active?.detail||ev.recommendation;
       facts=ev.features.length?`<div class="pxFeatures">${ev.features.map((item,i)=>button('feature.'+i,'<span>'+item.label+'</span><b>'+item.axis+'</b>','','','aria-pressed="'+(i===S.feature)+'"')).join('')}</div>`:rows([['Envelope',mm(model.dims)],['Connected shells',model.solids],['Surface',model.closed?'Closed':'Open']]);
       action=button('record','Access study','chip','pxSoft')
    }else if(n===2){
       tag='Process selection · '+metals[cfg.metal];title=job.hold?'Needs review':names[a.method];const alt=job.routes.find(r=>r!==a&&!r.limits);
       const explanation=a.provisional?'No qualified route covers this shape. Include '+duration(a.penalty)+' for access review before fabrication.':
         alt?.provisional?names[alt.method]+' needs access review. '+pct(ft.hidden)+' of top-view rays overlap.':
         alt?duration(alt.eta-a.eta)+' ahead of '+names[alt.method]+' after queues and transfers.':
         a.method==='cnc'?model.evidence.recommendation:a.reason;
       body=job.hold?esc(job.hold):S.example===3&&cfg.metal==='al'?'This one-off starts from billet and joins the campus queue. The gearbox order uses a dedicated line with qualified blanks.':explanation;
       facts=`<div class="pxSub">Simulated time to dispatch</div><div class="pxOptions">${job.routes.map(q=>`<div class="${q===a&&!job.hold?'picked':''}"><span>${names[q.method]}</span><b>${q.limits?'Excluded':(q.provisional?'Review · ':q===a&&!job.hold?'Selected · ':'')+duration(q.eta??q.score)}</b></div>`).join('')}</div>`;
       if(job.hold)side=main('new','Edit order','cube')
    }else if(n===3){
       tag='Material sourcing';title=stock.initial?'Reserve from stock':'Order material';
       body=stock.initial?`The ${media[cfg.metal]} inventory has a compatible ${stock.form.toLowerCase()}. Reserve it against this revision.`:`${stock.match?'The matched lot is unavailable.':'No local stock matches the order.'} Wait for a verified delivery before loading the cell.`;
       facts=rows([[stock.form,stock.stockLabel],['Material ready',duration(stock.ready)],['Part mass',stock.grams!=null?val(stock.grams)+' g':'Unknown']]);
       side=button('short',cfg.shortage?'Reset supply':stock.match?'Hold stock':'Delay delivery','swap','pxLink');
       action=button('record','Supply plan','report','pxSoft')
    }else if(n===4){
       tag='Capacity allocation';title=hall(w.h)+' wins the slot';
       body=cfg.offline>=0?`${hall(cfg.offline)} is offline. Move the work to ${w.make.id} and reserve a new inspection slot. Dispatch shifts by ${duration(w.end-job.bids[0].end)}.`:`FORGE checks the queue at every eligible hall. ${w.make.id} can start at ${duration(w.make.start)} and has a route to inspection.`;
       facts=rows([['Cell',w.make.id],['Inspection',w.qc.id],['Ready to dispatch',duration(w.end),'ok']]);
       side=button('offline',cfg.offline<0?'Disable '+hall(w.h):'Restore '+hall(cfg.offline),'swap','pxLink');
       action=button('record','All bids','layers','pxSoft')
    }else if(n===5){
       tag='Instruction preview';title=add?'Slice the build':laser?'Order the contours':'Plan the setup';
       body=add?'Generate sections from the actual mesh. Check thin areas and powder escape before authorizing the build.':laser?'Locate the interior profiles first. Leave the outer edge attached until the final cut to keep the sheet registered.':S.target.featureIndex<0?`Check the locating face, then finish to ${labelCheck()}. Send the first article to ${w.qc.id}.`:`Locate from the ${S.target.axis} approach. Keep the ${S.target.measure} accessible in the fixture. Send ${S.target.count} × ${labelCheck()} to ${w.qc.id} for verification.`;
       facts=rows([['Build station',w.make.id],[add?'Build layers':laser?'Contour loops':'Roughing passes','<span id="pxPlanned"></span>','ok'],['Fixture',add?'Build plate':laser?'Sheet clamps':'Opposed jaws'],['Transfer legs',w.legs.length]]);
       action=button('record','Job packet','doc','pxSoft')
    }else if(n===6){
       tag=w.ops[0].id+' · Handling';title='Bind the material';
       body=`The carrier links ${stock.code} to ${job.id}. ${add?'The build plate enters the powder cell.':'The stock goes to the reserved machine.'} A wrong lot would stop the handoff.`;
       facts=rows([['Next station',w.make.id],['Carrier','TR-'+job.id.slice(-4)],['Material',metals[cfg.metal]]])
    }else if(n===7){
       tag=w.make.id+' · Manufacturing';title=names[method];
       body=add?'Watch the uploaded cross-sections build up in layers. The geometry above the active layer is still unbuilt.':laser?'The beam traces contour loops from this model. The surrounding sheet separates to reveal the part.':'The cutter removes stock around the part. The last passes reveal the contours and openings from the uploaded model.';
       facts=rows([['Source',fileName()],['Machine time',duration(a.time)],[add?'Visual layer':'Progress','<span id="pxCut"></span>','ok']])
    }else if(n===8){
       tag='Material handling';title='Carry the record';
       body=`The part and its work order travel together. ${add?'The route includes finishing and powder removal before inspection.':'The scheduler reserves the rail and a receiving slot so this pallet has a destination when it leaves the cell.'}`;
       facts=rows([['From',w.make.id],['To',w.qc.id],['Handoff window',duration(w.qc.start-w.make.end)]])
    }else if(n===9){
       const q=S.qc,l=q.log,d=S.target,mm3=v=>v.toFixed(3)+' mm';
       tag=w.qc.id+' · Quality simulation';title=q.stage;
       const descriptions={
         'Optical scan':'Sweep the CAD surface and compare '+results().count+' simulated readings with the model. The highlighted span marks the first '+d.measure+'.',
         'Out of tolerance':'The reading exceeds '+mm3(d.target+d.tolerance)+'. Lock packing. Is the part wrong or is the scanner biased?',
         'Check reference':'Move the reference scale into the beam. Its two marks must read 50.000 ±0.010 mm apart.',
         'Recalibrate':'The scale also reads high. Invalidate the first scan, clean the optics and run the simulated calibration routine.',
         'Gauge in range':'The reference passes. Keep the part on hold. Confirm the gauge a second time before repeating the measurement.',
         'Verify reference':l.verification?'Verification is complete. Retract the scale before checking the part.':'Scan the scale again. Only a reading from 49.990 to 50.010 mm allows a fresh part scan.',
         'Repeat scan':'Compare the same '+d.measure+' with the original limits. A passing reference alone cannot release a part.',
         'Released':q.gotRepeat?'The reference and the repeat scan both pass. Store both readings with this revision and unlock packing.':'All '+results().count+' simulated checks pass. The work order can move to packing.',
         'Quarantine':q.gotRepeat?'Two checks of the reference pass. The part still exceeds '+mm3(d.target+d.tolerance)+'. Isolate the lot for engineering review. Packing stays locked.':'The verification failed. Isolate the gauge and hold all affected parts.'
       };
       body=descriptions[q.stage];
       const details=[[d.name,d.target+' ±'+d.tolerance+' mm'],['First reading',l.first===null?'Scanning…':mm3(l.first),l.first!==null&&!S.evidence.first.pass?'warn':'']];
       if(l.reference)details.push(['Reference',mm3(l.reference.value),l.reference.pass?'ok':'warn']);
       if(l.verification)details.push(['Verification',mm3(l.verification.value),l.verification.pass?'ok':'warn']);
       if(l.repeat!==null)details.push(['Repeat',mm3(l.repeat),q.approved?'ok':'warn']);
       facts=rows(details)+'<div class="pxSub">Start a new simulation</div>'+choices('trial',[['normal','Normal'],['drift','Gauge error'],['defect','Part defect']],S.fault);
       action=button('record','Quality record','report','pxSoft');
       side=q.approved?main('next','Pack','next'):button('replayQC','Replay inspection','reset','pxLink')
    }else if(n===10){
       tag=w.ops.at(-1).id+' · Fulfillment';title='Seal the case';
       body='The shipping label carries the same job ID assigned to the file. Packing can proceed only after the first article clears inspection.';
       facts=rows([['Case',job.id],['Source',fileName()],['Disposition','Released','ok']]);
       action=button('record','Build record','report','pxSoft')
    }else if(n===11){
       tag='Outbound logistics';title='At the dock';
       body=`One ${media[job.metal]} part, from ${fileName()} to a sealed shipment. The record connects the original geometry to the material, machines, transfers and inspection.`;
       facts=rows([['Job',job.id],['Time to release',duration(w.end)],['Shipment','<span id="pxShip">Loading</span>','ok']]);
       side=main('new','New part','plus');action=button('record','Build record','report','pxSoft')
    }
    return `<div class="pxEyebrow">${tag}</div><h2 id="pxTitle">${title}</h2><p>${body}</p>${facts}<div class="pxActions">${side||sub}${action}</div>${n>=4&&!job.hold?`<div class="pxActions">${button('floor','Follow it on the production floor','cube','pxLink')}</div>`:''}`
 }


 function selectCheck(which){
   S.chosen=which;
   S.plan=planChecks(model,job.method,which);
   S.good=evaluateChecks(S.plan,false);
   S.bad=evaluateChecks(S.plan,true);
   S.target=S.good.check;
   scenario('normal')
 }
 function scenario(kind){
   S.fault=kind;S.evidence=inspectionEvidence(S.good,S.bad,kind);
   timeline[9]=kind==='normal'?9:26;
   full=sum(12);syncQC()
 }
 function syncQC(){
   const q=inspectionFrame(S.evidence,S.step>9?1:S.step===9?S.p:0);
   if(q.stage!==S.qc?.stage||q.log.verification!==S.qc?.log.verification)dirty=true;
   S.qc=q;S.miss=S.fault!=='normal'&&!q.approved;
   S.rechecked=q.approved&&q.gotRepeat
 }
 function results(){return S.qc.result}
 function measure(){return results().check.readings[0].value}
 function labelCheck(q=S.target){return q.name+' '+q.target+' ±'+q.tolerance+' mm'}
 function checkDetails(){
   const available=S.qc.gotFirst;
   return '<h3>Inspection targets</h3><p>Each shoulder, bore or groove group in the measured feature list adds a proposed check. Limits are example values by process. All readings are synthetic. The animation shows the optical station. Internal dimensions may require separate gauges.</p>'+
     results().rows.map(r=>'<div class="pxReason"><strong>'+r.count+' × '+labelCheck(r)+'</strong><em>'+(available?(r.pass?'Pass':'Hold'):'Pending')+'</em><p>'+r.axis+' · '+r.measure+(available?' · '+r.readings.slice(0,24).map(x=>x.value.toFixed(3)).join(', ')+(r.count>24?' …':'')+' mm':'')+'</p></div>').join('')
 }
 function historyQC(){
   const l=S.qc.log,items=[];
   if(l.first!==null)items.push(['First reading',l.first.toFixed(3)+' mm',S.evidence.first.pass?'ok':'warn']);
   if(l.reference)items.push(['Scale · 50 ±0.010 mm',l.reference.value.toFixed(3)+' mm',l.reference.pass?'ok':'warn']);
   if(l.recalibrated)items.push(['Calibration','Simulated reset']);
   if(l.verification)items.push(['Scale recheck',l.verification.value.toFixed(3)+' mm',l.verification.pass?'ok':'warn']);
   if(l.repeat!==null)items.push(['Part recheck',l.repeat.toFixed(3)+' mm',S.qc.approved?'ok':'warn']);
   return items.length?'<h3>Measurement history</h3>'+rows(items):''
 }
 function disposition(){
    return job.hold?'Engineering review':S.qc.held?'Quarantined':S.miss?'Quality hold':!S.qc.approved?'Pending':S.rechecked?'Passed after gauge check':'Passed'
 }
 function record(){
    const w=job.winner;
    return {scope:'Concept simulation, not a manufacturing release',job:job.id,
      design:{filename:model.name,sourceSHA256:model.digest,format:model.format,revision:model.baseID,units:'mm',dimensions:model.dims,area_mm2:model.area,volume_mm3:model.volume,triangles:model.faces,closed:model.closed,shells:model.solids},
      geometryEvidence:model.evidence,classifier:model.form,sourceOfTraining:'Synthetic parts',material:media[job.metal],quantity:1,review:job.notes,hold:job.hold||null,processCandidates:job.routes,
      selected:job.hold?null:job.method,supply:job.hold?null:job.supply,offline:cfg.offline<0?null:hall(cfg.offline),candidateReservations:job.hold?[]:job.bids,modelTimeUnit:'minute',selectedHall:job.hold?null:hall(w.h),
      progress:S.phase,modelMinute:clock(),illustrativeToolpath:S.cuts||null,
      inspection:{axis:S.target.axis,measure:S.target.measure,nominal:S.target.target,tolerance:S.target.tolerance,checks:S.qc.gotFirst?results().rows:S.plan.checks,reading:S.qc.gotFirst?measure():null,disposition:disposition(),evidence:S.qc.log,approved:S.qc.approved&&!job.hold},shipped:S.step===11&&S.p>=.65}
 }
 function download(){
    let a=document.createElement('a'),blob=new Blob([JSON.stringify(record(),null,2)],{type:'application/json'});
    a.href=URL.createObjectURL(blob);a.download=job.id+'-simulation.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 
 function summary(){
    const w=job.winner,stock=job.supply;
    const build=w.make.end-w.make.start,run=w.ops.reduce((n,o)=>n+o.end-o.start,0);
    const transit=w.legs.reduce((n,l)=>n+l.end-l.start,0),wait=w.end-run-transit-stock.ready;
    const parts=[['Material',stock.ready,'#91a3b6'],...(job.routes[0].penalty?[[ 'Access review',job.routes[0].penalty,'#dd847c' ]]:[]),['Queues',wait-job.routes[0].penalty,'#ddac69'],['Rail',transit,'#77b0ff'],['Making',build,'#38dfbe'],['Other cells',run-build,'#a89bf5']];
    const next=job.bids.find(r=>r!==w&&r.h!==cfg.offline);
    const done=S.step===11&&S.p>=.65;
    const steps=[
      ['Design',`${fileName()} · ${media[job.metal]}`],
      ['Geometry',`${model.form.label} · ${mm(model.dims)}`],
      ['Process',job.hold||`${names[job.method]} · ${job.routes.filter(r=>r.limits).length} routes excluded`],
      ['Supply',`${stock.code} · ${stock.stockLabel}`],
      ['Schedule',`${w.make.id} · ${duration(next.end-w.end)} ahead of ${hall(next.h)}`],
      ['Program',job.notes[0]||'Verify fixtures and motion.'],
      ['Load',`${w.ops[0].id} · Carrier TR-${job.id.slice(-4)}`],
      ['Make',`${w.make.id} · ${duration(build)} in the cell`],
      ['Transfer',w.ops.length>4?'Route through '+w.ops[2].id+' for finishing.':'Reserve the rail to '+w.qc.id+'.'],
      ['Inspect',`${disposition()} · ${labelCheck()}`],
      ['Pack',`${w.ops.at(-1).id} · Release after inspection`],
      ['Dispatch',done?'Shipped · '+job.id:S.miss?'Release blocked':'Planned at T + '+duration(w.end)]
    ];
    return `<h2>Follow the work order</h2><p>${job.hold?'Production is on hold. Review the geometry and process checks.':S.miss?'Packing is locked. Review the simulated measurements and reference checks in Quality.':'Each step passes its result to the next. Select a step to see it happen.'}</p>`+
      (!job.hold?`<div class="pxAllocation">${parts.map(([k,n,c])=>`<i style="width:${100*n/w.end}%;background:${c}"></i>`).join('')}</div><div class="pxKey">${parts.map(([k,n,c])=>`<div><i style="background:${c}"></i>${k} <b>${duration(n)}</b></div>`).join('')}</div>`:'')+
      `<div class="pxStages">${steps.map(([label,value],i)=>{
 const blocked=job.hold&&i>2||S.miss&&i>9;
 let status=blocked?'Locked':i<S.step||done?'Done':i===S.step?'Here':'';
 if(job.hold&&i===2||S.miss&&i===9)status='Hold';
 return `<button data-px="step.${i}" class="st${status}" ${blocked?'disabled':''}><i>${String(i+1).padStart(2,'0')}</i><span><strong>${label}</strong><small>${blocked?'Awaiting review':value}</small></span><em>${status||'↗'}</em></button>`;
} ).join('')}</div>`+
(job.hold?'':para('Where the time goes',`The part spends ${duration(build)} in ${w.make.id}. Material, queues, travel and other operations add ${duration(w.end-build)}. The model estimates ${duration(w.end)} to release. Gauge troubleshooting and freight are outside this estimate.`))
 }
 function detail(tab){
   if(tab==='flow')return summary();
   const w=job.winner,stock=job.supply,ft=model.form.features,early=job.hold;
   if(tab==='geometry')return `<h2>${fileName()}</h2><p>One revision follows the part through the factory. Uploads stay in this browser tab. STEP units come from the file. STL and OBJ dimensions are interpreted as millimeters.</p>`+
    rows([['Geometry ID',model.baseID],['Size',mm(model.dims)],['Surface area',val(model.area)+' mm²'],['Volume',model.volume?val(model.volume/1000)+' cm³':'Unverified'],['Connected shells',model.solids],['Openings seen from above',ft.throughHoles],['Rays with hidden surfaces',pct(ft.hidden)]])+
    para('Approach and access',model.evidence.recommendation)+
    rows(model.evidence.axes.map(a=>[a.axis+' view',a.sampled?pct(a.visible)+' visible · '+pct(a.hidden)+' overlap':'Unresolved']))+
    '<p>Visibility estimates the share of total surface area seen from each side. Overlap counts rays crossing more than two surfaces. This screen ignores tool radius, holders and fixtures. Fine details may be missed.</p>'+
    '<h3>Inspect a feature</h3><div class="pxFeatures">'+model.evidence.features.map((f,i)=>button('feature.'+i,'<span>'+f.label+'</span><b>'+f.axis+'</b>')).join('')+'</div>'+
    '<p>Circle fits use complete axis-aligned walls. Depth refers to straight wall length, excluding edge breaks. Coplanar area can include disconnected patches.</p>'+
    para('What the AI recognizes',`A small neural network learned four families from ${val(formInfo.trainCount)} synthetic meshes. It uses geometry such as proportions, surface directions and rotational symmetry. The scores describe shape similarity. They do not measure manufacturability.`)+
    Object.entries(model.form.scores).sort((x,y)=>y[1]-x[1]).map(([k,v])=>bar(titles[k],v)).join('')+
    para('Where human input matters','The customer specifies material, tolerances, datums and intended use. For this single-part simulation the material is selected on the design screen. Through-openings and hidden surfaces are estimates from a 96 × 96 projection. Small features can be missed.')+
    (model.digest?`<h3>Original file · SHA-256</h3><code>${model.digest}</code>`:'')
   if(tab==='route')return `<h2>Choose a process</h2><p>${early||`For ${media[job.metal]}, the planner screens available processes against the envelope, shape and material. It compares the simulated time to dispatch across eligible routes, including material, queues, processing, transfers, inspection and packing. A provisional route needs review and yields to a qualified option.`}</p>`+
    job.routes.map((r,i)=>`<div class="pxReason"><strong>${names[r.method]}</strong><em>${r.limits?'Excluded':r.provisional?'Access review':i===0&&!early?'Selected':'Candidate'}</em><p>${r.limits||r.reason}</p>${!r.limits?`<small>Supply ${duration(r.stock.ready)} · Build ${duration(r.time)}${r.penalty?' · Review '+duration(r.penalty):''} · Release ${duration(r.eta??r.score)}</small>`:''}</div>`).join('')+
    para('Qualification before release',job.notes.join(' ')+' Check the drawing, part orientation, stock certificate and approved equipment list. This estimate assumes a single part and uses scenario rates.')
   if(early)return `<h2>Engineering review</h2><p>${early}</p><p>No production slots or shipping release issued. Check units, export one closed solid, or select another material.</p>`;
   if(tab==='stock')return '<h2>Source the material</h2><p>The planner compares the part envelope with the stock library. It reserves the smallest compatible blank found within the modeled waste allowance, a sheet at the requested thickness or a powder lot.</p>'+
      rows([['Material',media[job.metal]],['Record',stock.code],['Requirement',stock.stockLabel],['Status',stock.initial?'In inventory':'Order required'],['Release time',duration(stock.ready)],['Mass estimate',stock.grams==null?'Unknown':val(stock.grams)+' g'],...(stock.utilization!=null?[['Volume retained',pct(stock.utilization)]]:[])])+
      para('Incoming checks','Match lot identity, grade and incoming dimensions to the order. Missing evidence keeps the material on hold. No supplier is contacted.')+
      para('Change the assumption',`The simulation uses ${stock.match?'four minutes for qualified stock':'a two-hour delivery for unstocked material'} and a four-hour lead time under disruption. Try a supply hold to recalculate the route.`)+button('short',cfg.shortage?'Reset supply':'Delay supply','swap','pxSoft')
   if(tab==='calendar'){
     let max=Math.max(...job.bids.map(o=>o.end));
     return '<h2>Compare nine halls</h2><p>The scheduler inserts this part around existing orders. It checks the station calendar and the rail reservations for each handoff. Earliest dispatch wins. A tie favors less waiting.</p>'+
     job.bids.map(o=>`<div class="pxRate ${o===w?'won':''}"><span>${o.make.id}</span><div><b style="width:${pct(o.end/max)}"></b></div><em>${cfg.offline===o.h?'Closed':duration(o.end)}</em></div>`).join('')+
     para('Reserved operations',`Elapsed time from order release. This part waits ${duration(w.wait)} for machines across the selected route.`)+
     rows(w.ops.map(o=>[o.id+' · '+(({stock:'Stock',inspect:'Scan',ship:'Pack',finish:'Finish'})[o.kind]||'Build'),duration(o.start)+' – '+duration(o.end)]))+
     para('Rail and carrier reservations','A free spindle cannot receive material until a carrier can load and unload. Transfer times are illustrative and assume intermediate buffers.')+
     rows(w.legs.map(l=>[at(l.from).split(' · ')[1]+' to '+at(l.to).split(' · ')[1],duration(l.start)+' – '+duration(l.end)]))+
     button('offline',cfg.offline<0?'Take '+hall(w.h)+' offline':'Restore all halls','swap','pxSoft')
   }
   if(tab==='packet'){
      const add=job.method==='polymer'||job.method==='metal',laser=job.method==='laser';
      return '<h2>Machine job packet</h2><p>A planner hands each controller a versioned operation with a required input, a motion preview and a check before transfer.</p>'+
      rows([['Work order',job.id],['Geometry',model.baseID],['Material lot',stock.code],['Cell',w.make.id],['Process',names[job.method]],...(S.cuts?[[add?'Visual layers':laser?'Contour loops':'Raster passes',S.cuts.layers||S.cuts.passes||S.cuts.profiles]]:[]),['Carrier','TR-'+job.id.slice(-4)],['Inspection',w.qc.id]])+
      para('01 · Register',`Verify ${stock.code} and the drawing revision. ${add?'Confirm powder qualification and the build plate.':laser?'Register sheet thickness and verify the hold-downs.':'Probe the blank and check the fixture against the tool envelope.'}`)+
      para('02 · Generate',add?'Intersect the uploaded triangles with horizontal planes, assemble the segments into contours and reveal successive layers. The animation groups physical layers into larger visual steps.':laser?'Reconstruct contour loops from the mesh. The simulation follows shorter contours first. Real programs must also resolve nesting, kerf and thermal distortion.':'Project the mesh onto a stock-height grid. The simulation reveals the shape along a raster sweep, then follows selected cross-sections. Undercuts and tool access require separate validation.')+
      para('03 · Qualify',job.notes.join(' ')+' Simulate collisions, validate workholding and qualify a first article. A new skill stays in review until a supervised trial passes. No executable control code is issued.')+
      para('04 · Transfer',`Bind the source revision and process record to carrier TR-${job.id.slice(-4)}. ${add?'Route through the finishing station to remove powder. ':''}Send the part to ${w.qc.id}.`)
   }
   if(tab==='quality')return '<h2>Release record</h2><p>One failed dimension blocks release. This reading is simulated. The drawing and calibrated measurements needed to release a real part are outside this demo.</p>'+
    rows([['Order',job.id],['Source',fileName()],['Material',stock.code],['Geometry',model.baseID],['Selected target',labelCheck()],['Reading',record().inspection.reading===null?'Pending':measure().toFixed(3)+' mm'],['Inspection',disposition(),S.miss?'warn':'ok'],['Dispatch',record().shipped?'Shipped':S.miss?'Blocked':'Pending']])+
    historyQC()+checkDetails()+para('What happens on failure?','A reading beyond the limit blocks release. A failed reference invalidates that scan. Verify the instrument after calibration, then take a new reading. If the part still fails, quarantine it for rework or scrap review. No failed part ships.')+
    para('Feedback for the next order','Store the actual cycle, measurement, tool and exception history with this revision. Only qualified changes should update future routing or motion estimates. The demo keeps this record locally until the design is replaced.')
   return '<h2>How FORGE works</h2>'+para('Runs in this browser','The reader opens STEP, STL and OBJ geometry locally. A trained shape classifier, mesh measurements and a rule-based planner compare fabrication routes. A calendar search then places the part among existing work in nine simulated halls.')+
    para('What the visuals mean','The displayed part comes from the source mesh. It is enlarged for visibility. The floor view places the selected operations on one illustrated line. Carrier travel, machining, finishing and dispatch are compressed. The animation omits most secondary operations.')+
    para('Limits','The planner assumes one part in its imported orientation. It uses illustrative stock, suppliers, machine limits, queues, cycle times and inspection readings. An engineer must approve the drawing, fixtures, programs and measurement plan for physical production. There are no connected machines or external orders.')
 }


 const panes=[['flow','Flow'],['geometry','CAD'],['route','Process'],['stock','Supply'],['calendar','Schedule'],['packet','Instructions'],['quality','Quality'],['about','Model']];
 function open(tab){
   if(!job)return;
   if(!tab)tab=['geometry','geometry','route','stock','calendar','packet','packet','packet','calendar','quality','quality','quality'][S.step];
   dlg.innerHTML=`<div class="pxSticky"><div><div class="pxEyebrow">Job record · ${job.id}</div>${small('close','Close record','close')}</div>
    <div class="pxPane">${panes.map(([k,v])=>button('pane.'+k,v,'','',`aria-pressed="${k===tab}"`)).join('')}</div></div>
    ${detail(tab)}<div class="pxActions">${main('export','Export job JSON','download')}${button('close','Return','','pxLink')}</div>`;
   if(!dlg.open)dlg.showModal();
   dlg.scrollTop=0;dlg.querySelector('.pxPane [aria-pressed="true"]').scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function play(){
    if(S.step===0||S.step===11&&S.p>=1){S.rechecked=false;step(1)}
    else if(S.p>=1)step(S.step);
    else S.playing=!S.playing
 }
 function key(k){
    if(!job)return;
    if(k===' ')play();
    if(k==='ArrowRight')step((S.step+1)%12);
    if(k==='ArrowLeft')step(S.step-1);
    if(k==='r')reset()
 }
 function click(e){
    const a=e.target.closest('[data-px]');
    if(!a){if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close();return}
    const [k,v]=a.dataset.px.split('.');
    if(k==='upload'){file.click();return}
    if(!job)return;
    if(k==='pane'){open(v);return}
    if(k==='export'){download();return}
    if(dlg.open)dlg.close();
    el('pxHint').hidden=true;
    if(k==='close')return;
    if(k==='new')step(0);
    if(k==='sample')load(+v);
    if(k==='metal')change({metal:v,shortage:false,offline:-1});
    if(k==='run'){chime();step(1)}
    if(k==='analyze'){S.p=.321;S.playing=true;dirty=true}
    if(k==='flow')open('flow');
    if(k==='record')open();
    if(k==='about')open('about');
    if(k==='prev')key('ArrowLeft');
    if(k==='next')key('ArrowRight');
    if(k==='play')play();
    if(k==='batch')batch();if(k==='overnight')overnight();
    if(k==='floor'){S.playing=false;floor()}
    if(k==='gearbox')el('rescue')?.click();
    if(k==='feature'){
       if(S.step!==1)step(1,false);
       if(!S.miss&&!S.rechecked)selectCheck(+v);
       S.feature=+v;S.manual=true;S.playing=false;S.p=.69;dirty=true;
    }
    if(k==='wire'){S.wire=!S.wire;dirty=true}
    if(k==='reset')reset();
    if(k==='step')step(+v);
    if(k==='speed'){S.speed=({1:2,2:4,4:.5,.5:1})[S.speed];txt('pxSpeed',S.speed+'×')}
    if(k==='short'){change({shortage:!cfg.shortage});step(3)}
    if(k==='offline'){change({offline:cfg.offline<0?job.winner.h:-1});step(4)}
    if(k==='trial'){scenario(v);step(9)}
    if(k==='replayQC')step(9)
 }
 range.oninput=()=>setProgress(Number(range.value)/10000);
 file.onchange=()=>{if(file.files[0])load(file.files[0]);file.value=''};
 ui.onclick=dlg.onclick=click;
 for(let ev of ['dragover','drop','dragleave'])window.addEventListener(ev,e=>{
   if(!active()||dlg.open)return;
   e.preventDefault();el('pxDrop').hidden=ev!=='dragover';
   if(ev==='drop'&&e.dataTransfer.files[0])load(e.dataTransfer.files[0])
 });
 const points=el('pxPoints');
 function overlays(){
   const labels=(S.step===1&&S.p>=.32||S.step===9)&&S.dims[0]?.feature;
   const visible=!!S.map||S.dims.length>0;
   const next=visible?(S.map?'map':labels?'feature':'dims'):'';
   if(next!==mode||labels&&(points.childElementCount!==S.dims.length||points.querySelector('b')?.textContent!==labels)){
      mode=next;
      points.innerHTML=mode==='map'?S.map.map(x=>`<span class="${x.h===job.winner.h?'picked':x.h===cfg.offline?'down':''}">${hall(x.h)}<small>${x.h===cfg.offline?'offline':duration(x.end)}</small></span>`).join(''):mode==='feature'?S.dims.map((d,i)=>'<i class="pxTarget">'+(!i?'<b>'+d.feature+'</b>':'')+'</i>').join(''):mode==='dims'?S.dims.map(d=>`<em>${d.axis} &nbsp;${val(d.v)} mm</em>`).join(''):''
   }
   if(!visible)return;
   const data=S.map||S.dims;
   for(let i=0;i<points.children.length;i++){
     const q=points.children[i],[x,y,off]=world.project(data[i].point);
     let small=innerWidth<=680&&innerHeight>innerWidth;
     q.hidden=off||x<innerWidth*(small?.07:innerWidth<1030?.433:.394)||x>innerWidth-32||y<68||y>innerHeight*(small?.495:.8);
     if(labels)q.classList.toggle('left',x>innerWidth*(small?.50:.69));
     q.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`
   }
 }
 function paint(){
   const n=S.step,p=S.p;
   if(n===1&&((p<.32)!==!!el('pxReadBar')))dirty=true;
   if(dirty){
     ui.dataset.step=n;ui.dataset.phase=S.phase;
     el('pxSide').innerHTML=job&&n?readout():design();
     const w=el('pxHead').querySelector('[data-px="wire"]');w.hidden=n>=6||n===4;w.setAttribute('aria-pressed',String(S.wire));
     ui.querySelector('[data-px="prev"]').disabled=!n;
     ui.querySelector('[data-px="next"]').disabled=n===9&&!S.qc.approved;
     let start=chapters.filter(q=>q[1]<=n).at(-1)[1];
     el('pxTabs').querySelectorAll('button').forEach((b,i)=>{
        const v=chapters[i][1];b.setAttribute('aria-current',String(v===start));b.classList.toggle('past',v<start);
        b.disabled=!!job&&(job.hold&&v>2||(S.miss||n===9&&!S.qc.approved)&&v>9)
     });
     el('pxSide').scrollTop=0;
     const selected=el('pxSide').querySelector('.pxFeatures [aria-pressed=true]');
     if(selected)selected.parentElement.scrollTop=selected.offsetTop-selected.parentElement.clientHeight/2+16;
     const current=el('pxTabs').querySelector('[aria-current="true"]');
     if(current&&el('pxTabs').scrollWidth>el('pxTabs').clientWidth){
        const rail=el('pxTabs');
        rail.scrollLeft=current.offsetLeft-rail.offsetLeft-(rail.clientWidth-current.clientWidth)/2;
     }
     txt('pxID',job?job.id+' · '+model.format:'CAD');points.innerHTML='';mode='';dirty=false
   }
   if(!job)return;
   overlays();
   if(n===1&&p<.32)el('pxReadBar').style.width=pct(p/.32);
   let secIn=sum(n)+timeline[n]*p;
   let label=S.playing?'Pause journey':p>=1?'Replay journey':'Play journey',b=el('pxPlay');
   if(b.title!==label){b.title=label;b.setAttribute('aria-label',label);b.innerHTML=glyph(S.playing?'pause':p>=1?'reset':'play')}
   txt('pxTime',sec(secIn)+' / '+sec(full));range.value=Math.round(secIn/full*10000);range.style.setProperty('--pr',secIn/full*100+'%');
   const cuts=S.cuts||{};
   const msg=['Drag to orbit · Scroll to zoom',p<.10?'Read '+model.format+' file':p<.21?'Rebuild surfaces':p<.32?'Bind revision '+model.baseID:p<.47?'Index '+val(model.faces)+' faces':p<.72?'Map openings':'Classify shape','Check process constraints','Match material to geometry',p<.54?'Testing nine calendars':'Reserved · '+job.winner.make.id,S.traceLabel||'Register geometry',p<.4?'Identify carrier':'Deliver to '+job.winner.make.id,job.method==='cnc'?'Stock removal':job.method==='laser'?'Cut contours':'Build layers','Transfer to quality',S.qc.stage,'Pack and label','Outbound dock'][n];
   txt('pxCaption',n<6?msg:msg+' · T + '+duration(clock()));
   txt('pxPlanned',cuts.layers||cuts.passes||cuts.profiles||'…');
   let materialProgress=Math.max(0,Math.min(1,(p-.085)/.807));
   txt('pxCut',cuts.layers?Math.min(cuts.layers,Math.floor(materialProgress*cuts.layers)+1)+' / '+cuts.layers:pct(materialProgress));
   txt('pxShip',p<.46?'Loading':p<.65?'Sealed':'Shipped');
   if(n===11)txt('pxTitle',p>=.65?'Part shipped':'At the dock')
 }
 // The latest booked revision, or nothing until a hall has won the slot.
 const order=()=>job&&S.booked?floorPart(job,S.fault==='defect'):null;
 return {paint,model:()=>model,enter,tick,key,order}

}
