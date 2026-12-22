import {options,compare,requests,requestPrice,byHand,plants,allowed,night,nightAt,nights,faultAt,clockAt,week,weeks,when,rushAt,costPerPart,minutesFor,shopCost,forgeCost,markup,softwareCase,cellCase,factoryCase,cellCost,yearly,shift,proving,seats} from './vision15.js';
import {photo,slider,matrix} from './vision-kit15.js';
import {icon} from './icons.js';

const usd=v=>'$'+Math.round(v).toLocaleString('en-US'),big=v=>Math.abs(v)>=1e6?(v<0?'−':'')+'$'+(Math.abs(v)/1e6).toFixed(1)+' million':(v<0?'−':'')+usd(Math.abs(v));
const keys=['software','cell','factory','compare'],seatName=k=>seats.find(s=>s.key===k).name;
const stages=['Reading the shape','Planning the cuts','Working out the price','Ready'];
const a=who=>(/^(?!uni)[aeiou]/i.test(who)?'an ':'a ')+who.toLowerCase(),count=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen'];
const morning=930,hours=[0,180,360,540,720,morning];

// Phase 1, one tab for each way to start. Each tab holds a demo you can work,
// its economics with every assumption on show, and the test that would settle it.
export function makePhase1({root,go}){
 const S={option:'software',who:'first',
   soft:{at:requests.map(()=>-1),sel:0,answers:{},sent:{},plant:0,fixed:'',picked:false},cell:{t:0,fault:'',playing:false},week:{urgent:false,down:false,pick:-1},
   shops:100,designs:10,hours:4,price:1100,extra:80,margin:90,build:cellCost/1000,cells:4,running:50,batch:10,cut:40,add:45,choice:''};
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,runs={};let timer=0,play=0;
 const run=(who=S.who,fault=S.cell.fault)=>runs[who+fault]||=night(who,fault);
 const need=compare.find(r=>r[0]==='Money needed first');
 root.innerHTML=`<section class="vDark vStart"><div class="vIn"><h1>Phase 1: three ways to start</h1><p>This is research and ideation. We haven’t chosen one, and none of them exists yet. Choosing well is the first job of the founding team, so here is a demo of each, with the numbers open. Change anything.</p>
 <div class="vWays">${options.map((o,i)=>`<article>${photo(o.image,'','','(max-width:760px) 100vw, 33vw',true)}<h2>${o.name}</h2><p>${o.line}</p><dl><div><dt>Who buys first</dt><dd>${o.first.who}</dd></div><div><dt>Money needed first</dt><dd>${need[i+1]}</dd></div></dl><button class="vMain" data-v="try.${o.key}">${o.go}</button></article>`).join('')}</div></div></section>
 <div class="vTabs"><div role="tablist" aria-label="Ways to start">${[...options.map(o=>[o.key,o.name]),['compare','Compare']].map(([k,n])=>`<button role="tab" id="way-${k}" aria-controls="way" data-v="option.${k}">${n}</button>`).join('')}</div>
 <div class="vWho" role="group" aria-label="Customers"><button data-p="who.first">First customers</button><button data-p="who.later">Ultimate customers</button></div></div><div data-body id="way" role="tabpanel"></div>`;
 const $=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)],option=()=>options.find(o=>o.key===S.option);

 function body(){
   if(S.option==='compare')return comparison();
   const o=option(),w=o[S.who],i=options.indexOf(o),next=options[i+1];
   return `<section class="vLight vPitch"><div class="vIn vTwo"><div><h2>${o.line}</h2><p>${o.pitch}</p><div class="vFor"><span>${S.who==='first'?'Who buys first':'Who we want in the end'}</span><h3>${w.who}</h3><p>${w.why}</p></div></div><figure>${photo(o.shot||o.image,'','','(max-width:900px) 100vw, 50vw')}<figcaption>Concept image. This is research and ideation, and none of it exists yet.</figcaption></figure></div></section>
   <section class="vDark vDemo" id="demo"><div class="vIn">${demo()}</div></section>
   <section class="vLight"><div class="vIn"><div class="vHead"><h2>What we’d have to build</h2>${w.adds?`<p>For these customers, add ${w.adds}</p>`:''}</div><ol class="vBuild">${o.build.map(([n,t,seat])=>`<li data-own="${seat}"><h3>${n}</h3><p>${t}.</p><span>${seatName(seat)}</span></li>`).join('')}</ol></div></section>
   <section class="vLight vMoney"><div class="vIn"><div class="vHead"><h2>How the money works</h2><p>${{software:'A shop pays for the hours it gets back.',cell:'The customer already owns the building and the orders. The cell adds hours to both.',factory:'We pay for the machines and keep the whole price. The sliders start at the week above.'+(S.who==='later'?' Long contracts pay a thinner margin.':'')}[o.key]} Every input is an assumption. Move it.</p></div><div class="vTwo"><div class="vSliders">${money[o.key]()}</div><div class="vSums" data-sums></div></div>${o.key==='factory'?`<div class="vCost"><h3>Why small orders can work</h3><p>In a normal shop, one part carries hours of planning and setup. Spread over 500 parts that cost disappears. For one part it is the price. If FORGE removes most of those hours, a single part stops being a favour.</p><div data-cost></div></div>`:''}</div></section>
   <section class="vDark vJudge"><div class="vIn"><dl><div><dt>Why start here</dt><dd>${o.good}</dd></div><div><dt>What could sink it</dt><dd>${o.risk}</dd></div><div><dt>What it would prove</dt><dd>${o.proves}</dd></div><div><dt>What it leaves open</dt><dd>${o.open}</dd></div></dl>
   <div class="vTest"><span>The first test</span><h3>${o.test}</h3><p><b>Our first guess at a pass:</b> ${o.pass}.</p><p><b>If it passes:</b> ${o.next}</p></div>
   <div class="vGo">${next?`<button class="vMain" data-v="option.${next.key}">Next: ${next.name}</button>`:`<button class="vMain" data-v="option.compare">Compare all three</button>`}</div></div></section>`
 }
 const demo=()=>({software:softDemo,cell:cellDemo,factory:weekDemo})[S.option]();

 // 1. Software. Monday's quote requests, or one part across four plants.
 function softDemo(){
   if(S.who==='later')return plantDemo();
   const Q=S.soft,r=requests[Q.sel],at=Q.at[Q.sel],ready=at>=3,answer=Q.answers[r.key],extra=r.ask&&answer!=null?r.ask.add[answer]:0,sent=Object.keys(Q.sent).length,started=Q.at.some(a=>a>=0);
   return `<div class="vHead"><h2>Monday, 08:00. Four requests are waiting.</h2><p>${started?(sent===4?'Two quotes needed only a yes. Two needed one decision each. The programmer spends the day deciding, not starting every file from nothing.':'FORGE does the first pass on all four. A person decides what it isn’t sure about, and approves the rest.'):'One programmer, a full day already, and four customers who asked other shops too.'}</p></div>
   <div class="vDesk"><div class="vQueue">${requests.map((q,i)=>{const s=Q.at[i];return `<button data-p="req.${i}" aria-pressed="${i===Q.sel}">${photo(q.key.toLowerCase().replace('-',''),'')}<span><b>${q.name}</b><small>${q.qty} for ${a(q.from)}</small></span><em class="${Q.sent[q.key]?'sent':s>=3?q.ask&&Q.answers[q.key]==null?'ask':'ok':s>=0?'busy':''}">${Q.sent[q.key]?'Sent':s>=3?q.ask&&Q.answers[q.key]==null?'Needs you':'Ready':s>=0?stages[s]:'Waiting'}</em></button>`}).join('')}
     ${started?`<p class="vTally"><b>${sent} of 4</b> answered. By hand, this queue is about ${byHand*4} hours of work.</p>`:'<button class="vMain" data-p="plan">Plan all four</button>'}</div>
    <div class="vPlan"><div class="vFile"><figure>${photo(r.key.toLowerCase().replace('-',''),r.name)}</figure>${at>=1?`<ol class="vSteps">${r.plan.map(([what,why],i)=>`<li style="--n:${i}"><b>${what}</b><span>${why}</span></li>`).join('')}</ol>`:''}</div><div><h3>${r.name}</h3><p class="vEg">${r.metal}, ${r.size}, ${r.qty} parts</p>
     ${at<0?'<p>Nobody has opened this file yet.</p>':`<ul>${r.found.map((f,i)=>`<li style="--n:${i}">${f}</li>`).join('')}</ul>`}
     ${at>=1?`<p><b>${r.way}.</b> ${r.note}</p>`:''}
     ${at>=2?`<dl><div><dt>Cutting, each</dt><dd>${r.minutes+extra} min</dd></div><div><dt>Price each</dt><dd>$${requestPrice(r,extra).toFixed(2)}</dd></div><div><dt>Order</dt><dd>${usd(requestPrice(r,extra)*r.qty)}</dd></div></dl>`:''}
     ${ready&&r.ask?`<div class="vQuestion"><b>${r.ask.q}</b><div>${r.ask.a.map((x,i)=>`<button class="vSoft" data-p="ans.${i}" aria-pressed="${answer===i}">${x}</button>`).join('')}</div>${answer!=null?`<p>${r.ask.then[answer]}</p>`:''}</div>`:''}
     ${ready?`<button class="vMain" data-p="send" ${r.ask&&answer==null||Q.sent[r.key]?'disabled':''}>${Q.sent[r.key]?'Quote sent, program ready':'Approve and send'}</button>`:''}</div></div></div>
   <p class="vSmall">The sizes, the choice of process and the milling minutes come from the planner under <button class="vLink" data-v="go.cad">Your part</button>, which reads these four files. The laser time, the time to load and turn a part, the steps, the questions, the queue and ${byHand} hours by hand are our own estimates. Prices assume a ${usd(shopCost.rate)} machine hour, ${usd(shopCost.labor)} for labour, ${usd(shopCost.planRate)} for planning and a ${Math.round((markup-1)*100)}% markup. This shop still sets up and attends its mills, so it charges more than our own factory would.</p>`
 }
 function plantDemo(){
   const Q=S.soft,p=plants[Q.plant],fix=p.ok?'':Q.fixed,mm=v=>v.toFixed(3)+' mm',moved=fix==='move';
   return `<div class="vHead"><h2>One part, four plants, one standard</h2><p>A company with four sites makes the same bearing mount in all of them. The seat may vary by ${mm(allowed)} from part to part. The plan stays the same. How well each machine repeats it does not.</p></div>
   <div class="vPlants"><div role="group" aria-label="Plants">${plants.map((x,i)=>{const ok=x.ok||Q.fixed;return `<button data-p="plant.${i}" aria-pressed="${i===Q.plant}"><b>${x.name}</b><span>${x.machine}</span><em class="${ok?'ok':'ask'}">${ok?!x.ok&&Q.fixed==='move'?'Other work':'Ready':'Needs you'}</em></button>`}).join('')}</div>
   <div class="vPlan"><figure>${photo('bm110','Bearing mount')}</figure><div><h3>${p.name}: ${p.machine.toLowerCase()}</h3><dl><div><dt>How it’s held</dt><dd>${moved?'Moved to Plant 1':p.way}</dd></div><div><dt>Cutting, each</dt><dd>${moved?plants[0].minutes:p.minutes} min</dd></div><div><dt>Sizes spread over</dt><dd>${mm(moved?plants[0].spread:fix==='prove'?.012:p.spread)}</dd></div></dl>
   ${p.ok?'<p>On past parts, this machine has kept its sizes in less than half of what’s allowed. The plan goes straight to the operator, with the reasons attached.</p>':!Q.fixed?`<div class="vQuestion"><b>This mill’s sizes spread over ${mm(p.spread)}. The seat allows ${mm(allowed)}. What should happen?</b><div><button class="vSoft" data-p="fix.move">Make it at Plant 1</button><button class="vSoft" data-p="fix.prove">Prove the machine first</button></div></div>`:moved?'<p>The seat and the bolt holes stay on one machine, so they stay true to each other. Plant 3 takes work with looser limits.</p>':'<p>Plant 3 gets a new finishing tool and cuts 30 seats. Their sizes spread over less than half of what’s allowed, so the mill is cleared for this part.</p>'}
   <div class="vRecord"><b>Kept with every part</b><p>${Q.fixed?`Plant 3 was stopped, ${Q.fixed==='move'?'and its share moved to Plant 1':'then cleared after 30 measured parts'}. Approved by a named engineer.`:'Three plants cleared. Plant 3 stopped, waiting for a decision.'}</p></div></div></div></div>
   <p class="vSmall">Illustrative plants and machines. The part is one of the example files in this app.</p>`
 }
 // The first pass runs down the queue. It never fights a choice the visitor makes.
 const planning=()=>S.option==='software'&&S.who==='first';
 function settle(){if(!timer)return;clearInterval(timer);timer=0;S.soft.at=S.soft.at.map(()=>3)}
 function plan(){
   settle();S.soft.picked=false;if(still){S.soft.at=S.soft.at.map(()=>3);redo();return}
   S.soft.at=S.soft.at.map((_,i)=>i?-1:0);redo();let n=0;
   timer=setInterval(()=>{n++;S.soft.at=S.soft.at.map((_,i)=>Math.max(-1,Math.min(3,n-i)));if(!S.soft.picked)S.soft.sel=n>=6?0:Math.min(3,Math.max(0,n-2));if(n>=6){clearInterval(timer);timer=0}if(planning())redo()},850)
 }

 // 2. A cell. The same photo by day and by night, driven by the simulator.
 function cellDemo(){
   const F=S.cell.fault;
   return `<div class="vHead vTold"><h2 data-cell-title></h2><p data-cell-lead></p></div>
   <div class="vNightly"><figure class="vCell">${photo('day','','vDay','70vw')}${photo('night','The machining cell at night','vNight','70vw')}${photo('stopmill','','vFault mill','70vw')}${photo('stoprobot','','vFault robot','70vw')}<b class="vClock" data-clock></b>${[['left:36.5%',5,0],['left:65%',10,1],['left:auto;right:1.2%;translate:0 0',21,2]].map(([x,y,i])=>`<span class="vPin" style="${x};top:${y}%" data-mill="${i}"></span>`).join('')}<span class="vPin" style="left:8%;top:33%" data-tray></span></figure>
   <div class="vTallies" data-cell-sums></div></div>
   <div class="vNightBar"><button class="vMain" data-p="play"></button><div role="group" aria-label="Something goes wrong"><button class="vSoft" data-p="fault.mill" aria-pressed="${F==='mill'}">Break mill 02 at 01:00</button><button class="vSoft" data-p="fault.robot" aria-pressed="${F==='robot'}">Stop the robot at 01:00</button></div></div>
   <div class="vNightLine"><input type="range" data-t min="0" max="${morning}" step="1" value="${S.cell.t}" aria-label="Time of night"></div>
   <div class="vLanes" data-lanes></div>
   <p class="vKey"><span><i class="k-cut"></i>Cutting</span><span><i class="k-other"></i>Other work</span><span><i class="k-tool"></i>New cutter</span>${run().events.some(e=>e.kind==='reopen'&&(!run().halted||e.t<=run().halted))?'<span><i class="k-fix"></i>Seat opened again</span>':''}${F==='mill'?'<span><i class="k-down"></i>Stopped</span>':F==='robot'?'<span><i class="k-idle"></i>Waiting for the robot</span>':''}</p><p class="vHidden" role="status" data-cell-status></p>
   <div class="vGo"><button class="vLink" data-v="go.cell">Open the live 3D cell${icon('right')}</button></div><p class="vSmall">Times come from the cell simulator in this app. How often things fail is up to you, and a stopped mill waits until 08:30, when people arrive. Both sides of a part count as one cut, and the robot’s trip to turn it over isn’t counted. The live cell starts with an order of its own.</p>`
 }
 // What the night showed, once it is over.
 function told(r,s,over){
   const F=S.cell.fault,first=S.who==='first',qty=r.options.qty,short=qty-Math.min(s.good,qty);
   if(!over&&F&&S.cell.t>=faultAt)return F==='mill'?['01:00. Mill 02 stops.','The part it was cutting is scrapped, and the other two mills take over its share. Nobody gets a phone call.']:['01:00. The robot stops.','Each mill finishes the cut it has started, then waits. Nothing can be unloaded, so nothing more gets made.'];
   if(!over&&S.cell.t>=60)return ['The building is empty.',`A probe measures every seat before the jaws let go. The cell corrects the next part and carries on. ${first?nights.first.label:nights.later.label}, no people.`];
   if(!over)return first?['17:00. Everyone goes home.',`Tonight’s order is ${nights.first.label}. The first was cut today, with someone watching. A seat may vary by 0.025 mm, and the cell aims tighter, for 0.02. Run the night, then break something.`]:['The same night, harder metal.',`Tonight it’s ${nights.later.label} for a medical company. Stainless wears a cutter more than twice as fast, so the machine has to keep correcting itself.`];
   if(F==='robot')return [`08:30. ${short} parts are missing.`,'One robot serves every mill, so this is the fault that ends the night. Designing it out is the first job for robotics.'];
   if(F==='mill')return ['08:30. A mill stopped. The order is done.',`The other two mills took its share and finished at ${clockAt(r.finish)}. The part it was cutting was scrapped and made again. Nobody drove in.`];
   if(first)return [`08:30. All ${qty} parts are on the tray.`,'Nobody drove in. The customer got a night of work out of a building that used to be dark.'];
   const n=x=>x.events.filter(e=>e.kind==='offset').length,base=run('first',''),saved=r.events.filter(e=>e.kind==='reopen').length;
   return [`08:30. ${qty} parts, and proof for each.`,`The cell corrected itself ${n(r)} times for ${qty} parts, against ${n(base)} times for ${nights.first.qty} in aluminium. ${saved?`${saved===1?'One seat':count[saved][0].toUpperCase()+count[saved].slice(1)+' seats'} still came out too small. The probe caught ${saved===1?'it':'them'} in the jaws, so the mill took a little more. `:''}That record is what these customers buy.`]
 }
 const dark=t=>t<30?0:t<120?(t-30)/90:t<800?1:t<880?1-(t-800)/80:0;
 function paintCell(){
   if(S.option!=='cell'||!$('.vCell'))return;
   const r=run(),t=S.cell.t,F=S.cell.fault,hit=F&&t>=faultAt,s=nightAt(r,t),qty=r.options.qty,good=Math.min(s.good,qty),n=dark(t),over=t>=morning;
   $('.vCell .vNight').style.opacity=n;$$('.vFault').forEach(i=>i.style.opacity=hit&&i.classList.contains(F)?Math.max(n,.86):0);$('.vCell').classList.toggle('late',n>.5);$('[data-clock]').textContent=clockAt(t);
   const range=$('[data-t]');range.value=t;range.setAttribute('aria-valuetext',clockAt(t));
   const [title,lead]=told(r,s,over);$('[data-cell-title]').textContent=title;$('[data-cell-lead]').textContent=lead;
   $$('[data-mill]').forEach(p=>{const m=s.mills[+p.dataset.mill],down=m.kind==='down'||over&&F==='mill'&&p.dataset.mill==='1',idle=m.kind==='idle';p.className='vPin'+(down?' bad':idle?' wait':m.kind==='cut'?' on':'');p.textContent=down?'Stopped until 08:30':idle?'Waiting':m.kind==='cut'?`Cutting part ${m.part}`:m.kind==='tool'?'New cutter':m.kind==='fix'?'Opening the seat':m.kind==='other'?'Other work':t>=r.finish?'Done':'Loading'});
   $('[data-tray]').textContent=`${good} good`;
   const x=v=>Math.max(0,Math.min(100,v/morning*100));
   $('[data-lanes]').innerHTML=[0,1,2].map(i=>`<div><span>Mill 0${i+1}</span><div>${r.segments.filter(g=>g.mill===i&&g.end>0).map(g=>`<i class="${g.kind}" style="left:${x(g.start)}%;width:${Math.max(.15,x(g.end)-x(g.start)-.12)}%"></i>`).join('')}</div></div>`).join('')+`<b style="--at:${t/morning}"></b><p>${hours.map(h=>`<span style="left:${x(h)}%">${clockAt(h)}</span>`).join('')}</p>`;
   const upto=r.halted?Math.min(t,r.halted):t,seen=k=>r.events.filter(e=>e.kind===k&&e.t<=upto).length,fixes=seen('offset'),saved=seen('reopen'),lost=s.bad+s.lost,short=hit&&F==='robot';
   $('[data-cell-sums]').innerHTML=[[`${good} of ${qty}`,'good parts so far'],[fixes,'corrections for tool wear'],...(S.who==='later'?[[saved,`${saved===1?'seat':'seats'} too small, saved in the jaws`]]:[]),[lost,`${lost===1?'part':'parts'} scrapped and made again`],
     short?[1,`person called in at 01:00, or ${qty-good} parts missing by morning`]:[0,'people called in'],short?['Stopped','since 01:00']:[clockAt(r.finish),`last part on the tray${F==='mill'?', two mills instead of three':''}`]].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('');
   const b=$('[data-p=play]'),label=S.cell.playing?'Pause':over?'Run it again':'Run the night';if(b.textContent!==label)b.textContent=label;
   if(!S.cell.playing){const say=`${clockAt(t)}. ${good} of ${qty} good parts.${over?' '+lead:''}`;if($('[data-cell-status]').textContent!==say)$('[data-cell-status]').textContent=say}
 }
 function playNight(on){
   S.cell.playing=on;cancelAnimationFrame(play);if(!on){paintCell();return}
   if(S.cell.t>=morning)S.cell.t=0;let last=performance.now();
   const tick=now=>{if(!S.cell.playing||S.option!=='cell'||!root.offsetParent)return void(S.cell.playing=false);S.cell.t=Math.min(morning,S.cell.t+(now-last)*.055);last=now;if(S.cell.t>=morning)S.cell.playing=false;paintCell();if(S.cell.playing)play=requestAnimationFrame(tick)};
   play=requestAnimationFrame(tick)
 }

 // 3. Our own factory. One real schedule, and what a surprise does to it.
 const typical=w=>{const own=w.orders.filter(o=>!o.rush);return {add:Math.round((weeks[S.who].add??markup-1)*100),cells:w.cells,running:Math.round(w.running*120/168*100),batch:Math.round(own.reduce((n,o)=>n+o.qty,0)/own.length),cut:Math.round(own.reduce((n,o)=>n+o.qty*o.mins,0)/own.reduce((n,o)=>n+o.qty,0))}};
 function weekDemo(){
   const w=week(S.who,S.week),W=S.week,span=120,p=v=>Math.min(100,v/span*100),pick=w.orders[W.pick],rush=w.orders.find(o=>o.rush),lateOnes=w.orders.filter(o=>o.late),first=S.who==='first';
   const spare=Math.round((1-w.running)*100),names=new Intl.ListFormat('en-GB').format(lateOnes.map(o=>o.name.toLowerCase())),own=w.orders.filter(o=>!o.rush).length,t=typical(week(S.who)),c=factoryCase({cells:t.cells,running:t.running/100,batch:t.batch,cut:t.cut,add:t.add/100});
   const says=!W.urgent&&!W.down?(first?`${own} small orders, all on time, and ${spare}% of the week is still free. That spare room looks like waste. Now add a surprise.`:`${count[own][0].toUpperCase()+count[own].slice(1)} long orders fill ${100-spare}% of the week. The machines earn more, and nothing is late. Now add a surprise.`):
     first?`${W.urgent?`Someone watches the urgent order’s first part, then it goes into the next gap and ships ${when(rush.done)}, ${Math.ceil(rush.done-rushAt)} hours after it arrived. `:''}${W.down?'Cell 2 stops for a day and its work moves to cell 1. ':''}Nothing else is late. The spare room is what fast delivery is made of.`:
     `${W.urgent?`The urgent order has to wait for a long one to finish and ships ${when(rush.done)}. `:''}${W.down?'Cell 2 stops for a day and its order moves. ':''}${lateOnes.length?`Late: ${names}. `:''}Full machines have nowhere to put a surprise. Fast parts and long contracts need separate cells, and that is a decision to make on purpose.`;
   const pays=first?`Spare room isn’t free. This week keeps the mills busy ${t.running}% of all hours, weekend included, and they need ${Math.round(c.even*100)}% to break even. So the price of a fast order has to cover the spare room too.`:`This week keeps the mills busy ${t.running}% of all hours, weekend included, far above the ${Math.round(c.even*100)}% they need to break even.`;
   const last=id=>w.bars.filter(b=>b.id===id).reduce((x,y)=>y.end>x.end?y:x);
   const row=n=>`<div class="vRow2"><span>Cell ${n+1}</span><div>${w.down?.cell===n?`<i class="down" style="left:${p(w.down.start)}%;width:${p(w.down.end)-p(w.down.start)}%">Stopped</i>`:''}${w.bars.filter(b=>b.cell===n).map(b=>{const o=w.orders[b.id],wide=p(b.end)-p(b.start);return `<button data-p="bar.${b.id}" class="${o.rush?'rush':''}${o.late?' late':''}${W.pick===b.id?' on':''}" style="left:${p(b.start)}%;width:${wide-.25}%" title="${o.name}, ${b.qty} for ${a(o.from)}" aria-label="${o.name}, ${b.qty} for ${a(o.from)}"><b>${b.id+1}</b>${wide>o.name.length*.72+3?`<span>${o.name}</span>`:''}</button>`}).join('')}${w.orders.filter(o=>last(o.id).cell===n).map(o=>`${W.pick===o.id?`<em class="${o.late?'late':''}" style="left:${p(Math.min(o.done,o.due))}%;width:${Math.abs(p(o.due)-p(o.done))}%"></em>`:''}<u class="${o.late?'late':''}${W.pick===o.id?' on':''}" style="left:${p(o.due)}%"></u>`).join('')}</div></div>`;
   return `<div class="vHead"><h2>One week, ${count[own]} orders, ${count[w.cells]} cells</h2><p>${first?'Small teams order a few parts at a time and change their minds. A person watches the first part of each new design during the day. After that, the cells run it day or night.':'A few large customers order hundreds of a part they have bought before, and expect every one to be right.'} FORGE decides which cell makes what, and in which order.</p></div>
   <div class="vGo vTop"><button class="vSoft" data-p="urgent" aria-pressed="${W.urgent}">${W.urgent?'Cancel the urgent order':'An urgent order arrives'}</button><button class="vSoft" data-p="down" aria-pressed="${W.down}">${W.down?'Bring cell 2 back':'Cell 2 breaks down'}</button></div>
   <div class="vWeekBox"><div class="vWeek${W.urgent?' rushed':''}"><div class="vDays">${['Mon','Tue','Wed','Thu','Fri'].map(d=>`<span>${d}</span>`).join('')}</div>${w.proofs.length?`<div class="vRow2 vProof"><span>First parts</span><div>${w.proofs.map(b=>`<i class="proof${w.orders[b.id].rush?' rush':''}${W.pick===b.id?' on':''}" style="left:${p(b.start)}%;width:${p(b.end)-p(b.start)-.16}%" title="First part: ${w.orders[b.id].name}"></i>`).join('')}</div></div>`:''}${Array.from({length:w.cells},(_,n)=>row(n)).join('')}${W.urgent?`<em style="--at:${rushAt/span}">Urgent order arrives</em>`:''}</div></div>
   <p class="vKey vWeekKey"><span><i></i>Being made</span>${w.proofs.length?'<span><i class="proof"></i>First part, someone watching</span>':''}<span><i class="night"></i>Nobody there</span><span><i class="due"></i>Promised by</span>${W.urgent?'<span><i class="rush"></i>The urgent order</span>':''}${lateOnes.length?'<span><i class="late"></i>Late</span>':''}</p><p class="vSays" aria-live="polite">${says}</p>
   <p class="vPays">${pays}</p>
   <ol class="vOrders">${[...w.orders].sort((x,y)=>x.due-y.due).map(o=>`<li><button data-p="bar.${o.id}" data-order aria-pressed="${W.pick===o.id}" class="${o.rush?'rush':''}${o.late?' late':''}"><b>${o.id+1}</b><span>${o.name}<small>${o.qty} for ${a(o.from)}</small></span><span>${o.late?'Late':'Done'} ${when(o.done)}<small>Promised ${when(o.due)}</small></span></button></li>`).join('')}</ol>
   <p class="vSmall">Invented orders, scheduled live in your browser: soonest promise first, three mills to a cell, and ${forgeCost.setup*60} minutes to change over each mill. People are there from 08:00 to ${String(8+shift).padStart(2,'0')}:00, and a first part takes ${proving*60} minutes on a mill of its own.</p>`
 }

 const cost=()=>slider('build','What a cell costs us to build and install',400,1500,10,S.build,usd(S.build*1000));
 const money={
  software:()=>slider('shops','If this many shops used it',10,1000,10,S.shops,S.shops)+slider('designs','New designs a week, per shop',2,40,1,S.designs,S.designs)+slider('hours','Expert hours for each, today',1,8,.5,S.hours,S.hours),
  cell:()=>slider('price','Price of a cell',500,2200,10,S.price,usd(S.price*1000))+cost()+slider('extra','Extra hours a week it runs',10,128,1,S.extra,S.extra)+slider('margin','What a mill earns an hour, after metal and tools',30,170,1,S.margin,usd(S.margin)),
  factory:()=>slider('cells','Cells',1,20,1,S.cells,S.cells)+slider('running','Share of all hours the mills are cutting or changing over',5,85,1,S.running,S.running+'%')+slider('batch','Parts in a typical order',1,400,1,S.batch,S.batch)+slider('add','Added to the shop cost to reach a price',0,80,1,S.add,S.add+'%')
 };
 function paintMoney(){
   if(S.option==='compare')return;
   const row=(a,b,c='')=>`<div class="${c}"><span>${a}</span><b>${b}</b></div>`,n=v=>Math.round(v).toLocaleString('en-US'),o=S.option;let h='',out={};
   if(o==='software'){const c=softwareCase(S);h=row('Expert time one shop gets back each year',n(c.yearly)+' hours')+row('Worth to that shop',big(c.value))+row('If we charge a fifth of it',big(c.price)+' a year')+row(`Revenue from ${S.shops} shops`,big(c.revenue)+' a year','sum')+`<p>Before our own costs. Assumes FORGE removes 70% of the hours and an expert hour costs ${usd(shopCost.planRate)}.</p>`;out={shops:S.shops,designs:S.designs,hours:S.hours}}
   if(o==='cell'){const c=cellCase({price:S.price*1000,extra:S.extra,margin:S.margin,build:S.build*1000});h=row('Extra cutting hours each year',n(c.hours))+row('Worth to the customer, after our service fee',big(c.gain)+' a year')+row('The cell pays for itself in',c.months<120?(c.months<24?Math.round(c.months)+' months':(c.months/12).toFixed(1)+' years'):c.gain>0?'more than 10 years':'never','sum')+row(c.keep<0?'We lose on each cell':'We keep on each cell',big(Math.abs(c.keep)),c.keep<0?'bad':'')+row('And for service, each year',usd(c.service))+`<p>Three small five-axis mills, cutting 60% of the added hours. ${usd(cellCost)} is our guess for the mills, a robot on a rail, a gauge, fencing and installation. What we keep has to pay for sales, support and development.</p>`;out={price:usd(S.price*1000),extra:S.extra,margin:usd(S.margin),build:usd(S.build*1000)}}
   if(o==='factory'){const c=factoryCase({cells:S.cells,running:S.running/100,batch:S.batch,cut:S.cut,add:S.add/100,build:S.build*1000});h=row('Price of a typical part',usd(c.price))+row('Parts a year',n(c.parts))+row('Orders needed each week',n(c.orders))+row('Revenue',big(c.revenue))+row(c.profit<0?'Lost each year':'Left after machines, people, building and metal',big(Math.abs(c.profit)),'sum'+(c.profit<0?' bad':''))+row('Breaks even when mills run',c.even<1?Math.round(c.even*100)+'% of all hours':'more than every hour there is')+row('Machines to buy first',big(c.first))+`<p>A ${S.cut}-minute aluminium part priced from the shop cost charted below, with $11 of metal and packing in it and $12 of cutters for each hour of cutting. Each cell is paid off over five years, and costs ${usd(yearly.cell)} a year to run plus ${usd(yearly.crew)} in people. The rest of the team and the building cost ${usd(yearly.base)}. First parts need a mill of their own, at ${usd(yearly.prover)}. Assumes we can sell every part we make, which is the hard part. Leaves out selling, scrap, tax and delays.</p>`;out={cells:S.cells,running:S.running+'%',batch:S.batch,add:S.add+'%'};paintCost()}
   $('[data-sums]').innerHTML=h;for(const k in out){const n=$(`[data-out=${k}]`);if(n)n.textContent=out[k]}
 }
 function paintCost(){
   const w=960,h=330,x=q=>54+Math.log10(q)/Math.log10(500)*(w-190),y=v=>h-36-Math.min(v,600)/600*(h-58),old={...shopCost,cut:S.cut},target={...forgeCost,cut:S.cut},qs=Array.from({length:55},(_,i)=>500**(i/54)),path=c=>'M'+qs.map(q=>`${x(q).toFixed(1)} ${y(costPerPart(q,c)).toFixed(1)}`).join('L'),q=S.batch,a=costPerPart(q,old),b=costPerPart(q,target);
   let learned=1;while(minutesFor(learned)>forgeCost.plan*60)learned+=10;
   $('[data-cost]').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Cost per part against order size">${[0,200,400,600].map(v=>`<line x1="54" x2="${w-136}" y1="${y(v)}" y2="${y(v)}"/><text x="44" y="${y(v)+5}" text-anchor="end">$${v}</text>`).join('')}${[1,5,20,100,500].map(v=>`<text x="${x(v)}" y="${h-10}" text-anchor="middle">${v}</text>`).join('')}<path class="old" d="${path(old)}"/><path class="line" d="${path(target)}"/><line class="at" x1="${x(q)}" x2="${x(q)}" y1="${y(a)}" y2="${y(b)}"/><circle class="old" cx="${x(q)}" cy="${y(a)}" r="7"/><circle cx="${x(q)}" cy="${y(b)}" r="7"/><text class="lab" x="${w-128}" y="${y(costPerPart(500,old))-9}">Ordinary shop</text><text class="lab f" x="${w-128}" y="${y(costPerPart(500,target))+13}">FORGE target</text></svg><p class="vKey">Cost to make each part, by the number of parts in the order. At ${q} ${q===1?'part':'parts'}: <b>${usd(a)}</b> in an ordinary shop, <b>${usd(b)}</b> as our target.</p><p class="vSmall">Same block, same ${S.cut} minutes, same ${usd(shopCost.rate)} machine hour. The ordinary shop spends ${shopCost.plan} hours planning, ${shopCost.setup} on setup and half its time attending. The target is ${forgeCost.plan*60} minutes, ${forgeCost.setup*60} minutes and a tenth. If each doubling of experience saves 20% of the work, planning reaches that target after about ${(Math.round(learned/100)*100).toLocaleString('en-US')} designs.</p>`
 }

 function comparison(){
   const c=S.choice&&options.find(o=>o.key===S.choice),cells=r=>r.map((v,i)=>`<td role="cell" data-label="${options[i].name}">${v}</td>`).join('');
   return `<section class="vLight"><div class="vIn"><div class="vHead"><h2>Side by side</h2><p>Each one sounds right on its own. Read across a row to see what you’d be giving up. This is research and ideation, and none of them exists yet.</p></div><div class="vTable"><table role="table"><thead><tr><td></td>${options.map(o=>`<th scope="col"><button class="vLink" data-v="option.${o.key}">${o.name}</button></th>`).join('')}</tr></thead><tbody>${compare.map(([a,...r])=>`<tr role="row"><th role="rowheader" scope="row">${a}</th>${cells(r)}</tr>`).join('')}<tr role="row"><th role="rowheader" scope="row">First customers</th>${cells(options.map(o=>o.first.who))}</tr><tr role="row"><th role="rowheader" scope="row">Ultimate customers</th>${cells(options.map(o=>o.later.who))}</tr><tr role="row"><th role="rowheader" scope="row">What it would prove</th>${cells(options.map(o=>o.proves))}</tr></tbody></table></div></div></section>
   <section class="vDark"><div class="vIn"><div class="vHead"><h2>Who does each step</h2><p>The more green, the more of the loop we own, and the more we learn from every part.</p></div>${matrix('')}</div></section>
   <section class="vDark vChoose"><div class="vIn"><div class="vHead"><h2>Which would you start with?</h2><p>This is the first real decision we’d make together. The only wrong answer is all three at once.</p></div><div class="vPickOne">${options.map(o=>`<button data-p="choose.${o.key}" aria-pressed="${S.choice===o.key}">${photo(o.image,'','','(max-width:760px) 100vw, 33vw')}<b>${o.name}</b><span>${o.line}</span></button>`).join('')}</div>
   ${c?`<div class="vArgue" aria-live="polite"><div><span>You’d argue</span><p>${c.good}</p></div><div><span>One of us would answer</span><p>${c.risk}</p></div><div><span>So the test is</span><p>${c.test}</p></div><div><span>And if it passes</span><p>${c.next}</p></div></div>`:''}
   <div class="vGo"><button class="vMain" data-v="to.team">Meet the three seats</button></div></div></section>`
 }
 // Rebuilding a control must not lose the place of someone using the keyboard.
 const focused=()=>{const n=document.activeElement;return root.contains(n)?{p:n.dataset.p,order:'order' in n.dataset}:{}};
 function refocus({p,order}){
   if(!p)return;const same=$$(`[data-p="${p}"]`);
   (same.find(n=>'order' in n.dataset===order&&!n.disabled)||$('.vDemo .vMain:not(:disabled),.vDemo [data-p][aria-pressed=true]'))?.focus({preventScroll:true})
 }
 function draw(){
   $$('.vTabs [role=tab]').forEach(b=>{const on=b.dataset.v==='option.'+S.option;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1});$('#way').setAttribute('aria-labelledby','way-'+S.option);
   $$('.vWho button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p==='who.'+S.who)));$('.vWho').hidden=S.option==='compare';
   const keep=focused();$('[data-body]').innerHTML=body();paintMoney();paintCell();refocus(keep)
 }
 // Only the demo changes while someone works it, so nothing else moves.
 function redo(){
   const keep=focused(),scroll=$('.vWeekBox')?.scrollLeft||0;
   $('.vDemo .vIn').innerHTML=demo();paintCell();if(scroll)$('.vWeekBox').scrollLeft=scroll;refocus(keep)
 }
 function act(v){
   const [act,k]=v.split('.'),Q=S.soft;
   if(act==='who'){settle();S.who=k;S.cell={t:0,playing:false,fault:''};S.week={urgent:false,down:false,pick:-1};Object.assign(S,typical(week(k)));draw();return}
   if(act==='choose'){S.choice=k;draw();return}
   if(act==='play'){playNight(!S.cell.playing);return}
   if(act==='plan'){plan();return}
   if(act==='fault'){
     // Start just before it happens, so the visitor sees it happen.
     S.cell.fault=S.cell.fault===k?'':k;if(S.cell.fault){S.cell.t=faultAt-15;S.cell.playing=!still}redo();if(S.cell.playing)playNight(true);return
   }
   if(act==='req'){Q.sel=+k;Q.picked=true}
   if(act==='ans')Q.answers[requests[Q.sel].key]=+k;
   if(act==='send'){Q.sent[requests[Q.sel].key]=true;const n=requests.findIndex(r=>!Q.sent[r.key]);if(n>=0)Q.sel=n}
   if(act==='plant')Q.plant=+k;
   if(act==='fix')Q.fixed=k;
   if(act==='urgent')S.week.urgent=!S.week.urgent;
   if(act==='down')S.week.down=!S.week.down;
   if(act==='urgent'||act==='down')S.week.pick=-1;
   if(act==='bar')S.week.pick=S.week.pick===+k?-1:+k;
   redo();
   // On a phone the answer sits below the list, so bring it up.
   if(['req','plant'].includes(act)&&innerWidth<760)$('.vPlan').scrollIntoView({behavior:still?'instant':'smooth',block:'start'})
 }
 root.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!b.disabled)act(b.dataset.p)});
 root.addEventListener('input',e=>{const n=e.target;if(n.matches('[data-t]')){S.cell.playing=false;S.cell.t=+n.value;paintCell()}else if(n.dataset.range in S){S[n.dataset.range]=+n.value;paintMoney()}});
 Object.assign(S,typical(week(S.who)));
 const top=n=>n.getBoundingClientRect().top-root.parentElement.getBoundingClientRect().top+root.parentElement.scrollTop;
 return {S,
   open(k){if(k&&keys.includes(k)&&k!==S.option){settle();S.option=k;S.cell.playing=false}draw()},
   step(d,to){to(keys[(keys.indexOf(S.option)+d+keys.length)%keys.length])},
   // Land on the tabs, or straight on the demo.
   reveal(demo){
     const box=root.parentElement,bar=$('.vTabs');
     box.scrollTo({top:demo&&$('#demo')?top($('#demo'))-bar.offsetHeight:$('.vStart').offsetHeight,behavior:'instant'});
     (demo?$('.vDemo .vMain,.vDemo [data-p]'):bar.querySelector('[aria-selected=true]'))?.focus({preventScroll:true})
   }
 }
}
