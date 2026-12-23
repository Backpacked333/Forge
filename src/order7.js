import {clock10,resolve10,inspect10,path10,contact10,faults,mm} from './cycle10.js';
import {sceneText,liveRead} from './quality10.js';
import {solve7,moves,operationNames,elapsed,wall,usd,fmt} from './solver7.js';
import {ledger7} from './ledger7.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id),put=(id,s)=>{let n=$(id);if(n&&n.textContent!==String(s))n.textContent=s};
const pad=v=>String(v).padStart(2,'0');
const clock=n=>Math.floor(n/60)+':'+pad(Math.floor(n)%60);
const firstKey=['order','design','stock','floor','outage','cut','fit','assembly','ship','hero','unload','master','decide','back','master2','bench','block'];
const portion=(u,a,b)=>Math.min(1,Math.max(0,(u-a)/(b-a)));
const names={C1:'Via C1',C2:'Via C2',C3:'Via C3',C4:'Via C4',normal:'Planned',raw:'All billet',wait:'Wait for repair',recovery:'Reroute'};
const faces=['case','gears','carrier','shim','lid'];
const components=['Housing','Gear train','Carrier','Shim','Cover'];
const mins=m=>m<60?m+' min':elapsed(m);
const routeKey=(s)=>s.mode==='recovery'?s.sim.recovery.lots[s.sim.outage.lot-1].tasks[0].station:s.mode;
function explainRoute(q,pick){
   const o=q.outage,j=o.lot-1,b=q.normal.lots[j].tasks,[cut,probe,laser]=pick.lots[j].tasks;
   const min=cut.end-cut.start;
   const l=[...q.normal.busy,...q.normal.ops.filter(a=>a.start<o.start)]
     .filter(a=>a.station===cut.station&&a.end>o.start).sort((a,b)=>a.start-b.start);
   const free=Math.max(0,(l[0]?.start??o.start)-o.start);
   const suffix=laser.start===b[2].start?
      `The probe can slip ${b[2].start-b[1].end-4} min. It slips ${probe.start-b[1].start} and keeps the ${wall(laser.start)} laser slot.`:
      `Move the laser from ${wall(b[2].start)} to ${wall(laser.start)}. ${moves(q.normal,pick).length} bookings change.`;
   if(free>0&&free<min)return `${cut.station} looks free, but its ${free}-minute window is ${min-free} minutes too short. A prior booking pushes the cut to ${wall(cut.start)}.`;
   return `Move lot ${pad(o.lot)} to ${cut.station} at ${wall(cut.start)}. ${suffix}`
}
function lotPosition(j,t) {
   for(const task of j.tasks){
     if(t<task.start)return 'Next '+task.station+' at '+wall(task.start);
     if(t<task.end)return task.station+' · '+operationNames[task.kind]+' · '+Math.ceil(task.end-t)+' min left';
   }
   return t<j.end?'Packing':'Released at '+wall(j.end)
}
const page=k=>['options','design','stock','schedule','schedule','stock','quality','quality','schedule'][k];

 const row=(a,b,color='')=>`<div class="svRow"><span>${a}</span><b class="${color}">${b}</b></div>`;
 const btn=(a,b,cls='',ic='',props='')=>`<button class="${cls}" data-sv="${a}" ${props}>${ic?icon(ic):''}${b}</button>`;
 const circle=(a,b,ic)=>btn(a,'','svIcon',ic,`title="${b}" aria-label="${b}"`);
 const loud=(a,b,ic='')=>btn(a,b,'svCTA',ic);
 const controls=(a,opts,v)=>`<div class="svChoice">${opts.map(([k,label])=>btn(a+'.'+k,label,'','',`aria-pressed="${k===v}"`)).join('')}</div>`;
 const verdict=p=>p.end<=p.deadline?`${p.deadline-p.end} min early`:`${mins(p.end-p.deadline)} late`;
 const cutSteps={
 clamp:['Locate the housing.','Three jaws grip the rear land, below the register and clear of the dowel sites.'],
 approach:['Clear the jaws.','The tool enters from the open side. Keep the same grip for the seat and dowel holes so both reference the same axis.'],
 bore:['Open the register.','The cutter sweeps around the existing seat. Removing 0.50 mm radially makes room for the Ø97 mm ring.'],
 exchange:['Change tools.','Switch from the bore finish to a small cutter for the three blind locating holes. Keep the part clamped.'],
 dowel:['Locate the cover.','Three Ø3 mm holes on a 108 mm pitch circle locate the cover. Each blind hole stops 6 mm into the face.'],
 probe:['Check the seat.','The probe touches four positions around the bore before the jaws open. A spindle reading alone cannot release a part.'],
 release:['Release to inspection.','Release the chuck only after the gripper confirms contact. A separate machine measures the bore with the cutting forces removed.']
 };
 function planGraph(v,keys){
   let max=Math.max(v.cfg.deadline,...keys.map(k=>v[k].end));
   return `<div class="svRace">${keys.map(k=>{let d=v[k];return `<div class="${d.end<=d.deadline?'good':'warn'}"><span>${names[k]}</span><div><b style="width:${d.end/max*100}%"></b><i style="left:${d.deadline/max*100}%"></i></div><time>${wall(d.end)}</time></div>`}).join('')}</div>`
 }

