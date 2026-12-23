import {simulate,snapshot,robotAt,quote,pace,clockAt,dayAt,limits,materials,night} from './cell14.js';
import {analyzeGeometry} from './geometric7.js';
import {planChecks} from './checks7.js';
import {readExample} from './example7.js';
import {describeModel,buildJob} from './route6.js';
import {icon} from './icons.js';

const el=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
// Compare with what was written, because the browser rewrites markup as it parses it.
const drawn=new WeakMap(),put=(n,v)=>{if(n&&drawn.get(n)!==v){n.innerHTML=v;drawn.set(n,v)}};
const day=t=>['today','tomorrow'][dayAt(t)]||'in '+dayAt(t)+' days';
const when=t=>clockAt(t)+' '+(t<420?'tonight':day(t));
const money=(v,n=0)=>'$'+v.toLocaleString('en-US',{maximumFractionDigits:n,minimumFractionDigits:n});
const signed=(v,n=3)=>(v<0?'−':'+')+Math.abs(v).toFixed(n);
const btn=(k,label,cls='',attr='')=>`<button data-cell="${k}" class="${cls}" ${attr}>${label}</button>`;
const pick=(k,list,on,label)=>`<div class="pxChoice" role="group" aria-label="${label}">${list.map(([v,n])=>btn(k+'.'+v,n,'',`aria-pressed="${String(v)===String(on)}"`)).join('')}</div>`;
const rows=a=>`<div class="pxRows">${a.map(([k,v,c=''])=>`<div><span>${k}</span><b class="${c}">${v}</b></div>`).join('')}</div>`;
const span=(a,b,n)=>`left:${(a/n*100).toFixed(3)}%;width:${Math.max(.08,(b-a)/n*100).toFixed(3)}%`;

