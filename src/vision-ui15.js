import {sources,tries,quarter,designDays,steps,lead,loop,into,firstDesign,minutesFor,buyers,phases,seats,night} from './vision15.js';
import {makePhase1} from './phase15.js';
import {photo,slider,matrix} from './vision-kit15.js';
import {icon} from './icons.js';
import {makeDoor,doorButtons} from './door17.js';
import {makeRepair} from './repair-ui18.js';

const seatOf=k=>seats.find(s=>s.key===k);
// Where each label sits on its photo, in hundredths of the picture.
const marks={
 read:[[57,33,75,11,'Bearing seat','42.000 to 42.025 mm',1],[17,48.6,4,24,'4 bolt holes'],[78.8,65.8,80,83,'2 small holes'],[36,28,17,10,'Thin groove, 1.4 mm'],[31,80,12,92,'The outside only has to look clean']],
 plan:[[50,20,60,10,'1. Cut from above','Every feature opens this way',1],[30,86,4,93,'2. Turn over once, clean the underside']],
 hold:[[52,75,26,91,'Grip only the spare strip','below the part',1],[66,31,66,10,'This side stays clear']],
 cut:[[73.4,45,79,14,'Bearing seat','the last cut',1],[46,60,8,28,'Heavy cuts first'],[50,83,5,91,'The spare strip is still there']],
 check:[[58.2,47.7,72,13,'41.98 mm','0.02 too small',1],[50,83,5,91,'Still held by the spare strip']],
 correct:[[80.8,33.7,88,9,'Chipped','stop, don’t nudge'],[62.5,22,58,9,'New']],ship:[]
};
const card=`<div class="vRecord"><b>Bearing mount, part 17 of 50</b><dl><div><dt>Metal</dt><dd>6061 aluminium, bar 4</dd></div><div><dt>Program</dt><dd>Version 3</dd></div><div><dt>Bearing seat</dt><dd>42.012 mm</dd></div><div><dt>Sizes checked</dt><dd>9 of 9</dd></div><div><dt>Corrections</dt><dd>1, before it left the jaws</dd></div></dl></div>`;
// The seat may land anywhere from 42.000 to 42.025 mm. The simulator works in
// distances from the middle of that band.
const half=.0125;
function drift(run,on){
 const rows=run.parts.filter(p=>p.mill===0),w=470,h=290,x=p=>62+p.start/720*(w-72),y=v=>14+(.026-v)/.096*(h-28),out=rows.filter(p=>Math.abs(on?p.dev:p.raw)>half).length;
 const line=k=>rows.map((p,i)=>`${i&&!(rows[i-1].tool>p.tool)?'L':'M'}${x(p).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(''),low=rows.reduce((a,b)=>b.raw<a.raw?b:a);
 const reset=rows.find((p,i)=>i&&rows[i-1].tool>p.tool);
 return `<div class="vDrift"><b>${on?'Corrected after every part':`Left alone, ${out} of ${rows.length} come out too small`}</b><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Size of each bearing seat from one mill through the night. ${out} of ${rows.length} are outside the limit."><rect x="62" y="${y(half)}" width="${w-62}" height="${y(-half)-y(half)}" class="ok"/><text x="0" y="${y(half)+7}">42.025</text><text x="0" y="${y(-half)+7}">42.000</text><text x="0" y="${y(-half)+27}" class="dim">mm</text><path d="${line('raw')}" class="raw"/>${on?`<path d="${line('dev')}" class="dev"/><text x="${x(low)-10}" y="${y(low.raw)+6}" text-anchor="end" class="dim">without correction</text>`:''}${rows.map(p=>`<circle cx="${x(p)}" cy="${y(on?p.dev:p.raw)}" r="4.5" class="${Math.abs(on?p.dev:p.raw)>half?'bad':''}"/>`).join('')}${reset?`<line x1="${x(reset)-11}" x2="${x(reset)-11}" y1="${y(half)}" y2="${h-14}"/><text x="${x(reset)-2}" y="${h-16}" class="dim">new cutter</text>`:''}</svg><p>One mill, one simulated night. Each dot is a bearing seat. The wear is our assumption, set high so you can see it.</p></div>`
}

export function makeVision({root,go,sound,copy}){
 const S={page:'vision',section:'cover',wait:21,auto:[],step:0,seat:'',saving:20,designs:100,recut:false,correct:true,drift:null};
 const nav=[['why','Why'],['problem','The problem'],['loop','The loop'],['start','Phase 1'],['buyers','Customers'],['after','What follows'],['team','Team']];
 root.innerHTML=`<div id="vPage">
 <section class="vCover" data-sec="cover">${photo('day','','vDay','100vw',true)}${photo('night','A robot arm loading a part in a dark machine shop, lit only by the running machines','vNight','100vw',true)}
  <div class="vCoverText"><h1>Send a design.<br>Get the part.</h1><p>FORGE is a plan for factories that run themselves. Try the first step now: give it a part, and see how it would be held, cut and priced.</p>
  ${doorButtons}<div class="dMore"><button class="vLink" data-v="go.repair">Fix a broken part</button><button class="vLink" data-v="go.walk">Start the walkthrough</button><button class="vLink" data-v="to.why">Read the plan</button><button class="vLink" data-v="phase1">Go to Phase 1</button></div></div>
  <p class="vNote">This is research and ideation. The photos are concept images. The numbers come from our own simulations, or are marked as assumptions.</p></section>
 <div class="vNav" role="navigation" aria-label="Sections">${nav.map(([k,n])=>`<button data-v="to.${k}">${n}</button>`).join('')}</div>

 <section class="vLight" data-sec="why"><div class="vIn vTwo"><div><h2>Hardware moves at the speed of its parts.</h2><p>A software team can try an idea in an afternoon. A robot team draws a better bracket, then waits weeks to hold it. Every wait is a version they never got to try.</p><p class="vGoal">Our goal is easy to say: finish a design today, hold the part tomorrow.</p></div>
  <div class="vTries">${slider('wait','Days to get a part',1,42,1,21,'21')}<div class="vCount"><b data-tries></b><span>versions tried in ${quarter} days</span></div><div class="vStrip" data-strip></div><p class="vKey vStripKey"><span><i class="d"></i>Designing</span><span><i class="w"></i>Waiting</span><span><i class="p"></i>Part in hand</span></p><p class="vSmall">21 days is our assumption for a small shop. So are the ${designDays} days of design before each order.</p></div></div></section>

 <section class="vDark vProblem" data-sec="problem"><div class="vPlate">${photo('shop','A small machine shop with bins of parts waiting beside an idle machine')}<div class="vIn"><h2>The work takes days. The waiting takes weeks.</h2><p>Follow one order of 20 brackets through an ordinary shop. At every step it waits for the one person who knows what to do next.</p></div></div>
  <div class="vIn"><div class="vLeadTop"><div class="vCount"><b data-days></b><span data-days-unit></span></div><p data-lead-says></p></div><div class="vLead" data-lead></div>
  <p class="vAsk">Hand a step to FORGE and see what changes.</p><div class="vToggles" data-toggles></div>
  <div class="vGo"><button class="vMain" data-v="all">Hand over all six</button><button class="vLink" data-v="none">Start again</button></div>
  <p class="vSmall">An illustrative order on one mill. The hours and waits are our assumptions for a small shop. With FORGE, the mill runs day and night, is free when the order arrives, the metal is on the shelf and someone is there to watch the first part. No coating.</p>
  <ul class="vFacts">${['queue','idle','people'].map(k=>`<li><p>${sources[k].text}</p><a href="${sources[k].url}" target="_blank" rel="noopener">${sources[k].by}</a></li>`).join('')}</ul></div></section>

 <section class="vLight vNow" data-sec="now"><div class="vIn"><div class="vHead"><h2>Why this can be built now</h2><p>Good shops already run all night, on parts a person has planned, held and proven first. Ours has to do that work for a design nobody has seen.</p></div>
  <div class="vThree">${[['tools','The machines were ready first.','A modern mill holds about a hundredth of a millimetre and changes its own tools. It can run all night, once someone has told it exactly what to do.'],['load','Then the robots.','An arm can load a block, close the vise and set a part on a gauge, as long as everything is where it expects it.'],['parts','Now the software.','A program can read a shape, find past parts that look like it and propose a way to make it.']].map(([i,h,t])=>`<div>${photo(i,'','','(max-width:760px) 100vw, 33vw')}<h3>${h}</h3><p>${t}</p></div>`).join('')}</div>
  <p class="vGoal">What’s missing is the judgment that connects them: what to do next, and why. That is what we want to build.</p>
  <div class="vOthers"><h3>Who already does part of this</h3><dl><div><dt>Fast part services</dt><dd>They price a 3D file in minutes, and the fastest ship a simple part the next day. As far as we can tell, the hard parts still wait for a person.</dd></div><div><dt>Programming software</dt><dd>It drafts tool paths. Someone still decides how to hold the part, and stands by for the first one.</dd></div><div><dt>Robot and pallet cells</dt><dd>They run a mix of parts all night, once a person has held and proven each one.</dd></div></dl><p>Each of these works today. We want to join them into one loop, so a design nobody has made before moves just as fast.</p></div></div></section>

 <section class="vDark vLoop" data-sec="loop"><div class="vIn"><div class="vLoopHead"><h2>One part, from file to box</h2><p>Seven decisions. Each one only makes sense because of the one before it, so follow what gets handed on.</p></div>
  <div class="vRail" role="tablist" aria-label="Steps of the loop">${loop.map((l,i)=>`<button role="tab" id="loop-${l.key}" aria-controls="stage" data-v="step.${i}" data-own="${l.seat}"><i></i>${l.name}</button>`).join('')}</div>
  <div class="vStage" id="stage" role="tabpanel"><div class="vSay" data-say aria-live="polite"></div><div class="vFig"><figure class="vShot" data-shot></figure><div data-over></div></div></div>
  <div class="vPass" data-pass></div>
  <div class="vGo"><button class="vSoft" data-v="stepBack" aria-label="Previous step">${icon('left')}</button><button class="vMain" data-v="stepOn"></button><button class="vLink" data-v="go.cell">Watch it run in 3D</button>
   <div class="vSeat"><span id="seatAsk">What would you own?</span><div role="group" aria-labelledby="seatAsk">${seats.map(s=>`<button data-v="seat.${s.key}" aria-pressed="false">${s.name}</button>`).join('')}</div></div></div></div></section>

 <section class="vDark vMend" data-sec="mend"><div class="vIn"><div><h2>It could bring old parts back, too.</h2><p>A machine stops because one part broke, and nobody makes it any more. Send what is left and the sheet it was made from. FORGE would work out what is broken, what is worn and what someone changed, then make it as it was meant to be.</p><div class="vGo"><button class="vMain" data-v="go.repair">Fix a broken part</button></div><p class="vSmall">A demonstration with a made-up part. We don’t take parts in yet.</p></div><figure>${photo('caliper','Two hands measuring a machined part beside its drawing')}</figure></div></section>

 <section class="vLight" data-sec="memory"><div class="vIn vTwo"><div><h2>The hundredth part should be easier than the first.</h2><p>In most shops, what worked stays in one person’s head. When they retire, it leaves with them. Here every part leaves its answer behind, so each new design starts closer to finished.</p><p>That is what makes this a company and not a machine shop. The machines can be bought by anyone. The memory can’t.</p></div>
  <div class="vMemory"><div data-memory></div><div class="vPair">${slider('designs','Different designs made',1,1000,1,100,'100')}${slider('saving','Work saved each time experience doubles',5,35,1,20,'20%')}</div><p class="vSmall">An assumption, and the first thing we would try to prove. The first design takes ${firstDesign/60} hours of expert time here.</p></div></div></section>

 <section class="vDark" data-sec="start"><div class="vIn"><div class="vHead"><h2>We don’t have to build all of it first.</h2><p>We could start by selling the thinking, the machine or the part. The loop is the same in all three. What changes is how much of it we own, who pays, and how much money it takes to begin.</p></div>${matrix('')}
  <div class="vGo"><button class="vMain" data-v="phase1">Try all three in Phase 1</button></div></div></section>

 <section class="vLight" data-sec="buyers"><div class="vIn"><div class="vHead"><h2>The first customers aren’t the final ones.</h2><p>The companies we want most are the hardest to win. They buy from suppliers who can prove years of good parts. So we start with people who need speed, and let every order build that proof. This is the order for selling parts. Software and cells begin with other buyers, shown in Phase 1.</p></div>
  <ol class="vBuyers">${buyers.map(b=>`<li>${photo(b.image,'','','(max-width:760px) 100vw, 33vw')}<span>${b.when}</span><h3>${b.who}</h3><p class="vEg">${b.eg}</p><p><b>${b.buy}</b> ${b.why}</p><p class="vGives"><b>What they give us</b>${b.gives}</p></li>`).join('')}</ol>
  <p class="vGoal">Speed wins the first order. Variety trains the system. The record wins the last one.</p></div></section>

 <section class="vDark" data-sec="after"><div class="vIn"><div class="vHead"><h2>What follows Phase 1</h2><p>We move on when a test is passed, not when a date arrives. A copy of something that doesn’t work is just two problems.</p></div>
  <div class="vPhases">${phases.map(p=>`<article><figure>${photo(p.image,'','','(max-width:760px) 100vw, 60vw')}</figure><div><span>${p.name}</span><h3>${p.title}</h3><p>${p.text}</p><p class="vGate"><b>We move on when</b>${p.gate}</p>${p.open?`<button class="vLink" data-v="go.${p.open[0]}">${p.open[1]}${icon('right')}</button>`:'<button class="vLink" data-v="phase1">Compare the three ways'+icon('right')+'</button>'}</div></article>`).join('')}</div></div></section>

 <section class="vLight vTeam" data-sec="team"><div class="vIn"><div class="vHead"><h2>Three people we’re looking for</h2><p>None of these jobs works without the other two. That is why we are looking for a founding team, and not for employees.</p></div>
  ${seats.map(s=>`<article data-own="${s.key}" id="seat-${s.key}">${photo(s.image,'','','(max-width:760px) 100vw, 45vw')}<div><span>${s.name}</span><h3>${s.title}</h3><dl><div><dt>You own</dt><dd>${s.own}</dd></div><div><dt>The hard part</dt><dd>${s.hard}</dd></div><div><dt>Where you’d start</dt><dd>${s.start}</dd></div><div><dt>What it unlocks</dt><dd>${s.unlock}</dd></div><div><dt>You, probably</dt><dd>${s.you}</dd></div></dl><button class="vLink" data-v="go.${s.go[0]}">${s.go[1]}${icon('right')}</button></div></article>`).join('')}</div></section>

 <section class="vDark vEnd" data-sec="end">${photo('ship','Finished parts packed in a box beside an open loading door at sunrise')}<div class="vIn"><h2>Bring a part we can’t make.</h2><p>Open a design of your own and watch the planner take it apart. If it gets something wrong, or one of the three seats sounds like yours, tell the person who sent you this link.</p><div class="vGo"><button class="vMain" data-v="pick">Choose your part</button><button class="vSoft" data-v="copy">Copy the link to this page</button></div></div></section>
 </div><div id="pPage" hidden></div><div id="dPage" hidden></div><div id="fPage" hidden></div>`;

 const $=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const phase=makePhase1({root:$('#pPage'),go}),door=makeDoor({root,page:$('#dPage'),go}),repair=makeRepair({root,page:$('#fPage'),go});

 function paintTries(){
   const n=tries(S.wait),one=S.wait+designDays,p=v=>v/quarter*100;
   $('[data-tries]').textContent=n;$('[data-out=wait]').textContent=S.wait;
   let h='';for(let d=0;d<quarter;d+=one){h+=`<i class="d" style="left:${p(d)}%;width:${Math.min(p(designDays),100-p(d))}%"></i>`;if(d+designDays<quarter)h+=`<i class="w" style="left:${p(d+designDays)}%;width:${Math.min(p(S.wait),100-p(d+designDays))}%"></i>`;if(d+one<=quarter)h+=`<i class="p" style="left:${p(d+one)}%"></i>`}
   $('[data-strip]').innerHTML=h
 }
 function paintLead(){
   const base=lead(),now=lead(S.auto),hours=now.days<2;
   $('[data-days]').textContent=hours?Math.round(now.days*24):now.days.toFixed(now.days<10?1:0);$('[data-days-unit]').textContent=hours?'hours for 20 brackets':'working days for 20 brackets';
   const n=S.auto.length,one=n===1?steps.find(s=>s.key===S.auto[0]):null;
   $('[data-lead-says]').textContent=!n?`${base.waiting} of these ${Math.round(base.days)} days are spent waiting.`:n===6?'Same mill, same cutting time. Every step hands straight to the next, so the only wait left is for the truck. That is why FORGE is a whole system and not a faster tool.':one?`${one.doing} is automatic now. That saves ${(base.days-now.days).toFixed(1)} days, and then the order waits for the next person.`:`${now.waiting} days of waiting left, at the steps that still need someone.`;
   const row=(r,label)=>`<div class="vRow"><span>${label}</span><div style="width:${Math.max(r.days/base.days*100,1)}%">${r.rows.map(s=>`<i class="w" style="flex:${s.waitDays}"></i><i class="k${s.on?' on':''}" style="flex:${s.workDays}" title="${s.name}: ${s.waitDays} days waiting, ${s.on?s.auto:s.work} hours of work"></i>`).join('')}</div></div>`;
   $('[data-lead]').innerHTML=row(base,'Ordinary shop')+(n?row(now,'With FORGE'):'')+'<p class="vKey"><span><i class="w"></i>Waiting for someone</span><span><i class="k"></i>Work</span><span><i class="k on"></i>Work without waiting</span></p>';
   $('[data-toggles]').innerHTML=steps.filter(s=>!s.fixed).map(s=>`<button data-v="auto.${s.key}" aria-pressed="${S.auto.includes(s.key)}"><b>${s.name}</b><span>${S.auto.includes(s.key)?'Automatic':s.who}</span></button>`).join('')
 }
 function overlay(l){
   const m=marks[l.key],check=l.key==='check',strip='<path class="face" d="M34.9 63L82.6 84.6L82.4 93.6L34.8 73.4Z"/>';
   return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${l.key==='hold'?strip:''}${m.map(([x,y,a,b])=>`<path d="M${x} ${y}L${a} ${b}"/>`).join('')}</svg>${m.map(([x,y])=>`<i style="left:${x}%;top:${y}%"></i>`).join('')}${m.map(([x,y,a,b,t,sub,main])=>`<span class="${main?'main':''}${b>60?' low':''}${a>=60?' left':''}${a>84?' edge':''}${main&&check&&!S.recut?' bad':''}" style="left:${a}%;top:${b}%"><b>${main&&check&&S.recut?'42.01 mm':t}</b>${sub?`<small>${main&&check&&S.recut?'right size':sub}</small>`:''}</span>`).join('')}`
 }
 let shown=-1;
 function paintStep(){
   const l=loop[S.step],own=seatOf(l.seat),fig=$('[data-shot]'),moved=shown!==S.step;
   $$('.vRail button').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===S.step));b.tabIndex=i===S.step?0:-1;b.classList.toggle('past',i<S.step)});
   if(moved){
     $('#stage').setAttribute('aria-labelledby','loop-'+l.key);
     $('[data-say]').innerHTML=`<h3>${l.title}</h3><p>${l.text}</p><dl><div><dt>Today</dt><dd>${l.today}</dd></div><div><dt>The hard part</dt><dd>${l.hard}</dd></div></dl><button class="vOwn" data-v="own.${l.seat}">Owned by the ${own.name.toLowerCase().replace('ai','AI')} seat</button>`;
     const old=fig.querySelector('img:last-of-type'),img=document.createElement('template');img.innerHTML=photo(l.image,l.title,'','(max-width:900px) 100vw, 62vw',true);
     const next=img.content.firstChild;fig.querySelectorAll('img').forEach(x=>x!==old&&x.remove());fig.prepend(next);if(old){next.after(old)}
     const swap=()=>{if(old&&old.isConnected){if(still)old.remove();else old.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease'}).onfinish=()=>old.remove()}};
     next.complete?swap():(next.onload=next.onerror=swap);
     // What the last step gave out slides over to become what this one takes in.
     const pass=$('[data-pass]'),from=pass.querySelector('.out')?.getBoundingClientRect(),on=shown===S.step-1;
     pass.innerHTML=`<div class="in"><span>${S.step?`From “${loop[S.step-1].name}”`:'It starts with'}</span><b>${into(S.step)}</b></div>${icon('right')}<div class="did"><span>This step</span><b>${l.name}</b></div>${icon('right')}<div class="out"><span>${S.step<6?`On to “${loop[S.step+1].name}”`:'The loop closes'}</span><b>${l.out}</b></div>`;
     if(on&&from&&!still){const a=pass.querySelector('.in'),b=a.getBoundingClientRect();a.animate([{translate:`${from.left-b.left}px ${from.top-b.top}px`},{translate:'0 0'}],{duration:620,easing:'cubic-bezier(.3,.7,.2,1)'})}
     shown=S.step;const next2=loop[(S.step+1)%7];if(next2)new Image().src=`assets/vision/${next2.image}${innerWidth<900?'-s':''}.webp`;
     const b=$$('.vRail button')[S.step],r=b.parentElement;r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2
   }
   fig.querySelector('.vMarks')?.remove();
   fig.insertAdjacentHTML('beforeend',`<div class="vMarks ${l.key}${['read','plan'].includes(l.key)?' onLight':''}">${overlay(l)}</div>`);
   // The chart, the record and the button sit on the photo, or under it on a phone.
   $('[data-over]').innerHTML=l.key==='check'?`<button class="vTry" data-v="recut">${S.recut?'Show the first reading':'Cut a little more'}</button>`:l.key==='correct'?drift(S.drift||=night('first'),S.correct)+`<button class="vTry" data-v="correct">${S.correct?'Turn correction off':'Turn correction on'}</button>`:l.key==='ship'?card:'';
   $('[data-v=stepOn]').innerHTML=S.step<6?`Next: ${loop[S.step+1].name}`:'Start again';$('[data-v=stepBack]').disabled=!S.step
 }
 function paintMemory(){
   const w=640,h=330,x=n=>44+Math.log10(n)/3*(w-56),y=m=>h-34-m/firstDesign*(h-60),share=S.saving/100,at=minutesFor(S.designs,share);
   const pts=Array.from({length:61},(_,i)=>10**(i/20)).map(n=>`${x(n).toFixed(1)} ${y(minutesFor(n,share)).toFixed(1)}`);
   $('[data-memory]').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Expert minutes per new design"><path class="fill" d="M${x(1)} ${y(firstDesign)}L${pts.join('L')}L${x(1000)} ${y(firstDesign)}Z"/>${[0,60,120,180,240].map(m=>`<line x1="44" x2="${w-12}" y1="${y(m)}" y2="${y(m)}"/><text x="36" y="${y(m)+5}" text-anchor="end">${m?m/60+' h':'0'}</text>`).join('')}${[1,10,100,1000].map(n=>`<text x="${x(n)}" y="${h-8}" text-anchor="${n===1?'start':n===1000?'end':'middle'}">${n===1?'1st design':n===1000?'1,000th':n+'th'}</text>`).join('')}<path class="flat" d="M${x(1)} ${y(firstDesign)}H${x(1000)}"/><path class="line" d="M${pts.join('L')}"/><text class="lab" x="${w-14}" y="${y(firstDesign)-10}" text-anchor="end">Nothing remembered</text><circle cx="${x(S.designs)}" cy="${y(at)}" r="8"/></svg><p class="vCount"><b>${Math.round(at)}</b><span>expert minutes for design number ${S.designs.toLocaleString('en-US')}</span></p>`;
   $('[data-out=designs]').textContent=S.designs.toLocaleString('en-US');$('[data-out=saving]').textContent=S.saving+'%'
 }
 function paintSeat(){root.dataset.seat=S.seat;$$('.vSeat button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v==='seat.'+S.seat)));$$('[data-own]').forEach(n=>n.classList.toggle('yours',n.dataset.own===S.seat))}
 function to(key,smooth=true){
   const n=key==='cover'?$('.vCover'):$(`[data-sec="${key}"]`);if(!n)return;
   if(S.page!=='vision')go('vision');
   root.scrollTo({top:key==='cover'?0:n.offsetTop-(innerWidth<760?0:48),behavior:smooth&&!still?'smooth':'instant'})
 }
 function open(page,option,clicked){
   const changed=S.page!==page;S.page=page;$('#vPage').hidden=page!=='vision';$('#pPage').hidden=page!=='phase1';$('#dPage').hidden=page!=='part';$('#fPage').hidden=page!=='repair';
   if(changed)root.scrollTop=0;
   if(page==='phase1'){phase.open(option);if(option&&(clicked||option!=='software'||!changed))phase.reveal()}
   if(page==='part')door.enter(option?.file);if(page==='repair')repair.enter();
   spy()
 }
 const step=n=>{S.step=n;S.recut=false;paintStep()};
 // The buttons sit under the photo. Bring the new step back into view if its top is hidden.
 function rail(){
   const over=$('.vRail').getBoundingClientRect().top-root.getBoundingClientRect().top-(innerWidth<760?0:48);
   if(over<0)root.scrollBy({top:over-8,behavior:still?'instant':'smooth'})
 }
 function act(v){
   const [a,k]=v.split('.');
   if(door.act(a,k)||repair.act(a,k))return;
   if(a==='to')to(k);
   if(a==='phase1')go('phase1');
   if(a==='option')go('phase1',k);
   if(a==='try'){go('phase1',k);phase.reveal(true)}
   if(a==='go')go(k);
   if(a==='auto'){S.auto=S.auto.includes(k)?S.auto.filter(x=>x!==k):[...S.auto,k];paintLead();$(`[data-v="auto.${k}"]`).focus({preventScroll:true})}
   if(a==='all'){S.auto=steps.filter(s=>!s.fixed).map(s=>s.key);paintLead()}
   if(a==='none'){S.auto=[];paintLead()}
   if(a==='step')step(+k);
   if(a==='stepOn'){step((S.step+1)%7);rail()}
   if(a==='stepBack'){step(Math.max(0,S.step-1));rail()}
   // A press can land while the page is still moving here, so finish the move.
   if(a.startsWith('step')&&S.section!=='loop')to('loop');
   if(a==='recut'){S.recut=!S.recut;paintStep();$('.vTry').focus({preventScroll:true})}
   if(a==='correct'){S.correct=!S.correct;paintStep();$('.vTry').focus({preventScroll:true})}
   if(a==='seat'){S.seat=S.seat===k?'':k;paintSeat()}
   if(a==='own'){const n=$('#seat-'+k);root.scrollTo({top:n.getBoundingClientRect().top+root.scrollTop-120,behavior:still?'instant':'smooth'})}
   if(a==='copy')copy(root.querySelector('[data-v=copy]'))
 }
 root.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&!b.disabled)act(b.dataset.v)});
 root.addEventListener('input',e=>{const k=e.target.dataset?.range;if(!k||!(k in S))return;S[k]=+e.target.value;if(k==='wait')paintTries();else paintMemory()});
 const secs=$$('#vPage [data-sec]'),tabs=$$('.vNav button');
 function spy(){
   if(S.page==='phase1'){S.section=phase.S.option;return}
   if(S.page==='part'||S.page==='repair'){S.section=S.page;return}
   const mid=root.scrollTop+root.clientHeight*.42;let cur=secs[0];for(const s of secs)if(s.offsetTop<=mid)cur=s;
   S.section=cur.dataset.sec;const tab={now:'problem',memory:'loop',end:'team'}[S.section]||S.section;
   tabs.forEach(t=>t.setAttribute('aria-current',String(t.dataset.v==='to.'+tab)))
 }
 root.addEventListener('scroll',spy,{passive:true});
 paintTries();paintLead();paintStep();paintMemory();paintSeat();spy();
 return {S,open,to,
   get option(){return phase.S.option},
   // Narration follows what is on screen: the section, or the step of the loop.
   get cue(){
     // Nothing is recorded for a part the guide has never seen.
     if(S.page==='part'||S.page==='repair')return '';
     if(S.page==='phase1')return 'v_'+phase.S.option+(phase.S.who==='later'&&['software','cell'].includes(phase.S.option)?'_later':'');
     return S.section==='loop'?'v_loop_'+loop[S.step].key:'v_'+S.section
   },
   // Arrows move between tabs, or between steps while the page itself has the focus.
   key(k,target){
     const tab=target.matches?.('[role=tab]'),on=k==='ArrowRight'?1:-1;if(S.page==='part'||S.page==='repair'||!tab&&target!==root&&target!==document.body)return false;
     if(S.page==='phase1'){phase.step(on,o=>go('phase1',o));return true}
     if(S.section!=='loop'&&!tab)return false;
     step((S.step+on+7)%7);if(tab)$$('.vRail button')[S.step].focus({preventScroll:true});return true
   },
   enter(){root.classList.add('lit');const a=document.activeElement;if(!root.contains(a)||!a.offsetParent)root.focus({preventScroll:true})}
 }
}
