import {options,compare,requests,requestPrice,byHand,plants,night,nights,snapshot,quote,clockAt,week,when,rushAt,costPerPart,shopCost,forgeCost,softwareCase,cellCase,factoryCase,seats} from './vision15.js';
import {photo,slider,matrix} from './vision-kit15.js';
import {icon} from './icons.js';

const usd=v=>'$'+Math.round(v).toLocaleString('en-US'),big=v=>Math.abs(v)>=1e6?(v<0?'−':'')+'$'+(Math.abs(v)/1e6).toFixed(1)+' million':(v<0?'−':'')+usd(Math.abs(v));
const keys=['software','cell','factory','compare'],seatName=k=>seats.find(s=>s.key===k).name;
const stages=['Reading the shape','Planning the cuts','Working out the price','Ready'];

// Phase 1, one tab for each way to start. Each tab holds a demo you can work,
// its economics with every assumption on show, and the test that would settle it.
export function makePhase1({root,go}){
 const S={option:'software',who:'first',
   soft:{at:requests.map(()=>-1),sel:0,answers:{},sent:{},plant:0,fixed:''},cell:{t:0,stop:false,playing:false},week:{urgent:false,down:false,pick:-1},
   shops:100,designs:10,hours:3,price:650,extra:80,margin:55,cells:4,running:50,batch:10,choice:''};
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,runs={};let timer=0,play=0;
 const run=()=>runs[S.who+S.cell.stop]||=night(S.who,S.cell.stop);
 root.innerHTML=`<section class="vDark vStart"><div class="vIn"><h1>Phase 1: three ways to start</h1><p>We haven’t chosen one. Choosing well is the first job of the founding team, so here are all three, working, with the numbers open. Change anything.</p><div data-matrix></div></div></section>
 <div class="vTabs"><div role="tablist" aria-label="Ways to start">${[...options.map(o=>[o.key,o.name]),['compare','Compare']].map(([k,n])=>`<button role="tab" data-v="option.${k}">${n}</button>`).join('')}</div>
 <div class="vWho" role="group" aria-label="Customers"><button data-p="who.first">First customers</button><button data-p="who.later">Ultimate customers</button></div></div><div data-body></div>`;
 const $=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)],option=()=>options.find(o=>o.key===S.option);

 function body(){
   if(S.option==='compare')return comparison();
   const o=option(),w=o[S.who],i=options.indexOf(o),next=options[i+1];
   return `<section class="vLight vPitch"><div class="vIn vTwo"><div><h2>${o.line}</h2><p>${o.pitch}</p><div class="vFor"><span>${S.who==='first'?'Who buys first':'Who we want in the end'}</span><h3>${w.who}</h3><p>${w.why}</p></div></div><figure>${photo(o.image,'','','(max-width:900px) 100vw, 50vw')}</figure></div></section>
   <section class="vDark vDemo" id="demo"><div class="vIn">${{software:softDemo,cell:cellDemo,factory:weekDemo}[o.key]()}</div></section>
   <section class="vLight"><div class="vIn"><div class="vHead"><h2>What we’d have to build</h2></div><ol class="vBuild">${o.build.map(([n,t,seat])=>`<li data-own="${seat}"><h3>${n}</h3><p>${t}</p><span>${seatName(seat)}</span></li>`).join('')}</ol></div></section>
   <section class="vLight vMoney"><div class="vIn"><div class="vHead"><h2>How the money works</h2><p>${{software:'A shop pays for the hours it gets back.',cell:'The customer already owns the building and the orders. The cell adds hours to both.',factory:'We pay for the machines and keep the whole price.'}[o.key]} Every input below is an assumption. Move it.</p></div><div class="vTwo"><div class="vSliders">${money[o.key]()}</div><div class="vSums" data-sums></div></div>${o.key==='factory'?`<div class="vCost"><h3>Why small orders can work</h3><p>In a normal shop, one part carries hours of planning and setup. Spread over 500 parts that cost disappears. For one part it is the price. If FORGE removes most of those hours, a single part stops being a favour.</p><div data-cost></div></div>`:''}</div></section>
   <section class="vDark vJudge"><div class="vIn"><dl><div><dt>Why start here</dt><dd>${o.good}</dd></div><div><dt>What could sink it</dt><dd>${o.risk}</dd></div><div><dt>What it would prove</dt><dd>${o.proves}</dd></div><div><dt>What it leaves open</dt><dd>${o.open}</dd></div></dl>
   <div class="vTest"><span>The first test</span><h3>${o.test}</h3><p><b>If it passes:</b> ${o.next}</p></div>
   <div class="vGo">${next?`<button class="vMain" data-v="option.${next.key}">Next: ${next.name}</button>`:`<button class="vMain" data-v="option.compare">Compare all three</button>`}</div></div></section>`
 }

 // 1. Software. Monday's quote requests, or one part across four plants.
 function softDemo(){
   if(S.who==='later')return plantDemo();
   const Q=S.soft,r=requests[Q.sel],at=Q.at[Q.sel],ready=at>=3,answer=Q.answers[r.key],extra=r.ask&&answer!=null?r.ask.add[answer]:0,sent=Object.keys(Q.sent).length,started=Q.at.some(a=>a>=0);
   return `<div class="vHead"><h2>Monday, 08:00. Four requests are waiting.</h2><p>${started?(sent===4?'The queue is empty. The programmer spent the morning on the one hard part, and the shop answered every customer before lunch.':'FORGE does the first pass on all four. A person decides what it isn’t sure about, and approves the rest.'):'One programmer, a full day already, and four customers who asked other shops too.'}</p></div>
   <div class="vDesk"><div class="vQueue">${requests.map((q,i)=>{const a=Q.at[i];return `<button data-p="req.${i}" aria-pressed="${i===Q.sel}">${photo(q.key.toLowerCase().replace('-',''),'')}<span><b>${q.name}</b><small>${q.qty} for a ${q.from.toLowerCase()}</small></span><em class="${Q.sent[q.key]?'sent':a>=3?q.ask&&Q.answers[q.key]==null?'ask':'ok':a>=0?'busy':''}">${Q.sent[q.key]?'Sent':a>=3?q.ask&&Q.answers[q.key]==null?'Needs you':'Ready':a>=0?stages[a]:'Waiting'}</em></button>`}).join('')}
     ${started?`<p class="vTally"><b>${sent} of 4</b> answered. By hand, this queue is about ${byHand*4} hours of work.</p>`:'<button class="vMain" data-p="plan">Plan all four</button>'}</div>
    <div class="vPlan"><figure>${photo(r.key.toLowerCase().replace('-',''),r.name)}</figure><div><h3>${r.name}</h3><p class="vEg">${r.metal}, ${r.size}, ${r.qty} parts</p>
     ${at<0?'<p>Nobody has opened this file yet.</p>':`<ul>${r.found.map((f,i)=>`<li style="--n:${i}">${f}</li>`).join('')}</ul>`}
     ${at>=1?`<p><b>${r.way}.</b> ${r.note}</p>`:''}
     ${at>=2?`<dl><div><dt>Time each</dt><dd>${r.minutes+extra} min</dd></div><div><dt>Price each</dt><dd>$${requestPrice(r,extra).toFixed(2)}</dd></div><div><dt>Order</dt><dd>${usd(requestPrice(r,extra)*r.qty)}</dd></div></dl>`:''}
     ${ready&&r.ask?`<div class="vQuestion"><b>${r.ask.q}</b><div>${r.ask.a.map((a,i)=>`<button class="vSoft" data-p="ans.${i}" aria-pressed="${answer===i}">${a}</button>`).join('')}</div></div>`:''}
     ${ready?`<button class="vMain" data-p="send" ${r.ask&&answer==null||Q.sent[r.key]?'disabled':''}>${Q.sent[r.key]?'Quote and program sent':'Approve and send'}</button>`:''}</div></div></div>
   <p class="vSmall">The shapes, routes and minutes come from the planner under <button class="vLink" data-v="go.cad">Your part</button>, which reads these four files. The questions, the queue and ${byHand} hours by hand for each new part are illustrative.</p>`
 }
 function plantDemo(){
   const Q=S.soft,p=plants[Q.plant],fix=!p.ok&&Q.fixed;
   return `<div class="vHead"><h2>One part, four plants, one standard</h2><p>A company with four sites makes the same bearing mount in all of them. Now the seat has to be right to 0.01 mm. The plan stays the same. The way each machine carries it out does not.</p></div>
   <div class="vPlants"><div role="group" aria-label="Plants">${plants.map((x,i)=>{const ok=x.ok||Q.fixed;return `<button data-p="plant.${i}" aria-pressed="${i===Q.plant}"><b>${x.name}</b><span>${x.machine}</span><em class="${ok?'ok':'ask'}">${ok?'Ready':'Needs you'}</em></button>`}).join('')}</div>
   <div class="vPlan"><figure>${photo('bm110','Bearing mount')}</figure><div><h3>${p.name}: ${p.machine.toLowerCase()}</h3><dl><div><dt>How it’s held</dt><dd>${fix==='move'?'Two grips, seat left rough':p.way}</dd></div><div><dt>Time each</dt><dd>${fix==='move'?58:p.minutes} min</dd></div><div><dt>Proven to hold</dt><dd>${fix==='prove'?'0.01 mm':p.holds}</dd></div></dl>
   ${p.ok?'<p>The machine has held this limit on past parts, so the plan goes straight to the operator with the reasons attached.</p>':!Q.fixed?'<div class="vQuestion"><b>This mill has only been proven to 0.03 mm. The seat needs 0.01 mm. What should happen?</b><div><button class="vSoft" data-p="fix.move">Finish the seat at Plant 1</button><button class="vSoft" data-p="fix.prove">Prove the machine first</button></div></div>':Q.fixed==='move'?'<p>Plant 3 does the heavy cutting. Plant 1 finishes the seat on the machine that can hold it. The part takes a day longer, and nobody has to hope.</p>':'<p>Plant 3 cuts and measures 30 seats. All 30 are inside 0.01 mm, so the machine is cleared for this part, and the measurements stay on file.</p>'}
   <div class="vRecord"><b>Kept with every part</b><p>${Q.fixed?`Limit changed to 0.01 mm. Plant 3 was stopped, ${Q.fixed==='move'?'and the seat moved to Plant 1':'then cleared after 30 measured parts'}. Approved by a named engineer.`:'Limit changed to 0.01 mm. Three plants cleared. Plant 3 stopped, waiting for a decision.'}</p></div></div></div></div>
   <p class="vSmall">Illustrative plants and machines. The part is one of the example files in this app.</p>`
 }
 function plan(){
   clearInterval(timer);if(still){S.soft.at=S.soft.at.map(()=>3);draw();return}
   S.soft.at=S.soft.at.map((_,i)=>i?-1:0);draw();let n=0;
   timer=setInterval(()=>{n++;S.soft.at=S.soft.at.map((_,i)=>Math.max(-1,Math.min(3,n-i)));S.soft.sel=Math.min(3,Math.max(0,n-2));if(n>=6){clearInterval(timer);S.soft.sel=0}draw()},850)
 }

 // 2. A cell. The same photo by day and by night, driven by the simulator.
 function cellDemo(){
   const o=nights[S.who];
   return `<div class="vHead"><h2>17:00. Everyone goes home.</h2><p>Tonight’s order is ${o.label}. Drag through the night, then stop a mill and see who has to get out of bed.</p></div>
   <div class="vNightly"><figure class="vCell">${photo('day','','vDay','70vw')}${photo('night','The machining cell at night','vNight','70vw')}<b class="vClock" data-clock></b>${[[36.5,5,0],[65,10,1],[90,18,2]].map(([x,y,i])=>`<span class="vPin" style="left:${x}%;top:${y}%" data-mill="${i}"></span>`).join('')}<span class="vPin" style="left:8%;top:33%" data-tray></span></figure>
   <div class="vTallies" data-cell-sums aria-live="polite"></div></div>
   <div class="vNightBar"><button class="vMain" data-p="play"></button><input type="range" data-t min="0" max="930" step="1" value="${S.cell.t}" aria-label="Time of night"><button class="vSoft" data-p="stop" aria-pressed="${S.cell.stop}">${S.cell.stop?'Mend mill 02':'Break mill 02 at 01:00'}</button></div>
   <div class="vLanes" data-lanes></div>
   <div class="vGo"><button class="vLink" data-v="go.cell">Open the live 3D cell${icon('right')}</button></div><p class="vSmall">Times come from the cell simulator in this app. Its reliability is an assumption, and proving it is the whole point of the first test.</p>`
 }
 const dark=t=>{const up=t<30?0:t<120?(t-30)/90:t<800?1:t<880?1-(t-800)/80:0;return up};
 function paintCell(){
   if(S.option!=='cell'||!$('.vCell'))return;
   const r=run(),t=S.cell.t,s=snapshot(r,t),done=t>=r.finish,n=dark(t);
   $('.vCell .vNight').style.opacity=n;$('.vCell').classList.toggle('late',n>.5);$('[data-clock]').textContent=clockAt(t);$('[data-t]').value=t;
   $$('[data-mill]').forEach(p=>{const m=s.mills[+p.dataset.mill],down=S.cell.stop&&+p.dataset.mill===1&&t>=480;p.className='vPin'+(down?' bad':m.kind==='cut'?' on':'');p.textContent=down?'Stopped. Its part is waiting.':m.kind==='cut'?`Cutting part ${m.part}`:m.kind==='tool'?'Changing a worn cutter':m.kind==='other'?'Finishing another order':done?'Done':'Loading'});
   $('[data-tray]').textContent=`${Math.min(s.good,r.options.qty)} good`;
   const span=930,x=v=>Math.max(0,Math.min(100,v/span*100));
   $('[data-lanes]').innerHTML=[0,1,2].map(i=>`<div><span>Mill 0${i+1}</span><div>${r.segments.filter(g=>g.mill===i&&g.end>0).map(g=>`<i class="${g.kind}" style="left:${x(g.start)}%;width:${Math.max(.15,x(g.end)-x(g.start)-.12)}%"></i>`).join('')}</div></div>`).join('')+`<b style="--at:${t/span}"></b><p><span>17:00</span><span>20:52</span><span>00:45</span><span>04:37</span><span>08:30</span></p>`;
   const fixes=r.events.filter(e=>e.kind==='offset'&&e.t<=t).length,q=quote(r);
   $('[data-cell-sums]').innerHTML=`<div><b>${Math.min(s.good,r.options.qty)} of ${r.options.qty}</b><span>good parts so far</span></div><div><b>${fixes}</b><span>corrections for tool wear</span></div><div><b>0</b><span>people woken up</span></div><div><b>${clockAt(r.finish)}</b><span>${S.cell.stop?'finished. The other two mills took over':'last part on the tray'}</span></div><div><b>$${q.each.toFixed(2)}</b><span>each, at the shop rates we assume</span></div>`;
   const b=$('[data-p=play]');b.textContent=S.cell.playing?'Pause':t>=930?'Run it again':'Run the night'
 }
 function playNight(on){
   S.cell.playing=on;cancelAnimationFrame(play);if(!on){paintCell();return}
   if(S.cell.t>=930)S.cell.t=0;let last=performance.now();
   const tick=now=>{if(!S.cell.playing||S.option!=='cell'||!root.offsetParent)return void(S.cell.playing=false);S.cell.t=Math.min(930,S.cell.t+(now-last)*.055);last=now;if(S.cell.t>=930)S.cell.playing=false;paintCell();if(S.cell.playing)play=requestAnimationFrame(tick)};
   play=requestAnimationFrame(tick)
 }

 // 3. Our own factory. One real schedule, and what a surprise does to it.
 function weekDemo(){
   const w=week(S.who,S.week),W=S.week,span=120,p=v=>Math.min(100,v/span*100),pick=w.orders[W.pick],rush=w.orders.find(o=>o.rush),lateOnes=w.orders.filter(o=>o.late);
   const spare=Math.round((1-w.running)*100),names=lateOnes.map(o=>o.name.toLowerCase()).join(' and ');
   const says=!W.urgent&&!W.down?(S.who==='first'?`${w.orders.length} small orders, all on time, and ${spare}% of the week is still free. That spare room looks like waste. Now add a surprise.`:`Five long orders fill most of the week. The machines earn more, and nothing is late. Now add a surprise.`):
     S.who==='first'?`${W.urgent?`The urgent order goes into the next gap and ships ${when(rush.done)}, ${Math.round(rush.done-rushAt)} hours after it arrived. `:''}${W.down?'Cell 2 stops for a day and its work moves to cell 1. ':''}Nothing else is late. The spare room is what fast delivery is made of.`:
     `${W.urgent?`The urgent order has to wait for a long one to finish and ships ${when(rush.done)}. `:''}${W.down?'Cell 2 stops for a day and its order moves. ':''}${lateOnes.length?`Late: ${names}. `:''}Full machines have nowhere to put a surprise. Fast parts and long contracts need separate cells, and that is a decision to make on purpose.`;
   return `<div class="vHead"><h2>${S.who==='first'?'One week, fourteen customers, two cells':'One week, three customers, four cells'}</h2><p>${S.who==='first'?'Small teams order a few parts at a time and change their minds.':'A few large customers order hundreds of the same part, and expect every one to be right.'} FORGE decides which cell makes what, and in which order.</p></div>
   <div class="vGo vTop"><button class="vSoft" data-p="urgent" aria-pressed="${W.urgent}">${W.urgent?'Cancel the urgent order':'An urgent order arrives'}</button><button class="vSoft" data-p="down" aria-pressed="${W.down}">${W.down?'Bring cell 2 back':'Cell 2 breaks down'}</button></div>
   <div class="vWeek${W.urgent?' rushed':''}"><div class="vDays">${['Mon','Tue','Wed','Thu','Fri'].map(d=>`<span>${d}</span>`).join('')}</div>${Array.from({length:w.cells},(_,c)=>`<div class="vRow2"><span>Cell ${c+1}</span><div>${w.down?.cell===c?`<i class="down" style="left:${p(w.down.start)}%;width:${p(w.down.end)-p(w.down.start)}%">Stopped</i>`:''}${w.bars.filter(b=>b.cell===c).map(b=>{const o=w.orders[b.id];return `<button data-p="bar.${b.id}" class="${o.rush?'rush':''}${o.late?' late':''}${pick&&W.pick===b.id?' on':''}" style="left:${p(b.start)}%;width:${p(b.end)-p(b.start)-.25}%" title="${o.name}, ${b.qty} for ${o.from}" aria-label="${o.name}, ${b.qty} for ${o.from}">${p(b.end)-p(b.start)>o.name.length*.56?`<b>${o.name}</b>`:''}</button>`}).join('')}</div></div>`).join('')}${W.urgent?`<em style="--at:${rushAt/span}">Urgent order arrives</em>`:''}</div>
   <p class="vKey vWeekKey"><span><i></i>On time</span>${W.urgent?'<span><i class="rush"></i>The urgent order</span>':''}${lateOnes.length?'<span><i class="late"></i>Late</span>':''}</p><p class="vSays" aria-live="polite">${says}</p>
   ${pick?`<p class="vPick"><b>${pick.name}</b>, ${pick.qty} for a ${pick.from.toLowerCase()}. ${pick.mins} minutes each. Promised ${when(pick.due)}, done ${when(pick.done)}.</p>`:'<p class="vPick">Select an order to see its promise.</p>'}
   <p class="vSmall">Invented orders, scheduled live in your browser: soonest promise first, three mills to a cell, and 36 minutes to change over.</p>`
 }

 const money={
  software:()=>slider('shops','Shops using it',10,1000,10,S.shops,S.shops)+slider('designs','New designs a week, per shop',2,40,1,S.designs,S.designs)+slider('hours','Expert hours for each, today',1,8,.5,S.hours,S.hours),
  cell:()=>slider('price','Price of a cell',350,1200,10,S.price,usd(S.price*1000))+slider('extra','Extra hours a week it runs',10,128,1,S.extra,S.extra)+slider('margin','What a mill earns an hour, after metal and tools',25,110,1,S.margin,usd(S.margin)),
  factory:()=>slider('cells','Cells',1,20,1,S.cells,S.cells)+slider('running','Share of all hours the mills are cutting or changing over',5,85,1,S.running,S.running+'%')+slider('batch','Parts in a typical order',1,200,1,S.batch,S.batch)
 };
 function paintMoney(){
   if(S.option==='compare')return;
   const row=(a,b,c='')=>`<div class="${c}"><span>${a}</span><b>${b}</b></div>`,o=S.option;let h='',out={};
   if(o==='software'){const c=softwareCase(S);h=row('Expert time one shop gets back each year',Math.round(c.yearly).toLocaleString('en-US')+' hours')+row('Worth to that shop',big(c.value))+row('If we charge a fifth of it',big(c.price)+' a year')+row(`Revenue from ${S.shops} shops`,big(c.revenue)+' a year','sum')+'<p>Assumes FORGE removes 70% of the hours and an expert hour costs $70.</p>';out={shops:S.shops,designs:S.designs,hours:S.hours}}
   if(o==='cell'){const c=cellCase({price:S.price*1000,extra:S.extra,margin:S.margin});h=row('Extra cutting hours each year',Math.round(c.hours).toLocaleString('en-US'))+row('Worth to the customer, after our service fee',big(c.gain)+' a year')+row('The cell pays for itself in',c.months<120?(c.months<24?Math.round(c.months)+' months':(c.months/12).toFixed(1)+' years'):c.gain>0?'more than 10 years':'never','sum')+`<p>Three mills, cutting 60% of the added hours, and a service fee of ${usd(c.service)} a year.</p>`;out={price:usd(S.price*1000),extra:S.extra,margin:usd(S.margin)}}
   if(o==='factory'){const c=factoryCase({cells:S.cells,running:S.running/100,batch:S.batch});h=row('Price of a typical part',usd(c.price))+row('Parts a year',Math.round(c.parts).toLocaleString('en-US'))+row('Revenue',big(c.revenue))+row(c.profit<0?'Lost each year':'Left after every cost',big(Math.abs(c.profit)),'sum'+(c.profit<0?' bad':''))+row('Breaks even when mills run',c.even<1?Math.round(c.even*100)+'% of all hours':'more than every hour there is')+'<p>A 40-minute aluminium part. Each cell costs $300,000 a year, and people and the building cost $1.2 million. Assumes we can sell every part we make, which is the hard part.</p>';out={cells:S.cells,running:S.running+'%',batch:S.batch};paintCost()}
   $('[data-sums]').innerHTML=h;for(const k in out){const n=$(`[data-out=${k}]`);if(n)n.textContent=out[k]}
 }
 function paintCost(){
   const w=960,h=330,x=q=>54+Math.log10(q)/Math.log10(500)*(w-190),y=v=>h-36-Math.min(v,600)/600*(h-58),qs=Array.from({length:55},(_,i)=>500**(i/54)),path=c=>'M'+qs.map(q=>`${x(q).toFixed(1)} ${y(costPerPart(q,c)).toFixed(1)}`).join('L'),q=S.batch,a=costPerPart(q,shopCost),b=costPerPart(q,forgeCost);
   $('[data-cost]').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Cost per part against order size">${[0,200,400,600].map(v=>`<line x1="54" x2="${w-136}" y1="${y(v)}" y2="${y(v)}"/><text x="44" y="${y(v)+5}" text-anchor="end">$${v}</text>`).join('')}${[1,5,20,100,500].map(v=>`<text x="${x(v)}" y="${h-10}" text-anchor="middle">${v}</text>`).join('')}<path class="old" d="${path(shopCost)}"/><path class="line" d="${path(forgeCost)}"/><line class="at" x1="${x(q)}" x2="${x(q)}" y1="${y(a)}" y2="${y(b)}"/><circle class="old" cx="${x(q)}" cy="${y(a)}" r="7"/><circle cx="${x(q)}" cy="${y(b)}" r="7"/><text class="lab" x="${w-128}" y="${y(costPerPart(500,shopCost))-9}">Ordinary shop</text><text class="lab f" x="${w-128}" y="${y(costPerPart(500,forgeCost))+13}">FORGE target</text></svg><p class="vKey">Cost to make each part, by the number of parts in the order. At ${q} ${q===1?'part':'parts'}: <b>${usd(a)}</b> in an ordinary shop, <b>${usd(b)}</b> as our target.</p><p class="vSmall">Same block, same 40 minutes, same $60 machine hour. The ordinary shop spends 5 hours planning, 1.5 on setup and half its time attending. The target is 24 minutes, 15 minutes and a tenth.</p>`
 }

 function comparison(){
   const c=S.choice&&options.find(o=>o.key===S.choice);
   return `<section class="vLight"><div class="vIn"><div class="vHead"><h2>Side by side</h2><p>Read down a column and each one sounds right. Read across a row and you see what you’d be giving up.</p></div><div class="vTable"><table><thead><tr><td></td>${options.map(o=>`<th scope="col"><button class="vLink" data-v="option.${o.key}">${o.name}</button></th>`).join('')}</tr></thead><tbody>${compare.map(([a,...r])=>`<tr><th scope="row">${a}</th>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">First customers</th>${options.map(o=>`<td>${o.first.who}</td>`).join('')}</tr><tr><th scope="row">Ultimate customers</th>${options.map(o=>`<td>${o.later.who}</td>`).join('')}</tr></tbody></table></div></div></section>
   <section class="vDark vChoose"><div class="vIn"><div class="vHead"><h2>Which would you start with?</h2><p>This is the first real decision we’d make together. The only wrong answer is all three at once.</p></div><div class="vPickOne">${options.map(o=>`<button data-p="choose.${o.key}" aria-pressed="${S.choice===o.key}">${photo(o.image,'','','(max-width:760px) 100vw, 33vw')}<b>${o.name}</b><span>${o.line}</span></button>`).join('')}</div>
   ${c?`<div class="vArgue" aria-live="polite"><div><span>You’d argue</span><p>${c.good}</p></div><div><span>One of us would answer</span><p>${c.risk}</p></div><div><span>So the test is</span><p>${c.test}</p></div><div><span>And if it passes</span><p>${c.next}</p></div></div>`:''}
   <div class="vGo"><button class="vMain" data-v="to.team">Meet the three seats</button></div></div></section>`
 }
 function draw(){
   root.querySelector('[data-matrix]').innerHTML=matrix(S.option);
   $$('.vTabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v==='option.'+S.option)));
   $$('.vWho button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p==='who.'+S.who)));$('.vWho').hidden=S.option==='compare';
   const keep=document.activeElement?.dataset?.p;
   $('[data-body]').innerHTML=body();paintMoney();paintCell();
   if(keep)$(`[data-p="${keep}"]`)?.focus({preventScroll:true})
 }
 // Only the demo changes while someone works it, so nothing else moves.
 function redo(){
   const keep=document.activeElement?.dataset?.p,box=$('.vDemo .vIn');
   box.innerHTML={software:softDemo,cell:cellDemo,factory:weekDemo}[S.option]();paintCell();
   if(keep)$(`[data-p="${keep}"]`)?.focus({preventScroll:true})
 }
 function act(v){
   const [a,k]=v.split('.'),Q=S.soft;
   if(a==='who'){S.who=k;S.cell.t=0;S.cell.playing=false;S.cell.stop=false;S.week={urgent:false,down:false,pick:-1};draw();return}
   if(a==='choose'){S.choice=k;draw();return}
   if(a==='play'){playNight(!S.cell.playing);return}
   if(a==='plan'){plan();return}
   if(a==='req')Q.sel=+k;
   if(a==='ans')Q.answers[requests[Q.sel].key]=+k;
   if(a==='send'){Q.sent[requests[Q.sel].key]=true;const n=requests.findIndex(r=>!Q.sent[r.key]);if(n>=0)Q.sel=n}
   if(a==='plant')Q.plant=+k;
   if(a==='fix')Q.fixed=k;
   if(a==='stop'){S.cell.stop=!S.cell.stop;if(S.cell.stop&&S.cell.t<470)S.cell.t=470}
   if(a==='urgent')S.week.urgent=!S.week.urgent;
   if(a==='down')S.week.down=!S.week.down;
   if(a==='urgent'||a==='down')S.week.pick=-1;
   if(a==='bar')S.week.pick=S.week.pick===+k?-1:+k;
   redo()
 }
 root.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!b.disabled)act(b.dataset.p)});
 root.addEventListener('input',e=>{const n=e.target;if(n.matches('[data-t]')){S.cell.playing=false;S.cell.t=+n.value;paintCell()}else if(n.dataset.range in S){S[n.dataset.range]=+n.value;paintMoney()}});
 return {S,
   open(k){if(k&&keys.includes(k)&&k!==S.option){S.option=k;S.cell.playing=false}draw()},
   step(d,to){to(keys[(keys.indexOf(S.option)+d+keys.length)%keys.length])},
   reveal(scroller){const n=$('.vTabs');scroller.scrollTo({top:$('.vStart').offsetHeight,behavior:'instant'});n.querySelector('[aria-selected=true]')?.focus({preventScroll:true})}
 }
}