export function makeUI({world,reset,fade,lab}){

 const root=$('sv'),dialog=$('svDialog');
 const s={i:0,p:0,t:0,playing:false,speed:1,serial:0,lot:1,override:null,focus:'',mode:'normal',policy:'recovery',sim:solve7(),auto:true,camera:'',pin:'auto',fault:'small',oval:0};
 const first=s.sim;
 let dirty=true,key='',tagKey='',runKey='',path,total,chapterKey='',indexKey='';
 function rebuild(){
    const base=s.sim[s.policy],now=[s.serial,s.fault,s.pin,s.oval].join('/');
    if(now===runKey&&s.base===base)return;
    s.base=base;runKey=now;s.q=resolve10(base,s.serial,s.fault,s.pin,s.oval);
    path=path10(s.q.report);s.path=path;total=path.at(-1).end;dirty=true;
 }
 function lookup(which){
   const name=typeof which==='number'?firstKey[which]:which;
   return path.find(q=>q.key===name)||path.find(q=>q.key==='block')||path.find(q=>q.key==='fit')
 }
 function frameRoute(){
    s.current=s.sim[s.mode];
    s.minute=s.i===3?s.sim.outage.start*s.p:s.i===4?s.sim.outage.start+portion(s.p,.35,.99)*(s.current.end-s.sim.outage.start):0;
 }

 root.innerHTML=`<div id="svLeaders"><svg></svg><div></div></div>
  <div id="svTop"><span id="svFile"></span><div id="angles10"></div>${circle('reset','Reset view','reset')}${circle('info','Simulation assumptions','info')}</div>
  <section id="svStory"></section><div id="sub10"></div><div id="svNote"></div>
  <div id="svBase"><div class="svRail">${circle('prev','Previous scene','prev')}<button id="svPlay" data-sv="play"></button>${circle('next','Next scene','next')}<span id="svTime"></span><input type="range" id="svSeek" min="0" max="10000" step="1" value="0" aria-label="Order playback">
  ${btn('speed','1×','svSpeed','','aria-label="Order playback speed"')}${btn('faults','Faults','svFault','tune')}${btn('ledger','Order book','svLedger','layers')}</div>
  <div id="svTabs"></div></div>`;
 const slider=$('svSeek');
 const inspect=ledger7({dialog,s,jump:step,choose:press,change:patch=>{
    s.stored=null;s.sim=solve7({...s.sim.cfg,...patch});s.serial=0;s.lot=1;s.pin='auto';step(0,false);tick(0)
 },caseLab:name=>lab(name==='RX-5.step'?3:name)});
 function enter(start='hero'){
   if(start==='spring'){s.fault='small';s.oval=24}
   s.pin='auto';s.policy='recovery';s.lot=s.sim.outage.lot;s.serial=(s.lot-1)*6;
   step(start,start!=='hero'&&start!=='spring',start==='spring'?.78:0);return s
 }
 function step(which,run=true,p=0){
   const old=s.shot,prev=s.i;
   rebuild();
   let shot=lookup(which);
   if(shot.i<=3||shot.key==='hero'){s.policy='recovery';s.pin='auto';s.lot=s.sim.outage.lot;s.serial=(s.lot-1)*6}
   if(shot.i===4){
      if(s.policy==='normal')s.policy='recovery';
      s.lot=s.sim.outage.lot;s.serial=(s.lot-1)*6;s.pin='auto'
   }
   s.lot=Math.floor(s.serial/6)+1;
   rebuild();shot=lookup(shot.key);s.shot=shot;
   s.trial=200;s.i=shot.i;s.playing=run&&shot.key!=='hero';s.p=p;s.override=null;s.block=false;s.focus='';
   s.auto=s.policy==='recovery';
   s.mode=shot.i===4&&s.auto&&p<.35?'wait':shot.i<4?'normal':s.policy;
   frameRoute();
   if(old?.model!==shot.model||old?.phase!==shot.phase){
     if(old&&old.model!==shot.model)fade();
     if(old?.model!==shot.model)s.camera='';
     if(shot.i===3&&old?.model!=='floor')s.camera='overview';
     if(shot.key==='master'&&old?.key==='hero')s.camera='';
   }
   if(shot.i===4&&old?.i===3&&s.camera==='overview')s.camera='';
   reset();dirty=true;tagKey='';
 }
 function adjacent(n){
   if(n>0&&s.i===6&&s.p>=.3&&s.p<.65){s.p=.65;s.playing=true;dirty=true;return}
   if(n>0&&s.i===4&&s.mode==='wait'&&!s.auto)s.policy='wait';
   const target=path[s.shot.n+n];
   step(target?.key||'hero',!!target)
 }
 function tick(dt){
   if(s.playing&&!dialog.open){
      s.p=Math.min(1,s.p+dt*s.speed/s.shot.duration);
      if(s.p>=1){if(s.shot.n===path.length-1)s.playing=false;else adjacent(1)}
   }
   if(!dialog.open&&(s.playing||s.i===9||s.i===0))s.t+=dt*(s.playing?s.speed:1);
   if(s.i===4&&s.auto)s.mode=s.p<.35?'wait':'recovery';
   frameRoute();
 }
 function fillRail(){
    const {shot:h}=s;
    const chapter10=[...new Set(path.map(v=>v.chapter))];
    const stamp=chapter10.join('|');
    if(chapterKey!==stamp){
       $('svTabs').innerHTML=chapter10.map(label=>btn('go.'+path.find(t=>t.chapter===label).key,label)).join('');
       chapterKey=stamp
    }
    const ix=chapter10.indexOf(h.chapter),tabs=$('svTabs');
    [...tabs.children].forEach((v,j)=>v.setAttribute('aria-current',String(ix===j)));
    if(tabs.scrollWidth>tabs.clientWidth)tabs.scrollLeft=tabs.children[ix].offsetLeft-tabs.offsetLeft-tabs.clientWidth*.39;
    const subdivisions=path.filter(a=>a.chapter===h.chapter);
    $('sub10').innerHTML=subdivisions.length>1?subdivisions.map(a=>btn('go.'+a.key,a.title,'','',`aria-current="${a.key===h.key}"`)).join(''):'';
    const subs=$('sub10'),active=subs.querySelector('[aria-current=true]');
    if(active&&subs.scrollWidth>subs.clientWidth)subs.scrollLeft=active.offsetLeft-(subs.clientWidth-active.offsetWidth)*.5;
    const cameras=h.model==='floor'?[['','Track'],['overview','Overview'],['aisle','Aisle'],['bench','Bench']]:h.model==='gauge'?[['','Track'],['macro','Macro'],['wide','Wide']]:[];
    $('angles10').innerHTML=cameras.map(([k,label])=>btn('cam.'+k,label,'','',`aria-pressed="${s.camera===k}"`)).join('');
    root.querySelector('[data-sv=prev]').disabled=!h.n;
 }
 function copy(){
   const {sim:q,i,p}=s,{normal:n,raw,wait,outage:o,cfg:c,fits}=q,r=s.q.result,f=fits[s.serial],count=c.qty;
   let badge='',title='',blurb='',content='',buttons='',legend='',extra='';
   const lead=(t)=>loud('next',t),link=(t,ic='layers')=>btn('evidence',t,'svLink',ic);
   if(i>=8){
      ({badge,title,blurb,content,buttons,legend,extra}=sceneText(s));
   }else if(i===0){
      badge='Supplier failure · Simulation';
      title=`${count} drives by <em>${wall(c.deadline)}.</em>`;
      blurb=`A supplier just cancelled. ${count/2} mobile robots need two gearboxes each. The truck leaves in ${c.deadline/60} hours. Can the factory fill the order?`;
      content=`<div class="svBrief">${row('Part','RX-5 planetary drive')}${row('From billet',wall(raw.end)+' · '+verdict(raw),raw.end>raw.deadline?'warn':'good')}</div>`;
      buttons=loud('next','Review design','play')+btn('lab','Upload CAD','svLink','cube');
      legend='Drag to orbit · Select a component';
   }else if(i===1){
      badge='Assembly review · RX-5';
      title='Find the missing part.';
      blurb='The gear sets are already qualified. Their fixed ring needs a Ø97 mm seat. The nearest catalog housing has a Ø96 mm seat.';
      content=row('Ring / sun', '72 teeth / 18 teeth')+row('Reduction','1 + 72 ÷ 18 = 5:1')+row('Gear kits on site',Math.min(24,count)+' of '+count);
      buttons=lead('Check stock')+link('Parts list');
      legend='Input and output · 5 turns to 1';
   }else if(i===2){
      badge='CAD comparison · 6061-T6';
      title=n.preforms?`Save ${n.preforms} rough cuts.`:'No qualified bases.';
      blurb=n.preforms?`Open the seat by 0.50 mm per side and add three locating holes. ${n.preforms===count?'Stock covers the whole order.':`The remaining ${count-n.preforms} bodies start from billet.`}`:'The base profile is compatible, but no qualified pieces are available. Every housing needs a full roughing cycle.';
      content=controls('stock',[[0,'Stock'],[.64,'Difference'],[1,'Final']],s.override)+row('Cut per housing',n.preforms?'27 min to 9 min':'27 min')+row('Spindle time saved',mins(18*n.preforms),'good')+row('Ready by '+wall(c.deadline),n.onTime+' of '+count,n.onTime===count?'good':'warn');
      buttons=lead('Schedule lots')+link('Compare CAD','cube');
      legend='Highlighted metal is removed';
   }else if(i===3){
      badge=`Schedule search · ${q.plans} candidates`;
      title=n.onTime===count?'The order fits.':`${n.onTime} can ship.`;
      blurb=n.preforms?`Spend ${usd(n.preforms*19)} more on blanks and save ${usd(Math.round(n.preforms*.3*118))} in milling time. ${count/6} lots share one test bench. Existing jobs keep their slots.`:`All ${count/6} lots need 162 minutes each on a mill. Four mills feed a single test bench. Existing jobs keep their slots.`;
      content=planGraph(q,['raw','normal'])+row('Ready by '+wall(c.deadline),`${n.onTime} of ${count}`,n.onTime===count?'good':'warn')+row('Simulated direct cost',usd(n.cost));
      buttons=lead('Trip '+o.station)+link('Schedule');
      legend='Teal is this order, blue is existing work';
   }else if(i===4){
      const hold=s.mode==='wait',pick=s.current,delay=wait.end-pick.end,best=q.recovery.lots[o.lot-1].tasks[0].station;
      badge=`${wall(o.start)} · ${o.station} offline for 3h`;
      title=hold?`Lot ${pad(o.lot)} is stranded.`:delay>0?`Recover ${mins(delay)}.`:'No time saved.';
      blurb=hold?`A spindle alarm blocks a ${q.normal.lots[o.lot-1].route==='stock'?54:162}-minute cut. Waiting pushes release to ${wall(wait.end)}. Pick a mill to test another route.`:explainRoute(q,pick);
      content=planGraph(q,['wait',hold?'recovery':routeKey(s)])+controls('mode',[['wait','Wait'],...q.choices.map(id=>[id,id+(id===best?' ✓':'')])],routeKey(s))+row('Ready by '+wall(c.deadline),`${pick.onTime} of ${count}`,pick.onTime===count?'good':'warn');
      buttons=(hold&&s.auto?loud('suggest','Find a route'):lead('Follow '+(hold?o.station:routeKey(s))))+link('Changes');
      legend='';
   }else if(i===5){
      let m=s.tool||{stage:'clamp'},k=m.stage,l=s.q.original;const remake=s.shot.key==='remake';
      badge=`${l.tasks[0].station} · ${wall(l.tasks[0].start)} · Unit ${pad(s.serial+1)}`;
      [title,blurb]=cutSteps[k];
      if(remake)badge=s.q.repair+' · '+s.q.newId+' · Replacement';
      if(k==='clamp'&&(remake||l.route==='raw'))blurb='After 18 minutes of roughing from billet, grip the rear land for the final nine minutes. Keep the register and three dowel sites clear.';
      content=row('Starting bore','Ø96.00 mm')+row('Target','Ø97.00 mm')+row('Operation',`<span id="svWork"></span>`,'good');
      buttons=lead('Unload')+link('Cut plan','cube');
      legend='Finish operation · Time compressed';
   }else if(i===6){
      let trial=p>=.30&&p<.65,success=p>=.65,reading=trial?f.gap-s.trial:f.clearance,issue=trial&&(reading<30||reading>70);
      badge=`Selective assembly · ${s.q.newId}`;
      title=p<.3?'Measure the gap.':issue?reading<0?'The cover binds.':'Outside the fit window.':success?'Match the shim.':'This shim fits.';
      blurb=p<.3?`The bearing needs 30–70 µm of clearance after the cover seats. A fixed 200 µm shim would fail ${fits.filter(x=>x.fail).length} of ${count} simulated stacks.`:trial?`${f.gap} µm gap minus a ${s.trial} µm shim leaves ${reading} µm. ${issue?'Block assembly. Test another thickness against the 30–70 µm requirement.':s.trial===f.shim?'This is the planned thickness.':'In range. The planner prefers available stock, then a fit near 50 µm.'}`:`Choose ${f.shim} µm foil for this serial number. Laser-cut the Ø46 mm ring and verify ${reading} µm of clearance before assembly.`;
      content=(trial?controls('shim',[150,175,200,225,250].map(n=>[n,n]),s.trial)+row('Trial shim',s.trial+' µm'):row('Measured gap',f.gap+' µm')+row('Shim',p<.3?'Pending':f.shim+' µm'))+row('Clearance',p<.3?'Target 30–70 µm':reading+' µm',issue?'warn':'good');
      buttons=(p<.3?loud('trial','Try 200 µm'):p<.65?loud('match',s.trial!==f.shim?'Match shim':'Confirm fit'):lead('Assemble'))+link('All units','grid');
      legend='Cutaway · Axial gap and shim ×20';
   }else if(i===7){
      const lot=r.lots[Math.floor(s.serial/6)];
      badge=`${lot.tasks[3].station} · ${s.q.newId}`;
      title='Close the gearbox.';
      blurb=`Match the ${f.shim} µm ring to this bearing. Seat the carrier and secure the cover. The final bench checks the ratio before this lot can ship.`;
      content=row('Clearance',f.clearance+' µm','good')+row('Bench reservation',wall(lot.tasks[4].start)+' · T1')+row('Input / output','<span id="svTurns"></span>');
      buttons=lead('Load test')+link('Fit record');
      legend='Kinematics preview · 5:1';
   }
   if(s.focus)legend='Isolated view · '+components[faces.indexOf(s.focus)];
   $('svStory').innerHTML=`<div class="svKicker">${badge}</div><h1>${title}</h1><p>${blurb}</p>${content}<div class="svActions">${buttons}</div>${extra}${i===0?btn('options','Change order assumptions','svSub','tune'):i===2?btn('reject',c.bases?'Quarantine stock':(s.stored?'Restore ':'Add ')+(s.stored??30)+' blanks','svSub','tune'):''}`;
   $('svNote').innerHTML=legend;if(s.focus)$('svNote').innerHTML=btn('reset','Show assembly','svBack','reset');
   $('svFile').textContent=i===0?'RX-5 · Exploded view':i===3||i===4||i===8?'':s.shot.model==='gauge'?'CMM · '+s.q.gauge:s.i>=5?(s.i===10||s.shot.key==='isolate'||s.shot.key==='cut'?s.q.physical:s.q.newId)+' · Simulation':'RX-5 · Simulation';
   $('svStory').scrollTop=0;
 }


 const leaders=$('svLeaders'),lines=leaders.querySelector('svg'),tags=leaders.querySelector('div');
 function callouts(){
    const {mark,phone,viewWidth:vw,viewHeight:vh,centerX:cx,centerY:cy}=s.view;
    const small=innerWidth<1050;
    const newKey=mark.map(a=>a.id+'/'+a.text+a.tone).join('.');
    if(newKey!==tagKey||!mark.length&&tags.childElementCount){
      tagKey=newKey;
      tags.innerHTML=mark.map(x=>btn((x.side?'focus':'station')+'.'+x.id,x.text,(x.side?'svTag':'svMachine')+' '+x.tone,'',x.side?'':`aria-label="Station ${x.text}"`)).join('');
      lines.innerHTML=mark.map(x=>`<g><path/><circle r="2.7"/></g>`).join('');
    }
    const boxes=[];
    mark.forEach(({a,side,y},i)=>{
       const [x0,y0,hide]=world.project(a),tag=tags.children[i],g=lines.children[i];
       const x=side?cx+side*(vw*.455-tag.offsetWidth*.5):Math.max(tag.offsetWidth*.5+3,Math.min(innerWidth-tag.offsetWidth*.5-3,x0));
       const yy=side?cy+vh*(y-.50):y0;
       let gone=hide||x0<cx-vw*.49||x0>innerWidth||y0<cy-vh*.55||y0>cy+vh*.59||world.free&&!!side;
       if(phone&&s.i===0&&i%2===1)gone=true;
       if(!side&&!gone){
         if(y0<Math.max(100,cy-vh*.46)||y0>cy+vh*.46||x0>innerWidth-35||x0<cx-vw*.44||boxes.some(([X,Y])=>Math.abs(x0-X)<(phone?63:88)&&Math.abs(y0-Y)<(phone?25:38)))gone=true;
         if(!gone)boxes.push([x0,y0])
       }
       tag.hidden=gone;
       g.style.display=side&&!gone?'block':'none';
       if(gone)return;
       tag.style.transform=`translate(${x.toFixed(1)}px,${yy.toFixed(1)}px) translate(-50%,-50%)`;
       if(side){
         const x1=x-side*tag.offsetWidth*.47;
         g.firstChild.setAttribute('d',`M${x1} ${yy} L${x1-side*vw*.031} ${yy} L${x0} ${y0}`);
         g.lastChild.setAttribute('cx',x0);g.lastChild.setAttribute('cy',y0)
       }
    })
 }
 function paint(){
   const {i,p,playing,mode,current:d}=s;
   const k=[i,mode,s.shot.key,s.camera,s.focus,i===6?p<.30?0:p<.65?1:2:'',i===5?s.tool?.stage:''].join('|');
   if(dirty||key!==k){
     copy();key=k;dirty=false;root.dataset.part=i;
     root.dataset.key=s.shot.key;root.dataset.model=s.shot.model;
     fillRail()
   }
   const time=s.shot.start+s.shot.duration*p;
   put('svTime',clock(time)+(innerWidth<415?'':' / '+clock(total)));
   slider.value=time/total*10000;slider.style.setProperty('--v',time/total*100+'%');
   const label=playing?'Pause order':time>=total?'Replay order':'Play order',play=$('svPlay');
   if(play.title!==label){play.title=label;play.setAttribute('aria-label',label);play.innerHTML=icon(playing?'pause':time>=total?'reset':'play')}
   if(i===2)root.querySelectorAll('[data-sv^="stock."]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===(s.stockShown===0?0:s.stockShown===1?2:1))));
   if(i===3||i===4)put('svFile','Floor · '+wall(Math.floor(s.minute)));
   if(i===4)put('svNote','Lot '+pad(s.lot)+' · '+lotPosition(d.lots[s.lot-1],s.minute));
   const minute=clock10(s.q,s.shot.key,p);
   if(minute!==null){
     const trail=i===10||s.shot.key==='isolate'||s.shot.key==='cut'||i===12||i===11?s.q.physical:s.q.newId;
     put('svFile',(s.shot.model==='gauge'?s.q.gauge:trail)+' · '+wall(Math.floor(minute)));
   }
   if(i===5&&s.tool){
     let t=s.tool;
     put('svWork',({clamp:'3 jaws',approach:'Tool clearance',bore:Math.round(t.arc*360)+'° sweep',exchange:'Tool change',dowel:'Dowel '+(t.index+1)+' of 3',probe:Math.floor(t.probe)+' of 4 contacts',release:'Complete'})[t.stage])
   }
   if(i===7)put('svTurns',p<.68?'Seating parts':(5*s.turn).toFixed(2)+' / '+s.turn.toFixed(2)+' rev');
   if(i===8&&s.ship){put('svPacked',s.q.result.lots.filter(l=>l.end<=s.ship.minute).length*6+' drives');put('svFile',wall(Math.round(s.ship.minute))+' · '+s.ship.stage)}
   liveRead(s);callouts()
 }
 function press(action){
   const [a,v]=action.split('.');
   if(a==='play'){
      if(s.i===9||s.p>=1)step('order');
      else{s.focus='';s.override=null;s.playing=!s.playing;reset()}
   }
   if(a==='prev')adjacent(-1);
   if(a==='next')adjacent(1);
   if(a==='go')step(v);
   if(a==='again'||a==='start')step('order');
   if(a==='distort'){s.fault='small';s.oval=24;step('spring',true)}
   if(a==='watch')step('master');
   if(a==='faults')inspect('faults');
   if(a==='proof')inspect('proof');
   if(a==='oval'){s.oval=+v;step('spring',false,.78)}
   if(a==='fault'){s.pin='auto';s.oval=0;s.fault=v;step('master')}
   if(a==='pin'){s.pin=v;step(s.i===17?'routing':'decide',false,.48)}
   if(a==='point'){step(v==='b'?'scan2':'scan',false,contact10(+action.split('.')[2]+(+action.split('.')[2]<4?4:8)));s.camera='macro';dirty=true}
   if(a==='cam'){s.camera=v;dirty=true;reset()}
   if(a==='lab')lab();
   if(a==='reset'){s.focus='';s.override=null;s.camera='';reset();dirty=true}
   if(a==='speed'){s.speed=({1:2,2:4,4:.5,.5:1})[s.speed];root.querySelector('.svSpeed').textContent=s.speed+'×'}
   if(a==='ledger')inspect(s.shot.key==='hero'?'options':s.i>=8?'proof':page(s.i));
   if(a==='info'||a==='options')inspect('options');
   if(a==='evidence')inspect(page(s.i));
   if(a==='reject'){
      const next=s.sim.cfg.bases?0:(s.stored??30);
      s.stored=s.sim.cfg.bases||null;
      s.sim=solve7({...s.sim.cfg,bases:next});
      s.playing=false;s.mode='normal';s.current=s.sim.normal;s.serial=(s.sim.outage.lot-1)*6;s.lot=s.sim.outage.lot;rebuild();dirty=true;
   }
   if(a==='station'){
      if(s.i===17){if(v.startsWith('C'))press('pin.'+v);else inspect('proof')}
      else if(s.i===4&&v.startsWith('C'))press('mode.'+(v===s.sim.outage.station?'wait':v));
      else inspect('schedule',v)
   }
   if(a==='block'){s.override=0;s.block=true;dirty=true}
   if(a==='stock'){s.override=parseFloat(action.slice(6));s.playing=false;dirty=true;reset()}
   if(a==='shim'){s.trial=+v;s.p=.513;s.playing=false;dirty=true}
   if(a==='trial'){s.trial=200;s.p=.30;s.playing=true}
   if(a==='match'){s.p=.65;s.playing=true}
   if(a==='suggest'){s.p=.35;s.playing=true;dirty=true}
   if(a==='mode'){
      s.auto=false;s.mode=s.policy=v;s.playing=false;s.pin='auto';rebuild();dirty=true;
      const o=s.sim.outage,now=s.sim.recovery.lots[o.lot-1].tasks[0].start+12;
      s.p=.35+.64*portion(now,o.start,s.sim[v].end)
   }
   if(a==='focus'){
     s.playing=false;
     if(s.i===6)inspect('quality');
     else if(s.i===2)inspect('stock');
     else if(s.i===1)inspect('design');
     else{s.focus=v;dirty=true;reset()}
   }
 }
 root.onclick=e=>{let a=e.target.closest('[data-sv]');if(a)press(a.dataset.sv)};
 slider.oninput=()=>{
   const t=slider.value/10000*total;
   const rec=path.find(a=>a.end>t)||path.at(-1);
   const pos=portion(t,rec.start,rec.end);
   if(s.shot.key!==rec.key)step(rec.key,false,pos);
   else{s.p=pos;s.playing=false;s.auto=s.policy==='recovery';s.override=null;s.focus='';dirty=true}
 };
 const keypress=k=>press({' ':'play',ArrowLeft:'prev',ArrowRight:'next',r:'reset'}[k]);
 // The order as the walkthrough tells it, whatever was changed in here before.
 const fresh=()=>{Object.assign(s,{sim:first,fault:'small',oval:0,stored:null,shot:null})};
 const save=()=>{const {sim,fault,oval,stored}=s;return {sim,fault,oval,stored}},restore=v=>{Object.assign(s,v,{shot:null})};
 return {tick,paint,enter,press,fresh,save,restore,key:keypress}

}
