import {V} from './parts.js';
import {buildSurge} from './surge.js';
import {inspectMesh} from './meshcheck.js';
import {bays,titles} from './dispatch.js';
import {hallOrigin,centerOf} from './orchestra.js';
import {variantFor} from './fleet-parts.js';
import {sequence,movedExample,beyond} from './director.js';
const stages=['submit','analyze','stock','program','production','dispatch'];
const names=['Design','Analysis','Sourcing','Instructions','Production','Dispatch'];
const times=[9,13,12,15,68,16],fmt=n=>Math.round(n).toLocaleString('en-US'),pad=n=>String(n).padStart(2,'0'),clock=t=>Math.floor(t/60)+'h '+pad(Math.floor(t%60))+'m';
const hall=h=>'H'+pad(h+1),station=n=>hall(Math.floor(n/18))+' · '+bays[n%18].id;
const el=id=>document.getElementById(id),txt=(id,v)=>{let o=el(id);if(o&&o.textContent!==String(v))o.textContent=v},str=(id,v)=>el(id).innerHTML=v;
const qtyOpts=[1200,2400,4800],ratio=(a,b)=>Math.round(100*a/b);
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(v,max=1)=>Math.min(max,Math.max(0,v));
export function makeProductionUI({makeOne,part,lab,world,icon,reset,fade,explore,audio}){


 const ui=el('productionUI'),dlg=el('logic'),prefix='pd',cache=new Map();
 let S={mode:'submit',qty:2400,useBases:true,rejected:false,delay:0,offline:-1,minute:-38,focus:-1,selected:-1,released:false,playing:true,clock:0,p:0,releaseAge:0,speed:1,auto:false,compare:false,trace:0,tracking:false,step:0};
 let dirty=true,prevDown=null,runStage=0,stageAge=0,focusKey='',mesh=null,loaded=0,once=true;
 const selected=()=>S.own&&S.plan.part||S.plan.lots[S.trace]||S.plan.lots[0];
 const button=(a,s,g='',cls='')=>`<button class="${cls}" data-pd="${a}">${g?icon(g):''}${s}</button>`;
 const plain=(a,g,name)=>`<button aria-label="${name}" title="${name}" data-pd="${a}">${icon(g)}</button>`;
 const segment=(opts,sel,key)=>`<div class="pdSeg">${opts.map(([v,l])=>`<button data-pd="${key}.${v}" aria-pressed="${sel===v}">${l}</button>`).join('')}</div>`;
 const buyer=()=>segment(qtyOpts.map(q=>[q,fmt(q)]),S.qty,'qty');
 const rows=items=>`<div class="pdRows">${items.map(([l,r,c=''])=>`<div><span>${l}</span><strong class="${c}">${r}</strong></div>`).join('')}</div>`;
 const act=(a,s,ic='right')=>`<button data-pd="${a}" class="pdStart">${s}${icon(ic)}</button>`;
 const stat=(id,desc)=>`<div><strong id="${id}">0</strong><span>${desc}</span></div>`;
 const memo=(id,s)=>`<button data-pd="${id}" class="pdMemo">${icon('info')}${s}</button>`;
 ui.innerHTML=`<div id="pdView"><span class="mono" id="pdViewName"></span>${plain('reset','reset','Reset 3D view')}${plain('about','info','About the simulation')}</div>
 <div id="pdLabels"></div><button id="pdPin" data-pd="mine" hidden></button><section id="pdSide"></section>
 <div id="pdScan"><div></div><span></span></div>
 <div id="pdDeck"><div id="pdTime"><div id="pdPlayer">${plain('prev','prev','Previous phase')}<button data-pd="play" id="pdPlay"></button>${plain('next','next','Next phase')}</div><span id="pdStamp"></span>
 <input type="range" id="pdScrub" min="0" max="10000" step="1" value="0" aria-label="Phase progress"><button data-pd="speed" id="pdSpeed" aria-label="Demo speed">1×</button>
 <button data-pd="auto" id="pdAuto" aria-pressed="false">Autoplay</button></div>
 <div id="pdSteps">${names.map((s,i)=>`<button data-pd="phase.${i}"><em>0${i+1}</em>${s}</button>`).join('')}</div></div>
 <input id="pdFile" type="file" accept=".stl" hidden><div id="pdError" role="alert" hidden></div>`;
 const q=el('pdScrub');
 function retrieve(){
    const mine=S.part,id=[S.qty,S.useBases,S.offline,S.delay,mine?mine.code+'@'+mine.ops.map(o=>o.n+'.'+o.start):''].join('|');
    if(!cache.has(id)){if(cache.size>3)cache.delete(cache.keys().next().value);cache.set(id,buildSurge(S))}
    const a=cache.get(id);a.part=mine;S.adapt=a;
    S.plan=S.compare?{...a,events:a.staticEvents,moves:a.staticMoves,sample:a.staticSample,lots:a.staticLots,end:a.baselineEnd,allocation:a.staticLots.reduce((v,l)=>(v[l.hall]+=l.qty,v),Array(9).fill(0))}:a;
    S.trace=Math.min(S.trace,S.plan.lots.length-1);S.score=sequence(S.plan);S.score.extra=beyond(S.plan,S.score,S.compare)
 }
 function enter(mode){
   S.part=part();S.own=false;
   const visit=mode==='part'&&S.part;if(mode==='part')mode='production';
   S.auto=mode==='surge';S.tracking=false;S.compare=false;S.trace=0;S.speed=1;S.released=mode==='surge';
   retrieve();step(mode==='surge'?'production':mode,false);if(visit)trackPart();return S
 }
 function focus(h=-1,n=-1){
    S.selected=n;S.focus=h;S.tracking=false;S.own=false;S.shot=null;S.leg=null;S.force=null;dirty=true;reset()
 }
 function step(mode,transition=true){
    let prev=S.mode;S.finished=false;
    S.mode=mode;S.p=0;S.step=mode==='mesh'?0:stages.indexOf(mode);S.playing=true;
    stageAge=0;runStage=0;focus();dirty=true;
    if(mode==='production'){
      S.releaseAge=0;S.minute=S.released?0:-42;
    }
    if(mode==='submit'||mode==='mesh')S.auto=false;
    if(transition){audio();if(prev!==mode)fade()}
 }
 function release(viaAuto=false){
   S.compare=false;S.released=true;S.trace=0;S.auto=viaAuto;retrieve();step('production',S.mode!=='production');audio()
 }
 function nav(d,automatic=false){
    let i=S.step+d;
    if(i<0)return;
    if(i>=stages.length){step('submit');return}
    if(i===4){
       S.released=false;S.compare=false;retrieve()
    }
    if(i===5){S.released=true;S.minute=S.plan.end}
    if(!automatic&&S.auto&&d<0)S.auto=false;
    step(stages[i])
 }
 function controls(){
    for(let [i,o] of [...el('pdSteps').children].entries()){
       o.setAttribute('aria-current',String(S.step===i));o.classList.toggle('completed',i<S.step)
    }
    el('pdPlayer').firstElementChild.disabled=S.step===0;
    el('pdAuto').setAttribute('aria-pressed',String(S.auto));
    txt('pdSpeed',S.speed+'×');
    let label=S.playing?'Pause sequence':S.p>=1?'Replay phase':'Play sequence',a=el('pdPlay');
    if(a.title!==label){a.title=label;a.setAttribute('aria-label',label);a.innerHTML=icon(S.playing?'pause':S.p>=1?'reset':'play')}
 }
 function shell(tag,heading,body,stuff,buttons){
    return `<div class="pdTag mono">${tag}</div><h2>${heading}</h2>${body?`<p>${body}</p>`:''}${stuff}<div class="pdActions">${buttons}</div>`
 }
 function next(label){return act('next',label)}
 function content(){
    let p=S.plan,m=p.material,a=S.adapt,n=S.qty,o=S.mode,details='',title='',tag='',body='',actions='';
    ui.dataset.mode=o;
    let view=['WR-204 · Rev B','Feature map','Stock comparison','Assembly sequence','Campus simulation','Outbound dock'][S.step];
    if(o==='submit'){
       tag='Customer order';title='A rush order <br>for robot wrists';
       body='A supplier fell through. A robotics team needs assembled wrists in 16 hours. Submit their design and see how FORGE fits the order into a busy factory.';
       details=`<div class="pdFileRow">${icon('cube')}<div><strong>WR-204 · Revision B</strong><span>Assembly CAD, drawing and parts list</span></div>${icon('check')}</div><div class="pdQty">Order quantity</div>`+buyer();
       actions=act('upload','Submit sample','right')+button('file','Upload CAD','plus','pdText')
    }
    if(o==='mesh'){
       tag='Local STL check';title='Geometry review';view='Local mesh';
       body='Dimensions assume millimeters. The file stays on this device. Continue with the sample order for its drawings, fit requirements and material specs.';
       details='<div class="pdFileName" id="pdFileName"></div>'+rows([['Envelope · mm',mesh.dims.map(x=>+x.toFixed(2)).join(' × ')],['Triangles',fmt(mesh.faces)],['Mesh',mesh.closed?'Closed':'Review needed'],['Volume',mesh.volume!=null?fmt(mesh.volume)+' mm³':'Unavailable']]);
       actions=act('start','Use sample order')+button('file','Another STL','plus','pdText')
    }
    if(o==='analyze'){
       tag='FORGE AI · Design review';title='Find the features <br>that matter';
       body='The motor seats in the center bore. Its fit allows only 0.04 mm of variation. The cable needs a new notch without disturbing the four mounting holes.';
       details='<div class="pdChecks">'+rows([['Pilot bore','Ø40.00 ±0.02 mm'],['Bolt circle','4 × Ø6.6 on Ø98'],['Front cable notch','16 × 10 mm · R2']])+'</div>';
       actions=next('Source materials')+memo('analysis','Design checks')
    }
    if(o==='stock'){
       tag='Inventory & sourcing';title=S.useBases?'Start with a <br>shared part':'Start from <br>raw stock';
       body=S.useBases?'WR-200 has the right alloy, bore and bolt pattern. Cut the notch and verify the fit. Use blanks for the balance.':'Machine the profile, bore and mounting pattern on every blank. More material must arrive before the last lot can start.';
       if(S.rejected)body='The stocked preform failed inspection. Its bore is too large. Hold the stock and cut new flanges from verified blanks.';
       details=segment([[1,S.rejected?'WR-200 on hold':'Adapt WR-200'],[0,'All raw stock']],+S.useBases,'base')+rows([['WR-200 preforms',fmt(m.bases)],['6061 blanks in stock',fmt(m.blanks)],['Buy from supplier',fmt(m.buy)+' blanks'],['Projected finish',clock(p.end),p.end<=960?'mint':'amber']]);
       actions=next('Build instructions')+memo('materials','Test supply')
    }
    if(o==='program'){
       tag='FORGE AI · Process plan';title='Program the <br>handoffs';
       body='Run machining, cover printing and motor kitting in parallel. Reserve an assembly bench only after all three can arrive and the flange can pass inspection.';
       let j=p.lots[0];
       details=`<div class="pdChecks">${rows(j.ops.filter(e=>['cnc','polymer','inspect','assembly'].includes(e.kind)).map(e=>[station(e.n),({cnc:S.useBases?'Cut cable notch':'Mill complete flange',polymer:'Print 12 covers',inspect:'Probe the pilot bore',assembly:'Seat and fasten'})[e.kind]]))}</div>`;
       actions=next('See the factory')+memo('instructions','Job packet')
    }
    if(o==='dispatch'){
       tag='Outbound logistics';title='Ready for pickup';
       let early=p.end<=960;
       body=`The last lot clears dispatch at ${clock(p.end)}. ${early?'The order makes the pickup window.':'The order misses the pickup window. Arrange a later collection.'} Each carton travels with its build record.`;
       details=rows([['Wrist units',fmt(n)],['Lots released',p.lots.length+' / '+p.lots.length],['16-hour deadline',clock(Math.abs(960-p.end))+(early?' early':' late'),early?'mint':'amber']]);
       actions=act('start','New order','reset')+memo('manifest','Build record')
    }
    if(o==='production'){
       view='Simulation · Model time';
       let h=S.focus,c=S.selected;
       if(!S.released){
          tag='Campus simulation';title='A factory <br>already at work';
          body='Nine halls are making parts for existing customers. Add a rush order and watch FORGE fit it around work already in progress.';
          details=`<div class="pdMetrics">${stat('pdTotal','parts in process')}${stat('pdMachines','active stations')}</div>`+buyer();
          actions=act('release','Inject '+fmt(n)+' units','plus')+button('start','Start from CAD','cube','pdText')
       }else{
          tag=S.compare?'Fixed queue':'Adaptive schedule';title='WR-204 <span>× '+fmt(n)+'</span>';
          body='';
          details=`<div class="pdMetrics">${stat('pdTotal','parts in process')}${stat('pdActive','rush parts')}</div><div class="pdMeter"><span>Dispatched</span><strong id="pdShipped"></strong><div><b id="pdFill"></b></div></div>`+
           segment([[0,'Adaptive'],[1,'Fixed queue']],+S.compare,'policy')+
           `<div id="pdDecision"></div>`;
          actions=(S.p>=1?act('next','Watch dispatch'):act('track','Track a lot','focus'))+memo('trade','Compare plans')
       }
       if(h>=0){
         tag='Hall '+pad(h+1)+' · '+(c>=0?bays[c%18].id:'18 stations');
         title=c>=0?titles[bays[c%18].kind]:'Hall '+pad(h+1);
         body='';
         details=`<div class="pdMetrics">${stat('pdTotal','parts in process')}${stat('pdActive','rush parts')}</div><div id="pdMachine"></div><div class="pdChooser">${plain('prevbay','left','Previous station or hall')}<span>${c>=0?'Station '+bays[c%18].id:'Hall '+pad(h+1)}</span>${plain('nextbay','right','Next station or hall')}</div>`;
         actions=act('wide','All halls','grid')+(S.released?button('track','Track lot','focus','pdText'):button('release','Inject order','plus','pdText'));
         if(c>=0&&!S.tracking)actions=button('hall','Hall view','left','pdText')+actions;
       }
       if(S.shot){
          let r=S.shot;
          tag=r.code+' · '+hall(r.h)+(r.n>=0?' · '+bays[r.n%18].id:'');
          title=r.headline;body=r.description;
          details='<div class="pdMetrics">'+stat('pdTotal','across campus')+stat('pdActive','rush parts')+'</div><div class="pdMeter"><span>Dispatched</span><strong id="pdShipped"></strong><div><b id="pdFill"></b></div></div>';
          actions=act('wide','All halls','grid')+(r.lot<0?memo('trade','Compare plans'):button('track','Follow lot','focus','pdText'))
       }
       if(S.tracking){
          let j=selected();tag=(S.own?j.code:'Lot '+String(S.trace+1).padStart(3,'0'))+' · '+hall(j.hall);
          title=S.own?'Follow your part':'Follow 12 wrists';body='';
          details=`<div id="pdLotNow"></div><div class="pdMini">${j.ops.map((e,i)=>`<button data-pd="op.${i}"><em>${clock(e.start)}</em><span>${titles[e.kind]}</span><b>${bays[e.n%18].id}</b></button>`).join('')}</div>`;
          actions=act('wide','All halls','grid')+(S.own?button('lab','Back to CAD lab','cube','pdText'):button('lots','Select lot','layers','pdText'));
          if(S.own)details='<div class="pdMine">'+esc(j.name)+'</div>'+details
       }
       if(h<0&&p.part&&!S.shot)details+=`<button data-pd="mine" class="pdMix pdOwn">${icon('cube')}<span>Your part · ${esc(p.part.name)}</span>${icon('right')}</button>`;
       if(h<0)details+=`<button data-pd="mix" class="pdMix">${icon('layers')}<span id="pdMix"></span>${icon('right')}</button><div id="pdTap">Select a hall to inspect its machines</div>`;
    }
    str('pdSide',shell(tag,title,body,details,actions));
    if(o==='stock'&&S.rejected)ui.querySelector('[data-pd="base.1"]').disabled=true;
    if(o==='mesh')txt('pdFileName',mesh.name);if(o==='production'&&S.released)txt('pdTap','Hall labels show stations on this order');
    txt('pdViewName',view);el('pdLabels').innerHTML='';focusKey='';
    controls();dirty=false
 }


 const para=(title,v)=>`<h3>${title}</h3><p>${v}</p>`;

 function mixTable(){
    const groups=new Map(),active=new Set();
    for(const e of S.sample)if(e)for(let i=0;i<e.qty;i++){
      const u=variantFor(e,i);
      let g=groups.get(u.name);
      if(!g){g={name:u.name,ids:new Set(),pieces:0,bays:new Set(),tint:u.color};groups.set(u.name,g)}
      g.ids.add(u.id);active.add(u.id);g.pieces++;g.bays.add(e.n)
    }
    return {active:active.size,groups:[...groups.values()].sort((a,b)=>b.pieces-a.pieces)}
 }
 function mixPanel(){
    let m=mixTable();
    return `<p>At this instant, ${fmt(S.count)} stations hold ${fmt(S.parts)} workpieces across ${fmt(m.active)} target geometries. Variants share a shape but differ in size or thickness. Finish and orientation don’t count as new designs.</p>
    <p>Choose a family to inspect a loaded fixture. The simulation pauses on that batch.</p>
    <div class="pdRoster">${m.groups.map(g=>{
      const n=[...g.bays].sort((a,b)=>{let order=['cnc','polymer','metal','laser','inspect','assembly','finish','ship','stock'];return order.indexOf(S.sample[a].kind)-order.indexOf(S.sample[b].kind)})[0];
      return `<button data-pd="inspect.${n}">
      <i style="background:#${g.tint.toString(16).padStart(6,'0')}"></i><span>${g.name}<small>${station(n)} · ${titles[S.sample[n].kind]}</small></span><span>${fmt(g.pieces)} pcs<small>${fmt(g.ids.size)} variants</small></span>${icon('right')}</button>`
    }).join('')}</div>`
 }
 function chart(a){
    const span=Math.ceil(a.baselineEnd/120)*120;
    let variant=(lots,label,stop)=>{
      let list=lots.map(l=>l.end).sort((x,y)=>x-y);
      let pts=list.map((v,i)=>[v/span*300,92-83*(i+1)/list.length].join(',')).join(' ');
      return `<div class="pdPlot"><span>${label}</span><b>${clock(stop)}</b></div><svg class="pdCurve" viewBox="0 0 300 96" preserveAspectRatio="none" aria-label="${label} cumulative output"><path d="M0,9H300 M0,50H300 M0,92H300" stroke="#ffffff24" fill="none"/><polygon points="0,92 ${pts} ${stop/span*300},92" fill="currentColor" opacity=".1"/><polyline points="0,92 ${pts}" fill="none" stroke="currentColor" stroke-width="2"/>${span>960?`<path d="M${960/span*300},1 v93" stroke="#ffc581" stroke-dasharray="3,3"/>`:''}</svg>`
    };
    return `<h3>Completed wrists over time</h3><div class="pdGraphs">${variant(a.staticLots,'Fixed queue',a.baselineEnd)}${variant(a.lots,'Adaptive queue',a.end)}</div><div class="pdPlot"><span>Order entry</span><span>${span>960?'Amber line · 16h pickup':''}</span><span>+${span/60}h</span></div>`
 }



 function sourceReview(p){
    let m=p.material;
    return `<p>The sample drawing permits a bore from 39.98 to 40.02 mm. Try a different inspection result for the WR-200 inventory or push back the aluminum deliveries.</p>
    <h3>Stocked preform inspection</h3>`+
    segment([[0,'Ø40.01 · Pass'],[1,'Ø40.06 · Hold']],+S.rejected,'reject')+
    (S.rejected?'<p class="warning">0.04 mm over the upper limit. Cutting cannot restore missing metal. Quarantine all 960 preforms pending review and machine from blanks.</p>':'<p>The bore fits. Check the material record and bolt pattern before reserving the preforms.</p>')+
    '<h3>Supplier delay</h3>'+segment([[0,'On time'],[120,'+2 hours'],[240,'+4 hours']],S.delay,'delay')+
    rows([['First outside delivery',m.deliveries.length?clock(m.deliveries[0].at):'None needed'],
       ['Blanks to buy',fmt(m.buy)],['Machine hours · CNC',((m.bases*22+(S.qty-m.bases)*57)/720).toFixed(1)+' h'],
       ['Projected finish',clock(p.end),p.end<=960?'mint':'amber'],['16h deadline',clock(Math.abs(p.end-960))+(p.end<=960?' early':' late')]])+
    '<p>Machine hours add up time across all mills. The last unit depends on delivery, competing jobs and downstream availability.</p>'+
    act('close','Use this plan','check')
 }
 function bidReview(j){
   const fit=j.ops.find(o=>o.kind==='assembly'),members=j.legs.filter(l=>l.to===fit.n).sort((a,b)=>a.end-b.end),lim=members.at(-1);
   const names={Hardware:'Motor kit',Body:'Inspected flange',Cover:'Printed cover'};
   return '<h3>Why '+hall(j.hall)+'?</h3><p>Compare the earliest finish for this lot at each eligible hall, including occupied machines and rail transfers. Break ties by starting later to reduce time in process.</p>'+
    '<div class="offers">'+j.offers.map((o,i)=>`<div class="${i===0?'won':''}"><span>${hall(o.hall)}</span><div><b style="left:${100*o.start/j.offers.at(-1).end}%;width:${100*(o.end-o.start)/j.offers.at(-1).end}%"></b></div><span>${clock(o.end)}</span></div>`).join('')+
    '</div><p>Bars span the first operation through dispatch. Each hall gets a fresh estimate for the next lot.</p>'+
    '<h3>When can assembly start?</h3>'+rows(members.map(l=>[names[l.branch]+' arrives',clock(l.end)]).concat([['Bench '+bays[fit.n%18].id+' starts',clock(fit.start),'mint']]))+
    '<p>'+names[lim.branch]+' arrives last. '+(fit.start>lim.end?`The completed kit waits ${fit.start-lim.end} minutes for a bench. The scheduler leaves it in a buffer so the rail can serve other jobs.`:'The assembly bench is available immediately.')+'</p>'
 }


 function open(key){
    dlg.dataset.page=key;
    let a=S.adapt,p=S.plan,m=p.material,n=S.qty,j=selected(),body='',head='';
    if(key==='mix'){
       head='On the floor now';body=mixPanel()
    }else if(key==='analysis'){
       head='Read the design package';
       body=para('01 · Interpret the assembly','The motor pilot locates the flange. Four M6 screws hold it. The cover protects the cable. Reading the drawing alongside the assembly separates the surfaces that locate parts from the surfaces that simply provide clearance.')+
        rows([['Adapter','Ø120 × 20 mm'],['Material','6061-T6 aluminum'],['Bore limits','39.98–40.02 mm'],['Bolt pattern','4 holes · Ø98 mm circle'],['Cable exit','Front · 16 × 10 mm']])+
        para('02 · Reject an incompatible route','A polymer printer can make the cover. It cannot substitute for the specified aluminum part. A rough blank still needs a controlled machining and inspection sequence for the pilot bore.')+
        para('03 · Prove the revision','Match the notch to the motor connector and check clearance against the clamp and bolt holes. A missing datum, conflicting revision or unspecified tolerance sends the drawing back for review before release.')+
        para('What the demo knows','The sample uses a prepared drawing and annotated 3D model. A local STL can be measured here, but a mesh does not establish design intent or certify a process.')
    }else if(key==='materials'){
       head='Buy, make or adapt';
       body=sourceReview(p)+'<h3>Full parts list</h3>'+`<p>Material requirements for ${fmt(n)} assemblies in ${p.lots.length} lots. All inventory and supplier lead times are scenario inputs.</p>`+
        rows([['WR-200 preforms reserved',fmt(m.bases)],['6061 blanks reserved',fmt(m.blanks)],['Ø124 × 24 blanks to buy',fmt(m.buy)],['Printed polymer covers',fmt(n)],['Stock motors',fmt(n)],['M6 screws',fmt(m.bolts)]])+
        para('Material release','Verify alloy and temper certificates, revision, dimensions and lot traceability. The example assumes enough motors, approved filament and screws on hand. Purchased blanks enter the schedule when received.')+
        (m.deliveries.length?'<h3>Modeled inbound deliveries</h3>'+rows(m.deliveries.map((d,i)=>['Batch '+pad(i+1)+' · '+fmt(d.qty)+' blanks','T + '+clock(d.at)])):'<p>No additional aluminum delivery needed.</p>')+
        para('Why keep a common preform?','A matching bore and bolt circle leave just the notch to machine. This model budgets 22 minutes per 12-piece fixture for that route, versus 57 minutes from blank stock. Those savings help only while milling limits output.')
    }else if(key==='instructions'){
       head='A machine-specific job packet';
       body=`<p>Example release for ${j.code}. The planner selects approved operations and binds each one to a machine, a time window and a quality check.</p>`+
        rows(j.ops.map(e=>[station(e.n)+' · '+titles[e.kind],clock(e.start)+' – '+clock(e.end)]))+
        bidReview(j)+para('Generate and check','The planner would map the drawing to features, retrieve a qualified fixture and tool set, then build a program for the selected controller. A new setup needs collision checks, a dry run and a first article before repetitive work.')+
        para('Machine the aluminum',j.source==='base'?'Use the WR-200 locator, register the pilot, clock the cable face and cut the new clearance notch. Recheck the pilot and notch after unclamping.':'Face the blank, establish the pilot, machine the pattern and finish the notch. Check the pilot, four-hole pattern and clearance against revision B.')+
        '<h3>Carrier handoffs</h3>'+rows(j.legs.map(l=>[l.branch+' · '+bays[l.from%18].id+' → '+bays[l.to%18].id,clock(l.start)+' – '+clock(l.end)]))+
        para('Assemble and verify','Stage the motor and screws. Match the released flange and printed cover by lot ID. Align the connector, seat the stack and tighten to the approved specification. Hold a kit if the parts, readings or fastener record disagree.')+
        para('Teach a new operation','For an unfamiliar grasp, record a supervised demonstration and test candidate motions against variations in pose. Validate grip, slip, clearance and recovery on trial stock. Only versioned, approved skills can enter the production library. Feed measured outcomes back into the next estimate.')+
        '<small>Illustrative instructions. This simulation neither trains a model nor generates executable machine code.</small>'
    }else if(key==='trade'){
       head='Who waits for the rush order?';let diff=movedExample(a);
       body=`<p>Both schedules start with the same resources and material arrivals. Jobs already released keep their reservations. The adaptive plan can move future orders that have scheduling flexibility.</p>`+
        rows([['Fixed queue',clock(a.baselineEnd)],['Adaptive queue',clock(a.end),'mint'],['Rush time recovered',clock(a.baselineEnd-a.end)],['Existing batches protected',fmt(a.committed)],['Future operations moved',fmt(a.moved)+' / '+fmt(a.prebooked)],['Flexible orders finishing later',fmt(a.delayed)+' / '+fmt(a.prebookedOrders),'amber'],['Largest shift',clock(a.maxDelay),'amber']])+
        (a.part?rows([['Your part · '+a.part.code,clock(a.part.start)+' – '+clock(a.part.end),'amber']])+'<p>The CAD lab reserved these slots first. Both plans route the rush order around them.</p>':'')+
        chart(a)+(diff?'<h3>One booking that moves</h3><p>'+diff.to.code+' · '+diff.to.branch+' · '+titles[diff.to.kind]+'</p>'+rows([['Fixed · '+station(diff.from.n),clock(diff.from.start)+' – '+clock(diff.from.end)],['Adaptive · '+station(diff.to.n),clock(diff.to.start)+' – '+clock(diff.to.end),'amber']]):'')+
        para('The limit is customer slack','This model assumes those later completions are allowed. In production each delay would need to fit an agreed delivery window. Otherwise FORGE would reserve more capacity or quote a later pickup.')+
        '<h3>Rush units by hall</h3>'+rows(a.allocation.map((qty,i)=>['Hall '+pad(i+1),fmt(qty)+' units']))+
        '<h3>Test capacity loss at order entry</h3><p>Recalculate from release with one hall draining prior work and accepting no new jobs.</p>'+segment([[-1,'All halls'],[4,'H05 offline'],[8,'H09 offline']],S.offline,'offline')
    }else if(key==='manifest'){
       head='Dispatch manifest';
       body=`<p>WR-204 · Revision B. Each finished lot has its own release time. This final shipment scene represents the last carrier departure.</p>`+
        rows([['Total accepted',fmt(n)+' units'],['First lot ready',clock(Math.min(...p.lots.map(l=>l.end)))],['Final lot ready',clock(p.end)],['Pickup window','16h 00m'],['Plan',S.compare?'Fixed':'Adaptive']])+
        para('What travels with each unit','The release record links the order and revision to material origin, fixture, program revision, inspection results and assembly checks. The example assumes all sampled parts pass.')+
        '<h3>Trace a released lot</h3>'+lotList()
    }else if(key==='lots'){
       head='Track any lot';
       body=`<p>Jump to the reserved time for one of ${p.lots.length} lots of twelve. The floor keeps running around it.</p>`+lotList()
    }else{
       head='How the model works';
       body=para('One order, nine halls','The WR-204 package is an authored example. The CAD review, program selection and learning steps illustrate the proposed FORGE AI. The order scheduler runs locally in your browser.')+
       para('The live campus','The simulation groups parts into twelve-position fixtures. Each occupied position counts as one part in process. Background lots contain related geometric variants. The campus shows 162 stations and uses representative, enlarged workpieces so they stay visible.')+
       para('How the plan changes','Every lot competes for machine time. FORGE tests the next available slots in each eligible hall, reserves handoffs and waits for all components before assembly. The fixed queue holds future bookings. The adaptive queue prioritizes the rush job over flexible future work.')+
       para('Model boundaries','Times, demand, pass rates, permissions and supplies are illustrative. The campus reserves machine and rail windows. One carrier represents a batch and the animations illustrate tile travel. Explore models individual tile conflicts in a single hall. The factory model does not verify physical motions or issue real purchase orders.')+
       button('floor','Explore one hall','cube','pdText')
    }
    dlg.innerHTML=`<div class="planH"><span class="mono">FORGE · Concept simulation</span>${plain('close','close','Close details')}</div><h2>${head}</h2>${body}`;
    if(!dlg.open)dlg.showModal();dlg.scrollTop=0
 }
 function lotList(){
    return '<div class="lotList">'+S.plan.lots.map((j,i)=>`<button data-pd="lot.${i}"><b>${j.code}</b><span>${hall(j.hall)} · ${j.source==='base'?'Preform':j.source==='blank'?'Blank':'Supplier'}</span><em>${clock(j.end)}</em>${icon('right')}</button>`).join('')+'</div>'
 }
 function trackPart(t){S.own=true;track(S.trace,t)}
 function track(i,t){
    S.trace=i;let j=selected();S.released=true;S.shot=null;S.leg=null;S.force=null;
    if(S.mode!=='production'){let own=S.own;step('production');S.own=own}
    S.minute=t??j.start;S.focus=j.hall;S.selected=-1;S.tracking=true;S.playing=true;S.releaseAge=10;S.auto=false;dirty=true;reset()
 }
 function key(k){
    if(k===' '){
       if(S.p>=1){if(S.mode==='production'){S.minute=0;S.releaseAge=0;S.released=true;S.tracking=false;focus()}else stageAge=0;S.playing=true;S.p=0}
       else S.playing=!S.playing;
       controls()
    }else if(k==='r')reset();
    else if(k==='ArrowRight')nav(1);else if(k==='ArrowLeft')nav(-1)
 }
 async function localFile(f){
    let serial=++loaded;
    if(!f)return;
    let message=el('pdError');message.hidden=false;message.textContent='Checking geometry locally…';
    try{
       let result=await inspectMesh(f);if(serial!==loaded)return;
       mesh=result;world.production().modelIn(mesh.geometry);
       message.hidden=true;step('mesh')
    }catch(e){message.textContent=e.message||'Unable to read mesh.';setTimeout(()=>{if(serial===loaded)message.hidden=true},5100)}
 }
 el('pdFile').onchange=e=>{localFile(e.target.files[0]);e.target.value=''};
 function command(e){
    let target=e.target.closest('[data-pd]');if(!target){if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close();return}
    const [k,v]=target.dataset.pd.split('.'),i=Number(v);
    if(dlg.open&&!['reject','delay'].includes(k))dlg.close();
    if(['policy','offline','wide','hall','prevbay','nextbay','qty'].includes(k))S.auto=false;
    switch(k){
     case 'close':return;
     case 'inspect':S.auto=false;S.playing=false;return focus(Math.floor(i/18),i);
     case 'file':makeOne();return document.getElementById('pxFile').click();
     case 'start':S.delay=0;S.rejected=false;S.useBases=true;S.offline=-1;S.released=false;S.compare=false;S.trace=0;retrieve();return step('submit');
     case 'upload':S.auto=true;S.compare=false;S.trace=0;S.released=false;retrieve();return step('analyze');
     case 'qty':S.qty=i;S.trace=0;retrieve();dirty=true;break;
     case 'reject':case 'delay':
       if(k==='reject'){S.rejected=!!i;S.useBases=!S.rejected}else S.delay=i;
       S.trace=0;S.compare=false;stageAge=0;S.p=0;S.playing=true;retrieve();dirty=true;open('materials');break;
     case 'base':if(S.rejected&&i)return;S.useBases=!!i;stageAge=0;S.p=0;S.playing=true;retrieve();dirty=true;break;
     case 'prev':return nav(-1);
     case 'next':return nav(1);
     case 'release':return release(true);
     case 'wide':if(S.tracking&&S.minute>=selected().end)S.playing=true;return focus();
     case 'hall':return focus(S.focus);
     case 'floor':return explore();
     case 'policy':
       if(S.compare===!!i)break;S.compare=!!i;retrieve();S.minute=Math.min(S.minute,S.plan.end);S.releaseAge=10;S.playing=S.minute<S.plan.end;focus();break;
     case 'offline':
       S.offline=i;S.compare=false;retrieve();S.minute=0;S.releaseAge=0;S.playing=true;focus();break;
     case 'mine':return trackPart(S.released&&S.minute<S.plan.part.end?Math.max(S.minute,S.plan.part.start):undefined);
     case 'lab':return lab();
     case 'track':S.own=false;if(S.sample[S.selected]?.own)return trackPart(S.minute);if(S.shot&&S.shot.lot>=0)return track(S.shot.lot,S.minute);return track(S.sample[S.selected]?.hero?S.sample[S.selected].lot:0);
     case 'lot':S.own=false;return track(i);
     case 'op':{
        let o=selected().ops[i];S.minute=o.start;S.playing=true;S.focus=Math.floor(o.n/18);S.selected=o.n;S.force=o;reset();break
     }
     case 'prevbay':case 'nextbay':{
        let d=k==='prevbay'?-1:1;if(S.selected>=0)return focus(S.focus,S.focus*18+(S.selected%18+d+18)%18);return focus((S.focus+d+9)%9)
     }
     case 'speed':{let levels=[.25,.5,1,2,4];S.speed=levels[(levels.indexOf(S.speed)+1)%levels.length];break}
     case 'phase':
       S.auto=false;if(i<=4){S.released=false;S.compare=false;S.trace=0;retrieve()}else S.released=true;return step(stages[i]);
     case 'play':return key(' ');
     case 'reset':return reset();
     case 'auto':S.auto=!S.auto;
       if(S.auto){if(S.p>=1&&S.mode!=='submit')nav(1,true);else if(S.mode==='production')focus();S.playing=true}
       else if(S.shot)focus(S.focus,S.selected);
       break;
     default:return open(k)
    }
    controls()
 }
 ui.onclick=dlg.onclick=command;
 const scene=el('scene'),active=()=>document.body.classList.contains('producing')&&!document.body.classList.contains('walking');
 scene.addEventListener('pointerdown',e=>{if(active()&&S.mode==='production')prevDown=[e.clientX,e.clientY]});
 scene.addEventListener('pointerup',e=>{
    let a=prevDown;prevDown=null;
    if(!active()||!a||Math.hypot(e.clientX-a[0],e.clientY-a[1])>5||S.mode!=='production'||!S.settled)return;
    let n=world.production().cast(e.clientX,e.clientY,S.focus);if(!Number.isFinite(n)||n<0)return;
    S.auto=false;if(S.focus<0)focus(n);else focus(Math.floor(n/18),n)
 });
 for(let kind of ['dragover','drop'])window.addEventListener(kind,e=>{if(!active()||!['submit','mesh'].includes(S.mode))return;e.preventDefault();if(kind==='drop')makeOne(e.dataTransfer.files[0])});
 q.oninput=()=>{
    let u=+q.value/10000;S.auto=false;S.playing=false;S.p=u;
    if(S.mode==='production'){
       if(S.shot)focus();if(!S.released){S.released=true;dirty=true}S.releaseAge=10;
       if(S.tracking){let j=selected();S.minute=j.start+(j.end-j.start)*u;S.force=null}
       else S.minute=S.plan.end*u
    }else stageAge=times[S.step]*u;
    controls()
 };


 function trackState(){
    const j=selected(),t=S.minute;
    let a=j.ops.find(o=>o.start<=t&&o.end>t),l=j.legs.find(l=>l.start<=t&&l.end>t);
    if(S.force&&S.force.start<=t&&S.force.end>t)a=S.force;else S.force=null;
    if(!S.force&&l&&l.branch==='Body'&&a?.kind==='polymer')a=null;
    S.leg=a?null:l;
    let n=a?.n??l?.from??-1;
    if(n!==S.selected){S.selected=n;reset()}
    S.note=a?`${station(a.n)} · ${titles[a.kind]}`:l?`${l.branch} · ${bays[l.from%18].id} → ${bays[l.to%18].id}`:t>=j.end?j.held?'Held at inspection · No packing slot':S.own?'Your part is ready to ship':'Lot released to dispatch':S.own?'Buffer · Waiting for its reserved slot':'Kit buffer · Waiting for a slot';
    if(t>=j.end&&S.playing){S.playing=false;controls()}
 }
 function tick(dt){
   let d=S.playing?dt*S.speed:0;S.clock+=d;stageAge+=d;
   if(S.mode==='production'){
      let p=S.plan;
      if(!S.released){
        S.minute+=d*3.4;if(S.minute>=-1)S.minute=-53;
        S.p=0;
        if(S.auto&&stageAge>=6)release(true)
      }
      if(S.released){
        S.releaseAge+=d;
        let j=selected(),lo=S.tracking?j.start:0,hi=S.tracking?j.end:p.end;
        let rate=S.tracking?(S.leg?1.1:S.selected<0?9:2.8):p.end/65;
        const directed=S.auto&&!S.tracking&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(directed){
          const score=S.score;
          rate=S.minute<score.first?score.first/7:S.shot?.pace??score.speed;
        }
        S.minute=clamp(S.minute+d*rate*(S.releaseAge<2.8?.24:1),hi);
        S.p=clamp((S.minute-lo)/(hi-lo));
        if(directed&&S.playing){
          const score=S.score;
          let shot=(S.minute>=score.last?score.extra:score.cuts).find(c=>S.minute>=c.start&&S.minute<c.end);
          if(!shot&&S.minute>=score.first&&S.minute<score.last){
            score.wait??={n:-1,h:score.h,lot:score.lot,code:score.code,pace:Math.max(6,score.speed),headline:'Hold the pallet',description:'The next station is reserved. This lot waits in a buffer while other jobs finish their operations.'};
            shot=score.wait
          }
          if(shot!==S.shot&&(shot||S.shot)){
            focus(shot?.h??-1,shot?.n??-1);S.shot=shot;S.leg=shot?.leg;
          }
        }
        if(S.tracking)trackState();
        else if(S.p>=1&&S.playing){
          if(S.auto){step('dispatch');return}
          S.playing=false;dirty=true;controls()
        }
      }
      if(S.finished!==(S.p>=1)){S.finished=S.p>=1;dirty=true}
      S.sample=p.sample(S.minute);S.hallLoad=Array(9).fill(0);S.busy=Array(9).fill(0);
      let count=0,parts=0,hero=0,shipped=0;
      for(let e of S.sample)if(e){
         let h=Math.floor(e.n/18);if(e.hero){S.hallLoad[h]+=e.qty;hero+=e.qty}
         count++;parts+=e.qty;S.busy[h]+=e.qty
      }
      for(let j of p.lots)if(j.end<=S.minute)shipped+=j.qty;
      S.shipped=shipped;S.count=count;S.parts=parts;S.hero=hero;
      let frameKey=Math.floor(S.minute)+':'+S.qty+':'+S.compare+':'+S.offline+':'+S.useBases+':'+S.delay;
      if(S.focus<0&&frameKey!==S.mixKey){S.variants=mixTable().active;S.mixKey=frameKey}
   }else{
      S.p=clamp(stageAge/times[S.step]);
      if(S.p>=1&&S.playing){
          if(S.auto&&S.step<5&&S.mode!=='mesh'){if(S.mode==='submit')S.released=false;nav(1,true);if(S.mode==='production')tick(0)}
          else if(!['submit','mesh'].includes(S.mode)){S.playing=false;controls()}
      }
   }
 }
 function pinPart(){
    const pin=el('pdPin'),mine=S.mode==='production'&&S.released&&S.mine;
    if(!mine||S.selected>=0&&!S.tracking||S.tracking&&!S.own){pin.hidden=true;return}
    const [x,y,away]=world.project(mine.point);
    if(!pin.textContent)pin.textContent='Your part';
    pin.hidden=away||x<18||x>innerWidth-18||y<74||y>innerHeight-96;
    pin.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-130%)`
 }
 function mapLabels(){
    const show=S.mode==='production'&&S.settled&&!world.free&&S.selected<0&&!S.tracking;
    const pins=el('pdLabels');pins.hidden=!show;if(!show)return;
    let id=S.focus<0?'all':String(S.focus);
    if(id!==focusKey){
      focusKey=id;
      pins.innerHTML=S.focus<0?S.busy.map((n,h)=>'<button data-hall="'+h+'"></button>').join(''):bays.map(b=>'<button data-bay="'+b.i+'"></button>').join('');
      for(let [i,b] of [...pins.children].entries())b.onclick=()=>{S.auto=false;S.focus<0?focus(i):focus(S.focus,S.focus*18+i)}
    }
    let phone=innerWidth<=680&&innerHeight>innerWidth,all=S.focus<0;
    for(let [i,b] of [...pins.children].entries()){
       let at=all?hallOrigin(i).add(V(0,2,-9.3)):centerOf(S.focus*18+i).add(V(0,1.46,-1.45));
       let [x,y,away]=world.project(at),e=S.sample[S.focus*18+i],down=i===S.offline;
       let load=S.hallLoad[i]/12;
       let label=all?hall(i)+(down?' ×':!S.released?'':' · '+load+(phone?'':'/18')):bays[i].id;
       if(all)b.style.setProperty('--load',(S.released?load/18*100:0)+'%');
       if(b.textContent!==label)b.textContent=label;
       b.title=all?fmt(S.busy[i])+' in process · '+(S.released?S.plan.allocation[i]+' assigned · '+load+' rush stations':'Inspect hall'):titles[bays[i].kind];
       b.classList.toggle('active',all?S.released&&S.hallLoad[i]>0:!!e?.hero);
       b.classList.toggle('down',all&&down);
       b.hidden=away||x<18||x>innerWidth-18||y<74||y>innerHeight-96;
       b.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`
    }
 }
 function paint(){
    if(dirty)content();
    const live=S.mode==='production',draw=S.mode==='analyze'||S.mode==='program',scan=el('pdScan');
    scan.hidden=!draw;let clockNow=clock(S.minute);
    if(draw){
       let phase=clamp(Math.floor(S.p*(S.step===1?3:4)),S.step===1?2:3);
       let labels=S.step===1?['Register pilot bore','Check bolt pattern','Resolve cable access']:['Locate and clamp','Verify tool clearance','Stage the motor kit','Simulate assembly'];
       scan.querySelector('span').textContent=labels[phase];
       scan.firstElementChild.style.setProperty('--s',S.p*100+'%');
       ui.querySelectorAll('.pdChecks .pdRows>div').forEach((o,i)=>o.classList.toggle('is-lit',i<=phase))
    }
    let stamp=live?(S.released?clockNow+' / '+clock(S.tracking?selected().end:S.plan.end):'Before order'):names[S.step]+' · 0'+(S.step+1);
    txt('pdStamp',stamp);q.value=Math.round(S.p*10000);q.style.setProperty('--v',S.p*100+'%');
    if(!live){
       if(S.mode==='dispatch'){
          const header=ui.querySelector('#pdSide h2'),title=S.p>.81?'Order shipped':S.p>.52?'Seal the truck':'Ready for pickup';
          if(header.textContent!==title)header.textContent=title
       }
       el('pdLabels').hidden=el('pdPin').hidden=true;return
    }
    mapLabels();pinPart();txt('pdMix',fmt(S.variants)+' design variants');
    let h=S.shot?-1:S.focus,cn=S.selected,one=cn>=0;
    txt('pdTotal',fmt(h<0?S.parts:S.busy[h]));txt('pdMachines',S.count+' / 162');txt('pdActive',fmt(h<0?S.hero:S.hallLoad[h]));
    if(S.tracking){
       txt('pdLotNow',S.note);
       let j=selected();
       ui.querySelectorAll('.pdMini button').forEach((b,i)=>{let o=j.ops[i];b.classList.toggle('is-lit',o.start<=S.minute&&o.end>S.minute);b.classList.toggle('done',o.end<=S.minute)})
    }else if(h>=0){
       let a=S.sample[cn],msg=one?a?.own?`Your part ${a.code} holds this station. ${clock(a.end-S.minute)} left in this operation.`:a?`${a.code} · ${a.qty} ${a.branch.toLowerCase()} units. ${clock(a.end-S.minute)} left in this operation.`:'Station ready. The next batch needs a free machine and a clear handoff.':`${S.busy[h]/12} active stations. ${S.released?fmt(S.plan.allocation[h])+' wrists assigned to this hall. ':''}Select a machine to see its batch.`;
       txt('pdMachine',msg)
    }else if(S.released){
       txt('pdShipped',fmt(S.shipped)+' / '+fmt(S.qty));
       el('pdFill').style.width=S.shipped/S.qty*100+'%';
       let plan=S.plan,time=S.minute,mat=plan.material;
       let inbound=mat.deliveries.find(d=>d.at>time);
       let note=S.p===1?'Last unit released. '+(plan.end<=960?'Pickup window met.':'Pickup window missed.'):S.releaseAge<2?'Order received. Locking existing jobs.':S.releaseAge<5?S.compare?'Preserving every prior reservation.':fmt(plan.moved)+' future operations rescheduled.':S.releaseAge<9?`${fmt(plan.committed)} existing batches keep their slots.`:inbound&&time%120<60?'Next delivery · '+inbound.qty+' blanks at '+clock(inbound.at):`${clock(plan.end)} to finish · ${plan.end<=960?'within':'outside'} the 16h window.`;
       txt('pdDecision',note)
    }
 }
 const fresh=()=>Object.assign(S,{qty:2400,useBases:true,rejected:false,delay:0,offline:-1});
 const save=()=>{const {qty,useBases,rejected,delay,offline}=S;return {qty,useBases,rejected,delay,offline}},restore=v=>Object.assign(S,v);
 return {enter,paint,tick,key,release,fresh,save,restore}

}