export function cellUI({world,reset,fade,chime,part,choosePart}){
 const ui=el('cell');
 const S={stage:'order',t:0,clock:0,playing:false,speed:1,pace:'watch',view:'cell',focus:0,run:null,model:null,tab:'now',note:'',ask:false,points:[],p:0,scene:'order',news:'',correcting:true,robotLimited:false};
 const usual={qty:100,metal:'al',limit:0,mills:3,rush:false};
 let order={...usual},stops=[],change=null,switches=[],sample=null,problem='',before=null,loading=null,dirty=true,fitted=null,awaiting='';
 ui.innerHTML=`<div id="cellPins"></div><div id="cellSide"></div><div id="cellTry"></div>
 <div id="cellBar"><div id="cellKeys"><button id="cellPlay" data-cell="play"></button><span id="cellTime"></span>
 ${pick('pace',[['watch','Follow'],['skim','Skim the night']],'watch','Speed')}<i id="cellKey"></i>${pick('view',[['cell','Whole cell'],['robot','Robot'],['mill','Mill'],['gauge','Gauge']],'cell','Camera')}</div>
 <div id="cellPlan"><div id="cellNames"></div><div id="cellLanes"></div></div></div>`;
 const side=el('cellSide'),lanes=el('cellLanes');

 function feature(m){
  const checks=planChecks(m,'cnc').checks,bore=checks.find(c=>c.name==='Bore Ø')||checks.find(c=>/inner|depth|groove/.test(c.measure));
  const c=bore||checks.at(-1),inside=!!bore;
  return {target:c.target,measure:c.name==='Bore Ø'?'bore':inside?c.measure:'width',inside}
 }
 function options(extra={}){
  const job=buildJob(S.model,{metal:order.metal}),cnc=job.routes.find(r=>r.method==='cnc');
  problem=job.hold&&!/No process/.test(job.hold)?job.hold:cnc.limits;
  return {...order,...feature(S.model),cycle:cnc.time,grams:cnc.stock.utilization?cnc.stock.grams/cnc.stock.utilization:400,stops,change,switches,...extra}
 }
 const correcting=()=>switches.length?switches.at(-1).on:true;
 function plan(){S.run=simulate(options());S.correcting=correcting();S.robotLimited=pace(S.run).limit==='robot';drawPlan();dirty=true}
 // The example part. The walkthrough needs it even when someone has brought their own.
 function example(){
  return loading??=(async()=>{
   try{
    const pack=await readExample('BM-110.step');
    sample=describeModel({...pack.data,digest:'',bytes:pack.file.size,evidence:analyzeGeometry(pack.data)})
   }catch{
    loading=null;
    if(!S.model)put(side,'<h2>The example part did not load.</h2><p>Open your own file under Your part, or reload the page.</p>')
   }
  })()
 }
 async function enter(){
  reset();dirty=true;
  const own=part();
  if(own&&own!==S.model){S.model=own;S.stage='order';stops=[];change=null;switches=[];S.t=0}
  if(!S.model||awaiting&&!sample){await example();S.model??=sample}
  if(S.model){if(S.stage==='order'&&fitted!==S.model)fit();plan()}
  if(awaiting&&sample){const v=awaiting;awaiting='';watch(v,true)}
  return S
 }
 // Suggest the largest round number of parts that is ready before 08:00.
 function fit(){
  fitted=S.model;order.qty=300;
  while(order.qty>10&&simulate(options()).finish>night-20)order.qty-=10
 }
 function start(){before=null;stops=[];change=null;switches=[];S.ask=false;S.news='';S.stage='run';S.tab='now';S.t=0;S.view='cell';S.pace='watch';plan();S.playing=true;fade();reset()}
 // Change something in the middle of the night. Everything already done stays done.
 function meddle(fn,news=''){S.news=news;before=S.run.finish;fn();plan();S.playing=true;S.ask=false;S.stage='run';chime()}

 function drawPlan(){
  const run=S.run,n=run.span,o=run.options;ui.style.setProperty('--mills',o.mills);
  put(el('cellNames'),Array.from({length:o.mills},(_,i)=>`<span>Mill ${i+1}</span>`).join('')+'<span>Robot</span>');
  const tip={cut:s=>'Part '+s.part+(s.recut?', recut':'')+' · '+clockAt(s.start)+' to '+clockAt(s.end),tool:()=>'New cutter',down:()=>'Stopped, waiting for a person',other:()=>'Another customer’s parts'};
  const lane=i=>run.segments.filter(s=>s.mill===i&&s.start<n).map(s=>{
   const p=s.part&&run.parts[s.part-1],bad=p&&(p.lostAt!=null||p.ok===false);
   return `<i class="${s.kind}${bad?' bad':''}${s.rev==='B'?' b':''}${s.recut?' recut':''}" style="${span(Math.max(0,s.start),Math.min(n,s.end),n)}" title="${tip[s.kind](s)}"></i>`}).join('');
  const used=new Set(run.segments.map(s=>s.kind==='cut'?s.recut?'recut':s.rev==='B'?'b':'cut':s.kind));
  if(run.scrap||run.lost)used.add('bad');
  put(el('cellKey'),[['cut',used.has('b')?'Version A':'Cutting'],['recut','Recut to B'],['b','Version B'],['bad','Lost or out of limits'],['down','Stopped'],['other','Other work']].filter(q=>used.has(q[0])).map(([k,n])=>`<span class="${k}">${n}</span>`).join(''));
  const trips=run.tasks.map(k=>`<i class="trip" style="${span(k.start,k.end,n)}"></i>`).join('');
  const hours=[];for(let h=60;h<n;h+=n>1500?240:n>1000?120:60)hours.push(`<em style="left:${h/n*100}%">${clockAt(h)}</em>`);
  const flags=run.events.filter(e=>e.t>0&&['stop','change','bad','done'].includes(e.kind)).map(e=>`<b class="${e.kind}" style="left:${Math.min(100,e.t/n*100)}%" title="${clockAt(e.t)} · ${esc(e.title)}"></b>`).join('');
  put(lanes,`<div class="cHours">${hours.join('')}</div>${Array.from({length:o.mills},(_,i)=>`<div class="cLane">${lane(i)}</div>`).join('')}<div class="cLane robot">${trips}</div><div class="cFlags">${flags}</div>${n>night?`<u style="left:${night/n*100}%"></u>`:''}<s id="cellHead"></s><input type="range" min="0" max="${Math.ceil(run.finish*100)/100}" step="0.01" value="0" id="cellSeek" aria-label="Time of night" style="width:${Math.min(100,run.finish/n*100)}%">`)
 }

 // Every reading so far, with the drift the cell would have had without help.
 function chart(){
  const run=S.run,W=420,H=190,tol=run.tol,done=run.parts.filter(p=>p.known!=null&&p.known<=S.t).sort((a,b)=>a.known-b.known);
  const top=Math.max(tol*1.45,...run.parts.map(p=>Math.abs(p.dev)))*1.08,max=Math.max(run.options.qty,run.parts.length),x=i=>8+(W-16)*(i+.5)/max,y=v=>H/2-v/top*(H/2-6);
  const dots=done.map((p,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(p.dev).toFixed(1)}" r="${max>180?2:2.7}" class="${p.ok?'':'bad'}"><title>Part ${p.id}: ${signed(p.dev)} mm</title></circle>`).join('');
  const ghosts=done.map((p,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(Math.max(-top,Math.min(top,p.raw))).toFixed(1)}" r="1.5" class="raw"/>`).join('');
  const out=done.filter(p=>Math.abs(p.raw)>tol).length;
  return `<svg class="cellChart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Deviation of each measured part from its target"><rect x="0" y="${y(tol)}" width="${W}" height="${y(-tol)-y(tol)}"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}"/>${ghosts}${dots}<text x="4" y="${y(tol)-5}">+${tol} mm limit</text><text x="4" y="${y(-tol)+14}">−${tol} mm limit</text></svg>
  <div class="cellLegend"><span><i></i>Measured</span><span><i class="raw"></i>Without correction</span></div>
  <p>${correcting()?(out?`${out} of these ${done.length} parts would be scrap without correction. It learns how fast each cutter wears and moves the tool path before parts go out.`:`Each dot is one part, ${done.length} so far. The faint dots show where it would have landed if the cell only measured.`):`Correction is off. The cutters wear and the ${run.options.measure} drifts. The gauge can only catch bad parts after they are cut.`}</p>`
 }
 const doing={cut:s=>(s.recut?'Recutting ':'Cutting ')+'part '+s.part,tool:()=>'Changing its cutter',down:s=>'Stopped until '+clockAt(s.until),other:()=>'Another customer’s parts',wait:()=>'Waiting for the robot'};
 function robotText(){
  const r=robotAt(S.run,S.t),m=r.mill!=null?' mill '+(r.mill+1):'';
  return {wait:'Idle',pick:'Picking up a blank',move:r.old?'Taking part '+r.old+' to the gauge':r.new?'Carrying a blank to'+(r.task?' mill '+(r.task.mill+1):''):'Returning to the station',ready:'Waiting at'+m,swap:'Swapping parts in'+m,load:'Loading'+m,unload:'Emptying'+m,gauge:'Measuring part '+r.old,place:'Putting part '+r.old+' in its tray'}[r.act]
 }
 function orderPanel(){
  const m=S.model;if(!m)return '<div class="pxEyebrow">Overnight cell</div><h2>Getting a part ready</h2>';
  const run=S.run,q=quote(run),k=pace(run),own=m!==sample,o=order,name=esc(m.name);
  const slow=k.limit==='robot'?`<p class="cellNote">The robot is the limit here. Each trip takes ${k.trip.toFixed(1)} minutes, so another mill would mostly wait.</p>`:'';
  return `<div class="pxEyebrow">Overnight cell · Simulation</div><h2>Order tonight. <br>Parts by morning.</h2>
  <p>The cell runs from 17:00 with nobody there. Set your order, then try to upset it.</p>
  <div class="cellFile"><span><b>${name}</b>${m.dims.map(v=>+v.toFixed(1)).join(' × ')} mm</span>${btn('part',own?'Change part':'Use your own','pxLink')}</div>
  <label class="cellQty">Quantity<output>${o.qty}</output><input type="range" id="cellQty" min="10" max="300" step="10" value="${o.qty}"></label>
  <div class="cellGrid"><div><span>Material</span>${pick('metal',[['al','Aluminium'],['ss','Stainless']],o.metal,'Material')}</div>
  <div><span>Tightest limit, mm</span>${pick('limit',limits.map((l,i)=>[i,'±'+l.tol]),o.limit,'Tolerance')}</div>
  <div><span>Mills</span>${pick('mills',[[2,'2'],[3,'3'],[4,'4']],o.mills,'Mills')}</div>
  <div><span>Queue</span>${pick('rush',[['false','Normal'],['true','Rush']],o.rush,'Queue')}</div></div>
  <div class="cellQuote"><div><span>Ready</span><b>${when(run.finish)}</b></div><div><span>Rough price</span><b>${money(q.each,2)} each</b></div><div><span>Day shift only</span><b>${when(q.staffed)}</b></div></div>
  ${problem?`<p class="cellWarn">${esc(problem)} The cell cannot take this part.</p>`:slow}
  <div class="pxActions">${btn('start',icon('play')+'Start the night','pxMain',problem?'disabled':'')}</div>`
 }
 function runPanel(){
  const run=S.run,s=snapshot(run,S.t),o=run.options,over=S.t>=run.finish-.01,e=s.event;
  const head=over?`<h2>${o.qty} good parts by ${clockAt(run.finish)}</h2>`:`<h2 class="cellClock">${clockAt(S.t)}</h2>`;
  const tally=`<div class="cellCount"><b>${s.good}</b> of ${o.qty} good parts${s.rev==='B'?', version B':''}<i><u style="width:${Math.min(100,s.good/o.qty*100)}%"></u></i></div>`;
  const shift=before!=null&&Math.abs(before-run.finish)>1?`<p class="cellShift">Finish moves from ${clockAt(before)} to <b>${when(run.finish)}</b>.</p>`:'';
  const extra=[s.bad&&[s.bad+' out of limits','warn'],s.lost&&[s.lost+' lost in a stopped mill','warn'],s.waiting&&[s.waiting+' waiting to be recut',''],s.leftover&&[s.leftover+' left as version A','warn']].filter(Boolean);
  let body='';
  if(S.tab==='now')body=over?rows([['Set aside',run.scrap+run.lost?run.scrap+run.lost+' parts':'None',run.scrap+run.lost?'warn':'ok'],['Corrections made',run.offsets.length],['Time mills spent cutting',Math.round(run.spindle*100)+'%'],['Same work, day shift only',when(quote(run).staffed)]])
   :`<div class="cellWhy"><b>${esc(e.title)}</b><p>${esc(e.why)}</p></div>`+rows([['Robot',robotText()],...s.mills.map(m=>['Mill '+(m.i+1),doing[m.kind](m)+(m.kind==='cut'?', '+Math.round(m.phase*100)+'%':''),m.kind==='down'?'warn':'']),...(extra.length?[['Set aside',extra.map(x=>x[0]).join(', '),extra[0][1]]]:[])]);
  if(S.tab==='quality')body=chart();
  if(S.tab==='log')body=`<div class="cellLog">${run.events.filter(e=>e.t<=S.t).reverse().map(e=>`<button data-cell="at.${e.t}" class="${e.kind}"><time>${clockAt(e.t)}</time><span><b>${esc(e.title)}</b>${esc(e.why)}</span></button>`).join('')}</div>`;
  const tools=over?`<div class="pxActions">${btn('new','Plan another night','pxMain')}${btn('csv','Download readings','pxSoft')}</div>${stops.length||change||switches.length?`<div class="pxActions">${btn('clean','See the same night undisturbed','pxLink')}</div>`:''}`:'';
  return `<div class="pxEyebrow">Overnight cell · Simulation</div>${head}${tally}${shift}
  ${pick('tab',[['now',over?'Result':'Now'],['quality','Quality'],['log','Decisions']],S.tab,'Panel')}<div class="cellBody" tabindex="-1">${body}</div>${tools}`
 }
 function tryPanel(){
  if(S.stage==='order'||S.t>=S.run.finish-.01)return '';
  if(S.ask)return `<span>Version B: make the ${S.run.options.measure}</span>${btn('design.0.5','0.5 mm larger','pxSoft')}${btn('design.-0.5','0.5 mm smaller','pxSoft')}${btn('ask','Cancel','pxSoft')}`;
  const cutting=snapshot(S.run,S.t).mills.some(m=>m.kind==='cut');
  return `<span>Try to upset it</span>${btn('stop','Break a cutter','pxSoft',cutting?'':'disabled')}${btn('ask',change?'Design changed':'Change the design','pxSoft',change?'disabled':'')}${btn('control',correcting()?'Stop it correcting':'Let it correct again','pxSoft')}`
 }
 function csv(){
  const run=S.run,line=p=>[p.id,p.rev,p.mill+1,clockAt(p.start),p.dev.toFixed(4),p.offset.toFixed(3),p.lostAt!=null?'lost':p.ok?'pass':'fail'].join(',');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['part,version,mill,cut_start,deviation_mm,correction_mm,result (simulated)',...run.parts.map(line)].join('\n')],{type:'text/csv'}));
  a.download='overnight-readings.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
 function act(k){
  const [key,...rest]=k.split('.'),v=rest.join('.');
  if(key==='part')return choosePart();
  if(key==='start')return start();
  if(key==='metal'||key==='limit'||key==='mills'||key==='rush'){order[key]=key==='metal'?v:key==='rush'?v==='true':+v;plan()}
  if(key==='play')toggle();
  if(key==='pace'){S.pace=v;if(S.stage==='order')start(),S.pace=v;S.playing=S.t<S.run.finish}
  if(key==='view'){S.view=v;if(v==='mill'){const s=snapshot(S.run,S.t).mills;S.focus=(s.find(m=>m.kind==='cut')||s[0]).i}reset()}
  if(key==='mill'){S.focus=+v;S.view='mill';reset()}
  if(['view','mill','tab','new','clean','play'].includes(key))S.news='';
  if(key==='tab')S.tab=v;
  if(key==='at')seek(+v);
  if(key==='ask')S.ask=!S.ask;
  if(key==='stop'){const m=snapshot(S.run,S.t).mills.filter(m=>m.kind==='cut'),t=S.t+.05,hit=(m.find(m=>m.i===S.focus)||m[0]);if(hit)meddle(()=>stops=[...stops,{mill:hit.i,at:t}],'stop')}
  if(key==='design')meddle(()=>change={at:S.t+.05,delta:+v},(+v>0)===S.run.options.inside?'recut':'remake');
  if(key==='control'){const on=!correcting();meddle(()=>switches=[...switches,{at:S.t+.05,on}]);S.tab='quality'}
  if(key==='new'){S.stage='order';S.t=0;S.playing=false;stops=[];change=null;switches=[];before=null;S.view='cell';plan();reset()}
  if(key==='clean'){const t=S.run.finish;stops=[];change=null;switches=[];before=t;plan();S.t=S.run.finish}
  if(key==='csv')csv();
  dirty=true
 }
 function toggle(){if(S.stage==='order')return start();if(S.t>=S.run.finish-.01)S.t=0;S.playing=!S.playing;dirty=true}
 function seek(t){S.ask=false;if(S.stage==='order'){S.stage='run'}S.t=Math.max(0,Math.min(S.run.finish,t));S.playing=false;dirty=true}
 ui.addEventListener('click',e=>{const b=e.target.closest('[data-cell]');if(b&&!b.disabled)act(b.dataset.cell)});
 ui.addEventListener('input',e=>{
  if(e.target.id==='cellQty'){order.qty=+e.target.value;S.run=simulate(options());drawPlan();const q=side.querySelector('.cellQuote'),d=document.createElement('div');d.innerHTML=orderPanel();q.replaceWith(d.querySelector('.cellQuote'));side.querySelector('output').textContent=order.qty}
  if(e.target.id==='cellSeek')seek(+e.target.value)
 });
 function tick(dt){
  S.clock+=dt;if(!S.playing||!S.run)return;
  // Follow the robot closely, then hurry through the minutes when it has nothing to do.
  const busy=robotAt(S.run,S.t).task,next=S.run.tasks.find(k=>k.start>S.t);
  if(S.pace==='skim')S.t+=dt*S.run.finish/80;
  else if(busy)S.t+=dt*.24;
  else S.t=Math.min(next?next.start:S.run.finish,S.t+dt*3.2);
  if(S.t>=S.run.finish){S.t=S.run.finish;S.playing=false;S.view='cell';dirty=true}
 }
 let last=0,shown='';
 function paint(){
  const run=S.run;ui.classList.toggle('planning',S.stage==='order');ui.dataset.view=S.view;
  S.scene=S.stage==='order'?'order':S.t>=(run?.finish??1e9)-.01?'done':S.view+'/'+S.tab;
  if(!run){if(dirty)put(side,orderPanel());dirty=false;return}
  S.p=S.t/run.finish;
  const now=performance.now();
  if(dirty||S.stage==='run'&&now-last>240){
   last=now;const focus=side.contains(document.activeElement)&&document.activeElement.dataset.cell,scroll=side.querySelector('.cellBody')?.scrollTop||0,html=S.stage==='order'?orderPanel():runPanel();
   if(html!==shown){shown=html;side.innerHTML=html;const q=side.querySelector('.cellBody');if(q)q.scrollTop=scroll;if(focus)side.querySelector(`[data-cell="${CSS.escape(focus)}"]`)?.focus({preventScroll:true})}
   put(el('cellTry'),tryPanel());
   for(const [k,v] of [['pace',S.pace],['view',S.view]])for(const b of el('cellKeys').querySelectorAll(`[data-cell^="${k}."]`))b.setAttribute('aria-pressed',String(b.dataset.cell===k+'.'+v));
   const over=S.stage==='run'&&S.t>=run.finish-.01,b=el('cellPlay');put(b,icon(over?'reset':S.playing?'pause':'play'));b.setAttribute('aria-label',over?'Replay the night':S.playing?'Pause':'Play the night');
   dirty=false
  }
  put(el('cellTime'),clockAt(S.t)+' <em>'+(S.t<night?'Nobody on site':'Day shift is in')+'</em>');
  el('cellHead').style.left=S.t/run.span*100+'%';const r=el('cellSeek');if(document.activeElement!==r||S.playing)r.value=S.t;
  // Labels that follow the mills.
  const pins=el('cellPins'),wide=S.view==='cell'&&S.snap&&!world.small;pins.hidden=!wide;
  if(wide){
   const list=S.snap.mills.map(m=>({k:'mill.'+m.i,text:'Mill '+(m.i+1)+(m.kind==='cut'?' · '+(m.recut?'recut ':'part ')+m.part:m.kind==='down'?' · stopped':m.kind==='tool'?' · new cutter':m.kind==='other'?' · other work':''),bad:m.kind==='down'})).concat([{k:'view.gauge',text:'Gauge'}]);
   if(pins.children.length!==list.length)pins.innerHTML=list.map(()=>'<button></button>').join('');
   list.forEach((q,i)=>{const b=pins.children[i],[x,y,off]=world.project(S.points[i]);b.dataset.cell=q.k;if(b.textContent!==q.text)b.textContent=q.text;b.classList.toggle('bad',!!q.bad);b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;b.style.visibility=off||x<innerWidth*.27?'hidden':'visible'})
  }
 }
 function key(k){if(k===' ')toggle();if(k==='ArrowRight')seek(S.t+15);if(k==='ArrowLeft')seek(S.t-15);if(k==='r')reset()}
 // For the guided walkthrough: get a part ready ahead of time, then look in on a
 // night that is already under way, with every mill cutting.
 // It always runs the example part and the usual order, so the words fit the night.
 let kept=null;
 const prepare=()=>{if(!S.model)enter();example()};
 function watch(view,fresh){
  if(!sample||!S.run){awaiting=view;enter();return}
  kept??={order,stops,change,switches,before,fitted,S:Object.fromEntries(['model','stage','t','playing','pace','view','tab','ask','focus','news'].map(k=>[k,S[k]]))};
  if(fresh||S.stage!=='run'){S.stage='run';before=null;stops=[];change=null;switches=[];S.ask=false;S.pace='watch';S.model=sample;order={...usual};fit();plan();S.t=(S.run.tasks.find(k=>k.start>180)||{start:0}).start;S.focus=undefined}
  S.view=view;S.playing=true;dirty=true;reset()
 }
 // Hand the cell back as it was, with any night someone had set up themselves.
 function leave(){
  awaiting='';if(!kept)return;
  ({order,stops,change,switches,before,fitted}=kept);Object.assign(S,kept.S);kept=null;plan()
 }
 return {S,enter,tick,paint,key,act,watch,prepare,leave,get watching(){return !!kept&&S.model===sample&&S.stage==='run'}}
}
