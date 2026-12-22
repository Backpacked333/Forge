import {moves,kinds,machines,operationNames,routes7,elapsed,wall,usd,fmt} from './solver7.js';
import {analyzeGeometry} from './geometric7.js';
import {readExample} from './example7.js';
import {casebook,selectFault} from './quality10.js';
import {icon} from './icons.js';

export function ledger7({dialog,s,jump,change,caseLab,choose}){
 const tabs={options:'Order',design:'Parts list',stock:'Stock check',schedule:'Schedule',quality:'Fit report',proof:'Bore record',faults:'Faults'};
 const modes={normal:'Planned',raw:'All billet',wait:'Wait for repair',recovery:'Reroute'};
 const lotN=n=>'L'+String(n).padStart(2,'0'),unit=n=>'RX-'+String(n).padStart(3,'0');
 const files=['RX-5-base.step','RX-5.step'];
 let mode='normal',tab='options',lot=1,serial=0,loading=false,measured=null,fault=false;
 const btn=(cmd,label,cls='',on)=>`<button type="button" data-led="${cmd}" class="${cls}"${on==null?'':` aria-pressed="${!!on}"`}>${label}</button>`;
 const list=rows=>`<dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
 const meter=rows=>`<div class="lgKpi">${rows.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
 const group=(key,label,values,display=v=>v)=>`<div class="lgSet"><strong>${label}</strong><div class="lgGroup">${values.map(v=>btn('set.'+key+'.'+v,display(v),'',s.sim.cfg[key]===v)).join('')}</div></div>`;
 const table=(heads,rows)=>`<div class="lgWide"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(d=>`<td>${d}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 function order(){
   const {cfg,normal:p,raw,recovery,wait,plans}=s.sim;
   const saved=(p.preforms*.3*118);
   const housing=p.preforms*42+(cfg.qty-p.preforms)*23;
   const remainder=p.cost-housing-cfg.qty*104;
   return `<h2>Can we make the cutoff?</h2><p>Change the order and watch all four plans recalculate. The first 24 gear kits are on hand. Later kits must arrive before assembly.</p>
   <div class="lgInputs">${group('qty','Gearboxes',[24,48,72])}${group('bases','Blanks in stock',[0,18,30])}${group('deadline','Dispatch by',[360,480,600],wall)}${group('late','Next kit delivery',[false,true],v=>wall(v?411:185))}</div>
   <h3>From ${fmt(plans)} candidate schedules</h3>
   ${table(['Plan','On time','Last lot','Direct cost'],Object.keys(modes).map(k=>{
       const q=s.sim[k];
       return [btn('compare.'+k,modes[k],'lgText'),`<span class="${q.onTime===cfg.qty?'lgTeal':'lgAmber'}">${q.onTime} / ${cfg.qty}</span>`,wall(q.end),usd(q.cost)]
   }))}
   <p>${p.preforms?`Each blank costs $19 more and avoids 18 minutes on a mill. Across ${p.preforms} blanks, ${usd(saved)} of saved machine time offsets ${usd(19*p.preforms)} in extra stock.`:'There are no qualified blanks. Every housing starts from solid billet.'} ${recovery.onTime>wait.onTime?`After the outage, rerouting saves ${recovery.onTime-wait.onTime} units before pickup.`:`Handoff time is ${wall(recovery.end)} with rerouting and ${wall(wait.end)} with repair. Both make the cutoff for ${recovery.onTime} units.`}</p>
   ${p.preforms?`<details><summary>What does one more tray of blanks buy?</summary>
   ${table(['Recut','Billet','On time','Last lot','Cost'],s.sim.variants.map(a=>[a.preforms,a.qty-a.preforms,a.onTime,wall(a.end),usd(a.cost)]))}
   <p>Each tray holds six. This comparison includes existing reservations, before the mill fault.</p></details>`:''}
   <details><summary>How the estimate works</summary>
    ${list([['Housing stock · $42 per blank or $23 per billet',usd(housing)],['Other parts · $104 per gearbox',usd(cfg.qty*104)],['Planned machine time',usd(remainder)],['Direct cost per gearbox',usd(p.cost/cfg.qty)]])}
    <p>Hourly rates are $118 for cutting, $65 for measurement, $72 for shim work, $78 for assembly and $54 for testing. Freight, financing, overhead and scrap are excluded.</p>
    <p>Each lot has six units. The scheduler varies blank use and priority, booking each operation into a free window. It ranks plans by on-time units, then final release, then cost. The search samples alternatives and can miss better schedules. The outage is a stress test placed just before a late cut. The same synthetic gaps are used to forecast laser time and replay inspection. A working system would update those reservations as measurements arrive.</p>
   </details>`;
 }
 function design(){
   const {cfg,normal:p}=s.sim,n=cfg.qty;
   const parts=[
     ['6061-T6 housing',1,`${p.preforms} recuts · ${n-p.preforms} from billet`],
     ['Fixed ring',1,'72 teeth · Ø97 mm outside'],
     ['Sun and input shaft',1,'18 teeth'],
     ['Planet gears',3,'27 teeth each'],
     ['Carrier set',1,'Two plates and three pins'],
     ['Input bearing',1,'12 × 32 × 8 mm'],
     ['Output bearing',1,'25 × 46 × 12 mm'],
     ['Selective shim',1,'Ø40 mm inside · Ø46 mm outside'],
     ['Bearing cover',1,'Captures the outer race'],
     ['Locating dowels',3,'Ø3 mm nominal'],
     ['M4 screws',9,'Nine cover positions']
   ];
   return `<h2>Inside the RX-5</h2><p>The sun drives three planets around a fixed ring. The output carrier turns once for every five input revolutions.</p>
   ${meter([['Reduction','1 + 72/18 = 5'],['Gear mesh','18 + 2×27 = 72'],['Gearboxes',n]])}
   ${table(['Component','Each','Order','Interface or supply'],parts.map(([part,k,info])=>[part,k,k*n,info]))}
   <p>These are component groups from the demonstration assembly. Nominal dimensions alone cannot establish the required fits or working clearances.</p>
   <div class="lgGroup">${btn('tab.stock','Compare housings')}${btn('tab.quality','Check shim selection')}</div>`;
 }
 function resolveCAD(){
   if(loading||measured||fault)return;loading=true;
   (async()=>{
     const scans=[];
     for(const name of files){
       const {data:m}=await readExample(name);
       try{
         const a=analyzeGeometry(m);
         const bore=a.features.filter(f=>f.kind==='bore').sort((p,q)=>q.diameter-p.diameter)[0];
         if(!bore||!m.closed||!m.volume)throw Error('Invalid solid');
         scans.push({file:name,faces:m.faces,volume:m.volume,dimensions:m.dims,round:a.roundCount,bore:bore.diameter,wall:bore.depth,features:a.features.filter(f=>f.kind==='bore').map(f=>({count:f.count,diameter:f.diameter,depth:f.depth}))})
       }finally{m.geometry.dispose()}
     }
     measured=scans
   })().catch(()=>{fault=true}).finally(()=>{loading=false;if(dialog.open&&tab==='stock')render(true)})
 }
 function stock(){
   resolveCAD();
   let comparison='<p role="status">Reading both STEP solids and fitting circular walls…</p>';
   if(fault)comparison='<p>The STEP comparison could not finish in this browser.</p>'+btn('retry','Try again','lgText');
   if(measured){
     const [a,b]=measured,added=b.features.filter(f=>!a.features.some(t=>f.diameter===t.diameter)&&f.diameter<b.bore);
     comparison=table(['Mesh measurement','Stock blank','Finished case'],[
       ['Largest bore',...measured.map(c=>'Ø'+c.bore+' mm')],
       ['Straight wall',...measured.map(c=>c.wall+' mm')],
       ['Round bore segments',a.round,b.round],
       ['Solid volume',...measured.map(c=>(c.volume/1000).toFixed(2)+' cm³')],
       ['Triangles',fmt(a.faces),fmt(b.faces)]
     ])+`<p>Enlarge the bore by ${((b.bore-a.bore)/2).toFixed(2)} mm per side. ${added.map(f=>`Add ${f.count} holes of Ø${f.diameter} mm.`).join(' ')} The change removes about ${((a.volume-b.volume)/1000).toFixed(2)} cm³ per housing.</p>`;
   }
   const n=s.sim.normal.preforms;
   return `<h2>Is the blank reusable?</h2><p>Both designs have a similar envelope. Compare the ring interface and locating holes before committing a blank.</p>
   ${comparison}
   <div class="lgFiles">${files.map((f,i)=>`<div><code>${f}</code>${btn('file.'+i,'Open in CAD lab','lgText')}<a href="assets/examples/${f}" download>Download STEP</a></div>`).join('')}</div>
   <h3>What the change buys</h3>
   ${list([['Pre-machined housings selected',`${n} of ${s.sim.cfg.bases} available`],['Cutting time per six · recut vs billet','54 vs 162 min'],['Spindle time saved',elapsed(108*n/6)],['Extra stock cost',usd(n*19)]])}
   <p>Measurements come from tessellated STEP solids. These checks cannot establish full stock containment, material condition, tolerance or clamp access. Those checks remain engineering assumptions in this simulation.</p>`;
 }
 function schedule(){
   const sim=s.sim,p=sim[mode],o=p.outage,j=p.lots[lot-1],due=p.deadline;
   const horizon=Math.ceil(Math.max(...Object.keys(modes).map(k=>sim[k].end),due+30,sim.outage.end,425)/120)*120;
   const position=(a,b)=>`left:${a*100/horizon}%;width:${(b-a)*100/horizon}%`;
   const block=(e,type)=>`<span class="${type}" style="${position(e.start,e.end)}" title="${e.station} · ${wall(e.start)} – ${wall(e.end)}"></span>`;
   const bar=e=>{
     const text=`${lotN(e.lot)} · ${e.station} · ${operationNames[e.kind]} · ${wall(e.start)} – ${wall(e.end)}`;
     return `<button data-led="lot.${e.lot}" aria-label="${text}" title="${text}" class="${lot===e.lot?'lgSelected':''}" style="${position(e.start,e.end)}">${e.end-e.start>horizon/16?lotN(e.lot):''}</button>`;
   };
   const rows=machines.map(id=>`<div class="lgLane"><code>${id}</code><div>${p.busy.filter(e=>e.station===id).map(e=>block(e,'lgBooked')).join('')}${o?.station===id?block(o,'lgOut'):''}${p.ops.filter(e=>e.station===id).map(bar).join('')}</div></div>`).join('');
   const ticks=Array.from({length:horizon/120},(_,i)=>`<small style="left:${i*12000/horizon}%">${wall(120*i)}</small>`).join('');
   const changes=moves(sim.normal,p),changeRows=changes.filter(c=>c.now.lot===lot);
   const trace=j.tasks.map((e,i)=>{
      const start=e.start*100/horizon,end=e.end*100/horizon,y=5+10*machines.indexOf(e.station);
      return `${i?'L':'M'}${start},${y} H${end}`
   }).join(' ');
   return `<h2>Initial machine reservations</h2><p>These bookings precede the bore check. See the ${btn('tab.proof','bore record','lgText')} for corrections, new reservations and final release.</p><div class="lgGroup">${Object.entries(modes).map(([k,v])=>btn('mode.'+k,v,'',mode===k)).join('')}</div>
   ${o?`<div class="lgGroup lgLots">${sim.choices.map(k=>btn('mode.'+k,'Via '+k+' · '+wall(sim[k].end),'',mode===k)).join('')}</div>`:''}
   ${meter([['By '+wall(due),p.onTime+' / '+p.qty],['Final release',wall(p.end)],['Direct cost',usd(p.cost)]])}
   <div class="lgLegend"><span>Existing work</span><span>RX-5</span><span>${lotN(lot)}</span>${o?'<span>Outage</span>':''}<b>Cutoff</b></div>
   <div class="lgGraph">
    <div class="lgTicks">${ticks}</div>
    <div class="lgMachine" style="--lgStep:${12000/horizon}%">
      ${rows}<div class="lgOverlay"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${trace}" stroke="#aefff1" fill="none" stroke-width="1.25" vector-effect="non-scaling-stroke"/></svg><div style="left:${100*due/horizon}%"></div></div>
    </div>
   </div>
   <div class="lgGroup lgLots">${p.lots.map(e=>btn('lot.'+e.lot,lotN(e.lot),'',e.lot===lot)).join('')}</div>
   <h3>${lotN(lot)} · ${routes7[j.route]} · ${wall(j.end)} release</h3>
   <p>${o?`${o.station} is unavailable from ${wall(o.start)} to ${wall(o.end)}. Work started before the outage stays booked. `:''}${mode==='wait'?'The original assignments stay fixed. Later tasks slide to the next opening.':o?`The scheduler moved ${changes.length} operations. ${changeRows.map(c=>`${operationNames[c.now.kind]} moves from ${c.old.station} at ${wall(c.old.start)} to ${c.now.station} at ${wall(c.now.start)}.`).join(' ')||'The selected lot keeps its original slots.'}`:`This lot uses ${j.route==='stock'?'a pre-machined blank':'new billet'}. ${j.kitReady?'Assembly needs gear kits arriving at '+wall(j.kitReady)+'.':'Gear kits are in stock.'}`}</p>
   ${table(['Step','Cell','Start','Duration','Queue'],j.tasks.map(e=>[operationNames[e.kind],e.station,wall(e.start),e.end-e.start+' min',e.start-e.ready+' min']))}
   ${mode!=='raw'?btn('follow','Follow '+unit((lot-1)*6+1)+' through machining','lgPrimary'):''}
   <p>Allow four minutes between operations for transfer and eight minutes after testing for release. Queue time starts when inputs and earlier commitments permit a booking. Times marked +1 fall on the next day.</p>`;
 }
 function quality(){
   const {fits}=s.sim,a=fits[serial],bad=fits.filter(r=>r.fail).length;
   return `<h2>Measure before assembly</h2><p>Each simulated gap is different. A single 200 µm shim would leave ${bad} of ${fits.length} units outside the 30–70 µm clearance band.</p>
   <h3>${unit(a.serial)} · ${lotN(Math.ceil(a.serial/6))}</h3>
   ${meter([['Gap',a.gap+' µm'],[a.extra?'Custom shim':'Stock shim',a.shim+' µm'],['Clearance',a.clearance+' µm']])}
   <div class="lgGauge">${[[200,a.nominal,a.fail],[a.shim,a.clearance,false]].map(([v,x,b])=>`<div class="${b?'lgAmber':'lgTeal'}"><span>${v} µm shim</span><div><b style="left:${100*(x+30)/150}%"></b></div><strong>${x} µm</strong></div>`).join('')}</div>
   <p>Clearance equals gap minus shim thickness. The shaded band is acceptable. ${a.extra?'No standard thickness fits. This lot needs the longer 17-minute shim operation.':'This thickness is available from the 150, 200 or 250 µm stock sizes.'}</p>
   ${btn('jump','Inspect '+unit(a.serial)+' in 3D','lgPrimary')}
   <h3>Select a serial number</h3><p>Amber marks a failure with the default shim. An asterisk marks a custom thickness.</p>
   <div class="lgSerial">${fits.map((f,i)=>btn('serial.'+i,String(f.serial).padStart(2,'0')+(f.extra?'*':''),f.fail?'lgAmber':'',i===serial)).join('')}</div>
   <p>Custom shims are 175 or 225 µm. All readings are synthetic. Real production requires calibrated gauges and an approved inspection plan.</p>`;
 }
 function save(){
   const blob=new Blob([JSON.stringify({scope:'RX-5 concept simulation',clock:'Minutes after 14:00',fitUnits:'micrometers',costUnits:'USD',comparison:mode,lot,serial:serial+1,stepEvidence:measured,inspectionScenario:s.q,view:s.shot.key,...s.sim},null,2)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='RX-5-'+s.sim.cfg.qty+'-simulation.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
 function render(preserve=false){
   const y=preserve?dialog.scrollTop:0;
   const body={options:order,design,stock,schedule,quality,proof:()=>casebook(s,btn),faults:()=>selectFault(s,btn)}[tab]();
   dialog.innerHTML=`<div class="lgHead"><div><code>RX-5 &nbsp; / &nbsp; Order simulation</code><button data-led="close" aria-label="Close order record">${icon('close')}</button></div><div class="lgTabs">${Object.entries(tabs).map(([k,v])=>btn('tab.'+k,v,'',k===tab)).join('')}</div></div>
   <div class="lgBody">${body}</div><div class="lgFoot">${btn('save','Export order JSON','lgText')}${btn('close','Return to factory','lgPrimary')}</div>`;
   if(!dialog.open)dialog.showModal();
   dialog.scrollTop=y;
 }
 dialog.onclick=e=>{
   const b=e.target.closest('[data-led]');
   if(!b){
     if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
     return
   }
   const [cmd,k,v]=b.dataset.led.split('.');
   if(['fault','mill','point','distort'].includes(cmd)){ dialog.close();choose(cmd==='mill'?'pin.'+k:b.dataset.led);return }
   if(cmd==='save'){save();return}
   if(cmd==='close'||cmd==='file'||cmd==='jump'||cmd==='follow'){
     dialog.close();
     if(cmd==='file')caseLab(files[+k]);
     if(cmd==='jump'){s.serial=serial;jump(6)}
     if(cmd==='follow'){s.serial=(lot-1)*6;s.policy=mode;jump(5)}
     return
   }
   if(cmd==='tab')tab=k;
   if(cmd==='set'){
     change({[k]:k==='late'?v==='true':Number(v)});
     lot=s.sim.outage.lot;serial=0;mode='normal'
   }
   if(cmd==='compare'||cmd==='mode'){tab='schedule';mode=k}
   if(cmd==='lot')lot=+k;
   if(cmd==='serial')serial=+k;
   if(cmd==='retry')fault=false;
   render(cmd!=='tab'&&cmd!=='compare')
 };
 return function inspect(t,station){
   tab=tabs[t]?t:'options';mode=modes[s.mode]||s.sim.choices.includes(s.mode)?s.mode:'normal';
   serial=Math.max(0,Math.min(s.sim.fits.length-1,s.serial||0));lot=s.sim[mode].ops.find(o=>o.station===station&&o.start<=s.minute&&s.minute<o.end)?.lot??(s.i>=5?s.lot:s.sim.outage.lot);
   render()
 }
}
