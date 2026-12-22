import {bays,byId,recipes,simTime,titles,makeSchedule} from './dispatch.js';
import {V} from './parts.js';
const views=[
 ['floor','Floor','Production floor',''],
 ['flow','Order flow','One order in motion',''],
 ['aisle','Aisle view','Inside the hall',''],
 ['tiles','Powered tiles','A route for every pallet','Two sets of rollers send a carrier straight ahead or sideways. The scheduler reserves each intersection for the exact moment this load crosses it.'],
 ['rail','Rail hand','One arm, two machines','One carriage travels between two stations. It grips the standard carrier, lifts it clear of the tracks and sets it on the next dock. Both transfers need a free arm.'],
 ['stock','Stock','Material on demand','A retrieval tower stages blanks, covers and bought-in hardware. If a required kit is missing, there’s no point tying up a machine downstream.'],
 ['cnc','CNC','Five-axis machining','The fixture locates the blank while the table presents each face to the cutter. A second mill can take over only if its tooling, fixture and inspection plan match.'],
 ['laser','Laser','Cut from sheet','A moving head follows the flat pattern. Stock thickness and sheet size limit which cutters can run it. The edges still need finishing before assembly.'],
 ['metal','Metal print','Channels inside metal','A recoater spreads powder. The laser fuses one section at a time across the build plate. After cooling and powder removal, the sealing faces still need machining.'],
 ['polymer','Polymer','Six beds, one footprint','Stack lighter printers vertically. Split covers across beds while the aluminum bodies are cut elsewhere. Time the last cover to reach assembly with its matching kit.'],
 ['finish','Finishing','Prepare the surface','Remove rough edges and clean the workpiece before it goes to precision inspection. A printed manifold and a cut sheet require different finishing programs.'],
 ['inspect','Inspection','Measure before release','The probe checks critical surfaces against the drawing. An out-of-tolerance feature holds the lot for review. Only accepted parts can move into the kit.'],
 ['assembly','Assembly','Bring the kit together','A bench needs every input. A finished housing waits in a buffer until the inserts arrive. FORGE reserves assembly against the last arrival.'],
 ['robot','Humanoids','Work at a human bench','A two-handed robot handles a carton at an ordinary packing bench. The overhead arms keep doing the repetitive, precisely located pallet moves.'],
 ['ship','Dispatch','The last handoff','Match the carton to its order, material lot and inspection record. The dispatch station stages accepted units for the carrier pickup.'],
 ['campus','Expansion','Nine connected halls','Repeat the layout where demand justifies it. The next bottleneck could be a shared inspection bench, a supplier or a pickup window. Each new hall must qualify its own processes.']
];
const entries=Object.fromEntries(views.map(v=>[v[0],v]));
const $=id=>document.getElementById(id),put=(id,str)=>{let el=$(id);if(el.textContent!==str)el.textContent=str};
export function installFloor({launch,world,reset,icon,audio,jump,hide}){
 let E,S,version='',mark='',modal=$('plantDialog'),ui=$('worldUI'),restore=false,pre=null,lastBtn='',hit=null;
 const ctl=(id,txt,g)=>'<button id="'+id+'" title="'+txt+'" aria-label="'+txt+'">'+icon(g)+'</button>';


 ui.innerHTML=`<div class="factoryHead">
   <div><div class="mono fLabel" id="fMeta"></div><h2 id="fTitle"></h2><div id="fStats"></div><button id="fOpenFlow"></button></div>
   <div class="fActions"><button id="fMass">${icon('grid')}<span>Live campus</span></button><button id="fPlan">${icon('layers')}<span>Order plan</span></button>${ctl('fRoutes','Show or hide routes','focus')}${ctl('fRecenter','Reset camera','reset')}</div>
 </div>
 <div id="fPins"></div><div id="fFlow"></div><div id="fGate"></div>
 <div id="fExplain"><div id="fCopy"></div><div id="fExtra"></div></div>
 <section id="fTransport">
  <div id="fRun">
   <button id="fBack" aria-label="Back to floor">${icon('left')}Floor</button>
   <button id="fFollow"></button>
   <button id="fStress"></button>
   <span id="fInfo"></span>
   <div id="fPlayback">${ctl('fPrev','Previous transfer','prev')}${ctl('fPlay','Pause simulation','pause')}${ctl('fNext','Next transfer','next')}
   <span id="fTime"></span>
   <input type="range" id="fScrub" aria-label="Simulation time" min="0" max="1000" step="1">
   <button id="fRate" aria-label="Simulation speed">1×</button></div>
  </div>
  <div id="fStrip">${ctl('fLeft','Earlier views','left')}<div id="fViews">${views.map(([k,title],i)=>`<button data-view="${k}">${i===0?icon('cube'):k==='campus'?icon('grid'):''}${title}</button>`).join('')}</div>${ctl('fRight','Later views','right')}</div>
 </section>`;
 const by=id=>$(id),click=(id,fn)=>$(id).onclick=fn;
 function enter(){
    E=world.plant();S=E.S;
    E.resetMotion();version='';mark='';lastBtn='';
    if(S.lens!=='floor'||S.done)E.select('floor');
    if(S.t<S.plan.start)E.seek(.07);
    S.playing=true;
 }
 function switchTo(f){reset();f();audio();version='';mark=''}
 function view(k,b){switchTo(()=>E.select(k,b))}
 function follow(i){switchTo(()=>E.follow(i))}
 function replan(o){switchTo(()=>{E.replan(o);S.routes=true})}
 function key(k){
   if(k===' ')return E.toggle();
   if(k==='r')return reset();
   let d=k==='ArrowLeft'?-1:1;
   if(S.follow)return S.stage+d<0?view('floor'):follow(S.stage+d);
   let i=views.findIndex(v=>v[0]===S.lens);
   view(views[(i+views.length+d)%views.length][0])
 }
 function scroll(){
   let v=$('fViews');$('fLeft').disabled=v.scrollLeft<3;
   $('fRight').disabled=v.scrollWidth-v.clientWidth-v.scrollLeft<3;
   $('fStrip').classList.toggle('overflowing',v.scrollWidth>v.clientWidth+1||v.scrollWidth>by('fStrip').clientWidth)
 }
 click('fLeft',()=>$('fViews').scrollBy({left:-$('fViews').clientWidth*.7,behavior:'smooth'}));
 click('fRight',()=>$('fViews').scrollBy({left:$('fViews').clientWidth*.7,behavior:'smooth'}));
 $('fViews').onscroll=scroll;window.addEventListener('resize',()=>{if(S)scroll()});
 $('fViews').onclick=e=>{let k=e.target.closest('[data-view]');if(k)view(k.dataset.view)};
 click('fPlay',()=>E.toggle());click('fFollow',()=>S.follow?view('floor'):follow(0));click('fBack',()=>view('floor'));
 click('fStress',()=>replan({issue:S.issue==='none'?'machine':S.issue==='machine'?'tile':'none'}));
 click('fNext',()=>key('ArrowRight'));click('fPrev',()=>key('ArrowLeft'));
 click('fRate',()=>{let levels=[.5,1,2,4];S.speed=levels[(levels.indexOf(S.speed)+1)%4];put('fRate',S.speed+'×')});
 click('fRecenter',reset);
 click('fRoutes',()=>{S.routes=!S.routes;mark=''});
 $('fScrub').oninput=e=>{
   let f=Number(e.target.value)/1000;
   if(S.shot){S.playing=false;S.t=S.shot.start+f*(S.shot.end-S.shot.start)}
   else {let prev=S.lens;E.seek(f);S.lens=S.tab=prev}
 };
 click('fPlan',planner);click('fOpenFlow',()=>view('flow'));
 function copy(){
    let k=S.lens,b=S.focus,r=S.plan.chosen,floor=k==='floor',wide=floor||k==='campus'||k==='flow',h=entries[k];
    let code=S.shot?.event?.job?.code||S.job.code;
    ui.classList.toggle('closeup',!wide);
    ui.classList.toggle('onfloor',floor);ui.classList.toggle('walking',S.follow);
    ui.classList.toggle('iscampus',k==='campus');ui.classList.toggle('isflow',k==='flow');ui.classList.toggle('isaisle',k==='aisle');
    $('fOpenFlow').innerHTML=r.item+' &nbsp;·&nbsp; '+(S.lots*r.qty)+' × '+r.name.toLowerCase()+' &nbsp; '+icon('right');
    let flow=$('fFlow');
    if(k==='flow'){
        let g=S.job.join,gate=$('fGate');
        if(g){
          let last=S.path.filter(l=>l.dest===g.b).sort((v,w)=>w.finish-v.finish)[0];
          gate.innerHTML='<b>What sets the pace?</b> '+last.branch+' arrives last at '+simTime(last.finish-S.plan.start)+'. '+g.b.id+' can start '+(last.finish===g.start?'as soon as it lands.':'at '+simTime(g.start-S.plan.start)+' when the bench clears.')
        }else gate.innerHTML='<b>Why two machines?</b> The printer forms enclosed passages. The mill cuts precise sealing surfaces after finishing.'
        let keys=[...new Set(S.job.ops.map(o=>o.branch))];
        flow.innerHTML=keys.map((key,i)=>'<button data-branch="'+key+'"><strong>'+key+'</strong><span></span><small>'+S.job.ops.filter(o=>o.branch===key).map(o=>o.b.id).join(' → ')+'</small></button>').join('');
        for(let btn of flow.children)btn.onclick=()=>{
           let sel=btn.dataset.branch,list=S.job.ops.filter(o=>o.branch===sel);
           let o=list.find(o=>S.t<o.end&&o.b.kind!=='stock')||list.at(-1);
           switchTo(()=>E.visit(o))
        }
    }else flow.innerHTML=''
    let m=S.follow?`Follow ${code}   /   ${S.stage+1} of ${S.sequence.length}`:k==='flow'?'Orchestration   /   '+S.job.code:k==='aisle'?'Dolly camera   /   Hall 01':floor?'Hall 01   /   Simulation':k==='campus'?'Scale study   /   09 halls':`${b?b.id+'   /   ':''}${code}   ·   ${k==='tiles'?'Transfer':k==='robot'?'Service':'Cell view'}`;
    put('fMeta',m);
    put('fTitle',k==='flow'?r.name:h[2]);
    put('fStats',k==='flow'?r.qty+' units   ·   '+S.job.ops.length+' operations   ·   '+S.path.length+' transfers':floor?'18 stations   ·   9 rail hands   ·   320 powered tiles':k==='campus'?'162 stations   ·   81 rail hands   ·   2,880 powered tiles':'');
    let txt=h[3],extra='',l=S.leg;
    if(k==='aisle'){
       txt=['Inspection, assembly and dispatch share a lane. The humanoids handle loose cartons while the rails carry repeatable loads.','Machining, sheet cutting and metal printing share one row of docks. Each pair draws on the same overhead rail.','The finishing stations sit near both the print bank and the cross aisles. The shortest path depends on which intersections are free.'][S.lane];
       extra=['Dispatch','Machining','Finishing'].map((title,i)=>'<button data-lane="'+i+'" aria-pressed="'+(i===S.lane)+'">'+title+'</button>').join('')
    }
    if(k==='tiles')txt=`This ${l.branch.toLowerCase()} route runs from ${l.start.id} to ${l.dest.id} across ${l.path.length} tiles. Rollers turn the load at intersections reserved for its arrival.`;
    if(k==='rail'){
       let out=b===l.start;
       txt=`Rail ${b.pair+1} serves ${bays[b.pair*2].id} and ${bays[b.pair*2+1].id}. Watch it ${out?'lift the carrier off the buffer at '+b.id+' and lower it onto the tile grid':'pick up the carrier from the grid and seat it at '+b.id}. The scheduler leaves time to reach the next pickup.`
    }
    if(k==='robot'&&b.kind==='stock')txt='A service robot operates a tower’s existing control panel. Giving it human reach lets it use equipment that was never designed to talk to the scheduler.';
    if(k==='robot'&&b.kind==='inspect')txt='At inspection, a robot checks the work record on a handheld terminal. The calibrated probe measures the part. Exceptions still need accountable review.';
    if(k==='robot'){
      extra=['Packing','Service','QA'].map((title,i)=>`<button data-bot="${['D2','S2','Q2'][i]}" aria-pressed="${b.kind===['ship','stock','inspect'][i]}">${title}</button>`).join('')
    }
    if(k==='inspect')extra=`<button id="fFault">RX-5 inspection walkthrough ${icon('right')}</button>`;
    if(k==='cnc')extra=`<button id="fCell">RX-5 machining walkthrough ${icon('right')}</button>`;
    if(k==='campus')extra=`<button id="fNetwork">Open network ${icon('right')}</button>`;
    if(k==='floor'&&S.issue==='machine'){
      let a=S.plan.closed.id;
      txt=`${a} unavailable   ·   `+(S.optimized?'Moved to '+S.match.b.id:'Waiting for '+a);
      extra=`<button id="fCompare">${S.optimized?'Wait for '+a:'Reroute'}</button><span>${simTime(S.wait.span)} → ${simTime(S.active.span)} with rerouting</span>`
    }
    if(k==='floor'&&S.issue==='tile'){
      txt=`Tile ${S.plan.broken.k} blocked   ·   New path reserved`;
      extra=`<button id="fDetour">Ride detour ${icon('right')}</button><span>${S.highlight.start.id} → ${S.highlight.dest.id}   ·   ${S.highlight.path.length} tiles</span>`
    }
    $('fExplain').classList.toggle('notice',floor&&!!txt);$('fExplain').hidden=!txt;
    put('fCopy',txt);$('fExtra').innerHTML=extra;
    for(let btn of ui.querySelectorAll('[data-lane]'))btn.onclick=()=>view('aisle',{lane:+btn.dataset.lane});
    for(let btn of ui.querySelectorAll('[data-bot]'))btn.onclick=()=>view('robot',byId(btn.dataset.bot));
    if($('fFault'))click('fFault',()=>launch('master'));
    if($('fCell'))click('fCell',()=>launch('cut'));
    if($('fNetwork'))click('fNetwork',()=>jump(13,true));
    if($('fCompare'))click('fCompare',()=>replan({optimized:!S.optimized}));
    if($('fDetour'))click('fDetour',()=>switchTo(()=>E.track(S.highlight)));
    $('fFollow').innerHTML=S.follow?icon('close')+'End follow':icon('play')+(S.done?'Replay order':'Follow order');
    put('fStress',S.issue==='none'?'Disable machine':S.issue==='machine'?'Block a tile':'Clear fault');
    $('fPrev').disabled=S.stage===0;
    let a=$('fViews').querySelector(`[data-view="${k}"]`);
    for(let btn of $('fViews').children)btn.setAttribute('aria-pressed',String(btn===a));
    if(lastBtn!==k){
      let v=$('fViews');v.scrollTo({left:a.offsetLeft-(v.clientWidth-a.offsetWidth)/2,behavior:lastBtn?'smooth':'instant'});lastBtn=k;scroll()
    }
 }
 function point(b){return V(b.x,1.67,b.z)}
 function nearest(x,y){
   let best=null,d=Infinity;
   for(let b of bays){
     let [sx,sy,h]=world.project(point(b));if(h)continue;
     let [tx,ty]=world.project(V(b.x+2.75,1.67,b.z));
     let max=Math.max(17,Math.hypot(tx-sx,ty-sy)),s=Math.hypot(x-sx,y-sy);
     if(s<d&&s<max){best=b;d=s}
   }
   return best
 }
 let canvas=$('scene');
 const canHover=()=>document.body.classList.contains('floor')&&S?.lens==='floor'&&!hide()&&S.settled;
 canvas.addEventListener('pointerdown',e=>{if(canHover())pre=[e.clientX,e.clientY]});
 canvas.addEventListener('pointermove',e=>{
   hit=canHover()&&!e.buttons&&e.pointerType==='mouse'?nearest(e.clientX,e.clientY):null;
   canvas.style.cursor=hit?'pointer':''
 });
 canvas.addEventListener('pointerleave',()=>hit=null);
 canvas.addEventListener('pointerup',e=>{
   let p=pre;pre=null;
   if(!p||!canHover()||Math.hypot(e.clientX-p[0],e.clientY-p[1])>5)return;
   let b=nearest(e.clientX,e.clientY);if(b)view(b.kind,b)
 });
 function pins(){
   let holder=$('fPins');
   if(!(canHover()||S.lens==='flow'&&S.settled)||!S.routes){holder.hidden=true;return}
   holder.hidden=false;
   let l=S.leg;
   let targets=[...new Set([hit,S.plan.closed,l.dest,l.start,byId('P1'),byId('D1'),byId('A2'),byId('M1')].filter(Boolean))];
   if(S.lens==='flow')targets=[...new Set([l.dest,l.start,S.plan.closed,...S.job.ops.map(o=>o.b)].filter(Boolean))];
   let count=S.lens==='flow'?targets.length:innerWidth>920?5:innerWidth<650?2:3;targets=targets.slice(0,count);
   let hash=S.lens+targets.map(t=>t.id).join()+S.issue+l.dest.id+l.start.id;
   if(hash!==mark){
     mark=hash;
     holder.innerHTML=targets.map(b=>{
       let hot=b===S.plan.closed,name=(S.lens==='flow'&&innerWidth<1100||S.plan.closed&&innerWidth<1240)?'':entries[b.kind][1];
       return `<button data-st="${b.id}" class="${hot?'fault':b===l.start||b===l.dest?'target':''}"><em>${b.id}</em>${hot?'Outage':name}${icon('plus')}</button>`
     }).join('');
     for(let btn of holder.children)btn.onclick=()=>{let b=byId(btn.dataset.st);view(b.kind,b)}
   }
   let used=[];
   for(let [i,b] of targets.entries()){
     let [x,y,h]=world.project(V(b.x,3.63,b.z+(S.lens==='flow'?.42:0))),btn=holder.children[i];
     let w=btn.offsetWidth*.5;
     let hide=h||y<124||y>innerHeight-108||x<w+6||x>innerWidth-w-6||used.some(u=>Math.abs(u.x-x)<u.w+w+6&&Math.abs(u.y-y)<38);
     if(innerWidth>680&&S.lens==='floor'&&x<innerWidth*.35&&y<210)hide=true;
     if(!hide)used.push({x,y,w});
     btn.style.visibility=hide?'hidden':'visible';btn.style.transform=`translate(${Math.round(x-w)}px,${Math.round(y-23)}px)`
   }
 }
 function paint(){
   if(!S||hide())return;
   let v=[S.tab,S.lens,S.lane,S.stage,S.focus?.id,S.job.code,S.issue,S.optimized,S.done,S.lots].join();
   if(v!==version){version=v;copy()}
   let a=S.shot||S.plan,p=Math.max(0,Math.min(1,(S.t-a.start)/(a.end-a.start)));
   let el=$('fScrub');el.value=Math.round(1000*p);el.style.setProperty('--p',100*p+'%');
   if($('fPlay').dataset.state!==String(S.playing)){
    $('fPlay').dataset.state=S.playing;$('fPlay').innerHTML=icon(S.playing?'pause':'play');
    $('fPlay').title=S.playing?'Pause simulation':'Play simulation';$('fPlay').setAttribute('aria-label',$('fPlay').title)
   }
   $('fRoutes').setAttribute('aria-pressed',String(S.routes));
   let l=S.leg,e=E.getEvent();
   let desc=S.lens==='aisle'?S.numJobs+' active jobs':S.done?'Lot dispatched':S.lens==='campus'?'Capacity study':S.shot?S.lens==='tiles'||S.lens==='rail'?l.start.id+' → '+l.dest.id:S.shot.event?.branch||(S.focus?.kind==='inspect'?'QA':S.focus?.kind==='stock'?'Service':'Packing'):S.t>=l.at&&S.t<l.finish?l.start.id+' → '+l.dest.id:e?e.b.id+' · '+entries[e.b.kind][1]:'Next  '+l.start.id+' → '+l.dest.id;
   put('fInfo',`${S.shot?.event?.job?.code||S.job.code}   /   ${desc}`+(S.tab==='floor'&&innerWidth>1100?'    ·    '+S.numJobs+' active jobs':''));
   put('fTime',simTime(Math.max(0,S.t-a.start))+' / '+simTime(a.end-a.start));
   if(S.lens==='flow'){
     for(let btn of $('fFlow').children){
        let v=btn.dataset.branch;
        let a=S.job.ops.filter(o=>o.branch===v),u=S.path.filter(l=>l.branch===v);
        let now=a.find(e=>S.t>=e.start&&S.t<e.end),leg=u.find(e=>S.t>=e.at&&S.t<e.finish);
        let ready=Math.max(a.at(-1).end,u.at(-1)?.finish||0)<=S.t;
        let next=a.find(e=>e.start>S.t),future=u.find(e=>e.at>S.t);
        let txt=leg?'Moving  '+leg.start.id+' → '+leg.dest.id:now?entries[now.b.kind][1]+' · '+now.b.id:ready?(a.at(-1).b.kind==='ship'?'Dispatched':'At assembly'):future&&(!next||future.at<next.start)?'Staged at '+future.start.id:next?'Waiting for '+next.b.id:'Queued';
        if(btn.children[1].textContent!==txt)btn.children[1].textContent=txt;
        btn.classList.toggle('running',!!(now||leg));
     }
   }
   pins()
 }


 function planner(){
   let input={product:S.product,issue:S.issue,lots:S.lots},lot=0;
   restore=S.playing;S.playing=false;
   modal.setAttribute('aria-label','Order plan');
   function close(f){
     if(f)restore=null;
     modal.close();
     if(f){replan(input);S.jobIndex=lot;if(lot)E.choose(lot);f()}
   }
   function draw(){
     let {product,issue,lots}=input;
     let p=makeSchedule(input),j=p.primary[lot],r=p.chosen;
     const alt=issue==='machine'?makeSchedule({...input,optimize:false}):null;
     let blocks=issue==='machine'?[['Wait for '+p.closed.id,alt.span],['Reroute',p.span]]:issue==='tile'?[['Clear floor',p.reference.span],['Detour',p.span]]:[['All lots',p.span]];
     let largest=Math.max(...blocks.map(v=>v[1]));
     let c=p.closed;
     let comment=c?`${c.id} loses its slot. ${p.primary[0].ops.find(o=>o.b.kind===c.kind).b.id} can take the first lot. Both schedules keep the same 27 prior jobs intact.`:issue==='tile'?`Tile ${p.broken.k} is unavailable. FORGE books a different crossing, then checks both rail hands before dispatching a pallet.`:'Each transfer books two rail movements and a timed path between them. Earlier orders keep their slots.';
     let keys=[...new Set(j.ops.map(o=>o.branch))];
     let slot=(start,end)=>`left:${(start-p.start)/p.span*100}%;width:${(end-start)/p.span*100}%`;
     let group=(name,arr)=>`<div class="planSelect">${arr.map(([k,l])=>`<button data-option="${name}" data-value="${k}" aria-pressed="${(name==='lot'?lot:input[name])===k}">${l}</button>`).join('')}</div>`;
     modal.innerHTML=`<div class="planH"><span class="mono">Order planning   /   Simulation</span>${ctl('fDismiss','Close plan','close')}</div>
     <h2>Route an order</h2>
     ${group('product',recipes.map((r,i)=>[i,r.name]))}
     <p>${r.brief}</p>
     ${group('lots',[[1,`1 lot · ${r.qty} units`],[3,`Surge · ${r.qty*3} units`]])}
     ${group('issue',[['none','Normal'],['machine','Machine offline'],['tile','Blocked tile']])}
     <h3>Time to dispatch <small>Model clock</small></h3>
     ${blocks.map(([name,len])=>`<div class="compareBar"><span>${name}</span><div><b style="width:${100*len/largest}%"></b></div><em>${simTime(len)}</em></div>`).join('')}
     <p>${comment}</p>
     ${lots>1?group('lot',p.primary.map((j,i)=>[i,'Lot '+(i+1)])):''}
     <h3>${j.code} <small>${j.ops.length} operations · ${j.legs.length} moves</small></h3>
     <div class="chart">${keys.map((b,i)=>`<div class="lane"><span>${b}</span><div>${j.ops.map((o,index)=>o.branch===b?`<button style="${slot(o.start,o.end)}" data-operation="${index}" aria-label="Watch ${o.b.id} ${titles[o.b.kind]}" title="${o.b.id} ${titles[o.b.kind]}"></button>`:'').join('')}${j.legs.map((l,index)=>l.branch===b?`<button class="pathSlot" style="${slot(l.at,l.finish)}" data-transfer="${index}" aria-label="Ride ${l.start.id} to ${l.dest.id}" title="${l.start.id} → ${l.dest.id}"></button>`:'').join('')}</div></div>`).join('')}</div>
     <div class="planLegend"><span>Station</span><span>Transfer</span><small>Click a segment to watch</small></div>
     <div class="planRoute">${keys.map(b=>`<div><span>${b}</span><div>${j.ops.map((o,i)=>o.branch===b?`<button data-operation="${i}">${o.b.id} ${entries[o.b.kind][1]}</button>`:'').join('')}</div></div>`).join('')}</div>
     ${j.join?`<p>The last input reaches ${j.join.b.id} at ${simTime(Math.max(...j.legs.filter(l=>l.dest===j.join.b).map(l=>l.finish))-p.start)}. The bench starts at ${simTime(j.join.start-p.start)}.</p>`:''}
     <details><summary>How the simulation works</summary><p>FORGE would turn a drawing into candidate operations and check the tooling, material, tolerances and approved machines. This demo starts with three prepared process plans. It searches open slots and alternate paths in one hall, with separate buffers for staged material. It doesn’t guarantee the fastest possible schedule.</p><p>All durations are compressed examples. A real job would also require validated programs, safe motion, material availability and inspection release. The campus view illustrates expansion.</p></details>
     <div class="planGo"><button id="fApply">Show on floor ${icon('right')}</button><button id="fWatch">${icon('play')} Follow lot</button></div>`;
     click('fDismiss',()=>close());
     click('fApply',()=>close(()=>{}));click('fWatch',()=>close(()=>follow(0)));
     for(let btn of modal.querySelectorAll('[data-option]'))btn.onclick=()=>{
       let {option:k,value:v}=btn.dataset;
       if(k==='lot')lot=Number(v);else{input[k]=k==='issue'?v:Number(v);lot=0}
       let top=modal.scrollTop;draw();modal.scrollTop=top;modal.querySelector(`[data-option="${k}"][data-value="${v}"]`).focus({preventScroll:true})
     };
     for(let btn of modal.querySelectorAll('[data-operation]'))btn.onclick=()=>close(()=>E.visit(S.job.ops[Number(btn.dataset.operation)]));
     for(let btn of modal.querySelectorAll('[data-transfer]'))btn.onclick=()=>close(()=>E.track(S.job.legs[Number(btn.dataset.transfer)]))
   }
   lot=S.jobIndex;draw();modal.showModal();modal.scrollTop=0
 }
 modal.onclose=()=>{if(restore!=null)S.playing=restore};
 modal.onclick=e=>{if(e.clientX<modal.getBoundingClientRect().left)modal.close()};
 return {enter,paint,key}

}
